"""AQUONA Field Service backend API tests."""
import os
import pytest
import requests
from dotenv import load_dotenv
from pathlib import Path

# Load frontend .env to get EXPO_PUBLIC_BACKEND_URL for public routing
load_dotenv(Path(__file__).resolve().parents[2] / "frontend" / ".env")

BASE_URL = os.environ["EXPO_PUBLIC_BACKEND_URL"].rstrip("/")
API = f"{BASE_URL}/api"

MASTER_EMAIL = "master@aquona.com"
MASTER_PASSWORD = "Aquona2026"
TECH_EMAIL = "tecnico@aquona.com"
TECH_PASSWORD = "Tecnico2026"


@pytest.fixture(scope="session")
def s():
    return requests.Session()


@pytest.fixture(scope="session")
def master_token(s):
    r = s.post(f"{API}/auth/login", json={"email": MASTER_EMAIL, "password": MASTER_PASSWORD}, timeout=15)
    assert r.status_code == 200, f"master login failed: {r.status_code} {r.text}"
    data = r.json()
    assert "access_token" in data and data["user"]["role"] == "MASTER"
    return data["access_token"]


@pytest.fixture(scope="session")
def tech_token(s):
    r = s.post(f"{API}/auth/login", json={"email": TECH_EMAIL, "password": TECH_PASSWORD}, timeout=15)
    assert r.status_code == 200, f"tech login failed: {r.status_code} {r.text}"
    data = r.json()
    assert data["user"]["role"] == "TECNICO"
    return data["access_token"]


def h(tok):
    return {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}


# ---------- Auth ----------
class TestAuth:
    def test_login_bad_creds(self, s):
        r = s.post(f"{API}/auth/login", json={"email": MASTER_EMAIL, "password": "wrong"}, timeout=15)
        assert r.status_code == 401

    def test_me_master(self, s, master_token):
        r = s.get(f"{API}/auth/me", headers=h(master_token), timeout=15)
        assert r.status_code == 200
        assert r.json()["role"] == "MASTER"

    def test_me_tech(self, s, tech_token):
        r = s.get(f"{API}/auth/me", headers=h(tech_token), timeout=15)
        assert r.status_code == 200
        assert r.json()["role"] == "TECNICO"

    def test_me_no_token(self, s):
        r = s.get(f"{API}/auth/me", timeout=15)
        assert r.status_code in (401, 403)


# ---------- Templates ----------
class TestTemplates:
    def test_get_templates_grouped(self, s, tech_token):
        r = s.get(f"{API}/templates", headers=h(tech_token), timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert "instalaciones" in data and "revisiones" in data
        total = len(data["instalaciones"]) + len(data["revisiones"])
        assert total == 5, f"expected 5 templates got {total}"
        ids = {t["id"] for t in data["instalaciones"] + data["revisiones"]}
        assert {"orion_2_0", "orion_antical", "black_star", "fuentes", "oslo"}.issubset(ids)

    def test_get_template_orion(self, s, tech_token):
        r = s.get(f"{API}/templates/orion_2_0", headers=h(tech_token), timeout=15)
        assert r.status_code == 200
        t = r.json()
        assert t["id"] == "orion_2_0" and len(t["sections"]) >= 2

    def test_get_template_black_star(self, s, tech_token):
        r = s.get(f"{API}/templates/black_star", headers=h(tech_token), timeout=15)
        assert r.status_code == 200
        t = r.json()
        assert t["category"] == "instalaciones"

    def test_get_template_notfound(self, s, tech_token):
        r = s.get(f"{API}/templates/does_not_exist", headers=h(tech_token), timeout=15)
        assert r.status_code == 404


# ---------- Prices ----------
class TestPrices:
    def test_get_prices_seeded(self, s, tech_token):
        r = s.get(f"{API}/prices", headers=h(tech_token), timeout=15)
        assert r.status_code == 200
        prices = r.json()
        assert isinstance(prices, list) and len(prices) >= 11

    def test_tech_cannot_create_price(self, s, tech_token):
        r = s.post(f"{API}/prices", headers=h(tech_token),
                   json={"name": "TEST_forbidden", "category": "extra", "price": 1.0, "unit": "ud"}, timeout=15)
        assert r.status_code == 403

    def test_tech_cannot_update_price(self, s, tech_token):
        prices = s.get(f"{API}/prices", headers=h(tech_token), timeout=15).json()
        pid = prices[0]["id"]
        r = s.put(f"{API}/prices/{pid}", headers=h(tech_token), json={"price": 999.0}, timeout=15)
        assert r.status_code == 403

    def test_tech_cannot_delete_price(self, s, tech_token):
        prices = s.get(f"{API}/prices", headers=h(tech_token), timeout=15).json()
        r = s.delete(f"{API}/prices/{prices[0]['id']}", headers=h(tech_token), timeout=15)
        assert r.status_code == 403

    def test_master_price_crud(self, s, master_token):
        # Create
        payload = {"name": "TEST_price_item", "category": "extra", "price": 12.5, "unit": "ud"}
        r = s.post(f"{API}/prices", headers=h(master_token), json=payload, timeout=15)
        assert r.status_code == 200
        created = r.json()
        assert created["name"] == "TEST_price_item" and created["price"] == 12.5
        pid = created["id"]

        # Verify GET persistence
        prices = s.get(f"{API}/prices", headers=h(master_token), timeout=15).json()
        assert any(p["id"] == pid for p in prices)

        # Update
        r = s.put(f"{API}/prices/{pid}", headers=h(master_token), json={"price": 22.0}, timeout=15)
        assert r.status_code == 200 and r.json()["price"] == 22.0

        # Verify update
        prices = s.get(f"{API}/prices", headers=h(master_token), timeout=15).json()
        got = [p for p in prices if p["id"] == pid][0]
        assert got["price"] == 22.0

        # Delete
        r = s.delete(f"{API}/prices/{pid}", headers=h(master_token), timeout=15)
        assert r.status_code == 200

        # Verify delete -> 404 on update
        r = s.put(f"{API}/prices/{pid}", headers=h(master_token), json={"price": 1.0}, timeout=15)
        assert r.status_code == 404


# ---------- Users / Register ----------
class TestUsersAdmin:
    def test_tech_cannot_list_users(self, s, tech_token):
        r = s.get(f"{API}/users", headers=h(tech_token), timeout=15)
        assert r.status_code == 403

    def test_master_can_list_users(self, s, master_token):
        r = s.get(f"{API}/users", headers=h(master_token), timeout=15)
        assert r.status_code == 200
        users = r.json()
        emails = {u["email"] for u in users}
        assert MASTER_EMAIL in emails and TECH_EMAIL in emails

    def test_tech_cannot_register(self, s, tech_token):
        r = s.post(f"{API}/auth/register", headers=h(tech_token),
                   json={"email": "TEST_x@aquona.com", "password": "Xxx12345", "name": "X"}, timeout=15)
        assert r.status_code == 403

    def test_master_can_register_tech(self, s, master_token):
        import uuid as _u
        email = f"test_new_{_u.uuid4().hex[:8]}@aquona.com"
        r = s.post(f"{API}/auth/register", headers=h(master_token),
                   json={"email": email, "password": "Nuevo12345", "name": "TEST New Tech", "role": "TECNICO"}, timeout=15)
        assert r.status_code == 200, r.text
        created = r.json()
        assert created["email"] == email and created["role"] == "TECNICO"
        # verify by listing users
        users = s.get(f"{API}/users", headers=h(master_token), timeout=15).json()
        assert any(u["email"] == email for u in users)
        # verify login works with new account
        lr = s.post(f"{API}/auth/login", json={"email": email, "password": "Nuevo12345"}, timeout=15)
        assert lr.status_code == 200


# ---------- Reports ----------
class TestReports:
    _tech_report_id = None
    _master_report_id = None

    def _payload(self, template_id="orion_2_0", template_name="ORION 2.0", category="revisiones"):
        return {
            "template_id": template_id,
            "template_name": template_name,
            "category": category,
            "values": {"n_contrato": "TEST-C1", "razon_social": "TEST Cliente"},
            "line_items": [
                {"name": "Revisión estándar", "price": 45.0, "qty": 1, "total": 45.0},
                {"name": "Filtro P.F", "price": 25.0, "qty": 2, "total": 50.0},
            ],
            "subtotal": 95.0,
            "total": 95.0,
            "client_signature": "data:image/png;base64,iVBORw0KGgo=",
            "technician_signature": "data:image/png;base64,iVBORw0KGgo=",
            "client_name": "TEST Cliente SL",
        }

    def test_tech_create_report(self, s, tech_token):
        r = s.post(f"{API}/reports", headers=h(tech_token), json=self._payload(), timeout=15)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["total"] == 95.0 and d["client_name"] == "TEST Cliente SL"
        assert d["created_by_name"] == "Técnico"
        TestReports._tech_report_id = d["id"]

    def test_master_create_report(self, s, master_token):
        r = s.post(f"{API}/reports", headers=h(master_token),
                   json=self._payload("black_star", "Black Star", "instalaciones"), timeout=15)
        assert r.status_code == 200
        TestReports._master_report_id = r.json()["id"]

    def test_tech_lists_only_own(self, s, tech_token):
        r = s.get(f"{API}/reports", headers=h(tech_token), timeout=15)
        assert r.status_code == 200
        reports = r.json()
        assert all(rep["created_by_name"] == "Técnico" for rep in reports)
        ids = {rep["id"] for rep in reports}
        assert TestReports._tech_report_id in ids
        assert TestReports._master_report_id not in ids

    def test_master_lists_all(self, s, master_token):
        r = s.get(f"{API}/reports", headers=h(master_token), timeout=15)
        assert r.status_code == 200
        ids = {rep["id"] for rep in r.json()}
        assert TestReports._tech_report_id in ids and TestReports._master_report_id in ids

    def test_tech_cannot_get_master_report(self, s, tech_token):
        r = s.get(f"{API}/reports/{TestReports._master_report_id}", headers=h(tech_token), timeout=15)
        assert r.status_code == 403

    def test_tech_cannot_delete_master_report(self, s, tech_token):
        r = s.delete(f"{API}/reports/{TestReports._master_report_id}", headers=h(tech_token), timeout=15)
        assert r.status_code == 403

    def test_master_can_get_tech_report(self, s, master_token):
        r = s.get(f"{API}/reports/{TestReports._tech_report_id}", headers=h(master_token), timeout=15)
        assert r.status_code == 200

    def test_tech_can_delete_own(self, s, tech_token):
        r = s.delete(f"{API}/reports/{TestReports._tech_report_id}", headers=h(tech_token), timeout=15)
        assert r.status_code == 200
        # verify 404
        r2 = s.get(f"{API}/reports/{TestReports._tech_report_id}", headers=h(tech_token), timeout=15)
        assert r2.status_code == 404

    def test_master_delete_own(self, s, master_token):
        r = s.delete(f"{API}/reports/{TestReports._master_report_id}", headers=h(master_token), timeout=15)
        assert r.status_code == 200
