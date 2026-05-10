# Scripts

Operational helpers grouped by platform.

## Windows (`scripts/windows/`)

| Script | Purpose |
|--------|---------|
| [`start_dev.bat`](windows/start_dev.bat) | Create/use `.venv` (fallback `venv`), install deps, start API + `npm run dev`. |
| [`start_prod.bat`](windows/start_prod.bat) | Build `frontend/dist`, then run **`python run.py`** (single-origin production). |

The repository root **`start_dev.bat`** and **`start_prod.bat`** files are thin wrappers that call these scripts so existing docs and double-click workflows keep working.
