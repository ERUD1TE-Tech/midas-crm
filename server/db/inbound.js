// server/db/inbound.js — saves normalized inbound messages: routes each to a
// branch, matches the customer, and opens or re-opens their conversation.
import { randomUUID } from 'node:crypto';
import { withTenantContext } from './pool.js';

export async function saveInbound(messages) {
  // ponytail: delivery/read callbacks (direction 'out') are dropped until
  // outbound messages are saved and have a row to update.
  for (const msg of messages.filter((m) => m.direction === 'in')) {
    // Network-wide context: the branch is not known until it is looked up.
    await withTenantContext({ branchId: null, isHqAdmin: true }, (db) => saveOne(db, msg));
  }
}

async function saveOne(db, msg) {
  const { channel, contactExternalId: contact } = msg;
  // Serialises messages from one sender, so two arriving together can't
  // create two customers or two conversations.
  await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`${channel}:${contact}`]);

  const route = await db.query(
    'SELECT branch_id FROM channel_accounts WHERE channel = $1 AND account_id = $2',
    [channel, msg.accountId],
  );
  const branchId = route.rows[0]?.branch_id ?? null;

  const inserted = await db.query(
    `INSERT INTO messages (id, branch_id, channel, direction, contact_external_id, account_id, body, status, sent_at, raw)
     VALUES ($1, $2, $3, 'in', $4, $5, $6, 'received', $7, $8)
     ON CONFLICT (id) DO NOTHING`,
    [msg.id, branchId, channel, contact, msg.accountId, msg.text, msg.timestamp, msg.raw],
  );
  if (!inserted.rowCount || !branchId) return; // provider retry, or unrouted

  const existing = await db.query(
    `SELECT id FROM enquiries WHERE branch_id = $1 AND channel = $2 AND contact_external_id = $3
     ORDER BY created_at DESC LIMIT 1`,
    [branchId, channel, contact],
  );
  let enquiryId = existing.rows[0]?.id;
  if (enquiryId) {
    await db.query("UPDATE enquiries SET status = 'open' WHERE id = $1", [enquiryId]);
  } else {
    const customer = await findOrCreateCustomer(db, branchId, msg);
    enquiryId = `enq-${randomUUID()}`;
    await db.query(
      `INSERT INTO enquiries (id, branch_id, customer_id, customer_name, channel, subject, contact_external_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [enquiryId, branchId, customer.id, customer.name, channel, msg.text.slice(0, 80), contact],
    );
  }
  await db.query('UPDATE messages SET enquiry_id = $1 WHERE id = $2', [enquiryId, msg.id]);
}

// Matches within the branch by phone (WhatsApp) or email. Facebook and
// Instagram ids match nothing on a customer record, so they create one.
async function findOrCreateCustomer(db, branchId, { channel, contactExternalId: contact, contactName }) {
  const match = {
    // Stored numbers may be local ("082 ...") while WhatsApp sends "2782...".
    whatsapp: "regexp_replace(regexp_replace(phone, '\\D', '', 'g'), '^0', '27') = $2",
    email: 'lower(email) = lower($2)',
  }[channel];
  if (match) {
    const found = await db.query(`SELECT id, name FROM customers WHERE branch_id = $1 AND ${match} LIMIT 1`, [branchId, contact]);
    if (found.rows[0]) return found.rows[0];
  }
  const customer = { id: `cust-${randomUUID()}`, name: contactName || contact };
  await db.query(
    'INSERT INTO customers (id, branch_id, name, email, phone) VALUES ($1, $2, $3, $4, $5)',
    [customer.id, branchId, customer.name, channel === 'email' ? contact : null, channel === 'whatsapp' ? `+${contact}` : null],
  );
  return customer;
}
