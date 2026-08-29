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
| T1 | Investigate stray `#E4002B` red hex in `MidasContext.jsx` (`avatarColor`) | ready | 3 | — | Inconsistent with corrected MIDAS Orange brand identity; unclear yet if visually significant. See PROJECT_STATE.md known defects. |
| T2 | Decide whether `dist/` demo build (`app/MIDAS-Connect-App.html`, `midas-connect-artifact.html`, `pitch/`) needs regenerating against the store-name fix before next MIDAS-facing pitch | ready | 2 | — | These static exports may have been built before the Paarl→Bredasdorp fix landed and could still show the old name. |
| T3 | No automated tests exist — decide whether a test suite is worth adding for a pitch-demo artifact, or deliberately deferred until post-pitch/real-integration stage | blocked | 4 | — | User-decision item: testing investment may not be worth it for a pre-sale demo. Log resolution here once decided. |

## Completed

| id | title | completed | verification |
|---|---|---|---|
| — | Initialize repository as a git repo (`git init`); add `node_modules/`, `dist/` to `.gitignore` | 2026-08-29 | `git status` clean tree tracked, build artifacts excluded |
| — | Fix stale `.claude/launch.json` dev-server `cwd` (pointed at old pre-move location) | 2026-08-29 | `npm run dev` verified serving on port 5174 via browser preview |
| — | Verify app builds and runs (`npm run build`, `npm run dev`) | 2026-08-29 | Build succeeds; dev server screenshot shows working UI, no console errors |
| — | Fix `store.name` "Midas Paarl"→"Midas Bredasdorp" mismatch in `src/data/enquiries.js` | 2026-08-29 | Dev-server screenshot confirms sidebar/dashboard now match `index.html` title |
| — | Correct stale brand-color reading in `BRAND_RESEARCH.md` (red → orange, per `MIDAS_DOSSIER.md`) | 2026-08-29 | File updated with correction note; original readings preserved, marked superseded |
| — | Fill in `VISION.md` / `PROJECT_STATE.md` from real repo evidence (previously blank template placeholders) | 2026-08-29 | This session |
