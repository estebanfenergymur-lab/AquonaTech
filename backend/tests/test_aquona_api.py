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
        assert "instalaciones" in data and "revisiones" in data and "ecofrog" in data
        # Iteration 5: 7 instalaciones + 7 revisiones + 1 ecofrog
        assert len(data["instalaciones"]) == 7, f"expected 7 instalaciones got {len(data['instalaciones'])}"
        assert len(data["revisiones"]) == 7, f"expected 7 revisiones got {len(data['revisiones'])}"
        assert len(data["ecofrog"]) == 1, f"expected 1 ecofrog got {len(data['ecofrog'])}"
        ids = {t["id"] for t in data["instalaciones"] + data["revisiones"] + data["ecofrog"]}
        expected = {"orion_2_0", "orion_antical", "orion_2_0_inst", "black_star",
                    "osmosis", "oslo", "fuentes", "smart_water", "ozono", "ecofrog_revision",
                    "fuentes_rev", "oslo_rev", "osmosis_rev", "osmosis_gold_rev", "ozono_rev"}
        assert expected == ids, f"missing/unexpected ids: got {ids}"
        # Each template exposes a non-null 'image' key
        for t in data["instalaciones"] + data["revisiones"] + data["ecofrog"]:
            assert t.get("image"), f"template {t['id']} has no image"
        # ecofrog_revision specifics on grouped payload
        eco = data["ecofrog"][0]
        assert eco["id"] == "ecofrog_revision"
        assert eco["category"] == "ecofrog"
        assert eco["image"] == "ozono"

    def test_ecofrog_revision_full(self, s, tech_token):
        r = s.get(f"{API}/templates/ecofrog_revision", headers=h(tech_token), timeout=15)
        assert r.status_code == 200, r.text
        t = r.json()
        assert t["id"] == "ecofrog_revision"
        assert t["category"] == "ecofrog"
        assert t["image"] == "ozono"
        # 6 sections
        titles = [s["title"] for s in t["sections"]]
        assert len(titles) == 6, f"expected 6 sections, got {len(titles)}: {titles}"
        assert "Datos generales" in titles
        assert "Estado y mediciones" in titles
        assert "Operaciones de mantenimiento" in titles
        assert "Incidencias" in titles
        assert "Recomendaciones al cliente" in titles
        # 'Estado final' section title contains 'Estado final'
        assert any("Estado final" in x for x in titles)

        # marca_modelo checklist options
        marca = None
        estado_final = None
        op_count = 0
        accesibilidad = None
        nivel_redox = None
        for sec in t["sections"]:
            for f in sec["fields"]:
                if f.get("key") == "marca_modelo":
                    marca = f
                if f.get("key") == "estado_final":
                    estado_final = f
                if f.get("key", "").startswith("op_"):
                    op_count += 1
                if f.get("key") == "accesibilidad_equipo":
                    accesibilidad = f
                if f.get("key") == "nivel_redox":
                    nivel_redox = f
        assert marca is not None and marca["type"] == "checklist"
        assert marca["options"] == ["EcofrogPro", "Dual Clean 2.0", "Ecofrog Industrial"]
        assert estado_final is not None and estado_final["type"] == "checklist"
        assert estado_final["options"] == [
            "Equipo operativo", "Operativo con observaciones",
            "Requiere intervención", "Fuera de garantía",
        ]
        assert op_count == 8, f"expected 8 op_* checklist items, got {op_count}"
        assert accesibilidad is not None and accesibilidad["type"] == "checkbox"
        assert nivel_redox is not None

    def test_new_iteration3_templates_full(self, s, tech_token):
        expected_images = {
            "orion_2_0_inst": "orion",
            "osmosis": "osmosis",
            "fuentes": "fuentes",
            "smart_water": "smartwater",
            "ozono": "ozono",
        }
        for tid, img in expected_images.items():
            r = s.get(f"{API}/templates/{tid}", headers=h(tech_token), timeout=15)
            assert r.status_code == 200, f"{tid}: {r.status_code} {r.text}"
            t = r.json()
            assert t["id"] == tid
            assert t.get("image") == img, f"{tid} image={t.get('image')} expected {img}"
            assert isinstance(t.get("sections"), list) and len(t["sections"]) >= 2
            for sec in t["sections"]:
                assert isinstance(sec.get("fields"), list) and len(sec["fields"]) >= 1

    def test_modelo_checklist_options(self, s, tech_token):
        expected = {
            "osmosis": ["RIO", "Rainbow", "Vyrta"],
            "fuentes": ["Rialta", "Pacific", "Marea"],
            "ozono": ["EcofrogPro", "Dual Clean 2.0", "Ecofrog Industrial"],
        }
        for tid, opts in expected.items():
            t = s.get(f"{API}/templates/{tid}", headers=h(tech_token), timeout=15).json()
            modelo_field = None
            for sec in t["sections"]:
                for f in sec["fields"]:
                    if f.get("key") == "modelo":
                        modelo_field = f
                        break
            assert modelo_field is not None, f"{tid} has no 'modelo' field"
            assert modelo_field["type"] == "checklist"
            assert modelo_field["options"] == opts, f"{tid} modelo options={modelo_field['options']}"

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


# ---------- Ecofrog report (iteration 4) ----------
class TestEcofrogReport:
    def test_create_and_get_ecofrog_report(self, s, tech_token):
        payload = {
            "template_id": "ecofrog_revision",
            "template_name": "Revisión Ecofrog",
            "category": "ecofrog",
            "values": {
                "n_contrato": "TEST-ECO-1",
                "razon_social": "TEST Ecofrog Client",
                "marca_modelo": "EcofrogPro",
                "nivel_redox": "650",
                "accesibilidad_equipo": True,
                "op_limpieza_general": "Realizada",
                "op_filtro_prefiltro": "Realizada",
                "op_nivel_redox": "Realizada",
                "op_sonda": "N.A.",
                "op_bomba": "Realizada",
                "op_fugas": "No",
                "op_programacion": "Realizada",
                "op_produccion_ozono": "Realizada",
                "estado_final": "Equipo operativo",
                "incidencias": "Ninguna",
                "recomendaciones": "Revisar en 6 meses",
            },
            "line_items": [{"name": "Revisión estándar", "price": 45.0, "qty": 1, "total": 45.0}],
            "subtotal": 45.0,
            "total": 45.0,
            "client_name": "TEST Ecofrog Client",
        }
        r = s.post(f"{API}/reports", headers=h(tech_token), json=payload, timeout=15)
        assert r.status_code == 200, r.text
        d = r.json()
        rid = d["id"]
        assert d["category"] == "ecofrog"
        assert d["template_id"] == "ecofrog_revision"
        assert d["values"]["marca_modelo"] == "EcofrogPro"
        assert d["values"]["estado_final"] == "Equipo operativo"

        # verify persistence via GET /reports (list) and GET /reports/{id}
        listr = s.get(f"{API}/reports", headers=h(tech_token), timeout=15).json()
        assert any(x["id"] == rid and x["category"] == "ecofrog" for x in listr)

        one = s.get(f"{API}/reports/{rid}", headers=h(tech_token), timeout=15)
        assert one.status_code == 200
        assert one.json()["category"] == "ecofrog"

        # cleanup
        dr = s.delete(f"{API}/reports/{rid}", headers=h(tech_token), timeout=15)
        assert dr.status_code == 200



# ---------- Integrations status (iteration 2) ----------
class TestIntegrationsStatus:
    def test_status_unconfigured(self, s, tech_token):
        r = s.get(f"{API}/integrations/status", headers=h(tech_token), timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data.get("business_central") is False
        assert data.get("infoges") is False

    def test_status_requires_auth(self, s):
        r = s.get(f"{API}/integrations/status", timeout=15)
        assert r.status_code in (401, 403)


# ---------- Clients (iteration 2) ----------
class TestClients:
    def test_list_seeded(self, s, tech_token):
        r = s.get(f"{API}/clients", headers=h(tech_token), timeout=15)
        assert r.status_code == 200
        clients = r.json()
        assert isinstance(clients, list) and len(clients) >= 5
        # All demo clients tagged source=local
        for c in clients:
            assert c["source"] == "local"

    def test_search_by_name_gar(self, s, tech_token):
        r = s.get(f"{API}/clients", headers=h(tech_token), params={"q": "gar"}, timeout=15)
        assert r.status_code == 200
        res = r.json()
        assert any("García" in c.get("apellido", "") or c.get("nombre") == "María" for c in res), res

    def test_search_by_n_cliente(self, s, tech_token):
        r = s.get(f"{API}/clients", headers=h(tech_token), params={"q": "CLI-1002"}, timeout=15)
        assert r.status_code == 200
        res = r.json()
        assert len(res) == 1 and res[0]["nombre"] == "Juan"
        assert res[0]["n_cliente"] == "CLI-1002"

    def test_search_by_n_contrato(self, s, tech_token):
        r = s.get(f"{API}/clients", headers=h(tech_token), params={"q": "CT-2047"}, timeout=15)
        assert r.status_code == 200
        res = r.json()
        assert len(res) == 1 and res[0]["nombre"] == "Lucía"
        assert res[0]["n_contrato"] == "CT-2047"

    def test_create_local_client(self, s, tech_token):
        import uuid as _u
        payload = {
            "nombre": "TEST",
            "apellido": f"Cliente-{_u.uuid4().hex[:6]}",
            "poblacion": "Madrid",
            "direccion": "C/ Test 1",
            "telefono": "600000000",
            "tipo": "financiado",
            "n_cliente": f"TEST-{_u.uuid4().hex[:6]}",
            "n_contrato": f"CT-TEST-{_u.uuid4().hex[:6]}",
        }
        r = s.post(f"{API}/clients", headers=h(tech_token), json=payload, timeout=15)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["source"] == "local"
        assert d["tipo"] == "financiado"
        assert d["n_cliente"] == payload["n_cliente"]
        # Verify GET persistence via search
        r2 = s.get(f"{API}/clients", headers=h(tech_token), params={"q": payload["n_cliente"]}, timeout=15)
        assert r2.status_code == 200
        assert any(c["id"] == d["id"] for c in r2.json())


# ---------- Reports w/ photos + Infoges (iteration 2) ----------
class TestReportsPhotosInfoges:
    _report_id = None

    def test_create_report_with_photos(self, s, tech_token):
        tiny_b64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABAQMAAAAl21bKAAAAA1BMVEUAAACnej3aAAAAAXRSTlMAQObYZgAAAApJREFUCNdjYAAAAAIAAeIhvDMAAAAASUVORK5CYII="
        payload = {
            "template_id": "oslo",
            "template_name": "OSLO",
            "category": "instalaciones",
            "values": {"n_contrato": "CT-2047"},
            "line_items": [{"name": "Instalación", "price": 100.0, "qty": 1, "total": 100.0}],
            "subtotal": 100.0,
            "total": 100.0,
            "client_name": "TEST Cliente",
            "equipment_photo": f"data:image/png;base64,{tiny_b64}",
            "photos": [f"data:image/png;base64,{tiny_b64}", f"data:image/png;base64,{tiny_b64}"],
        }
        r = s.post(f"{API}/reports", headers=h(tech_token), json=payload, timeout=15)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["equipment_photo"] and d["equipment_photo"].startswith("data:image/png;base64,")
        assert isinstance(d["photos"], list) and len(d["photos"]) == 2
        TestReportsPhotosInfoges._report_id = d["id"]

    def test_list_reports_returns_photos(self, s, tech_token):
        r = s.get(f"{API}/reports", headers=h(tech_token), timeout=15)
        assert r.status_code == 200
        got = [rep for rep in r.json() if rep["id"] == TestReportsPhotosInfoges._report_id]
        assert got, "report just created not found in list"
        rep = got[0]
        assert rep.get("equipment_photo")
        assert isinstance(rep.get("photos"), list) and len(rep["photos"]) == 2

    def test_send_infoges_unconfigured_returns_400(self, s, tech_token):
        rid = TestReportsPhotosInfoges._report_id
        assert rid, "no report id available"
        body = {"pdf_base64": "JVBERi0=", "username": "x", "password": "y"}
        r = s.post(f"{API}/reports/{rid}/send-infoges", headers=h(tech_token), json=body, timeout=15)
        assert r.status_code == 400, r.text
        detail = r.json().get("detail", "")
        assert "Infoges" in detail and "configurado" in detail.lower(), detail

    def test_send_infoges_unknown_report_returns_404(self, s, tech_token):
        body = {"pdf_base64": "JVBERi0=", "username": "x", "password": "y"}
        r = s.post(f"{API}/reports/does-not-exist-id/send-infoges", headers=h(tech_token), json=body, timeout=15)
        assert r.status_code == 404, r.text

    def test_cleanup_report(self, s, tech_token):
        rid = TestReportsPhotosInfoges._report_id
        if rid:
            r = s.delete(f"{API}/reports/{rid}", headers=h(tech_token), timeout=15)
            assert r.status_code == 200


# ---------- Iteration 5: New revision templates ----------
class TestIteration5Revisions:
    def test_fuentes_rev_full(self, s, tech_token):
        r = s.get(f"{API}/templates/fuentes_rev", headers=h(tech_token), timeout=15)
        assert r.status_code == 200, r.text
        t = r.json()
        assert t["category"] == "revisiones"
        assert t["image"] == "fuentes"
        # find modelo checklist
        modelo = None
        for sec in t["sections"]:
            for f in sec["fields"]:
                if f.get("key") == "modelo":
                    modelo = f
        assert modelo and modelo["options"] == [
            "Rialta", "Rialta XS", "Pacific", "Pacific XS", "Marea", "Fresh", "Fresh XS"
        ]

    def test_oslo_rev_full(self, s, tech_token):
        r = s.get(f"{API}/templates/oslo_rev", headers=h(tech_token), timeout=15)
        assert r.status_code == 200
        t = r.json()
        assert t["category"] == "revisiones" and t["image"] == "osmosis"
        titles = [sec["title"] for sec in t["sections"]]
        assert "Datos del cliente" in titles
        assert "Elementos a revisar o sustituir" in titles

    def test_osmosis_rev_full(self, s, tech_token):
        t = s.get(f"{API}/templates/osmosis_rev", headers=h(tech_token), timeout=15).json()
        modelo = None
        for sec in t["sections"]:
            for f in sec["fields"]:
                if f.get("key") == "modelo":
                    modelo = f
        assert modelo and modelo["options"] == [
            "RIO", "Rainbow", "Vyrta", "Rain", "8G", "Gold Pro", "I-Pure"
        ]

    def test_osmosis_gold_rev_full(self, s, tech_token):
        t = s.get(f"{API}/templates/osmosis_gold_rev", headers=h(tech_token), timeout=15).json()
        keys = {f["key"] for sec in t["sections"] for f in sec["fields"]}
        assert "vaciado_sistema" in keys and "tres_vaciados" in keys

    def test_ozono_rev_full(self, s, tech_token):
        r = s.get(f"{API}/templates/ozono_rev", headers=h(tech_token), timeout=15)
        assert r.status_code == 200
        t = r.json()
        titles = [sec["title"] for sec in t["sections"]]
        assert "Desperfectos de conexiones" in titles
        assert "Cambio de filtros" in titles
        # Bien/Mal checklists in Desperfectos
        desperfectos = [sec for sec in t["sections"] if sec["title"] == "Desperfectos de conexiones"][0]
        assert len(desperfectos["fields"]) == 7
        for f in desperfectos["fields"]:
            assert f["type"] == "checklist" and f["options"] == ["Bien", "Mal"]
        # Cambio de filtros
        cambio = [sec for sec in t["sections"] if sec["title"] == "Cambio de filtros"][0]
        keys = {f["key"] for f in cambio["fields"]}
        assert "estado_filtro" in keys and "cambio_filtros" in keys


# ---------- Iteration 5: Ecofrog tasks CRUD ----------
class TestEcofrogTasks:
    _tid = None

    def test_get_tasks_seeded(self, s, tech_token):
        r = s.get(f"{API}/ecofrog-tasks", headers=h(tech_token), timeout=15)
        assert r.status_code == 200
        tasks = r.json()
        assert isinstance(tasks, list) and len(tasks) >= 8

    def test_tech_cannot_create(self, s, tech_token):
        r = s.post(f"{API}/ecofrog-tasks", headers=h(tech_token),
                   json={"label": "TEST_forbidden_task"}, timeout=15)
        assert r.status_code == 403

    def test_tech_cannot_update(self, s, tech_token, master_token):
        # create as master
        r = s.post(f"{API}/ecofrog-tasks", headers=h(master_token),
                   json={"label": "TEST_temp_task_x"}, timeout=15)
        assert r.status_code == 200
        tid = r.json()["id"]
        rr = s.put(f"{API}/ecofrog-tasks/{tid}", headers=h(tech_token),
                   json={"label": "hacked"}, timeout=15)
        assert rr.status_code == 403
        # cleanup
        s.delete(f"{API}/ecofrog-tasks/{tid}", headers=h(master_token), timeout=15)

    def test_tech_cannot_delete(self, s, tech_token, master_token):
        r = s.post(f"{API}/ecofrog-tasks", headers=h(master_token),
                   json={"label": "TEST_temp_task_y"}, timeout=15)
        tid = r.json()["id"]
        rr = s.delete(f"{API}/ecofrog-tasks/{tid}", headers=h(tech_token), timeout=15)
        assert rr.status_code == 403
        s.delete(f"{API}/ecofrog-tasks/{tid}", headers=h(master_token), timeout=15)

    def test_master_crud_and_template_injection(self, s, master_token, tech_token):
        # Create
        r = s.post(f"{API}/ecofrog-tasks", headers=h(master_token),
                   json={"label": "TEST_extra_task"}, timeout=15)
        assert r.status_code == 200
        tid = r.json()["id"]
        assert r.json()["label"] == "TEST_extra_task"

        # Verify template dynamically includes it
        tpl = s.get(f"{API}/templates/ecofrog_revision", headers=h(tech_token), timeout=15).json()
        ops_section = [sec for sec in tpl["sections"] if sec["title"] == "Operaciones de mantenimiento"][0]
        labels = [f["label"] for f in ops_section["fields"]]
        assert "TEST_extra_task" in labels

        # PUT edit
        r2 = s.put(f"{API}/ecofrog-tasks/{tid}", headers=h(master_token),
                   json={"label": "TEST_extra_task_edited"}, timeout=15)
        assert r2.status_code == 200 and r2.json()["label"] == "TEST_extra_task_edited"

        # Verify edit in template
        tpl2 = s.get(f"{API}/templates/ecofrog_revision", headers=h(tech_token), timeout=15).json()
        ops2 = [sec for sec in tpl2["sections"] if sec["title"] == "Operaciones de mantenimiento"][0]
        labels2 = [f["label"] for f in ops2["fields"]]
        assert "TEST_extra_task_edited" in labels2

        # DELETE
        r3 = s.delete(f"{API}/ecofrog-tasks/{tid}", headers=h(master_token), timeout=15)
        assert r3.status_code == 200
        # Confirm gone from template
        tpl3 = s.get(f"{API}/templates/ecofrog_revision", headers=h(tech_token), timeout=15).json()
        ops3 = [sec for sec in tpl3["sections"] if sec["title"] == "Operaciones de mantenimiento"][0]
        labels3 = [f["label"] for f in ops3["fields"]]
        assert "TEST_extra_task_edited" not in labels3


# ---------- Iteration 5: Help resources CRUD ----------
class TestResources:
    def test_get_resources_auth(self, s, tech_token):
        r = s.get(f"{API}/resources", headers=h(tech_token), timeout=15)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_get_resources_requires_auth(self, s):
        r = s.get(f"{API}/resources", timeout=15)
        assert r.status_code in (401, 403)

    def test_tech_cannot_create(self, s, tech_token):
        r = s.post(f"{API}/resources", headers=h(tech_token),
                   json={"title": "TEST_forbidden", "type": "manual", "url": "https://x.com"}, timeout=15)
        assert r.status_code == 403

    def test_master_crud(self, s, master_token, tech_token):
        # Create manual
        m = s.post(f"{API}/resources", headers=h(master_token),
                   json={"title": "TEST Manual", "type": "manual",
                         "url": "https://example.com/manual.pdf",
                         "description": "Test manual"}, timeout=15)
        assert m.status_code == 200
        manual = m.json()
        assert manual["type"] == "manual" and manual["title"] == "TEST Manual"
        mid = manual["id"]

        # Create video
        v = s.post(f"{API}/resources", headers=h(master_token),
                   json={"title": "TEST Video", "type": "video",
                         "url": "https://youtube.com/watch?v=abc"}, timeout=15)
        assert v.status_code == 200
        vid = v.json()["id"]

        # Tech can GET
        got = s.get(f"{API}/resources", headers=h(tech_token), timeout=15).json()
        ids = {x["id"] for x in got}
        assert mid in ids and vid in ids

        # Tech cannot update
        rr = s.put(f"{API}/resources/{mid}", headers=h(tech_token),
                   json={"title": "hack", "type": "manual", "url": "x"}, timeout=15)
        assert rr.status_code == 403

        # Master update
        up = s.put(f"{API}/resources/{mid}", headers=h(master_token),
                   json={"title": "TEST Manual v2", "type": "manual",
                         "url": "https://example.com/manual-v2.pdf"}, timeout=15)
        assert up.status_code == 200 and up.json()["title"] == "TEST Manual v2"

        # Tech cannot delete
        td = s.delete(f"{API}/resources/{mid}", headers=h(tech_token), timeout=15)
        assert td.status_code == 403

        # Master delete both
        d1 = s.delete(f"{API}/resources/{mid}", headers=h(master_token), timeout=15)
        d2 = s.delete(f"{API}/resources/{vid}", headers=h(master_token), timeout=15)
        assert d1.status_code == 200 and d2.status_code == 200

        # Verify gone
        after = s.get(f"{API}/resources", headers=h(master_token), timeout=15).json()
        after_ids = {x["id"] for x in after}
        assert mid not in after_ids and vid not in after_ids

    def test_delete_notfound(self, s, master_token):
        r = s.delete(f"{API}/resources/does-not-exist", headers=h(master_token), timeout=15)
        assert r.status_code == 404

