import pg from 'pg';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: npm run user:disable -- <email>');
  process.exitCode = 2;
} else if (!process.env.MIGRATION_DATABASE_URL) {
  console.error('MIGRATION_DATABASE_URL is required for account administration.');
  process.exitCode = 2;
} else {
  const pool = new pg.Pool({ connectionString: process.env.MIGRATION_DATABASE_URL });
  try {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const user = await client.query('UPDATE users SET is_active=false WHERE lower(email)= $1 RETURNING id', [email]);
      if (!user.rowCount) throw new Error('No matching account found.');
      const sessions = await client.query(
        'UPDATE auth_sessions SET revoked_at=COALESCE(revoked_at,now()) WHERE user_id=$1 AND revoked_at IS NULL',
        [user.rows[0].id],
      );
      await client.query('COMMIT');
      console.log(`Account disabled. Revoked ${sessions.rowCount} active session(s).`);
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error(`Account disable failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
