"""Acceso a datos. Funciona con SQLite (local) o PostgreSQL (nube) vía SQLAlchemy.

Las cantidades se guardan en centavos (enteros) para evitar errores de redondeo.
"""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import (BigInteger, Column, Date, DateTime, Integer, MetaData,
                        String, Table, create_engine, delete, insert, select,
                        update)

from . import config

INCOME_CATEGORIES = ["Salario", "Negocios", "Inversiones", "Ventas", "Otros ingresos"]
EXPENSE_CATEGORIES = [
    "Alimentación", "Transporte", "Entretenimiento", "Educación", "Salud",
    "Compras personales", "Servicios y suscripciones", "Deudas", "Otros gastos",
]
CATEGORIES = {"ingreso": INCOME_CATEGORIES, "egreso": EXPENSE_CATEGORIES}
PAYMENT_METHODS = ["Efectivo", "Transferencia", "Tarjeta", "Otro"]

metadata = MetaData()
movements = Table(
    "movements", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("date", Date, nullable=False, index=True),
    Column("type", String(10), nullable=False),          # ingreso | egreso
    Column("category", String(60), nullable=False),
    Column("description", String(300), nullable=False, default=""),
    Column("method", String(30), nullable=False),
    Column("amount_cents", BigInteger, nullable=False),   # siempre positivo
    Column("created_at", DateTime(timezone=True), nullable=False),
    Column("updated_at", DateTime(timezone=True), nullable=False),
)

_engine = None


def engine():
    global _engine
    if _engine is None:
        kwargs = {"pool_pre_ping": True}
        if config.DATABASE_URL.startswith("sqlite"):
            kwargs["connect_args"] = {"check_same_thread": False}
        _engine = create_engine(config.DATABASE_URL, **kwargs)
        if config.DATABASE_URL.startswith("sqlite"):
            with _engine.connect() as c:
                c.exec_driver_sql("PRAGMA journal_mode=WAL")
        metadata.create_all(_engine)
    return _engine


def reset_engine():
    """Solo para pruebas: vuelve a leer DATABASE_URL."""
    global _engine
    if _engine is not None:
        _engine.dispose()
    _engine = None


def _row(r) -> dict:
    d = dict(r._mapping)
    d["amount"] = d.pop("amount_cents") / 100
    d["date"] = d["date"].isoformat()
    d["created_at"] = d["created_at"].isoformat() if d["created_at"] else None
    d["updated_at"] = d["updated_at"].isoformat() if d["updated_at"] else None
    return d


def list_movements() -> list[dict]:
    with engine().connect() as c:
        rows = c.execute(select(movements).order_by(movements.c.date, movements.c.id))
        return [_row(r) for r in rows]


def get_movement(mid: int) -> dict | None:
    with engine().connect() as c:
        r = c.execute(select(movements).where(movements.c.id == mid)).first()
        return _row(r) if r else None


def _values(data: dict) -> dict:
    return {
        "date": data["date"],
        "type": data["type"],
        "category": data["category"],
        "description": data.get("description", ""),
        "method": data["method"],
        "amount_cents": int(round(float(data["amount"]) * 100)),
    }


def create_movement(data: dict) -> dict:
    now = datetime.now(timezone.utc)
    with engine().begin() as c:
        res = c.execute(insert(movements).values(**_values(data), created_at=now, updated_at=now))
        mid = res.inserted_primary_key[0]
    return get_movement(mid)


def update_movement(mid: int, data: dict) -> dict | None:
    now = datetime.now(timezone.utc)
    with engine().begin() as c:
        res = c.execute(update(movements).where(movements.c.id == mid)
                        .values(**_values(data), updated_at=now))
        if res.rowcount == 0:
            return None
    return get_movement(mid)


def delete_movement(mid: int) -> bool:
    with engine().begin() as c:
        return c.execute(delete(movements).where(movements.c.id == mid)).rowcount > 0
