import asyncio
import ssl

import dns.asyncresolver
import dns.resolver
import httpx2
import pytest

from app.api.scans import DEMO, get_collector
from app.core.ssrf import UnsafeURL
from app.scanners import collectors

URL = "http://93.184.216.34/"


@pytest.mark.parametrize("incident", ["script", "nameserver", "header", "certificate"])
def test_demo_detects(client, incident: str) -> None:
    result = client.get(f"/api/demo/{incident}").json()
    assert result["score"] < 100
    assert result["changes"] or result["findings"]
    assert result["before"]["response_ms"] == 180
    assert len(result["history"]) == 6
    assert result["history"][-1]["score"] == result["score"]


def test_scan_is_cached(client) -> None:
    calls = []

    async def fake(url: str) -> dict:
        calls.append(url)
        return DEMO

    client.app.dependency_overrides[get_collector] = lambda: fake
    token = client.post("/api/session", json={"turnstile_token": "ok"}).json()["csrf_token"]
    for _ in range(2):
        response = client.post("/api/scans", json={"url": URL}, headers={"X-CSRF-Token": token})
        assert response.json()["score"] == 100
        assert response.json()["history"] == [{"t": 0, "score": 100, "response_ms": 180}]
    assert len(calls) == 1


def test_fetch_page() -> None:
    html = '<script src="https://tiers.test/a.js"></script><script src="/b.js"></script>'
    transport = httpx2.MockTransport(lambda request: httpx2.Response(200, text=html))
    page = asyncio.run(collectors.fetch_page(URL, transport))
    assert page["scripts"] == ["tiers.test"]


def test_collect_measures_response_time(monkeypatch) -> None:
    class Target:
        host = "site.test"
        ip = "93.184.216.34"
        scheme = "http"

    async def resolve(url: str) -> Target:
        return Target()

    async def fetch(url: str) -> dict:
        return {"final_url": url, "status": 200, "headers": {}, "scripts": []}

    async def records(host: str) -> dict:
        return {}

    ticks = iter((1.0, 1.125))
    monkeypatch.setattr(collectors, "resolve_public", resolve)
    monkeypatch.setattr(collectors, "fetch_page", fetch)
    monkeypatch.setattr(collectors, "dns_info", records)
    monkeypatch.setattr(collectors.time, "perf_counter", lambda: next(ticks))

    result = asyncio.run(collectors.collect(URL))
    assert result["response_ms"] == 125


def test_redirect_to_private_refused() -> None:
    transport = httpx2.MockTransport(
        lambda request: httpx2.Response(302, headers={"location": "http://127.0.0.1/"})
    )
    with pytest.raises(UnsafeURL):
        asyncio.run(collectors.fetch_page(URL, transport))


class FakeWriter:
    def get_extra_info(self, name: str) -> dict:
        return {
            "issuer": ((("organizationName", "Test CA"),),),
            "notAfter": "Jan  1 00:00:00 2099 GMT",
        }

    def close(self) -> None:
        pass


@pytest.mark.parametrize(
    ("error", "expected"),
    [(None, True), (ssl.SSLCertVerificationError(), False), (OSError(), None)],
)
def test_tls_info(monkeypatch, error, expected) -> None:
    async def fake(*args, **kwargs):
        if error:
            raise error
        return None, FakeWriter()

    monkeypatch.setattr(asyncio, "open_connection", fake)
    result = asyncio.run(collectors.tls_info("site.test", "93.184.216.34"))
    assert (result["valid"] if result else None) is expected


class Record:
    def to_text(self) -> str:
        return "Valeur."


def test_dns_info(monkeypatch) -> None:
    async def resolve(name, rtype, **kwargs):
        if rtype == "MX":
            raise dns.resolver.NoAnswer
        return [Record()]

    async def zone(name, **kwargs):
        return "site.test."

    monkeypatch.setattr(dns.asyncresolver, "resolve", resolve)
    monkeypatch.setattr(dns.asyncresolver, "zone_for_name", zone)
    result = asyncio.run(collectors.dns_info("site.test"))
    assert result["NS"] == ["valeur."]
    assert result["MX"] == []


def test_collect_unreachable(monkeypatch) -> None:
    async def fail(url: str):
        raise httpx2.ConnectError("hors ligne")

    async def records(host: str) -> dict:
        return DEMO["dns"]

    monkeypatch.setattr(collectors, "fetch_page", fail)
    monkeypatch.setattr(collectors, "dns_info", records)
    result = asyncio.run(collectors.collect(URL))
    assert result["status"] is None
    assert result["response_ms"] is None
