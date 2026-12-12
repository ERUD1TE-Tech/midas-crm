// server/config.js — reads real adapter credentials from environment variables.
//
// Intentionally the ONLY place process.env is read for connector config, so
// it's obvious at a glance what this server needs set to go live. All values
// are optional at the process level — an adapter that's missing its config
// simply isn't constructed (see adapters.js), and requests to its endpoints
// return a clear 501 rather than the server crashing on boot.

export function whatsappConfigFromEnv() {
  return {
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    verifyToken: process.env.WHATSAPP_VERIFY_TOKEN,
    appSecret: process.env.WHATSAPP_APP_SECRET,
  };
}

export function emailConfigFromEnv() {
  return {
    apiKey: process.env.SENDGRID_API_KEY,
    fromAddress: process.env.SENDGRID_FROM_ADDRESS,
    fromName: process.env.SENDGRID_FROM_NAME,
  };
}

export function emailWebhookSecretFromEnv() {
  return process.env.SENDGRID_INBOUND_SHARED_SECRET;
}

// Protects /api/send and /api/messages — the only endpoints on this server
// with no provider-side signature/secret check of their own (the webhook
// endpoints are protected by each provider's own verifyWebhook). Without
// this, anyone who could reach the server could send messages on the
// business's real accounts or read every received message.
export function internalApiKeyFromEnv() {
  return process.env.INTERNAL_API_KEY;
}

export function facebookConfigFromEnv() {
  return {
    pageAccessToken: process.env.FACEBOOK_PAGE_ACCESS_TOKEN,
    verifyToken: process.env.META_VERIFY_TOKEN,
    appSecret: process.env.META_APP_SECRET,
  };
}

export function instagramConfigFromEnv() {
  return {
    accessToken: process.env.INSTAGRAM_ACCESS_TOKEN,
    igUserId: process.env.INSTAGRAM_USER_ID,
    verifyToken: process.env.META_VERIFY_TOKEN,
    appSecret: process.env.META_APP_SECRET,
  };
}
