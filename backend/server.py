from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt

from templates_config import TEMPLATES, DEFAULT_PRICES

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security config
JWT_SECRET = os.environ['JWT_SECRET_KEY']
JWT_ALGORITHM = os.environ['JWT_ALGORITHM']
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.environ['ACCESS_TOKEN_EXPIRE_MINUTES'])

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

app = FastAPI()
api_router = APIRouter(prefix="/api")


# ---------------- Helpers ----------------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_current_user(creds: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    token = creds.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Token inválido")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")
    user = await db.users.find_one({"id": user_id})
    if user is None:
        raise HTTPException(status_code=401, detail="Usuario no encontrado")
    return user


async def require_master(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "MASTER":
        raise HTTPException(status_code=403, detail="Se requiere rol Master")
    return user


# ---------------- Models ----------------
class LoginRequest(BaseModel):
    email: str
    password: str


class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str
    role: str = "TECNICO"


class UserPublic(BaseModel):
    id: str
    email: str
    name: str
    role: str


class PriceItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category: str = "extra"   # 'revision' | 'extra'
    price: float
    unit: Optional[str] = "ud"


class PriceCreate(BaseModel):
    name: str
    category: str = "extra"
    price: float
    unit: Optional[str] = "ud"


class PriceUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    price: Optional[float] = None
    unit: Optional[str] = None


class LineItem(BaseModel):
    name: str
    price: float
    qty: float = 1
    total: float


class ReportCreate(BaseModel):
    template_id: str
    template_name: str
    category: str
    values: Dict[str, Any] = {}
    line_items: List[LineItem] = []
    subtotal: float = 0
    total: float = 0
    client_signature: Optional[str] = None
    technician_signature: Optional[str] = None
    client_name: Optional[str] = None
    equipment_photo: Optional[str] = None
    photos: List[str] = []


class ReportPublic(BaseModel):
    id: str
    template_id: str
    template_name: str
    category: str
    values: Dict[str, Any]
    line_items: List[LineItem]
    subtotal: float
    total: float
    client_signature: Optional[str] = None
    technician_signature: Optional[str] = None
    client_name: Optional[str] = None
    equipment_photo: Optional[str] = None
    photos: List[str] = []
    created_by: str
    created_by_name: str
    created_at: str


def user_public(u: dict) -> dict:
    return {"id": u["id"], "email": u["email"], "name": u["name"], "role": u["role"]}


# ---------------- Auth routes ----------------
@api_router.post("/auth/login")
async def login(req: LoginRequest):
    user = await db.users.find_one({"email": req.email.lower().strip()})
    if not user or not verify_password(req.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Credenciales incorrectas")
    token = create_access_token({"sub": user["id"], "role": user["role"]})
    return {"access_token": token, "token_type": "bearer", "user": user_public(user)}


@api_router.get("/auth/me", response_model=UserPublic)
async def me(user: dict = Depends(get_current_user)):
    return user_public(user)


@api_router.post("/auth/register", response_model=UserPublic)
async def register(req: RegisterRequest, master: dict = Depends(require_master)):
    existing = await db.users.find_one({"email": req.email.lower().strip()})
    if existing:
        raise HTTPException(status_code=400, detail="El email ya existe")
    role = "MASTER" if req.role == "MASTER" else "TECNICO"
    doc = {
        "id": str(uuid.uuid4()),
        "email": req.email.lower().strip(),
        "name": req.name,
        "role": role,
        "hashed_password": hash_password(req.password),
        "created_at": now_iso(),
    }
    await db.users.insert_one(doc)
    return user_public(doc)


@api_router.get("/users", response_model=List[UserPublic])
async def list_users(master: dict = Depends(require_master)):
    users = await db.users.find().to_list(500)
    return [user_public(u) for u in users]


# ---------------- Templates routes ----------------
@api_router.get("/templates")
async def get_templates(user: dict = Depends(get_current_user)):
    grouped: Dict[str, List[dict]] = {"instalaciones": [], "revisiones": []}
    for t in TEMPLATES:
        grouped[t["category"]].append({
            "id": t["id"],
            "name": t["name"],
            "subtitle": t.get("subtitle", ""),
            "category": t["category"],
        })
    return grouped


@api_router.get("/templates/{template_id}")
async def get_template(template_id: str, user: dict = Depends(get_current_user)):
    for t in TEMPLATES:
        if t["id"] == template_id:
            return t
    raise HTTPException(status_code=404, detail="Plantilla no encontrada")


# ---------------- Prices routes ----------------
@api_router.get("/prices", response_model=List[PriceItem])
async def get_prices(user: dict = Depends(get_current_user)):
    prices = await db.prices.find().sort("name", 1).to_list(1000)
    return [PriceItem(**{k: v for k, v in p.items() if k != "_id"}) for p in prices]


@api_router.post("/prices", response_model=PriceItem)
async def create_price(req: PriceCreate, master: dict = Depends(require_master)):
    item = PriceItem(**req.dict())
    await db.prices.insert_one(item.dict())
    return item


@api_router.put("/prices/{price_id}", response_model=PriceItem)
async def update_price(price_id: str, req: PriceUpdate, master: dict = Depends(require_master)):
    existing = await db.prices.find_one({"id": price_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Precio no encontrado")
    update = {k: v for k, v in req.dict().items() if v is not None}
    await db.prices.update_one({"id": price_id}, {"$set": update})
    existing.update(update)
    return PriceItem(**{k: v for k, v in existing.items() if k != "_id"})


@api_router.delete("/prices/{price_id}")
async def delete_price(price_id: str, master: dict = Depends(require_master)):
    res = await db.prices.delete_one({"id": price_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Precio no encontrado")
    return {"ok": True}


# ---------------- Reports routes ----------------
@api_router.post("/reports", response_model=ReportPublic)
async def create_report(req: ReportCreate, user: dict = Depends(get_current_user)):
    doc = req.dict()
    doc.update({
        "id": str(uuid.uuid4()),
        "created_by": user["id"],
        "created_by_name": user["name"],
        "created_at": now_iso(),
    })
    await db.reports.insert_one(doc)
    return ReportPublic(**{k: v for k, v in doc.items() if k != "_id"})


@api_router.get("/reports", response_model=List[ReportPublic])
async def list_reports(user: dict = Depends(get_current_user)):
    query = {} if user.get("role") == "MASTER" else {"created_by": user["id"]}
    reports = await db.reports.find(query).sort("created_at", -1).to_list(1000)
    return [ReportPublic(**{k: v for k, v in r.items() if k != "_id"}) for r in reports]


@api_router.get("/reports/{report_id}", response_model=ReportPublic)
async def get_report(report_id: str, user: dict = Depends(get_current_user)):
    r = await db.reports.find_one({"id": report_id})
    if not r:
        raise HTTPException(status_code=404, detail="Informe no encontrado")
    if user.get("role") != "MASTER" and r["created_by"] != user["id"]:
        raise HTTPException(status_code=403, detail="Sin permiso")
    return ReportPublic(**{k: v for k, v in r.items() if k != "_id"})


@api_router.delete("/reports/{report_id}")
async def delete_report(report_id: str, user: dict = Depends(get_current_user)):
    r = await db.reports.find_one({"id": report_id})
    if not r:
        raise HTTPException(status_code=404, detail="Informe no encontrado")
    if user.get("role") != "MASTER" and r["created_by"] != user["id"]:
        raise HTTPException(status_code=403, detail="Sin permiso")
    await db.reports.delete_one({"id": report_id})
    return {"ok": True}


@api_router.get("/")
async def root():
    return {"message": "AQUONA Field Service API"}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


async def seed():
    async def ensure_user(email, password, name, role):
        if not await db.users.find_one({"email": email}):
            await db.users.insert_one({
                "id": str(uuid.uuid4()),
                "email": email,
                "name": name,
                "role": role,
                "hashed_password": hash_password(password),
                "created_at": now_iso(),
            })
            logger.info(f"Seeded user {email}")

    await ensure_user(os.environ['MASTER_EMAIL'].lower(), os.environ['MASTER_PASSWORD'], "Administrador", "MASTER")
    await ensure_user(os.environ['TECH_EMAIL'].lower(), os.environ['TECH_PASSWORD'], "Técnico", "TECNICO")

    if await db.prices.count_documents({}) == 0:
        for p in DEFAULT_PRICES:
            item = PriceItem(**p)
            await db.prices.insert_one(item.dict())
        logger.info(f"Seeded {len(DEFAULT_PRICES)} default prices")


@app.on_event("startup")
async def on_startup():
    await seed()


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
