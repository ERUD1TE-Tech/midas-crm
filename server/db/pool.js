// server/db/pool.js — Postgres connection pool + the tenant-context helper
// that makes RLS actually effective.
//
// RLS policies (schema.sql) key off two session settings, current_setting
// ('app.current_branch_id') and ('app.is_hq_admin'). Postgres session
// settings are connection-scoped, and pg's Pool reuses connections across
// requests — so setting them naively (e.g. a bare `SET`) would leak one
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
 * Throws if the connecting role ignores Row-Level Security, which would let
 * one branch read another's data. See docs/MULTI_TENANCY.md.
 */
export async function assertSafeRole(db = getPool()) {
  const { rows } = await db.query(
    'SELECT rolname FROM pg_roles WHERE rolname = current_user AND (rolsuper OR rolbypassrls)',
  );
  if (rows.length) {
    throw new Error(`Database role "${rows[0].rolname}" bypasses Row-Level Security. Connect as a restricted role (npm run db:migrate creates midas_app).`);
  }
}

/**
 * Run `fn(client)` inside a transaction with the tenant context set via
 * SET LOCAL, so every query fn issues is subject to RLS for that tenant —
 * and only that tenant, for the lifetime of this one transaction.
 *
 * @param {{ branchId: string|null, isHqAdmin: boolean }} tenant
 * @param {(client: import('pg').PoolClient) => Promise<T>} fn
 * @returns {Promise<T>}
 * @template T
 */
export async function withTenantContext({ branchId, isHqAdmin }, fn) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    // Parameterized SET LOCAL isn't supported by Postgres (SET doesn't take
    // query params) — quote_literal-equivalent safety is achieved by only
    // ever passing values we generated ourselves (a UUID/branch-id string
    // from an authenticated JWT claim, never raw user input) and by using
    // pg-format-style manual escaping here since these two values are
    // narrow, known-shape identifiers, not arbitrary text.
    await client.query(`SET LOCAL app.current_branch_id = ${pgLiteral(branchId || '')}`);
    await client.query(`SET LOCAL app.is_hq_admin = ${pgLiteral(isHqAdmin ? 'true' : 'false')}`);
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

function pgLiteral(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

/** Test-only: close the pool so a test run can exit cleanly. */
export async function closePool() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}
