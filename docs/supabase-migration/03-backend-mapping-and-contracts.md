# Backend Mapping Plan: SQLite Helpers to Supabase Repositories

This document defines how to migrate backend data access while preserving current API behavior.

## Design Rule
Routes in `backend/main.py` keep the same:
- paths
- methods
- request bodies
- response envelopes/field names
- status strings used by frontend

Only persistence internals change.

## Proposed Internal Structure

Create a DB abstraction with two backends:
- `sqlite` (existing behavior, rollback path)
- `postgres` (new Supabase behavior)

Suggested layout:
- `backend/db/engine.py`
- `backend/db/context.py`
- `backend/repositories/auth_repo.py`
- `backend/repositories/session_repo.py`
- `backend/repositories/detection_repo.py`
- `backend/repositories/settings_repo.py`
- `backend/repositories/stats_repo.py`
- `backend/services/auth_service.py`
- `backend/services/detection_service.py`

## Function Mapping Table

| Current SQLite Function | Postgres Repository Equivalent | Required Contract Behavior |
|---|---|---|
| `init_db()` | `postgres_migrate_or_verify()` | startup ensures schema ready |
| `get_user_db_path(user_id)` | removed, replaced by `user_id` scoping | no path returned to route logic |
| `create_user(username, password)` | `auth_repo.create_user(...)` | returns `{id, username}` or `None` |
| `authenticate_user(username, password)` | `auth_repo.authenticate_user(...)` | returns `{id, username}` or `None` |
| `create_auth_session(user_id, days)` | `auth_repo.create_auth_session(...)` | returns bearer token string |
| `get_user_from_token(token)` | `auth_repo.get_user_from_token(...)` | returns user dict if active session |
| `revoke_auth_session(token)` | `auth_repo.revoke_auth_session(...)` | logout revokes current token |
| `create_session(video_name, video_path, db_path)` | `session_repo.create_session(user_id, ...)` | returns `session_id` |
| `update_session(session_id, db_path, **kwargs)` | `session_repo.update_session(user_id, session_id, ...)` | updates status/frame/detection counters |
| `get_session(session_id, db_path)` | `session_repo.get_session(user_id, session_id)` | returns same payload fields |
| `add_detection(...)` | `detection_repo.add_detection(user_id, ...)` | persists rounded values and thumbnail URL |
| `get_session_detections(session_id, db_path)` | `detection_repo.list_by_session(user_id, session_id)` | same sort and fields |
| `get_all_sessions(db_path)` | `session_repo.list_history(user_id)` | same order and fields |
| `get_all_alerts(db_path, limit)` | `detection_repo.list_alerts(user_id, limit)` | includes `video_name` join |
| `delete_alert(alert_id, db_path)` | `detection_repo.delete_alert(user_id, alert_id)` | no cross-user delete |
| `delete_session(session_id, db_path)` | `session_repo.delete_session(user_id, session_id)` | cascade delete detections |
| `get_stats(db_path)` | `stats_repo.get_stats(user_id)` | return same aggregate keys |
| `get_setting(key, db_path, default)` | `settings_repo.get_setting(user_id, key, default)` | same defaults behavior |
| `set_setting(key, value, db_path)` | `settings_repo.upsert_setting(user_id, key, value)` | same write semantics |

## Route-Level Compatibility Matrix

No phase-1 route renames:
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET /api/health`
- `POST /api/upload`
- `POST /api/detect`
- `GET /api/sessions/{id}/status`
- `GET /api/sessions/{id}/detections`
- `GET /api/history`
- `DELETE /api/history/{id}`
- `GET /api/alerts`
- `DELETE /api/alerts/{id}`
- `GET /api/stats`
- `GET /api/settings`
- `POST /api/settings`
- `GET /api/reload-model`

## Auth Context Handling Pattern

1. Resolve token to user in auth repository.
2. Start DB transaction for request.
3. `SET LOCAL app.user_id` to resolved user id.
4. Execute repository queries.
5. Commit/rollback.

This allows RLS policies to enforce ownership by default.

## Frontend Contract Safeguards

Keep these exact envelopes:
- auth: `{ token, user }`, `{ user }`
- collections: `{ sessions: [...] }`, `{ alerts: [...] }`, `{ detections: [...] }`
- settings: `{ confidence, frame_skip, alert_sound }`

Keep status values:
- `pending`
- `processing`
- `completed`
- `error`

## Migration Notes for Existing Behavior
- Replace `lastrowid` with `INSERT ... RETURNING id`.
- Replace `INSERT OR IGNORE` with `ON CONFLICT DO NOTHING`.
- Replace `INSERT OR REPLACE` with `ON CONFLICT (...) DO UPDATE`.
- Keep numeric rounding behavior in service/repository layer to avoid response drift.

## Feature Toggle Contract

Use env-based data backend selector:
- `DATA_BACKEND=sqlite` (default during rollout)
- `DATA_BACKEND=postgres`

The toggle switches repository bindings only, not route layer behavior.
