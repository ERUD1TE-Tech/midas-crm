# server/.env template

This project's security hooks block writing a `.env.*`-pattern file directly
(even a credential-free example), so this is a plain `.md` instead — copy the
block below into a real `server/.env` (gitignored) yourself and fill in real
values to activate the real WhatsApp/email adapters. Leaving a variable unset
simply means that channel's endpoints return 501 rather than the server
refusing to start. See `docs/CONNECTORS.md` for what each value is and where
it comes from.

```
PORT=8787

# Origin the browser frontend is served from — required for the login
# screen (or any browser fetch) to reach this API at all. Defaults to the
# Vite dev server's own origin if unset.
CORS_ORIGIN=http://localhost:5174

# REQUIRED to use /api/send or /api/messages at all — without this they
# return 501 (fails closed, not open). Generate any long random string.
# Callers must send `Authorization: Bearer <this value>`.
INTERNAL_API_KEY=

# Meta WhatsApp Cloud API — developers.facebook.com/docs/whatsapp/cloud-api
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_VERIFY_TOKEN=
WHATSAPP_APP_SECRET=

# SendGrid — app.sendgrid.com (Mail Send API key + Inbound Parse setup)
SENDGRID_API_KEY=
SENDGRID_FROM_ADDRESS=
SENDGRID_FROM_NAME=MIDAS Connect
# Optional: a secret you choose yourself, appended as ?secret=... to the
# Inbound Parse webhook URL you configure in SendGrid (SendGrid itself has no
# built-in request-signing scheme for Inbound Parse).
SENDGRID_INBOUND_SHARED_SECRET=

# Facebook Messenger — same Meta App as WhatsApp/Instagram typically, but a
# distinct Page access token (needs the pages_messaging permission).
FACEBOOK_PAGE_ACCESS_TOKEN=

# Instagram Messaging — an Instagram User access token (via Instagram Login)
# or a Page token with instagram_manage_messages; NOT the same token type as
# Facebook's Page token even though both go through Graph API.
INSTAGRAM_ACCESS_TOKEN=
INSTAGRAM_USER_ID=

# Shared between Facebook + Instagram webhook subscriptions on the same Meta
# App (set these to the same values you configure in the Meta App dashboard
# for both products' webhook subscriptions).
META_VERIFY_TOKEN=
META_APP_SECRET=

# Multi-tenant login (server/auth.js, server/routes/tenant.js) — see
# docs/MULTI_TENANCY.md. Requires a running Postgres with server/db/schema.sql
# + seed.sql + migrate.js applied (npm run db:migrate).
# The app must connect as a NON-SUPERUSER role with NOBYPASSRLS (see
# docs/MULTI_TENANCY.md, the 2026-09-09 incident) or RLS is silently bypassed.
# Local dev: `docker compose -f server/db/docker-compose.yml up -d` runs an
# init-db.sql hook that creates midas_app for you; after a fresh volume run
# `npm run db:migrate` to apply schema + seed.
DATABASE_URL=postgres://midas_app:midas@localhost:5432/midas_connect
# REQUIRED for login to work at all — generate any long random string.
# Never reuse this across environments; a leaked JWT_SECRET lets an
# attacker forge a session for any user/branch.
JWT_SECRET=
```
