# Project Tasks

> Local task backlog — used because no issue tracker or Beads installation exists in
> this repository (see VISION.md "Important constraints"). If a real task system is
> ever installed, migrate these and stop maintaining this file in parallel (see
> "Memory Boundaries" in the `autonomous-project-steward` SKILL.md — do not run two
> task systems at once).

Fields: `id`, `title`, `status` (ready/blocked/done), `priority_tier` (1=highest, per
CLAUDE.md §6 ordering used by the steward skill), `depends_on`, `notes`.

| id | title | status | priority_tier | depends_on | notes |
|---|---|---|---|---|---|
| T4 | ~~Wire connectors into the Inbox UI~~ — **done 2026-08-29** | done | — | — | See Completed table. |
| T5 | ~~Stand up `server/` Node/Express backend~~ — **done 2026-08-29** | done | — | — | See Completed table. Real accounts/API keys still needed from the user to actually go live (D1 remains open on that point). |
| T6 | ~~Add Facebook/Instagram connector adapters~~ — **done 2026-08-29** | done | — | — | See Completed table. |
| T7 | Point `replyEnquiry`/`simulateInboundMessage` at `POST /api/send` (the server) instead of the client-side mock adapters directly, once there's a real server deployed | blocked | 6 | server hosting decision (D1) | Intentionally deferred — today's mock-direct approach demos correctly with zero infra; only worth doing once a real server exists to call. |
| T9 | Fixed remaining "Midas Paarl" references across the UI (6 user-visible strings + 8 file-header comments) that the earlier store-name fix missed; added a grep-based regression test | done | — | — | See Completed table and LESSONS.md — a real "fixed one occurrence, not the bug class" lesson. |
| T1 | ~~Investigate stray `#E4002B` red hex~~ — **resolved 2026-08-29, no change needed** | done | — | — | See Completed table — was a mistaken premise, not a real defect. |
| T2 | Regenerate `midas-connect-artifact.html` (confirmed stale — see notes) | ready | 5 | — | **Investigated 2026-08-29**: `app/MIDAS-Connect-App.html` (built Jul 19) and `pitch/MIDAS-Connect-Proposal.html` never had the bug (say "Bredasdorp" correctly). Only `midas-connect-artifact.html` (built Aug 12, same timestamp as the last `dist/` build) is stale — confirmed 4 occurrences of "Midas Paarl", zero "Midas Bredasdorp". It's a fully self-contained single-file export (all assets base64-inlined, ~4.1MB) with no reproducible build script in this repo (not produced by `npm run build`, which outputs 3 separate files since `public/` images aren't inlined by Vite's own asset pipeline) — regenerating it means writing new single-file-bundling tooling (e.g. `vite-plugin-singlefile` + a base64-inlining pass for `public/`), not just re-running an existing command. Deprioritized below connector work since the two pitch materials that don't have the bug already cover the immediate sales-facing need. |
| T3 | No automated tests existed — **resolved 2026-08-29**: added vitest + a real test suite for the new connector layer (23 tests). Extend coverage as new modules are added; not otherwise revisited. | done | — | — | See Completed table. |

## Completed

| id | title | completed | verification |
|---|---|---|---|
| — | Initialize repository as a git repo (`git init`); add `node_modules/`, `dist/` to `.gitignore` | 2026-08-29 | `git status` clean tree tracked, build artifacts excluded |
| — | Fix stale `.claude/launch.json` dev-server `cwd` (pointed at old pre-move location) | 2026-08-29 | `npm run dev` verified serving on port 5174 via browser preview |
| — | Verify app builds and runs (`npm run build`, `npm run dev`) | 2026-08-29 | Build succeeds; dev server screenshot shows working UI, no console errors |
| — | Fix `store.name` "Midas Paarl"→"Midas Bredasdorp" mismatch in `src/data/enquiries.js` | 2026-08-29 | Dev-server screenshot confirms sidebar/dashboard now match `index.html` title |
| — | Correct stale brand-color reading in `BRAND_RESEARCH.md` (red → orange, per `MIDAS_DOSSIER.md`) | 2026-08-29 | File updated with correction note; original readings preserved, marked superseded |
| — | Fill in `VISION.md` / `PROJECT_STATE.md` from real repo evidence (previously blank template placeholders) | 2026-08-29 | This session |
| — | Research real WhatsApp Cloud API + SendGrid Inbound Parse/Mail Send payload shapes (2 parallel background agents) | 2026-08-29 | Findings cited inline in `src/connectors/*` source and `docs/CONNECTORS.md` |
| — | Add vitest as the project's test runner (none existed) | 2026-08-29 | `npm test` runs; `npm audit fix` also applied for a non-breaking react-router advisory |
| — | Build the connector architecture: unified message schema, adapter interface, WhatsApp + email normalize/mock/real adapters, registry | 2026-08-29 | 23 tests passing (`npm test`); `npm run build` still clean, bundle size unaffected (not yet imported by UI) |
| T4 | Wire connectors into Inbox UI: `replyEnquiry` now calls the real adapter's `sendMessage` for WhatsApp/email enquiries; new "Simulate incoming" button calls `simulateInbound` | 2026-08-29 | 27 tests passing (4 new integration tests in `src/context/__tests__/MidasContext.test.jsx` using `@testing-library/react` + jsdom); `npm run build` clean; live browser click-through confirmed both directions append real adapter-routed messages with no console errors |
| T5 | Built `server/` (Express): config.js/adapters.js/app.js/index.js, hosting the real WhatsApp/email adapters behind webhook + send endpoints; `server/ENV_TEMPLATE.md` documents required env vars (real `.env.example` blocked by this project's own secret-file security hook — respected, not routed around) | 2026-08-29 | 37 tests passing total (10 new in `server/__tests__/app.test.js` via supertest, covering unconfigured-501 and configured-real-contract states); also smoke-tested with the real process running and real `curl` requests, not just supertest |
| T1 | Investigated stray `#E4002B` red hex — **not a defect**: `avatarColor` is a varied per-contact palette (8+ distinct hex values across `enquiries.js`/`customers.js` — blue, amber, green, purple, pink, etc.) used to visually distinguish conversations in list UIs, unrelated to brand identity. PROJECT_STATE.md's prior framing of this as a "brand inconsistency" was a mistaken premise. | 2026-08-29 | Evidence: `grep -n avatarColor` across `src/` shows the full palette; no single "brand accent" usage exists anywhere. |
| T9 | Fixed remaining "Midas Paarl" references (6 user-visible strings, 8 comments) across the UI; added `src/__tests__/storeName.test.js` regression guard | 2026-08-29 | 64 tests passing; live browser check on Contacts + Settings pages confirmed correct text |
| T10 | Added demo-state persistence: `src/persistence/localStorageStore.js` (defensive, never throws) + `MidasContext.jsx` hydrate-on-mount/save-on-change + a "Reset demo" button in Settings | 2026-08-29 | 73 tests passing (6 new); live browser check confirmed a real full-page reload preserved a simulated message. Reset button's `confirm()` dialog not click-through-verified live (auto-dismisses in this browser automation) — `resetDemoData()` itself is directly unit-tested instead. |
| T6 | Added Facebook + Instagram connectors following the WhatsApp/email pattern: shared `src/connectors/meta/normalizeMessaging.js` core (both share Meta's `entry[].messaging[]` webhook envelope, verified via research against Meta's own Messenger/Instagram docs), thin per-channel normalize/mock/real adapters, wired into `registry.js`, `MidasContext.jsx` (`CONNECTED_CHANNELS`, new `resolveChannelAddress` helper for contacts with no CRM record — walk-in social contacts), Inbox UI, and `server/` (2 new webhook routes via a shared `registerMetaWebhook` helper) | 2026-08-29 | 58 tests passing total (11 new connector tests, 2 new context integration tests, 6 new server tests); `npm run build` clean; live browser click-through on an Instagram enquiry with no customer record confirmed the fallback address resolution works end-to-end |
