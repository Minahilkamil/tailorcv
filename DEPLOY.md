# Deploy TailorCV (all free)

Three pieces, each on a free plan:

| Piece | Where | Why |
|---|---|---|
| Database | **Neon** (Postgres) | Free plan has no card and data is kept. Do NOT use Render's free Postgres: it expires and the data is deleted. |
| Backend (FastAPI) | **Vercel** (Python function) | Free for personal projects. Configured by `backend/pyproject.toml` (`[project]` dependencies + `[tool.vercel]` entrypoint), so no build or start command is needed. |
| Frontend (React) | **Vercel** | Free for personal projects. |

Free plans and limits change. Check each site's pricing page if something here looks different.

## 0. Put the project on GitHub
In the `tailorcv` folder:
```bash
git init
git add .
git commit -m "TailorCV"
```
Create an empty repo on github.com, then run the two commands GitHub shows (`git remote add origin ...` and `git push -u origin main`).
Check on GitHub that **`backend/.env` is NOT there** (the .gitignore keeps it out). Never upload keys.

## 1. Database: Neon
1. neon.com: sign up, create a project (pick the region closest to your users / your backend's region).
2. Copy the **connection string** (starts with `postgresql://...`, ends with `?sslmode=require`). Keep it secret. The app accepts it exactly as pasted.

## 2. Backend: Vercel
1. vercel.com: Add New > Project > import the same GitHub repo.
2. **Root Directory:** `backend`. Vercel detects Python from `backend/pyproject.toml`:
   `[project]` lists the dependencies and `[tool.vercel]` (`entrypoint = "app.main:app"`)
   tells Vercel how to serve the FastAPI app, so no build or start command is needed.
3. Environment variables (add them **before** the first deploy):
   - `SECRET_KEY` = a long random value (`python -c "import secrets; print(secrets.token_urlsafe(48))"`). Use a NEW one, not your local one.
   - `DATABASE_URL` = the Neon string from step 1
   - `CORS_ORIGINS` = your frontend's Vercel address (fill in after step 3; for now put `http://localhost:5173`)
   - `GEMINI_API_KEY` and `GEMINI_MODEL` (optional, for the AI button)
4. Deploy. You get an address like `https://tailorcv-api.vercel.app`. Open `/api/health` on it: you should see `{"status":"ok"}`. `/docs` shows all endpoints.

## 3. Frontend: Vercel
1. vercel.com: Add New > Project > import the same GitHub repo. Leave the root as the repo root. Vercel detects Vite.
2. Environment variables (set them **before** the build, because Vite bakes them in):
   - `VITE_API_URL` = your backend's Vercel address (no trailing slash)
   - `VITE_REPO_URL` = your GitHub repo address (optional: shows a "View the source code" button on the landing page)
   The included `vercel.json` makes links like `/u/your-name` open the app instead of a 404.
3. Deploy. You get an address like `https://tailorcv.vercel.app`.

## 4. Connect them
Back on Vercel (the backend project), set `CORS_ORIGINS` to your exact frontend address (`https://tailorcv.vercel.app`, no trailing slash), then redeploy. Without this the browser blocks every request.

## 5. First run
1. Open the Vercel address (the first request may take a moment while the backend function's first cold start completes).
2. **Create your account.**
3. Immediately set `ALLOW_REGISTRATION` = `false` on Vercel (the backend project). Otherwise anyone who finds the link can sign up and use your server and AI quota.
4. Profile > Import JSON (or "Upload to my account" if the browser offers it).

## Know the limits
- **Cold starts:** the backend is a serverless function, so the first request after a while can take a moment while it spins up. The app shows a message if the server cannot be reached.
- **Back up your data:** Profile > Export JSON now and then. Neon's free plan only keeps a short restore window.
- **Never commit** `.env` files. If a key leaks, delete it in Google AI Studio and make a new one.
- Anyone with a stolen login token could read your CV data until it expires (a week). Use a real password and log out on shared computers.

## Share it with recruiters
1. In the app: **Share** tab > pick a link name > tick "Published" > Save. Your page is `https://your-site/u/your-name`.
2. Email and phone stay hidden unless you switch them on. Check the page in a private window before sending it anywhere.
3. Put two links in your CV and LinkedIn: your public page, and the landing page (recruiters can press "Try the demo" without signing up).
4. The demo needs no server for its data, but the first request can still be slow while the backend's cold start completes.
