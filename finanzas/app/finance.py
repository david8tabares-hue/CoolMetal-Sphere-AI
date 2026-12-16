"""Cálculos financieros y análisis inteligente.

Todo se calcula en centavos enteros; las funciones públicas devuelven importes
en unidades (float con 2 decimales) listos para la API y para el Excel.
"""
from __future__ import annotations

from collections import OrderedDict, defaultdict
from datetime import date, timedelta

from . import config

MONTHS_ES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
             "agosto", "septiembre", "octubre", "noviembre", "diciembre"]

HIGH_SPEND_PCT = 80          # alerta "Cuidado" a partir de este % de gasto
CATEGORY_SHARE_PCT = 40      # categoría que concentra >40 % de los gastos del mes
CATEGORY_INCOME_PCT = 30     # o que consume >30 % de los ingresos del mes


def cents(m: dict) -> int:
    return int(round(float(m["amount"]) * 100))


def money(c: int) -> float:
    return round(c / 100, 2)


def pct(part: int, whole: int) -> float | None:
    return round(part * 100 / whole, 2) if whole else None


def _d(m) -> date:
    return m["date"] if isinstance(m["date"], date) else date.fromisoformat(m["date"])


def sort_movements(movs: list[dict]) -> list[dict]:
    return sorted(movs, key=lambda m: (_d(m), m.get("id") or 0))


def with_running_balance(movs: list[dict]) -> list[dict]:
    """Movimientos ordenados por fecha con columnas ingreso/egreso/balance acumulado."""
    out, bal = [], 0
    for m in sort_movements(movs):
        c = cents(m)
        inc = c if m["type"] == "ingreso" else 0
        exp = c if m["type"] == "egreso" else 0
        bal += inc - exp
        out.append({**m, "ingreso": money(inc), "egreso": money(exp), "balance": money(bal)})
    return out


def _sum(movs, typ, pred=lambda m: True) -> int:
    return sum(cents(m) for m in movs if m["type"] == typ and pred(m))


def month_key(d: date) -> str:
    return f"{d.year:04d}-{d.month:02d}"


def month_label(key: str) -> str:
    y, m = key.split("-")
    return f"{MONTHS_ES[int(m) - 1].capitalize()} {y}"


def prev_month_key(d: date) -> str:
    first = d.replace(day=1)
    return month_key(first - timedelta(days=1))


def status_of(inc: int, exp: int) -> str:
    if inc > exp:
        return "positivo"
    if inc == exp:
        return "equilibrio"
    return "negativo"


# --------------------------------------------------------------------- resumenes
def monthly_summary(movs: list[dict]) -> list[dict]:
    data: dict[str, dict] = defaultdict(lambda: {"inc": 0, "exp": 0})
    for m in movs:
        data[month_key(_d(m))]["inc" if m["type"] == "ingreso" else "exp"] += cents(m)
    out, acc = [], 0
    for k in sorted(data):
        inc, exp = data[k]["inc"], data[k]["exp"]
        acc += inc - exp
        out.append({
            "month": k, "label": month_label(k),
            "ingresos": money(inc), "egresos": money(exp), "balance": money(inc - exp),
            "ahorro_pct": pct(inc - exp, inc), "gasto_pct": pct(exp, inc),
            "balance_acumulado": money(acc),
        })
    return out


def category_breakdown(movs: list[dict], typ: str = "egreso", month: str | None = None) -> list[dict]:
    sel = [m for m in movs if m["type"] == typ and (month is None or month_key(_d(m)) == month)]
    total = sum(cents(m) for m in sel)
    agg: dict[str, list[int]] = defaultdict(lambda: [0, 0])
    for m in sel:
        agg[m["category"]][0] += cents(m)
        agg[m["category"]][1] += 1
    rows = [{"category": k, "total": money(v[0]), "count": v[1], "pct": pct(v[0], total)}
            for k, v in agg.items()]
    return sorted(rows, key=lambda r: (-r["total"], r["category"]))


# --------------------------------------------------------------------- dashboard
def summary(movs: list[dict], today: date | None = None) -> dict:
    today = today or date.today()
    mk, pk = month_key(today), prev_month_key(today)
    inc, exp = _sum(movs, "ingreso"), _sum(movs, "egreso")
    in_month = lambda m: month_key(_d(m)) == mk      # noqa: E731
    in_prev = lambda m: month_key(_d(m)) == pk       # noqa: E731
    until_today = lambda m: _d(m) <= today           # noqa: E731
    m_inc, m_exp = _sum(movs, "ingreso", in_month), _sum(movs, "egreso", in_month)
    p_exp = _sum(movs, "egreso", in_prev)
    avail = _sum(movs, "ingreso", until_today) - _sum(movs, "egreso", until_today)
    cats_month = category_breakdown(movs, "egreso", mk)

    kpis = {
        "ingresos_totales": money(inc),
        "egresos_totales": money(exp),
        "balance": money(inc - exp),
        "ingresos_mes": money(m_inc),
        "egresos_mes": money(m_exp),
        "balance_mes": money(m_inc - m_exp),
        "egresos_mes_anterior": money(p_exp),
        "gasto_pct": pct(exp, inc),
        "gasto_pct_mes": pct(m_exp, m_inc),
        "ahorro_mes": money(m_inc - m_exp),
        "ahorro_pct_mes": pct(m_inc - m_exp, m_inc),
        "saldo_disponible": money(avail),
        "estado": status_of(inc, exp),
        "mes": mk, "mes_label": month_label(mk), "num_movimientos": len(movs),
    }
    return {"kpis": kpis, "alerts": alerts(movs, today, kpis, cats_month, m_inc, m_exp, p_exp)}


def _fmt(c: int) -> str:
    s = f"{abs(c) / 100:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return ("-" if c < 0 else "") + config.CURRENCY_SYMBOL + s


def _p(v: float) -> str:
    return f"{v:.1f}".rstrip("0").rstrip(".").replace(".", ",") + "%"


def alerts(movs, today, kpis, cats_month, m_inc, m_exp, p_exp) -> list[dict]:
    out: list[dict] = []
    add = lambda level, title, msg: out.append({"level": level, "title": title, "message": msg})  # noqa: E731
    if not movs:
        add("info", "Sin movimientos", "Registra tu primer ingreso o gasto para empezar el análisis.")
        return out

    inc = int(round(kpis["ingresos_totales"] * 100))
    exp = int(round(kpis["egresos_totales"] * 100))
    st = kpis["estado"]
    if st == "positivo":
        add("success", "Balance positivo",
            "Tu situación financiera es positiva. Has gastado menos de lo que has ingresado "
            f"(balance de {_fmt(inc - exp)}).")
    elif st == "equilibrio":
        add("warning", "Punto de equilibrio",
            "Estás en punto de equilibrio: tus egresos son iguales a tus ingresos.")
    else:
        add("danger", "Números rojos",
            f"Estás en números rojos. Tus egresos superan tus ingresos en {_fmt(exp - inc)}.")

    label = kpis["mes_label"].split(" ")[0].lower()
    # Porcentaje de gasto del mes (o global si este mes no hay ingresos).
    if m_inc > 0:
        gp = m_exp * 100 / m_inc
        if gp > 100:
            add("danger", "Gasto del mes por encima de tus ingresos",
                f"En {label} has gastado el {_p(gp)} de lo que has ingresado.")
        elif gp >= HIGH_SPEND_PCT:
            add("warning", "Gasto elevado",
                f"Cuidado: tus gastos representan el {_p(gp)} de tus ingresos este mes.")
    elif m_exp > 0:
        add("warning", "Gastos sin ingresos este mes",
            f"Llevas {_fmt(m_exp)} gastados en {label} y aún no registras ingresos este mes.")

    # Ahorro del mes.
    if m_inc > 0 and m_inc > m_exp:
        add("success", "Estás ahorrando",
            f"Este mes llevas ahorrados {_fmt(m_inc - m_exp)}, el {_p((m_inc - m_exp) * 100 / m_inc)} "
            "de tus ingresos.")

    # Categorías.
    if cats_month:
        top = cats_month[0]
        add("info", "Mayor gasto del mes",
            f"Tu categoría con mayor gasto este mes es {top['category'].lower()} "
            f"({_fmt(int(round(top['total'] * 100)))}, {_p(top['pct'])} de tus gastos).")
        flagged = 0
        for c in cats_month:
            cc = int(round(c["total"] * 100))
            share_inc = cc * 100 / m_inc if m_inc else None
            # Concentra casi todo el gasto, o se come una parte grande de los
            # ingresos siendo además una categoría relevante del gasto.
            concentrated = len(cats_month) > 1 and c["pct"] > CATEGORY_SHARE_PCT
            heavy = share_inc is not None and share_inc > CATEGORY_INCOME_PCT and c["pct"] >= 25
            if (concentrated or heavy) and flagged < 2:
                flagged += 1
                detail = f"{_p(c['pct'])} de tus gastos del mes"
                if share_inc is not None:
                    detail += f" y {_p(share_inc)} de tus ingresos"
                add("warning", f"Gasto alto en {c['category']}",
                    f"Estás gastando demasiado en {c['category'].lower()}: {detail}.")

    # Comparación con el mes anterior.
    if p_exp > 0 and m_exp > p_exp:
        add("warning", "Tus gastos aumentaron",
            f"Tus gastos de {label} ({_fmt(m_exp)}) superan los del mes anterior ({_fmt(p_exp)}) "
            f"en un {_p((m_exp - p_exp) * 100 / p_exp)}.")
    elif p_exp > 0 and m_exp < p_exp:
        add("info", "Gastas menos que el mes pasado",
            f"Llevas {_fmt(p_exp - m_exp)} menos de gasto que el mes anterior.")
    return out


# --------------------------------------------------------------------- estadísticas
def bucket_key(d: date, group: str) -> str:
    if group == "day":
        return d.isoformat()
    if group == "week":
        return (d - timedelta(days=d.weekday())).isoformat()
    if group == "year":
        return f"{d.year:04d}"
    return month_key(d)


def bucket_label(key: str, group: str) -> str:
    if group == "day":
        d = date.fromisoformat(key)
        return f"{d.day} {MONTHS_ES[d.month - 1][:3]} {d.year}"
    if group == "week":
        d = date.fromisoformat(key)
        return f"Sem. {d.day} {MONTHS_ES[d.month - 1][:3]} {d.year}"
    if group == "year":
        return key
    return month_label(key)


def _next_bucket(key: str, group: str) -> str:
    if group == "day":
        return (date.fromisoformat(key) + timedelta(days=1)).isoformat()
    if group == "week":
        return (date.fromisoformat(key) + timedelta(days=7)).isoformat()
    if group == "year":
        return f"{int(key) + 1:04d}"
    y, m = map(int, key.split("-"))
    return f"{y + (m == 12):04d}-{m % 12 + 1:02d}"


def stats(movs: list[dict], group: str = "month", start: date | None = None,
          end: date | None = None) -> dict:
    if group not in {"day", "week", "month", "year"}:
        group = "month"
    ordered = sort_movements(movs)
    # El balance acumulado tiene en cuenta todo lo anterior al rango.
    opening = sum(cents(m) * (1 if m["type"] == "ingreso" else -1)
                  for m in ordered if start and _d(m) < start)
    sel = [m for m in ordered if (not start or _d(m) >= start) and (not end or _d(m) <= end)]

    buckets: "OrderedDict[str, dict]" = OrderedDict()
    if sel:
        k, last = bucket_key(start or _d(sel[0]), group), bucket_key(end or _d(sel[-1]), group)
        for _ in range(1000):                       # rellena periodos vacíos
            buckets[k] = {"inc": 0, "exp": 0, "cats": defaultdict(int)}
            if k >= last:
                break
            k = _next_bucket(k, group)
    for m in sel:
        b = buckets.setdefault(bucket_key(_d(m), group), {"inc": 0, "exp": 0, "cats": defaultdict(int)})
        if m["type"] == "ingreso":
            b["inc"] += cents(m)
        else:
            b["exp"] += cents(m)
            b["cats"][m["category"]] += cents(m)

    series, acc, prev_exp = [], opening, None
    for k in sorted(buckets):
        b = buckets[k]
        acc += b["inc"] - b["exp"]
        series.append({
            "key": k, "label": bucket_label(k, group),
            "ingresos": money(b["inc"]), "egresos": money(b["exp"]),
            "ahorro": money(b["inc"] - b["exp"]), "ahorro_pct": pct(b["inc"] - b["exp"], b["inc"]),
            "balance_acumulado": money(acc),
            "variacion_egresos_pct": pct(b["exp"] - prev_exp, prev_exp) if prev_exp else None,
            "categorias": {c: money(v) for c, v in b["cats"].items()},
        })
        prev_exp = b["exp"]
    return {
        "group": group, "series": series,
        "categorias": category_breakdown(sel, "egreso"),
        "categorias_ingreso": category_breakdown(sel, "ingreso"),
        "totales": {"ingresos": money(_sum(sel, "ingreso")), "egresos": money(_sum(sel, "egreso")),
                    "balance": money(_sum(sel, "ingreso") - _sum(sel, "egreso"))},
    }
