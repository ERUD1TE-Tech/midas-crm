// src/connectors/email/mockAdapter.js — in-memory sandbox, same interface as the real adapter.
import { ChannelAdapter } from '../base/ChannelAdapter.js';
import { normalizeEmailInbound, buildEmailSendPayload } from './normalize.js';

let seq = 1;

export class EmailMockAdapter extends ChannelAdapter {
  channel = 'email';

  constructor() {
    super();
    this.sentLog = [];
  }

  async sendMessage({ to, from = 'support@midasconnect.mock', subject = '', text }) {
    if (!to || !text) {
      return { providerMessageId: null, status: 'failed', error: 'missing "to" or "text"' };
    }
    const request = buildEmailSendPayload({ to, from, subject, text });
    const providerMessageId = `mock-msgid-${seq++}@midasconnect.mock`;
    this.sentLog.push({ request });
    return { providerMessageId, status: 'sent' };
  }

  normalizeInbound(fields) {
    return normalizeEmailInbound(fields);
  }

  verifyWebhook() {
    return true; // mock: no signature to check
  }

  /**
   * Simulate SendGrid's Inbound Parse POST for an incoming customer email.
   * @param {{ from: string, to?: string, subject?: string, text: string }} args
   */
  simulateInbound({ from, to = 'parts@midasconnect.mock', subject = '(no subject)', text }) {
    const messageId = `mock-inbound-${seq++}@customer.mock`;
    const fields = {
      to,
      from,
      subject,
      text,
      html: `<div>${text}</div>`,
      envelope: JSON.stringify({ to: [to], from }),
      headers: `Message-ID: <${messageId}>\nFrom: ${from}\nTo: ${to}\nSubject: ${subject}`,
    };
    return this.normalizeInbound(fields);
  }
}
