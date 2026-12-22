import asyncio
import hashlib
import hmac
import json
import secrets
from collections.abc import Callable
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from app.api.ai import Subject, load_report
from app.core import security
from app.core.ratelimit import hit
from app.mailer import MailError, send_mail

router = APIRouter(prefix="/api/email")

OTP_TTL = 600
Mailer = Callable[[str, str, str, str, str], None]


def get_mailer() -> Mailer:
    return send_mail


class CodeRequest(Subject):
    email: str = Field(
        max_length=254,
        pattern=r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$",
    )


class CodeCheck(BaseModel):
    code: str = Field(pattern=r"^\d{6}$")


def digest(value: str, request: Request) -> str:
    secret = request.app.state.settings.ip_hash_secret.get_secret_value() or "dev"
    return hmac.new(secret.encode(), value.encode(), hashlib.sha256).hexdigest()


def defang(value: str) -> str:
    # Empêche les clients de messagerie de créer des liens vers le site analysé.
    return value.replace("://", "[://]").replace(".", "[.]")


def render(report: dict) -> str:
    lines = [
        f"Site analysé : {defang(report['host'])}",
        f"Score : {report['score']}/100",
        "",
    ]
    for title, items in (
        ("Changements", report["changes"]),
        ("Constats", report["findings"]),
    ):
        lines.append(f"{title} :")
        lines += [
            f"- [{item['severity']}] {item['code']} : {defang(item['detail'])}"
            for item in items
        ]
        if not items:
            lines.append("- Aucun")
        lines.append("")
    lines.append("Ces observations externes ne confirment pas une intrusion.")
    return "\n".join(lines)


async def deliver(request: Request, mailer: Mailer, to: str, subject: str, body: str) -> None:
    settings = request.app.state.settings
    try:
        await asyncio.to_thread(
            mailer,
            to,
            subject,
            body,
            settings.smtp_user,
            settings.smtp_password.get_secret_value(),
        )
    except MailError as exc:
        raise HTTPException(503, "Envoi du courriel indisponible") from exc


@router.post("/code", status_code=202)
async def request_code(
    body: CodeRequest,
    request: Request,
    session: security.Session,
    mailer: Annotated[Mailer, Depends(get_mailer)],
) -> dict[str, str]:
    redis = request.app.state.redis
    report_data = json.loads(await load_report(body, request))
    client = security.client_id(request, request.app.state.settings)
    await hit(redis, f"rl:mail:{session}", 3, security.SESSION_TTL)
    await hit(redis, f"rl:mail:{client}", 5, 86400)
    await hit(redis, f"rl:mail:to:{digest(body.email.lower(), request)}", 3, 86400)
    await hit(redis, "rl:mail:global", 100, 86400)

    code = f"{secrets.randbelow(1_000_000):06d}"
    pending = {
        "id": secrets.token_hex(8),
        "email": body.email,
        "code": digest(code, request),
        "report": report_data,
    }
    await redis.set(f"otp:{session}", json.dumps(pending), ex=OTP_TTL)
    text = f"Votre code Vanech Vigie : {code}\nIl expire dans 10 minutes.\n"
    text += "Si vous n'avez rien demandé, ignorez ce message."
    await deliver(request, mailer, body.email, "Votre code de vérification", text)
    return {"status": "code_sent"}


@router.post("/send")
async def send_report(
    body: CodeCheck,
    request: Request,
    session: security.Session,
    mailer: Annotated[Mailer, Depends(get_mailer)],
) -> dict[str, str]:
    redis = request.app.state.redis
    key = f"otp:{session}"
    stored = await redis.get(key)
    if not stored:
        raise HTTPException(410, "Code expiré, demandez-en un nouveau")
    pending = json.loads(stored)
    await hit(redis, f"rl:otp:{pending['id']}", 5, OTP_TTL)
    if not hmac.compare_digest(digest(body.code, request), pending["code"]):
        raise HTTPException(403, "Code incorrect")
    # Une seule requête peut consommer le code.
    if not await redis.delete(key):
        raise HTTPException(410, "Code déjà utilisé")
    await deliver(
        request,
        mailer,
        pending["email"],
        "Votre rapport Vanech Vigie",
        render(pending["report"]),
    )
    return {"status": "sent"}
