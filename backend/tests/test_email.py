import re
import smtplib

import pytest

from app.api.email import get_mailer
from app.mailer import MailError, send_mail


def setup(client) -> tuple[list, dict]:
    sent: list = []
    client.app.dependency_overrides[get_mailer] = lambda: lambda *args: sent.append(args)
    token = client.post("/api/session", json={"turnstile_token": "ok"}).json()["csrf_token"]
    return sent, {"X-CSRF-Token": token}


def test_code_then_report(client) -> None:
    sent, headers = setup(client)
    body = {"email": "a@exemple.ca", "incident": "script"}
    assert client.post("/api/email/code", json=body, headers=headers).status_code == 202
    code = re.search(r"\d{6}", sent[0][2]).group()
    wrong = "000000" if code != "000000" else "111111"
    bad = client.post("/api/email/send", json={"code": wrong}, headers=headers)
    assert bad.status_code == 403
    assert client.post("/api/email/send", json={"code": code}, headers=headers).status_code == 200
    assert "skimmer[.]invalid" in sent[1][2]
    again = client.post("/api/email/send", json={"code": code}, headers=headers)
    assert again.status_code == 410


def test_header_injection_refused(client) -> None:
    _, headers = setup(client)
    body = {"email": "a@exemple.ca\nBcc: x@exemple.ca", "incident": "script"}
    assert client.post("/api/email/code", json=body, headers=headers).status_code == 422


def test_send_mail(monkeypatch) -> None:
    calls = []

    class FakeSMTP:
        def __init__(self, *args, **kwargs) -> None:
            pass

        def __enter__(self):
            return self

        def __exit__(self, *args) -> None:
            pass

        def login(self, user: str, password: str) -> None:
            calls.append(password)

        def send_message(self, message) -> None:
            calls.append(message["To"])

    monkeypatch.setattr(smtplib, "SMTP_SSL", FakeSMTP)
    send_mail("a@exemple.ca", "Sujet", "Texte", "u@exemple.ca", "ab cd")
    assert calls == ["abcd", "a@exemple.ca"]
    with pytest.raises(MailError):
        send_mail("a@exemple.ca", "Sujet", "Texte", "", "")
