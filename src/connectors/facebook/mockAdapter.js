// src/connectors/facebook/mockAdapter.js — in-memory sandbox, same interface as the real adapter.
import { ChannelAdapter } from '../base/ChannelAdapter.js';
import { normalizeFacebookInbound, buildFacebookSendPayload } from './normalize.js';

let seq = 1;

export class FacebookMockAdapter extends ChannelAdapter {
  channel = 'facebook';

  constructor() {
    super();
    this.sentLog = [];
  }

  async sendMessage({ to, text }) {
    if (!to || !text) return { providerMessageId: null, status: 'failed', error: 'missing "to" or "text"' };
    const request = buildFacebookSendPayload({ to, text });
    const providerMessageId = `mid.MOCK${seq++}`;
    this.sentLog.push({ request, response: { recipient_id: to, message_id: providerMessageId } });
    return { providerMessageId, status: 'sent' };
  }

  normalizeInbound(payload) {
    return normalizeFacebookInbound(payload);
  }

  verifyWebhook() {
    return true;
  }

  /** Simulate Meta calling our webhook with an inbound Messenger text message. */
  simulateInbound({ from, text }) {
    const payload = {
      object: 'page',
      entry: [{
        id: 'mock-page-id',
        time: Date.now(),
        messaging: [{
          sender: { id: from },
          recipient: { id: 'mock-page-id' },
          timestamp: Date.now(),
          message: { mid: `mid.MOCKIN${seq++}`, text },
        }],
      }],
    };
    return this.normalizeInbound(payload);
  }
}
