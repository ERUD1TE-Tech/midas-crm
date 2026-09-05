// server/auth.js — password auth + JWT session issuance for the multi-tenant login.
//
// One universal login screen: POST /api/auth/login with email+password,
// works identically regardless of which branch the user belongs to. The
// JWT payload carries branchId + role, which is what the frontend uses to
// decide "which branch's dashboard" without a second lookup, and what
// requireAuth.js decodes into req.user for every protected route.

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getPool } from './db/pool.js';

const JWT_EXPIRY = '12h';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured — see server/ENV_TEMPLATE.md');
  return secret;
}

/**
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ token: string, user: { id, email, displayName, role, branchId } } | null>}
 *   null on invalid credentials — never throws for "wrong password", only
 *   for genuine infra failure, so callers can't accidentally leak which
 *   part of the credential pair was wrong via a caught-exception message.
 */
export async function login(email, password) {
  const pool = getPool();
  // users/branches are intentionally not RLS-scoped (see schema.sql) —
  // login must be able to find a row by email before any tenant context
  // exists yet.
  const { rows } = await pool.query(
    'SELECT id, email, password_hash, display_name, role, branch_id FROM users WHERE email = $1',
    [email],
  );
  const row = rows[0];
  if (!row) return null;

  const valid = await bcrypt.compare(password, row.password_hash);
  if (!valid) return null;

  const user = {
    id: row.id, email: row.email, displayName: row.display_name,
    role: row.role, branchId: row.branch_id,
  };
  const token = jwt.sign(
    { sub: user.id, role: user.role, branchId: user.branchId },
    getJwtSecret(),
    { expiresIn: JWT_EXPIRY },
  );
  return { token, user };
}

/**
 * @param {string} token
 * @returns {{ sub: string, role: string, branchId: string|null } | null}
 */
export function verifyToken(token) {
  try {
    return jwt.verify(token, getJwtSecret());
  } catch {
    return null;
  }
}

/** Express middleware: requires a valid Bearer token, attaches req.user. */
export function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const claims = token && verifyToken(token);
  if (!claims) return res.sendStatus(401);
  req.user = { id: claims.sub, role: claims.role, branchId: claims.branchId };
  next();
}
