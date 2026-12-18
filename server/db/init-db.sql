-- server/db/init-db.sql — runs on a fresh local Postgres volume (docker compose).
--
-- Creates the restricted application role that RLS can actually constrain.
-- The compose superuser (midas) owns the tables and carries BYPASSRLS, which
-- FORCE ROW LEVEL SECURITY cannot override (see docs/MULTI_TENANCY.md, the
-- 2026-09-09 incident). The app connects as THIS role, never the owner.
--
-- No table-level GRANTs here: on a fresh volume the tables don't exist yet
-- (migrate.js creates them after init). ALTER DEFAULT PRIVILEGES covers every
-- table the owner (midas) creates from here on, so customers/enquiries and
-- any migration-added tables (customer_messages, message_attachments, ...)
-- are automatically granted to midas_app. schema.sql also re-grants
-- explicitly after each CREATE TABLE as belt-and-suspenders.
DO $$
BEGIN
   IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'midas_app') THEN
      CREATE ROLE midas_app LOGIN PASSWORD 'midas' NOBYPASSRLS NOSUPERUSER NOINHERIT;
   END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO midas_app;
ALTER DEFAULT PRIVILEGES FOR ROLE midas IN SCHEMA public
   GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO midas_app;
