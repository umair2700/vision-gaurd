# Rollout and Rollback Runbook

This runbook defines the migration rollout sequence from SQLite to Supabase Postgres with rollback points.

## Migration Strategy
- Fresh-start migration (no historical import from SQLite).
- Backend API contract remains unchanged.
- Controlled rollout using backend storage toggle.

## Required Feature Flags and Env
- `DATA_BACKEND=sqlite|postgres`
- `DATABASE_URL=<supabase_pooler_url>`
- `AUTH_TOKEN_PEPPER=<secret>`
- `APP_ENV=local|staging|prod`
- `CORS_ORIGINS=<comma-separated>`

## Phase 0: Provisioning and Design Validation

Goals:
- Provision Supabase project.
- Apply schema, indexes, constraints, and RLS.
- Validate role permissions and app role access.

Exit criteria:
- DB health query succeeds from backend runtime identity.
- RLS policies reject cross-user access in manual checks.

Rollback:
- None required (production traffic unchanged).

## Phase 1: Dual-Backend Readiness (Staging)

Goals:
- Add data backend abstraction in code (sqlite and postgres implementations).
- Keep `DATA_BACKEND=sqlite` by default.
- Deploy to staging and execute verification suite for both backends.

Execution:
1. Deploy with abstraction included.
2. Run tests with `DATA_BACKEND=sqlite` baseline.
3. Run tests with `DATA_BACKEND=postgres`.
4. Compare contract snapshots.

Exit criteria:
- Contract parity for all frontend-consumed endpoints.
- No P0/P1 security failures.

Rollback:
- Set `DATA_BACKEND=sqlite` and redeploy.

## Phase 2: Production Cutover (Fresh Start)

Preconditions:
- Stakeholder notice sent for fresh-start window.
- User expectation documented: old SQLite history is not moved.
- On-call owner and rollback owner assigned.

Execution:
1. Freeze deployment window.
2. Set production env `DATA_BACKEND=postgres`.
3. Deploy backend.
4. Perform smoke journey:
   - register
   - login
   - upload
   - detect
   - history/alerts/stats/settings
   - logout

Exit criteria:
- Smoke tests pass.
- Error rate and latency are within thresholds.
- New user flows function end-to-end.

Rollback:
- Revert `DATA_BACKEND=sqlite`.
- Redeploy previous stable release.
- Announce rollback event and incident summary.

## Phase 3: Stabilization

Duration:
- 1-2 release cycles (recommended).

Monitoring focus:
- auth failures
- detection job completion rates
- polling endpoint latency (`/status`, `/detections`)
- DB connection/pool pressure
- SQL error rates and lock timeouts

Exit criteria:
- Stable operation through agreed observation window.

Rollback:
- Still possible via `DATA_BACKEND=sqlite` while SQLite path exists.

## Phase 4: SQLite Decommission

Execution:
1. Confirm stabilization criteria achieved.
2. Remove SQLite repository implementation and toggle.
3. Remove SQLite-specific docs/scripts where obsolete.
4. Archive decommission notes.

Rollback:
- Requires release rollback to a pre-decommission build.

## Cutover Checklist
- [ ] Supabase schema migration applied successfully.
- [ ] RLS policies enabled and validated.
- [ ] Runtime role has least privilege grants.
- [ ] Secrets injected in target environment.
- [ ] Contract test suite green.
- [ ] Smoke test runbook executed and logged.
- [ ] Incident/rollback contacts available.

## Rollback Checklist
- [ ] Confirm failing symptom and severity threshold met.
- [ ] Set `DATA_BACKEND=sqlite`.
- [ ] Deploy rollback release.
- [ ] Verify auth and detection flows recovered.
- [ ] Publish status update and postmortem action items.

## Communication Plan
- Before cutover:
  - announce fresh-start behavior and expected window
- During cutover:
  - post start, validation checkpoint, completion/rollback status
- After cutover:
  - share summary with key metrics and known follow-ups
