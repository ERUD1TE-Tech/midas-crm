import { vi } from 'vitest';
const persist = vi.hoisted(()=>vi.fn(async()=>[]));
vi.mock('../db/messages.js',async original=>({...await original(),persistInboundBatch:persist}));
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createHmac } from 'node:crypto';
import { createApp } from '../app.js';
import { _resetAdapters } from '../adapters.js';

const ORIGINAL_ENV = { ...process.env };

function resetEnv() {
  for (const key of Object.keys(process.env)) {
    if (key.startsWith('WHATSAPP_') || key.startsWith('SENDGRID_') || key.startsWith('FACEBOOK_')
      || key.startsWith('INSTAGRAM_') || key.startsWith('META_') || key === 'INTERNAL_API_KEY') delete process.env[key];
  }
  Object.assign(process.env, ORIGINAL_ENV);
}

// Legacy credentials must never authorize tenant routes.
const TEST_API_KEY = 'test-internal-key';
function authed(req) {
  return req.set('Authorization', `Bearer ${TEST_API_KEY}`);
}

describe('server/app (no adapters configured)', () => {
  beforeEach(() => { resetEnv(); _resetAdapters(); });
  afterEach(() => { resetEnv(); _resetAdapters(); });

  it('sends CORS headers so the frontend origin can actually reach the API (regression: this was missing entirely until 2026-09-09, silently blocking every browser login)', async () => {
    const res = await request(createApp()).get('/healthz').set('Origin', 'http://localhost:5174');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5174');
  });

  it('does not reflect an arbitrary request origin — always the one fixed configured origin, so a browser on a different origin still rejects reading the response', async () => {
    const res = await request(createApp()).get('/healthz').set('Origin', 'http://evil.example.com');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5174');
    expect(res.headers['access-control-allow-origin']).not.toBe('http://evil.example.com');
  });

  it('reports all adapters unconfigured on /healthz', async () => {
    const res = await request(createApp()).get('/healthz');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      status: 'ok',
      adapters: { whatsapp: false, email: false, facebook: false, instagram: false },
    });
  });

  it('rejects an internal key in place of a user session', async () => {
    const res = await authed(request(createApp()).post('/api/send')).send({ channel: 'whatsapp', to: '123', text: 'hi' });
    expect(res.status).toBe(401);
  });

  it('returns 501 for an unconfigured WhatsApp webhook verification', async () => {
    const res = await request(createApp()).get('/webhooks/whatsapp').query({ 'hub.mode': 'subscribe' });
    expect(res.status).toBe(501);
  });
});

describe('server/app (WhatsApp adapter configured)', () => {
  beforeEach(() => {
    resetEnv();
    process.env.WHATSAPP_ACCESS_TOKEN = 'tok';
    process.env.WHATSAPP_PHONE_NUMBER_ID = '106540352242922';
    process.env.WHATSAPP_VERIFY_TOKEN = 'my-verify-token';
    process.env.WHATSAPP_APP_SECRET = 'my-app-secret';
    process.env.INTERNAL_API_KEY = TEST_API_KEY;
    _resetAdapters();
  });
  afterEach(() => { resetEnv(); _resetAdapters(); });

  it('reports whatsapp configured on /healthz', async () => {
    const res = await request(createApp()).get('/healthz');
    expect(res.body.adapters.whatsapp).toBe(true);
  });

  it('completes the GET webhook verification handshake', async () => {
    const res = await request(createApp()).get('/webhooks/whatsapp').query({
      'hub.mode': 'subscribe', 'hub.verify_token': 'my-verify-token', 'hub.challenge': 'CHALLENGE123',
    });
    expect(res.status).toBe(200);
    expect(res.text).toBe('CHALLENGE123');
  });

  it('rejects a GET verification with the wrong token', async () => {
    const res = await request(createApp()).get('/webhooks/whatsapp').query({
      'hub.mode': 'subscribe', 'hub.verify_token': 'wrong', 'hub.challenge': 'CHALLENGE123',
    });
    expect(res.status).toBe(403);
  });

  it('accepts a correctly-signed POST webhook and stores the normalized message', async () => {
    const app = createApp();
    const payload = {
      entry: [{ changes: [{ field: 'messages', value: { messages: [
        { from: '27821234567', id: 'wamid.abc', timestamp: '1749416383', type: 'text', text: { body: 'Hi there' } },
      ] } }] }],
    };
    const rawBody = JSON.stringify(payload);
    const signature = 'sha256=' + createHmac('sha256', 'my-app-secret').update(rawBody).digest('hex');

    const postRes = await request(app).post('/webhooks/whatsapp')
      .set('Content-Type', 'application/json').set('x-hub-signature-256', signature).send(rawBody);
    expect(postRes.status).toBe(200);

    const messagesRes = {body:persist.mock.calls.at(-1)[1]};
    expect(messagesRes.body).toHaveLength(1);
    expect(messagesRes.body[0].text).toBe('Hi there');
  });

  it('rejects a POST webhook with an invalid signature', async () => {
    const res = await request(createApp()).post('/webhooks/whatsapp')
      .set('x-hub-signature-256', 'sha256=deadbeef').send({ entry: [] });
    expect(res.status).toBe(403);
  });
});

describe('server/app (Email adapter configured)', () => {
  beforeEach(() => {
    resetEnv();
    process.env.SENDGRID_INBOUND_SHARED_SECRET='inbound';
    process.env.SENDGRID_API_KEY = 'SG.key';
    process.env.SENDGRID_FROM_ADDRESS = 'support@midas.co.za';
    process.env.INTERNAL_API_KEY = TEST_API_KEY;
    _resetAdapters();
  });
  afterEach(() => { resetEnv(); _resetAdapters(); });

  it('passes authenticated inbound attachments to persistence', async () => {
    const res = await request(createApp()).post('/webhooks/email?secret=inbound')
      .field('to', 'support@yourcrm.com').field('from', 'jane@customer.com')
      .field('headers', 'Message-ID: <file@example.org>')
      .attach('attachment1', Buffer.from('invoice'), 'invoice.txt');
    expect(res.status).toBe(200);
    const message = persist.mock.calls.at(-1)[1][0];
    expect(message.media[0].filename).toBe('invoice.txt');
    expect(message.media[0].bytes.toString()).toBe('invoice');
  });

  it('accepts a SendGrid Inbound Parse-shaped multipart POST', async () => {
    const app = createApp();
    const res = await request(app).post('/webhooks/email?secret=inbound')
      .field('to', 'support@yourcrm.com')
      .field('from', 'jane@customer.com')
      .field('subject', 'Question')
      .field('text', 'When will it ship?')
      .field('headers', 'Message-ID: <abc@mail.gmail.com>');
    expect(res.status).toBe(200);

    const messagesRes = {body:persist.mock.calls.at(-1)[1]};
    expect(messagesRes.body).toHaveLength(1);
    expect(messagesRes.body[0].contactExternalId).toBe('jane@customer.com');
  });

  it('enforces the shared-secret check when SENDGRID_INBOUND_SHARED_SECRET is set', async () => {
    process.env.SENDGRID_INBOUND_SHARED_SECRET = 'topsecret';
    _resetAdapters();
    const res = await request(createApp()).post('/webhooks/email?secret=wrong').field('from', 'a@b.com').field('text', 'hi');
    expect(res.status).toBe(403);
  });
});

describe.each([
  ['facebook', '/webhooks/facebook', {
    FACEBOOK_PAGE_ACCESS_TOKEN: 'tok', META_VERIFY_TOKEN: 'verify-me', META_APP_SECRET: 'app-secret',
  }, {
    entry: [{ messaging: [{ sender: { id: 'psid1' }, timestamp: Date.now(), message: { mid: 'm1', text: 'hi' } }] }],
  }],
  ['instagram', '/webhooks/instagram', {
    INSTAGRAM_ACCESS_TOKEN: 'tok', INSTAGRAM_USER_ID: 'ig1', META_VERIFY_TOKEN: 'verify-me', META_APP_SECRET: 'app-secret',
  }, {
    entry: [{ messaging: [{ sender: { id: 'igsid1' }, timestamp: Date.now(), message: { mid: 'm1', text: 'hi' } }] }],
  }],
])('server/app (%s adapter configured)', (channel, path, env, webhookPayload) => {
  beforeEach(() => { resetEnv(); Object.assign(process.env, env); process.env.INTERNAL_API_KEY = TEST_API_KEY; _resetAdapters(); });
  afterEach(() => { resetEnv(); _resetAdapters(); });

  it(`reports ${channel} configured on /healthz`, async () => {
    const res = await request(createApp()).get('/healthz');
    expect(res.body.adapters[channel]).toBe(true);
  });

  it('completes the GET webhook verification handshake', async () => {
    const res = await request(createApp()).get(path).query({
      'hub.mode': 'subscribe', 'hub.verify_token': 'verify-me', 'hub.challenge': 'CHALLENGE1',
    });
    expect(res.status).toBe(200);
    expect(res.text).toBe('CHALLENGE1');
  });

  it('accepts a correctly-signed POST webhook and stores the normalized message', async () => {
    const app = createApp();
    const rawBody = JSON.stringify(webhookPayload);
    const signature = 'sha256=' + createHmac('sha256', 'app-secret').update(rawBody).digest('hex');

    const postRes = await request(app).post(path)
      .set('Content-Type', 'application/json').set('x-hub-signature-256', signature).send(rawBody);
    expect(postRes.status).toBe(200);

    const messagesRes = {body:persist.mock.calls.at(-1)[1]};
    expect(messagesRes.body).toHaveLength(1);
    expect(messagesRes.body[0].text).toBe('hi');
    expect(messagesRes.body[0].channel).toBe(channel);
  });

  it('rejects a POST webhook with an invalid signature', async () => {
    const res = await request(createApp()).post(path).set('x-hub-signature-256', 'sha256=bad').send({ entry: [] });
    expect(res.status).toBe(403);
  });
});

describe('session authorization',()=>{
  it('retired the global inbox and requires JWT for sending',async()=>{
    const app=createApp();
    await authed(request(app).get('/api/messages')).expect(404);
    await request(app).post('/api/send').send({}).expect(401);
    await authed(request(app).post('/api/send')).send({}).expect(401);
  });
  it('does not require the API key for webhook endpoints (they have their own provider-verification instead)', async () => {
    process.env.INTERNAL_API_KEY = TEST_API_KEY; // configured, but should be irrelevant here
    const res = await request(createApp()).get('/webhooks/whatsapp').query({ 'hub.mode': 'subscribe' });
    expect(res.status).toBe(501); // whatsapp adapter itself unconfigured — not a 401
  });
});
