# MIDAS live rollout

## Services

Use Node 22 or later and PostgreSQL 13 or later. Install dependencies with
`npm ci`, then build with `npm run build`. `npm start` serves the built workspace
and API from port 8787 by default. Set `PORT` as needed. The server loads
`server/.env` if present. Keep that file outside version control and restrict its
access. For separate development processes, run `npm run dev:api` and `npm run dev`.
Set `CORS_ORIGIN` to the exact frontend origin and `VITE_API_BASE_URL` at build time
when the API is hosted separately.

## Database and accounts

Create the restricted `midas_app` role and grant schema usage. The application
connection must be a member of this role and must not have superuser or BYPASSRLS
privileges. Use a separate administrative connection for migrations and history
backfill. Apply `npm run db:migrate` with `DATABASE_URL` set to that administrative
connection, then use the restricted application connection for the running server.
Generate a unique strong `JWT_SECRET`. Back up the database before migration.
The browser session is issued as an HttpOnly cookie and backed by a revocable
`auth_sessions` row. Configure `SESSION_COOKIE_SAME_SITE=lax` for the default
same-site deployment. If frontend and API are on different sites, use
`SESSION_COOKIE_SAME_SITE=none`, require HTTPS, and keep `CORS_ORIGIN` exact.

Provision real branches, users and receiving accounts with
`node server/db/provision.js path/to/config.json` and `MIGRATION_DATABASE_URL` set
to the administrative connection. This command runs in one transaction.
The configuration has these arrays

```json
{
  "branches": [{ "id": "branch-1", "name": "Branch 1", "region": "Gauteng" }],
  "users": [{ "email": "staff@example.com", "name": "Staff Member", "role": "staff", "branchId": "branch-1", "passwordEnv": "NEW_STAFF_PASSWORD" }],
  "bindings": [{ "branchId": "branch-1", "channel": "whatsapp", "providerKey": "PHONE_NUMBER_ID" }]
}
```

Set the named password environment variable for each new user. Existing passwords
are preserved. An HQ user has role `hq_admin` and no branch. Use the actual receiving
account identifiers for bindings. Do not run `db:migrate -- --demo` on a live database.

## Providers

Set the provider credentials described in `server/ENV_TEMPLATE.md`. For a single
account per channel, the configured sender identity must match its binding.
Facebook also requires `FACEBOOK_PAGE_ID`. For multiple accounts, set the server-only
`MIDAS_CHANNEL_SENDERS` environment variable to JSON mapping channel and provider
key to the adapter's configuration. WhatsApp uses `phoneNumberId`, `accessToken`,
`verifyToken` and `appSecret`. Facebook uses `pageId`, `pageAccessToken`,
`verifyToken` and `appSecret`. Instagram uses `igUserId`, `accessToken`,
`verifyToken` and `appSecret`. Email uses `fromAddress`, `apiKey` and optionally
`fromName`. Each identity must match the binding. Keep this JSON in the deployment
secret store. SendGrid inbound uses the shared `SENDGRID_INBOUND_SHARED_SECRET`.

For Microsoft 365, add an `email` sender entry with `provider` set to `outlook`
and fields `mailbox`, `tenantId`, `clientId` and `clientSecret`. The mailbox must
match the email binding. Grant the app Microsoft Graph application permissions
`Mail.ReadWrite` and `Mail.Send` with administrator consent, and restrict its
mailbox access using the tenant's Exchange application access controls.
The server polls the inbox delta endpoint every minute. The first sync imports
the existing inbox, and subsequent cycles resume from a database checkpoint.
Attachments up to 5 MB and the first 10 attachments per message are stored.
The server uses a database lease to coordinate multiple instances. An expired
delta cursor starts a fresh sync with message deduplication.

Microsoft references include [message delta](https://learn.microsoft.com/en-us/graph/api/message-delta?view=graph-rest-1.0),
[creating drafts](https://learn.microsoft.com/en-us/graph/api/user-post-messages?view=graph-rest-1.0)
and [sending drafts](https://learn.microsoft.com/en-us/graph/api/message-send?view=graph-rest-1.0).

Configure public HTTPS webhooks at `/webhooks/whatsapp`, `/webhooks/facebook`,
`/webhooks/instagram` and `/webhooks/email?secret=...` as applicable. Configure
provider permissions, subscriptions and sender accounts in their dashboards.
The workspace shows configured senders. Confirm actual inbound and outbound delivery
with provider test accounts before enabling customer traffic.

## Recovery

The server reserves each outbound request before contacting the provider. A pending
message can mean provider acceptance was unconfirmed. An HQ administrator can
review it after one minute, check provider logs and record the provider message ID
or mark it confirmed not sent. Check the logs before allowing a new send.
WhatsApp free-text replies require a recent verified inbound message. Provider
template sends are not included in the inbox composer.
