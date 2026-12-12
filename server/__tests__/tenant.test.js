// server/__tests__/tenant.test.js — proves tenant isolation is enforced by
// Postgres itself, not just by application code.
//
// Requires a real, reachable Postgres with schema.sql + seed.sql + demo
// users applied (npm run db:up && npm run db:migrate). Skips (not fails)
// if the database isn't reachable, so `npm test` stays green in
// environments without Docker — but this file is the actual proof the RLS
// design works, and should be run for real before trusting it.
import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { getPool, withTenantContext, closePool, assertSafeRole } from '../db/pool.js';

const DEMO_PASSWORD = 'demo1234';

process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgres://midas_app:midas@localhost:5432/midas_connect';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-not-for-production';

// describe.runIf() evaluates its condition synchronously at file-collection
// time, before any beforeAll hook has run — so the connectivity check has to
// happen here, via top-level await, not inside beforeAll (a beforeAll-set
// value is always still its initial default when runIf reads it, a real bug
// found: dbAvailable was silently always `false`).
let dbAvailable = false;
try {
  await getPool().query('SELECT 1');
  dbAvailable = true;
} catch {
  dbAvailable = false;
}

afterAll(async () => { await closePool(); });

describe.runIf(dbAvailable)('multi-tenant login + RLS-enforced data access (real Postgres)', () => {
  it('connects as a role that cannot bypass RLS, and rejects one that can', async () => {
    await expect(assertSafeRole()).resolves.toBeUndefined();
    const unsafe = { query: async () => ({ rows: [{ rolname: 'midas' }] }) };
    await expect(assertSafeRole(unsafe)).rejects.toThrow('Row-Level Security');
  });

  it('logs in a Paarl staff user and only returns Paarl enquiries', async () => {
    const app = createApp();
    const loginRes = await request(app).post('/api/auth/login')
      .send({ email: 'staff@paarl.midasconnect.demo', password: DEMO_PASSWORD });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.branchId).toBe('br-paarl');

    const enqRes = await request(app).get('/api/enquiries')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    expect(enqRes.status).toBe(200);
    expect(enqRes.body.length).toBeGreaterThan(0);
    expect(enqRes.body.every((e) => e.branch_id === 'br-paarl')).toBe(true);
  });

  it('logs in a Bredasdorp staff user and only returns Bredasdorp enquiries — proving isolation, not a coincidence', async () => {
    const app = createApp();
    const loginRes = await request(app).post('/api/auth/login')
      .send({ email: 'staff@bredasdorp.midasconnect.demo', password: DEMO_PASSWORD });
    expect(loginRes.status).toBe(200);

    const enqRes = await request(app).get('/api/enquiries')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    expect(enqRes.body.every((e) => e.branch_id === 'br-bredasdorp')).toBe(true);
    // The two tenants' data is genuinely different, not just both empty.
    expect(enqRes.body.some((e) => e.branch_id === 'br-paarl')).toBe(false);
  });

  it('rejects invalid credentials without revealing which field was wrong', async () => {
    const app = createApp();
    const res = await request(app).post('/api/auth/login')
      .send({ email: 'staff@paarl.midasconnect.demo', password: 'wrong-password' });
    expect(res.status).toBe(401);
  });

  it('rejects an unauthenticated request to /api/enquiries', async () => {
    const app = createApp();
    const res = await request(app).get('/api/enquiries');
    expect(res.status).toBe(401);
  });

  it('hq_admin sees the full network rollup across all branches', async () => {
    const app = createApp();
    const loginRes = await request(app).post('/api/auth/login')
      .send({ email: 'admin@hq.midasconnect.demo', password: DEMO_PASSWORD });
    expect(loginRes.body.user.role).toBe('hq_admin');

    const enqRes = await request(app).get('/api/enquiries')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    const branchesSeen = new Set(enqRes.body.map((e) => e.branch_id));
    expect(branchesSeen.has('br-paarl')).toBe(true);
    expect(branchesSeen.has('br-bredasdorp')).toBe(true);
    expect(branchesSeen.has('br-midrand')).toBe(true);
  });

  it('hq_admin can scope to one specific branch via ?branchId=', async () => {
    const app = createApp();
    const loginRes = await request(app).post('/api/auth/login')
      .send({ email: 'admin@hq.midasconnect.demo', password: DEMO_PASSWORD });
    const enqRes = await request(app).get('/api/enquiries?branchId=br-midrand')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    expect(enqRes.body.every((e) => e.branch_id === 'br-midrand')).toBe(true);
  });

  it('THE CORE PROOF: a direct, unscoped query on a tenant-context connection still cannot see another branch\'s rows — RLS enforces this at the database level, independent of any WHERE clause', async () => {
    const rowsForPaarl = await withTenantContext(
      { branchId: 'br-paarl', isHqAdmin: false },
      // deliberately NO WHERE clause — if RLS weren't enforcing this,
      // every branch's rows would come back.
      (client) => client.query('SELECT branch_id FROM enquiries').then((r) => r.rows),
    );
    expect(rowsForPaarl.length).toBeGreaterThan(0);
    expect(rowsForPaarl.every((r) => r.branch_id === 'br-paarl')).toBe(true);
  });

  it('a forged/mismatched branchId in a request cannot be used to read another tenant\'s rows even with a valid token structure', async () => {
    // Simulates what would happen if an attacker tampered with the branchId
    // claim in a token for a staff account — even though this specific app
    // route only trusts the branchId from a verified JWT (so this scenario
    // requires a compromised JWT_SECRET, a much larger problem), the RLS
    // layer is what actually stops the read regardless of how the app layer
    // got fooled: querying under one tenant's context for a DIFFERENT
    // branch's known-real row id returns nothing.
    const bredasdorpEnquiryUnderPaarlContext = await withTenantContext(
      { branchId: 'br-paarl', isHqAdmin: false },
      (client) => client.query('SELECT * FROM enquiries WHERE id = $1', ['enq-bredasdorp-1']).then((r) => r.rows),
    );
    expect(bredasdorpEnquiryUnderPaarlContext).toHaveLength(0);
  });
});

describe.runIf(!dbAvailable)('multi-tenant tests (skipped — no reachable Postgres)', () => {
  it('is a no-op skip marker, not a false pass', () => {
    console.warn('[tenant.test.js] Skipped: DATABASE_URL not reachable. Run `npm run db:up && npm run db:migrate` and re-run to actually verify RLS.');
    expect(true).toBe(true);
  });
});
