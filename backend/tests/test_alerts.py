import re
from copy import deepcopy

from pydantic import SecretStr

from app.api import alerts
from app.api.alerts import get_txt
from app.api.email import get_mailer
from app.api.scans import DEMO, get_collector

URL = "http://93.184.216.34/"


def test_alert_lifecycle(client, monkeypatch) -> None:
    sent: list = []
    records: list[str] = []
    collected: list[dict] = []
    snapshot = deepcopy(DEMO)

    class Target:
        host = "demo.example"

    async def resolve(url: str) -> Target:
        return Target()

    async def txt(name: str) -> list[str]:
        return records

    async def collector(url: str) -> dict:
        value = deepcopy(snapshot)
        collected.append(value)
        return value

    monkeypatch.setattr(alerts, "resolve_public", resolve)
    overrides = client.app.dependency_overrides
    overrides[get_mailer] = lambda: lambda *args: sent.append(args)
    overrides[get_txt] = lambda: txt
    overrides[get_collector] = lambda: collector
    client.app.state.settings.cron_secret = SecretStr("c" * 32)
    token = client.post("/api/session", json={"turnstile_token": "ok"}).json()["csrf_token"]
    headers = {"X-CSRF-Token": token}

    def post(path: str, body: dict):
        return client.post(f"/api/alerts/{path}", json=body, headers=headers)

    assert post("code", {"email": "a@exemple.ca", "url": URL}).status_code == 202
    code = re.search(r"\d{6}", sent[0][2]).group()
    created = post("confirm", {"code": code}).json()
    manage = {"manage_token": created["manage_token"]}
    options = {**manage, "frequency": "1h", "threshold": "high", "active": True}

    assert post("settings", options).status_code == 403
    assert post("verify-domain", manage).status_code == 403
    records.append(created["txt_record"]["value"])
    assert post("verify-domain", manage).status_code == 200
    assert post("settings", options).status_code == 200
    assert post("status", manage).json()["active"] is True

    cron = {"X-Cron-Secret": "c" * 32}
    assert client.post("/api/internal/run-watches").status_code == 403
    assert (
        client.post("/api/internal/run-watches", headers={"X-Cron-Secret": "wrong"}).status_code
        == 403
    )
    errors = []
    original_check = alerts.check

    async def observe_check(*args):
        try:
            await original_check(*args)
        except Exception as exc:
            errors.append(exc)
            raise

    monkeypatch.setattr(alerts, "check", observe_check)
    assert client.post("/api/internal/run-watches", headers=cron).json()["processed"] == 1
    assert not errors
    before = len(sent)

    snapshot["scripts"].append("skimmer.invalid")
    post("settings", options)
    second_run = client.post("/api/internal/run-watches", headers=cron)
    assert second_run.json()["processed"] == 1
    assert not errors
    assert len(collected) == 2
    assert collected[-1]["scripts"][-1] == "skimmer.invalid"
    assert alerts.report(collected[-1], collected[0])["changes"]
    assert len(sent) == before + 1
    assert sent[-1][1] == "Alerte Vanech Vigie"
    assert "demo[.]example" in sent[-1][2]
    assert post("delete", manage).status_code == 200
    assert post("status", manage).status_code == 404


def test_alert_rejects_private_target(client, monkeypatch) -> None:
    async def resolve(url: str):
        raise alerts.UnsafeURL("URL privée")

    monkeypatch.setattr(alerts, "resolve_public", resolve)
    token = client.post("/api/session", json={"turnstile_token": "ok"}).json()["csrf_token"]
    response = client.post(
        "/api/alerts/code",
        json={"email": "a@exemple.ca", "url": URL},
        headers={"X-CSRF-Token": token},
    )
    assert response.status_code == 422


def test_cron_secret_must_be_configured(client) -> None:
    token = client.post("/api/session", json={"turnstile_token": "ok"}).json()["csrf_token"]
    response = client.post(
        "/api/internal/run-watches",
        headers={"X-Cron-Secret": "unused", "X-CSRF-Token": token},
    )
    assert response.status_code == 403
