import hmac

from fastapi import FastAPI, Request, Response
from redis.asyncio import Redis

from app.api.ai import router as ai_router
from app.api.alerts import router as alerts_router
from app.api.email import router as email_router
from app.api.routes import router
from app.api.scans import router as scans_router
from app.core.config import Settings, get_settings


def create_app(settings: Settings | None = None, redis: Redis | None = None) -> FastAPI:
    settings = settings or get_settings()
    dev = settings.environment == "development"

    app = FastAPI(
        title="Vanech Vigie",
        version=settings.version,
        docs_url="/docs" if dev else None,
        redoc_url=None,
        openapi_url="/openapi.json" if dev else None,
    )
    app.state.settings = settings
    app.state.redis = redis or Redis.from_url(
        settings.redis_url.get_secret_value(), decode_responses=True
    )

    @app.middleware("http")
    async def security_headers(request: Request, call_next):
        if not dev:
            received = request.headers.get("x-proxy-secret", "")
            expected = settings.proxy_secret.get_secret_value()
            if not expected or not hmac.compare_digest(received, expected):
                return Response("Accès direct refusé", status_code=403)

        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Cache-Control"] = "no-store"
        if not dev:
            response.headers["Strict-Transport-Security"] = "max-age=31536000"
            response.headers["Content-Security-Policy"] = (
                "default-src 'none'; frame-ancestors 'none'"
            )
        return response

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "version": settings.version}

    app.include_router(router)
    app.include_router(scans_router)
    app.include_router(ai_router)
    app.include_router(email_router)
    app.include_router(alerts_router)
    return app
