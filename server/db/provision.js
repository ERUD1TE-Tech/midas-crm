// Provision real branches, users and receiving accounts with an administrative connection.
// Usage: MIGRATION_DATABASE_URL=... node server/db/provision.js path/to/config.json
import { readFile } from 'node:fs/promises';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const path = process.argv[2];
if (!path || !process.env.MIGRATION_DATABASE_URL) {
  console.error('Provide a configuration file and MIGRATION_DATABASE_URL.');
  process.exit(1);
}
const config = JSON.parse(await readFile(path, 'utf8'));
const pool = new pg.Pool({ connectionString: process.env.MIGRATION_DATABASE_URL });
const client = await pool.connect();
try {
  await client.query('BEGIN');
  for (const branch of config.branches || []) {
    if (!branch.id || !branch.name) throw new Error('Branch requires id and name');
    await client.query(`INSERT INTO branches(id,name,region) VALUES($1,$2,$3)
      ON CONFLICT(id) DO UPDATE SET name=excluded.name,region=excluded.region`, [branch.id, branch.name, branch.region || null]);
  }
  for (const user of config.users || []) {
    if (!user.email || !user.name || !['staff','hq_admin'].includes(user.role) ||
      (user.role === 'staff' && !user.branchId)) throw new Error('Invalid user');
    const email = user.email.trim().toLowerCase();
    const existing = (await client.query('SELECT role,branch_id FROM users WHERE email=$1', [email])).rows[0];
    if (existing) {
      if (existing.role !== user.role || existing.branch_id !== (user.branchId || null))
        throw new Error('Existing user has a different role or branch');
      continue;
    }
    const password = process.env[user.passwordEnv];
    if (!password || password.length < 12) throw new Error('New users require a password environment variable of at least 12 characters');
    await client.query('INSERT INTO users(email,display_name,password_hash,role,branch_id) VALUES($1,$2,$3,$4,$5)',
      [email, user.name, await bcrypt.hash(password, 12), user.role, user.branchId || null]);
  }
  for (const binding of config.bindings || []) {
    if (!binding.branchId || !binding.providerKey || !['whatsapp','email','facebook','instagram'].includes(binding.channel))
      throw new Error('Invalid channel binding');
    const key = binding.channel === 'email' ? binding.providerKey.trim().toLowerCase() : binding.providerKey;
    await client.query(`INSERT INTO channel_bindings(branch_id,channel,provider_key) VALUES($1,$2,$3)
      ON CONFLICT(channel,provider_key) DO NOTHING`, [binding.branchId, binding.channel, key]);
    const owner = (await client.query('SELECT branch_id FROM channel_bindings WHERE channel=$1 AND provider_key=$2', [binding.channel, key])).rows[0];
    if (owner?.branch_id !== binding.branchId) throw new Error('Receiving account is already bound to another branch');
  }
  await client.query('COMMIT');
  console.log('Provisioning completed. Existing passwords were preserved.');
} catch (error) {
  await client.query('ROLLBACK');
  console.error('Provisioning failed:', error.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
