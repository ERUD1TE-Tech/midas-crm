// src/connectors/email/realAdapter.js — SendGrid Mail Send (outbound) + Inbound Parse (inbound) adapter.
//
// SERVER-ONLY, same reasoning as whatsapp/realAdapter.js: holds an API key
// that must never reach the client bundle. Inbound Parse delivery requires
// MX records on a real domain pointed at SendGrid, plus a publicly reachable
// webhook endpoint — both are backend/infra setup this repo doesn't have yet
// (see docs/CONNECTORS.md and PROJECT_STATE.md).

import { ChannelAdapter, AdapterNotConfiguredError } from '../base/ChannelAdapter.js';
import { normalizeEmailInbound, buildEmailSendPayload } from './normalize.js';

const SENDGRID_SEND_URL = 'https://api.sendgrid.com/v3/mail/send';

export class EmailRealAdapter extends ChannelAdapter {
  channel = 'email';

  /**
   * @param {{ apiKey?: string, fromAddress?: string, fromName?: string, fetchImpl?: typeof fetch }} config
   */
  constructor(config = {}) {
    super();
    const missing = ['apiKey', 'fromAddress'].filter((k) => !config[k]);
    if (missing.length) throw new AdapterNotConfiguredError('email', missing);

    this.apiKey = config.apiKey;
    this.fromAddress = config.fromAddress;
    this.fromName = config.fromName || 'MIDAS Connect';
    this.fetchImpl = config.fetchImpl || fetch;
  }

  async sendMessage({ to, subject = '', text, html }) {
    const body = buildEmailSendPayload({
      to, from: this.fromAddress, fromName: this.fromName, subject, text, html,
    });

    let res;
    try {
      res = await this.fetchImpl(SENDGRID_SEND_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
    } catch (err) {
      return { providerMessageId: null, status: 'failed', error: `network error: ${err.message}` };
    }

    // SendGrid's Mail Send API returns 202 with no body on success and
    // surfaces the assigned Message-ID only via the `X-Message-Id` header.
    if (res.status !== 202) {
      const data = await res.json().catch(() => ({}));
      return { providerMessageId: null, status: 'failed', error: data?.errors?.[0]?.message || `HTTP ${res.status}` };
    }
    return { providerMessageId: res.headers.get('x-message-id'), status: 'sent' };
  }

  normalizeInbound(fields) {
    return normalizeEmailInbound(fields);
  }

  /**
   * SendGrid's Inbound Parse has no built-in request-signing scheme like
   * Meta's X-Hub-Signature — the standard mitigation is a shared-secret query
   * param on the webhook URL you configure in SendGrid, checked here.
   * @param {{ sharedSecret?: string, expectedSecret: string }} req
   */
  verifyWebhook(req) {
    return Boolean(req.sharedSecret) && req.sharedSecret === req.expectedSecret;
  }
}
