import { describe, it, expect, vi } from 'vitest';
import { createHmac } from 'node:crypto';
import { normalizeFacebookInbound, buildFacebookSendPayload } from '../facebook/normalize.js';
import { normalizeInstagramInbound, buildInstagramSendPayload } from '../instagram/normalize.js';
import { FacebookMockAdapter } from '../facebook/mockAdapter.js';
import { InstagramMockAdapter } from '../instagram/mockAdapter.js';
import { FacebookRealAdapter } from '../facebook/realAdapter.js';
import { InstagramRealAdapter } from '../instagram/realAdapter.js';
import { AdapterNotConfiguredError } from '../base/ChannelAdapter.js';

// Fixture verified against Meta's Messenger Platform webhook docs
// (developers.facebook.com/docs/messenger-platform/webhooks).
const MESSENGER_WEBHOOK_FIXTURE = {
  object: 'page',
  entry: [{
    id: '1234567890',
    time: 1458692752478,
    messaging: [{
      sender: { id: '1234' },
      recipient: { id: '1234567890' },
      timestamp: 1458692752478,
      message: { mid: 'mid.1457764197618:41d102a3e1ae206a38', text: 'hello, world!' },
    }],
  }],
};

// Fixture verified against Meta's Instagram Messaging webhook docs
// (developers.facebook.com/docs/messenger-platform/instagram/features/webhook).
const INSTAGRAM_WEBHOOK_FIXTURE = {
  object: 'instagram',
  entry: [{
    id: '17841400000000000',
    time: 1569262486134,
    messaging: [{
      sender: { id: 'igsid123' },
      recipient: { id: '17841400000000000' },
      timestamp: 1569262485349,
      message: { mid: 'ig-message-id', text: 'DM text' },
    }],
  }],
};

describe.each([
  ['facebook', normalizeFacebookInbound, MESSENGER_WEBHOOK_FIXTURE, '1234', 'hello, world!'],
  ['instagram', normalizeInstagramInbound, INSTAGRAM_WEBHOOK_FIXTURE, 'igsid123', 'DM text'],
])('normalize%sInbound', (channel, normalizeFn, fixture, expectedSender, expectedText) => {
  it(`normalizes a real Meta ${channel} webhook payload`, () => {
    const [msg] = normalizeFn(fixture);
    expect(msg.channel).toBe(channel);
    expect(msg.direction).toBe('in');
    expect(msg.contactExternalId).toBe(expectedSender);
    expect(msg.text).toBe(expectedText);
  });

  it('skips events with no message.text (e.g. postbacks/receipts)', () => {
    const noText = { entry: [{ messaging: [{ sender: { id: 'x' }, timestamp: 1, message: {} }] }] };
    expect(normalizeFn(noText)).toEqual([]);
  });
});

describe('buildFacebookSendPayload / buildInstagramSendPayload', () => {
  it('both match the shared Meta Send API request shape', () => {
    const expected = { messaging_type: 'RESPONSE', recipient: { id: '1234' }, message: { text: 'hi' } };
    expect(buildFacebookSendPayload({ to: '1234', text: 'hi' })).toEqual(expected);
    expect(buildInstagramSendPayload({ to: '1234', text: 'hi' })).toEqual(expected);
  });
});

describe('FacebookMockAdapter / InstagramMockAdapter', () => {
  it('round-trip a full send + inbound-simulate cycle', async () => {
    for (const Adapter of [FacebookMockAdapter, InstagramMockAdapter]) {
      const adapter = new Adapter();
      const sendResult = await adapter.sendMessage({ to: 'psid1', text: 'Your quote is ready' });
      expect(sendResult.status).toBe('sent');

      const inbound = adapter.simulateInbound({ from: 'psid1', text: 'Thanks!' });
      expect(inbound[0].text).toBe('Thanks!');
      expect(inbound[0].contactExternalId).toBe('psid1');
    }
  });
});

describe('FacebookRealAdapter', () => {
  it('throws AdapterNotConfiguredError when credentials are missing', () => {
    expect(() => new FacebookRealAdapter({})).toThrow(AdapterNotConfiguredError);
  });

  it('sends via the real Send API contract with a mocked fetch', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ recipient_id: '1234', message_id: 'mid.REAL' }) });
    const adapter = new FacebookRealAdapter({ pageAccessToken: 'tok', verifyToken: 'v', appSecret: 's', fetchImpl });
    const result = await adapter.sendMessage({ to: '1234', text: 'hi' });
    expect(result).toEqual({ providerMessageId: 'mid.REAL', status: 'sent' });
    const [url] = fetchImpl.mock.calls[0];
    expect(url).toContain('graph.facebook.com');
    expect(url).toContain('/me/messages');
  });

  it('verifies a POST delivery signature via HMAC-SHA256', () => {
    const adapter = new FacebookRealAdapter({ pageAccessToken: 't', verifyToken: 'v', appSecret: 'shh' });
    const rawBody = '{"entry":[]}';
    const validSig = 'sha256=' + createHmac('sha256', 'shh').update(rawBody).digest('hex');
    expect(adapter.verifyWebhook({ signatureHeader: validSig, rawBody })).toBe(true);
    expect(adapter.verifyWebhook({ signatureHeader: 'sha256=bad', rawBody })).toBe(false);
  });
});

describe('InstagramRealAdapter', () => {
  it('throws AdapterNotConfiguredError when credentials are missing', () => {
    expect(() => new InstagramRealAdapter({})).toThrow(AdapterNotConfiguredError);
  });

  it('sends via graph.instagram.com, not graph.facebook.com', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ recipient_id: 'igsid', message_id: 'ig-real' }) });
    const adapter = new InstagramRealAdapter({ accessToken: 'tok', igUserId: '17841400000000000', verifyToken: 'v', appSecret: 's', fetchImpl });
    const result = await adapter.sendMessage({ to: 'igsid', text: 'hi' });
    expect(result).toEqual({ providerMessageId: 'ig-real', status: 'sent' });
    const [url, opts] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://graph.instagram.com/v21.0/17841400000000000/messages');
    expect(opts.headers.Authorization).toBe('Bearer tok');
  });
});
