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
| T6 | Add Instagram/Facebook connector adapters following the WhatsApp/email pattern | ready | 5 | T4 | Meta's Messenger/Instagram Messaging APIs share most of WhatsApp Cloud API's webhook shape per `docs/CONNECTORS.md`. |
| T1 | Investigate stray `#E4002B` red hex in `MidasContext.jsx` (`avatarColor`) | ready | 6 | — | Inconsistent with corrected MIDAS Orange brand identity; unclear yet if visually significant. See PROJECT_STATE.md known defects. |
| T2 | Decide whether `dist/` demo build (`app/MIDAS-Connect-App.html`, `midas-connect-artifact.html`, `pitch/`) needs regenerating against the store-name fix before next MIDAS-facing pitch | ready | 5 | — | These static exports may have been built before the Paarl→Bredasdorp fix landed and could still show the old name. |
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
