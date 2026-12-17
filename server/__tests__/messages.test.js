// server/__tests__/messages.test.js — proves the inbox persistence layer
// (server/db/messages.js) works against a REAL Postgres: branch routing from
// channel_bindings, dedup by provider_message_id, contact matching/creation,
// idempotent status updates, and RLS-scoped reads.
//
// Like tenant.test.js this is gated on a reachable DATABASE_URL and skips
// (not fails) in environments without one — but when you have Postgres up
// (npm run db:up && npm run db:migrate) this is the proof the webhook→DB
// path holds. It uses the restricted midas_app role, never superuser.
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { getPool, closePool, withTenantContext } from '../db/pool.js';

const OWNER_URL = process.env.TEST_OWNER_URL || 'postgres://midas:midas@localhost:5432/midas_connect';

process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgres://midas_app:midas@localhost:5432/midas_connect';
// pool.js is imported via messages.js -> pool.js; point its default away from
// superuser by ensuring the env is set BEFORE first import.
const { persistInboundBatch, persistOutboundMessage, updateMessageStatus, listInboxThreads, normalizePhone } = await import('../db/messages.js');

let dbAvailable = false;
try { await getPool().query('SELECT 1'); dbAvailable = true; } catch { dbAvailable = false; }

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
  if (owner) await owner.end();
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
