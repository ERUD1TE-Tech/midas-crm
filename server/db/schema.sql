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

-- branches and users are not RLS-scoped the same way: every authenticated
-- user needs to be able to look up branch names (e.g. for a branch-switcher
-- UI), and login itself needs to find a user row by email before any tenant
-- context exists yet. Both stay open at the table level; the application
-- layer is the correct boundary for these two specifically (see
-- docs/MULTI_TENANCY.md for the reasoning).

-- ---------------------------------------------------------------------
-- Messages (the persisted inbox) — added 2026-12-17.
-- ---------------------------------------------------------------------
-- What the old in-memory `receivedMessages` array held, now real rows, lost
-- on restart no more. One row per provider message (the webhook payload),
-- tenant-scoped by branch_id exactly like customers/enquiries. A UNIQUE +
-- partial index on provider_message_id gives idempotent ingestion (dedup:
-- Meta retries webhooks over up to 7 days and may batch the same message
-- twice; a re-delivery simply no-ops instead of creating a duplicate row).
-- Status callbacks (sent/delivered/read/failed) reference the same
-- provider_message_id, so they UPDATE an existing outbound row rather than
-- create a new one — the life of one message is one row.
CREATE TABLE IF NOT EXISTS customer_messages (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id          TEXT NOT NULL REFERENCES branches(id),
  provider_message_id TEXT,                 -- wamid.* / Message-ID / PSID etc.
  channel            TEXT NOT NULL,
  direction          TEXT NOT NULL CHECK (direction IN ('in','out')),
  status             TEXT NOT NULL DEFAULT 'received'
                       CHECK (status IN ('received','sent','delivered','read','failed')),
  contact_external_id TEXT,                 -- phone / email / sender id from the provider
  customer_id        TEXT REFERENCES customers(id),  -- matched contact, nullable (unmatched raw thread)
  contact_name       TEXT,
  text               TEXT NOT NULL DEFAULT '',
  media              JSONB,                 -- normalized attachment/media refs, see below
  provider_timestamp TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_customer_messages_provider
  ON customer_messages (provider_message_id) WHERE provider_message_id IS NOT NULL;

-- Normalized media/attachment references (photos, documents, voice). Kept
-- as rows rather than buried in a JSON blob so the Inbox can filter/ render
-- attachments without post-query parsing.
CREATE TABLE IF NOT EXISTS message_attachments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES customer_messages(id) ON DELETE CASCADE,
  branch_id  TEXT NOT NULL REFERENCES branches(id),
  type       TEXT NOT NULL,                 -- 'image' | 'document' | 'audio' | 'video' | 'sticker'
  mime       TEXT,
  url        TEXT,                          -- Meta media URL, to be fetched with the long token
  filename   TEXT,
  caption    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Approved message templates (WhatsApp). Mirrors Meta's template objects so
-- the Inbox can offer only approved templates once the 24h window closes.
CREATE TABLE IF NOT EXISTS message_templates (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id   TEXT NOT NULL REFERENCES branches(id),
  name        TEXT NOT NULL,
  language    TEXT NOT NULL DEFAULT 'en',
  category    TEXT NOT NULL DEFAULT 'MARKETING',
  body        TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'APPROVED',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (branch_id, name, language)
);

-- Maps a provider receive-address/number to the branch that owns it, so an
-- inbound webhook can be routed to the right tenant. This is infrastructure
-- config (which number belongs to which store), not per-user data — kept
-- readable by the app role and NOT RLS-scoped (a webhook arrives with no
-- tenant context yet; the binding is what establishes it).
CREATE TABLE IF NOT EXISTS channel_bindings (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id    TEXT NOT NULL REFERENCES branches(id),
  -- The provider-side key a webhook names for the receiving entity, e.g.
  -- WhatsApp phone_number_id / display_phone_number, SendGrid `to` address,
  -- Facebook page id, Instagram user id.
  provider_key TEXT NOT NULL,
  channel      TEXT NOT NULL,
  UNIQUE (channel, provider_key)
);
CREATE INDEX IF NOT EXISTS idx_channel_bindings_channel_key ON channel_bindings (channel, provider_key);
GRANT SELECT, INSERT, UPDATE, DELETE ON channel_bindings TO midas_app;

-- RLS: messages and attachments are tenant tables, scoped and FORCEd exactly
-- like customers/enquiries, so a staff login can only ever read/write to its
-- own branch's conversations and the db blocks cross-branch rows by itself.
ALTER TABLE customer_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_messages FORCE ROW LEVEL SECURITY;
ALTER TABLE message_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_attachments FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation_customer_messages ON customer_messages;
CREATE POLICY tenant_isolation_customer_messages ON customer_messages
  FOR ALL
  USING (
    branch_id = current_setting('app.current_branch_id', true)
    OR current_setting('app.is_hq_admin', true) = 'true'
  )
  WITH CHECK (
    branch_id = current_setting('app.current_branch_id', true)
    OR current_setting('app.is_hq_admin', true) = 'true'
  );

DROP POLICY IF EXISTS tenant_isolation_message_attachments ON message_attachments;
CREATE POLICY tenant_isolation_message_attachments ON message_attachments
  FOR ALL
  USING (
    branch_id = current_setting('app.current_branch_id', true)
    OR current_setting('app.is_hq_admin', true) = 'true'
  )
  WITH CHECK (
    branch_id = current_setting('app.current_branch_id', true)
    OR current_setting('app.is_hq_admin', true) = 'true'
  );

-- message_templates is tenant data too â€” a branch only sees/sends its own
-- approved templates.
ALTER TABLE message_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_templates FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation_message_templates ON message_templates;
CREATE POLICY tenant_isolation_message_templates ON message_templates
  FOR ALL
  USING (
    branch_id = current_setting('app.current_branch_id', true)
    OR current_setting('app.is_hq_admin', true) = 'true'
  )
  WITH CHECK (
    branch_id = current_setting('app.current_branch_id', true)
    OR current_setting('app.is_hq_admin', true) = 'true'
  );

-- Grants for the restricted app role (midas_app). Redundant with ALTER
-- DEFAULT PRIVILEGES in init-db.sql, but explicit here for a DB rebuilt
-- without the compose init hook.
GRANT SELECT, INSERT, UPDATE, DELETE ON customers, enquiries, customer_messages, message_attachments, message_templates TO midas_app;
GRANT SELECT ON branches, users TO midas_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO midas_app;
