"""Builds the public page from a user's profile. This is the privacy boundary:
only fields the owner switched on leave the server, and unfinished "[edit: ...]" text never does."""

import re
from typing import Any

SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$")  # 3 to 40 characters
RESERVED_SLUGS = {
    "admin", "api", "u", "demo", "www", "app", "login", "signup", "register", "settings",
    "static", "assets", "help", "about", "privacy", "terms", "support", "root", "null",
}  # fmt: skip
SUMMARY_MODES = ("tech", "support", "general")
SECTIONS = ("skills", "projects", "education", "certificates")
MAX_TEXT = 2000
MAX_ITEMS = 50

DEFAULT_SETTINGS: dict[str, Any] = {
    "show_email": False,  # contact details are off until the owner turns them on
    "show_phone": False,
    "show_location": True,
    "show_linkedin": True,
    "show_github": True,
    "summary_mode": "tech",
    "sections": {name: True for name in SECTIONS},
    "indexable": False,  # search engines are told to ignore the page unless the owner opts in
}


def clean_settings(raw: Any) -> dict[str, Any]:
    """Merges what the client sent with the defaults. Unknown keys are dropped, types are forced."""
    raw = raw if isinstance(raw, dict) else {}
    out = {k: bool(raw.get(k, DEFAULT_SETTINGS[k])) for k in DEFAULT_SETTINGS if isinstance(DEFAULT_SETTINGS[k], bool)}
    mode = raw.get("summary_mode")
    out["summary_mode"] = mode if mode in SUMMARY_MODES else DEFAULT_SETTINGS["summary_mode"]
    sections = raw.get("sections") if isinstance(raw.get("sections"), dict) else {}
    out["sections"] = {name: bool(sections.get(name, True)) for name in SECTIONS}
    return out


def _text(value: Any) -> str:
    """A safe string: real text only, trimmed, capped, and never unfinished placeholder text."""
    if not isinstance(value, str) or "[edit:" in value:
        return ""
    return " ".join(value.split())[:MAX_TEXT]


def _texts(values: Any) -> list[str]:
    items = values if isinstance(values, list) else []
    return [t for t in (_text(v) for v in items[:MAX_ITEMS]) if t]


def _dicts(values: Any) -> list[dict[str, Any]]:
    items = values if isinstance(values, list) else []
    return [v for v in items[:MAX_ITEMS] if isinstance(v, dict)]


def build_public_view(profile: Any, settings: dict[str, Any]) -> dict[str, Any]:
    profile = profile if isinstance(profile, dict) else {}
    personal = profile.get("personal") if isinstance(profile.get("personal"), dict) else {}
    summaries = profile.get("summary") if isinstance(profile.get("summary"), dict) else {}
    show = settings["sections"]

    view: dict[str, Any] = {
        "name": _text(personal.get("fullName")),
        "summary": _text(summaries.get(settings["summary_mode"])),
        "location": _text(personal.get("location")) if settings["show_location"] else "",
        "email": _text(personal.get("email")) if settings["show_email"] else "",
        "phone": _text(personal.get("phone")) if settings["show_phone"] else "",
        "linkedin": _text(personal.get("linkedin")) if settings["show_linkedin"] else "",
        "github": _text(personal.get("github")) if settings["show_github"] else "",
        "skills": _texts(profile.get("skills")) if show["skills"] else [],
        "certificates": _texts(profile.get("certificates")) if show["certificates"] else [],
        "education": [],
        "projects": [],
        "indexable": settings["indexable"],
    }

    if show["education"]:
        for e in _dicts(profile.get("education")):
            item = {
                "institution": _text(e.get("institution")),
                "degree": _text(e.get("degree")),
                "period": _text(e.get("period")),
            }
            if item["institution"]:
                view["education"].append(item)

    if show["projects"]:
        for p in _dicts(profile.get("projects")):
            name = _text(p.get("name"))
            bullets = _texts([b.get("text") for b in _dicts(p.get("bullets"))])
            if name and bullets:  # a project without a finished name or bullet is not shown
                view["projects"].append({"name": name, "stack": _text(p.get("stack")), "bullets": bullets})
    return view
