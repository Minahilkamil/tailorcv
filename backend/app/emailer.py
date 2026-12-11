"""Sends password-reset emails.

When SMTP is not configured (the default for local dev), the reset link is printed to the
server log instead. Swap `send_reset_email` for a real provider (Resend, Postmark, ...) later
without touching the auth router.
"""

import smtplib
from email.message import EmailMessage

from .config import settings


def build_reset_link(token: str) -> str:
    base = settings.app_base_url.rstrip("/")
    return f"{base}/reset-password?token={token}"


def send_reset_email(to_email: str, token: str) -> None:
    """Send (or log) a password-reset link. Never raises: a failed send must not leak whether
    the account exists."""
    link = build_reset_link(token)
    if not settings.smtp_host:
        # No email service configured: show the link in the backend terminal for local testing.
        print(f"[password-reset] {to_email}: {link}", flush=True)
        return
    try:
        msg = EmailMessage()
        msg["Subject"] = "Reset your TailorCV password"
        msg["From"] = settings.smtp_from or settings.smtp_username
        msg["To"] = to_email
        msg.set_content(
            "Someone asked to reset your TailorCV password. If that was you, open this link:\n\n"
            f"{link}\n\n"
            "The link works for 30 minutes and can only be used once. Ignore this email if you "
            "did not request a reset."
        )
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as smtp:
            smtp.starttls()
            if settings.smtp_username:
                smtp.login(settings.smtp_username, settings.smtp_password)
            smtp.send_message(msg)
    except Exception:
        # Do not surface email errors to the endpoint: they would reveal the account exists.
        print(f"[password-reset] failed to email {to_email}: {link}", flush=True)
