// server/db/migrate.js — applies schema.sql + seed.sql, then seeds demo
// users with real bcrypt hashes (kept out of the raw SQL file — see
// seed.sql's own comment on why a fake-but-real-looking hash still doesn't
// belong hardcoded in source).
//
// Run: node server/db/migrate.js
//
// Connects as the database owner (MIGRATE_DATABASE_URL) and creates the
// restricted midas_app role the server itself connects as (DATABASE_URL).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import bcrypt from 'bcryptjs';
import pg from 'pg';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DEMO_USERS = [
  { email: 'staff@paarl.midasconnect.demo', name: 'Deon (Paarl Staff)', role: 'staff', branchId: 'br-paarl' },
  { email: 'staff@bredasdorp.midasconnect.demo', name: 'Anmari (Bredasdorp Staff)', role: 'staff', branchId: 'br-bredasdorp' },
  { email: 'staff@midrand.midasconnect.demo', name: 'Johan (Midrand Staff)', role: 'staff', branchId: 'br-midrand' },
  { email: 'admin@hq.midasconnect.demo', name: 'HQ Admin', role: 'hq_admin', branchId: null },
];
const DEMO_PASSWORD = 'demo1234';

const OWNER_URL = process.env.MIGRATE_DATABASE_URL || 'postgres://midas:midas@localhost:5432/midas_connect';

async function createAppRole(pool) {
  const password = process.env.APP_DB_PASSWORD;
  if (!password && !['localhost', '127.0.0.1'].includes(new URL(OWNER_URL).hostname)) {
    throw new Error('Set APP_DB_PASSWORD: the default password is for local databases only.');
  }
  const exists = await pool.query("SELECT 1 FROM pg_roles WHERE rolname = 'midas_app'");
  if (!exists.rowCount) {
    // NOBYPASSRLS has to be set at creation (Neon rejects ALTER ROLE for it).
    await pool.query(`CREATE ROLE midas_app LOGIN NOBYPASSRLS PASSWORD ${pg.escapeLiteral(password || 'midas')}`);
  }
  // ponytail: same DML on every table; narrow branches/users to SELECT once the tests stop writing as this role.
  await pool.query('GRANT USAGE ON SCHEMA public TO midas_app');
  await pool.query('GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO midas_app');
}

async function main() {
  const pool = new pg.Pool({ connectionString: OWNER_URL });
  console.log('Applying schema.sql...');
  await pool.query(readFileSync(join(__dirname, 'schema.sql'), 'utf8'));
  console.log('Applying seed.sql...');
  await pool.query(readFileSync(join(__dirname, 'seed.sql'), 'utf8'));

  console.log('Creating restricted app role...');
  await createAppRole(pool);

  console.log('Seeding demo users...');
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  for (const u of DEMO_USERS) {
    await pool.query(
      `INSERT INTO users (email, password_hash, display_name, role, branch_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
      [u.email, passwordHash, u.name, u.role, u.branchId],
    );
  }
  console.log(`Done. Demo login password for all seed accounts: "${DEMO_PASSWORD}"`);
  await pool.end();
}

main().catch((err) => { console.error(err); process.exit(1); });
