// src/connectors/whatsapp/realAdapter.js — Meta WhatsApp Cloud API adapter.
//
// SERVER-ONLY. This adapter holds a long-lived access token and must never be
// imported into client (browser) bundle code — doing so would ship the token
// to every visitor's browser. It has no server to run inside yet (this repo
// is currently a client-only Vite app — see PROJECT_STATE.md); this file
// exists so the integration is a credential-drop-in once a backend exists,
// not a from-scratch build. See docs/CONNECTORS.md.
//
// Uses Node's built-in `crypto` for webhook signature verification, which is
// itself evidence this must run server-side, not in a browser.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { ChannelAdapter, AdapterNotConfiguredError } from '../base/ChannelAdapter.js';
import { normalizeWhatsAppInbound, buildWhatsAppSendPayload } from './normalize.js';

const GRAPH_API_VERSION = 'v25.0';

export class WhatsAppRealAdapter extends ChannelAdapter {
  channel = 'whatsapp';

  /**
   * @param {{ accessToken?: string, phoneNumberId?: string, verifyToken?: string,
   *   appSecret?: string, fetchImpl?: typeof fetch }} config
   */
  constructor(config = {}) {
    super();
    const missing = ['accessToken', 'phoneNumberId', 'verifyToken', 'appSecret']
      .filter((k) => !config[k]);
    if (missing.length) throw new AdapterNotConfiguredError('whatsapp', missing);

    this.accessToken = config.accessToken;
    this.phoneNumberId = config.phoneNumberId;
    this.verifyToken = config.verifyToken;
    this.appSecret = config.appSecret;
    this.fetchImpl = config.fetchImpl || fetch;
  }

  async sendMessage({ to, text, template }) {
    const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${this.phoneNumberId}/messages`;
    // Free text inside the 24h window, or an approved template after it.
    if (template && !template.name) {
      return { providerMessageId: null, status: 'failed', error: 'template.name is required' };
    }
    const body = buildWhatsAppSendPayload({ to, text, template });

    let res;
    try {
      res = await this.fetchImpl(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
    } catch (err) {
      return { providerMessageId: null, status: 'failed', error: `network error: ${err.message}` };
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { providerMessageId: null, status: 'failed', error: data?.error?.message || `HTTP ${res.status}` };
    }
    return { providerMessageId: data?.messages?.[0]?.id ?? null, status: 'sent' };
  }

  normalizeInbound(payload) {
    return normalizeWhatsAppInbound(payload);
  }

  /**
   * Two distinct checks, per Meta's webhook docs:
   * - GET verification handshake: `{ mode, verifyToken, challenge }` -> return
   *   challenge string if verifyToken matches, else the caller should 403.
   * - POST delivery signature: HMAC-SHA256 of the raw request body using the
   *   app secret, compared against the `X-Hub-Signature-256` header.
   * @param {{ mode?: string, verifyToken?: string, challenge?: string,
   *   signatureHeader?: string, rawBody?: string }} req
   * @returns {boolean | string} the challenge string for a valid GET handshake,
   *   otherwise a boolean for POST signature verification.
   */
  verifyWebhook(req) {
    if (req.mode !== undefined) {
      return req.mode === 'subscribe' && req.verifyToken === this.verifyToken
        ? req.challenge
        : false;
    }

    if (!req.signatureHeader || !req.rawBody) return false;
    const expected = 'sha256=' + createHmac('sha256', this.appSecret).update(req.rawBody).digest('hex');
    const a = Buffer.from(expected);
    const b = Buffer.from(req.signatureHeader);
    return a.length === b.length && timingSafeEqual(a, b);
  }
}
