import hashlib
import json
from collections.abc import Awaitable, Callable
from copy import deepcopy
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Request

from app.api.routes import ScanIn
from app.core import security
from app.core.ratelimit import hit
from app.core.ssrf import UnsafeURL
from app.detection import report
from app.scanners.collectors import HEADERS, collect

router = APIRouter(prefix="/api")

Collector = Callable[[str], Awaitable[dict]]

DEMO = {
    "host": "demo.example",
    "final_url": "https://demo.example/",
    "status": 200,
    "headers": dict.fromkeys(HEADERS, True),
    "scripts": ["cdn.example"],
    "tls": {"valid": True, "issuer": "Let's Encrypt", "days_left": 60},
    "dns": {"NS": ["ns1.example."], "A": ["203.0.113.10"], "AAAA": [], "MX": []},
    "scanned_at": 0,
}


def get_collector() -> Collector:
    return collect


@router.post("/scans")
async def scan(
    body: ScanIn,
    request: Request,
    session: security.Session,
    collector: Annotated[Collector, Depends(get_collector)],
) -> dict:
    redis = request.app.state.redis
    client = security.client_id(request, request.app.state.settings)
    await hit(redis, f"rl:scan:{client}", 5, 3600)
    await hit(redis, "rl:scan:global", 500, 86400)

    digest = hashlib.sha256(body.url.encode()).hexdigest()
    if cached := await redis.get(f"result:{digest}"):
        return json.loads(cached)
    try:
        snapshot = await collector(body.url)
    except UnsafeURL as exc:
        raise HTTPException(422, str(exc)) from exc

    stored = await redis.get(f"snapshot:{digest}")
    result = report(snapshot, json.loads(stored) if stored else None)
    await redis.set(f"result:{digest}", json.dumps(result), ex=900)
    if snapshot["status"] is not None:
        await redis.set(f"snapshot:{digest}", json.dumps(snapshot), ex=7 * 86400)
    return result


@router.get("/demo/{incident}")
def demo(incident: Literal["script", "nameserver", "header", "certificate"]) -> dict:
    after = deepcopy(DEMO)
    if incident == "script":
        after["scripts"].append("skimmer.invalid")
    elif incident == "nameserver":
        after["dns"]["NS"] = ["ns.attaquant.invalid."]
    elif incident == "header":
        after["headers"]["content-security-policy"] = False
    else:
        after["tls"] = {"valid": False, "issuer": None, "days_left": None}
    return report(after, DEMO)
