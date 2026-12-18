# CRM persistence and rollout

The authenticated app reads GET /api/crm on mount, focus and every 30 seconds.
Each POST /api/crm/:operation returns a fresh snapshot. Browser demo records are
never imported automatically. Authentication session storage remains separate.

## Installation

1. Back up the database. Run the migration against a staging copy first.
   Use a migration connection with schema ownership and BYPASSRLS for the history
   backfill. Install the restricted midas_app role before applying schema.sql.
2. With the migration DATABASE_URL set, run `npm run db:migrate`. The default
   applies schema only. For a disposable database only, `npm run db:migrate -- --demo`
   also installs sample records and known-password accounts. Existing users keep their passwords.
3. Run the server with a restricted midas_app connection and JWT_SECRET.
   Provision branches, users and channel_bindings using the separate administrative
   connection. Bind each receiving address or account to its owning branch.
   Unmapped events fail closed. Email ingestion requires SENDGRID_INBOUND_SHARED_SECRET.
4. Use a branch-scoped HQ session to populate real stock. POST /api/crm/catalogue
   accepts partNo, brand, name, category, price, stock and optional fitment.
   The migration does not substitute fictional stock. Check production credentials
   and provider sender accounts before enabling outbound traffic.

## Authorization

Staff read and operate on their JWT branch. HQ reads all branches by default.
For mutations HQ must select one existing branch via X-Midas-Branch. Staff headers
are ignored. Only HQ may update catalogue, branch details or settings. Successful
HQ transactions write actor, operation, scope and time to hq_audit.
Enquiries store notes, assignee and lifecycle fields in details. The same RLS
policy covers these fields. Each message references its conversation enquiry.

## Delivery

POST /api/send accepts an enquiry id (id), text and a unique request key (key).
Reuse the same key for retries, including after a lost HTTP response. Reuse with
different contents returns 409. The server determines channel and recipient.
The returned status is authoritative even when HTTP succeeds. A pending row
surviving a crash requires reconciliation against provider logs before resending.
There is no automatic re-dispatch. WhatsApp free text requires a recent verified
inbound message. Delivery/read callbacks with matching message IDs are supported.
The old global /api/messages history and shared-key send endpoints are retired.

## Verification

Run `npm test` and `npm run build`. The embedded PostgreSQL tests apply the schema twice,
check cross-tenant reads and writes, HQ auditing, re-login, and mocked provider outcomes.
Before rollout, repeat on separate browser sessions against staging with real provider
test accounts, including webhook receipts and a forced network failure. The integration suite resets fixtures with TRUNCATE CASCADE. Use only a disposable
database seeded with the demo option. Set DATABASE_URL to its restricted login,
TEST_OWNER_URL to its owner login and MIDAS_DISPOSABLE_TEST_DB=1 for that process.
Run `npm test -- --no-file-parallelism` to prevent fixture resets racing with tenant tests.
Never enable this option against staging or production.

