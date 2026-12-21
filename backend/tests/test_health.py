from conftest import make_settings
from fastapi.testclient import TestClient

from app.main import create_app


def test_health(client) -> None:
    assert client.get("/api/health").json()["status"] == "ok"


def test_docs_hidden_in_production(client) -> None:
    assert client.get("/docs").status_code == 404
    assert client.get("/openapi.json").status_code == 404


def test_docs_available_in_development() -> None:
    app = create_app(make_settings("development"))
    assert TestClient(app).get("/docs").status_code == 200
