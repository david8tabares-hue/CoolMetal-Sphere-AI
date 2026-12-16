from datetime import date

from app import finance


def mv(i, d, t, amt, cat="Otros gastos"):
    return {"id": i, "date": d, "type": t, "amount": amt, "category": cat, "method": "Efectivo", "description": ""}


def test_running_balance_and_float_precision():
    movs = [mv(1, "2026-01-01", "ingreso", 0.1, "Salario"), mv(2, "2026-01-01", "ingreso", 0.2, "Salario"),
            mv(3, "2026-01-02", "egreso", 0.3)]
    rows = finance.with_running_balance(movs)
    assert [r["balance"] for r in rows] == [0.1, 0.3, 0.0]
    k = finance.summary(movs, date(2026, 1, 15))["kpis"]
    assert k["balance"] == 0 and k["estado"] == "equilibrio"


def test_status_messages():
    pos = finance.summary([mv(1, "2026-03-01", "ingreso", 1000, "Salario"), mv(2, "2026-03-02", "egreso", 400)], date(2026, 3, 20))
    assert pos["kpis"]["estado"] == "positivo"
    assert any("Tu situación financiera es positiva" in a["message"] for a in pos["alerts"])
    assert any("ahorrados" in a["message"] and "60%" in a["message"] for a in pos["alerts"])
    neg = finance.summary([mv(1, "2026-03-01", "ingreso", 100, "Salario"), mv(2, "2026-03-02", "egreso", 150)], date(2026, 3, 20))
    assert neg["kpis"]["estado"] == "negativo"
    assert any("Estás en números rojos" in a["message"] for a in neg["alerts"])
    eq = finance.summary([mv(1, "2026-03-01", "ingreso", 100, "Salario"), mv(2, "2026-03-02", "egreso", 100)], date(2026, 3, 20))
    assert any(a["title"] == "Punto de equilibrio" for a in eq["alerts"])


def test_high_spend_category_and_month_increase():
    movs = [
        mv(1, "2026-02-01", "ingreso", 1000, "Salario"), mv(2, "2026-02-03", "egreso", 300, "Alimentación"),
        mv(3, "2026-03-01", "ingreso", 1000, "Salario"), mv(4, "2026-03-05", "egreso", 600, "Entretenimiento"),
        mv(5, "2026-03-06", "egreso", 250, "Transporte"),
    ]
    s = finance.summary(movs, date(2026, 3, 20))
    k = s["kpis"]
    assert k["ingresos_mes"] == 1000 and k["egresos_mes"] == 850 and k["egresos_mes_anterior"] == 300
    assert k["gasto_pct_mes"] == 85.0 and k["gasto_pct"] == 57.5
    msgs = " | ".join(a["message"] for a in s["alerts"])
    assert "Cuidado: tus gastos representan el 85% de tus ingresos" in msgs
    assert "Tu categoría con mayor gasto este mes es entretenimiento" in msgs
    assert "Estás gastando demasiado en entretenimiento" in msgs
    assert "superan los del mes anterior" in msgs and "183,3%" in msgs


def test_saldo_disponible_excludes_future():
    movs = [mv(1, "2026-03-01", "ingreso", 500, "Salario"), mv(2, "2026-04-10", "egreso", 200)]
    k = finance.summary(movs, date(2026, 3, 20))["kpis"]
    assert k["balance"] == 300 and k["saldo_disponible"] == 500


def test_monthly_and_categories():
    movs = [mv(1, "2026-01-05", "ingreso", 2000, "Salario"), mv(2, "2026-01-06", "egreso", 500, "Salud"),
            mv(3, "2026-02-01", "egreso", 2500, "Deudas")]
    ms = finance.monthly_summary(movs)
    assert ms[0] == {"month": "2026-01", "label": "Enero 2026", "ingresos": 2000.0, "egresos": 500.0, "balance": 1500.0,
                     "ahorro_pct": 75.0, "gasto_pct": 25.0, "balance_acumulado": 1500.0}
    assert ms[1]["balance_acumulado"] == -1000 and ms[1]["ahorro_pct"] is None
    cats = finance.category_breakdown(movs)
    assert cats[0]["category"] == "Deudas" and cats[0]["pct"] == 83.33


def test_stats_groups_fill_gaps_and_opening_balance():
    movs = [mv(1, "2026-01-01", "ingreso", 100, "Salario"), mv(2, "2026-01-20", "egreso", 30),
            mv(3, "2026-03-01", "egreso", 10)]
    s = finance.stats(movs, "month")
    assert [b["key"] for b in s["series"]] == ["2026-01", "2026-02", "2026-03"]
    assert [b["balance_acumulado"] for b in s["series"]] == [70, 70, 60]
    w = finance.stats(movs, "week", date(2026, 1, 15), date(2026, 1, 31))
    assert w["series"][0]["key"] == "2026-01-12" and w["series"][0]["balance_acumulado"] == 100
    assert w["totales"] == {"ingresos": 0, "egresos": 30, "balance": -30}
    d = finance.stats(movs, "day", date(2026, 1, 1), date(2026, 1, 3))
    assert len(d["series"]) == 3
    y = finance.stats(movs, "year")
    assert y["series"][0]["egresos"] == 40
