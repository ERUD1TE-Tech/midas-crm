// src/connectors/facebook/realAdapter.js — Facebook Messenger Platform adapter.
//
// SERVER-ONLY, same reasoning as whatsapp/realAdapter.js. Request/response
// shapes verified against Meta's Messenger Platform docs (see
// src/connectors/meta/normalizeMessaging.js's header comment for sources).
//
// Webhook verification (GET handshake + X-Hub-Signature-256 HMAC on POST) is
// Meta's generic Graph API Webhooks mechanism, shared across all of its
// products — inferred from that shared platform rather than independently
// re-verified against Messenger-specific docs this round; if Messenger's
// webhook setup ever diverges from WhatsApp's in Meta's docs, revisit this.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { ChannelAdapter, AdapterNotConfiguredError } from '../base/ChannelAdapter.js';
import { normalizeFacebookInbound, buildFacebookSendPayload } from './normalize.js';

const GRAPH_API_VERSION = 'v21.0';

export class FacebookRealAdapter extends ChannelAdapter {
  channel = 'facebook';

  /**
   * @param {{ pageAccessToken?: string, verifyToken?: string, appSecret?: string, fetchImpl?: typeof fetch }} config
   */
  constructor(config = {}) {
    super();
    const missing = ['pageAccessToken', 'verifyToken', 'appSecret'].filter((k) => !config[k]);
    if (missing.length) throw new AdapterNotConfiguredError('facebook', missing);

    this.pageAccessToken = config.pageAccessToken;
    this.verifyToken = config.verifyToken;
    this.appSecret = config.appSecret;
    this.fetchImpl = config.fetchImpl || fetch;
  }

  async sendMessage({ to, text }) {
    const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/me/messages?access_token=${encodeURIComponent(this.pageAccessToken)}`;
    const body = buildFacebookSendPayload({ to, text });

    let res;
    try {
      res = await this.fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch (err) {
      return { providerMessageId: null, status: 'failed', error: `network error: ${err.message}` };
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { providerMessageId: null, status: 'failed', error: data?.error?.message || `HTTP ${res.status}` };
    }
    return { providerMessageId: data?.message_id ?? null, status: 'sent' };
  }

  normalizeInbound(payload) {
    return normalizeFacebookInbound(payload);
  }

  /** @param {{ mode?: string, verifyToken?: string, challenge?: string, signatureHeader?: string, rawBody?: string }} req */
  verifyWebhook(req) {
    if (req.mode !== undefined) {
      return req.mode === 'subscribe' && req.verifyToken === this.verifyToken ? req.challenge : false;
    }
    if (!req.signatureHeader || !req.rawBody) return false;
    const expected = 'sha256=' + createHmac('sha256', this.appSecret).update(req.rawBody).digest('hex');
    const a = Buffer.from(expected);
    const b = Buffer.from(req.signatureHeader);
    return a.length === b.length && timingSafeEqual(a, b);
  }
}
