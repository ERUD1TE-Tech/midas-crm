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

## 2026-09-09 — Two real bugs found only by actually running the RLS proof tests against a live database

**What happened:** The multi-tenant RLS build (schema, roles, tests) was written
and committed as "code-complete" while genuinely blocked on Docker for live
verification (see the entry above). Once a real Postgres became reachable
(Neon), the RLS proof tests were finally run for real — and immediately
found two real, previously-unverified bugs:

1. **Test-harness bug**: `describe.runIf(dbAvailable)` was gated on a variable
   only ever set inside an async `beforeAll` — but `runIf`'s condition is
   evaluated *synchronously at file-collection time*, before any `beforeAll`
   hook has run. `dbAvailable` was therefore always still its initial `false`
   when read, so the entire RLS test suite had been silently skipping itself
   on every single run since it was written — including in this same session
   before a live database existed. Fixed by moving the connectivity check to
   module scope with a top-level `await`, which resolves before collection
   reads it.
2. **Real security bug, found only once the tests could actually run**: with
   the harness bug fixed, the "unscoped query returns only one tenant's rows"
   test immediately *failed* — RLS was not enforcing isolation. The cause:
   Neon's database-owner role (and, it turned out, *every* role Neon
   provisions through its own management API) carries `rolbypassrls = true`
   by platform default. `FORCE ROW LEVEL SECURITY` on the tables only closes
   the *table-owner* bypass loophole — it has no effect on a role with the
   separate `BYPASSRLS` attribute, which is Postgres's actual "ignore RLS
   entirely" flag. The application had been designed to assume RLS would
   apply to whatever role held the credentials, without ever checking that
   role's own `rolbypassrls` value.

**Why it matters:** Both bugs are exactly the shape CLAUDE.md §7 warns about —
"code-complete, tests exist" was never the same claim as "verified," and this
project's own docs said so plainly (D3/T11) rather than rounding up. But it's
worth naming precisely *why* the gap was real and not just theoretical: a
test suite that always silently skips itself looks identical, in every CI
summary, to a test suite that has nothing to test yet — there is no failure
signal at all, just an absence that's easy to read as "not applicable right
now" instead of "structurally broken." And a security control that was never
actually exercised against a real adversarial case (an unscoped query) can
look completely correct by inspection — the schema, the `FORCE` keyword, the
`SET LOCAL` session-context plumbing were all individually well-reasoned —
while still failing completely for a reason (the connecting role's own
platform-level attribute) that lives entirely outside the code being
reviewed.

**Fix applied:**
1. `describe.runIf` condition now computed via top-level `await`, not inside
   `beforeAll` (`server/__tests__/tenant.test.js`).
2. A dedicated, non-bypass application role (`midas_app_sql`) was created via
   plain SQL `CREATE ROLE ... NOBYPASSRLS` (Neon's management-API role
   creation cannot be given this attribute, and `ALTER ROLE ... NOBYPASSRLS`
   on an already-provisioned Neon role is rejected outright — creating a
   *new* role via raw SQL with the attribute set at creation time is the only
   path that works on Neon). The application now connects as this restricted
   role, with only the specific `SELECT`/`INSERT`/`UPDATE`/`DELETE` grants it
   needs — never as the database owner role.
3. Re-ran the full test suite against the fixed role: all 8 real RLS tests
   pass, including the deliberately-unscoped-query proof.

**Generalized rule:**
- **A `runIf`/`skipIf` gate must be computed synchronously (or via top-level
  `await`) at the same phase Vitest evaluates it — never inside a `beforeAll`.**
  If a test file's own conditional-skip logic has never been seen to
  actually *run* the gated tests, don't trust that "it's just skipping
  because the dependency is unavailable" without checking whether it could
  ever have run them at all.
- **Never assume a database role has appropriately scoped RLS-relevant
  attributes — check `rolbypassrls` (and `rolsuper`) directly, for the
  specific role the application actually connects as, on the specific
  provider being used.** Managed Postgres providers (confirmed here for
  Neon) may grant elevated roles by default in ways that silently defeat an
  otherwise-correct RLS design; this is provider policy, not something
  visible from the schema. Building `FORCE ROW LEVEL SECURITY` into the
  schema was necessary but not sufficient — it protects against the
  table-owner bypass, a different and narrower loophole than `BYPASSRLS`.
  See `docs/MULTI_TENANCY.md`'s updated role-provisioning section.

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

## 2026-09-09 — Browser console history accumulates across every restart in a session; a "reproduced" error can be stale noise, not a live bug

**What happened:** While verifying the tenant-scoping fix, `read_console_messages`
showed a cascade of `"useMidas must be used inside MidasProvider"` errors right
after a login that had otherwise clearly succeeded (the page text showed the
correct, real, tenant-scoped data). Restarting the dev server and reloading
still showed the same errors, which looked like confirmation of a real,
reproducible bug — until checking the *full* (not just the last-10) console
history showed 294 accumulated messages spanning many `preview_start`/
`preview_stop`/reload cycles from earlier in the same session, including
`"server connection lost, polling for restart"` events exactly where the
suspicious errors clustered. The errors were real — but from an *old* page
instance whose dev-server connection died mid-render during an earlier
restart, not from the current, working page. Opening a genuinely fresh tab
(not reusing the one with polluted history) and reproducing from there showed
zero errors, confirming the fix actually was correct.

**Why it matters:** `read_console_messages` on a long-lived tab accumulates
for the tab's entire lifetime, not per-navigation or per-reload. In a session
that restarts a dev server or preview many times (an ordinary and healthy
verification pattern), a single tab's console history becomes an unreliable
signal for "does this reload have a bug" — a real error from restart #3 reads
identically to a real error from restart #9's current state. Trusting it
without checking recency/context would have led to declaring a real,
already-shipped-correctly fix as broken, or chasing a phantom bug that only
existed in a torn-down page.

**Fix applied:** Opened a fresh tab (`tabs_create`) for the final verification
pass instead of continuing to reuse the same tab across the whole debugging
session, and confirmed zero console errors there — the actual, trustworthy
signal.

**Generalized rule:** When verifying a fix that follows several restart/reload
cycles in the same browser tab, don't trust `read_console_messages` output at
face value — check whether entries are recent/contextually relevant (e.g. sit
near a `"server connection lost"` line, or reference an old timestamp/query
string) before treating them as live evidence of a bug. For a genuinely clean
verification read after multiple restarts, prefer a fresh tab over the
long-lived one, the same way a real user wouldn't be staring at accumulated
devtools history from three server restarts ago either.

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
