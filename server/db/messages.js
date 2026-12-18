// server/db/messages.js — persistence for the inbox: webhook messages,
// outbound sends, status updates and the tenant-scoped read path the
// frontend Inbox uses. Replaces the in-memory `receivedMessages` array in
// server/app.js as the durable store: rows survive restarts, dedupe Meta's
// webhook retries, and RLS scopes every conversation to its branch.
//
// A note on RLS: the webhook/branch-routing path has no logged-in user, but
// every row this module writes is tenant-scoped. It therefore does its work
// inside withTenantContext({ branchId, isHqAdmin:false }) — the service, not
// an attacker, chooses the branch, and it is derived from channel_bindings /
// the authenticated caller's tenant, never from unauthenticated input.

import { withTenantContext } from './pool.js';

// ---------------------------------------------------------------------------
// Channel binding -> branch routing
// ---------------------------------------------------------------------------

/**
 * Resolve which branch owns a provider receive-address. Returns null when no
 * binding exists (the webhook should then be skipped/flagged rather than
 * guessed). providerKey is e.g. a phone_number_id, display_phone_number,
 * SendGrid `to` address, page/ig id.
 * @param {string} channel
 * @param {string} providerKey
 * @returns {Promise<string|null>} branch_id
 */
export async function resolveBranchForChannel(channel, providerKey) {
  if (!providerKey) return null;
  return withTenantContext({}, async client => {
  await client.query("SELECT set_config('app.provider_key',$1,true),set_config('app.channel',$2,true)",[providerKey,channel]);
  const { rows } = await client.query(
    'SELECT branch_id FROM channel_bindings WHERE channel = $1 AND provider_key = $2 LIMIT 1',
    [channel, providerKey],
  );
  return rows[0]?.branch_id ?? null;
  });
}

// ---------------------------------------------------------------------------
// Contact matching
// ---------------------------------------------------------------------------

/** Normalize a phone into a comparable digit string (SA local -> E.164-ish). */
export function normalizePhone(phone) {
  if (!phone) return '';
  let digits = String(phone).replace(/[^0-9]/g, '');
  if (digits.length === 10 && digits.startsWith('0')) digits = '27' + digits.slice(1);
  return digits;
}

/**
 * Match a customer by email or normalized phone, or create a new customer row
 * in the branch when none matches.
 * @param {import('pg').PoolClient} client
 * @param {string} branchId
 * @param {{ name?: string, email?: string, phone?: string }} candidate
 * @returns {Promise<{ id: string, name: string | null }>}
 */
export async function matchOrCreateCustomer(client, branchId, { name, email, phone }) {
  const emailMatch = email ? String(email).toLowerCase().trim() : null;
  const phoneDigits = normalizePhone(phone);

  if (emailMatch) {
    const r = await client.query('SELECT id, name FROM customers WHERE LOWER(email) = $1', [emailMatch]);
    if (r.rows[0]) return { id: r.rows[0].id, name: r.rows[0].name };
  }
  if (phoneDigits) {
    const r = await client.query(
      `SELECT id, name FROM customers
       WHERE phone IS NOT NULL AND regexp_replace(phone, '[^0-9]', '', 'g') = $1
       LIMIT 1`,
      [phoneDigits],
    );
    if (r.rows[0]) return { id: r.rows[0].id, name: r.rows[0].name };
  }

  const id = `cust-${cryptoRandomId()}`;
  const displayName = name
    || (emailMatch ? emailMatch.split('@')[0] : '')
    || (phoneDigits ? `+${phoneDigits}` : 'Unknown');
  const { rows } = await client.query(
    `INSERT INTO customers (id, branch_id, name, email, phone)
     VALUES ($1, $2, $3, $4, $5) RETURNING id, name`,
    [id, branchId, displayName, email || null, phone || null],
  );
  return { id: rows[0].id, name: rows[0].name };
}

function cryptoRandomId() {
  return Math.random().toString(36).slice(2, 8) + Date.now().toString(36);
}

// ---------------------------------------------------------------------------
// Inbound persistence (webhooks)
// ---------------------------------------------------------------------------

/**
 * Extract the normalized media/attachment list from a NormalizedMessage, if
 * the adapter produced one (see the connector normalize modules). Accepts an
 * optional `media` array on the message.
 * @param {object} msg
 * @returns {Array<{type:string,mime?:string,url?:string,filename?:string,caption?:string}>}
 */
function extractMedia(msg) {
  if (Array.isArray(msg.media)) return msg.media;
  if (msg.media && typeof msg.media === 'object') return [msg.media];
  return [];
}

/**
 * Persist one inbound (received) message, deduped by provider_message_id.
 * Creates the customer on first message from an unknown sender. Runs inside
 * the resolved branch's tenant context so RLS permits the write.
 * @param {{ channel:string, branchId:string, providerKey?:string,
 *   defaultBranchId?:string }} ctx - routing context
 * @param {object} msg - a normalized inbound message
 * @returns {Promise<{ inserted:boolean, status:string }>}
 */
export async function persistInboundMessage(ctx, msg) {
  const branchId = ctx.branchId || ctx.defaultBranchId || null;
  if (!branchId) return { inserted: false, status: 'no-branch' };


  return withTenantContext({ branchId, isHqAdmin: false }, async (client) => {
    // Dedup: same provider message id already stored in this branch.
    if (msg.providerMessageId) {
      const existing = await client.query(
        'SELECT 1 FROM customer_messages WHERE provider_message_id = $1', [msg.providerMessageId],
      );
      if (existing.rows[0]) return { inserted: false, status: 'duplicate' };
    }

    const customer = msg.contactExternalId
      ? await matchOrCreateCustomer(client, branchId, {
          name: msg.contactName || null,
          email: msg.channel === 'email' ? msg.contactExternalId : null,
          phone: msg.channel === 'whatsapp' ? msg.contactExternalId : null,
        })
      : null;

    const { rows } = await client.query(
      `INSERT INTO customer_messages
         (branch_id, provider_message_id, channel, direction, status,
          contact_external_id, customer_id, contact_name, text, media,
          provider_timestamp, source_provider_key, created_at)
       VALUES ($1,$2,$3,'in','received',$4,$5,$6,$7,$8,$9::text,$10,COALESCE(($9::text)::timestamptz,now()))
       ON CONFLICT (provider_message_id) WHERE provider_message_id IS NOT NULL DO NOTHING
       RETURNING id,enquiry_id`,
      [
        branchId, msg.providerMessageId || null, msg.channel,
        msg.contactExternalId || null, customer?.id || null, customer?.name || msg.contactName || null,
        msg.text || '', mediaJson(msg), msg.timestamp || null, ctx.providerKey || null,
      ],
    );
    if (!rows[0]) return { inserted: false, status: 'duplicate' };
    const messageId = rows[0].id;
    if (msg.subject && rows[0].enquiry_id) {
      await client.query('UPDATE enquiries SET subject=$1 WHERE id=$2', [String(msg.subject).slice(0, 500), rows[0].enquiry_id]);
    }

    for (const att of extractMedia(msg)) {
      await client.query(
        `INSERT INTO message_attachments (message_id, branch_id, type, mime, url, filename, caption, content)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [messageId, branchId, att.type || 'file', att.mime || null, att.url || null, att.filename || null, att.caption || null, att.bytes || null],
      );
    }

    return { inserted: true, status: 'received' };
  });
}

/**
 * Persist a batch of normalized inbound messages, one branch route applied to
 * the whole batch (a single webhook call belongs to one receiving address).
 * Returns the per-message outcome so callers can log skips (dedup / no branch).
 * @param {{ channel:string, branchId?:string, providerKey?:string, defaultBranchId?:string }} ctx
 * @param {Array<object>} normalized
 * @returns {Promise<Array<{ direction:string, inserted:boolean, status:string }>>}
 */
export async function persistInboundBatch(ctx, normalized) {
  const branchId = ctx.branchId
    || (ctx.providerKey ? await resolveBranchForChannel(ctx.channel, ctx.providerKey) : null)
    || null;
  if(!branchId) return normalized.map(()=>({inserted:false,status:'no-branch'}));
  const results = [];
  for (const msg of normalized) {
    if (msg.direction === 'in') {
      results.push(await persistInboundMessage({ ...ctx, branchId }, msg));
    } else {
      // Status callbacks arrive in the same batch (direction 'out'); update,
      // don't insert.
      results.push(await updateMessageStatus(msg.providerMessageId, msg.status, branchId, msg.channel, msg.raw?.errors?.[0]?.title));
    }
  }
  return results;
}

function mediaJson(msg) {
  const arr = extractMedia(msg).map(({ bytes, ...metadata }) => metadata);
  return arr.length ? JSON.stringify(arr) : null;
}

// ---------------------------------------------------------------------------
// Status updates + outbound persistence
// ---------------------------------------------------------------------------

const VALID_STATUSES = new Set(['received', 'sent', 'delivered', 'read', 'failed']);

/**
 * Idempotently set a message's provider status (sent/delivered/read/failed),
 * keyed by provider_message_id. Status callbacks arrive possibly out of order
 * and repeatedly — the row is updated, never duplicated. Returns false when
 * the message isn't found.
 * @param {string} providerMessageId
 * @param {string} status
 * @param {string|null} branchId
 * @returns {Promise<boolean>}
 */
export async function updateMessageStatus(providerMessageId, status, branchId = null, channel = null, error = null) {
  if (!providerMessageId || !VALID_STATUSES.has(status)) return false;
  if (!branchId || status === 'received') return false;
  const tenant = { branchId };
  return withTenantContext(tenant, async (client) => {
    const { rowCount } = await client.query(
      `UPDATE customer_messages SET status = $1, error=CASE WHEN $1='failed' THEN coalesce($4,'Provider reported failure') ELSE NULL END, updated_at = now()
       WHERE provider_message_id = $2 AND direction = 'out'
       AND ($3::text IS NULL OR channel=$3)
       AND (status='sent' OR (status='delivered' AND $1='read'))`,
      [status, providerMessageId, channel,error],
    );
    return rowCount > 0;
  });
}

/**
 * Persist an outbound send once the provider accepts it (or reports failure),
 * so the Inbox shows the reply with a live status.
 * @param {{ branchId:string, channel:string, to:string, text:string,
 *   providerMessageId?:string|null, status?:string }} send
 * @returns {Promise<boolean>}
 */
export async function persistOutboundMessage({ branchId, channel, to, text, providerMessageId, status = 'sent' }) {
  if (!branchId) return false;
  return withTenantContext({ branchId, isHqAdmin: false }, async (client) => {
    const customer = to ? await matchOrCreateCustomer(client, branchId, {
      name: null,
      email: channel === 'email' ? to : null,
      phone: channel === 'whatsapp' ? to : null,
    }) : null;

    // Same provider_message_id arriving from the send response is the row we
    // will later get status callbacks for; insert idempotently (the unique
    // index on provider_message_id is PARTIAL, so ON CONFLICT arbitration
    // can't target it — check-then-insert instead).
    if (providerMessageId) {
      const existing = await client.query(
        'SELECT 1 FROM customer_messages WHERE provider_message_id = $1', [providerMessageId]);
      if (existing.rows[0]) return true;
    }
    await client.query(
      `INSERT INTO customer_messages
         (branch_id, provider_message_id, channel, direction, status,
          contact_external_id, customer_id, contact_name, text, provider_timestamp)
       VALUES ($1,$2,$3,'out',$4,$5,$6,$7,$8,$9)`,
      [
        branchId, providerMessageId || null, channel, status,
        to || null, customer?.id || null, customer?.name || null, text,
        new Date().toISOString(),
      ],
    );
    return true;
  });
}

// ---------------------------------------------------------------------------
// Read path for the Inbox
// ---------------------------------------------------------------------------

const INBOX_SELECT = `
  SELECT id, branch_id, provider_message_id, channel, direction, status,
         contact_external_id, customer_id, contact_name, text, media,
         created_at
  FROM customer_messages`;

/**
 * Conversations for the Inbox, newest first, RLS-scoped to the requesting
 * tenant. hq_admin with branchId null gets the network rollup. Each row maps a
 * conversation (thread) keyed by customer_id-contact — loaded separately so
 * the UI can group messages (see getInboxThreads).
 * @typedef {Object} InboxThread
 * @property {string} contactExternalId
 * @property {string|null} customerId
 * @property {string|null} customerName
 * @property {string} lastChannel
 * @property {string} lastText
 * @property {string} lastDirection
 * @property {string} lastStatus
 * @property {string} lastAt
 * @property {string[]} channels
 * @property {number} unread
 */
export async function listInboxThreads({ branchId, isHqAdmin, actor }, { limit = 200 } = {}) {
  return withTenantContext({ branchId, isHqAdmin, actor, operation:"inbox" }, async (client) => {
    const { rows } = await client.query(
      `WITH ranked AS (
         SELECT m.*, ROW_NUMBER() OVER (
           PARTITION BY m.customer_id
           ORDER BY m.created_at DESC
         ) AS rn
         FROM customer_messages m
       )
       SELECT r.customer_id, r.contact_name,
              COALESCE(r.customer_id, r.contact_external_id) AS thread_key,
              r.contact_external_id
       FROM ranked r
       WHERE r.rn = 1
       ORDER BY r.created_at DESC
       LIMIT $1`,
      [limit],
    );

    // Expand each thread to the visible message fields (text, channel, status,
    // lastAt) + counts via a second pass keeping the query small.
    const threads = await Promise.all(rows.map(async (row) => {
      const key = row.thread_key;
      const msgs = await client.query(
        `${INBOX_SELECT} WHERE customer_id = $1 OR (customer_id IS NULL AND contact_external_id = $2)
         ORDER BY created_at ASC LIMIT 500`,
        [row.customer_id, row.contact_external_id],
      );
      const unreadQ = await client.query(
        `SELECT count(*)::int AS c FROM customer_messages
         WHERE (customer_id = $1 OR (customer_id IS NULL AND contact_external_id = $2))
           AND direction = 'in' AND status = 'received'`,
        [row.customer_id, row.contact_external_id],
      );
      const channels = [...new Set(msgs.rows.map((m) => m.channel))];
      const last = msgs.rows[msgs.rows.length - 1];
      return {
        contactExternalId: row.contact_external_id,
        customerId: row.customer_id,
        customerName: row.contact_name,
        channel: last?.channel || channels[0] || null,
        lastText: last?.text || '',
        lastDirection: last?.direction || 'in',
        lastStatus: last?.status || 'received',
        lastAt: last?.created_at || null,
        channels,
        unread: unreadQ.rows[0]?.c ?? 0,
        messages: msgs.rows.map((m) => ({
          id: m.id, providerMessageId: m.provider_message_id, channel: m.channel,
          direction: m.direction, status: m.status, text: m.text, media: m.media,
          at: m.created_at,
        })),
      };
    }));
    return threads;
  });
}

/** Approved message templates for a branch (for the 24h-window template picker). */
export async function listTemplates(branchId, isHqAdmin = false, actor) {
  return withTenantContext({ branchId, isHqAdmin, actor, operation:"templates" }, async (client) => {
    const { rows } = await client.query(
      `SELECT name, language, category, body FROM message_templates
       WHERE status = 'APPROVED' ORDER BY name`,
    );
    return rows;
  });
}

/**
 * When was the last customer-sent (inbound) message for a contact? Used for
 * the WhatsApp 24-hour window check.
 * @returns {Promise<string|null>} ISO timestamp or null (never messaged/customer unknown).
 */
export async function getLastContactMessageAt({ branchId, contactExternalId }) {
  if (!contactExternalId) return null;
  return withTenantContext({ branchId, isHqAdmin: false }, async (client) => {
    const { rows } = await client.query(
      `SELECT max(created_at)::text AS at FROM customer_messages
       WHERE contact_external_id = $1 AND direction = 'in'`,
      [contactExternalId],
    );
    return rows[0]?.at || null;
  });
}
