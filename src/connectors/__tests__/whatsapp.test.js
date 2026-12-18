import { describe, it, expect, vi } from 'vitest';
import { createHmac } from 'node:crypto';
import { normalizeWhatsAppInbound, buildWhatsAppSendPayload } from '../whatsapp/normalize.js';
import { WhatsAppRealAdapter } from '../whatsapp/realAdapter.js';
import { AdapterNotConfiguredError } from '../base/ChannelAdapter.js';

// Fixture verified against Meta's own webhook components reference
// (developers.facebook.com/docs/whatsapp/cloud-api/webhooks/components).
const REAL_META_WEBHOOK_FIXTURE = {
  object: 'whatsapp_business_account',
  entry: [{
    id: '102290129340398',
    changes: [{
      value: {
        messaging_product: 'whatsapp',
        metadata: { display_phone_number: '15550783881', phone_number_id: '106540352242922' },
        contacts: [{ profile: { name: 'Sheena Nelson' }, wa_id: '16505551234' }],
        messages: [{
          from: '16505551234',
          id: 'wamid.HBgLMTY1MDM4Nzk0MzkVAgASGBQzQTRBNjU5OUFFRTAzODEwMTQ0RgA=',
          timestamp: '1749416383',
          type: 'text',
          text: { body: 'Does it come in another color?' },
        }],
      },
      field: 'messages',
    }],
  }],
};

describe('normalizeWhatsAppInbound', () => {
  it('normalizes a real Meta text-message webhook payload', () => {
    const [msg] = normalizeWhatsAppInbound(REAL_META_WEBHOOK_FIXTURE);
    expect(msg.channel).toBe('whatsapp');
    expect(msg.direction).toBe('in');
    expect(msg.contactExternalId).toBe('16505551234');
    expect(msg.text).toBe('Does it come in another color?');
    expect(msg.providerMessageId).toBe('wamid.HBgLMTY1MDM4Nzk0MzkVAgASGBQzQTRBNjU5OUFFRTAzODEwMTQ0RgA=');
    expect(msg.timestamp).toBe(new Date(1749416383 * 1000).toISOString());
  });

  it('normalizes a status callback (delivered/read) separately from messages', () => {
    const payload = {
      entry: [{ changes: [{ field: 'messages', value: {
        statuses: [{ id: 'wamid.abc', recipient_id: '1650', status: 'delivered', timestamp: '1749416400' }],
      } }] }],
    };
    const [status] = normalizeWhatsAppInbound(payload);
    expect(status.direction).toBe('out');
    expect(status.status).toBe('delivered');
  });

  it('ignores changes whose field is not "messages"', () => {
    const payload = { entry: [{ changes: [{ field: 'something_else', value: {} }] }] };
    expect(normalizeWhatsAppInbound(payload)).toEqual([]);
  });

  it('handles multiple entries/changes/messages in one webhook call', () => {
    const payload = {
      entry: [
        { changes: [{ field: 'messages', value: { messages: [
          { from: 'a', id: '1', timestamp: '1', type: 'text', text: { body: 'hi' } },
          { from: 'b', id: '2', timestamp: '2', type: 'text', text: { body: 'yo' } },
        ] } }] },
      ],
    };
    expect(normalizeWhatsAppInbound(payload)).toHaveLength(2);
  });
});

describe('buildWhatsAppSendPayload', () => {
  it('matches Meta Messages API request shape', () => {
    expect(buildWhatsAppSendPayload({ to: '1234567890', text: 'Hello' })).toEqual({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: '1234567890',
      type: 'text',
      text: { body: 'Hello' },
    });
  });
});

describe('WhatsAppRealAdapter', () => {
  it('throws AdapterNotConfiguredError when credentials are missing', () => {
    expect(() => new WhatsAppRealAdapter({})).toThrow(AdapterNotConfiguredError);
  });

  it('sends via the real Graph API contract with a mocked fetch', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        messaging_product: 'whatsapp',
        contacts: [{ input: '1234567890', wa_id: '1234567890' }],
        messages: [{ id: 'wamid.REAL123', message_status: 'accepted' }],
      }),
    });
    const adapter = new WhatsAppRealAdapter({
      accessToken: 'tok', phoneNumberId: '106540352242922', verifyToken: 'v', appSecret: 's', fetchImpl,
    });

    const result = await adapter.sendMessage({ to: '1234567890', text: 'Hello, this is a test message' });

    expect(result).toEqual({ providerMessageId: 'wamid.REAL123', status: 'sent' });
    const [url, opts] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://graph.facebook.com/v25.0/106540352242922/messages');
    expect(opts.headers.Authorization).toBe('Bearer tok');
    expect(JSON.parse(opts.body)).toEqual({
      messaging_product: 'whatsapp', recipient_type: 'individual',
      to: '1234567890', type: 'text', text: { body: 'Hello, this is a test message' },
    });
  });

  it('returns a failed SendResult (not a throw) on a provider-side HTTP error', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: false, status: 401, json: async () => ({ error: { message: 'Invalid OAuth access token' } }),
    });
    const adapter = new WhatsAppRealAdapter({
      accessToken: 'bad', phoneNumberId: 'x', verifyToken: 'v', appSecret: 's', fetchImpl,
    });
    const result = await adapter.sendMessage({ to: '123', text: 'hi' });
    expect(result.status).toBe('failed');
    expect(result.error).toBe('Invalid OAuth access token');
  });

  it('verifies the webhook GET handshake correctly', () => {
    const adapter = new WhatsAppRealAdapter({
      accessToken: 't', phoneNumberId: 'p', verifyToken: 'expected-token', appSecret: 's',
    });
    expect(adapter.verifyWebhook({ mode: 'subscribe', verifyToken: 'expected-token', challenge: 'CHALLENGE123' }))
      .toBe('CHALLENGE123');
    expect(adapter.verifyWebhook({ mode: 'subscribe', verifyToken: 'wrong', challenge: 'CHALLENGE123' }))
      .toBe(false);
  });

  it('verifies a POST delivery signature via HMAC-SHA256', () => {
    const adapter = new WhatsAppRealAdapter({
      accessToken: 't', phoneNumberId: 'p', verifyToken: 'v', appSecret: 'my-app-secret',
    });
    const rawBody = '{"entry":[]}';
    const validSig = 'sha256=' + createHmac('sha256', 'my-app-secret').update(rawBody).digest('hex');

    expect(adapter.verifyWebhook({ signatureHeader: validSig, rawBody })).toBe(true);
    expect(adapter.verifyWebhook({ signatureHeader: 'sha256=deadbeef', rawBody })).toBe(false);
  });
});

describe('whatsapp media + templates', () => {
  it('extracts media (photo) + the contact name from a webhook', () => {
    const payload = { entry: [{ changes: [{ field: 'messages', value: {
      metadata: { phone_number_id: '106540352242922' },
      contacts: [{ profile: { name: 'Sheena Nelson' }, wa_id: '16505551234' }],
      messages: [{ from: '16505551234', id: 'wamid.img', timestamp: '1749416383',
        type: 'image', image: { id: 'MEDIA1', mime_type: 'image/jpeg', link: 'https://cdn/m1', caption: 'my part' } }],
    } }] }] };
    const [msg] = normalizeWhatsAppInbound(payload);
    expect(msg.contactName).toBe('Sheena Nelson');
    expect(msg.media).toEqual([{ type: 'image', mime: 'image/jpeg', url: 'https://cdn/m1', id: 'MEDIA1', caption: 'my part', filename: null }]);
  });

  it('builds an approved-template send payload (after the 24h window)', () => {
    const body = buildWhatsAppSendPayload({ to: '27821234567', template: { name: 'appointment_reminder', language: 'en_GB' } });
    expect(body).toEqual({
      messaging_product: 'whatsapp', recipient_type: 'individual', to: '27821234567',
      type: 'template',
      template: { name: 'appointment_reminder', language: { code: 'en_GB' } },
    });
  });
});
