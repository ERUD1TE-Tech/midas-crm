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
```
