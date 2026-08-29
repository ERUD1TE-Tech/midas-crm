// src/connectors/instagram/mockAdapter.js — in-memory sandbox, same interface as the real adapter.
import { ChannelAdapter } from '../base/ChannelAdapter.js';
import { normalizeInstagramInbound, buildInstagramSendPayload } from './normalize.js';

let seq = 1;

export class InstagramMockAdapter extends ChannelAdapter {
  channel = 'instagram';

  constructor() {
    super();
    this.sentLog = [];
  }

  async sendMessage({ to, text }) {
    if (!to || !text) return { providerMessageId: null, status: 'failed', error: 'missing "to" or "text"' };
    const request = buildInstagramSendPayload({ to, text });
    const providerMessageId = `mid.MOCK${seq++}`;
    this.sentLog.push({ request, response: { recipient_id: to, message_id: providerMessageId } });
    return { providerMessageId, status: 'sent' };
  }

  normalizeInbound(payload) {
    return normalizeInstagramInbound(payload);
  }

  verifyWebhook() {
    return true;
  }

  /** Simulate Meta calling our webhook with an inbound Instagram DM. */
  simulateInbound({ from, text }) {
    const payload = {
      object: 'instagram',
      entry: [{
        id: 'mock-ig-id',
        time: Date.now(),
        messaging: [{
          sender: { id: from },
          recipient: { id: 'mock-ig-id' },
          timestamp: Date.now(),
          message: { mid: `mockig-${seq++}`, text },
        }],
      }],
    };
    return this.normalizeInbound(payload);
  }
}
