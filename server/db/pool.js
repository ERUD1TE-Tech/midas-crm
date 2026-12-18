// server/db/pool.js â€” Postgres connection pool + the tenant-context helper
// that makes RLS actually effective.
//
// RLS policies (schema.sql) key off two session settings, current_setting
// ('app.current_branch_id') and ('app.is_hq_admin'). Postgres session
// settings are connection-scoped, and pg's Pool reuses connections across
// requests â€” so setting them naively (e.g. a bare `SET`) would leak one
// request's tenant context into whichever unrelated request happens to
// reuse that same pooled connection next. SET LOCAL inside an explicit
// transaction is the fix: the setting is scoped to that transaction only
// and is automatically cleared when it commits/rolls back, before the
// connection returns to the pool.

import pg from 'pg';

const { Pool } = pg;

let pool;

export function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL || 'postgres://midas_app:midas@localhost:5432/midas_connect',
    });
  }
  return pool;
}

/**
 * Run `fn(client)` inside a transaction with the tenant context set via
 * SET LOCAL, so every query fn issues is subject to RLS for that tenant â€”
 * and only that tenant, for the lifetime of this one transaction.
 *
 * @param {{ branchId: string|null, isHqAdmin: boolean }} tenant
 * @param {(client: import('pg').PoolClient) => Promise<T>} fn
 * @returns {Promise<T>}
 * @template T
 */
export async function withTenantContext({ branchId, isHqAdmin, actor, operation, audit, sessionUserId }, fn) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE midas_app');
    await client.query("SELECT set_config('app.current_branch_id',$1,true),set_config('app.is_hq_admin',$2,true),set_config('app.session_user_id',$3,true)", [branchId || '', isHqAdmin ? 'true' : 'false', sessionUserId || '']);
    if (isHqAdmin || audit) {
      if (!actor || !operation) throw new Error('HQ audit context required');
      await client.query('INSERT INTO hq_audit(actor,operation,scope) VALUES ($1,$2,$3)', [actor,operation,branchId || null]);
    }
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}



/** Test-only: close the pool so a test run can exit cleanly. */
export async function closePool() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}
