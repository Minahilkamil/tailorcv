# TailorCV

[![CI](https://github.com/Minahilkamil/tailorcv/actions/workflows/ci.yml/badge.svg)](https://github.com/Minahilkamil/tailorcv/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Live demo](https://img.shields.io/badge/Live_demo-online-success.svg)](https://tailorcv-izje.vercel.app)

**Live app:** <https://tailorcv-izje.vercel.app>

**Deployed with:** Vercel (frontend + backend), Neon Postgres, and GitHub Actions CI.

Paste a job description, get a CV re-rendered for that job. The AI only *selects*
from your verified master profile; it never writes new claims.

## What it does
- **Master profile:** write your facts once — summary, skills, projects, bullets, education, certificates.
- **Tailor per job:** paste a job ad; the analyzer finds must-have vs nice-to-have skills and the selection engine picks the most relevant projects and bullets.
- **Match score and honest gaps:** see how well you fit and which required skills your profile does not show.
- **Many CVs:** keep one tailored CV per application and switch between them.
- **Application tracker:** save the exact CV you sent, get follow-up reminders, and draft a cover letter from your own facts.
- **Download a real PDF:** save the CV as an A4 PDF with selectable text and clickable links.

## Try the demo (no account)
Click **"Try the demo (no account)"** on the landing page. It loads made-up sample data
in your browser tab so a recruiter can try the whole flow — no sign-up needed. Anything
you type in the demo stays in the browser and is never sent to the server.

## Tech stack
- **Frontend:** React + TypeScript + Vite (deployed on Vercel)
- **Backend:** Python FastAPI + SQLAlchemy 2.0
- **Database:** Neon Postgres (SQLite for local runs and the E2E tests)
- **Tests:** Vitest (unit), Playwright (end-to-end), pytest (backend)
- **CI:** GitHub Actions

## What it looks like
| | |
|---|---|
| ![Landing page with demo](docs/screenshots/01-landing.png) | ![Profile](docs/screenshots/02-profile.png) |
| **Landing:** try the demo with no account | **Profile:** your verified facts, with a completeness guide |
| ![Tailored CV](docs/screenshots/03-cv-tailored.png) | ![Tracker](docs/screenshots/04-tracker.png) |
| **CV:** paste a job ad, get keywords, a match score, an honest gap list and a CV built for it | **Tracker:** every application, follow-up reminders, the exact CV you sent |
| ![Cover letter](docs/screenshots/05-letter.png) | ![Public page](docs/screenshots/06-public-page.png) |
| **Write:** a draft built only from your own facts | **Public page:** a link recruiters can open, showing only what you choose |

Screenshots use made-up sample data. Regenerate them with `npm run screenshots` (backend and browser needed, same as the E2E tests).

## Design principles
- **Nothing is hardcoded to a person.** All content comes from the user's own profile; the app code contains only a made-up sample ("Alex Morgan") for the demo.
- **The AI never writes your CV.** It only reads the job ad. Selection is plain, tested code.
- **Privacy by default.** The public page is off until you publish it; email and phone stay hidden until you switch them on; search engines are told to ignore it unless you opt in; unfinished text never leaves the server.
- **Everything has a fallback.** No AI key, no server limit, no network: the app still works.

## Run (two terminals)
1. Backend (Python/FastAPI): follow `backend/README.md`, then `uvicorn app.main:app --reload` (port 8000).
2. Frontend (Vite dev server, port 5173):
```bash
copy .env.example .env      # Windows (cp on Mac/Linux)
npm install
npm run dev
```

## Tests
| What | Command | Covers |
|---|---|---|
| Frontend unit tests (Vitest) | `npm test` | JD analyzer, selection engine, match score, tracker logic, letters, dates |
| Type check | `npm run typecheck` | TypeScript |
| Backend tests (pytest) | `cd backend` then `pytest` | accounts, data isolation, AI step (mocked), login throttling |
| Backend lint (ruff, incl. security rules) | `ruff check .` and `ruff format --check .` | style and common security mistakes |
| End-to-end (Playwright) | `npx playwright install chromium` once, then `npm run e2e` | real browser + real backend + fresh database: sign up, tailor, track, write, reload, sign in again |

For `npm run e2e`, activate the backend's virtual environment first (so `python` has FastAPI installed).
GitHub Actions (`.github/workflows/ci.yml`) runs all of the above on every push.

## Roadmap (one feature at a time)
- [x] 1. Project setup + Master Profile (CRUD, autosave, JSON export/import)
- [x] 2. UK-style CV template + live preview + PDF export
- [x] 3. JD analyzer (keywords, must-have vs nice-to-have) + selection engine + match score
- [x] 4. Match score + honest gap list (shipped together with 3)
- [x] 5a. Python FastAPI backend: accounts (JWT), cloud storage, one-time upload of browser data
- [x] 5b. Free AI keyword extraction (Gemini free tier) with cache, daily limit and automatic fallback
- [x] 8. Deploy prep: Neon Postgres + Vercel (frontend + backend), login throttling, closable sign-ups (see DEPLOY.md)
- [x] 6. Application tracker + follow-up reminders (saves the exact CV sent)
- [x] 7. Cover letter / email draft, answers bank

## Structure
```
src/
  types/        data models (Profile, Project, Bullet...)
  data/         seed profile
  lib/          storage (swap-able repository), JSON import/export
  components/   shared UI (Field, StringListEditor)
  features/     one folder per feature
```
Nothing in the code is tied to one person: a new user starts blank, explores sample data, or imports their own profile JSON.

Storage is behind repository interfaces; `src/lib/repositories.ts` talks to the FastAPI backend
(the old localStorage versions are kept for the one-time upload).

## Done since the first roadmap
- [x] Tests and CI (unit, backend, real-browser E2E, GitHub Actions)
- [x] Demo mode (no account, sample data kept in the browser tab)
- [x] Public page for recruiters (`/u/your-name`), with server-side privacy filtering
- [x] Auth forms polish: password show/hide toggle, "Confirm password", and a password strength meter
- [x] Toasts and a sign-out confirmation dialog
- [x] Account settings: change password and delete account
- [x] Real PDF download (A4, selectable text, clickable links)
- [x] Multiple saved CVs (one per job application), with new / rename / duplicate / delete
- [x] Sticky header

## Still to do before opening it to the public
- [ ] Email verification.
- [ ] Password-reset **email**: the reset flow, tokens and pages are built, but no email
      provider is connected yet, so a live "Forgot password" request does not send a real email.
- [x] Delete account
- [ ] Export all data; privacy policy
- [ ] Database migrations (Alembic) and error monitoring
- [ ] CV import (PDF/Word), Word export, more templates
