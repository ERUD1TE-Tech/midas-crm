// Applies the production schema. Demo records and users are added only when
// explicitly run with the --demo flag on a disposable development database.
//
// Run: node server/db/migrate.js (add --demo only for a disposable development database)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import bcrypt from 'bcryptjs';
import { getPool, closePool } from './pool.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DEMO_USERS = [
  { email: 'staff@paarl.midasconnect.demo', name: 'Deon (Paarl Staff)', role: 'staff', branchId: 'br-paarl' },
  { email: 'staff@bredasdorp.midasconnect.demo', name: 'Anmari (Bredasdorp Staff)', role: 'staff', branchId: 'br-bredasdorp' },
  { email: 'staff@midrand.midasconnect.demo', name: 'Johan (Midrand Staff)', role: 'staff', branchId: 'br-midrand' },
  { email: 'admin@hq.midasconnect.demo', name: 'HQ Admin', role: 'hq_admin', branchId: null },
];
const DEMO_PASSWORD = 'demo1234';

async function main() {
  const pool = getPool();
  console.log('Applying schema.sql...');
  await pool.query(readFileSync(join(__dirname, 'schema.sql'), 'utf8'));
  if (!process.argv.includes('--demo')) {
    await closePool();
    return;
  }
  console.log('Applying seed.sql...');
  await pool.query(readFileSync(join(__dirname, 'seed.sql'), 'utf8'));

  console.log('Seeding demo users...');
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  for (const u of DEMO_USERS) {
    await pool.query(
      `INSERT INTO users (email, password_hash, display_name, role, branch_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO NOTHING`,
      [u.email, passwordHash, u.name, u.role, u.branchId],
    );
  }
  console.log(`Done. Demo login password for all seed accounts: "${DEMO_PASSWORD}"`);
  await closePool();
}

main().catch((err) => { console.error(err); process.exit(1); });
