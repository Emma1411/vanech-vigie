from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


def client_for(environment: str) -> TestClient:
    return TestClient(create_app(Settings(environment=environment)))


def test_health() -> None:
    response = client_for("production").get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_docs_hidden_in_production() -> None:
    client = client_for("production")
    assert client.get("/docs").status_code == 404
    assert client.get("/openapi.json").status_code == 404


def test_docs_available_in_development() -> None:
    assert client_for("development").get("/docs").status_code == 200
