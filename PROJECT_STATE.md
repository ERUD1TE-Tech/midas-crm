## Live inbox update 2026-12-18

Branch-specific sender selection, secure attachment downloads, pending-send review,
Microsoft 365 delta sync, same-origin startup and account provisioning are implemented.
Live provider delivery and a production PostgreSQL deployment still require real
credentials and rollout verification. See docs/LIVE_ROLLOUT.md.

# Project State

> Mutable. Reflects actual repository state, not aspiration. Kept concise — this is a
> current-reality summary, not a historical diary. See `PROJECT_TASKS.md` for the work
> queue and `docs/autonomous-session-report.md` (generated per autonomous run) for
> session-level history.

## Snapshot 2026-12-10 (handoff to a new Claude account and IDE). Read this first.

- **What it is:** MIDAS Connect is a pitch-stage omnichannel CRM demo for MIDAS, a South African auto-parts franchise. It's a React/Vite frontend plus an Express server.
- **Connectors:** WhatsApp, Email (SendGrid), Facebook and Instagram are built and tested. The real provider adapters are tested only against mocked APIs; no live accounts exist. Outlook is **not** built (PROJECT_TASKS T14).
- **Multi-tenant login** (tenant = branch, Postgres RLS) is built. Its RLS was verified against a live Neon Postgres on 2026-09-09.
- **Login status:** only login, `/api/branches/me` and `/api/enquiries` are live. The rest of the UI still runs on mock/localStorage data that's partitioned per tenant (T12).
- **Verified 2026-12-10:** `npx vitest run` → 95 passed, 8 skipped (103). The 8 skipped are the live-Postgres RLS proofs, which skip when there's no `DATABASE_URL`. `npm run build` → succeeds.
- **Export:** on 2026-11-24 the connector layer was exported as a standalone package to `Z:\Projects\MarineDynamics CRM\social-connector\` (59/59 tests passing there).
- **Not committed:** the working tree has uncommitted changes. Some came from an outside template sync; others are this handoff's doc edits. See `HANDOFF.md` and PROJECT_TASKS T15.
- **Where to start:** `HANDOFF.md`. History below is kept as written at the time; where an older bullet contradicts this snapshot, this snapshot wins.

**Earlier state transition (historical):** 2026-08-29 — steward mode activated to
drive MIDAS Connect toward commercial-ready completion, starting with the
social connectors. First cycle delivered a tested, working connector
architecture (see below). The template was then updated to reveal a shared,
ecosystem-wide Discord bridge (`Z:\Projects\Tools\discord-bridge\`) — verified
live from this project (D2 in DEFERRED_DECISIONS.md, now resolved); Discord
progress reporting is genuinely available going forward, not merely tracked
in these files.

## Current project status

Pre-sale pitch artifact for MIDAS (SA automotive parts franchise retailer). A
working React/Vite demo app exists and builds/runs cleanly (verified 2026-08-29:
`npm run build` succeeds, `npm run dev` serves a working UI with no console errors).
Not yet a git-tracked project before this session — first commit is being made now.

## Major capabilities already implemented

Verified by reading `src/` and running the dev server:
- Unified inbox (`src/pages/Inbox.jsx`) across WhatsApp/Facebook/Instagram/TikTok/
  email/website channels, with conversation stages, assignment, notes, and a
  respond.io-style open/pending/closed lifecycle (`MidasContext.jsx`).
- Dashboard (`src/pages/Dashboard.jsx`) with KPI tiles (open enquiries, awaiting
  reply, pipeline value, avg first-response time) and connected-channels status.
- Contacts (`src/pages/Contacts.jsx`), Quotes (`src/pages/Quotes.jsx`, with
  `QuotePrint.jsx` for print output), Parts Finder (`src/pages/PartsFinder.jsx`,
  with `StockLocator.jsx`), Broadcasts, Workflows, Reports, Settings pages.
- Quote → order conversion flow and order status progression (confirmed → allocated
  → picking → delivered) in `MidasContext.jsx`.
- Command palette (`CommandPalette.jsx`) for quick navigation/actions.
- Branch-scoping concept (`activeBranch`, `scope()`) — architecture supports
  multi-branch HQ rollup, though current mock data models a single pilot store.
- All state is in-memory React state seeded from `src/data/*.js` — no persistence,
  no backend, resets on reload. This is expected for the current pitch-demo stage
  (see VISION.md non-goals), not a defect.
- **New (2026-08-29): `src/connectors/` — a tested channel-connector architecture**
  for WhatsApp and email. Unified `NormalizedMessage` schema, a `ChannelAdapter`
  interface, real-payload-accurate normalize functions, client-safe mock adapters
  (usable in the SPA today), and server-only real adapters (Meta Cloud API /
  SendGrid, not yet wired to any backend — see `docs/CONNECTORS.md`).
- **New (2026-08-29): connectors are wired into the live UI, not just tested in
  isolation.** `MidasContext.jsx`'s `replyEnquiry` routes WhatsApp/email sends
  through the real (mock-for-now) adapter's `sendMessage`, resolving the
  customer's phone/email from `src/data/customers.js`; a new `simulateInboundMessage`
  + Inbox "Simulate incoming" button demonstrates the inbound path. Verified live
  in a browser click-through (both directions appended real adapter-routed
  messages, no console errors), not just via unit tests. Other channels
  (facebook/instagram/tiktok/webchat) fall back to local-only behavior until
  their adapters exist (PROJECT_TASKS.md T6).
- **New (2026-08-29): `server/` — a real Express backend for the real adapters.**
  Was the missing piece identified in `docs/CONNECTORS.md`: somewhere to hold
  provider credentials and receive webhook POSTs, which the client-only SPA
  structurally cannot do. Exposes WhatsApp webhook verification/receipt,
  SendGrid Inbound Parse receipt, and a generic `/api/send` outbound endpoint.
  Not deployed anywhere yet, and not wired to the frontend (which still uses
  the client-safe mocks directly during the pitch demo — no reason to add a
  server round-trip with nothing real behind it yet). Smoke-tested by actually
  running the process and hitting it with `curl`, not just via supertest.
- **New (2026-08-29): Facebook + Instagram connectors**, following the same
  pattern as WhatsApp/email. Both share Meta's `entry[].messaging[]` webhook
  envelope (verified via research against Meta's own docs) — factored into a
  shared `src/connectors/meta/normalizeMessaging.js` core rather than
  duplicated per channel. `CONNECTED_CHANNELS` in `MidasContext.jsx` now
  covers all four; a new `resolveChannelAddress` helper handles walk-in
  social contacts with no CRM customer record (Facebook/Instagram enquiries
  fall back to a stable per-conversation id, since a real integration would
  capture the real PSID/IGSID from the contact's first inbound message —
  this repo's mock data predates that field). `server/` gained matching
  webhook routes via a shared `registerMetaWebhook` helper (WhatsApp/
  Facebook/Instagram all use the same GET-handshake + HMAC-signature pattern).
- **Security fix (2026-08-29, same cycle it was introduced): `/api/send` and
  `/api/messages` were unauthenticated** — anyone reaching the server could
  have sent messages on the business's real accounts or read every received
  message. Added a fail-closed `requireApiKey` middleware (`INTERNAL_API_KEY`
  bearer token; unset means 501, never silently open) before this was ever
  committed as "done." Verified with both new tests and a real running
  process hit with `curl` (no auth → 401, wrong key → 401, correct key → 200).
- **New (2026-09-05): Multi-tenant login, tenant = franchise branch.** Real
  Postgres schema + Row-Level Security policies, bcrypt+JWT auth, a
  branch-scoped `/api/enquiries` endpoint, and a frontend login screen +
  route guard (`src/auth/`). See `docs/MULTI_TENANCY.md` for full design.
  **Verified against a live Neon Postgres on 2026-09-09** (T11 / D3). Docker
  Desktop still crashes on this machine, so Neon was used instead. Two real
  bugs were found and fixed; see LESSONS.md. Only login, `/api/branches/me`
  and `/api/enquiries` are live-wired. The rest of the app still runs on
  `MidasContext`'s mock/localStorage data, which is partitioned per tenant
  (T13 done, T12 open).
- Tests as of 2026-12-10: 103 total (95 passing, 8 skipped). The skipped
  ones are the live-Postgres RLS proofs in `server/__tests__/tenant.test.js`;
  they skip when no `DATABASE_URL` is reachable.
- **New (2026-08-29): demo state now survives a page reload.**
  `src/persistence/localStorageStore.js` (defensive — never throws, even if
  storage is blocked/full) + `MidasContext.jsx` hydrates from it on mount and
  saves on every change. A "Reset demo" button in Settings clears it and
  restores the seed data, for resetting between pitch runs. Verified: a real
  full-page reload in the browser preserved a simulated WhatsApp message, not
  just via unit test. The reset button's `window.confirm()` dialog couldn't
  be click-through-verified live (auto-dismisses in this automated browser
  environment) — the underlying `resetDemoData()` function itself is directly
  unit-tested instead, which is the correct scope for that gap.
- Known lower-confidence area: Facebook/Instagram's webhook GET-handshake and
  signature-verification mechanism was *inferred* to be Meta's shared,
  generic Graph API Webhooks mechanism (same as WhatsApp's, already verified)
  rather than independently re-verified against Messenger/Instagram-specific
  docs this round — flagged in the adapter source comments; revisit if this
  ever needs to go live and the behavior doesn't match.

## Known defects

- ~~**Store-name inconsistency**~~ — **fixed 2026-08-29 (in two passes).** First
  pass fixed the `store.name` data field (`src/data/enquiries.js`) but missed
  that "Midas Paarl" was *also* hardcoded into several user-visible UI strings
  (Settings' Facebook description, the Contacts page subtitle, Inbox's quick-
  reply and AI-draft text, Broadcasts' placeholder) plus file header comments.
  Second pass found and fixed all remaining instances via `grep -rn "Midas
  Paarl" src/` (confirmed clean) and added a regression test
  (`src/__tests__/storeName.test.js`) that greps all source files so this
  class of bug can't silently reappear. Verified live in-browser (Contacts
  and Settings pages) after the fix.
- ~~**Stale brand color in `BRAND_RESEARCH.md`**~~ — **fixed 2026-08-29**. Added a
  correction note at the top of the file pointing to `MIDAS_DOSSIER.md` §6 as
  authoritative (MIDAS Orange, ~#F5631E, not the red originally captured — that
  reading was a misread of a 3M logo in the source page's supplier carousel).
  Preserved the original readings inline, marked superseded, rather than deleting
  them. The running app's own UI already correctly used orange throughout.
- ~~**Stray red hex in source**~~ — **investigated 2026-08-29, not a defect.**
  `avatarColor` is a varied per-contact palette (8+ distinct colors across
  `enquiries.js`/`customers.js`) for visually distinguishing conversations in
  list UIs — unrelated to brand identity. The prior framing of this as a
  brand inconsistency was a mistaken premise; no code change needed.
- **Large single JS bundle**: `vite.config.js` deliberately forces one inlined
  `app.js`/`app.css` (no code-splitting) so the build stays a portable, single-file-
  ish artifact for pitch distribution — `npm run build` warns the resulting chunk is
  714 KB (203 KB gzip). Intentional tradeoff for the current pitch-artifact use case,
  not a bug, but would need reconsideration if this ever becomes a real production app.

## Known blockers

- No real MIDAS backend/system access exists or is expected at this stage — this
  project cannot become more than a demo until/unless a pitch is accepted and a real
  integration scope is negotiated (see VISION.md success criteria).

## Architectural constraints

- Static client-only Vite/React build — see VISION.md "Important constraints".
- `vite.config.js` build output intentionally inlines all bundler-seen assets and
  disables code-splitting/chunking to produce one `dist/app.js` + `dist/app.css` —
  preserve this behavior unless a real reason to change the distribution format
  arises (do not "fix" the bundle-size warning by reintroducing code-splitting
  without checking why single-bundle output was chosen).
- `public/` holds real MIDAS product/category/brand image assets (`.webp`) copied
  verbatim into `dist/` by Vite — these are static assets, not generated.

## Important discoveries

- `dist/` is **not** a separate/stale deliverable — its file timestamps (2026-08-12
  11:49:41–42) exactly match the last-modified timestamps of the current
  `src/pages/*.jsx` files, and a fresh `npm run build` reproduces equivalent output.
  It's ordinary build output that happens to be committed-looking; now gitignored
  (see below) so this ambiguity doesn't recur.
- `.claude/launch.json`'s dev-server config had a stale absolute `cwd` pointing at
  `C:\Users\ERUD1T3\Desktop\MIDAS CRM` — a leftover from before the project moved to
  its current location (`Z:\Projects\MIDAS CRM`). Removed the stale `cwd` (the preview
  tool requires a path relative to the project root anyway, so an absolute `cwd` set
  from a different location would silently break dev-server launches for this
  environment). Dev server verified working after the fix (`npm run dev` on port 5174).

## Current priorities

Steward mode active, driving toward VISION.md's connector-completion priority.
See `PROJECT_TASKS.md` for the live backlog — next up: T4 (wire mock connectors
into the Inbox UI as a real demo action), T5 (server scaffold, blocked on D1),
T6 (Instagram/Facebook adapters).

## Verification status

- `npm run build`: passes (verified 2026-08-29, before and after connector work —
  bundle size unchanged since connectors aren't imported by the UI yet).
- `npm run dev`: verified serving correctly on port 5174 via browser preview,
  screenshot confirms working orange-branded dashboard UI, no console errors.
- `npm test` (vitest, added 2026-08-29): 23/23 passing — covers connector message
  normalization against real documented Meta/SendGrid payload fixtures, mock
  adapter send/receive round-trips, and real-adapter request/response contracts
  against a mocked `fetch` (no real network calls).
