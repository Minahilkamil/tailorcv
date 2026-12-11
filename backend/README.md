# TailorCV backend (FastAPI)

Login (JWT + bcrypt) and cloud storage for the TailorCV app.

## Run it (Windows PowerShell; needs Python 3.10+)
```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(48))"   # paste the result as SECRET_KEY in .env
uvicorn app.main:app --reload
```
Open http://localhost:8000/docs to try every endpoint in the browser.

## Free AI (optional)
The app works without it. To turn it on:
1. Sign in at aistudio.google.com with a Google account and create an API key (free, no card needed at the time of writing; limits change, check the site).
2. In AI Studio pick a **free Flash / Flash-Lite model** and copy its exact model id.
3. Put both in `.env`: `GEMINI_API_KEY=...` and `GEMINI_MODEL=...`, then restart uvicorn.

Only the job advert text is sent to Google; never the profile or CV. Free-tier content may be used by Google to improve its products, which is why the profile stays out of it.
Answers are cached (same advert = no quota used) and each user has a daily limit (`AI_DAILY_LIMIT`).

## Tests
```powershell
pip install -r requirements-dev.txt
pytest
```

## Endpoints
| Method | Path | What |
|---|---|---|
| POST | /api/auth/register | create account, returns a token |
| POST | /api/auth/login | sign in, returns a token |
| GET | /api/auth/me | who am I (needs token) |
| GET / PUT / DELETE | /api/documents/{profile\|applications\|answers} | your data (needs token) |
| GET | /api/ai/status | is AI set up, how many requests left today |
| POST | /api/ai/keywords | skills a job advert asks for (AI, cached, rate limited) |
| GET | /api/health | is the server up |

## Design notes (good to explain in an interview)
- Passwords are hashed with bcrypt; only the hash is stored.
- Login answers "wrong email or password" for both cases and takes similar time, so accounts cannot be probed.
- Every data query filters by the signed-in user's id, so users cannot see each other's data (there is a test for it).
- Data is stored as one JSON document per user per kind. It matches how the React app saves, and keeps the schema small. Trade-off: last write wins.
- The server refuses to start without a real SECRET_KEY.
- The AI reads untrusted text (job ads). It is told to only extract, its output is forced into a JSON schema, then validated again (length, duplicates, allowed values), and it only ever ranks content the user already wrote.
- The Google key lives only in `.env` on the server and is sent in a header, never in a URL or to the browser.
- Login is throttled: 5 wrong passwords for an email blocks it for 15 minutes (in memory, fine for one server). Sign-ups can be closed with `ALLOW_REGISTRATION=false`.
- Not done yet: email verification, password reset, database migrations (tables are created on start; add Alembic before changing the schema).
