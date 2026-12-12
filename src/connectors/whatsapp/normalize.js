// src/connectors/whatsapp/normalize.js — Meta WhatsApp Cloud API webhook -> NormalizedMessage[]
//
// Payload shape verified against Meta's own webhook components reference
// (developers.facebook.com/docs/whatsapp/cloud-api/webhooks/components):
// entry[].changes[].value.{messages[], statuses[], contacts[], metadata}.
// A single webhook call can contain multiple entries/changes/messages, so this
// always returns an array, even for the common single-message case.

/**
 * @param {Object} payload - raw `entry[].changes[].value` webhook body from Meta.
 * @returns {import('../types.js').NormalizedMessage[]}
 */
export function normalizeWhatsAppInbound(payload) {
  const out = [];
  const entries = payload?.entry || [];

  for (const entry of entries) {
    for (const change of entry?.changes || []) {
      const value = change?.value;
      if (!value || change.field !== 'messages') continue;

      for (const msg of value.messages || []) {
        out.push({
          id: `wa-${msg.id}`,
          providerMessageId: msg.id,
          channel: 'whatsapp',
          direction: 'in',
          contactExternalId: msg.from,
          contactName: value.contacts?.find((c) => c.wa_id === msg.from)?.profile?.name,
          accountId: value.metadata?.phone_number_id,
          text: extractText(msg),
          timestamp: new Date(Number(msg.timestamp) * 1000).toISOString(),
          status: 'received',
          raw: msg,
        });
      }

      // Status callbacks (sent/delivered/read) arrive on the same field with
      // a `statuses` array instead of `messages` — surfaced separately so
      // callers can update an existing outbound message's status rather than
      // create a new inbound one.
      for (const status of value.statuses || []) {
        out.push({
          id: `wa-status-${status.id}`,
          providerMessageId: status.id,
          channel: 'whatsapp',
          direction: 'out',
          contactExternalId: status.recipient_id,
          text: '',
          timestamp: new Date(Number(status.timestamp) * 1000).toISOString(),
          status: status.status, // 'sent' | 'delivered' | 'read' | 'failed'
          raw: status,
        });
      }
    }
  }

  return out;
}

function extractText(msg) {
  switch (msg.type) {
    case 'text': return msg.text?.body || '';
    case 'button': return msg.button?.text || '';
    case 'interactive': return msg.interactive?.button_reply?.title || msg.interactive?.list_reply?.title || '';
    default: return `[unsupported message type: ${msg.type}]`;
  }
}

/**
 * Build the outbound send-message request body per Meta's Messages reference
 * (developers.facebook.com/docs/whatsapp/cloud-api/reference/messages/).
 * @param {{ to: string, text: string }} msg
 */
export function buildWhatsAppSendPayload({ to, text }) {
  return {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'text',
    text: { body: text },
  };
}
