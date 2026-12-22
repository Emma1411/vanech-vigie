import fakeredis
import pytest
from fastapi.testclient import TestClient

from app.api.routes import get_challenge_check, get_verifier
from app.core.config import Settings
from app.main import create_app

ORIGIN = "https://testserver"


def make_settings(environment: str = "production") -> Settings:
    return Settings(
        environment=environment,
        turnstile_secret="test",
        ip_hash_secret="x" * 32,
        proxy_secret="p" * 32,
        allowed_origin=ORIGIN,
    )


async def fake_verify(token: str, secret: str) -> bool:
    return token == "ok"


@pytest.fixture
def client():
    app = create_app(make_settings(), fakeredis.FakeAsyncRedis(decode_responses=True))
    app.dependency_overrides[get_verifier] = lambda: fake_verify

    async def solved(*args) -> bool:
        return True

    app.dependency_overrides[get_challenge_check] = lambda: solved
    with TestClient(
        app,
        base_url=ORIGIN,
        headers={"Origin": ORIGIN, "x-proxy-secret": "p" * 32},
    ) as test_client:
        yield test_client
