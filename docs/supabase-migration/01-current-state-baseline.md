# Current-State Baseline: SQLite and API Contract

This document captures the exact current baseline before any SQLite-to-Supabase implementation.

## Source of Truth
- `backend/main.py`
- `backend/database.py`
- `frontend/src/api.js`
- `frontend/src/App.jsx`
- `frontend/src/pages/*`

## Current Storage Topology

The app uses two SQLite storage layers:

1. Global auth DB at `visionguard_auth.db`
2. Per-user DB files in `user_dbs/user_<id>.db`

### Global Auth DB Tables
- `users`
  - `id` integer PK autoincrement
  - `username` text unique not null
  - `password_hash` text not null
  - `created_at` text default datetime localtime
- `auth_sessions`
  - `token` text PK
  - `user_id` integer FK to `users(id)` cascade delete
  - `created_at` text default datetime localtime
  - `expires_at` text not null

### Per-User DB Tables
- `sessions`
  - `id` integer PK autoincrement
  - `video_name` text not null
  - `video_path` text not null
  - `status` text default `pending`
  - `total_frames` integer default 0
  - `total_detections` integer default 0
  - `created_at` text default datetime localtime
- `detections`
  - `id` integer PK autoincrement
  - `session_id` integer FK to `sessions(id)` cascade delete
  - `frame_number` integer
  - `class_name` text
  - `confidence` real
  - `x1,y1,x2,y2` real
  - `timestamp_sec` real
  - `thumbnail` text
  - `created_at` text default datetime localtime
- `settings`
  - `key` text PK
  - `value` text
  - default keys inserted on init:
    - `confidence=0.25`
    - `frame_skip=5`
    - `alert_sound=true`

## Endpoint to Database Function Mapping

### Auth Endpoints
- `POST /api/auth/register`
  - `create_user()`
  - `create_auth_session()`
- `POST /api/auth/login`
  - `authenticate_user()`
  - `create_auth_session()`
- `GET /api/auth/me`
  - `require_user()` -> `get_user_from_token()` + `get_user_db_path()`
- `POST /api/auth/logout`
  - `revoke_auth_session()`

### Detection and Session Endpoints
- `POST /api/upload`
  - no DB writes
- `POST /api/detect`
  - `create_session()`
  - background task calls:
    - `get_setting()`
    - `update_session()`
    - `add_detection()`
- `GET /api/sessions/{session_id}/status`
  - `get_session()`
- `GET /api/sessions/{session_id}/detections`
  - `get_session_detections()`
- `GET /api/history`
  - `get_all_sessions()`
- `DELETE /api/history/{session_id}`
  - `delete_session()`
- `GET /api/alerts`
  - `get_all_alerts()`
- `DELETE /api/alerts/{alert_id}`
  - `delete_alert()`
- `GET /api/stats`
  - `get_stats()`
- `GET /api/settings`
  - `get_setting()` for confidence/frame_skip/alert_sound
- `POST /api/settings`
  - `set_setting()`

## Frontend Contract Baseline (Must Be Preserved in Phase 1)

All frontend requests are routed through `frontend/src/api.js` and assume:

- Bearer token in `Authorization` header.
- JSON body on all successful responses.
- Error payload has `detail` or `message`.

### Auth Contracts
- `POST /api/auth/register` -> expects `{ token, user }`
- `POST /api/auth/login` -> expects `{ token, user }`
- `GET /api/auth/me` -> expects `{ user }`
- `POST /api/auth/logout` -> expects JSON (shape not strict)

### Data Contracts
- `GET /api/settings` -> expects:
  - `confidence`
  - `frame_skip`
  - `alert_sound`
- `POST /api/upload` -> expects:
  - `path`
  - `filename`
- `POST /api/detect` with `{ video_path, filename }` -> expects:
  - `session_id`
- `GET /api/sessions/{id}/status` -> expects:
  - `status`
  - `total_detections`
- `GET /api/sessions/{id}/detections` -> expects:
  - `{ detections: [] }`
- `GET /api/history` -> expects:
  - `{ sessions: [] }`
- `GET /api/alerts` -> expects:
  - `{ alerts: [] }`
- `GET /api/stats` -> expects:
  - `total_sessions`
  - `total_detections`
  - and related stat payload keys

## SQLite-Specific Behaviors to Replace
- Per-user DB file isolation via `get_user_db_path()`.
- `lastrowid`-based insert identity retrieval.
- `INSERT OR IGNORE` and `INSERT OR REPLACE` semantics.
- Text datetime and `datetime(...)` comparisons.

## Baseline Risks Relevant to Migration
- No first-party test suite; contract drift risk is high.
- Current DB access is tightly coupled to SQLite helper functions.
- Settings and date fields rely on permissive SQLite typing.
