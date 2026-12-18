# MIDAS Connect

A branch scoped automotive CRM with a unified inbox, customer records, parts lookup, quotes and orders.

## Run locally

Install Node 22 or later and PostgreSQL 13 or later. Install dependencies with `npm ci`.

For a configured database, set the administrative `DATABASE_URL` and run `npm run db:migrate`. Provision branches, users and channel bindings with the administrative script described in [Live rollout](docs/LIVE_ROLLOUT.md).

Set the restricted application `DATABASE_URL`, a strong `JWT_SECRET` and provider credentials in `server/.env`. Run `npm run build` followed by `npm start`. The server serves the workspace and API on port 8787 by default.

For separate development processes, run `npm run dev:api` and `npm run dev`.

## Channels

The inbox supports WhatsApp, Facebook Messenger, Instagram, SendGrid email and Microsoft 365 email. Each receiving account must be bound to its branch. Microsoft 365 uses a scheduled Graph delta sync. Provider accounts and permissions must be configured before live delivery works.

## Verification

Run `npm test -- --no-file-parallelism` and `npm run build`. Database tests that require a real PostgreSQL instance need a disposable test database. See [CRM persistence](docs/CRM_PERSISTENCE.md) for test setup and [Live rollout](docs/LIVE_ROLLOUT.md) for deployment and recovery.

Never enable demo seed accounts in a live database.
