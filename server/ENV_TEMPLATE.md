# Server environment configuration

Use a deployment secret store in production. For local development, a gitignored
`server/.env` can be loaded by `npm start` on supported Node versions. Do not
commit populated secrets. Production startup requires `DATABASE_URL` and a
unique `JWT_SECRET` of at least 32 bytes. The database URL must connect directly
as the restricted `midas_app` role. Apply schema changes using a separate
administrative connection before starting the production service.

```dotenv
PORT=8787
DATABASE_URL=postgres://midas_app:<secret>@<database-host>:5432/midas_connect
JWT_SECRET=<unique-random-secret-at-least-32-bytes>
CORS_ORIGIN=https://<exact-frontend-origin>
SESSION_COOKIE_SAME_SITE=lax

# Default sender configuration for one account per provider.
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_VERIFY_TOKEN=
WHATSAPP_APP_SECRET=

SENDGRID_API_KEY=
SENDGRID_FROM_ADDRESS=
SENDGRID_FROM_NAME=MIDAS Connect
SENDGRID_INBOUND_SHARED_SECRET=

FACEBOOK_PAGE_ACCESS_TOKEN=
FACEBOOK_PAGE_ID=
META_VERIFY_TOKEN=
META_APP_SECRET=

INSTAGRAM_ACCESS_TOKEN=
INSTAGRAM_USER_ID=

# Optional per-receiving-account configuration. Keep this JSON in the secret
# store. Each identity must exactly match its channel_bindings providerKey.
MIDAS_CHANNEL_SENDERS=

# Set at frontend build time only when the API is on a different origin.
VITE_API_BASE_URL=
```

For multi-account setups, `MIDAS_CHANNEL_SENDERS` is JSON keyed first by
channel, then by provider key. Provider credentials remain on the server. For
Microsoft 365 inbound email, an `email` account can specify `provider: "outlook"`
with `mailbox`, `tenantId`, `clientId`, and `clientSecret`. Grant only the
Microsoft Graph permissions required by the configured mailbox and restrict
mailbox access in the Microsoft tenant.

`POST /api/auth/login` sets an HttpOnly, server-revocable session cookie. The
JWT is never returned in JSON or stored in browser localStorage. In production
the cookie is Secure. Use `SESSION_COOKIE_SAME_SITE=none` only when the
frontend and API are on different sites, and retain the exact `CORS_ORIGIN`.
An old `INTERNAL_API_KEY` variable is not required and does not authorize CRM
access. Review `docs/PRIVACY_REVIEW.md` before production use.

Useful endpoints include `/healthz` for process and adapter status and `/readyz`
for database role and RLS readiness. Provider webhook paths and setup steps are
documented in [`docs/LIVE_ROLLOUT.md`](../docs/LIVE_ROLLOUT.md).
