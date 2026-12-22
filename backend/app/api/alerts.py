import asyncio
import hashlib
import hmac
import json
import secrets
import time
from collections.abc import Awaitable, Callable
from typing import Annotated, Literal

import dns.asyncresolver
import dns.exception
from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel, Field

from app.api.email import CodeCheck, Mailer, deliver, digest, get_mailer, render
from app.api.scans import Collector, get_collector
from app.core import security
from app.core.ratelimit import hit
from app.core.ssrf import UnsafeURL, resolve_public
from app.detection import report
from app.mailer import MailError

router = APIRouter(prefix="/api")

FREQUENCY = {"1h": 3600, "24h": 86400}
RANK = {"low": 0, "medium": 1, "high": 2, "critical": 3}
TxtLookup = Callable[[str], Awaitable[list[str]]]


async def lookup_txt(name: str) -> list[str]:
    try:
        answer = await dns.asyncresolver.resolve(name, "TXT", lifetime=5)
    except dns.exception.DNSException:
        return []
    return [b"".join(record.strings).decode("utf-8", "replace") for record in answer]


def get_txt() -> TxtLookup:
    return lookup_txt


class WatchRequest(BaseModel):
    email: str = Field(
        max_length=254,
        pattern=r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$",
    )
    url: str = Field(min_length=8, max_length=2048)


class Manage(BaseModel):
    manage_token: str = Field(min_length=20, max_length=100)


class Options(Manage):
    frequency: Literal["1h", "24h"]
    threshold: Literal["medium", "high", "critical"]
    active: bool


def watch_id(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def txt_record(watch: dict) -> dict[str, str]:
    return {"name": f"_vanechvigie.{watch['host']}", "value": watch["txt"]}


async def load(request: Request, token: str) -> tuple[str, dict]:
    wid = watch_id(token)
    stored = await request.app.state.redis.get(f"watch:{wid}")
    if not stored:
        raise HTTPException(404, "Surveillance introuvable")
    return wid, json.loads(stored)


async def save(redis, wid: str, watch: dict) -> None:
    await redis.set(f"watch:{wid}", json.dumps(watch), keepttl=True)


@router.post("/alerts/code", status_code=202)
async def request_code(
    body: WatchRequest,
    request: Request,
    session: security.Session,
    mailer: Annotated[Mailer, Depends(get_mailer)],
) -> dict[str, str]:
    redis = request.app.state.redis
    try:
        target = await resolve_public(body.url)
    except UnsafeURL as exc:
        raise HTTPException(422, str(exc)) from exc
    client = security.client_id(request, request.app.state.settings)
    await hit(redis, f"rl:mail:{session}", 3, security.SESSION_TTL)
    await hit(redis, f"rl:mail:{client}", 5, 86400)
    await hit(redis, f"rl:mail:to:{digest(body.email.lower(), request)}", 3, 86400)
    await hit(redis, "rl:mail:global", 100, 86400)

    code = f"{secrets.randbelow(1_000_000):06d}"
    pending = {
        "id": secrets.token_hex(8),
        "email": body.email,
        "url": body.url,
        "host": target.host,
        "code": digest(code, request),
    }
    await redis.set(f"alert:code:{session}", json.dumps(pending), ex=600)
    text = f"Votre code Vanech Vigie : {code}\nIl expire dans 10 minutes."
    await deliver(request, mailer, body.email, "Confirmez vos alertes", text)
    return {"status": "code_sent"}


@router.post("/alerts/confirm")
async def confirm(
    body: CodeCheck,
    request: Request,
    session: security.Session,
    mailer: Annotated[Mailer, Depends(get_mailer)],
) -> dict:
    redis = request.app.state.redis
    key = f"alert:code:{session}"
    stored = await redis.get(key)
    if not stored:
        raise HTTPException(410, "Code expiré")
    pending = json.loads(stored)
    await hit(redis, f"rl:otp:{pending['id']}", 5, 600)
    if not hmac.compare_digest(digest(body.code, request), pending["code"]):
        raise HTTPException(403, "Code incorrect")

    owner = f"watch:email:{digest(pending['email'].lower(), request)}"
    for name, members, limit in (
        (owner, await redis.smembers(owner), 3),
        ("watches:all", await redis.smembers("watches:all"), 50),
    ):
        alive = 0
        for member in members:
            if await redis.exists(f"watch:{member}"):
                alive += 1
            else:
                await redis.srem(name, member)
        if alive >= limit:
            raise HTTPException(429, "Nombre maximal de surveillances atteint")
    if not await redis.delete(key):
        raise HTTPException(410, "Code déjà utilisé")

    token = secrets.token_urlsafe(32)
    wid = watch_id(token)
    watch = {
        "email": pending["email"],
        "url": pending["url"],
        "host": pending["host"],
        "txt": f"vanech-vigie={secrets.token_hex(16)}",
        "verified": False,
        "active": False,
        "frequency": "24h",
        "threshold": "high",
        "owner": owner,
        "snapshot": None,
        "seen": [],
    }
    await redis.set(f"watch:{wid}", json.dumps(watch), ex=86400)
    await redis.sadd(owner, wid)
    await redis.sadd("watches:all", wid)
    link = f"{request.app.state.settings.allowed_origin}/alertes#token={token}"
    text = f"Gérez vos alertes avec ce lien privé, à ne pas partager :\n{link}"
    await deliver(request, mailer, watch["email"], "Votre lien de gestion", text)
    return {"manage_token": token, "txt_record": txt_record(watch)}


@router.post("/alerts/status")
async def status(body: Manage, request: Request, session: security.Session) -> dict:
    _, watch = await load(request, body.manage_token)
    fields = ("host", "verified", "active", "frequency", "threshold")
    return {**{field: watch[field] for field in fields}, "txt_record": txt_record(watch)}


@router.post("/alerts/verify-domain")
async def verify_domain(
    body: Manage,
    request: Request,
    session: security.Session,
    txt: Annotated[TxtLookup, Depends(get_txt)],
) -> dict[str, bool]:
    redis = request.app.state.redis
    await hit(redis, f"rl:verify:{session}", 10, security.SESSION_TTL)
    wid, watch = await load(request, body.manage_token)
    if watch["txt"] not in await txt(txt_record(watch)["name"]):
        raise HTTPException(403, "Enregistrement TXT introuvable, réessayez dans quelques minutes")
    watch["verified"] = True
    await save(redis, wid, watch)
    await redis.persist(f"watch:{wid}")
    return {"verified": True}


@router.post("/alerts/settings")
async def settings(body: Options, request: Request, session: security.Session) -> dict[str, str]:
    redis = request.app.state.redis
    wid, watch = await load(request, body.manage_token)
    if body.active and not watch["verified"]:
        raise HTTPException(403, "Prouvez d'abord la propriété du domaine")
    watch.update(frequency=body.frequency, threshold=body.threshold, active=body.active)
    await save(redis, wid, watch)
    if body.active:
        await redis.zadd("watches:due", {wid: time.time()})
    else:
        await redis.zrem("watches:due", wid)
    return {"status": "saved"}


@router.post("/alerts/delete")
async def delete(body: Manage, request: Request, session: security.Session) -> dict[str, str]:
    redis = request.app.state.redis
    wid, watch = await load(request, body.manage_token)
    await redis.delete(f"watch:{wid}")
    await redis.zrem("watches:due", wid)
    await redis.srem(watch["owner"], wid)
    await redis.srem("watches:all", wid)
    return {"status": "deleted"}


async def check(request: Request, wid: str, collector, txt, mailer) -> None:
    redis = request.app.state.redis
    stored = await redis.get(f"watch:{wid}")
    if not stored:
        await redis.zrem("watches:due", wid)
        return
    watch = json.loads(stored)
    await redis.zadd("watches:due", {wid: time.time() + FREQUENCY[watch["frequency"]]})
    if watch["txt"] not in await txt(txt_record(watch)["name"]):
        return  # Preuve absente : aucun scan.
    try:
        snapshot = await collector(watch["url"])
    except UnsafeURL:
        return

    result = report(snapshot, watch["snapshot"])
    items = [
        item
        for item in result["changes"] + result["findings"]
        if RANK[item["severity"]] >= RANK[watch["threshold"]]
    ]
    keys = [
        item["code"] if item["code"] == "tls_expiring" else f"{item['code']}|{item['detail']}"
        for item in items
    ]
    if set(keys) - set(watch["seen"]):
        config = request.app.state.settings
        try:
            await asyncio.to_thread(
                mailer,
                watch["email"],
                "Alerte Vanech Vigie",
                render({**result, "host": snapshot["host"]}),
                config.smtp_user,
                config.smtp_password.get_secret_value(),
            )
        except MailError:
            return  # On réessaiera sans perdre le changement.
    watch["seen"] = keys
    if snapshot["status"] is not None:
        watch["snapshot"] = snapshot
    await redis.set(f"watch:{wid}", json.dumps(watch), xx=True, keepttl=True)


@router.post("/internal/run-watches")
async def run_watches(
    request: Request,
    collector: Annotated[Collector, Depends(get_collector)],
    txt: Annotated[TxtLookup, Depends(get_txt)],
    mailer: Annotated[Mailer, Depends(get_mailer)],
    secret: Annotated[str, Header(alias="X-Cron-Secret")] = "",
) -> dict[str, int]:
    expected = request.app.state.settings.cron_secret.get_secret_value()
    if not expected or not hmac.compare_digest(secret.encode(), expected.encode()):
        raise HTTPException(403, "Accès refusé")
    due = await request.app.state.redis.zrangebyscore("watches:due", 0, time.time(), start=0, num=5)
    await asyncio.gather(
        *(check(request, wid, collector, txt, mailer) for wid in due), return_exceptions=True
    )
    return {"processed": len(due)}
