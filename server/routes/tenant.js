// server/routes/tenant.js — auth + branch-scoped data endpoints.
//
// Authenticated tenant identity and branch access are resolved here. All
// protected database work runs with transaction-scoped tenant context and
// PostgreSQL row-level security.

import express from 'express';
import { login, requireAuth, requireSameOrigin, revokeCurrentSession, sessionCookieName, sessionCookieOptions } from '../auth.js';
import { withTenantContext } from '../db/pool.js';

export function createTenantRouter() {
  const router = express.Router();

  router.post('/auth/login', requireSameOrigin, express.json(), async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });

    let result;
    try {
      result = await login(email, password);
    } catch (err) {
      return res.status(500).json({ error: 'auth backend error' });
    }
    if (!result) return res.status(401).json({ error: 'invalid email or password' });
    res.cookie(sessionCookieName(), result.token, sessionCookieOptions());
    res.json({ user: result.user });
  });

  router.get('/auth/session', requireAuth, (req, res) => res.json({ user: req.user }));

  router.post('/auth/logout', requireAuth, async (req, res) => {
    try {
      await revokeCurrentSession(req);
      res.clearCookie(sessionCookieName(), sessionCookieOptions());
      res.sendStatus(204);
    } catch {
      res.status(503).json({ error: 'could not end session' });
    }
  });

  router.get('/branches/me', requireAuth, async (req, res) => {
    const isHqAdmin = req.user.role === 'hq_admin';
    const { rows } = await withTenantContext({branchId:req.user.branchId,isHqAdmin,actor:req.user.id,operation:'branches'},
      c=>c.query('SELECT id,name,region FROM branches ORDER BY name'));
    res.json({ role:req.user.role, branches: rows });
  });

  router.get('/enquiries', requireAuth, async (req, res) => {
    // An hq_admin may pass ?branchId= to view one specific branch instead
    // of the full network rollup; a staff session ignores this param
    // entirely — their own branchId always wins, enforced below AND by RLS.
    const requestedBranch = req.user.role === 'hq_admin' ? (req.query.branchId || null) : req.user.branchId;
    const isHqAdmin = req.user.role === 'hq_admin' && !requestedBranch;

    const rows = await withTenantContext(
      { branchId: requestedBranch, isHqAdmin, audit:req.user.role==='hq_admin',actor:req.user.id,operation:'enquiries' },
      (client) => client.query(
        'SELECT id, branch_id, customer_name, channel, subject, status, created_at FROM enquiries ORDER BY created_at DESC',
      ).then((r) => r.rows),
    );
    res.json(rows);
  });

  return router;
}
