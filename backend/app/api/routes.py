import secrets
from collections.abc import Awaitable, Callable
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field

from app.core import security
from app.core.ratelimit import hit
from app.core.ssrf import UnsafeURL, resolve_public
from app.core.turnstile import verify_turnstile

router = APIRouter(prefix="/api")

Verifier = Callable[[str, str], Awaitable[bool]]


def get_verifier() -> Verifier:
    return verify_turnstile


class SessionIn(BaseModel):
    turnstile_token: str = Field(min_length=1, max_length=2048)


class ScanIn(BaseModel):
    url: str = Field(min_length=8, max_length=2048)


@router.post("/session")
async def create_session(
    body: SessionIn,
    request: Request,
    response: Response,
    verify: Annotated[Verifier, Depends(get_verifier)],
) -> dict[str, str]:
    security.check_origin(request)
    settings = request.app.state.settings
    redis = request.app.state.redis
    await hit(redis, f"rl:session:{security.client_id(request, settings)}", 10, 3600)
    if not await verify(body.turnstile_token, settings.turnstile_secret.get_secret_value()):
        raise HTTPException(403, "Vérification anti-robot échouée")
    token, csrf = secrets.token_urlsafe(32), secrets.token_urlsafe(32)
    await redis.set(security.session_key(token), csrf, ex=security.SESSION_TTL)
    response.set_cookie(
        security.COOKIE_NAME,
        token,
        max_age=security.SESSION_TTL,
        path="/",
        secure=True,
        httponly=True,
        samesite="strict",
    )
    return {"csrf_token": csrf}


@router.post("/scans/check")
async def check_target(body: ScanIn, request: Request, session: security.Session) -> dict[str, str]:
    redis = request.app.state.redis
    client = security.client_id(request, request.app.state.settings)
    await hit(redis, f"rl:scan:{client}", 5, 3600)
    await hit(redis, "rl:scan:global", 500, 86400)
    try:
        target = await resolve_public(body.url)
    except UnsafeURL as exc:
        raise HTTPException(422, str(exc)) from exc
    return {"host": target.host, "status": "accepted"}
