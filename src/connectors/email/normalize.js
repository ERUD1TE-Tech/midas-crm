// src/connectors/email/normalize.js — SendGrid Inbound Parse webhook -> NormalizedMessage
//
// SendGrid POSTs `multipart/form-data` (not JSON) with fields including
// to/from/subject/text/html/envelope/headers — verified against Twilio/
// SendGrid's own Inbound Parse docs. The caller is responsible for parsing
// the multipart body (e.g. with `multer` server-side) into a plain field
// object before calling this — this function is transport-agnostic so it's
// unit-testable without a real HTTP request.

/**
 * @param {Record<string, string>} fields - parsed multipart form fields.
 * @returns {import('../types.js').NormalizedMessage[]}
 */
export function normalizeEmailInbound(fields) {
  const envelope = safeJson(fields.envelope) || {};
  const fromAddress = extractAddress(envelope.from || fields.from);
  const messageId = extractMessageId(fields.headers) || `no-msgid-${Date.now()}`;

  return [{
    id: `email-${messageId}`,
    providerMessageId: messageId,
    channel: 'email',
    direction: 'in',
    contactExternalId: fromAddress,
    accountId: extractAddress([envelope.to?.[0] || fields.to].join('')).toLowerCase(),
    text: fields.text || stripHtml(fields.html) || '',
    timestamp: new Date().toISOString(), // SendGrid inbound parse has no message timestamp field of its own
    status: 'received',
    raw: fields,
  }];
}

function extractAddress(raw) {
  if (!raw) return '';
  const match = String(raw).match(/<([^>]+)>/);
  return match ? match[1] : String(raw).trim();
}

function extractMessageId(headers) {
  if (!headers) return null;
  const match = String(headers).match(/^Message-ID:\s*<(.+)>/im);
  return match ? match[1] : null;
}

function stripHtml(html) {
  return html ? String(html).replace(/<[^>]+>/g, '').trim() : '';
}

function safeJson(str) {
  try { return str ? JSON.parse(str) : null; } catch { return null; }
}

/**
 * Build the outbound SendGrid Mail Send API v3 request body, per SendGrid's
 * Mail Send reference.
 * @param {{ to: string, from: string, fromName?: string, subject: string, text: string, html?: string }} msg
 */
export function buildEmailSendPayload({ to, from, fromName, subject, text, html }) {
  return {
    personalizations: [{ to: [{ email: to }] }],
    from: { email: from, name: fromName },
    subject,
    content: [
      { type: 'text/plain', value: text },
      ...(html ? [{ type: 'text/html', value: html }] : []),
    ],
  };
}
