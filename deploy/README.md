# Deployment

This folder contains **container** deployment artifacts. Runtime layout stays:

| Path | Role |
|------|------|
| `backend/` | FastAPI application + DB/storage helpers |
| `frontend/` | Vite SPA (outputs `frontend/dist/` for production) |
| `models/` | YOLO weights (`best.pt`) |
| `.env` | **Required** secrets at repository root (`DATABASE_URL`, Supabase, `AUTH_TOKEN_PEPPER`, …) |

Local Windows scripts:

- Repository root **`start_dev.bat`** → proxies to **`scripts/windows/start_dev.bat`** (API + `npm run dev`)
- **`start_prod.bat`** → **`scripts/windows/start_prod.bat`** (build `frontend/dist`, then **`python run.py`**)

---

## Docker (recommended for servers)

### Prerequisites

- Docker + Docker Compose
- `.env` in the **repository root** (same level as `run.py`)

### Build and run

From the repository root:

```bash
docker compose -f deploy/docker-compose.yml up --build
```

Open `http://localhost:8000` (built SPA + API).

### Notes

- The image bakes **`frontend/dist`** into the filesystem; redeploy after UI changes by rebuilding.
- Supabase Postgres + Storage env vars must be set in `.env` (see root `.env.example`).
- Mounted volumes keep `/app/uploads` and `/app/results` across restarts when using local temp/OpenCV artifacts.
- If **`pip install`** fails inside the image for heavy ML wheels, switch the base image to a fuller Python image (e.g. `python:3.11-bookworm`) or add compiler packages in `deploy/Dockerfile` for your target platform.
