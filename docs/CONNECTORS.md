# Provider connectors

Provider credentials and webhooks are handled by the Node server. The browser
calls authenticated CRM APIs and never receives provider secrets. Incoming
provider messages are normalized, matched to a configured receiving-account
binding, and persisted to PostgreSQL under that branch's transaction context.
Unmapped receiving accounts fail closed.

## Supported server adapters

- WhatsApp Cloud API
- Facebook Messenger
- Instagram Messaging
- SendGrid inbound email and Mail Send
- Microsoft 365 Outlook mailbox delta sync and send

Credentials are configured in the server secret store. See
[`server/ENV_TEMPLATE.md`](../server/ENV_TEMPLATE.md) for environment names and
per-account configuration. Each account's provider identity must match the
branch's `channel_bindings` row. Never put tokens in the frontend build.

## Webhook endpoints

- `GET` and `POST /webhooks/whatsapp`
- `GET` and `POST /webhooks/facebook`
- `GET` and `POST /webhooks/instagram`
- `POST /webhooks/email?secret=...` for SendGrid Inbound Parse

Expose only over HTTPS. Configure each provider's verification token,
signature secret, subscription fields, and receiving-account identifier.
Email inbound uses a shared secret because SendGrid Inbound Parse does not
sign requests in the same way as Meta webhooks. Treat that secret as a
credential and rotate it if exposed.

## Authenticated application API

Users sign in via `POST /api/auth/login`. The server issues a signed JWT, and
protected CRM and send endpoints require that user session. The server derives
tenant, role, and recipient from verified identity and persisted records. Do
not call send endpoints using a shared internal key or accept recipient or
branch scope from the browser.

`GET /healthz` shows process and configured adapter status. `GET /readyz`
verifies that the database connection uses the restricted application role
and required RLS is enabled and forced. Neither endpoint indicates that a
provider account has completed end-to-end testing.

## Message delivery and retries

The server persists outbound requests as pending before contacting a provider.
The provider result determines sent or failed state. An ambiguous provider
response remains pending. Retries must reuse the same idempotency key. An HQ
administrator must compare a pending send with provider evidence before
reconciliation. No automatic re-dispatch is performed.

WhatsApp free-text replies require a recent verified inbound message. Template
sends are not available in the inbox composer. Delivery/read receipts are
applied when the provider supports them. Outlook sync uses a database lease and
delta checkpoint to coordinate multiple service instances.

## Verification

The test suite uses provider-shaped fixtures and mocked `fetch` implementations
to verify adapter contracts without contacting providers. This is test
simulation only. Before customer traffic, use provider test accounts to check
webhook verification, inbound persistence, outbound delivery, receipts,
attachments, and failure/retry behavior. Follow
[`docs/LIVE_ROLLOUT.md`](./LIVE_ROLLOUT.md).
