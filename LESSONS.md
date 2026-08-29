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

## 2026-08-29 — `python`/`python3` shell aliases are Windows Store shims on this machine, not real interpreters

**What happened:** Running `python3 -c "..."` (and plain `python`) from the Bash
tool in this environment fails with "Python was not found; run without arguments
to install from the Microsoft Store" (exit code 49), even though a real Python
3.12 install exists at `C:\Program Files\Python312\python.exe`. `where python`/
`where py` surface several candidates, some of which are the same non-functional
Store aliases.

**Why it matters:** This isn't specific to MIDAS Connect — it's a property of the
Windows machine itself, so it will recur any time a skill/tool invocation here
needs to shell out to Python (e.g. calling `discord_bridge.py`'s functions, or any
other `Z:\Projects\Tools\*` Python-based tool). A script that "worked when the
tool's own README was written" can still fail here purely because of which
`python` binary the shell resolves first — not because the tool itself is broken.

**Fix applied:** Invoke the real interpreter by its full path,
`"C:\Program Files\Python312\python.exe"`, rather than relying on `python`/
`python3` resolving correctly.

**Generalized rule:** On this machine, when a Python-based shared Tool
(`discord-bridge`, `scavenge-scout`'s `scout.py`, `skunkworks-freeinference`,
etc.) needs to be invoked from a shell tool, use the full interpreter path
rather than bare `python`/`python3` — verify with `where python` if unsure which
path is real. Not proceduralized into a rule file since it's a one-line
operational fact, not a decision procedure; captured here so it isn't
rediscovered by trial and error each time a new project hits it.
