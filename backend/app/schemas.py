import re
from typing import Any

from pydantic import BaseModel, field_validator

_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _clean_email(v: str) -> str:
    v = v.strip().lower()
    if len(v) > 254 or not _EMAIL.match(v):
        raise ValueError("Enter a valid email address.")
    return v


def _check_length(v: str) -> str:
    # bcrypt only uses the first 72 bytes, so longer passwords are rejected, not silently cut.
    if len(v.encode()) > 72:
        raise ValueError("Password is too long (72 characters at most).")
    return v


def _validate_password(v: str) -> str:
    v = _check_length(v)
    if len(v) < 8:
        raise ValueError("Password must be at least 8 characters.")
    return v


class RegisterIn(BaseModel):
    email: str
    password: str

    _email = field_validator("email")(_clean_email)
    _password = field_validator("password")(_validate_password)


class LoginIn(BaseModel):
    email: str
    password: str

    _email = field_validator("email")(_clean_email)
    _length = field_validator("password")(_check_length)


class ForgotPasswordIn(BaseModel):
    email: str

    _email = field_validator("email")(_clean_email)


class ResetPasswordIn(BaseModel):
    token: str
    new_password: str

    _password = field_validator("new_password")(_validate_password)


class ChangePasswordIn(BaseModel):
    current_password: str
    new_password: str

    _current = field_validator("current_password")(_check_length)
    _new = field_validator("new_password")(_validate_password)


class DeleteAccountIn(BaseModel):
    # Either the account password or the literal word "DELETE" is accepted, so the check
    # mirrors the confirm step in the UI. Length is validated like every other password.
    password: str

    _password = field_validator("password")(_check_length)


class MessageOut(BaseModel):
    message: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"  # noqa: S105 (a label, not a secret)
    email: str


class MeOut(BaseModel):
    email: str


class DocumentIn(BaseModel):
    data: Any


class DocumentOut(BaseModel):
    data: Any | None
