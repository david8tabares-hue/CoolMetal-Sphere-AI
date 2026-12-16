from openpyxl import load_workbook

from app import finance


def add(c, **kw):
    body = {"type": "egreso", "amount": 10, "category": "Alimentación", "description": "x",
            "date": "2026-03-01", "method": "Efectivo", **kw}
    r = c.post("/api/movements", json=body)
    assert r.status_code == 201, r.text
    return r.json()


def excel_rows(path):
    wb = load_workbook(path)
    ws = wb["Movimientos"]
    rows = [[c.value for c in r] for r in ws.iter_rows(min_row=2) if r[0].value is not None]
    return wb, rows


def test_crud_updates_balances_and_excel(client):
    assert client.excel_path.exists()           # se crea al arrancar
    a = add(client, type="ingreso", amount=1500.55, category="Salario", description="Nómina", date="2026-03-01", method="Transferencia")
    b = add(client, amount=200.20, category="Alimentación", description="Súper", date="2026-03-02")
    c = add(client, amount=99.99, category="Entretenimiento", description="Cine", date="2026-02-15", method="Tarjeta")

    k = client.get("/api/summary?today=2026-03-20").json()["kpis"]
    assert (k["ingresos_totales"], k["egresos_totales"], k["balance"]) == (1500.55, 300.19, 1200.36)
    assert k["ingresos_mes"] == 1500.55 and k["egresos_mes"] == 200.2

    wb, rows = excel_rows(client.excel_path)
    assert wb.sheetnames == ["Movimientos", "Resumen mensual", "Categorías", "Dashboard"]
    assert [r[0] for r in rows] == [c["id"], a["id"], b["id"]]          # orden cronológico
    assert rows[0][2:6] == ["Egreso", "Entretenimiento", "Cine", "Tarjeta"]
    assert [r[8] for r in rows] == [-99.99, 1400.56, 1200.36]
    assert rows[1][6] == 1500.55 and rows[1][7] is None

    # Editar: cambia la cantidad y el tipo
    r = client.put(f"/api/movements/{c['id']}", json={"type": "ingreso", "amount": 50, "category": "Ventas",
                                                      "description": "Venta", "date": "2026-02-15", "method": "Efectivo"})
    assert r.status_code == 200
    k = client.get("/api/summary?today=2026-03-20").json()["kpis"]
    assert k["balance"] == 1500.55 + 50 - 200.2
    _, rows = excel_rows(client.excel_path)
    assert rows[0][2:8] == ["Ingreso", "Ventas", "Venta", "Efectivo", 50, None]
    assert rows[-1][8] == round(1500.55 + 50 - 200.2, 2)

    # Eliminar
    assert client.delete(f"/api/movements/{a['id']}").status_code == 200
    assert client.delete(f"/api/movements/{a['id']}").status_code == 404
    k = client.get("/api/summary?today=2026-03-20").json()["kpis"]
    assert k["balance"] == -150.2 and k["estado"] == "negativo"
    _, rows = excel_rows(client.excel_path)
    assert len(rows) == 2 and rows[-1][8] == -150.2


def test_excel_matches_app_exactly(client):
    import random
    rnd = random.Random(7)
    cats = client.get("/api/meta").json()["categories"]
    for i in range(80):
        t = rnd.choice(["ingreso", "egreso"])
        add(client, type=t, amount=round(rnd.uniform(1, 900), 2), category=rnd.choice(cats[t]),
            date=f"2026-{rnd.randint(1, 12):02d}-{rnd.randint(1, 28):02d}", description=f"m{i}")
    api_rows = client.get("/api/movements?sort=date&order=asc").json()["items"]
    resp = client.get("/api/export.xlsx")
    assert resp.status_code == 200 and resp.content[:2] == b"PK"
    wb, rows = excel_rows(client.excel_path)
    assert len(rows) == len(api_rows) == 80
    for x, r in zip(api_rows, rows):
        assert r[0] == x["id"] and r[1].date().isoformat() == x["date"]
        assert r[3] == x["category"] and r[4] == x["description"] and r[5] == x["method"]
        assert (r[6] or 0) == x["ingreso"] and (r[7] or 0) == x["egreso"] and r[8] == x["balance"]

    summary = client.get("/api/summary?today=2026-12-16").json()
    ms = wb["Resumen mensual"]
    for i, m in enumerate(summary["monthly"], 2):
        assert [ms.cell(i, c).value for c in (2, 3, 4, 5, 8)] == [m["month"], m["ingresos"], m["egresos"], m["balance"], m["balance_acumulado"]]
    total_row = len(summary["monthly"]) + 2
    k = summary["kpis"]
    assert ms.cell(total_row, 3).value == k["ingresos_totales"] and ms.cell(total_row, 5).value == k["balance"]

    cs = wb["Categorías"]
    cats_api = client.get("/api/stats?group=year").json()["categorias"]
    for i, ccat in enumerate(cats_api, 3):
        assert cs.cell(i, 1).value == ccat["category"] and cs.cell(i, 2).value == ccat["total"]

    dash = wb["Dashboard"]
    vals = {dash.cell(r, 1).value: dash.cell(r, 2).value for r in range(5, 16)}
    assert vals["Ingresos totales"] == k["ingresos_totales"] and vals["Balance actual"] == k["balance"]
    assert len(dash._charts) == 4


def test_filters_and_sorting(client):
    add(client, amount=5, description="Pan", date="2026-01-03")
    add(client, amount=50, description="Gasolina", category="Transporte", date="2026-01-10")
    add(client, type="ingreso", amount=500, category="Salario", description="Pago", date="2026-02-01")
    j = client.get("/api/movements", params={"q": "gaso"}).json()
    assert [m["description"] for m in j["items"]] == ["Gasolina"]
    j = client.get("/api/movements", params={"type": "egreso", "sort": "amount", "order": "desc"}).json()
    assert [m["amount"] for m in j["items"]] == [50, 5] and j["totals"]["egresos"] == 55
    j = client.get("/api/movements", params={"from": "2026-01-05", "to": "2026-01-31"}).json()
    assert j["count"] == 1
    assert client.get("/api/movements", params={"category": "Salario"}).json()["count"] == 1


def test_validation(client):
    bad = {"type": "ingreso", "amount": 10, "category": "Alimentación", "date": "2026-01-01", "method": "Efectivo"}
    assert client.post("/api/movements", json=bad).status_code == 422
    assert client.post("/api/movements", json={**bad, "category": "Salario", "amount": -3}).status_code == 422
    assert client.post("/api/movements", json={**bad, "category": "Salario", "method": "Bitcoin"}).status_code == 422
    assert client.put("/api/movements/999", json={**bad, "category": "Salario"}).status_code == 404


def test_persistence_across_restart(client):
    add(client, amount=42, description="persistente")
    from app import db, main
    from fastapi.testclient import TestClient
    db.reset_engine()
    with TestClient(main.app) as c2:
        assert c2.get("/api/movements").json()["items"][0]["description"] == "persistente"


def test_basic_auth(client, monkeypatch):
    from app import config
    monkeypatch.setattr(config, "APP_USER", "yo")
    monkeypatch.setattr(config, "APP_PASSWORD", "secreta")
    assert client.get("/api/meta").status_code == 401
    assert client.get("/api/meta", auth=("yo", "secreta")).status_code == 200
    assert client.get("/api/health").status_code == 200
