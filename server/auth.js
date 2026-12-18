// Password authentication and revocable, database-backed browser sessions.
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { withTenantContext } from './db/pool.js';

const SESSION_SECONDS = 12 * 60 * 60;
const COOKIE_NAME = 'midas_session';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured');
  return secret;
}

const hashSessionId = (value) => createHash('sha256').update(value).digest('hex');

function cookieValue(header, name) {
  for (const part of String(header || '').split(';')) {
    const index = part.indexOf('=');
    if (index < 0 || part.slice(0, index).trim() !== name) continue;
    try { return decodeURIComponent(part.slice(index + 1).trim()); } catch { return null; }
  }
  return null;
}

export function sessionCookieOptions(env = process.env) {
  const sameSite = String(env.SESSION_COOKIE_SAME_SITE || 'lax').toLowerCase();
  if (!['strict', 'lax', 'none'].includes(sameSite)) throw new Error('Invalid SESSION_COOKIE_SAME_SITE');
  const secure = env.NODE_ENV === 'production' || sameSite === 'none';
  return { httpOnly: true, secure, sameSite, path: '/', maxAge: SESSION_SECONDS * 1000 };
}

export function sessionCookieName() { return COOKIE_NAME; }

export async function login(email, password) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail || !password) return null;
  return withTenantContext({}, async (client) => {
    await client.query("SELECT set_config('app.login_email',$1,true)", [normalizedEmail]);
    const { rows: [row] } = await client.query(
      'SELECT id,email,password_hash,display_name,role,branch_id,is_active FROM users WHERE email=$1',
      [normalizedEmail],
    );
    if (!row || !row.is_active || !(await bcrypt.compare(password, row.password_hash))) return null;

    const user = { id: row.id, email: row.email, displayName: row.display_name, role: row.role, branchId: row.branch_id };
    const id = randomBytes(32).toString('base64url');
    const token = jwt.sign({ sub: user.id, jti: id }, getJwtSecret(), { expiresIn: SESSION_SECONDS });
    await client.query("SELECT set_config('app.session_user_id',$1,true)", [String(user.id)]);
    await client.query('INSERT INTO auth_sessions(id,user_id,branch_id,expires_at) VALUES($1,$2,$3,now()+interval \'12 hours\')',
      [hashSessionId(id), user.id, user.branchId]);
    return { token, user };
  });
}

export function verifyToken(token) {
  try {
    const claims = jwt.verify(token, getJwtSecret());
    return claims?.sub && claims?.jti ? claims : null;
  } catch {
    return null;
  }
}

function requestToken(req) {
  const authorization = req.get('authorization') || '';
  if (authorization.startsWith('Bearer ')) return { token: authorization.slice(7), cookie: false };
  return { token: cookieValue(req.get('cookie'), COOKIE_NAME), cookie: true };
}

function originIsAllowed(req) {
  const origin = req.get('origin');
  if (!origin) return req.get('sec-fetch-site') !== 'cross-site';
  const expected = process.env.CORS_ORIGIN || 'http://localhost:5174';
  return origin === expected;
}

export function requireSameOrigin(req, res, next) {
  if (!originIsAllowed(req)) return res.sendStatus(403);
  next();
}

export async function requireAuth(req, res, next) {
  const { token, cookie } = requestToken(req);
  const claims = token && verifyToken(token);
  if (!claims) return res.sendStatus(401);
  if (cookie && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !originIsAllowed(req)) return res.sendStatus(403);

  try {
    const user = await withTenantContext(
      { branchId: null, isHqAdmin: false, sessionUserId: String(claims.sub) },
      async (client) => {
        const { rows: [row] } = await client.query(`
          SELECT u.id,u.email,u.display_name,u.role,u.branch_id,s.id AS session_id
          FROM auth_sessions s JOIN users u ON u.id=s.user_id
          WHERE s.id=$1 AND s.user_id=$2 AND s.revoked_at IS NULL
            AND s.expires_at>now() AND u.is_active=true
            AND s.branch_id IS NOT DISTINCT FROM u.branch_id
        `, [hashSessionId(claims.jti), claims.sub]);
        if (!row || (row.role === 'staff' && !row.branch_id)) return null;
        return { id: row.id, email: row.email, displayName: row.display_name, role: row.role, branchId: row.branch_id };
      },
    );
    if (!user) return res.sendStatus(401);
    req.user = user;
    req.sessionId = hashSessionId(claims.jti);
    req.authMethod = cookie ? 'cookie' : 'bearer';
    next();
  } catch {
    res.status(503).json({ error: 'authentication service unavailable' });
  }
}

export async function revokeCurrentSession(req) {
  return withTenantContext(
    { branchId: null, isHqAdmin: false, sessionUserId: String(req.user.id) },
    (client) => client.query('UPDATE auth_sessions SET revoked_at=now() WHERE id=$1 AND user_id=$2 AND revoked_at IS NULL',
      [req.sessionId, req.user.id]),
  );
}

export { SESSION_SECONDS };
