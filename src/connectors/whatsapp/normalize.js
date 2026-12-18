// src/connectors/whatsapp/normalize.js â€” Meta WhatsApp Cloud API webhook -> NormalizedMessage[]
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

      const contactsByName = (value.contacts || []).reduce((map, c) => {
        map[c.wa_id] = c.profile?.name || null;
        return map;
      }, {});

      for (const msg of value.messages || []) {
        out.push({
          id: `wa-${msg.id}`,
          providerMessageId: msg.id,
          channel: 'whatsapp',
          direction: 'in',
          contactExternalId: msg.from,
          contactName: contactsByName[msg.from] || null,
          text: extractText(msg),
          media: extractMedia(msg),
          timestamp: new Date(Number(msg.timestamp) * 1000).toISOString(),
          status: 'received',
          raw: msg,
        });
      }

      // Status callbacks (sent/delivered/read) arrive on the same field with
      // a `statuses` array instead of `messages` â€” surfaced separately so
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
          media: [],
          timestamp: new Date(Number(status.timestamp) * 1000).toISOString(),
          status: status.status, // 'sent' | 'delivered' | 'read' | 'failed'
          raw: status,
        });
      }
    }
  }

  return out;
}

/** The display text for a message, whatever its type. */
export function extractText(msg) {
  switch (msg.type) {
    case 'text': return msg.text?.body || '';
    case 'button': return msg.button?.text || '';
    case 'interactive': return msg.interactive?.button_reply?.title || msg.interactive?.list_reply?.title || '';
    case 'reaction': return `[reaction]`;
    default:
      // Media messages carry their caption (if any) as the searchable text.
      return msg[msg.type]?.caption || `[${msg.type} message]`;
  }
}

/**
 * Normalize media/attachment payloads into the shared attachment shape so the
 * persisted inbox (message_attachments) and the Inbox UI can render them.
 * Per Meta, photo/document/audio/video/sticker messages carry an `id` and a
 * temporary `link`/`mime_type`; the media must be fetched with the access token
 * (server side) before the link expires.
 * @param {object} msg
 * @returns {Array<{type:string,mime?:string,url?:string,id?:string,caption?:string,filename?:string}>}
 */
export function extractMedia(msg) {
  const mediaTypes = ['image', 'document', 'audio', 'video', 'sticker'];
  if (!mediaTypes.includes(msg.type)) return [];
  const att = msg[msg.type] || {};
  return [{
    type: msg.type,
    mime: att.mime_type || null,
    url: att.link || null,
    id: att.id || null,
    caption: att.caption || null,
    filename: att.filename || null,
  }];
}

/**
 * Build the outbound send-message request body per Meta's Messages reference
 * (developers.facebook.com/docs/whatsapp/cloud-api/reference/messages/).
 * Supports free text OR an approved template (for after the 24h window).
 * @param {{ to: string, text?: string, template?: { name: string, language?: string,
 *   components?: Array<object> } }} msg
 */
export function buildWhatsAppSendPayload({ to, text, template }) {
  if (template) {
    return {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'template',
      template: {
        name: template.name,
        language: { code: template.language || 'en' },
        ...(template.components?.length ? { components: template.components } : {}),
      },
    };
  }
  return {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'text',
    text: { body: text },
  };
}
