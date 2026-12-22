import smtplib
import ssl
from email.message import EmailMessage


class MailError(Exception):
    pass


def send_mail(to: str, subject: str, body: str, user: str, password: str) -> None:
    if not user or not password:
        raise MailError("Courriel non configuré")
    message = EmailMessage()
    message["From"] = f"Vanech Vigie <{user}>"
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)
    try:
        context = ssl.create_default_context()
        with smtplib.SMTP_SSL("smtp.gmail.com", 465, context=context, timeout=15) as smtp:
            smtp.login(user, password.replace(" ", ""))
            smtp.send_message(message)
    except (smtplib.SMTPException, OSError) as exc:
        raise MailError("Envoi impossible") from exc
