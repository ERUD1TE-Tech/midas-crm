// src/connectors/whatsapp/mockAdapter.js — in-memory sandbox, same interface as the real adapter.
//
// Lets the rest of the app (and its tests) exercise a full send/receive cycle
// with zero network calls and zero Meta credentials. `simulateInbound` stands
// in for "Meta calls our webhook" during local development/demo.

import { ChannelAdapter } from '../base/ChannelAdapter.js';
import { normalizeWhatsAppInbound, buildWhatsAppSendPayload } from './normalize.js';

let seq = 1;

export class WhatsAppMockAdapter extends ChannelAdapter {
  channel = 'whatsapp';

  constructor() {
    super();
    /** @type {Array<{request: object, response: object}>} */
    this.sentLog = [];
  }

  async sendMessage({ to, text }) {
    if (!to || !text) {
      return { providerMessageId: null, status: 'failed', error: 'missing "to" or "text"' };
    }
    const request = buildWhatsAppSendPayload({ to, text });
    const providerMessageId = `wamid.MOCK${seq++}`;
    const response = {
      messaging_product: 'whatsapp',
      contacts: [{ input: to, wa_id: to }],
      messages: [{ id: providerMessageId, message_status: 'accepted' }],
    };
    this.sentLog.push({ request, response });
    return { providerMessageId, status: 'sent' };
  }

  normalizeInbound(payload) {
    return normalizeWhatsAppInbound(payload);
  }

  verifyWebhook() {
    return true; // mock: no signature to check
  }

  /**
   * Simulate Meta calling our webhook with an inbound text message — the mock
   * equivalent of a real customer sending a WhatsApp message.
   * @param {{ from: string, text: string, contactName?: string }} args
   * @returns {import('../types.js').NormalizedMessage[]}
   */
  simulateInbound({ from, text, contactName = 'Mock Contact' }) {
    const payload = {
      object: 'whatsapp_business_account',
      entry: [{
        id: 'mock-waba-id',
        changes: [{
          field: 'messages',
          value: {
            messaging_product: 'whatsapp',
            metadata: { display_phone_number: '10000000000', phone_number_id: 'mock-phone-id' },
            contacts: [{ profile: { name: contactName }, wa_id: from }],
            messages: [{
              from,
              id: `wamid.MOCKIN${seq++}`,
              timestamp: String(Math.floor(Date.now() / 1000)),
              type: 'text',
              text: { body: text },
            }],
          },
        }],
      }],
    };
    return this.normalizeInbound(payload);
  }
}
