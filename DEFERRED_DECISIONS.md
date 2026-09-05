# Deferred Decisions

> Judgment calls the autonomous steward hit that aren't safety/authority blockers —
> just questions only the user can really answer (e.g. "is this a variant or a
> duplicate?", "which direction does this belong to?"). Per the autonomy rule
> (`.claude/rules/autonomy.md`) and the steward skill's own "Deferred Decisions"
> section: don't stop for these. Log the question, make a reasonable
> clearly-labeled default assumption, proceed, and let the user resolve it later.
> This file is the durable record — a chat/channel message is the notification,
> this table is the source of truth for what's still open.

Fields: `id`, `question`, `context` (what work depends on the answer),
`assumption_made` (what the steward proceeded with), `affected` (files/components
built on the assumption — revisit these if the resolution differs), `status`
(open/resolved), `resolution`, `date`.

| id | question | context | assumption_made | affected | status | resolution | date |
|---|---|---|---|---|---|---|---|
| D1 | What backend hosts the real WhatsApp/email connector adapters and webhook endpoints? (Node/Express server vs. serverless functions vs. something else) | Real Meta/SendGrid adapters need a server to hold secrets and receive webhook POSTs — this repo is currently client-only. See `docs/CONNECTORS.md`. | Built a small Node/Express server under `server/` (portable, no vendor lock-in). Still provisional — not yet deployed anywhere, and a serverless-functions rewrite would only mean moving route handlers (adapter logic is framework-independent). | `docs/CONNECTORS.md`, `server/` (new), `src/connectors/*/realAdapter.js` | open | Server built 2026-08-29 (10 passing tests); hosting choice itself still unconfirmed with the user — revisit before any real deployment. | 2026-08-29 |
| D3 | Multi-tenant RLS implementation is built and code-complete but NOT verified against a live Postgres instance — Docker Desktop crashes on launch on this machine ("Docker Desktop encountered an unexpected error and needs to close", reproduced twice, see `%LOCALAPPDATA%\Docker\log\host\monitor.log`), and no native Postgres install exists as a fallback. | Real multi-tenant RLS build (`server/db/schema.sql`, `server/auth.js`, `server/routes/tenant.js`) requires a real Postgres to prove isolation — this is exactly the kind of claim that must not be asserted without evidence (CLAUDE.md §3/§7). | None — explicitly NOT claiming verification. `server/__tests__/tenant.test.js` is written and will run for real the moment Postgres is reachable (`npm run db:up && npm run db:migrate`); it currently skips (not falsely passes) with a printed warning. | `server/__tests__/tenant.test.js`, PROJECT_TASKS.md T11 | open | — | 2026-09-05 |
| D2 | No Discord (or any) chat-bridge module is configured for this project — user asked for Discord progress updates. | `chat-bridge-listen-then-steward` skill was thought inert; template update revealed a shared, ecosystem-wide bridge at `Z:\Projects\Tools\discord-bridge\` used by every project (not project-specific setup). | N/A — resolved, no assumption needed. | Steward loop's "External Reporting" step | resolved | Verified live 2026-08-29: real `db.send()` call from this project's working directory delivered a message to the shared channel (message id `1543201509825577030`), using `sys.path.insert(0, r"Z:\Projects\Tools\discord-bridge\src"); import discord_bridge`. `python`/`python3` aliases fail on this machine (Windows Store shim) — must invoke via the full path `C:\Program Files\Python312\python.exe`, see LESSONS.md. | 2026-08-29 |
