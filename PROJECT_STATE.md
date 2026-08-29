# Project State

> Mutable. Reflects actual repository state, not aspiration. Kept concise — this is a
> current-reality summary, not a historical diary. See `PROJECT_TASKS.md` for the work
> queue and `docs/autonomous-session-report.md` (generated per autonomous run) for
> session-level history.

**Last meaningful state transition:** 2026-08-29 — repo initialized as a git
repository and harness ledger files (this file, VISION.md, PROJECT_TASKS.md)
populated from the pre-existing pitch/build content for the first time.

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

## Known defects

- ~~**Store-name inconsistency**~~ — **fixed 2026-08-29**. Root cause: the `store`
  object in `src/data/enquiries.js` had every field (address, phone, email domain,
  its own header comment) pointing to Bredasdorp except `name: 'Midas Paarl'`, a
  stale copy-paste leftover. Changed to `'Midas Bredasdorp'`; verified via dev-server
  screenshot that sidebar and dashboard greeting now agree with `index.html`'s title.
- ~~**Stale brand color in `BRAND_RESEARCH.md`**~~ — **fixed 2026-08-29**. Added a
  correction note at the top of the file pointing to `MIDAS_DOSSIER.md` §6 as
  authoritative (MIDAS Orange, ~#F5631E, not the red originally captured — that
  reading was a misread of a 3M logo in the source page's supplier carousel).
  Preserved the original readings inline, marked superseded, rather than deleting
  them. The running app's own UI already correctly used orange throughout.
- **Stray red hex in source**: `MidasContext.jsx` hardcodes `avatarColor: '#E4002B'`
  (a red) for newly-created enquiry avatars — inconsistent with the corrected orange
  brand identity. Not yet confirmed whether this is visually noticeable in practice
  (avatar colors elsewhere may be assigned differently) — needs a look before calling
  it a real defect vs. an intentional accent color.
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

No active work queued — see `PROJECT_TASKS.md` (empty backlog; add real tasks as
direction is given). The two doc/data inconsistencies found during initial harness
setup (store name, brand-color doc) are already fixed above.

## Verification status

- `npm run build`: passes (verified 2026-08-29).
- `npm run dev`: verified serving correctly on port 5174 via browser preview,
  screenshot confirms working orange-branded dashboard UI, no console errors.
- No automated test suite exists in this repository (no test runner in
  `package.json`, no `*.test.*`/`*.spec.*` files found) — all verification above is
  build/runtime-level, not test-level.
