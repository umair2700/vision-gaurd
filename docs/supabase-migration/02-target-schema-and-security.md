# Target Supabase Schema and Security Design

This document defines the phase-1 target model for Supabase Postgres while keeping custom bearer auth.

## Goals
- Replace SQLite with Supabase Postgres.
- Preserve existing API contracts.
- Keep custom auth/session model in backend.
- Enforce ownership and tenant isolation with RLS.

## Database Schema (Postgres)

## `users`
- `id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY`
- `username TEXT NOT NULL`
- `password_hash TEXT NOT NULL`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`

Constraints:
- `UNIQUE (lower(username))`

## `auth_sessions`
- `token_hash TEXT PRIMARY KEY`
- `user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- `expires_at TIMESTAMPTZ NOT NULL`
- `revoked_at TIMESTAMPTZ NULL`

Indexes:
- `INDEX auth_sessions_user_expires_idx (user_id, expires_at DESC)`
- `INDEX auth_sessions_expires_idx (expires_at)`

## `sessions`
- `id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY`
- `user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE`
- `video_name TEXT NOT NULL`
- `video_path TEXT NOT NULL`
- `status TEXT NOT NULL DEFAULT 'pending'`
- `total_frames INT NOT NULL DEFAULT 0`
- `total_detections INT NOT NULL DEFAULT 0`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`

Constraints:
- `CHECK (status IN ('pending','processing','completed','error'))`
- `CHECK (total_frames >= 0)`
- `CHECK (total_detections >= 0)`

Indexes:
- `INDEX sessions_user_created_idx (user_id, created_at DESC)`
- `INDEX sessions_user_status_idx (user_id, status)`

## `detections`
- `id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY`
- `user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE`
- `session_id BIGINT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE`
- `frame_number INT`
- `class_name TEXT`
- `confidence NUMERIC(6,4)`
- `x1 NUMERIC(10,2)`
- `y1 NUMERIC(10,2)`
- `x2 NUMERIC(10,2)`
- `y2 NUMERIC(10,2)`
- `timestamp_sec NUMERIC(12,3)`
- `thumbnail TEXT`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`

Constraints:
- `CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1))`
- `CHECK (timestamp_sec IS NULL OR timestamp_sec >= 0)`

Indexes:
- `INDEX detections_session_frame_idx (session_id, frame_number)`
- `INDEX detections_user_created_idx (user_id, created_at DESC)`
- `INDEX detections_user_class_idx (user_id, class_name)`

## `user_settings`
- `user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE`
- `key TEXT NOT NULL`
- `value TEXT NOT NULL`
- `PRIMARY KEY (user_id, key)`

Recommended setting keys:
- `confidence`
- `frame_skip`
- `alert_sound`

## Settings Defaults Policy
On user creation, initialize:
- `confidence=0.25`
- `frame_skip=5`
- `alert_sound=true`

This mirrors current behavior and prevents null settings reads.

## Token Model (Custom Auth Retained)

## Token Storage Rules
- Backend generates random bearer token.
- Raw token is returned once to client.
- DB stores only `token_hash = sha256(token + AUTH_TOKEN_PEPPER)`.
- Validation compares hash and checks:
  - `revoked_at IS NULL`
  - `expires_at > now()`

## Session Lifetime
- Default `AUTH_SESSION_DAYS=30`.
- Expired sessions are pruned by scheduled cleanup job.

## RLS Design

RLS is required on:
- `sessions`
- `detections`
- `user_settings`
- `auth_sessions` (read/write controlled to owner context)

## Request Context
After token validation in backend, each transaction sets:
- `SET LOCAL app.user_id = '<resolved_user_id>'`

Policies compare table `user_id` with:
- `current_setting('app.user_id', true)::BIGINT`

## Ownership Invariants
- Every user-owned row contains `user_id`.
- Every read/update/delete query includes user scope.
- Cross-user operations fail both in app query filters and RLS policy enforcement.

## Role Strategy
- Use a dedicated runtime DB role (example: `app_backend`).
- Grant least privilege on app tables.
- Do not use a role with `BYPASSRLS`.
- Keep Supabase service role out of backend query path for user data.

## Security Hardening Checklist
- Strict CORS allowlist from env.
- Hash tokens with pepper before persistence.
- Revoke token on logout by setting `revoked_at` or deleting session row.
- Add rate limiting strategy for login/register.
- Add periodic purge for expired tokens.

## Non-Goals for Phase 1
- No migration to Supabase Auth.
- No direct PostgREST usage from frontend.
- No historical SQLite data backfill.
