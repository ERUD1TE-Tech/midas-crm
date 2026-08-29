# Autonomous Project Steward — Reference

Implementation/design reference for `.claude/skills/autonomous-project-steward/`. The
procedure itself lives in that skill's `SKILL.md` (kept short by design, per
`docs/SKILL_ENGINEERING_STANDARD.md`'s progressive-disclosure rule); this document holds
the rationale, mechanism detail, and guidance that would otherwise bloat it.

## Why this exists

Standard Claude Code sessions stop after each response and wait for the next prompt.
This skill is for the opposite mode: give Claude a project vision once, and let it keep
selecting and executing the highest-value next task across many cycles, checking back
against the vision and actual repo state each time, until manually interrupted or a
safe-stop condition is hit. It is explicitly not "repeat the same task in a loop" — see
`SKILL.md`'s "One Work Cycle," which always starts from a vision/state/task reload.

## Artifacts

| File | Role | Notes |
|---|---|---|
| `VISION.md` | Strategic direction (stable) | Read, not usually written, during autonomous cycles |
| `PROJECT_STATE.md` | Current reality (mutable, concise) | Updated every cycle; reconciled against actual state, not appended to blindly |
| `PROJECT_TASKS.md` | Task backlog (local fallback) | Used because this repo has no issue tracker or Beads. Replace with a real system if one becomes warranted — do not run both |
| `.claude/state/steward-status.json` | Runtime bookkeeping | Not human-facing; consumed only by the Stop hook |
| `docs/autonomous-session-report.md` | End-of-session summary | Generated when steward mode actually stops; template below. Not fabricated ahead of a real run |

## Task selection scoring

Conceptual, not a literal formula to compute:
`Vision Impact × Urgency × Dependency Unlocking × Risk Reduction × User/Product Value ×
Confidence of Successful Completion`. A task with high vision impact but near-zero
confidence of success, or one that's blocked on missing information, should lose to a
lower-impact task that's actually executable now. See `SKILL.md` for the 12-tier default
priority ordering and when to deviate from it.

## Model/Agent routing

This repo now has an executable `model-route` skill (merged from the Stack Setup
package) — use it rather than re-deriving routing logic here. Conceptually: cheap
model/low effort for simple lookups, Sonnet-class/medium-high for normal implementation,
Opus-class/high for architecture-level reasoning or hard debugging, strongest-available
for critical/consequential reasoning, and a cheaper independent verifier where that's
genuinely adequate. Do not default to maximum effort for routine cycles, and do not use
Fast Mode as a cost lever (it's a latency optimization, not a cost one).

## Context optimization

Retrieve targeted evidence rather than dumping large reads; prefer an exact known file,
then semantic search, before broad exploration; delegate broad investigation to
read-only agents (`investigator`, `architecture-reviewer`) rather than doing it inline
in the main steward loop; use deterministic scripts (e.g. for JSON validation or hook
pipe-testing) instead of asking the model to eyeball structured output. If Graphify is
installed and warranted for the target repository, prefer it for repository-wide
relationship queries; otherwise semantic search and targeted reads are the fallback.

## How continuation actually works (mechanism detail)

If the Ralph-loop plugin is installed and appropriate, prefer it as the
persistence/continuation mechanism (per CLAUDE.md's routing preference for native
mechanisms over custom runtimes). Where it isn't installed, this skill implements the
same effect natively via a Claude Code `Stop` hook:

```text
.claude/settings.json  ->  hooks.Stop  ->  node .claude/hooks/steward-stop-continue.js
```

The hook reads `.claude/state/steward-status.json`. If `active === true`, it returns
`{"decision":"block","reason":"<next-cycle instructions>"}`, which prevents the turn
from ending and re-enters `SKILL.md`'s procedure with the reason text as the next
instruction — this is what makes "don't ask for another prompt after each task" actually
happen, rather than being just a hopeful instruction to the model. If `active !== true`,
the file is missing, or it fails to parse, the hook produces no output and the stop
proceeds normally — deliberately fail-open on continuation-forcing, since a buggy status
file causing an unstoppable loop would be a worse failure mode than an accidental early
stop (Ctrl+C and the `active:false` edit remain the two ways to end it either way).

This should be pipe-tested directly (not just read for plausibility) in three states:
inactive (no output, stop proceeds), active (blocks with a reason, `cycleCount`
increments and persists), and malformed status file (fails closed to allow-stop). Record
the actual result in that instance's `PROJECT_STATE.md`, not here.

## Known limitation: unbounded loop risk

The spec this skill was built from explicitly wants continuous operation with Ctrl+C
as the only ordinary stop mechanism — no artificial cycle cap. That's implemented as
specified. Worth naming plainly: a bug that makes every cycle "succeed" trivially (e.g.
a verify step that always reports pass) could in principle run for a long time consuming
cost before a human notices, since there's no automatic circuit breaker beyond the
Safe-Stop Conditions in `SKILL.md`. This is a deliberate design tradeoff matching the
explicit spec, not an oversight — flagging it so the tradeoff is a conscious one rather
than a silent one.

## Safe-stop conditions — full list

See `SKILL.md` "Safe-Stop Conditions" for the authoritative list, including this
skill's own addition (a genuinely exhausted, non-speculative backlog is a legitimate
stop condition, not a failure — added because forcing empty cycles would violate the
"avoid unproductive work" objective).

## `docs/autonomous-session-report.md` template

Generated by the skill at the end of a real autonomous run (not present until then):

```markdown
# Autonomous Session Report

Session: <start timestamp - end timestamp>
Duration: <elapsed>
Tasks attempted: <list with IDs>
Tasks completed: <list with IDs + verification evidence>
Tasks failed: <list with IDs + cause>
Tasks blocked: <list with IDs + reason>
Important discoveries: <bulleted, evidence-backed>
Architectural decisions: <bulleted, with rationale>
Verification: <what actually ran and its results>
Remaining risks: <bulleted>
Next recommended priorities: <ordered list, ties back to PROJECT_TASKS.md>
```

No metrics are fabricated — if something wasn't measured, the report says so rather than
inventing a number.

## Validation checklist (re-run and fill in per instance)

Before trusting this skill in a new copy of this template, confirm:

1. `SKILL.md` has valid `name`/`description` frontmatter and Claude Code lists it as
   discoverable.
2. The Stop-hook continuation mechanism is pipe-tested in all three states (inactive,
   active, malformed status file) — see "How continuation actually works" above.
3. A full work cycle has actually been run at least once (not just read for
   plausibility) — task selection, investigate/implement/verify, state update, and
   automatic continuation into a second cycle without a new prompt.
4. Stagnation handling and manual interruption (Ctrl+C, and the `active:false` soft
   stop) have each been exercised at least once.
5. No pre-existing `VISION.md`/`PROJECT_STATE.md`/task system in the target repo was
   overwritten — reconciled instead, per CLAUDE.md's governance-protection rules.

Record the actual result of each check in that instance's `PROJECT_STATE.md`
("Verification status") rather than in this file — this file is generic reference
material, not a log of any one session's validation run.

## How to start autonomous mode

In a Claude Code session at this repository:

```text
/autonomous-project-steward
```

or simply ask Claude to "start the autonomous project steward" / "work autonomously
toward the vision." On first run it will report the Startup Output block from
`SKILL.md`, activate `.claude/state/steward-status.json`, and begin cycle 1. It will
keep working across cycles without waiting for another prompt. To stop: **Ctrl+C** at
any time, or edit `.claude/state/steward-status.json` to set `"active": false` (takes
effect at the next natural stop point rather than interrupting mid-cycle).
