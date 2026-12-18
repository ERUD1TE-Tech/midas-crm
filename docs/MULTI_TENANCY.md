# Multi-tenant access model

Each branch is a tenant. Login creates a server-tracked session delivered in an
HttpOnly cookie. Each request checks the signature, session revocation and
expiry, and the current active user record. The server derives actor, role, and
branch from database records. Client-supplied `branchId`, role, owner, and user
identifiers do not establish authorization. HQ can read across the network.
HQ mutations require an explicit existing branch selection.

## Database enforcement

`server/db/pool.js` opens a transaction for protected database work, sets the
restricted `midas_app` role, and sets transaction-local tenant context. The
PostgreSQL policies in `server/db/schema.sql` enable and force RLS for the
branch-owned tables, including branches, users, channel bindings, customers,
enquiries and messages, attachments, templates, quotes and quote lines, orders,
catalogue, stock, settings, and Outlook checkpoints. HQ access is driven by the
verified server role and recorded in `hq_audit` for the protected HQ operations.

Login uses a narrow `login_lookup` policy before branch context exists. Provider
webhook lookups use a separate provider-binding policy. The production process
must connect directly as `midas_app`, whose PostgreSQL role must not be a
superuser or have `BYPASSRLS`.

## Verification

`server/__tests__/crm.test.js` uses embedded PostgreSQL-compatible tests to
exercise tenant-owned tables, cross-branch reads and writes, forged branch
fields, HQ reads and auditing, attachment access, and re-authentication data
persistence. `src/context/__tests__/tenantScoping.test.jsx` checks that the
authenticated UI selects branch-scoped records and treats the HQ view
separately. These tests pass locally. Run browser acceptance against the
selected staging PostgreSQL service before rollout, using the checklist in
[`OPERATIONS_RUNBOOK.md`](./OPERATIONS_RUNBOOK.md).

## Local development

```bash
npm run db:up
npm run db:migrate
```

The normal migration applies the schema only. Sample tenants and demo users
are available only when a developer explicitly runs the migration with the
`--demo` option against a disposable database. Never use that option for client
or production data.
