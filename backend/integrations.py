"""External integration adapters: Microsoft Dynamics 365 Business Central (read
customers) and Infoges-c (upload reports). Both read configuration from env vars
and stay INACTIVE (raise NotConfigured) until credentials are provided, so the
app keeps working with the local clients DB meanwhile.
"""
import os
import base64
import time
from typing import List, Dict, Any, Optional
import httpx


class NotConfigured(Exception):
    pass


# ---------------- Business Central ----------------
def bc_configured() -> bool:
    return all(
        os.environ.get(k)
        for k in ["BC_TENANT_ID", "BC_CLIENT_ID", "BC_CLIENT_SECRET", "BC_API_BASE_URL", "BC_COMPANY_ID"]
    )


_bc_token_cache: Dict[str, Any] = {"token": None, "exp": 0}


async def _bc_token() -> str:
    if _bc_token_cache["token"] and _bc_token_cache["exp"] > time.time() + 60:
        return _bc_token_cache["token"]
    tenant = os.environ["BC_TENANT_ID"]
    url = f"https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token"
    data = {
        "client_id": os.environ["BC_CLIENT_ID"],
        "client_secret": os.environ["BC_CLIENT_SECRET"],
        "grant_type": "client_credentials",
        "scope": os.environ.get("BC_SCOPE", "https://api.businesscentral.dynamics.com/.default"),
    }
    async with httpx.AsyncClient(timeout=30.0) as client:
        r = await client.post(url, data=data)
    r.raise_for_status()
    payload = r.json()
    _bc_token_cache["token"] = payload["access_token"]
    _bc_token_cache["exp"] = time.time() + int(payload.get("expires_in", 3600))
    return _bc_token_cache["token"]


def _derive_tipo(c: Dict[str, Any]) -> str:
    terms = (c.get("paymentTermsId") or c.get("paymentTermsCode") or "").upper()
    if "FIN" in terms:
        return "financiado"
    return "contado"


def _map_bc_customer(c: Dict[str, Any]) -> Dict[str, Any]:
    display = c.get("displayName") or ""
    parts = display.split()
    nombre = " ".join(parts[:-1]) if len(parts) > 1 else display
    apellido = parts[-1] if len(parts) > 1 else ""
    return {
        "id": c.get("id") or c.get("number"),
        "nombre": nombre,
        "apellido": apellido,
        "poblacion": c.get("addressCity") or c.get("city") or "",
        "direccion": c.get("address") or c.get("street") or "",
        "telefono": c.get("phoneNumber") or "",
        "tipo": _derive_tipo(c),
        "n_cliente": c.get("number") or "",
        "n_contrato": "",
        "source": "business_central",
    }


async def bc_search_customers(q: str, limit: int = 25) -> List[Dict[str, Any]]:
    if not bc_configured():
        raise NotConfigured("Business Central no está configurado")
    token = await _bc_token()
    base = os.environ["BC_API_BASE_URL"].rstrip("/")
    company = os.environ["BC_COMPANY_ID"]
    safe = q.replace("'", "''")
    filt = f"$filter=contains(displayName,'{safe}') or contains(number,'{safe}')"
    url = f"{base}/companies({company})/customers?{filt}&$top={limit}"
    headers = {"Authorization": f"Bearer {token}", "Accept": "application/json"}
    async with httpx.AsyncClient(timeout=30.0) as client:
        r = await client.get(url, headers=headers)
    r.raise_for_status()
    return [_map_bc_customer(c) for c in r.json().get("value", [])]


# ---------------- Infoges-c ----------------
def infoges_configured() -> bool:
    return all(os.environ.get(k) for k in ["INFOGES_BASE_URL", "INFOGES_REPORT_ENDPOINT"])


async def infoges_upload(
    report: Dict[str, Any], pdf_base64: str, username: str, password: str
) -> Dict[str, Any]:
    if not infoges_configured():
        raise NotConfigured("Infoges-c no está configurado")
    base = os.environ["INFOGES_BASE_URL"].rstrip("/")
    endpoint = os.environ["INFOGES_REPORT_ENDPOINT"]
    scheme = os.environ.get("INFOGES_AUTH_SCHEME", "basic").lower()
    # pdf_base64 may include a data URI prefix; strip it
    if "," in pdf_base64 and pdf_base64.strip().startswith("data:"):
        pdf_base64 = pdf_base64.split(",", 1)[1]
    payload = {
        "reportId": report.get("id"),
        "template": report.get("template_name"),
        "customerName": report.get("client_name"),
        "technician": username,
        "total": report.get("total"),
        "pdf": {
            "data": pdf_base64,
            "encoding": "base64",
            "filename": f"parte_{report.get('id')}.pdf",
            "contentType": "application/pdf",
        },
    }
    url = f"{base}{endpoint}"
    headers = {"Content-Type": "application/json"}
    async with httpx.AsyncClient(timeout=60.0) as client:
        if scheme == "basic":
            r = await client.post(url, json=payload, headers=headers, auth=(username, password))
        else:
            headers["Authorization"] = f"Bearer {password}"  # token passed as password
            r = await client.post(url, json=payload, headers=headers)
    r.raise_for_status()
    try:
        return r.json()
    except Exception:
        return {"status": "ok"}
