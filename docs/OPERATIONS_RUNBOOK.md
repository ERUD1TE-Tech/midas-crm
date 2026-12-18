# Operations safeguards and acceptance runbook

This runbook captures safeguards that can be prepared in code and the checks
that must be completed in the chosen production environment. The project has
not been connected to a client production database or hosting account.

## Automated checks

- `npm run build` creates the production frontend.
- `npm test` runs the application, authorization, tenant isolation, and provider
  adapter tests. The PGlite tests use an embedded PostgreSQL-compatible engine.
- `npm start` validates `DATABASE_URL` and `JWT_SECRET`, then fails startup
  unless the process connects directly as `midas_app`, that role cannot bypass
  RLS, and all 16 tenant-owned tables have enabled and forced RLS.
- `GET /healthz` reports process and connector configuration status.
- `GET /readyz` checks database connectivity, effective database role, and RLS
  readiness. It returns 503 when the database is unavailable or unsafe.
- SIGTERM and SIGINT stop accepting new requests, close the PostgreSQL pool,
  and allow up to 15 seconds for shutdown.

Run the automated suite with `npm test`. For tests that reset the shared
embedded database, use `npm test -- --no-file-parallelism` if the test runner
reports fixture interference. Never point test reset settings at a live or
staging database.

## Staff and HQ acceptance checklist

Run this against a disposable staging database with at least two branches, two
staff accounts, and one HQ account. Use separate browser profiles for each
account.

1. Sign in as staff for branch A. Check conversations, customers, catalogue,
   stock, quotes, and orders are branch A only.
2. Tamper with the URL, body, and `X-Midas-Branch` header to request branch B.
   Confirm protected API responses still contain branch A data only. Confirm
   foreign record IDs return 404 or an authorization failure.
3. Create a conversation, note, quote, and catalogue update as permitted.
   Refresh and sign in again. Confirm saved data remains available.
4. Sign in as staff for branch B and confirm branch A records are invisible.
5. Sign in as HQ. Confirm network-wide reads work, a selected-branch mutation
   stays scoped to that branch, and the action is recorded in `hq_audit`.
6. Open two independent sessions on separate devices or browser profiles and
   verify updates appear after refresh. The current client refreshes on focus
   and every 30 seconds.
7. Test HttpOnly cookie issuance, logout revocation, expired sessions,
   cross-origin mutation rejection, rejected login, and disabling an account.

Automated role and RLS checks already cover cross-branch reads and writes,
HQ visibility and audit, forged branch fields, attachments, persistence after
re-authentication, and branch-scoped frontend rendering. The steps above are
still required against the selected staging PostgreSQL service and browser
build. Embedded database tests are not a substitute for that acceptance run.

## Backup and restore

Choose backup frequency, retention, encryption, and recovery-point and recovery
time objectives with the data owner. Backups contain customer information and
must receive equivalent access controls and encryption to the production
database.

Example manual custom-format backup using PostgreSQL client tools:

```sh
pg_dump --format=custom --no-owner --file=midas-$(date -u +%Y%m%dT%H%M%SZ).dump "$DATABASE_URL"
```

Store the artifact in an encrypted, access-controlled backup location. Do not
put a connection string or backup artifact in the repository. Restore only to
an isolated recovery environment, apply the intended schema version, and
verify representative counts and branch ownership before declaring recovery
successful. Record the restore date, duration, and any data loss against the
agreed recovery objectives. Schedule and monitor backups in the hosting
environment. No automated backup provider is configured by this repository.

## Monitoring and incident handling

- Monitor `/healthz` and `/readyz` separately. The former does not prove the
  database is ready.
- Alert on readiness failures, repeated HTTP 5xx responses, database
  saturation, provider webhook failures, outbound `failed` or long-lived
  `pending` messages, and Outlook sync errors.
- Do not log message text, attachment contents, passwords, JWTs, provider
  secrets, or full contact details. Restrict access to operational logs.
- Maintain a named on-call and escalation route, an incident log, and a tested
  secret-rotation procedure. For suspected disclosure, restrict access, preserve
  evidence, identify affected records and recipients, and escalate to the
  responsible party's Information Officer and privacy/legal contact.
- Pending sends require provider-side verification before reconciliation or
  retry. The app does not automatically re-dispatch an uncertain send.
- Test deployment rollback and database recovery before the first live release.
  Schema changes may require a forward fix rather than restoring an older
  application against a newer schema.

## Current acceptance run

The role-based API and UI scoping suites were run on 18 December 2026. The
production readiness checks were added to startup and tested. Staging tests,
real provider tests, scheduled backups, restore drills, external monitoring,
and incident ownership remain environment or client tasks.

## Staff offboarding

Disable a departing or compromised account and revoke all active sessions with
`npm run user:disable -- <email>`. The command uses `MIGRATION_DATABASE_URL`,
updates the account and session records in one transaction, and reports the
number of sessions revoked. Restrict that credential to authorized operators,
record the action in the organization's administrative audit log, and verify
that the user can no longer sign in. This procedure does not transfer or erase
the user's business records. Handle those under the approved retention and
ownership policy.
