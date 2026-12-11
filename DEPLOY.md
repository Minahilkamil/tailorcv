# Deploy TailorCV (all free)

Three pieces, each on a free plan:

| Piece | Where | Why |
|---|---|---|
| Database | **Neon** (Postgres) | Free plan has no card and data is kept. Do NOT use Render's free Postgres: it expires and the data is deleted. |
| Backend (FastAPI) | **Render** web service | Free, but sleeps after 15 min idle, so the first request takes up to ~1 minute. |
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
1. neon.com: sign up, create a project (pick the region closest to you / your Render region).
2. Copy the **connection string** (starts with `postgresql://...`, ends with `?sslmode=require`). Keep it secret. The app accepts it exactly as pasted.

## 2. Backend: Render
1. render.com: New + > **Web Service** > connect your GitHub repo.
2. Settings:
   - **Root Directory:** `backend`
   - **Runtime:** Python 3
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Instance type:** Free
   - **Health Check Path:** `/api/health`
3. Environment variables:
   - `SECRET_KEY` = a long random value (`python -c "import secrets; print(secrets.token_urlsafe(48))"`). Use a NEW one, not your local one.
   - `DATABASE_URL` = the Neon string from step 1
   - `CORS_ORIGINS` = your Vercel address (fill in after step 3; for now put `http://localhost:5173`)
   - `GEMINI_API_KEY` and `GEMINI_MODEL` (optional, for the AI button)
4. Deploy. When it is live you get an address like `https://tailorcv-api.onrender.com`. Open `/api/health` on it: you should see `{"status":"ok"}`. `/docs` shows all endpoints.

## 3. Frontend: Vercel
1. vercel.com: Add New > Project > import the same GitHub repo. Leave the root as the repo root. Vercel detects Vite.
2. Environment variables (set them **before** the build, because Vite bakes them in):
   - `VITE_API_URL` = your Render address (no trailing slash)
   - `VITE_REPO_URL` = your GitHub repo address (optional: shows a "View the source code" button on the landing page)
   The included `vercel.json` makes links like `/u/your-name` open the app instead of a 404.
3. Deploy. You get an address like `https://tailorcv.vercel.app`.

## 4. Connect them
Back on Render, set `CORS_ORIGINS` to your exact Vercel address (`https://tailorcv.vercel.app`, no trailing slash). Save: Render redeploys. Without this the browser blocks every request.

## 5. First run
1. Open the Vercel address (the first load may take ~1 minute while the server wakes).
2. **Create your account.**
3. Immediately set `ALLOW_REGISTRATION` = `false` on Render. Otherwise anyone who finds the link can sign up and use your server and AI quota.
4. Profile > Import JSON (or "Upload to my account" if the browser offers it).

## Know the limits
- **Sleeping server:** the first request after 15 min idle is slow. The app shows a message. A paid instance (about $7/month at the time of writing) removes it.
- **Back up your data:** Profile > Export JSON now and then. Neon's free plan only keeps a short restore window.
- **Never commit** `.env` files. If a key leaks, delete it in Google AI Studio and make a new one.
- Anyone with a stolen login token could read your CV data until it expires (a week). Use a real password and log out on shared computers.

## Share it with recruiters
1. In the app: **Share** tab > pick a link name > tick "Published" > Save. Your page is `https://your-site/u/your-name`.
2. Email and phone stay hidden unless you switch them on. Check the page in a private window before sending it anywhere.
3. Put two links in your CV and LinkedIn: your public page, and the landing page (recruiters can press "Try the demo" without signing up).
4. The demo needs no server for its data, but the first page load can still be slow while the free server wakes up.
