import importlib
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("APP_USER", raising=False)
    monkeypatch.delenv("APP_PASSWORD", raising=False)
    from app import config, db, excel, finance, main
    for m in (config, db, finance, excel, main):
        importlib.reload(m)
    db.reset_engine()
    from fastapi.testclient import TestClient
    with TestClient(main.app) as c:
        c.excel_path = config.EXCEL_PATH
        yield c
    db.reset_engine()
