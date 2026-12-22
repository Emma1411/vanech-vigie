import asyncio
import socket

import httpx2
import pytest

from app.core.config import Settings, get_settings
from app.core.ssrf import UnsafeURL, resolve_public
from app.core.turnstile import verify_turnstile

PUBLIC_URL = "http://93.184.216.34"


def open_session(client) -> dict[str, str]:
    response = client.post("/api/session", json={"turnstile_token": "ok"})
    return {"X-CSRF-Token": response.json()["csrf_token"]}


def test_bot_refused(client) -> None:
    response = client.post("/api/session", json={"turnstile_token": "bot"})
    assert response.status_code == 403


def test_bad_origin_refused(client) -> None:
    response = client.post(
        "/api/session", json={"turnstile_token": "ok"}, headers={"Origin": "https://evil.test"}
    )
    assert response.status_code == 403


def test_session_and_csrf_required(client) -> None:
    body = {"url": PUBLIC_URL}
    assert client.post("/api/scans/check", json=body).status_code == 401
    headers = open_session(client)
    assert client.post("/api/scans/check", json=body).status_code == 403
    assert client.post("/api/scans/check", json=body, headers=headers).status_code == 200


def test_scan_quota(client) -> None:
    headers = open_session(client)
    codes = [
        client.post("/api/scans/check", json={"url": PUBLIC_URL}, headers=headers).status_code
        for _ in range(31)
    ]
    assert codes == [200] * 30 + [429]


@pytest.mark.parametrize(
    "url",
    [
        "file:///etc/passwd",
        "http://127.0.0.1",
        "http://10.0.0.1",
        "http://169.254.169.254",
        "http://[::1]",
        "http://[::ffff:127.0.0.1]",
        "http://93.184.216.34:6379",
        "http://user:pass@93.184.216.34",
    ],
)
def test_unsafe_urls(url: str) -> None:
    with pytest.raises(UnsafeURL):
        asyncio.run(resolve_public(url))


def test_domain_pointing_inside(monkeypatch) -> None:
    def fake(*args, **kwargs):
        return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("192.168.1.1", 443))]

    monkeypatch.setattr(socket, "getaddrinfo", fake)
    with pytest.raises(UnsafeURL):
        asyncio.run(resolve_public("https://piege.example"))


def test_turnstile_fails_closed_without_secret() -> None:
    assert asyncio.run(verify_turnstile("token", "")) is False


def test_production_requires_secrets() -> None:
    with pytest.raises(ValueError, match="VV_TURNSTILE_SECRET"):
        Settings(environment="production")
    with pytest.raises(ValueError, match="32 caractères"):
        Settings(environment="production", turnstile_secret="test")


def test_get_settings_development(monkeypatch) -> None:
    get_settings.cache_clear()
    monkeypatch.setenv("VV_ENVIRONMENT", "development")
    assert get_settings().environment == "development"


def test_turnstile_success(monkeypatch) -> None:
    class Response:
        def raise_for_status(self) -> None:
            return None

        def json(self) -> dict[str, bool]:
            return {"success": True}

    class Client:
        def __init__(self, timeout: int) -> None:
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args) -> None:
            return None

        async def post(self, *args, **kwargs) -> Response:
            return Response()

    monkeypatch.setattr(httpx2, "AsyncClient", Client)
    assert asyncio.run(verify_turnstile("token", "secret")) is True
