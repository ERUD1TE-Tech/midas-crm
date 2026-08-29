import { describe, it, expect, vi } from 'vitest';
import { normalizeEmailInbound, buildEmailSendPayload } from '../email/normalize.js';
import { EmailMockAdapter } from '../email/mockAdapter.js';
import { EmailRealAdapter } from '../email/realAdapter.js';
import { AdapterNotConfiguredError } from '../base/ChannelAdapter.js';

// Fixture shape verified against SendGrid's own Inbound Parse docs
// (twilio.com/docs/sendgrid/for-developers/parsing-email/inbound-email).
const SENDGRID_INBOUND_FIXTURE = {
  to: 'Support <support@yourcrm.com>',
  from: 'Jane Doe <jane@customer.com>',
  subject: 'Question about my order',
  text: 'Hi, when will my order ship?\n',
  html: '<div>Hi, when will my order ship?</div>',
  envelope: JSON.stringify({ to: ['support@yourcrm.com'], from: 'jane@customer.com' }),
  headers: 'Received: ...\nMessage-ID: <abc@mail.gmail.com>\n...',
  SPF: 'pass',
};

describe('normalizeEmailInbound', () => {
  it('normalizes a real SendGrid Inbound Parse payload', () => {
    const [msg] = normalizeEmailInbound(SENDGRID_INBOUND_FIXTURE);
    expect(msg.channel).toBe('email');
    expect(msg.direction).toBe('in');
    expect(msg.contactExternalId).toBe('jane@customer.com');
    expect(msg.text).toBe('Hi, when will my order ship?\n');
    expect(msg.providerMessageId).toBe('abc@mail.gmail.com');
  });

  it('falls back to stripped html when text field is absent', () => {
    const [msg] = normalizeEmailInbound({ ...SENDGRID_INBOUND_FIXTURE, text: undefined });
    expect(msg.text).toBe('Hi, when will my order ship?');
  });

  it('does not throw on a malformed envelope field', () => {
    const [msg] = normalizeEmailInbound({ ...SENDGRID_INBOUND_FIXTURE, envelope: 'not json', from: 'plain@x.com' });
    expect(msg.contactExternalId).toBe('plain@x.com');
  });
});

describe('buildEmailSendPayload', () => {
  it('matches SendGrid Mail Send v3 request shape', () => {
    const payload = buildEmailSendPayload({
      to: 'jane@customer.com', from: 'support@yourcrm.com', subject: 'Re: order', text: 'Ships tomorrow.',
    });
    expect(payload).toEqual({
      personalizations: [{ to: [{ email: 'jane@customer.com' }] }],
      from: { email: 'support@yourcrm.com', name: undefined },
      subject: 'Re: order',
      content: [{ type: 'text/plain', value: 'Ships tomorrow.' }],
    });
  });
});

describe('EmailMockAdapter', () => {
  it('round-trips a full send + inbound-simulate cycle', async () => {
    const adapter = new EmailMockAdapter();
    const sendResult = await adapter.sendMessage({ to: 'jane@customer.com', subject: 'Quote', text: 'See attached.' });
    expect(sendResult.status).toBe('sent');

    const inbound = adapter.simulateInbound({ from: 'jane@customer.com', text: 'Thanks, approved.' });
    expect(inbound[0].text).toBe('Thanks, approved.');
    expect(inbound[0].contactExternalId).toBe('jane@customer.com');
  });
});

describe('EmailRealAdapter', () => {
  it('throws AdapterNotConfiguredError when credentials are missing', () => {
    expect(() => new EmailRealAdapter({})).toThrow(AdapterNotConfiguredError);
  });

  it('sends via the real SendGrid Mail Send contract with a mocked fetch', async () => {
    const headers = new Map([['x-message-id', 'sg-msg-123']]);
    const fetchImpl = vi.fn().mockResolvedValue({ status: 202, headers: { get: (k) => headers.get(k) } });
    const adapter = new EmailRealAdapter({ apiKey: 'SG.key', fromAddress: 'support@midas.co.za', fetchImpl });

    const result = await adapter.sendMessage({ to: 'jane@customer.com', subject: 'Hi', text: 'Body' });

    expect(result).toEqual({ providerMessageId: 'sg-msg-123', status: 'sent' });
    const [url, opts] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://api.sendgrid.com/v3/mail/send');
    expect(opts.headers.Authorization).toBe('Bearer SG.key');
  });

  it('returns a failed SendResult on a non-202 response', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      status: 401, json: async () => ({ errors: [{ message: 'Unauthorized' }] }),
    });
    const adapter = new EmailRealAdapter({ apiKey: 'bad', fromAddress: 'x@y.com', fetchImpl });
    const result = await adapter.sendMessage({ to: 'a@b.com', text: 'hi' });
    expect(result.status).toBe('failed');
    expect(result.error).toBe('Unauthorized');
  });
});
