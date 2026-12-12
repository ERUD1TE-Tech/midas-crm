// server/routes/tenant.js — auth + branch-scoped data endpoints.
//
// GET /api/branches/me and GET /api/enquiries are the demonstrative slice
// proving the multi-tenant boundary works end to end: same query, same
// code path, different rows returned depending on who's logged in — and
// enforced by Postgres RLS (server/db/pool.js's withTenantContext), not by
// a WHERE clause this file could get wrong.

import express from 'express';
import { login, requireAuth } from '../auth.js';
import { getPool, withTenantContext } from '../db/pool.js';

export function createTenantRouter() {
  const router = express.Router();

  router.post('/auth/login', express.json(), async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });

    let result;
    try {
      result = await login(email, password);
    } catch (err) {
      return res.status(500).json({ error: `auth backend error: ${err.message}` });
    }
    if (!result) return res.status(401).json({ error: 'invalid email or password' });
    res.json(result);
  });

  router.get('/branches/me', requireAuth, async (req, res) => {
    // branches table is intentionally not RLS-scoped (schema.sql) — every
    // authenticated user can resolve branch names, e.g. for a switcher UI.
    const pool = getPool();
    if (req.user.role === 'hq_admin') {
      const { rows } = await pool.query('SELECT id, name, region FROM branches ORDER BY name');
      return res.json({ role: 'hq_admin', branches: rows });
    }
    const { rows } = await pool.query('SELECT id, name, region FROM branches WHERE id = $1', [req.user.branchId]);
    res.json({ role: 'staff', branches: rows });
  });

  router.get('/enquiries', requireAuth, async (req, res) => {
    // An hq_admin may pass ?branchId= to view one specific branch instead
    // of the full network rollup; a staff session ignores this param
    // entirely — their own branchId always wins, enforced below AND by RLS.
    const requestedBranch = req.user.role === 'hq_admin' ? (req.query.branchId || null) : req.user.branchId;
    const isHqAdmin = req.user.role === 'hq_admin' && !requestedBranch;

    const rows = await withTenantContext(
      { branchId: requestedBranch, isHqAdmin },
      (client) => client.query(
        'SELECT id, branch_id, customer_name, channel, subject, status, created_at FROM enquiries ORDER BY created_at DESC',
      ).then((r) => r.rows),
    );
    res.json(rows);
  });

  return router;
}
