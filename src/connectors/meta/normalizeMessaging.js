// src/connectors/meta/normalizeMessaging.js — shared core for Messenger
// (`object: "page"`) and Instagram (`object: "instagram"`) webhooks.
//
// Both share the same `entry[].messaging[]` envelope (sender/recipient/
// message with a flat `{id}` shape) — structurally different from WhatsApp
// Cloud API's `entry[].changes[].value.messages[]`. Verified against Meta's
// own Messenger Platform and Instagram Messaging webhook docs
// (developers.facebook.com/docs/messenger-platform/webhooks,
// developers.facebook.com/docs/messenger-platform/instagram/features/webhook).
// Only the ID namespace differs semantically (PSID vs IGSID) — not the shape
// itself — so one function serves both, parameterized by channel.

/**
 * @param {Object} payload - raw webhook body (`{ object, entry }`).
 * @param {'facebook'|'instagram'} channel
 * @returns {import('../types.js').NormalizedMessage[]}
 */
export function normalizeMetaMessagingInbound(payload, channel) {
  const out = [];
  for (const entry of payload?.entry || []) {
    for (const event of entry?.messaging || []) {
      if (!event.message?.text) continue; // skip delivery/read receipts, postbacks, etc. for now
      if (event.message.is_echo) continue; // our own page's replies, echoed back
      out.push({
        id: `${channel}-${event.message.mid}`,
        providerMessageId: event.message.mid,
        channel,
        direction: 'in',
        contactExternalId: event.sender?.id,
        accountId: entry.id,
        text: event.message.text,
        timestamp: new Date(event.timestamp).toISOString(),
        status: 'received',
        raw: event,
      });
    }
  }
  return out;
}

/**
 * Build the outbound Send API request body. Messenger and Instagram share
 * this exact request shape (`messaging_type`/`recipient`/`message`) even
 * though they hit different base URLs — see facebook/realAdapter.js and
 * instagram/realAdapter.js.
 * @param {{ to: string, text: string }} msg
 */
export function buildMetaMessagingSendPayload({ to, text }) {
  return {
    messaging_type: 'RESPONSE',
    recipient: { id: to },
    message: { text },
  };
}
