import hashlib
import hmac
from typing import Annotated

from fastapi import Cookie, Depends, Header, HTTPException, Request

from app.core.config import Settings

COOKIE_NAME = "__Host-session"
SESSION_TTL = 1800


def session_key(token: str) -> str:
    return "session:" + hashlib.sha256(token.encode()).hexdigest()


def client_id(request: Request, settings: Settings) -> str:
    ip = request.headers.get("x-client-ip")
    if not ip:
        ip = request.client.host if request.client else "inconnu"
    secret = settings.ip_hash_secret.get_secret_value() or "dev"
    return hmac.new(secret.encode(), ip.encode(), hashlib.sha256).hexdigest()


def check_origin(request: Request) -> None:
    if request.headers.get("origin") != request.app.state.settings.allowed_origin:
        raise HTTPException(403, "Origine refusée")


async def require_session(
    request: Request,
    token: Annotated[str | None, Cookie(alias=COOKIE_NAME)] = None,
    csrf: Annotated[str | None, Header(alias="X-CSRF-Token")] = None,
) -> str:
    check_origin(request)
    if not token:
        raise HTTPException(401, "Session requise")
    key = session_key(token)
    expected = await request.app.state.redis.get(key)
    if not expected:
        raise HTTPException(401, "Session expirée")
    if not csrf or not hmac.compare_digest(csrf.encode(), expected.encode()):
        raise HTTPException(403, "Jeton CSRF invalide")
    return key


Session = Annotated[str, Depends(require_session)]
