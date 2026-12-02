from fastapi import FastAPI, APIRouter, HTTPException, Depends, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorGridFSBucket
from bson import ObjectId
import base64 as _b64
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt

from templates_config import TEMPLATES, DEFAULT_PRICES, DEFAULT_ECOFROG_TASKS
import integrations
import copy
from emergentintegrations.llm.chat import LlmChat, UserMessage

AI_MODEL = ("openai", "gpt-4o")

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]
fs_bucket = AsyncIOMotorGridFSBucket(db)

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


async def user_from_token_str(token: str) -> dict:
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


class LoadProduct(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    code: str


class LoadProductCreate(BaseModel):
    name: str
    code: str


class LoadProductUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None


class LoadSheetItem(BaseModel):
    product_id: Optional[str] = None
    name: str
    code: str
    qty: float = 1


class LoadSheetCreate(BaseModel):
    technician_name: str
    load_date: str
    destination: str = ""
    contract: str = ""
    contract_amount: Optional[float] = None
    payment_type: Optional[str] = None   # 'contado' | 'financiado'
    items: List[LoadSheetItem] = []
    notes: str = ""


class LoadSheetPublic(LoadSheetCreate):
    id: str
    created_by: str
    created_by_name: str
    created_at: str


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
    technician_name: Optional[str] = None
    payment_method: Optional[str] = None      # 'efectivo' | 'tarjeta' | 'transferencia'
    datafono_photo: Optional[str] = None
    payment_photo: Optional[str] = None       # boleta datáfono o justificante transferencia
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
    technician_name: Optional[str] = None
    payment_method: Optional[str] = None
    datafono_photo: Optional[str] = None
    payment_photo: Optional[str] = None
    equipment_photo: Optional[str] = None
    photos: List[str] = []
    created_by: str
    created_by_name: str
    created_at: str


def user_public(u: dict) -> dict:
    return {"id": u["id"], "email": u["email"], "name": u["name"], "role": u["role"]}


class ClientItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nombre: str
    apellido: str = ""
    poblacion: str = ""
    direccion: str = ""
    telefono: str = ""
    tipo: str = "contado"  # 'financiado' | 'contado'
    n_cliente: str = ""
    n_contrato: str = ""
    source: str = "local"


class ClientCreate(BaseModel):
    nombre: str
    apellido: str = ""
    poblacion: str = ""
    direccion: str = ""
    telefono: str = ""
    tipo: str = "contado"
    n_cliente: str = ""
    n_contrato: str = ""


class InfogesUpload(BaseModel):
    pdf_base64: str
    username: str
    password: str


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
    grouped: Dict[str, List[dict]] = {"instalaciones": [], "revisiones": [], "ecofrog": []}
    for t in TEMPLATES:
        grouped.setdefault(t["category"], []).append({
            "id": t["id"],
            "name": t["name"],
            "subtitle": t.get("subtitle", ""),
            "category": t["category"],
            "image": t.get("image"),
        })
    return grouped


@api_router.get("/templates/{template_id}")
async def get_template(template_id: str, user: dict = Depends(get_current_user)):
    for t in TEMPLATES:
        if t["id"] == template_id:
            tpl = copy.deepcopy(t)
            if template_id == "ecofrog_revision":
                tasks = await db.ecofrog_tasks.find().sort("order", 1).to_list(300)
                if tasks:
                    fields = [
                        {"key": "op_" + task["id"], "label": task["label"],
                         "type": "checklist", "options": ["Realizada", "No", "N.A."]}
                        for task in tasks
                    ]
                    for sec in tpl["sections"]:
                        if sec["title"] == "Operaciones de mantenimiento":
                            sec["fields"] = fields
            return tpl
    raise HTTPException(status_code=404, detail="Plantilla no encontrada")


# ---------------- Ecofrog maintenance tasks (Master editable) ----------------
class EcofrogTask(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    label: str
    order: int = 0


class TaskCreate(BaseModel):
    label: str
    order: Optional[int] = None


@api_router.get("/ecofrog-tasks", response_model=List[EcofrogTask])
async def get_ecofrog_tasks(user: dict = Depends(get_current_user)):
    tasks = await db.ecofrog_tasks.find().sort("order", 1).to_list(300)
    return [EcofrogTask(**{k: v for k, v in t.items() if k != "_id"}) for t in tasks]


@api_router.post("/ecofrog-tasks", response_model=EcofrogTask)
async def create_ecofrog_task(req: TaskCreate, master: dict = Depends(require_master)):
    count = await db.ecofrog_tasks.count_documents({})
    item = EcofrogTask(label=req.label.strip(), order=req.order if req.order is not None else count)
    await db.ecofrog_tasks.insert_one(item.dict())
    return item


@api_router.put("/ecofrog-tasks/{task_id}", response_model=EcofrogTask)
async def update_ecofrog_task(task_id: str, req: TaskCreate, master: dict = Depends(require_master)):
    existing = await db.ecofrog_tasks.find_one({"id": task_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Tarea no encontrada")
    update = {"label": req.label.strip()}
    if req.order is not None:
        update["order"] = req.order
    await db.ecofrog_tasks.update_one({"id": task_id}, {"$set": update})
    existing.update(update)
    return EcofrogTask(**{k: v for k, v in existing.items() if k != "_id"})


@api_router.delete("/ecofrog-tasks/{task_id}")
async def delete_ecofrog_task(task_id: str, master: dict = Depends(require_master)):
    res = await db.ecofrog_tasks.delete_one({"id": task_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Tarea no encontrada")
    return {"ok": True}


# ---------------- Help resources (manuals & videos, Master managed) ----------------
class Resource(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    type: str = "manual"   # 'manual' | 'video'
    url: Optional[str] = ""
    description: Optional[str] = ""
    file_id: Optional[str] = None      # GridFS id when it's an uploaded PDF
    file_name: Optional[str] = None
    file_size: Optional[int] = None
    created_at: str = Field(default_factory=now_iso)


class ResourceCreate(BaseModel):
    title: str
    type: str = "manual"
    url: Optional[str] = ""
    description: Optional[str] = ""
    file_id: Optional[str] = None
    file_name: Optional[str] = None
    file_size: Optional[int] = None


@api_router.get("/resources", response_model=List[Resource])
async def get_resources(user: dict = Depends(get_current_user)):
    items = await db.resources.find().sort("created_at", -1).to_list(500)
    return [Resource(**{k: v for k, v in r.items() if k != "_id"}) for r in items]


@api_router.post("/resources", response_model=Resource)
async def create_resource(req: ResourceCreate, master: dict = Depends(require_master)):
    item = Resource(**req.dict())
    await db.resources.insert_one(item.dict())
    return item


@api_router.put("/resources/{res_id}", response_model=Resource)
async def update_resource(res_id: str, req: ResourceCreate, master: dict = Depends(require_master)):
    existing = await db.resources.find_one({"id": res_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Recurso no encontrado")
    await db.resources.update_one({"id": res_id}, {"$set": req.dict()})
    existing.update(req.dict())
    return Resource(**{k: v for k, v in existing.items() if k != "_id"})


@api_router.delete("/resources/{res_id}")
async def delete_resource(res_id: str, master: dict = Depends(require_master)):
    existing = await db.resources.find_one({"id": res_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Recurso no encontrado")
    if existing.get("file_id"):
        try:
            await fs_bucket.delete(ObjectId(existing["file_id"]))
        except Exception:
            pass
    await db.resources.delete_one({"id": res_id})
    return {"ok": True}


@api_router.get("/resources/{res_id}/file")
async def get_resource_file(res_id: str, token: str = Query(...)):
    await user_from_token_str(token)
    resource = await db.resources.find_one({"id": res_id})
    if not resource or not resource.get("file_id"):
        raise HTTPException(status_code=404, detail="Archivo no encontrado")
    try:
        grid_out = await fs_bucket.open_download_stream(ObjectId(resource["file_id"]))
    except Exception:
        raise HTTPException(status_code=404, detail="Archivo no encontrado")

    async def streamer():
        while True:
            chunk = await grid_out.readchunk()
            if not chunk:
                break
            yield chunk

    fname = resource.get("file_name") or "documento.pdf"
    return StreamingResponse(
        streamer(),
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="{fname}"'},
    )


# ---------------- Chunked file uploads (Master, bypass proxy body limits) ----------------
class UploadInit(BaseModel):
    file_name: str
    mime: Optional[str] = "application/pdf"


class UploadChunk(BaseModel):
    upload_id: str
    index: int
    data: str  # base64 slice of the file's full base64 string


class UploadComplete(BaseModel):
    upload_id: str


@api_router.post("/uploads/init")
async def upload_init(req: UploadInit, master: dict = Depends(require_master)):
    upload_id = str(uuid.uuid4())
    await db.upload_sessions.insert_one({
        "id": upload_id,
        "file_name": req.file_name,
        "mime": req.mime or "application/pdf",
        "created_at": now_iso(),
    })
    return {"upload_id": upload_id}


@api_router.post("/uploads/chunk")
async def upload_chunk(req: UploadChunk, master: dict = Depends(require_master)):
    session = await db.upload_sessions.find_one({"id": req.upload_id})
    if not session:
        raise HTTPException(status_code=404, detail="Sesión de subida no encontrada")
    await db.upload_chunks.insert_one({
        "upload_id": req.upload_id,
        "index": req.index,
        "data": req.data,
    })
    return {"ok": True, "index": req.index}


@api_router.post("/uploads/complete")
async def upload_complete(req: UploadComplete, master: dict = Depends(require_master)):
    session = await db.upload_sessions.find_one({"id": req.upload_id})
    if not session:
        raise HTTPException(status_code=404, detail="Sesión de subida no encontrada")
    chunks = await db.upload_chunks.find({"upload_id": req.upload_id}).sort("index", 1).to_list(100000)
    if not chunks:
        raise HTTPException(status_code=400, detail="No se recibieron datos")
    b64 = "".join(c["data"] for c in chunks)
    try:
        raw = _b64.b64decode(b64)
    except Exception:
        raise HTTPException(status_code=400, detail="Archivo corrupto")
    file_name = session.get("file_name") or "documento.pdf"
    grid_id = await fs_bucket.upload_from_stream(
        file_name, raw, metadata={"mime": session.get("mime", "application/pdf")}
    )
    await db.upload_chunks.delete_many({"upload_id": req.upload_id})
    await db.upload_sessions.delete_one({"id": req.upload_id})
    return {"file_id": str(grid_id), "file_name": file_name, "file_size": len(raw)}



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


# ---------------- Hoja de carga: productos ----------------
@api_router.get("/load-products", response_model=List[LoadProduct])
async def get_load_products(user: dict = Depends(get_current_user)):
    items = await db.load_products.find().sort("name", 1).to_list(2000)
    return [LoadProduct(**{k: v for k, v in p.items() if k != "_id"}) for p in items]


@api_router.post("/load-products", response_model=LoadProduct)
async def create_load_product(req: LoadProductCreate, master: dict = Depends(require_master)):
    if not req.name.strip() or not req.code.strip():
        raise HTTPException(status_code=400, detail="Nombre y código son obligatorios")
    item = LoadProduct(name=req.name.strip(), code=req.code.strip())
    await db.load_products.insert_one(item.dict())
    return item


@api_router.put("/load-products/{product_id}", response_model=LoadProduct)
async def update_load_product(product_id: str, req: LoadProductUpdate, master: dict = Depends(require_master)):
    existing = await db.load_products.find_one({"id": product_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    update = {k: v.strip() for k, v in req.dict().items() if v is not None}
    await db.load_products.update_one({"id": product_id}, {"$set": update})
    existing.update(update)
    return LoadProduct(**{k: v for k, v in existing.items() if k != "_id"})


@api_router.delete("/load-products/{product_id}")
async def delete_load_product(product_id: str, master: dict = Depends(require_master)):
    res = await db.load_products.delete_one({"id": product_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return {"ok": True}


# ---------------- Hoja de carga: hojas ----------------
@api_router.get("/load-sheets", response_model=List[LoadSheetPublic])
async def list_load_sheets(master: dict = Depends(require_master)):
    sheets = await db.load_sheets.find().sort("created_at", -1).to_list(1000)
    return [LoadSheetPublic(**{k: v for k, v in s.items() if k != "_id"}) for s in sheets]


@api_router.post("/load-sheets", response_model=LoadSheetPublic)
async def create_load_sheet(req: LoadSheetCreate, master: dict = Depends(require_master)):
    if not req.technician_name.strip():
        raise HTTPException(status_code=400, detail="El nombre del técnico es obligatorio")
    if req.payment_type not in (None, "", "contado", "financiado"):
        raise HTTPException(status_code=400, detail="Tipo de pago inválido")
    doc = req.dict()
    doc.update({
        "id": str(uuid.uuid4()),
        "created_by": master["id"],
        "created_by_name": master["name"],
        "created_at": now_iso(),
    })
    await db.load_sheets.insert_one(doc)
    return LoadSheetPublic(**{k: v for k, v in doc.items() if k != "_id"})


@api_router.delete("/load-sheets/{sheet_id}")
async def delete_load_sheet(sheet_id: str, master: dict = Depends(require_master)):
    res = await db.load_sheets.delete_one({"id": sheet_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Hoja de carga no encontrada")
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


@api_router.get("/integrations/status")
async def integrations_status(user: dict = Depends(get_current_user)):
    return {
        "business_central": integrations.bc_configured(),
        "infoges": integrations.infoges_configured(),
    }


@api_router.get("/clients", response_model=List[ClientItem])
async def search_clients(q: Optional[str] = None, user: dict = Depends(get_current_user)):
    # Prefer Business Central when configured; fall back to local DB on error.
    if q and integrations.bc_configured():
        try:
            results = await integrations.bc_search_customers(q)
            return [ClientItem(**r) for r in results]
        except Exception as e:
            logger.warning(f"BC search failed, falling back to local: {e}")
    query: dict = {}
    if q:
        rx = {"$regex": q, "$options": "i"}
        query = {"$or": [{"nombre": rx}, {"apellido": rx}, {"n_cliente": rx}, {"n_contrato": rx}, {"poblacion": rx}]}
    clients = await db.clients.find(query).sort("nombre", 1).to_list(100)
    return [ClientItem(**{k: v for k, v in c.items() if k != "_id"}) for c in clients]


@api_router.post("/clients", response_model=ClientItem)
async def create_client(req: ClientCreate, user: dict = Depends(get_current_user)):
    item = ClientItem(**req.dict(), source="local")
    await db.clients.insert_one(item.dict())
    return item


@api_router.post("/reports/{report_id}/send-infoges")
async def send_report_infoges(report_id: str, req: InfogesUpload, user: dict = Depends(get_current_user)):
    r = await db.reports.find_one({"id": report_id})
    if not r:
        raise HTTPException(status_code=404, detail="Informe no encontrado")
    if not integrations.infoges_configured():
        raise HTTPException(
            status_code=400,
            detail="Infoges-c aún no está configurado. Añade las credenciales/endpoint para activar el envío.",
        )
    try:
        report_meta = {k: v for k, v in r.items() if k != "_id"}
        result = await integrations.infoges_upload(report_meta, req.pdf_base64, req.username, req.password)
        await db.reports.update_one(
            {"id": report_id},
            {"$set": {"infoges_uploaded": True, "infoges_at": now_iso(), "infoges_by": user["name"]}},
        )
        return {"ok": True, "result": result}
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Error al subir a Infoges-c: {e}")


@api_router.get("/")
async def root():
    return {"message": "AQUONA Field Service API"}


# ---------------- AI (OpenAI gpt-4o via Emergent key) ----------------
async def _llm(system: str, prompt: str, session_id: str) -> str:
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=400, detail="IA no configurada (falta EMERGENT_LLM_KEY)")
    chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=session_id, system_message=system).with_model(*AI_MODEL)
    try:
        return await chat.send_message(UserMessage(text=prompt))
    except Exception as e:
        logger.error(f"LLM error: {e}")
        raise HTTPException(status_code=502, detail="Error del servicio de IA")


def _report_context(body: dict) -> str:
    lines = [f"Tipo: {body.get('category')} · Plantilla: {body.get('template_name')}"]
    for k, v in (body.get("values") or {}).items():
        if v not in (None, "", []):
            lines.append(f"- {k}: {v}")
    items = body.get("line_items") or []
    if items:
        lines.append("Conceptos/materiales: " + ", ".join(f"{i.get('name')} x{i.get('qty')}" for i in items))
    return "\n".join(lines)


class ChatMessageIn(BaseModel):
    session_id: str
    message: str


@api_router.post("/ai/chat")
async def ai_chat(req: ChatMessageIn, user: dict = Depends(get_current_user)):
    session = f"{user['id']}:{req.session_id}"
    history = await db.ai_messages.find({"session": session}).sort("ts", 1).to_list(20)
    convo = "\n".join(f"{m['role']}: {m['content']}" for m in history[-10:])
    system = ("Eres un asistente técnico experto de AQUONA (tratamiento de agua: ósmosis, "
              "descalcificadores ORION, ozono Ecofrog, fuentes, embotelladoras). Responde en español, "
              "de forma breve, práctica y profesional, orientado a técnicos de campo. Si no estás seguro, dilo.")
    prompt = (f"Conversación previa:\n{convo}\n\n" if convo else "") + f"Pregunta del técnico: {req.message}"
    reply = await _llm(system, prompt, session)
    now = now_iso()
    await db.ai_messages.insert_one({"session": session, "role": "user", "content": req.message, "ts": now})
    await db.ai_messages.insert_one({"session": session, "role": "assistant", "content": reply, "ts": now_iso()})
    return {"reply": reply}


@api_router.get("/ai/chat/{session_id}")
async def ai_chat_history(session_id: str, user: dict = Depends(get_current_user)):
    session = f"{user['id']}:{session_id}"
    msgs = await db.ai_messages.find({"session": session}).sort("ts", 1).to_list(200)
    return [{"role": m["role"], "content": m["content"]} for m in msgs]


class GenerateIn(BaseModel):
    kind: str  # e.g. "Observaciones" | "Recomendaciones al cliente"
    template_name: str = ""
    category: str = ""
    values: Dict[str, Any] = {}
    line_items: List[Dict[str, Any]] = []


@api_router.post("/ai/generate-text")
async def ai_generate_text(req: GenerateIn, user: dict = Depends(get_current_user)):
    system = ("Eres un técnico de AQUONA redactando un parte de servicio. Escribe en español, en un tono "
              "profesional y claro, sin inventar datos que no aparezcan. Devuelve solo el texto pedido, sin encabezados.")
    prompt = (f"A partir de estos datos del parte, redacta el apartado '{req.kind}' "
              f"(2-4 frases, conciso):\n\n{_report_context(req.dict())}")
    text = await _llm(system, prompt, f"gen:{user['id']}")
    return {"text": text.strip()}


class SummaryIn(BaseModel):
    template_name: str = ""
    category: str = ""
    values: Dict[str, Any] = {}
    line_items: List[Dict[str, Any]] = []
    total: float = 0


@api_router.post("/ai/summary")
async def ai_summary(req: SummaryIn, user: dict = Depends(get_current_user)):
    system = ("Eres un técnico de AQUONA. Resume el parte de servicio en español de forma breve y profesional "
              "para el cliente (3-5 frases). No inventes datos.")
    prompt = f"Resume este parte (total: {req.total} €):\n\n{_report_context(req.dict())}"
    summary = await _llm(system, prompt, f"sum:{user['id']}")
    return {"summary": summary.strip()}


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

    if await db.clients.count_documents({}) == 0:
        demo_clients = [
            {"nombre": "María", "apellido": "García López", "poblacion": "Murcia", "direccion": "C/ Mayor 12, 3ºB", "telefono": "600112233", "tipo": "financiado", "n_cliente": "CLI-1001", "n_contrato": "CT-2045"},
            {"nombre": "Juan", "apellido": "Martínez Ruiz", "poblacion": "Cartagena", "direccion": "Av. de la Libertad 45", "telefono": "600445566", "tipo": "contado", "n_cliente": "CLI-1002", "n_contrato": "CT-2046"},
            {"nombre": "Lucía", "apellido": "Fernández Sanz", "poblacion": "Alicante", "direccion": "C/ del Mar 8", "telefono": "600778899", "tipo": "financiado", "n_cliente": "CLI-1003", "n_contrato": "CT-2047"},
            {"nombre": "Carlos", "apellido": "Sánchez Gil", "poblacion": "Elche", "direccion": "C/ Nueva 22", "telefono": "601223344", "tipo": "contado", "n_cliente": "CLI-1004", "n_contrato": "CT-2048"},
            {"nombre": "Ana", "apellido": "Torres Vega", "poblacion": "Lorca", "direccion": "Plaza España 3", "telefono": "601556677", "tipo": "financiado", "n_cliente": "CLI-1005", "n_contrato": "CT-2049"},
        ]
        for c in demo_clients:
            item = ClientItem(**c, source="local")
            await db.clients.insert_one(item.dict())
        logger.info(f"Seeded {len(demo_clients)} demo clients")

    if await db.ecofrog_tasks.count_documents({}) == 0:
        for i, label in enumerate(DEFAULT_ECOFROG_TASKS):
            await db.ecofrog_tasks.insert_one({"id": str(uuid.uuid4()), "label": label, "order": i})
        logger.info(f"Seeded {len(DEFAULT_ECOFROG_TASKS)} ecofrog tasks")


@app.on_event("startup")
async def on_startup():
    await seed()


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
