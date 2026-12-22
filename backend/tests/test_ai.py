import asyncio

import httpx2
import pytest

from app.ai.client import LLMError, complete
from app.api.ai import get_llm

GOOD = '{"summary": "Script inconnu", "risk": "high", "actions": ["Vérifier"]}'


def call(client, reply: str, body: dict):
    async def fake(*args) -> str:
        return reply

    client.app.dependency_overrides[get_llm] = lambda: fake
    token = client.post("/api/session", json={"turnstile_token": "ok"}).json()["csrf_token"]
    return client.post("/api/ai/explain", json=body, headers={"X-CSRF-Token": token})


def test_explain_demo(client) -> None:
    assert call(client, GOOD, {"incident": "script"}).json()["risk"] == "high"


def test_invalid_reply(client) -> None:
    assert call(client, "pas du json", {"incident": "script"}).status_code == 503


def test_unknown_scan(client) -> None:
    assert call(client, GOOD, {"url": "http://93.184.216.34/"}).status_code == 404


def test_subject_required(client) -> None:
    assert call(client, GOOD, {}).status_code == 422


def test_complete() -> None:
    body = {"choices": [{"message": {"content": "{}"}}]}
    ok = httpx2.MockTransport(lambda request: httpx2.Response(200, json=body))
    assert asyncio.run(complete("s", "u", "k", "m", ok)) == "{}"
    down = httpx2.MockTransport(lambda request: httpx2.Response(500))
    with pytest.raises(LLMError):
        asyncio.run(complete("s", "u", "k", "m", down))
    with pytest.raises(LLMError):
        asyncio.run(complete("s", "u", "", "m"))
