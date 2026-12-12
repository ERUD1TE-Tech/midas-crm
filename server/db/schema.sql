-- server/db/schema.sql — MIDAS Connect multi-tenant schema (tenant = franchise branch)
--
-- Isolation strategy: Postgres Row-Level Security (RLS), not app-layer filtering.
-- Every tenant-scoped table has a policy that only returns rows matching the
-- current session's branch_id (set per-request via SET LOCAL, see pool.js's
-- withTenantContext). This means a missed WHERE clause in application code
-- CANNOT leak cross-tenant data — the database itself refuses the rows,
-- independent of app-layer correctness. See docs/MULTI_TENANCY.md.

-- gen_random_uuid() is core since PG13, but this keeps the schema portable
-- to older versions without a separate manual step.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS branches (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  region        TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email          TEXT UNIQUE NOT NULL,
  password_hash  TEXT NOT NULL,
  display_name   TEXT NOT NULL,
  role           TEXT NOT NULL CHECK (role IN ('staff', 'hq_admin')),
  -- hq_admin rows may have a NULL branch_id (network-wide access, see the
  -- hq_admin RLS policies below); staff rows must always have one.
  branch_id      TEXT REFERENCES branches(id),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT staff_requires_branch CHECK (role != 'staff' OR branch_id IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS customers (
  id            TEXT PRIMARY KEY,
  branch_id     TEXT NOT NULL REFERENCES branches(id),
  name          TEXT NOT NULL,
  email         TEXT,
  phone         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS enquiries (
  id            TEXT PRIMARY KEY,
  branch_id     TEXT NOT NULL REFERENCES branches(id),
  customer_id   TEXT REFERENCES customers(id),
  customer_name TEXT NOT NULL,
  channel       TEXT NOT NULL,
  subject       TEXT,
  status        TEXT NOT NULL DEFAULT 'open',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Which receiving account belongs to which branch: WhatsApp phone_number_id,
-- Facebook page id, Instagram account id, or inbound email address (lowercase).
CREATE TABLE IF NOT EXISTS channel_accounts (
  channel     TEXT NOT NULL,
  account_id  TEXT NOT NULL,
  branch_id   TEXT NOT NULL REFERENCES branches(id),
  PRIMARY KEY (channel, account_id)
);

-- The sender's phone / email / PSID, used to find their conversation again.
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS contact_external_id TEXT;

-- branch_id and enquiry_id are NULL when no branch is mapped to the receiving
-- account: the message is kept, and only hq_admin can see it.
CREATE TABLE IF NOT EXISTS messages (
  id                   TEXT PRIMARY KEY,
  branch_id            TEXT REFERENCES branches(id),
  enquiry_id           TEXT REFERENCES enquiries(id),
  channel              TEXT NOT NULL,
  direction            TEXT NOT NULL CHECK (direction IN ('in', 'out')),
  contact_external_id  TEXT NOT NULL,
  account_id           TEXT,
  body                 TEXT NOT NULL,
  status               TEXT NOT NULL,
  sent_at              TIMESTAMPTZ NOT NULL,
  raw                  JSONB NOT NULL
);

-- ---------------------------------------------------------------------
-- Row-Level Security
-- ---------------------------------------------------------------------

ALTER TABLE customers  ENABLE ROW LEVEL SECURITY;
ALTER TABLE enquiries  ENABLE ROW LEVEL SECURITY;
-- FORCE means RLS applies even to the table owner — without this, the app's
-- own DB role (if it happens to own these tables) would silently bypass
-- every policy below, defeating the entire point of choosing RLS.
ALTER TABLE customers  FORCE ROW LEVEL SECURITY;
ALTER TABLE enquiries  FORCE ROW LEVEL SECURITY;

-- Two session settings drive every policy:
--   app.current_branch_id  — the authenticated user's own branch (staff), or
--                            the specific branch an hq_admin has selected to
--                            view (still required, even for hq_admin, unless
--                            app.is_hq_admin is also 'true' — see below).
--   app.is_hq_admin        — 'true' only for an authenticated hq_admin,
--                            allowing the network-wide "All" rollup view.
-- Both are set per-request inside a transaction (SET LOCAL) by
-- server/db/pool.js's withTenantContext — never left standing across
-- requests/connections in the pool.

-- FOR ALL + WITH CHECK means the same rule applies to reads AND writes: a
-- staff session cannot write a row into another branch even by supplying a
-- different branch_id in the request body.
DROP POLICY IF EXISTS tenant_isolation_customers ON customers;
CREATE POLICY tenant_isolation_customers ON customers
  FOR ALL
  USING (
    branch_id = current_setting('app.current_branch_id', true)
    OR current_setting('app.is_hq_admin', true) = 'true'
  )
  WITH CHECK (
    branch_id = current_setting('app.current_branch_id', true)
    OR current_setting('app.is_hq_admin', true) = 'true'
  );

DROP POLICY IF EXISTS tenant_isolation_enquiries ON enquiries;
CREATE POLICY tenant_isolation_enquiries ON enquiries
  FOR ALL
  USING (
    branch_id = current_setting('app.current_branch_id', true)
    OR current_setting('app.is_hq_admin', true) = 'true'
  )
  WITH CHECK (
    branch_id = current_setting('app.current_branch_id', true)
    OR current_setting('app.is_hq_admin', true) = 'true'
  );

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_messages ON messages;
CREATE POLICY tenant_isolation_messages ON messages
  FOR ALL
  USING (
    branch_id = current_setting('app.current_branch_id', true)
    OR current_setting('app.is_hq_admin', true) = 'true'
  )
  WITH CHECK (
    branch_id = current_setting('app.current_branch_id', true)
    OR current_setting('app.is_hq_admin', true) = 'true'
  );

-- branches and users are not RLS-scoped the same way: every authenticated
-- user needs to be able to look up branch names (e.g. for a branch-switcher
-- UI), and login itself needs to find a user row by email before any tenant
-- context exists yet. Both stay open at the table level; the application
-- layer is the correct boundary for these two specifically (see
-- docs/MULTI_TENANCY.md for the reasoning).
