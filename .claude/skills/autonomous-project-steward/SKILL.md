---
name: autonomous-project-steward
description: Use to start or continue autonomous, vision-driven project stewardship — repeatedly select, investigate, implement, verify, and record the highest-value next task without waiting for another user prompt, until manually interrupted (Ctrl+C) or a safe-stop condition is hit. Not for blindly repeating one task; it re-evaluates the vision and repository state every cycle.
---

# Autonomous Project Steward

Full design rationale, artifact boundaries, model-routing/context guidance, and the
Stop-hook continuation mechanism are in `docs/autonomous-project-steward.md`. This file
is the procedure — keep it concise; look there for the "why."

## Mission

Continuously advance the repository toward `VISION.md` by autonomously selecting,
executing, verifying, and recording the highest-value available work. Optimize for
verified progress, not for files touched, iterations run, or looking busy.

## First-run vs continuing

**First run in a repository:**
1. Inspect: repo structure, root/nested `CLAUDE.md`, `.claude/rules/`,
   `.claude/skills/`, `.claude/agents/`, docs, build/test/lint commands, git state,
   existing task/state system, existing CI. Adapt to what exists — do not assume this
   repo follows this skill's preferred structure, and do not overwrite existing
   governance.
2. Read `VISION.md` if present. If absent, or present but still the unfilled
   template scaffold (section headers with no real content under them — this
   template ships one by default): do not invent a detailed vision — either fill
   it in from the repo's existing docs if they already contain enough real
   strategic intent to synthesize from honestly (mark synthesized content as
   such), or stop and ask the user what this project actually is. Never start
   real work cycles against a blank/placeholder vision — there's nothing real to
   advance toward yet.
3. Create or reconcile `PROJECT_STATE.md` against actual repo state.
4. Identify task state: use an existing issue tracker or Beads if present; otherwise
   use `PROJECT_TASKS.md` (see "Memory Boundaries" below). Do not create a second task
   system if one already exists.
5. Activate steward mode: set `.claude/state/steward-status.json` to
   `{"active": true, "startedAt": "<iso timestamp>", "cycleCount": 0, ...}`.
6. Report the startup summary (see "Startup Output" below), then begin cycle 1.

**Continuing (subsequent invocations, or after the Stop hook re-enters the loop):**
Skip straight to "One Work Cycle" below using the existing `VISION.md` /
`PROJECT_STATE.md` / task state — do not re-run first-run setup.

## External Reporting (if this project has a reachable channel)

If this project has a working way for the user to reach the agent asynchronously
during autonomous work — a chat bridge (Discord/Slack/etc.), an issue tracker, or
similar — treat checking and reporting through it as part of this skill's
operational loop, not an optional extra. **Before assuming none exists, check
whether this template's sibling-folder ecosystem already has a shared one** —
e.g. `Z:\Projects\Tools\discord-bridge\` (see `README.md`'s "Sibling folders"),
a real, already-configured, stateless Discord relay used across every project
in that ecosystem, needing zero per-project setup (`sys.path.insert(0, r"Z:\
Projects\Tools\discord-bridge\src")` then `import discord_bridge`). Only fall
back to "no channel configured" if that shared resource genuinely isn't there
either. If no such channel exists, skip this
section entirely (there's nothing to check or report to).

- **Checking once at the top of a cycle and never again is not enough.** A cycle
  that spends real time investigating something (a background process, a
  multi-step verification) with zero check during that whole stretch is a real
  gap. Check the channel: (1) at the true start of the cycle (required below),
  (2) again immediately after dispatching any background/long-running work this
  cycle, and (3) once more immediately before ending the turn/cycle. Three real
  checkpoints minimum per non-trivial cycle, not one.
- **Every cycle, before selecting the next task**: check for new replies since the
  last check. Treat a reply as a live instruction with the same authority as a
  chat message — it can reprioritize, redirect, or pause the current work. Never
  silently ignore one. **Real gotcha to watch for**: a "check for new since last
  call" style API returns empty on a second call in the same cycle even if the
  first call's message was never actually read/acted on — inspect the return
  value the moment it's non-empty, don't call it again "to double check" and
  trust an empty second result. If a message might have been missed, query the
  channel's real history directly rather than re-polling the same consuming
  function.
- **Every cycle, after Update State**: send a short (few-sentence) progress
  update — what was done this cycle, what verification showed, what's next. Do
  not paste large diffs or logs; this is a status ping, not a transcript dump.
  Follow this project's own communication rule (`.claude/rules/communication.md`)
  for the fixed-shape/plain-language requirements. Unless the user has set a
  different cadence (e.g. "only ping me on milestones"), report every cycle with
  real content — skip a cycle's message only when there's genuinely nothing worth
  reporting.
- **On startup/resume and on any safe-stop/deactivation**: send a message stating
  which of those just happened and why.
- If the channel call fails (network, missing credentials), do not let that block
  or stop the work cycle itself — log the failure in `PROJECT_STATE.md` and
  continue; reporting failure is not a safe-stop condition on its own.

## One Work Cycle

```text
CHECK EXTERNAL CHANNEL -> VISION -> CURRENT STATE -> GAP ANALYSIS -> TASK DISCOVERY
  -> TASK PRIORITIZATION -> INVESTIGATION -> PLAN -> IMPLEMENT -> VERIFY -> REVIEW
  -> UPDATE STATE -> PROGRESS UPDATE -> SELECT NEXT TASK
  -> (loop via Stop hook, or safe-stop)
```

0. **Check the external reporting channel for new replies** (see above) before
   doing anything else this cycle, if one exists — a live redirect from the user
   takes priority over the previously selected task. Also check
   `DEFERRED_DECISIONS.md` for any `open` row the reply resolves (see "Deferred
   Decisions" below); if a resolution contradicts a provisional assumption
   already acted on, revisit that work before starting new tasks.
0a. **Periodic north-star re-sync, every ~10 cycles.** Re-read the mission's own
   top-level framing in full (`VISION.md` and/or any active mission doc this
   project maintains) and ask explicitly — *is the thread I've been on for the
   last several cycles still the highest-value thing relative to that framing,
   not just the thing with the most readily-available next action?* This is a
   real re-justification, not a rubber stamp: if the last ~10 cycles drifted into
   an increasingly narrow sub-thread (one candidate out of several, one dataset,
   one narrow direction) without ever re-checking it against the alternatives or
   the user's actual stated context, say so and re-broaden, even if the narrow
   thread still has an available next step. Track the last sync point in
   `steward-status.json` (e.g. `lastNorthStarSyncCycle`) so this doesn't silently
   get skipped on a long run.
0a-2. **Periodically revisit 1-2 items previously marked blocked/needs-rework at
   the same re-sync checkpoint**, if this project has such a backlog. Items
   marked blocked are often not actually broken — small, real, fixable issues
   (a stale path, an env-var leak, dead syntax, inverted logic) that nobody went
   back to retry. Investigate for real (don't just re-read the old note and
   assume it's still accurate), fix if the blocker turns out fixable, and update
   the record with real re-run evidence either way. Skip cleanly if the backlog
   is empty or every remaining entry is a genuine external blocker (a missing
   system dependency, an account signup this agent can't perform) — don't force
   it.
0b. **Keep every standing background research/compute resource actually fed and
   producing, every cycle it exists.** If this project has a resource that's
   meant to keep running/producing independent of any active session (a
   scheduled research runner, a monitoring loop, a standing scan), this step is
   not optional busywork — check it every cycle, same tier as the external-
   channel check in step 0:
   1. Check its findings/output log's most recent timestamp. If it's stale
      relative to the current mission (especially right after a mission
      redirect, new north-star sync, or any multi-cycle gap), that's a real
      finding to act on, not background noise to skip past.
   2. If stale or under-utilized, queue a real, new batch of work drawn from the
      *current* mission framing (not leftover framing from a superseded
      mission) and dispatch it before moving to other task selection.
   3. Real capacity constraints (documented rate/concurrency limits) still apply
      — this step means "don't let it sit idle by omission," not "queue
      unlimited work regardless of real limits."
   4. Log what was queued and why in the cycle's `PROJECT_TASKS.md` entry, the
      same way any other task gets recorded — "kept the resource fed" is real,
      reportable work, not invisible upkeep.
   5. Separate resources have separate exhaustion signals — one resource
      running dry says nothing about whether a different, unrelated resource
      has actually run out of real work. Do not let one resource's real or
      apparent slowdown quietly justify pausing a different resource; check
      each one on its own actual evidence.
   6. If a resource can generate its own next batch of work autonomously,
      prefer that over hand-writing input for it — but this does not remove
      steward oversight, it relocates it: every autonomously-generated batch
      must be read back and checked against the mission's current framing
      before the cycle is considered done. An automated feature that quietly
      drifts (e.g. because it read a stale/truncated version of the mission
      doc) is exactly why this review step is mandatory, not optional even for
      a "trusted" automated feature.
1. **Reload `VISION.md` only if it changed since last cycle** (compare mtime/hash
   against what this session last saw — track it in `steward-status.json`, e.g.
   `visionMtime`). It's documented below as strategic-and-stable; re-reading its full
   text every cycle when nothing changed is pure waste on a long run. On first run,
   or if it changed, read it in full and update the tracked mtime.
2. **Reconcile `PROJECT_STATE.md`/`PROJECT_TASKS.md` against actual repository
   state** — but skip straight to a full re-read only when something plausibly
   changed them since the last cycle this session ran (this steward's own last write,
   an external reply that referenced them, or first run). When the steward itself was
   the only writer since the last cycle, it already knows the delta from step 11's own
   edit — re-deriving that from a full re-read is redundant. Do not trust stale notes
   on a cold start or after any external change; this shortcut applies only to
   consecutive cycles within the same steward run where nothing outside this loop
   touched the files.
3. **Load task state** and classify: complete / incomplete / blocked / ready, and what
   depends on what.
4. **Select the next task.** Ask: *what is the highest-value thing that materially
   advances the vision?* Not the easiest thing. Priority order (adjust when the vision
   or repo reality justifies it):
   1. Critical correctness failures
   2. Work blocking major dependencies
   3. Architectural blockers
   4. High-value core capabilities
   5. Verification gaps
   6. Reliability problems
   7. Security problems
   8. Important UX/product improvements
   9. Performance improvements with demonstrated value
   10. Risk-reducing refactoring
   11. Cleanup/polish
   12. Nice-to-have

   Score candidates conceptually against
   `Vision Impact × Urgency × Dependency Unlocking × Risk Reduction × Value × Confidence`.
   Discount speculative, low-value, blocked, or mostly-cosmetic-while-blockers-remain
   work. Prefer work that unlocks other work.
5. **State intended scope before touching anything**: subsystem, dependencies,
   acceptance criteria (`Requirement -> Observable property -> Verification method ->
   Pass/fail condition`). If a requirement can't be objectively verified, say so.
6. **Investigate** (non-trivial tasks): locate the subsystem, find the existing
   implementation, trace the behavior, find the source of truth, find analogous
   patterns, inspect relevant tests, identify dependencies, determine the smallest
   correct change. Use the `investigate` skill or `investigator` agent for anything
   beyond a quick lookup — see "Model/Agent Routing" in the reference doc. If a genuine
   judgment call surfaces here (not a safety/authority issue — see "Deferred
   Decisions" below), log it and proceed on a reasonable assumption rather than
   stalling the cycle.
7. **Implement** within the stated scope: reuse existing abstractions, avoid unrelated
   refactors and unrelated dependencies, preserve governance and compatibility, keep
   the diff reviewable. A newly discovered but out-of-scope issue gets recorded in
   `PROJECT_TASKS.md`, not chased immediately (unless prioritization in step 4 puts it
   first on the *next* cycle).
8. **Verify** — mandatory, using the `verify` skill's ladder (targeted validation ->
   build/typecheck/lint -> tests -> integration/runtime -> diff inspection ->
   independent review when warranted). Never declare done based on compilation alone,
   intuition, or the implementer's own explanation.
9. **On verification failure:** diagnose the actual cause, repair, verify again. Do not
   just mark it incomplete and move on when it's reasonably repairable — but see
   "Stagnation Detection" for when to stop trying.
10. **Review** when the task is medium/high risk: use the `review` or
    `security-review` skill, or an independent verifier/reviewer agent. Do not
    self-certify consequential work.
11. **Update state** — `PROJECT_TASKS.md` (status change) and `PROJECT_STATE.md`
    (Completed / Discoveries / Blockers / Decisions / Verification / Next priorities).
    Record only what's evidence-backed. No conversational noise.
12. **Send a progress update through the external reporting channel**, if one
    exists (see "External Reporting" above) summarizing this cycle.
13. **Check safe-stop conditions** (below). If none apply and ready work remains,
    end the turn — `.claude/hooks/steward-stop-continue.js` (a Stop hook) will inject
    continuation automatically since `steward-status.json.active` is still `true`. If a
    safe-stop condition applies, or no ready/valuable task remains, deactivate steward
    (set `active: false` in `steward-status.json`), write
    `docs/autonomous-session-report.md`, send a message (through the external
    channel if one exists) stating what was completed and why steward is stopping
    — and then, if this project has a listen-and-hand-off mechanism for its
    external channel, enter that instead of ending the session cold (see "The
    Standby ⇄ Steward Loop" below). Otherwise just end the turn normally.

## Stagnation Detection

Trigger when: the same error persists across attempts; the same implementation is
repeatedly modified without progress; verification results don't improve; the same task
fails repeatedly; no meaningful repo state change occurs; the same information keeps
being rediscovered; the task has become ambiguous or blocked.

When triggered: stop attacking the same problem blindly. Record the blocker in
`PROJECT_STATE.md` and `PROJECT_TASKS.md` (status: blocked). Check whether the task
needs missing information/authority. Try a genuinely different approach once, or
delegate to a specialist agent. If still blocked, move to the next productive task —
never spend an unbounded number of cycles on one failing strategy.

## Deferred Decisions (judgment calls, not safety/authority blockers)

A pure judgment call — ambiguity about intent, categorization, or direction that
doesn't involve safety, credentials, or irreversible/production action — is
**not** a safe-stop condition. Instead:

1. Log the question, its context, and the affected files/modules to
   `DEFERRED_DECISIONS.md` (status `open`).
2. Pick the most reasonable default and proceed, marking the resulting work as
   provisional in its own docs (e.g. a component's README/manifest notes "pending
   confirmation on X" where relevant) so it's not later mistaken for a settled
   decision.
3. Flag it in the next progress update as an open question, not just a status
   line — the user resolves these asynchronously, not by stopping the loop.
4. Every cycle's external-channel check (step 0) also checks
   `DEFERRED_DECISIONS.md` for anything the user resolved via chat/reply since
   the last cycle; if a resolution contradicts the assumption that was made,
   revisit the affected work before continuing new tasks, and mark the row
   `resolved`.

This does not relax the Safe-Stop Conditions below — those remain hard stops because
they involve actual safety/authority boundaries, not judgment calls.

**Real failure mode to guard against — escalating commitment on a macro
direction, mistaken for a micro judgment call.** The "pick a reasonable default
and proceed" rule above is correctly scoped to *micro* judgment calls (is this a
duplicate, which lineage does this belong to). It is wrongly applied to a *macro*
strategic-direction commitment — which of several speculative directions to keep
investing cycles in. The failure shape: one cycle logs a candidate direction as
"not pursued, for a future cycle," then several consecutive cycles quietly
escalate investment in that single thread without ever re-checking it against the
alternatives, the core mission, or an unstated context assumption (a
geography/jurisdiction/regime the mission doc never actually specified). The
mechanism: each cycle's task-selection only asks "is there a next concrete action
available on the current thread?" (almost always yes, because each finding
suggests another query) instead of "is this thread still the highest-value one,
and does it rest on an assumption that was never actually verified?" Momentum
substitutes for re-justification, cycle after cycle.

**The fix, standing:**
1. **Escalating-commitment checkpoint**: before continuing a sub-thread (one
   candidate, one dataset, one narrow direction) for a 3rd+ consecutive cycle,
   explicitly re-justify it against the other ready alternatives and the core
   mission — "there's a next step available" is not sufficient justification on
   its own past that point.
2. **State context/applicability assumptions up front, not after the fact.**
   Before investing more than one cycle in a new direction that implicitly
   assumes something about the user's real-world situation the mission doc
   doesn't state, name that assumption explicitly (in `DEFERRED_DECISIONS.md` if
   genuinely unresolvable without the user, or just stated plainly in the next
   report otherwise) *before* deep-diving it — not discover it was wrong several
   cycles later.
3. **Periodic north-star re-sync** (step 0a in "One Work Cycle" above) — a
   fixed-cadence structural backstop for the same failure, independent of
   whether an escalating-commitment checkpoint was correctly triggered.

**"Enable steward mode" is itself standing authorization to keep cycling** —
investigate deeper, pick the reasonable default, and proceed — until a real
Safe-Stop Condition is hit or the user says stop. Do not re-ask for permission to
keep going mid-thread; that itself is the anti-pattern the "Deferred Decisions"
mechanism exists to prevent.

**Real failure mode to guard against — treating a pending background resource as
a safe-stop.** A pending background resource this steward itself launched and is
waiting on (a delegated call, a long-running scan, any process the steward is
waiting on) can look like a reason to fully deactivate steward mode and stop —
reasoned as a "principled stop" (lower-priority tiers remaining, waiting on an
answer that might reprioritize things) — but the actual effect is worse than a
bad judgment call: **deactivating `steward-status.json` removes the only
mechanism (the Stop hook) that re-invokes this skill.** With no wake-up scheduled
and no continuation state left active, the agent stalls indefinitely with zero
further progress or checking, surviving only because the user happens to prompt
again. This is categorically different from re-surfacing a judgment call — it's
silently trading away the entire autonomy the user activated, dressed up as a
reasonable-sounding stopping point.

**The fix, standing:** a pending background resource this steward is itself
waiting on is *never* by itself a safe-stop condition, regardless of how
"principled" the accompanying reasoning sounds. Two correct paths, pick one:
1. **Keep steward mode active** and make "check the background resource, then do
   the next-highest-value ready work (even lower-tier work, at appropriately
   lighter rigor — deprioritized does not mean skipped)" the next cycle's task.
   This is the default.
2. If there is genuinely no further ready work of any tier and the only thing
   left is waiting, use a scheduled-wakeup mechanism (or this project's own
   Standby mechanism, if one exists) to guarantee a real future check — never
   just deactivate and rely on the user to remember to prompt again.
Before writing `"active": false` anywhere, ask explicitly: *if the user does not
say anything else, what actually brings this loop back?* If the honest answer is
"nothing," that is not a safe stop — it is an indefinite stall wearing a
safe-stop's language.

**Real failure mode to guard against — OS-level liveness mistaken for task
progress.** A background process's CPU time can be seen growing cycle-over-cycle
and still be doing nothing real — e.g. a subprocess blocked on a permission
prompt it can never answer, with the tiny CPU growth coming from an unrelated
maintenance heartbeat inside the same process, not from real task progress. A
dedicated check of the process's own log/output content and timestamps (not just
OS-level process stats) can expose hours of zero real activity in one pass.

**The fix, standing:** OS-level liveness (process exists, CPU counter
nonzero/increasing) is necessary but never sufficient evidence that a monitored
background process is making real progress — it only proves *a* process is
scheduled, not that *the task* is advancing. Before reporting a monitored
resource as "confirmed working" (not just "confirmed running"), check for real
task-level evidence: an output/log file's own content and recent-modification
timestamp, an expected intermediate artifact, or (cheapest) a fresh direct
re-invocation with a short timeout. If a resource has been "pending" for
unusually long relative to its own normal completion time, that duration is
itself a signal worth investigating with real evidence — not just re-confirmed
via the same shallow check that already produced a false positive.

## Safe-Stop Conditions

Stop (deactivate steward mode, write the session report) rather than continue when:
repository state looks unsafe/corrupted; required credentials/authority are missing;
production action would be needed without authorization; a destructive action would be
needed without approval; stagnation keeps recurring across
multiple tasks (not just one); verification infrastructure itself is broken; continuing
would likely cause material damage; **or no ready, non-speculative, valuable task
remains after a genuine gap analysis** (this last condition is this skill's own
addition, not in the abstract spec it was built from — forcing empty cycles would
violate "avoid unproductive work," so an honestly-exhausted backlog is a legitimate
stop, not a failure).

**Items awaiting the user's own decision/approval are NEVER by themselves "no
ready valuable task remains."** Citing a handful of items that need the user (an
approval, a go-ahead, a restart) as if that were backlog exhaustion is a real
failure mode — it usually isn't, because other real work is still available.
Concretely: log a pending-user-decision exactly like any other
`DEFERRED_DECISIONS.md` judgment call (or, for a proposed-but-not-approved idea
specifically, in a cross-project decision queue if this project has one) and
immediately move to the next real, ready, on-mission task — never let a pending
approval be the reason `active` becomes `false`. The "no ready valuable task
remains" condition still exists for genuine exhaustion (every real thread
actually explored and either done or correctly deferred with nothing left to
investigate) — it just can no longer be satisfied merely by "several things need
the user's answer."

Record the reason in `PROJECT_STATE.md`'s "Known blockers" and in the session report.

On an honestly-exhausted backlog specifically, consider invoking `project-visionary`
before falling to Standby (or ending the session, if this project has no Standby
mechanism) — an exhausted tactical backlog may just mean no new *direction* has
been proposed lately, not that there's truly nothing valuable to do. If a real
evidence-backed proposal comes out of that cycle and gets approved, it seeds new
`PROJECT_TASKS.md` work and the loop continues; if not, fall to Standby (or end
the session) as before.

## The Standby ⇄ Steward Loop (optional, if this project has a listen-and-hand-off skill)

If this project has a way to keep listening on its external reporting channel
after a safe-stop (see `chat-bridge-listen-then-steward` for the reference
pattern, if installed) — the operating mode is a closed loop between two
skills, not a one-shot run:

```text
STANDBY (listen-then-steward skill)
  -- new message arrives -->
  reply with a context-relative acknowledgment (not a canned "got it" -- actually
  reference what was asked)
  --> ACTIVATE STEWARD

STEWARD (this skill)
  -- works cycles until a safe-stop condition is hit (backlog exhausted,
     stagnation, missing authority, etc.) -->
  report what was completed
  --> ENTER STANDBY (not full termination)
```

**Every safe-stop from this skill re-enters Standby instead of ending the
session outright** — including the "no ready, valuable task remains" case. An
exhausted backlog isn't a reason to stop being reachable, it's a reason to go
back to waiting for the next instruction. The only true end conditions are a
manual Ctrl+C or the user explicitly saying to stop the whole loop in chat.

This does not relax evidence/verification standards — a safe-stop still means a
safe-stop; it just changes what happens *after* one from "session ends" to "go
back to waiting."

If this project has no such mechanism, a safe-stop just means ending the turn
normally with `active: false` — the next user prompt starts things again.

## Memory Boundaries

Keep these separate — do not duplicate roles:

```text
VISION.md            = strategic direction (stable)
PROJECT_STATE.md     = current project reality (mutable, concise)
PROJECT_TASKS.md      = executable work + dependencies (local fallback; use an
                        existing tracker/Beads instead if present — do not run both)
DEFERRED_DECISIONS.md = open judgment calls the user hasn't resolved yet, and the
                        provisional assumption the steward proceeded with (see
                        "Deferred Decisions" above) — not a task list, not state
STRATEGIC_PROPOSALS.md = forward-looking direction proposals from the
                        `project-visionary` skill, awaiting user authorization —
                        not a judgment call the steward already proceeded past
                        (that's DEFERRED_DECISIONS.md), a recommendation about
                        where the project should go next
.claude/state/steward-status.json = runtime bookkeeping for the Stop-hook loop only;
                        not a human-facing artifact
Auto Memory           = learned cross-session facts about the user/project
CLAUDE.md             = persistent operating rules
Skills                = procedures (this file is one)
```

## How Continuation Actually Works

No Ralph-loop plugin is installed on this machine. Per the "use native Claude Code
mechanisms rather than a custom runtime" principle, continuation is implemented as a
`Stop` hook (`.claude/hooks/steward-stop-continue.js`, wired in `.claude/settings.json`):
while `steward-status.json.active === true`, the hook returns
`{"decision":"block","reason":"<next-cycle instructions>"}`, which re-enters this
procedure without a new user prompt. The hook's fail-closed direction is the *opposite*
of a security guardrail: any error, missing file, or `active !== true` allows the normal
stop — an uncontrolled infinite loop from a bug is worse than stopping one cycle early.

The hook resolves `steward-status.json`'s path relative to its own script location
(`__dirname`), not the ambient working directory — a real, previously-observed bug
class is a steward cycle that `cd`s into a nested subdirectory (e.g. for a
dependency install or test run) and never resets, leaving the hook's process cwd
wrong at the exact moment it fires; a relative-path lookup silently returns
"not found" and the hook fails closed (allows the stop) with zero visible error.
The hook also logs every real invocation (outcome, cwd, reason) to
`.claude/state/steward-stop-hook.log`, best-effort, so a recurrence is diagnosable
from real evidence instead of another round of hypothesizing.

## Starting / Stopping

- **Start:** invoke this skill (e.g. `/autonomous-project-steward`), optionally pointing
  at a specific `VISION.md` if the default location isn't right.
- **Manual stop:** Ctrl+C at any time — this works regardless of hook state, it
  interrupts the running turn directly.
- **Soft manual stop:** edit `.claude/state/steward-status.json` and set `"active":
  false` — the *next* Stop-hook check will then allow the turn to end normally instead
  of forcing another cycle.
- **Automatic stop:** any Safe-Stop Condition above.

## Startup Output

Report briefly, then begin work without waiting for another prompt:

```text
Vision:
Current state:
Task system:
Next task:
Risk level:
Verification strategy:
Autonomous mode: <activated | continuing, cycle N>
```

## Anti-Patterns (do not)

Repeatedly implement the same failed approach; chase easy tasks while critical
blockers remain; endlessly refactor; create unnecessary infrastructure; read the whole
repository without need; create duplicate task/memory systems; mark tasks complete
without verification; modify production autonomously without authorization; use maximum
model effort for every action; optimize token count at the expense of evidence; treat
generated summaries as authoritative truth; ask the user a question merely because an
implementation detail is inconvenient to decide (prefer a reasonable,
repository-consistent default) — reserve interruption for genuine authority/governance
gaps (see Safe-Stop Conditions).
