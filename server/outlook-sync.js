import { randomUUID } from 'node:crypto';
import { getOutlookSenders, getSenderAdapter } from './adapters.js';
import { resolveBranchForChannel, persistInboundBatch } from './db/messages.js';
import { withTenantContext } from './db/pool.js';

// The database lease lets multiple server instances share the polling job.
export async function syncOutlookMailbox(key) {
  const adapter = getSenderAdapter('email', key);
  if (adapter?.provider !== 'outlook') return;
  const branchId = await resolveBranchForChannel('email', key);
  if (!branchId) return;
  const lease = randomUUID();
  const run = fn => withTenantContext({ branchId }, fn);
  const claim = await run(c => c.query(`INSERT INTO outlook_sync(branch_id,provider_key,lease_id,lease_until)
    VALUES($1,$2,$3,now()+interval '10 minutes') ON CONFLICT(branch_id,provider_key) DO UPDATE
    SET lease_id=excluded.lease_id,lease_until=excluded.lease_until
    WHERE outlook_sync.lease_until IS NULL OR outlook_sync.lease_until < now()
    RETURNING cursor_url`, [branchId, key, lease]));
  if (!claim.rows[0]) return;
  let cursor = claim.rows[0].cursor_url;
  try {
    for (let page = 0; page < 5; page++) {
      const response = await adapter.graph(cursor || adapter.initialDelta());
      let complete = false;
      if (response.status === 410 && cursor) {
        cursor = null;
      } else {
        if (!response.ok) throw new Error('Graph delta request failed');
        const data = await response.json();
        for (const item of data.value || []) {
          const renewed = await run(c => c.query(`UPDATE outlook_sync SET lease_until=now()+interval '10 minutes'
            WHERE branch_id=$1 AND provider_key=$2 AND lease_id=$3`, [branchId, key, lease]));
          if (!renewed.rowCount) throw new Error('Outlook sync lease lost');
          const message = adapter.normalize(item);
          if (message) {
            if (item.hasAttachments) message.media = await adapter.attachments(item.id);
            await persistInboundBatch({ channel: 'email', branchId, providerKey: key }, [message]);
          }
        }
        cursor = data['@odata.nextLink'] || data['@odata.deltaLink'];
        complete = !data['@odata.nextLink'];
        if (!cursor) throw new Error('Graph delta cursor missing');
      }
      const checkpoint = await run(c => c.query(`UPDATE outlook_sync SET cursor_url=$1,lease_until=now()+interval '10 minutes'
        WHERE branch_id=$2 AND provider_key=$3 AND lease_id=$4`, [cursor, branchId, key, lease]));
      if (!checkpoint.rowCount) throw new Error('Outlook sync lease lost');
      if (complete) break;
    }
  } finally {
    await run(c => c.query('UPDATE outlook_sync SET lease_id=NULL,lease_until=NULL WHERE branch_id=$1 AND provider_key=$2 AND lease_id=$3',
      [branchId, key, lease]));
  }
}

export function startOutlookSync() {
  if (!getOutlookSenders().length) return;
  let busy = false;
  const tick = async () => {
    if (busy) return;
    busy = true;
    try {
      for (const key of getOutlookSenders()) {
        try { await syncOutlookMailbox(key); }
        catch { console.error('[outlook] Mailbox sync failed; retrying next cycle.'); }
      }
    } finally { busy = false; }
  };
  void tick();
  setInterval(tick, 60000).unref();
}
