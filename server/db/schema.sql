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
  is_active      BOOLEAN NOT NULL DEFAULT true,
  -- hq_admin rows may have a NULL branch_id (network-wide access, see the
  -- hq_admin RLS policies below); staff rows must always have one.
  branch_id      TEXT REFERENCES branches(id),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT staff_requires_branch CHECK (role != 'staff' OR branch_id IS NOT NULL)
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS auth_sessions (
  id         TEXT PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  branch_id  TEXT REFERENCES branches(id),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS auth_sessions_user ON auth_sessions(user_id, expires_at);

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

-- Branch-owned documents retain UI-specific fields. Identity and links are relational.
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS details jsonb NOT NULL DEFAULT '{}';
ALTER TABLE customers ADD COLUMN IF NOT EXISTS details jsonb NOT NULL DEFAULT '{}';
ALTER TABLE customer_messages DROP CONSTRAINT IF EXISTS customer_messages_status_check;
ALTER TABLE customer_messages ADD CONSTRAINT customer_messages_status_check CHECK(status IN ('pending','received','sent','failed','delivered','read'));
ALTER TABLE customer_messages ADD COLUMN IF NOT EXISTS error text;
ALTER TABLE customer_messages ADD COLUMN IF NOT EXISTS request_key text;
ALTER TABLE customer_messages ADD COLUMN IF NOT EXISTS enquiry_id text;
ALTER TABLE customer_messages ADD COLUMN IF NOT EXISTS source_provider_key text;
ALTER TABLE message_attachments ADD COLUMN IF NOT EXISTS content bytea;
CREATE UNIQUE INDEX IF NOT EXISTS send_once ON customer_messages(branch_id,request_key);
CREATE UNIQUE INDEX IF NOT EXISTS tenant_customer ON customers(branch_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS tenant_enquiry ON enquiries(branch_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS tenant_message ON customer_messages(branch_id,id);
DO $$ BEGIN
 IF NOT EXISTS (SELECT FROM pg_constraint WHERE conname='tenant_message_customer') THEN
 ALTER TABLE customer_messages ADD CONSTRAINT tenant_message_customer FOREIGN KEY(branch_id,customer_id) REFERENCES customers(branch_id,id);
 ALTER TABLE enquiries ADD CONSTRAINT tenant_enquiry_customer FOREIGN KEY(branch_id,customer_id) REFERENCES customers(branch_id,id);
 ALTER TABLE customer_messages ADD CONSTRAINT tenant_message_enquiry FOREIGN KEY(branch_id,enquiry_id) REFERENCES enquiries(branch_id,id);
 ALTER TABLE message_attachments ADD CONSTRAINT tenant_attachment FOREIGN KEY(branch_id,message_id) REFERENCES customer_messages(branch_id,id) ON DELETE CASCADE;
 END IF;
END $$;

CREATE TABLE IF NOT EXISTS quotes (
 branch_id text NOT NULL REFERENCES branches, id text NOT NULL, customer_id text NOT NULL,
 enquiry_id text, data jsonb NOT NULL, PRIMARY KEY(branch_id,id),
 FOREIGN KEY(branch_id,customer_id) REFERENCES customers(branch_id,id),
 FOREIGN KEY(branch_id,enquiry_id) REFERENCES enquiries(branch_id,id)
);
CREATE TABLE IF NOT EXISTS quote_lines (
 branch_id text NOT NULL, quote_id text NOT NULL, position int NOT NULL, data jsonb NOT NULL,
 PRIMARY KEY(branch_id,quote_id,position), FOREIGN KEY(branch_id,quote_id) REFERENCES quotes
);
CREATE TABLE IF NOT EXISTS orders (
 branch_id text NOT NULL, id text NOT NULL, quote_id text NOT NULL, data jsonb NOT NULL,
 PRIMARY KEY(branch_id,id), UNIQUE(branch_id,quote_id), FOREIGN KEY(branch_id,quote_id) REFERENCES quotes
);
CREATE TABLE IF NOT EXISTS catalogue (
 branch_id text NOT NULL REFERENCES branches, id text NOT NULL, data jsonb NOT NULL, PRIMARY KEY(branch_id,id)
);
CREATE TABLE IF NOT EXISTS stock (
 branch_id text NOT NULL, part_id text NOT NULL, qty int NOT NULL CHECK(qty>=0),
 PRIMARY KEY(branch_id,part_id), FOREIGN KEY(branch_id,part_id) REFERENCES catalogue
);
CREATE TABLE IF NOT EXISTS settings (
 branch_id text PRIMARY KEY REFERENCES branches, data jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS outlook_sync (
 branch_id text NOT NULL REFERENCES branches, provider_key text NOT NULL,
 cursor_url text, lease_id text, lease_until timestamptz,
 PRIMARY KEY(branch_id,provider_key)
);
CREATE TABLE IF NOT EXISTS hq_audit (
 actor text NOT NULL, operation text NOT NULL, scope text, logged_at timestamptz DEFAULT now()
);
REVOKE ALL ON hq_audit FROM midas_app;
GRANT INSERT ON hq_audit TO midas_app;
DO $$
DECLARE t text; predicate text;
BEGIN
 FOREACH t IN ARRAY ARRAY['branches','users','auth_sessions','channel_bindings','quotes','quote_lines','orders','catalogue','stock','settings','outlook_sync'] LOOP
   predicate := format('(%I=current_setting(''app.current_branch_id'',true) OR current_setting(''app.is_hq_admin'',true)=''true'')',
      CASE WHEN t='branches' THEN 'id' ELSE 'branch_id' END);
   EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
   EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',t);
   EXECUTE format('DROP POLICY IF EXISTS tenant_scope ON %I',t);
   EXECUTE format('CREATE POLICY tenant_scope ON %I USING (%s) WITH CHECK (%s)',t,predicate,predicate);
   EXECUTE format('REVOKE ALL ON %I FROM midas_app',t);
   EXECUTE format('GRANT SELECT ON %I TO midas_app',t);
   IF t NOT IN ('users','channel_bindings') THEN
     EXECUTE format('GRANT INSERT,UPDATE ON %I TO midas_app',t);
   END IF;
 END LOOP;
END $$;
DROP POLICY IF EXISTS login_lookup ON users;
CREATE POLICY login_lookup ON users FOR SELECT USING(
 email=nullif(current_setting('app.login_email',true),'')
 OR id::text=nullif(current_setting('app.session_user_id',true),''));
DROP POLICY IF EXISTS session_self ON auth_sessions;
CREATE POLICY session_self ON auth_sessions FOR ALL
 USING(user_id::text=nullif(current_setting('app.session_user_id',true),''))
 WITH CHECK(user_id::text=nullif(current_setting('app.session_user_id',true),''));
DROP POLICY IF EXISTS provider_lookup ON channel_bindings;
CREATE POLICY provider_lookup ON channel_bindings FOR SELECT USING(
 provider_key=nullif(current_setting('app.provider_key',true),'') AND channel=current_setting('app.channel',true));


-- An enquiry is the conversation aggregate. Link legacy history and future webhooks.
CREATE OR REPLACE FUNCTION link_conversation() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE legacy_id text;
BEGIN
 IF NEW.enquiry_id IS NULL THEN
   legacy_id := 'thread-' || md5(json_build_array(NEW.branch_id, NEW.channel,
     coalesce(NEW.contact_external_id,NEW.customer_id,NEW.id::text))::text);
   IF NEW.source_provider_key IS NULL OR (
     (SELECT count(*) FROM channel_bindings WHERE branch_id=NEW.branch_id AND channel=NEW.channel)=1
     AND EXISTS(SELECT 1 FROM enquiries WHERE id=legacy_id AND branch_id=NEW.branch_id)
   ) THEN
     NEW.enquiry_id := legacy_id;
   ELSE
     NEW.enquiry_id := 'thread-' || md5(json_build_array(NEW.branch_id, NEW.channel, NEW.source_provider_key,
       coalesce(NEW.contact_external_id,NEW.customer_id,NEW.id::text))::text);
   END IF;
   INSERT INTO enquiries(id,branch_id,customer_id,customer_name,channel,subject,created_at,details)
   VALUES(NEW.enquiry_id,NEW.branch_id,NEW.customer_id,coalesce(NEW.contact_name,NEW.contact_external_id,'Unknown'),
     NEW.channel,left(NEW.text,160),NEW.created_at,jsonb_build_object('unread',NEW.direction='in'))
   ON CONFLICT(id) DO UPDATE SET details=enquiries.details || '{"unread":true}',status='open'
     WHERE NEW.direction='in';
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS attach_conversation ON customer_messages;
CREATE TRIGGER attach_conversation BEFORE INSERT OR UPDATE OF enquiry_id ON customer_messages
 FOR EACH ROW EXECUTE FUNCTION link_conversation();
UPDATE customer_messages SET enquiry_id=NULL WHERE enquiry_id IS NULL;
CREATE INDEX IF NOT EXISTS conversation_history ON customer_messages(branch_id,enquiry_id,created_at);
