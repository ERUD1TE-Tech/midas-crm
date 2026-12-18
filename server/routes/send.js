import { normalizePhone } from '../db/messages.js';
import { getSenderAdapter } from '../adapters.js';

// Commit the reservation before any provider call. A replay can only read it.
export async function sendReply(run, branch, body, check) {
  const { id, text, key } = body || {};
  check(
    typeof id === 'string' &&
      typeof text === 'string' &&
      text.trim() &&
      text.length <= 8000 &&
      typeof key === 'string' &&
      /^[a-zA-Z0-9-]{16,100}$/.test(key),
  );
  const reservation = await run(async (c) => {
    const {
      rows: [e],
    } = await c.query(
      `SELECT e.*,c.email,c.phone,m.contact_external_id,m.source_provider_key,m.created_at AS inbound
      FROM enquiries e LEFT JOIN customers c ON c.id=e.customer_id
      LEFT JOIN LATERAL (SELECT * FROM customer_messages WHERE enquiry_id=e.id AND direction='in'
        AND provider_message_id IS NOT NULL AND channel=e.channel ORDER BY created_at DESC LIMIT 1) m ON true
      WHERE e.id=$1`,
      [id],
    );
    check(e, 404);
    const channel = e.channel;
    const { rows: bindings } = await c.query(
      'SELECT provider_key FROM channel_bindings WHERE branch_id=$1 AND channel=$2', [branch, channel],
    );
    const senderKey = e.source_provider_key
      ? bindings.find(b => b.provider_key === e.source_provider_key)?.provider_key
      : bindings.length === 1 ? bindings[0].provider_key : null;
    const to =
      channel === 'email'
        ? e.contact_external_id || e.email
        : channel === 'whatsapp'
          ? normalizePhone(e.contact_external_id || e.phone)
          : e.contact_external_id;
    const {
      rows: [created],
    } = await c.query(
      `INSERT INTO customer_messages
      (branch_id,enquiry_id,customer_id,channel,direction,status,contact_external_id,text,request_key,source_provider_key)
      VALUES($1,$2,$3,$4,'out','pending',$5,$6,$7,$8) ON CONFLICT(branch_id,request_key) DO NOTHING RETURNING id`,
      [branch, id, e.customer_id, channel, to, text, key, senderKey],
    );
    if (!created) {
      const {
        rows: [prior],
      } = await c.query('SELECT * FROM customer_messages WHERE request_key=$1', [key]);
      check(prior.enquiry_id === id && prior.text === text, 409);
      return { prior };
    }
    return { channel, to, e, senderKey, messageId: created.id };
  });
  if (reservation.prior) return reservation.prior;
  const { channel, to, e, senderKey, messageId } = reservation;
  let result;
  try {
    const adapter = getSenderAdapter(channel, senderKey);
    if (!adapter) result = { error: 'No configured sender for this branch and channel' };
    else if (
      !to ||
      !(
        channel === 'email'
          ? /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/
          : channel === 'whatsapp'
            ? /^\d{8,15}$/
            : /^\d+$/
      ).test(to)
    )
      result = { error: 'Missing or invalid recipient' };
    else if (channel === 'whatsapp' && (!e.inbound || Date.now() - new Date(e.inbound) >= 86400000))
      result = { error: 'WhatsApp window closed' };
    else result = await adapter.sendMessage({ to, text, subject: e.subject || 'MIDAS enquiry' });
  } catch {
    result = { status: 'pending', error: 'Provider acceptance unconfirmed' };
  }
  const sent = result?.status === 'sent' && !!result.providerMessageId;
  const uncertain = result?.status === 'pending' || /^network error:/i.test(result?.error || '') ||
    (result?.status === 'sent' && !result.providerMessageId);
  return run(
    async (c) =>
      (
        await c.query(
          `UPDATE customer_messages SET status=$1,provider_message_id=$2,
    error=$3,updated_at=now() WHERE id=$4 RETURNING *`,
          [
            sent ? 'sent' : uncertain ? 'pending' : 'failed',
            result?.providerMessageId || null,
            sent ? null : result?.error || 'Provider acceptance unconfirmed',
            messageId,
          ],
        )
      ).rows[0],
  );
}
