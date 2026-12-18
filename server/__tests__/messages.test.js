// server/__tests__/messages.test.js — proves the inbox persistence layer
// (server/db/messages.js) works against a REAL Postgres: branch routing from
// channel_bindings, dedup by provider_message_id, contact matching/creation,
// idempotent status updates, and RLS-scoped reads.
//
// Runs only against an explicitly disposable database. See docs/CRM_PERSISTENCE.md.
// The owner resets fixtures, while application queries use the restricted role.
import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createHmac } from 'node:crypto';
import { createApp } from '../app.js';
import { getPool, closePool, withTenantContext } from '../db/pool.js';

const OWNER_URL = process.env.TEST_OWNER_URL;

process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgres://midas_app:midas@localhost:5432/midas_connect';
// pool.js is imported via messages.js -> pool.js; point its default away from
// superuser by ensuring the env is set BEFORE first import.
const { persistInboundBatch, persistOutboundMessage, updateMessageStatus, listInboxThreads, normalizePhone } = await import('../db/messages.js');

let dbAvailable = false;
// Never truncate a developer or staging database on an ordinary test run.
if (process.env.MIDAS_DISPOSABLE_TEST_DB === '1') {
  if (!OWNER_URL) throw new Error('Set TEST_OWNER_URL for the disposable database');
  const admin = new URL(OWNER_URL);
  const app = new URL(process.env.DATABASE_URL);
  if (admin.host !== app.host || admin.pathname !== app.pathname || admin.username === app.username) {
    throw new Error('Use separate roles on the same disposable PostgreSQL database');
  }
  await getPool().query('SELECT 1');
  dbAvailable = true;
}

// Owner pool (superuser) only for test cleanup — never for assertions.
let owner;
async function ownerPool() {
  if (!owner) { const pg = (await import('pg')).default; owner = new pg.Pool({ connectionString: OWNER_URL }); }
  return owner;
}

beforeEach(async () => {
  if (!dbAvailable) return;
  // Full reset of tenant data so tests are isolated and deterministic:
  // orphaned customer/thread rows from an earlier run must not be matched by
  // phone/email. Demo customers + enquiries are re-seeded (mirrors seed.sql).
  const o = await ownerPool();
  await o.query('TRUNCATE message_attachments, customer_messages, enquiries, customers RESTART IDENTITY CASCADE');
  await o.query(`
    INSERT INTO customers (id, branch_id, name, email, phone) VALUES
      ('cust-paarl-1',      'br-paarl',      'Deon Fourie',     'deon@paarlmotors.co.za',    '+27 82 111 2222'),
      ('cust-paarl-2',      'br-paarl',      'Yolanda Peters',  'yolanda@ssmotors.co.za',    '+27 83 333 4444'),
      ('cust-bredasdorp-1', 'br-bredasdorp', 'Anmari Botha',    'anmari@ccauto.co.za',       '+27 84 555 6666'),
      ('cust-bredasdorp-2', 'br-bredasdorp', 'Sipho Ndlovu',    'sipho.n@gmail.com',         '+27 85 777 8888'),
      ('cust-midrand-1',    'br-midrand',    'Johan Pretorius', 'johan@midrandtrade.co.za',  '+27 86 999 0000')
    ON CONFLICT (id) DO NOTHING`);
});

afterAll(async () => {
  if (owner) {
    await owner.query((await import('node:fs')).readFileSync('server/db/seed.sql','utf8'));
    await owner.end();
  }
  await closePool();
});

describe.runIf(dbAvailable)('webhook → DB persistence (real Postgres)', () => {
  it('normalizes a phone into a comparable E.164-ish form', () => {
    expect(normalizePhone('+27 82 111 2222')).toBe('27821112222');
    expect(normalizePhone('0821112222')).toBe('27821112222');
    expect(normalizePhone('27821112222')).toBe('27821112222');
  });

  it('routes an inbound WhatsApp message to its branch via channel_binding', async () => {
    const out = await persistInboundBatch(
      { channel: 'whatsapp', providerKey: '106540352242922' },
      [{ channel: 'whatsapp', direction: 'in', contactExternalId: '27821234567', providerMessageId: 'wamid.r1', text: 'Hi', status: 'received' }],
    );
    expect(out[0].inserted).toBe(true);

    const whoRes = await withTenantContext({ branchId: 'br-paarl', isHqAdmin: false }, (client) =>
      client.query('SELECT branch_id FROM customer_messages WHERE provider_message_id = $1', ['wamid.r1']));
    expect(whoRes.rows[0].branch_id).toBe('br-paarl');
  });

  it('dedupes by provider_message_id — the same webhook re-delivery is a no-op', async () => {
    await persistInboundBatch({ channel: 'whatsapp', providerKey: '106540352242922', branchId: 'br-paarl' },
      [{ channel: 'whatsapp', direction: 'in', contactExternalId: '27821234567', providerMessageId: 'wamid.dup', text: 'one' }]);
    const second = await persistInboundBatch({ channel: 'whatsapp', providerKey: '106540352242922', branchId: 'br-paarl' },
      [{ channel: 'whatsapp', direction: 'in', contactExternalId: '27821234567', providerMessageId: 'wamid.dup', text: 'one (retry)' }]);
    expect(second[0].inserted).toBe(false);
    expect(second[0].status).toBe('duplicate');

    const { rows } = await withTenantContext({ branchId: 'br-paarl', isHqAdmin: false }, (client) =>
      client.query("SELECT count(*)::int AS c FROM customer_messages WHERE provider_message_id = 'wamid.dup'"));
    expect(rows[0].c).toBe(1);
  });

  it('matches an existing customer by phone instead of creating a duplicate', async () => {
    // Seed customer Deon Fourie has phone '+27 82 111 2222' (normalized 27821112222).
    const out = await persistInboundBatch({ channel: 'whatsapp', branchId: 'br-paarl' },
      [{ channel: 'whatsapp', direction: 'in', contactExternalId: '+27 82 111 2222', providerMessageId: 'wamid.contactmatch', text: 'hi Deon' }]);
    expect(out[0].inserted).toBe(true);

    const rows = await withTenantContext({ branchId: 'br-paarl', isHqAdmin: false }, async (client) => {
      const m = await client.query(
        "SELECT m.customer_id, c.name FROM customer_messages m LEFT JOIN customers c ON c.id = m.customer_id WHERE m.provider_message_id = 'wamid.contactmatch'");
      return m.rows;
    });
    expect(rows[0].customer_id).toBeTruthy();
    expect(rows[0].name).toBe('Deon Fourie');
    // No extra customer row created for an existing contact.
    const custCount = await withTenantContext({ branchId: 'br-paarl', isHqAdmin: false }, (client) =>
      client.query("SELECT count(*)::int AS c FROM customers WHERE name = 'Deon Fourie'"));
    expect(custCount.rows[0].c).toBe(1);
  });

  it('creates a customer record for a brand-new sender', async () => {
    await persistInboundBatch({ channel: 'whatsapp', branchId: 'br-bredasdorp' },
      [{ channel: 'whatsapp', direction: 'in', contactExternalId: '27870000001', contactName: 'New Person', providerMessageId: 'wamid.newcust', text: 'Who dis' }]);
    const rows = await withTenantContext({ branchId: 'br-bredasdorp', isHqAdmin: false }, (client) =>
      client.query("SELECT c.name FROM customer_messages m JOIN customers c ON c.id = m.customer_id WHERE m.provider_message_id = 'wamid.newcust'").then((r) => r.rows));
    expect(rows[0].name).toBe('New Person');
  });

  it('updates an outbound message status in place (idempotent)', async () => {
    await persistOutboundMessage({ branchId: 'br-paarl', channel: 'whatsapp', to: '27821234567', text: 'outbound', providerMessageId: 'wamid.out', status: 'sent' });
    const updated = await updateMessageStatus('wamid.out', 'read', 'br-paarl');
    expect(updated).toBe(true);
    const rows = await withTenantContext({ branchId: 'br-paarl', isHqAdmin: false }, async (client) => {
      const m = await client.query(
        "SELECT status, direction FROM customer_messages WHERE provider_message_id = 'wamid.out'");
      return m.rows.concat((await client.query(
        "SELECT count(*)::int AS c FROM customer_messages WHERE provider_message_id = 'wamid.out'")).rows);
    });
    expect(rows[0].status).toBe('read');
    expect(rows[0].direction).toBe('out');
    expect(rows[1].c).toBe(1);
  });

  it('reads inbox conversations scoped to the requesting branch', async () => {
    await persistInboundBatch({ channel: 'whatsapp', branchId: 'br-paarl' },
      [{ channel: 'whatsapp', direction: 'in', contactExternalId: '27821234567', providerMessageId: 'wamid.paarl', text: 'paarl msg', contactName: 'Paarl C' }]);
    await persistInboundBatch({ channel: 'whatsapp', branchId: 'br-bredasdorp' },
      [{ channel: 'whatsapp', direction: 'in', contactExternalId: '27825556666', providerMessageId: 'wamid.bredas', text: 'bredas msg', contactName: 'Bredas C' }]);

    const paarl = await listInboxThreads({ branchId: 'br-paarl', isHqAdmin: false });
    const bredas = await listInboxThreads({ branchId: 'br-bredasdorp', isHqAdmin: false });

    const paarlNames = paarl.map((t) => t.customerName);
    expect(paarlNames).toContain('Paarl C');
    expect(paarlNames).not.toContain('Bredas C');
    expect(bredas.map((t) => t.customerName)).toContain('Bredas C');
  });
});


describe.runIf(dbAvailable)('webhook → /api/inbox for a real logged-in user (real Postgres)', () => {
  it('routes a signed WhatsApp webhook to the bound branch and serves it to that branch\'s staff only', async () => {
    const app = createApp();
    // Configure the WhatsApp adapter exactly like app.test.js does.
    process.env.WHATSAPP_ACCESS_TOKEN = 'tok';
    process.env.WHATSAPP_PHONE_NUMBER_ID = '106540352242922';
    process.env.WHATSAPP_VERIFY_TOKEN = 'my-verify-token';
    process.env.WHATSAPP_APP_SECRET = 'my-app-secret';
    process.env.INTERNAL_API_KEY = 'test-internal-key';
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-not-for-production';
    const { _resetAdapters } = await import('../adapters.js');
    _resetAdapters();

    const payload = {
      entry: [{ changes: [{ field: 'messages', value: {
        metadata: { phone_number_id: '106540352242922', display_phone_number: 'display 27211112222' },
        contacts: [{ profile: { name: 'Deon Fourie' }, wa_id: '27821112222' }],
        messages: [{ from: '27821112222', id: 'wamid.e2e1', timestamp: '1749416383', type: 'text', text: { body: 'Hi, brake pads?' } }],
      } }] }],
    };
    const rawBody = JSON.stringify(payload);
    const signature = 'sha256=' + createHmac('sha256', 'my-app-secret').update(rawBody).digest('hex');
    const postRes = await request(app).post('/webhooks/whatsapp')
      .set('Content-Type', 'application/json').set('x-hub-signature-256', signature).send(rawBody);
    expect(postRes.status).toBe(200);

    // Paarl staff sees the routed conversation.
    const paarlLogin = await request(app).post('/api/auth/login')
      .send({ email: 'staff@paarl.midasconnect.demo', password: 'demo1234' });
    expect(paarlLogin.status).toBe(200);
    const paarlCookie = paarlLogin.headers['set-cookie'][0].split(';')[0];
    const paarlInbox = await request(app).get('/api/inbox')
      .set('Cookie', paarlCookie);
    expect(paarlInbox.status).toBe(200);
    const paarlNames = paarlInbox.body.map((t) => t.customerName);
    expect(paarlNames).toContain('Deon Fourie');
    const paarlThread = paarlInbox.body.find((t) => t.customerName === 'Deon Fourie');
    expect(paarlThread.messages.some((m) => m.text === 'Hi, brake pads?')).toBe(true);

    // Exercise the real adapter and API, replacing only the external Graph transport.
    const { getWhatsAppAdapter } = await import('../adapters.js');
    const adapter = getWhatsAppAdapter();
    let sends = 0;
    adapter.fetchImpl = async () => {
      sends++;
      return { ok: true, json: async () => ({ messages: [{ id: 'wamid.accepted' }] }) };
    };
    const snapshot = async () => (await request(app).get('/api/crm').set('Cookie', paarlCookie).expect(200)).body;
    const thread = (await snapshot()).enquiries.find(e => e.thread.some(m => m.providerMessageId === 'wamid.e2e1'));
    const reply = key => request(app).post('/api/send').set('Cookie', paarlCookie).set('Origin', 'http://localhost:5174')
      .send({ id: thread.id, text: 'In stock', key }).expect(200);
    const results = await Promise.all([reply('same-request-0001'), reply('same-request-0001')]);
    expect(results.some(r => r.body.status === 'sent')).toBe(true);
    expect(sends).toBe(1);
    const receipt = async status => {
      const body = JSON.stringify({entry:[{changes:[{field:'messages',value:{
        metadata:{phone_number_id:'106540352242922'},
        statuses:[{id:'wamid.accepted',recipient_id:'27821112222',timestamp:'1749416384',status}]
      }}]}]});
      const sig = createHmac('sha256','my-app-secret').update(body).digest('hex');
      await request(app).post('/webhooks/whatsapp').set('Content-Type','application/json')
        .set('x-hub-signature-256','sha256='+sig).send(body).expect(200);
      return (await snapshot()).enquiries.find(e=>e.id===thread.id).thread.find(m=>m.providerMessageId==='wamid.accepted').status;
    };
    expect(await receipt('delivered')).toBe('delivered');
    expect(await receipt('read')).toBe('read');
    expect(await receipt('sent')).toBe('read');
    adapter.fetchImpl = async () => { throw new Error('offline'); };
    expect((await reply('network-loss-0002')).body.status).toBe('failed');

    // Bredasdorp staff does NOT see Paarl's conversation (RLS).
    const bredasLogin = await request(app).post('/api/auth/login')
      .send({ email: 'staff@bredasdorp.midasconnect.demo', password: 'demo1234' });
    const bredasCookie = bredasLogin.headers['set-cookie'][0].split(';')[0];
    const bredasInbox = await request(app).get('/api/inbox')
      .set('Cookie', bredasCookie);
    expect(bredasInbox.status).toBe(200);
    expect(bredasInbox.body.map((t) => t.customerName)).not.toContain('Deon Fourie');
  });
});
