# LESSONS.md

> Detailed incident history and rationale behind CLAUDE.md's and `.claude/rules/`'s
> current rules — read when you need the "why," not loaded into every session
> automatically. This is the institutional-history/evidence tier of the two-tier
> kernel architecture: CLAUDE.md and `.claude/rules/` hold the compressed, always-
> needed rule; this file holds the full incident that produced it, preserved
> without further summarization so nothing is lost.
>
> Blank by design, same as `PROJECT_STATE.md`/`PROJECT_TASKS.md` — this project
> hasn't hit any real incidents yet. Entries accumulate here as real lessons
> surface (see the standing mandate below); don't invent history to fill this in.

---

## Standing mandate: Automatic Lesson Capture

A "real lesson" is a correction, gap, or surprising discovery about how to do this
work correctly — surfaced by the user, by an external review, or self-discovered —
that would change future behavior if remembered. It is distinct from a one-off slip
with no generalizable cause (e.g. a single typo).

When a real lesson surfaces, without waiting to be asked: state it plainly, classify
it per CLAUDE.md §6's table to pick the correct artifact (rule / kernel / auto-memory
/ skill), record it immediately in the same turn, and check first whether an existing
entry already covers it (strengthen/link rather than duplicate). Abstract to the
reusable *principle* a failure reveals, not just the specific instance — the instance
belongs here as evidence; the compressed, generalized rule belongs in CLAUDE.md or the
relevant `.claude/rules/` file.

Each entry below should be self-contained: what happened, what was wrong about the
prior approach, what the fix is, and where the compressed rule now lives (CLAUDE.md
section or rule file). Keep entries dated so staleness is easy to judge later.

---

<!-- Real incidents get appended below this line as they happen. -->

## 2026-08-29 — Stale absolute `cwd` in `.claude/launch.json` after project move

**What happened:** This project was previously located at
`C:\Users\ERUD1T3\Desktop\MIDAS CRM` and later moved to `Z:\Projects\MIDAS CRM`.
`.claude/launch.json`'s `midas-dev` config still had `"cwd": "C:\\Users\\ERUD1T3\\
Desktop\\MIDAS CRM"` pointing at the old location. The dev-server preview tool
also independently requires `cwd` to be a relative path within the project root —
so the stale absolute path would have failed regardless, but the deeper issue is
that nothing re-validates `launch.json` after a directory move.

**Why it matters:** A `runtimeExecutable`/`runtimeArgs`/`port` config can look
correct at a glance while an unrelated `cwd` field silently breaks every dev-server
launch, and the failure mode (a generic "cwd must be a relative path" or a spawn
against a nonexistent directory) doesn't obviously point back to "this project got
moved." Any project that gets relocated on disk is at risk of the same drift.

**Fix applied:** Removed the stale `cwd` key entirely (the tool defaults to the
project root, which is correct for this template's single-app layout).

**Generalized rule:** After moving/copying a project directory, check
`.claude/launch.json` (and any other config carrying an absolute path) for drift
before assuming the dev-server preview tooling still works — don't wait for a
failure to notice. No new persistent rule file needed for this alone; captured here
per CLAUDE.md §6 ("one-off mistake → usually no persistent rule" combined with "the
principle is worth remembering, not proceduralizing").
