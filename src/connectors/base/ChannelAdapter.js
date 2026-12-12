// src/connectors/base/ChannelAdapter.js — the interface every channel adapter implements.
//
// One adapter boundary per channel (WhatsApp, email, ...); every adapter — mock
// or real — implements the same three operations so the rest of the app never
// branches on which provider it's talking to. See docs/CONNECTORS.md for the
// full architecture writeup and research citations.

export class ChannelAdapter {
  /** @type {import('../types.js').ChannelId} */
  channel = 'unknown';

  /**
   * Send an outbound message. Must never throw for a normal provider-side
   * failure (rate limit, invalid number, etc.) — return
   * `{ status: 'failed', error }` instead. Throwing is reserved for adapter
   * misconfiguration (missing credentials), which is a setup bug, not a
   * message-send failure.
   * @param {{ to: string, text: string }} _msg
   * @returns {Promise<import('../types.js').SendResult>}
   */
  async sendMessage(_msg) {
    throw new Error(`${this.constructor.name}.sendMessage() not implemented`);
  }

  /**
   * Turn a raw provider webhook payload into zero or more NormalizedMessages.
   * Pure function of its input — no I/O — so it's trivially unit-testable
   * against fixture payloads.
   * @param {Object} _rawPayload
   * @returns {import('../types.js').NormalizedMessage[]}
   */
  normalizeInbound(_rawPayload) {
    throw new Error(`${this.constructor.name}.normalizeInbound() not implemented`);
  }

  /**
   * Verify an inbound webhook actually came from the provider (signature/
   * verify-token check) before trusting its payload. Mock adapters can return
   * true unconditionally; real adapters must not.
   * @param {Object} _req - shape is provider-specific (headers/query/body).
   * @returns {boolean}
   */
  verifyWebhook(_req) {
    throw new Error(`${this.constructor.name}.verifyWebhook() not implemented`);
  }
}

/** Thrown by real adapters when required credentials/config are absent. */
export class AdapterNotConfiguredError extends Error {
  constructor(channel, missing) {
    super(`${channel} adapter is not configured — missing: ${missing.join(', ')}. ` +
      `This channel will not send/receive real messages until those are set. ` +
      `See docs/CONNECTORS.md for what each value is and where it comes from.`);
    this.name = 'AdapterNotConfiguredError';
    this.channel = channel;
    this.missing = missing;
  }
}
