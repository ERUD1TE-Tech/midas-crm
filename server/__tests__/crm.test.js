// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { it, expect, beforeAll, afterAll, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { getPool, withTenantContext } from '../db/pool.js';
import { persistInboundBatch, updateMessageStatus } from '../db/messages.js';
import { createApp } from '../app.js';
import { syncOutlookMailbox } from '../outlook-sync.js';

const send = vi.hoisted(() => vi.fn());
const graph = vi.hoisted(() => vi.fn());
vi.mock('../adapters.js', async (original) => ({
  ...(await original()),
  getEmailAdapter: () => ({ sendMessage: send }),
  getSenderAdapter: (channel, key) => {
    if (channel === 'email' && key === 'support@paarl.midas.co.za') return { sendMessage: send };
    if (channel === 'email' && key === 'support@bredasdorp.midas.co.za') return {
      provider: 'outlook', graph, initialDelta: () => 'initial',
      normalize: item => ({ channel: 'email', direction: 'in', providerMessageId: item.id,
        contactExternalId: 'outlook-buyer@example.org', text: 'Parts enquiry' }),
    };
    return null;
  },
}));
const db = new PGlite({ extensions: { pgcrypto } });
const app = createApp();
const testUsers = { paarl: '00000000-0000-4000-8000-000000000001', midrand: '00000000-0000-4000-8000-000000000002', hq: '00000000-0000-4000-8000-000000000003' };
const token = (branchId) => {
  const sub = branchId === 'br-paarl' ? testUsers.paarl : branchId ? testUsers.midrand : testUsers.hq;
  const sessionId = `test-session-${sub}`;
  return 'Bearer ' + jwt.sign({ sub, jti: sessionId }, 'test');
};
const api = (branch, op, body, actor) =>
  (op
    ? request(app)
        .post('/api/crm/' + op)
        .send(body)
    : request(app).get('/api/crm')
  ).set('Authorization', token(branch, actor));
beforeAll(async () => {
  vi.stubEnv('JWT_SECRET', 'test');
  await db.exec('CREATE ROLE midas_app');
  const schema = readFileSync('server/db/schema.sql', 'utf8');
  await db.exec(schema);
  await db.exec(schema);
  await db.exec(readFileSync('server/db/seed.sql', 'utf8'));
  await db.query(`INSERT INTO users(id,email,password_hash,display_name,role,branch_id) VALUES
    ($1,'staff-a@example.org','x','Staff A','staff','br-paarl'),
    ($2,'staff-b@example.org','x','Staff B','staff','br-midrand'),
    ($3,'hq@example.org','x','HQ','hq_admin',NULL)`, [testUsers.paarl, testUsers.midrand, testUsers.hq]);
  await db.query(`INSERT INTO auth_sessions(id,user_id,branch_id,expires_at) VALUES
    ($4,$1::uuid,'br-paarl',now()+interval '1 day'),
    ($5,$2::uuid,'br-midrand',now()+interval '1 day'),
    ($6,$3::uuid,NULL,now()+interval '1 day')`, [testUsers.paarl, testUsers.midrand, testUsers.hq,
    createHash('sha256').update(`test-session-${testUsers.paarl}`).digest('hex'),
    createHash('sha256').update(`test-session-${testUsers.midrand}`).digest('hex'),
    createHash('sha256').update(`test-session-${testUsers.hq}`).digest('hex')]);
  vi.spyOn(getPool(), 'connect').mockResolvedValue({
    release() {},
    async query(sql, args) {
      const result = await db.query(sql, args);
      return { ...result, rowCount: result.rows.length || result.affectedRows };
    },
  });
}, 60000);
afterAll(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await db.close();
});
const a = 'br-paarl',
  b = 'br-midrand';
it('persists Outlook delta pages and resumes from the checkpoint', async () => {
  graph.mockResolvedValueOnce({ ok: true, json: async () => ({ value: [{ id: 'outlook-one' }], '@odata.nextLink': 'next' }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ value: [], '@odata.deltaLink': 'delta' }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ value: [{ id: 'outlook-one' }], '@odata.deltaLink': 'delta2' }) });
  await syncOutlookMailbox('support@bredasdorp.midas.co.za');
  await syncOutlookMailbox('support@bredasdorp.midas.co.za');
  expect(graph.mock.calls.map(c => c[0])).toEqual(['initial', 'next', 'delta']);
  const { rows } = await withTenantContext({ branchId: 'br-bredasdorp' }, c =>
    c.query("SELECT count(*)::int AS n FROM customer_messages WHERE provider_message_id='outlook-one'"));
  expect(rows[0].n).toBe(1);
});
it('stores attachments and restricts downloads to their branch', async () => {
  await persistInboundBatch({ channel: 'email', branchId: a, providerKey: 'support@paarl.midas.co.za' }, [{
    channel: 'email', direction: 'in', providerMessageId: 'attachment-test', contactExternalId: 'file@example.org',
    text: 'See attached', media: [{ type: 'file', filename: 'invoice.txt', mime: 'text/plain', bytes: Buffer.from('invoice') }],
  }]);
  const snapshot = (await api(a)).body;
  const attachment = snapshot.enquiries.flatMap(e => e.thread).find(m => m.providerMessageId === 'attachment-test').attachments[0];
  expect(attachment.available).toBe(true);
  const url = '/api/attachments/' + attachment.id;
  await request(app).get(url).set('Authorization', token(b)).expect(404);
  const res = await request(app).get(url).set('Authorization', token(a)).expect(200);
  expect(res.body.toString()).toBe('invoice');
});
it('persists a sale across sessions and rejects forged ownership and admin operations', async () => {
  const created = await api(a, 'addEnquiry', {
    customerName: 'Buyer',
    email: 'a@example.org',
    channel: 'email',
    branchId: b,
    role: 'hq_admin',
  }).expect(200);
  const e = created.body.enquiries.find((x) => x.customerName === 'Buyer');
  expect(e.branchId).toBe(a);
  await api(b, 'addNote', { id: e.id, value: 'forged' }).set('X-Midas-Branch', a).expect(404);
  await api(a, 'settings', { autoAck: true }).expect(403);
  await api(a, 'addNote', { id: e.id, value: 'note', author: 'fake' }).expect(200);
  const q = await api(a, 'createQuote', { enquiryId: e.id, lines: [{ qty: 2, unit: 100 }] }).expect(200);
  await api(a, 'convertQuoteToOrder', { id: q.body.quotes[0].id }).expect(200);
  const other = await api(a, null, null, 'another').expect(200);
  expect(other.body.orders[0].total).toBe(230);
  expect(other.body.enquiries.find((x) => x.id === e.id).notes[0].author).toBe(testUsers.paarl);
  expect((await api(b)).body.orders).toHaveLength(0);
  expect((await api(null, null, null, 'hq')).body.orders).toHaveLength(1);
  expect((await db.query('SELECT * FROM hq_audit WHERE actor=$1', [testUsers.hq])).rows.length).toBeGreaterThan(0);
});
it('commits pending, deduplicates provider calls and protects receipts', async () => {
  const created = await api(a, 'addEnquiry', {
    customerName: 'Recipient',
    email: 'hello@example.org',
    channel: 'email',
  });
  const id = created.body.enquiries.find((x) => x.customerName === 'Recipient').id;
  const reply = (key) =>
    request(app)
      .post('/api/send')
      .set('Authorization', token(a))
      .send({ id, text: 'hey', key, to: 'fake' });
  send.mockResolvedValueOnce({ status: 'failed', error: 'Rejected' });
  expect((await reply('1111111111111111')).body.status).toBe('failed');
  expect((await reply('1111111111111111')).body.error).toBe('Rejected');
  expect(send).toHaveBeenCalledTimes(1);
  send.mockResolvedValueOnce({ status: 'sent', providerMessageId: 'receipt' });
  expect((await reply('2222222222222222')).body.status).toBe('sent');
  expect(send.mock.calls[0][0].to).toBe('hello@example.org');
  expect(await updateMessageStatus('receipt', 'read', b, 'email')).toBe(false);
  expect(await updateMessageStatus('receipt', 'read', a, 'email')).toBe(true);
  expect(await updateMessageStatus('receipt', 'sent', a, 'email')).toBe(false);
});

it('checks all tenant tables against real foreign rows, including forced RLS and HQ audit', async () => {
  await db.exec(`
    INSERT INTO users(email,display_name,password_hash,role,branch_id) VALUES ('user@example.org','Agent','x','staff','br-midrand');
    INSERT INTO customer_messages(branch_id,channel,direction,contact_external_id,text)
      VALUES ('br-midrand','email','in','test@example.org','hello');
    INSERT INTO message_attachments(branch_id,message_id,type)
      SELECT branch_id,id,'image' FROM customer_messages WHERE branch_id='br-midrand';
    INSERT INTO message_templates(branch_id,name,body) VALUES ('br-midrand','test','hi');
    INSERT INTO quotes(branch_id,id,customer_id,data)
      SELECT branch_id,'foreign',id,'{}' FROM customers WHERE branch_id='br-midrand' LIMIT 1;
    INSERT INTO quote_lines VALUES('br-midrand','foreign',1,'{}');
    INSERT INTO orders VALUES('br-midrand','foreign','foreign','{}');
    INSERT INTO catalogue VALUES('br-midrand','part','{}');
    INSERT INTO stock VALUES('br-midrand','part',1);
    INSERT INTO settings VALUES('br-midrand','{}');
  `);
  for (const table of [
    'branches',
    'users',
    'auth_sessions',
    'channel_bindings',
    'customers',
    'enquiries',
    'customer_messages',
    'message_attachments',
    'message_templates',
    'quotes',
    'quote_lines',
    'orders',
    'catalogue',
    'stock',
    'settings',
  ]) {
    const col = table === 'branches' ? 'id' : 'branch_id';
    const sql = 'SELECT * FROM ' + table + ' WHERE ' + col + '=$1';
    const hq = await withTenantContext({ isHqAdmin: true, actor: 'auditor', operation: table }, (c) =>
      c.query(sql, [b]),
    );
    expect(hq.rows.length, table).toBeGreaterThan(0);
    expect((await withTenantContext({ branchId: a }, (c) => c.query(sql, [b]))).rows, table).toEqual([]);
    const insert = withTenantContext({branchId:a}, c=>c.query(
      'INSERT INTO '+table+' SELECT * FROM jsonb_populate_record(NULL::'+table+',$1::jsonb)',[JSON.stringify(hq.rows[0])]));
    await expect(insert,table).rejects.toMatchObject({code:'42501'});
    const update = withTenantContext({ branchId: a }, (c) =>
      c.query('UPDATE ' + table + ' SET ' + col + '=$1 WHERE ' + col + '=$1 RETURNING *', [b]),
    );
    if (['users', 'channel_bindings'].includes(table))
      await expect(update).rejects.toMatchObject({ code: '42501' });
    else expect((await update).rows, table).toEqual([]);
    const rls = await db.query(
      'SELECT relrowsecurity,relforcerowsecurity FROM pg_class WHERE relname=$1',
      [table],
    );
    expect(rls.rows[0]).toEqual({ relrowsecurity: true, relforcerowsecurity: true });
  }
  expect((await db.query("SELECT * FROM hq_audit WHERE actor='auditor'")).rows).toHaveLength(15);
  await expect(
    withTenantContext({ branchId: a }, (c) =>
      c.query("INSERT INTO settings VALUES('br-bredasdorp','{}')"),
    ),
  ).rejects.toMatchObject({ code: '42501' });
});

it('re-authenticates with a real password and reloads the saved preferences and inventory', async () => {
  const bcrypt = (await import('bcryptjs')).default;
  const hash = await bcrypt.hash('test-password', 4);
  await db.query(
    "INSERT INTO users(email,display_name,password_hash,role,branch_id) VALUES('staff@example.org','Rep',$1,'staff',$2)",
    [hash, a],
  );
  const login = async () => (await request(app)
    .post('/api/auth/login')
    .send({ email: 'staff@example.org', password: 'test-password' })
    .expect(200));
  const first = await login();
  expect(first.body.token).toBeUndefined();
  const cookie = first.headers['set-cookie'][0].split(';')[0];
  await request(app)
    .post('/api/crm/addEnquiry')
    .set('Cookie', cookie)
    .set('Origin', 'http://localhost:5174')
    .send({ customerName: 'Return customer' })
    .expect(200);
  await api(
    null,
    'catalogue',
    { partNo: 'B1', name: 'Battery', brand: 'Brand', price: 100, stock: 4 },
    'hq',
  )
    .set('X-Midas-Branch', a)
    .expect(200);
  await api(null, 'settings', { dailyDigest: true }, 'hq').set('X-Midas-Branch', a).expect(200);
  const refreshedSession = await login();
  const refreshedCookie = refreshedSession.headers['set-cookie'][0].split(';')[0];
  const refreshed = (await request(app).get('/api/crm').set('Cookie', refreshedCookie).expect(200)).body;
  expect(refreshed.customers.some((c) => c.name === 'Return customer')).toBe(true);
  expect(refreshed.parts[0].stock).toBe(4);
  expect(refreshed.settings[0].data.dailyDigest).toBe(true);
  await request(app).get('/api/crm').set('Cookie', cookie.replace(/=([^;]+)/, '=$1x')).expect(401);
});

it('keeps session tokens out of JavaScript and revokes a logged-out session immediately', async () => {
  const bcrypt = (await import('bcryptjs')).default;
  const hash = await bcrypt.hash('session-password', 4);
  await db.query("INSERT INTO users(email,display_name,password_hash,role,branch_id) VALUES('session@example.org','Session User',$1,'staff',$2)", [hash, a]);
  const login = await request(app).post('/api/auth/login').send({ email: 'session@example.org', password: 'session-password' }).expect(200);
  expect(login.body.token).toBeUndefined();
  expect(login.body.user.email).toBe('session@example.org');
  expect(login.headers['set-cookie'][0]).toMatch(/HttpOnly/i);
  expect(login.headers['set-cookie'][0]).toMatch(/SameSite=Lax/i);
  const cookie = login.headers['set-cookie'][0].split(';')[0];
  await request(app).get('/api/auth/session').set('Cookie', cookie).expect(200);
  await request(app).post('/api/auth/logout').set('Cookie', cookie).set('Origin', 'http://localhost:5174').expect(204);
  await request(app).get('/api/auth/session').set('Cookie', cookie).expect(401);
});

it('blocks cross-origin cookie mutations and disabled accounts immediately', async () => {
  const bcrypt = (await import('bcryptjs')).default;
  const hash = await bcrypt.hash('lifecycle-password', 4);
  const { rows: [user] } = await db.query("INSERT INTO users(email,display_name,password_hash,role,branch_id) VALUES('lifecycle@example.org','Lifecycle User',$1,'staff',$2) RETURNING id", [hash, a]);
  const login = await request(app).post('/api/auth/login').send({ email: 'lifecycle@example.org', password: 'lifecycle-password' }).expect(200);
  const cookie = login.headers['set-cookie'][0].split(';')[0];
  await request(app).post('/api/crm/addEnquiry').set('Cookie', cookie).set('Origin', 'https://attacker.example')
    .send({ customerName: 'Cross-origin attempt' }).expect(403);
  await db.query('UPDATE users SET is_active=false WHERE id=$1', [user.id]);
  await request(app).get('/api/auth/session').set('Cookie', cookie).expect(401);
});

it('does not claim a send for missing addresses, exceptions, or provider responses without evidence', async () => {
  const create = async (email) =>
    (await api(a, 'addEnquiry', { customerName: 'No confirmation', channel: 'email', email })).body
      .enquiries[0].id;
  const attempt = (id) =>
    request(app)
      .post('/api/send')
      .set('Authorization', token(a))
      .send({ id, key: crypto.randomUUID(), text: 'message' });
  send.mockClear();
  expect((await attempt(await create(null))).body.status).toBe('failed');
  expect(send).not.toHaveBeenCalled();
  const id = await create('test@example.org');
  let pending;
  send.mockImplementationOnce(async () => {
    pending = (await db.query('SELECT status FROM customer_messages WHERE enquiry_id=$1', [id])).rows[0]
      .status;
    throw new Error('offline');
  });
  expect((await attempt(id)).body.status).toBe('pending');
  expect(pending).toBe('pending');
  send.mockResolvedValueOnce({ status: 'sent' });
  expect((await attempt(id)).body.status).toBe('pending');
});

it('requires an HQ review before resolving an old pending send', async () => {
  const created = await api(a, 'addEnquiry', { customerName: 'Review', email: 'review@example.org', channel: 'email' });
  const id = created.body.enquiries.find(e => e.customerName === 'Review').id;
  send.mockResolvedValueOnce({ status: 'pending', error: 'unconfirmed' });
  const pending = (await request(app).post('/api/send').set('Authorization', token(a))
    .send({ id, text: 'Hello', key: crypto.randomUUID() }).expect(200)).body;
  const review = (branch, status, actor) => api(branch, 'reconcileMessage', {
    id: pending.id, value: { status, providerMessageId: 'confirmed-receipt' },
  }, actor);
  await review(a, 'sent').expect(403);
  await review(null, 'sent', 'hq').set('X-Midas-Branch', a).expect(409);
  await db.query("UPDATE customer_messages SET created_at=now()-interval '2 minutes' WHERE id=$1", [pending.id]);
  await review(null, 'sent', 'hq').set('X-Midas-Branch', a).expect(200);
  expect((await db.query('SELECT status FROM customer_messages WHERE id=$1', [pending.id])).rows[0].status).toBe('sent');
});

it('routes bound inbound messages, rejects unmapped addresses and links history', async () => {
  const ctx = { channel: 'whatsapp', providerKey: '106540352242922' };
  const message = {
    channel: 'whatsapp',
    direction: 'in',
    providerMessageId: 'wamid.test',
    contactExternalId: '27820000000',
    text: 'hello world',
  };
  expect(
    (await persistInboundBatch({ ...ctx, providerKey: 'unknown', defaultBranchId: b }, [message]))[0]
      .status,
  ).toBe('no-branch');
  expect((await persistInboundBatch(ctx, [message]))[0].inserted).toBe(true);
  expect((await persistInboundBatch(ctx, [message]))[0].status).toBe('duplicate');
  const contains = (e) => e.thread.some((m) => m.providerMessageId === message.providerMessageId);
  expect((await api(a)).body.enquiries.some(contains)).toBe(true);
  expect((await api(b)).body.enquiries.some(contains)).toBe(false);
});
