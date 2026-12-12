// Needs a real Postgres (npm run db:up && npm run db:migrate); skips otherwise.
import { describe, it, expect, afterAll } from 'vitest';
import { saveInbound } from '../db/inbound.js';
import { getPool, withTenantContext, closePool } from '../db/pool.js';

let dbAvailable = false;
try {
  await getPool().query('SELECT 1');
  dbAvailable = true;
} catch { /* no database */ }

const run = `t${Date.now()}`;
const msg = (n, extra) => ({
  id: `${run}-${n}`, channel: 'whatsapp', direction: 'in', accountId: run,
  contactExternalId: '27821112222', text: `message ${n}`, timestamp: new Date().toISOString(), raw: {},
  ...extra,
});
const asBranch = (branchId, sql, params) =>
  withTenantContext({ branchId, isHqAdmin: false }, (db) => db.query(sql, params).then((r) => r.rows));
const asHq = (sql, params) =>
  withTenantContext({ branchId: null, isHqAdmin: true }, (db) => db.query(sql, params).then((r) => r.rows));
const rows = () => asHq('SELECT * FROM messages WHERE id LIKE $1 ORDER BY id', [`${run}-%`]);

describe.runIf(dbAvailable)('saveInbound', () => {
  afterAll(async () => {
    const ids = (await rows()).map((r) => r.enquiry_id).filter(Boolean);
    await asHq('DELETE FROM messages WHERE id LIKE $1', [`${run}-%`]);
    await asHq('DELETE FROM enquiries WHERE id = ANY($1)', [ids]);
    await getPool().query('DELETE FROM channel_accounts WHERE account_id = $1', [run]);
    await closePool();
  });

  it('routes by receiving account, matches the customer, dedupes and re-opens', async () => {
    await getPool().query("INSERT INTO channel_accounts VALUES ('whatsapp', $1, 'br-paarl')", [run]);
    await saveInbound([msg(1)]);
    const [first] = await rows();
    const [enquiry] = await asHq('SELECT * FROM enquiries WHERE id = $1', [first.enquiry_id]);
    expect(enquiry).toMatchObject({ branch_id: 'br-paarl', customer_id: 'cust-paarl-1', status: 'open' });

    await asHq("UPDATE enquiries SET status = 'closed' WHERE id = $1", [enquiry.id]);
    await saveInbound([msg(1), msg(2)]); // msg 1 again = provider retry
    const saved = await rows();
    expect(saved.map((r) => r.enquiry_id)).toEqual([enquiry.id, enquiry.id]);
    expect((await asHq('SELECT status FROM enquiries WHERE id = $1', [enquiry.id]))[0].status).toBe('open');
  });

  it('keeps an unrouted message with no branch and no conversation', async () => {
    await saveInbound([msg(3, { accountId: 'unknown' })]);
    const [row] = await asHq('SELECT * FROM messages WHERE id = $1', [`${run}-3`]);
    expect(row).toMatchObject({ branch_id: null, enquiry_id: null });
  });
});
