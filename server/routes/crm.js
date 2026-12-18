import { randomUUID } from 'node:crypto';
import express from 'express';
import { requireAuth } from '../auth.js';
import { withTenantContext } from '../db/pool.js';
import { sendReply } from './send.js';
import { getSenderAdapter } from '../adapters.js';

function check(ok, status = 400) {
  if (!ok) throw Object.assign(new Error('Invalid operation'), { http: status });
}
const str = (x) => typeof x === 'string' && x.trim() && x.length <= 8000;
const pick = (obj, keys) =>
  Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
const now = () => new Date().toISOString();

async function snapshot(client) {
  const rows = async (sql) => (await client.query(sql)).rows;
  const branches = await rows('SELECT id,name,region FROM branches ORDER BY name');
  const customers = await rows('SELECT id,name,email,phone,branch_id AS "branchId" FROM customers');
  const enquiries = await rows('SELECT * FROM enquiries ORDER BY created_at DESC');
  const attachments = new Map();
  for (const a of await rows('SELECT id,message_id,filename,mime,type,content IS NOT NULL AS available FROM message_attachments')) {
    if (!attachments.has(a.message_id)) attachments.set(a.message_id, []);
    attachments.get(a.message_id).push({ id: a.id, filename: a.filename, mime: a.mime, type: a.type, available: a.available });
  }
  const threads = new Map();
  for (const m of await rows('SELECT * FROM customer_messages ORDER BY created_at,id')) {
    if (!threads.has(m.enquiry_id)) threads.set(m.enquiry_id, []);
    threads
      .get(m.enquiry_id)
      .push({
        id: m.id,
        dir: m.direction === 'in' ? 'inbound' : 'outbound',
        channel: m.channel,
        at: m.created_at,
        text: m.text,
        status: m.status,
        error: m.error,
        providerMessageId: m.provider_message_id,
        media: m.media,
        attachments: attachments.get(m.id) || [],
      });
  }
  const quotes = await rows(`SELECT q.*, ARRAY(SELECT l.data FROM quote_lines l WHERE
    (l.branch_id,l.quote_id)=(q.branch_id,q.id) ORDER BY position) AS lines FROM quotes q`);
  const orders = await rows('SELECT * FROM orders');
  const catalogue = await rows(
    'SELECT c.*,coalesce(s.qty,0) AS qty FROM catalogue c LEFT JOIN stock s ON s.branch_id=c.branch_id AND s.part_id=c.id',
  );
  const settings = await rows('SELECT * FROM settings');
  const bindings = await rows('SELECT channel,provider_key FROM channel_bindings');
  const channelStatus = Object.fromEntries(['whatsapp','facebook','instagram','email'].map(channel => {
    const accounts = bindings.filter(b => b.channel === channel);
    return [channel, {
      bound: accounts.length,
      configured: accounts.filter(b => !!getSenderAdapter(channel, b.provider_key)).length,
    }];
  }));
  const doc = (r) => ({ ...r.data, id: r.id, branchId: r.branch_id });
  const agents = (await rows("SELECT display_name FROM users WHERE role='staff'")).map(
    (r) => r.display_name,
  );
  return {
    agents,
    channelStatus,
    branches,
    customers,
    settings,
    parts: catalogue.map((r) => ({
      ...doc(r),
      stock: r.qty,
      stockStatus: r.qty > 5 ? 'in' : r.qty ? 'low' : 'out',
    })),
    quotes: quotes.map((r) => ({
      ...doc(r),
      lines: r.lines,
      customerId: r.customer_id,
      enquiryId: r.enquiry_id,
    })),
    orders: orders.map(doc),
    enquiries: enquiries.map((e) => {
      const thread = threads.get(e.id) || [];
      return {
        stage: 'new',
        vehicle: {},
        tags: [],
        notes: [],
        estValue: 0,
        priority: 'normal',
        avatarColor: '#F5631E',
        initials: e.customer_name.slice(0, 2).toUpperCase(),
        ...e.details,
        id: e.id,
        branchId: e.branch_id,
        customerId: e.customer_id,
        customerName: e.customer_name,
        channel: e.channel,
        subject: e.subject || '',
        status: e.status,
        receivedAt: e.created_at,
        lastActivity: thread.at(-1)?.at || e.created_at,
        thread,
      };
    }),
  };
}

async function mutate(c, branch, actor, op, d) {
  const one = async (sql, args) => {
    const { rows } = await c.query(sql, args);
    check(rows.length, 404);
    return rows[0];
  };
  const id = randomUUID();
  if (op === 'reconcileMessage') {
    const { status, providerMessageId } = d.value || {};
    check(['sent', 'failed'].includes(status));
    check(status !== 'sent' || (str(providerMessageId) && providerMessageId.length <= 200));
    const message = await one('SELECT id,status,created_at FROM customer_messages WHERE id=$1 AND direction=\'out\' FOR UPDATE', [d.id]);
    check(message.status === 'pending' && Date.now() - new Date(message.created_at).getTime() >= 60000, 409);
    await c.query(`UPDATE customer_messages SET status=$1,provider_message_id=$2,error=$3,updated_at=now() WHERE id=$4`,
      [status, status === 'sent' ? providerMessageId : null, status === 'failed' ? 'Confirmed not sent by administrator' : null, d.id]);
  } else if (op === 'customer' || op === 'addEnquiry') {
    let customer;
    if (d.customerId) customer = await one('SELECT * FROM customers WHERE id=$1', [d.customerId]);
    else {
      check(str(d.customerName));
      customer = await one(
        'INSERT INTO customers(branch_id,id,name,email,phone) VALUES($1,$2,$3,$4,$5) RETURNING *',
        [branch, randomUUID(), d.customerName, d.email || null, d.phone || null],
      );
    }
    if (op === 'customer') return;
    check(!d.tags || (Array.isArray(d.tags) && d.tags.every(str)));
    check(!d.vehicle || typeof d.vehicle === 'object');
    const channel = d.channel || 'counter';
    check(
      ['counter', 'whatsapp', 'instagram', 'facebook', 'email', 'webchat', 'tiktok', 'phone'].includes(
        channel,
      ),
    );
    await c.query(
      `INSERT INTO enquiries(branch_id,id,customer_id,customer_name,channel,subject,details)
      VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [
        branch,
        id,
        customer.id,
        customer.name,
        channel,
        d.subject || 'New enquiry',
        {
          ...pick(d, ['vehicle', 'priority', 'tags', 'channelDetail']),
          ref: 'ENQ-' + id.slice(0, 8),
          estValue: Number(d.estValue) || 0,
          unread: true,
        },
      ],
    );
    if (str(d.message))
      await c.query(
        `INSERT INTO customer_messages(branch_id,enquiry_id,customer_id,channel,direction,text)
      VALUES($1,$2,$3,$4,'in',$5)`,
        [branch, id, customer.id, channel, d.message],
      );
  } else if (op === 'createQuote') {
    const e =
      d.enquiryId && (await one('SELECT * FROM enquiries WHERE id=$1 FOR UPDATE', [d.enquiryId]));
    const customer = await one('SELECT * FROM customers WHERE id=$1', [e?.customer_id || d.customerId]);
    check(Array.isArray(d.lines));
    await c.query('INSERT INTO quotes VALUES ($1,$2,$3,$4,$5)', [
      branch,
      id,
      customer.id,
      e?.id || null,
      {
        customerName: customer.name,
        vehicle: d.vehicle || '',
        status: 'draft',
        createdAt: now(),
        vat: true,
        validUntil: new Date(Date.now() + 12096e5).toISOString().slice(0, 10),
      },
    ]);
    for (const [i, l] of d.lines.entries()) {
      check(Number.isSafeInteger(l.qty) && l.qty > 0 && Number.isFinite(l.unit) && l.unit >= 0);
      await c.query('INSERT INTO quote_lines VALUES($1,$2,$3,$4)', [
        branch,
        id,
        i,
        pick(l, ['partNo', 'desc', 'qty', 'unit']),
      ]);
    }
    if (e) await mutate(c, branch, actor, 'moveEnquiry', { id: e.id, value: 'quoting' });
  } else if (op === 'convertQuoteToOrder' || op === 'setQuoteStatus') {
    const q = await one('SELECT * FROM quotes WHERE id=$1 FOR UPDATE', [d.id]);
    const convert = op === 'convertQuoteToOrder';
    const status = convert ? 'accepted' : d.value;
    check(['accepted', 'sent', 'declined', 'expired'].includes(status));
    if (convert) {
      const sums = await one(
        `SELECT sum((data->>'qty')::int)::int AS units,
        round(sum((data->>'qty')::numeric*(data->>'unit')::numeric)*1.15,2)::float AS total
        FROM quote_lines WHERE quote_id=$1`,
        [q.id],
      );
      check(sums.units > 0);
      await c.query(
        'INSERT INTO orders VALUES($1,$2,$3,$4) ON CONFLICT(branch_id,quote_id) DO NOTHING',
        [
          branch,
          id,
          q.id,
          {
            quoteId: q.id,
            customerId: q.customer_id,
            customerName: q.data.customerName,
            vehicle: q.data.vehicle,
            status: 'confirmed',
            placedAt: now(),
            fulfilment: 'collect',
            lines: sums.units,
            total: sums.total,
            backorder: false,
            eta: new Date(Date.now() + 864e5).toISOString().slice(0, 10),
          },
        ],
      );
      if (q.enquiry_id)
        await mutate(c, branch, actor, 'moveEnquiry', { id: q.enquiry_id, value: 'won' });
    }
    await c.query('UPDATE quotes SET data=data||$1::jsonb WHERE id=$2', [{ status }, q.id]);
  } else if (op === 'advanceOrder') {
    const order = await one('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [d.id]);
    const flow = ['confirmed', 'allocated', 'picking', 'delivered'];
    const status = flow[flow.indexOf(order.data.status) + 1];
    check(status);
    await c.query('UPDATE orders SET data=data||$1::jsonb WHERE id=$2', [{ status }, d.id]);
  } else if (op === 'settings') {
    const prefs = pick(d, ['autoAck', 'autoRoute', 'vatInclusive', 'backorderAlerts', 'dailyDigest']);
    check(Object.values(prefs).every((v) => typeof v === 'boolean'));
    await c.query(
      'INSERT INTO settings VALUES($1,$2) ON CONFLICT(branch_id) DO UPDATE SET data=settings.data||excluded.data',
      [branch, prefs],
    );
  } else if (op === 'catalogue') {
    check(
      str(d.partNo) &&
        str(d.name) &&
        str(d.brand) &&
        Number.isFinite(d.price) &&
        d.price >= 0 &&
        Number.isInteger(d.stock) &&
        d.stock >= 0,
    );
    await c.query(
      'INSERT INTO catalogue VALUES($1,$2,$3) ON CONFLICT(branch_id,id) DO UPDATE SET data=excluded.data',
      [
        branch,
        d.partNo,
        {
          ...pick(d, ['partNo', 'name', 'brand', 'price', 'category', 'fitment', 'image']),
          fitment: d.fitment || 'universal',
        },
      ],
    );
    await c.query(
      'INSERT INTO stock VALUES($1,$2,$3) ON CONFLICT(branch_id,part_id) DO UPDATE SET qty=excluded.qty',
      [branch, d.partNo, d.stock],
    );
  } else if (op === 'branch') {
    check(str(d.name));
    await c.query('UPDATE branches SET name=$1,region=$2 WHERE id=$3', [d.name, d.region, branch]);
  } else {
    const e = await one('SELECT * FROM enquiries WHERE id=$1 FOR UPDATE', [d.id]);
    const patch = { unread: false };
    let status = e.status;
    if (op === 'moveEnquiry' && str(d.value)) patch.stage = d.value;
    else if (op === 'setConversationStatus' && ['open', 'closed', 'pending'].includes(d.value))
      status = d.value;
    else if (op === 'assignEnquiry' && str(d.value)) {
      const agent = await one('SELECT display_name FROM users WHERE branch_id=$1 AND display_name=$2', [
        branch,
        d.value,
      ]);
      patch.assignedTo = agent.display_name;
    } else if (op === 'addNote' && str(d.value))
      patch.notes = [...(e.details.notes || []), { text: d.value, author: actor, at: now() }];
    else check(op === 'markRead');
    await c.query('UPDATE enquiries SET details=details||$1::jsonb,status=$2 WHERE id=$3', [
      patch,
      status,
      e.id,
    ]);
  }
}

export function crmRoutes(app) {
  const router = express.Router();
  router.use(requireAuth, express.json(), (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  router.get('/', handle);
  router.post('/:op', handle);
  app.use('/api/crm', router);
  app.post('/api/send', requireAuth, express.json(), handle);
  app.get('/api/attachments/:id', requireAuth, async (req, res) => {
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) return res.sendStatus(404);
    try {
      const hq = req.user.role === 'hq_admin';
      const { rows } = await withTenantContext(
        { branchId: req.user.branchId, isHqAdmin: hq, actor: req.user.id, operation: 'download attachment' },
        c => c.query('SELECT filename,content FROM message_attachments WHERE id=$1 AND content IS NOT NULL', [req.params.id]),
      );
      if (!rows[0]) return res.sendStatus(404);
      const name = (rows[0].filename || 'attachment').replace(/[\r\n"\\/]/g, '_');
      res.set({ 'Content-Type': 'application/octet-stream', 'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(name)}` });
      res.send(rows[0].content);
    } catch {
      res.sendStatus(500);
    }
  });
  async function handle(req, res) {
    try {
      const { role, id: actor, branchId } = req.user;
      const hq = role === 'hq_admin';
      const op = req.method === 'GET' ? 'snapshot' : req.params.op || 'reply';
      const branch = hq ? req.get('X-Midas-Branch') : branchId;
      if (req.method === 'POST')
        check(
          [
            'customer',
            'addEnquiry',
            'createQuote',
            'setQuoteStatus',
            'convertQuoteToOrder',
            'advanceOrder',
            'markRead',
            'addNote',
            'assignEnquiry',
            'moveEnquiry',
            'setConversationStatus',
            'reply',
            'reconcileMessage',
            'settings',
            'catalogue',
            'branch',
          ].includes(op),
          403,
        );
      if (op !== 'snapshot') check(str(branch), 403);
      if (['catalogue', 'settings', 'branch', 'reconcileMessage'].includes(op)) check(hq, 403);
      const run = (fn) =>
        withTenantContext(
          { branchId: branch, isHqAdmin: hq && !branch, audit: hq, actor, operation: op },
          async (c) => {
            if (branch)
              check((await c.query('SELECT id FROM branches WHERE id=$1', [branch])).rowCount, 403);
            return fn(c);
          },
        );
      if (op === 'reply') return res.json(await sendReply(run, branch, req.body, check));
      const data = await run(async (c) => {
        if (op !== 'snapshot') await mutate(c, branch, actor, op, req.body || {});
        return snapshot(c);
      });
      data.network =
        hq && branch
          ? await withTenantContext(
              { isHqAdmin: true, actor, operation: 'branch selector' },
              async (c) => (await c.query('SELECT id,name,region FROM branches')).rows,
            )
          : data.branches;
      res.json(data);
    } catch (err) {
      res
        .status(err.http || 500)
        .json({ error: err.http ? 'Invalid or unauthorized operation' : 'Database operation failed' });
    }
  }
}
