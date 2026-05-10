# Verification and Acceptance Plan (Pre-Implementation)

This plan defines the test and acceptance gates that must be met before and during SQLite-to-Supabase rollout.

## Quality Gates

Migration implementation can proceed only when:
- Test strategy is approved by backend and product owners.
- Contract matrix is finalized and signed off.
- Staging environment can run verification against both backends.

Production cutover can proceed only when:
- All P0/P1 tests pass on `DATA_BACKEND=postgres`.
- No unresolved security findings in auth/RLS paths.
- Smoke journey passes end-to-end.

## Test Matrix

## A. API Contract Tests (Parity Gate)
Goal: ensure no frontend-breaking changes.

Validate exact response shape and status codes for:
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

Assertions:
- envelope names unchanged (`user`, `sessions`, `alerts`, `detections`)
- status enum unchanged (`pending`, `processing`, `completed`, `error`)
- all success responses are JSON parsable

## B. Auth and Session Security Tests
Goal: verify token security and access boundaries.

Cases:
- valid token can access protected routes
- missing token returns `401`
- invalid token returns `401`
- expired token returns `401`
- revoked token cannot be reused
- login/register behavior unchanged from frontend perspective

Storage assertions:
- raw tokens are not persisted
- only token hashes are stored

## C. RLS Isolation Tests
Goal: guarantee no cross-user data access.

Cases:
- User A cannot read User B sessions
- User A cannot read User B detections
- User A cannot mutate User B settings
- User A cannot delete User B alerts/sessions

RLS checks:
- confirm policies enabled on all user-owned tables
- confirm backend transaction sets `app.user_id` correctly

## D. Data Correctness Tests
Goal: confirm persisted values and aggregates match legacy behavior.

Cases:
- user creation seeds default settings
- create session returns valid id
- detection inserts maintain expected rounded fields
- session status transitions `pending -> processing -> completed|error`
- session delete cascades detections
- stats payload values are internally consistent

## E. Performance and Reliability Tests
Goal: ensure polling-heavy flows remain stable.

Focus endpoints:
- `GET /api/sessions/{id}/status`
- `GET /api/sessions/{id}/detections`
- `GET /api/alerts`
- `GET /api/history`

Checks:
- p95 latency under expected concurrent polling
- DB connection pool not exhausted
- no lock/timeout spikes under detection load

## F. End-to-End Smoke Tests
Goal: validate real user journey after each deploy candidate.

Journey:
1. register
2. login
3. upload video
4. start detection
5. poll status/detections
6. view history
7. view alerts
8. adjust settings
9. logout

Pass condition:
- no failed step
- expected UI-visible data appears

## Defect Severity and Go/No-Go Rules

## Blockers (No-Go)
- any auth bypass
- any RLS cross-user data leak
- contract-breaking API response for existing frontend flow
- repeated 5xx in smoke journey

## Conditional Go
- only low-severity non-security issues with approved workaround

## Required Test Artifacts
- endpoint compatibility matrix (baseline vs postgres)
- automated test report snapshots
- smoke run logs
- performance report for polling endpoints
- signed go/no-go checklist

## Suggested Acceptance Thresholds
- 100 percent pass for contract/security tests
- 0 open P0/P1 defects
- smoke tests pass in staging and production candidate
- stable metrics during controlled observation window
