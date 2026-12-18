// src/connectors/types.js — canonical cross-channel message shape.
//
// Every channel adapter (WhatsApp, email, Instagram, ...) normalizes its own
// provider payload into this shape before it reaches the rest of the app. This
// Mirrors the normalized message shape persisted by the CRM API.
//
// Kept as plain objects + JSDoc typedefs (no TypeScript build step exists in
// this project) so editors still get shape-checking without adding a compiler.

/**
 * @typedef {'whatsapp'|'email'|'facebook'|'instagram'|'tiktok'|'webchat'|'sms'} ChannelId
 */

/**
 * @typedef {Object} NormalizedMessage
 * @property {string} id                 - Our own internal message id.
 * @property {string} providerMessageId  - The raw id the provider assigned (e.g. Meta's `wamid.*`).
 * @property {ChannelId} channel
 * @property {'in'|'out'} direction
 * @property {string} contactExternalId  - Provider-specific contact identifier (phone/email/handle).
 * @property {string} text
 * @property {string} timestamp          - ISO-8601.
 * @property {'received'|'sent'|'delivered'|'read'|'failed'} status
 * @property {Object} raw                - The original, unmodified provider payload (debugging/replay).
 */

/**
 * @typedef {Object} SendResult
 * @property {string} providerMessageId
 * @property {'sent'|'failed'} status
 * @property {string} [error]
 */

export const CHANNELS = /** @type {const} */ ([
  'whatsapp', 'email', 'facebook', 'instagram', 'tiktok', 'webchat', 'sms',
]);
