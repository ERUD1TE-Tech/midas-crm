// src/connectors/instagram/realAdapter.js — Instagram Messaging API adapter.
//
// SERVER-ONLY, same reasoning as whatsapp/realAdapter.js. Differs from
// Facebook Messenger in base URL (graph.instagram.com, not graph.facebook.com)
// and credential type (an Instagram User access token or a Page token with
// instagram_manage_messages, not a plain Page token) — per Meta's Instagram
// Messaging API docs (see meta/normalizeMessaging.js's header for sources).
// Webhook verification is Meta's shared Graph API Webhooks mechanism, same
// inference caveat as facebook/realAdapter.js.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { ChannelAdapter, AdapterNotConfiguredError } from '../base/ChannelAdapter.js';
import { normalizeInstagramInbound, buildInstagramSendPayload } from './normalize.js';

const GRAPH_API_VERSION = 'v21.0';

export class InstagramRealAdapter extends ChannelAdapter {
  channel = 'instagram';

  /**
   * @param {{ accessToken?: string, igUserId?: string, verifyToken?: string, appSecret?: string, fetchImpl?: typeof fetch }} config
   */
  constructor(config = {}) {
    super();
    const missing = ['accessToken', 'igUserId', 'verifyToken', 'appSecret'].filter((k) => !config[k]);
    if (missing.length) throw new AdapterNotConfiguredError('instagram', missing);

    this.accessToken = config.accessToken;
    this.igUserId = config.igUserId;
    this.verifyToken = config.verifyToken;
    this.appSecret = config.appSecret;
    this.fetchImpl = config.fetchImpl || fetch;
  }

  async sendMessage({ to, text }) {
    const url = `https://graph.instagram.com/${GRAPH_API_VERSION}/${this.igUserId}/messages`;
    const body = buildInstagramSendPayload({ to, text });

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
    return { providerMessageId: data?.message_id ?? null, status: 'sent' };
  }

  normalizeInbound(payload) {
    return normalizeInstagramInbound(payload);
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
