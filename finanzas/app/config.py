"""Configuración leída de variables de entorno (ver .env.example)."""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = Path(os.getenv("DATA_DIR", BASE_DIR / "data"))
DATA_DIR.mkdir(parents=True, exist_ok=True)

# SQLite local por defecto; para la nube usa una URL de PostgreSQL
# (Supabase, Neon, Railway, Render...). Ej: postgresql://user:pass@host:5432/db
DATABASE_URL = os.getenv("DATABASE_URL") or f"sqlite:///{DATA_DIR / 'finanzas.db'}"
if DATABASE_URL.startswith("postgres://"):  # formato antiguo de Heroku/Render
    DATABASE_URL = "postgresql://" + DATABASE_URL[len("postgres://"):]
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL[len("postgresql://"):]

EXCEL_PATH = Path(os.getenv("EXCEL_PATH", DATA_DIR / "finanzas.xlsx"))

# Si se definen, la app exige usuario/contraseña (HTTP Basic). Obligatorio
# cuando la publicas en internet.
APP_USER = os.getenv("APP_USER", "")
APP_PASSWORD = os.getenv("APP_PASSWORD", "")

CURRENCY = os.getenv("CURRENCY", "USD")

_SYMBOLS = {"USD": "$", "COP": "$", "MXN": "$", "ARS": "$", "CLP": "$", "UYU": "$",
            "EUR": "€", "GBP": "£", "PEN": "S/", "BOB": "Bs", "VES": "Bs", "GTQ": "Q",
            "CRC": "₡", "PYG": "₲", "DOP": "RD$", "BRL": "R$"}
CURRENCY_SYMBOL = _SYMBOLS.get(CURRENCY.upper(), CURRENCY.upper() + " ")
