# Multi-Tenant Support — Architecture

> Written 2026-09-05. Tenant = franchise branch. Isolation is enforced by
> Postgres Row-Level Security (RLS), per explicit user approval — the
> stronger of the two realistic options discussed (app-layer scoping vs. DB
> row-level security), chosen over app-layer-only filtering specifically
> because RLS survives a missed/buggy WHERE clause in application code.

## The requirement, restated

One universal login screen. A Midas Paarl user logs in and sees only Paarl's
data (enquiries, customers, etc.) — completely separate from a Midas
Bredasdorp user, who sees only Bredasdorp's data, from the same login screen
and the same codebase.

## Why RLS over app-layer scoping

| | App-layer scoping (`WHERE branch_id = ?` in every query) | Postgres RLS (this implementation) |
|---|---|---|
| Enforcement point | Application code, per query | The database itself, per connection/transaction |
| Failure mode | A missed/forgotten WHERE clause silently leaks cross-tenant rows | A missed WHERE clause still can't leak data — RLS blocks it regardless |
| Effort | Low | Medium (schema + session-context plumbing) |
| Right for | A single small app, short-lived prototype | A real multi-tenant product handling real customer PII across 300+ franchises |

MIDAS's actual scale (300+ franchise stores) is exactly the case RLS is
built for — this is the standard pattern used by real franchise/vertical
SaaS products at this scale, not an over-engineered choice for a demo.

## How it actually works

```text
Login (email+password)
   -> server/auth.js verifies against Postgres `users` table (bcrypt)
   -> issues a JWT: { sub: userId, role, branchId }
   -> frontend stores the token, sends it as Authorization: Bearer <token>

Every protected request
   -> server/auth.js requireAuth() verifies the JWT, sets req.user
   -> server/routes/tenant.js resolves { branchId, isHqAdmin } from req.user
   -> server/db/pool.js withTenantContext() opens a transaction, runs
      SET LOCAL app.current_branch_id = '<branchId>'
      SET LOCAL app.is_hq_admin = '<true|false>'
   -> the actual SQL query runs INSIDE that transaction
   -> Postgres RLS policies (schema.sql) silently filter every row to
      match app.current_branch_id, UNLESS app.is_hq_admin = 'true'
   -> transaction commits, connection returns to the pool with the
      session settings cleared (SET LOCAL is transaction-scoped)
```

**Why `SET LOCAL` inside a transaction, not a bare `SET`:** the app uses a
connection pool (`pg.Pool`) that reuses physical connections across
unrelated requests. A bare `SET` would persist on that connection and could
leak one request's tenant context into the next request that happens to
reuse it. `SET LOCAL` inside an explicit `BEGIN`/`COMMIT` is scoped to that
one transaction only — this is the standard, correct pattern for
per-request RLS context with a pooled connection, not an incidental detail.

## The connecting role must not bypass RLS (a real bug, found 2026-09-09)

`FORCE ROW LEVEL SECURITY` (in `schema.sql`) only closes the *table-owner*
bypass loophole. It has **no effect** on a role carrying Postgres's separate
`BYPASSRLS` attribute — a role with that attribute ignores RLS policies
entirely, `FORCE` or not. This was discovered the first time the RLS proof
tests (`server/__tests__/tenant.test.js`) ran against a real database (Neon):
isolation failed completely, because **every role Neon provisions through its
own management API carries `rolbypassrls = true` by default** — including
the database owner role and any role created via Neon's "create role" API/MCP
tool. `ALTER ROLE ... NOBYPASSRLS` on an already-provisioned Neon role is
rejected outright ("permission denied to alter role").

**The fix that actually works on Neon**: create a *new* role via plain SQL,
setting the attribute at creation time — `CREATE ROLE midas_app LOGIN
PASSWORD '...' NOBYPASSRLS` — then grant it only the specific privileges it
needs (`SELECT`/`INSERT`/`UPDATE`/`DELETE` on `customers`/`enquiries`,
`SELECT` on `branches`/`users`, `USAGE` on the schema). The application
connects as this restricted role, never as the database owner.

**Verify this for any Postgres provider, not just Neon** — before trusting
RLS on a new environment:
```sql
SELECT rolname, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user;
```
Both `rolsuper` and `rolbypassrls` must be `false` for the role the
application actually connects as. See `LESSONS.md`'s 2026-09-09 entry for the
full incident (this bug shipped alongside a second one — a test-harness bug
that had been silently skipping the entire RLS proof suite on every run,
which is *why* the RLS gap went unnoticed until now).

## Two-tier data-access boundary (deliberate, not an oversight)

`branches` and `users` are **not** RLS-scoped the same way `customers` and
`enquiries` are:

- Login must be able to look up a `users` row by email **before** any
  tenant context exists yet — RLS-scoping `users` by branch would make
  login itself impossible.
- Every authenticated user (staff or hq_admin) needs to resolve branch
  names (e.g. for a future branch-switcher UI), so `branches` stays
  readable at the table level.

This is a conscious, minimal trust boundary: only the tables that hold
actual tenant business data (customer records, enquiries, and anything
added later following the same pattern) get RLS. Application code is still
the correct boundary for these two specific, narrow, non-sensitive lookup
tables.

## Roles

- **`staff`** — always has a `branch_id`, always sees only that branch's
  data. Cannot query cross-branch even by tampering with a request
  parameter (see `server/__tests__/tenant.test.js`'s forged-context test).
- **`hq_admin`** — `branch_id` is `NULL`; sees the full network rollup by
  default, or can scope to one specific branch via `?branchId=`. This maps
  directly to the "All" HQ view that already existed conceptually in
  `MidasContext.jsx`'s `activeBranch` toggle — the login-derived role is
  what should now gate who's allowed to use it, not an open UI dropdown.

## What's built vs. what's still a demo slice

| Piece | Status |
|---|---|
| Postgres schema + RLS policies (`server/db/schema.sql`) | Real, applied against a real Postgres instance |
| Auth (`server/auth.js`, bcrypt + JWT) | Real |
| `/api/auth/login`, `/api/branches/me`, `/api/enquiries` | Real, RLS-enforced |
| Demo seed data (3 branches: Paarl, Bredasdorp, Midrand) | Real rows in Postgres |
| RLS proof tests (`server/__tests__/tenant.test.js`) | **Verified 2026-09-09 against a live Postgres (Neon) — 8/8 passing**, including the unscoped-query proof. Two real bugs were found and fixed in the process — see LESSONS.md. |
| Frontend login screen wired to this API | Built — see `src/pages/Login.jsx` |
| The visible app (Dashboard, Inbox, Contacts, Quotes) shows genuinely different data per logged-in tenant | **Done 2026-09-09** — `MidasContext`'s mock enquiries/customers/quotes/orders are now retagged across the 3 real tenant branch ids and filtered by the real logged-in user's `branchId` (staff locked to their own; hq_admin sees the full rollup). This is a client-side mock-data partition, not a live database query — see the next row. |
| The app's data queried live from the real Postgres database on every page (not just the one `/api/enquiries` demo endpoint) | **Not done** — still `MidasContext`'s (now tenant-partitioned) mock/localStorage data. A real live-API migration is bigger, separate follow-up work (PROJECT_TASKS.md T12), not done in this pass so the already-verified demo isn't destabilized wiring in a partial live-data migration. |

## Running it locally

```bash
npm run db:up        # starts Postgres via Docker Compose (server/db/docker-compose.yml)
npm run db:migrate    # applies schema.sql + seed.sql + seeds demo users
node server/index.js  # starts the API (needs DATABASE_URL + JWT_SECRET set)
```

Demo accounts (password `demo1234` for all): `staff@paarl.midasconnect.demo`,
`staff@bredasdorp.midasconnect.demo`, `staff@midrand.midasconnect.demo`,
`admin@hq.midasconnect.demo`.
