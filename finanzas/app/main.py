"""API REST + servidor de la interfaz web."""
from __future__ import annotations

import base64
import secrets
from contextlib import asynccontextmanager
from datetime import date
from typing import Literal

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator, model_validator

from . import config, db, excel, finance


@asynccontextmanager
async def lifespan(_app):
    db.engine()
    excel.regenerate()          # el Excel siempre arranca sincronizado con la BD
    yield


app = FastAPI(title="Control Financiero Personal", lifespan=lifespan)


@app.middleware("http")
async def basic_auth(request: Request, call_next):
    if config.APP_USER and config.APP_PASSWORD and request.url.path != "/api/health":
        ok = False
        auth = request.headers.get("authorization", "")
        if auth.lower().startswith("basic "):
            try:
                user, _, pwd = base64.b64decode(auth[6:]).decode().partition(":")
                ok = secrets.compare_digest(user, config.APP_USER) and \
                    secrets.compare_digest(pwd, config.APP_PASSWORD)
            except Exception:
                ok = False
        if not ok:
            return Response(status_code=401, headers={"WWW-Authenticate": 'Basic realm="Finanzas"'})
    return await call_next(request)


class MovementIn(BaseModel):
    type: Literal["ingreso", "egreso"]
    amount: float = Field(gt=0, le=1e12)
    category: str
    description: str = Field(default="", max_length=300)
    date: date
    method: str

    @field_validator("amount")
    @classmethod
    def two_decimals(cls, v):
        return round(v, 2)

    @field_validator("description")
    @classmethod
    def strip(cls, v):
        return v.strip()

    @model_validator(mode="after")
    def check(self):
        if self.category not in db.CATEGORIES[self.type]:
            raise ValueError(f"Categoría '{self.category}' no válida para un {self.type}")
        if self.method not in db.PAYMENT_METHODS:
            raise ValueError(f"Método de pago '{self.method}' no válido")
        if self.amount <= 0:
            raise ValueError("La cantidad debe ser mayor que cero")
        return self


@app.get("/api/health")
def health():
    return {"ok": True}


@app.get("/api/meta")
def meta():
    return {"categories": db.CATEGORIES, "methods": db.PAYMENT_METHODS,
            "currency": config.CURRENCY, "currency_symbol": config.CURRENCY_SYMBOL}


@app.get("/api/movements")
def list_movements(
    q: str = "", type: str = "", category: str = "",
    date_from: date | None = Query(None, alias="from"), date_to: date | None = Query(None, alias="to"),
    sort: Literal["date", "amount"] = "date", order: Literal["asc", "desc"] = "desc",
):
    rows = finance.with_running_balance(db.list_movements())
    ql = q.strip().lower()
    rows = [r for r in rows
            if (not ql or ql in (r["description"] or "").lower())
            and (not type or r["type"] == type)
            and (not category or r["category"] == category)
            and (not date_from or r["date"] >= date_from.isoformat())
            and (not date_to or r["date"] <= date_to.isoformat())]
    key = (lambda r: (r["amount"], r["date"], r["id"])) if sort == "amount" else (lambda r: (r["date"], r["id"]))
    rows.sort(key=key, reverse=order == "desc")
    inc = sum(round(r["ingreso"] * 100) for r in rows)
    exp = sum(round(r["egreso"] * 100) for r in rows)
    return {"items": rows, "count": len(rows),
            "totals": {"ingresos": inc / 100, "egresos": exp / 100, "balance": (inc - exp) / 100}}


@app.get("/api/movements/{mid}")
def get_movement(mid: int):
    m = db.get_movement(mid)
    if not m:
        raise HTTPException(404, "Movimiento no encontrado")
    return m


@app.post("/api/movements", status_code=201)
def create_movement(body: MovementIn):
    m = db.create_movement(body.model_dump())
    excel.regenerate()
    return m


@app.put("/api/movements/{mid}")
def update_movement(mid: int, body: MovementIn):
    m = db.update_movement(mid, body.model_dump())
    if not m:
        raise HTTPException(404, "Movimiento no encontrado")
    excel.regenerate()
    return m


@app.delete("/api/movements/{mid}")
def delete_movement(mid: int):
    if not db.delete_movement(mid):
        raise HTTPException(404, "Movimiento no encontrado")
    excel.regenerate()
    return {"deleted": mid}


@app.get("/api/summary")
def summary(today: date | None = None):
    movs = db.list_movements()
    out = finance.summary(movs, today)
    out["monthly"] = finance.monthly_summary(movs)
    return out


@app.get("/api/stats")
def stats(group: Literal["day", "week", "month", "year"] = "month",
          date_from: date | None = Query(None, alias="from"), date_to: date | None = Query(None, alias="to")):
    return finance.stats(db.list_movements(), group, date_from, date_to)


@app.get("/api/export.xlsx")
def export_excel():
    # Se regenera desde la base de datos en cada descarga: aunque haya varias
    # instancias o un disco efímero en la nube, el archivo es siempre exacto.
    path = excel.regenerate()
    name = f"finanzas_{date.today().isoformat()}.xlsx"
    return FileResponse(path, filename=name, headers={"Cache-Control": "no-store"},
                        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")


@app.exception_handler(ValueError)
async def value_error(_req, exc):
    return JSONResponse(status_code=422, content={"detail": str(exc)})


app.mount("/", StaticFiles(directory=config.BASE_DIR / "static", html=True), name="static")
