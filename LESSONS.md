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

## 2026-08-29 — Fixing one occurrence of a wrong value is not the same as fixing the bug class

**What happened:** An earlier session fixed `store.name` in `src/data/enquiries.js`
from the stale "Midas Paarl" to "Midas Bredasdorp" and declared the store-name
inconsistency resolved, verified via one screenshot (sidebar + dashboard
greeting). A later steward cycle found "Midas Paarl" still hardcoded into six
*other* user-visible strings across the app (Settings' channel description,
Contacts' page subtitle, Inbox's quick-reply button text, Inbox's AI-draft
fallback text, Broadcasts' placeholder text) plus eight file-header comments
— none of which the single data-field fix touched, because they were
independent string literals, not derived from `store.name`.

**Why it matters:** Verifying a fix by checking the specific spot you changed
(and one or two obviously-related UI elements) proves that spot is fixed — it
says nothing about whether the same wrong value is duplicated elsewhere in the
codebase as independent literals. A "fixed" status recorded in `PROJECT_STATE.md`
after only a partial fix creates false confidence that gets carried forward
(exactly what happened here — the item was marked done and moved past).

**Fix applied:** `grep -rn "Midas Paarl" src/` across the *entire* source tree
before considering the class of bug resolved, not just the one file that
prompted the investigation. Fixed all six user-visible instances plus the
comments, and added `src/__tests__/storeName.test.js` — a regression test that
greps all source files for the stale name — so this can't silently reappear
in a future edit without a test failure surfacing it.

**Generalized rule:** When fixing a wrong hardcoded value (a name, a URL, a
color, any literal that "should" be consistent across a codebase), grep the
whole tree for the wrong value *before* declaring the fix complete — don't
stop at the one occurrence that prompted the investigation. For anything
likely to be duplicated as independent string literals rather than derived
from one source of truth, consider adding a cheap regression test (a grep-based
test, as here, costs almost nothing and catches silent reintroduction) rather
than trusting future editors to remember the constraint. Ties to CLAUDE.md §7
(Verification) — "verified" should mean the actual scope of the claim was
checked, not just the specific instance that was top of mind.

## 2026-09-05 — Docker Desktop crashes on launch on this machine; don't retry blindly, check logs and stop after a genuine reproduction

**What happened:** Building multi-tenant support needed a real Postgres to
verify Row-Level Security actually enforces isolation (not just that the SQL
was written correctly). Docker was chosen over a native install since the
CLI was already present. `docker ps` failed with a named-pipe connection
error; launching Docker Desktop and waiting did not resolve it. Checking
`%LOCALAPPDATA%\Docker\log\host\monitor.log` revealed the real cause: the
app was crashing with an unhandled "Docker Desktop encountered an unexpected
error and needs to close" — not slow-starting. A clean process-kill-and-
relaunch was tried once as a reasonable single retry; it crashed identically
at the same point, confirming this is a reproducible local environment
failure, not a timing fluke. Separately, `wsl -l -v` showed WSL2 had no
installed distributions, which is very likely the actual root cause (Docker
Desktop's WSL2 backend needs one) — `wsl --update` was run and helped move
WSL itself forward, but didn't fix the crash on its own within a reasonable
number of attempts.

**Why it matters:** It would have been easy to either (a) keep blindly
retrying `docker ps` in a loop hoping it would eventually come up, wasting
turns with no new information, or (b) give up and silently skip
verification without recording why. Neither is correct. The right move —
actually taken here — was: reproduce twice to confirm it's a real failure
not a timing issue, read the tool's own logs to find the actual error
instead of guessing, try one plausible fix (`wsl --update`) once, and then
stop and report the blocker honestly rather than either loop forever or
fabricate a "verified" claim.

**Fix applied:** None yet — this needs the user's own machine repaired
(Docker Desktop reinstall/repair, or a system restart to let the WSL kernel
update fully apply) or an alternative reachable Postgres. Logged as D3 in
DEFERRED_DECISIONS.md and T11 in PROJECT_TASKS.md, both explicit that this
blocks *verification*, not the underlying code, which is complete and ready
to run the moment Postgres is reachable.

**Generalized rule:** When a required local dependency (a database, a
container runtime, any dev-environment service) fails to become available:
(1) check the tool's own logs before assuming it's just slow — a crash
disguised as a hang wastes far more time if mistaken for one; (2) reproduce
at most twice with a genuinely different attempt each time (not the identical
action hoping for a different result) before concluding it's a real,
reproducible environment failure; (3) never let an environment blocker turn
into a fabricated verification claim — log it plainly, mark the dependent
work as unverified (not "done"), and hand the actual blocker back to the
user rather than the vague symptom. This is CLAUDE.md §7's "Never manufacture
verification" applied to infrastructure availability, not just test results.
