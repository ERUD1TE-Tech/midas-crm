import { getPool } from './db/pool.js';

// Validate infrastructure independently of optional client connector settings.
export function validateProductionEnvironment(env = process.env) {
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL is required in production');
  if (!env.JWT_SECRET || Buffer.byteLength(env.JWT_SECRET) < 32)
    throw new Error('JWT_SECRET must contain at least 32 bytes in production');
  let url;
  try { url = new URL(env.DATABASE_URL); } catch { throw new Error('Invalid DATABASE_URL'); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('Invalid DATABASE_URL protocol');
}

export async function checkDatabaseReadiness() {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE midas_app');
    const { rows: [identity] } = await client.query(`
      SELECT current_user AS effective_user, session_user AS connection_user,
             r.rolsuper, r.rolbypassrls
      FROM pg_roles r WHERE r.rolname = session_user
    `);
    if (!identity || identity.effective_user !== 'midas_app' || identity.connection_user !== 'midas_app'
      || identity.rolsuper || identity.rolbypassrls)
      throw new Error('Application must connect directly as the restricted midas_app role');
    const { rows } = await client.query(`SELECT c.relname,c.relrowsecurity,c.relforcerowsecurity
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname=current_schema() AND c.relname=ANY($1::text[])`,
      [[
        'branches', 'users', 'auth_sessions', 'channel_bindings', 'customers', 'enquiries', 'customer_messages',
        'message_attachments', 'message_templates', 'quotes', 'quote_lines', 'orders', 'catalogue',
        'stock', 'settings', 'outlook_sync',
      ]]);
    if (rows.length !== 16 || rows.some(r => !r.relrowsecurity || !r.relforcerowsecurity))
      throw new Error('Required tenant security schema is missing');
  } finally {
    await client.query('ROLLBACK').catch(() => {});
    client.release();
  }
}
