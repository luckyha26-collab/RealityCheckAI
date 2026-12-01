# Reality Check AI

AI-powered threat & misinformation detection platform featuring Fake News, URL Phishing, Email Phishing, Fake Job Posting, and Deepfake (Image/Video/Audio) analysis.

## Project Structure

- `backend/` — FastAPI + SQLAlchemy (PostgreSQL) REST API
- `reality-check/` — React + TypeScript + Vite + Tailwind CSS frontend
- `render.yaml` — Render Blueprint for deploying PostgreSQL, the FastAPI API, and the React Static Site together

---

## Local Development

### 1. Backend (`backend/`)

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
# source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env   # Fill in DATABASE_URL, JWT_SECRET_KEY, and API keys
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

*(Windows users can also run `start-reality-check.bat` / `stop-reality-check.bat` once `backend/venv` and `.env` are configured.)*

### 2. Frontend (`reality-check/`)

```bash
cd reality-check
npm install
cp .env.example .env   # Set VITE_GOOGLE_CLIENT_ID if using Google Sign-In
npm run dev
```

Vite dev server runs on `http://localhost:5173` and proxies `/api` requests to `http://127.0.0.1:8000`.

---

## Deploying to Render (from GitHub)

1. **Push this folder to a GitHub repository** (`.gitignore` excludes `venv/`, `node_modules/`, `.env`, and uploaded media so the repo is ~1.3 MB).
2. In Render Dashboard, click **New + → Blueprint** and select your GitHub repository.
3. Render reads `render.yaml` and sets up:
   - `reality-check-db` (PostgreSQL)
   - `reality-check-api` (FastAPI Python Web Service)
   - `reality-check-web` (React Static Site with SPA routing)
4. Fill in the prompted environment variables in Render:
   - **Backend (`reality-check-api`)**: `CORS_ORIGINS` (your Render frontend URL, e.g. `https://reality-check-web.onrender.com`), plus your AI provider keys (`GEMINI_API_KEY`, `GROQ_API_KEY`, `HIVE_API_KEY`, `MODULATE_API_KEY`, `VIRUSTOTAL_API_KEY`, `GOOGLE_CLIENT_ID`).
   - **Frontend (`reality-check-web`)**: `VITE_API_URL` (your Render backend URL, e.g. `https://reality-check-api.onrender.com`) and `VITE_GOOGLE_CLIENT_ID`.
   - Rebuild `reality-check-web` once `VITE_API_URL` is set (Vite embeds `VITE_*` variables at build time).

> **Note on Render Free Tier:** Free Web Services use an ephemeral filesystem (stored deepfake media in `backend/media/` does not persist across restarts unless you attach a paid Persistent Disk) and have 512 MB RAM (the optional local TensorFlow/YAMNet dependencies are kept separate in `backend/requirements-audio-ml.txt` so the core API stays within 512 MB).
