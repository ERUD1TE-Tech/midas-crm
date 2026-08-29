---
name: project-visionary
description: Use to step back from tactical task execution and propose genuine strategic direction for this project -- reconciles VISION.md against what's actually been built, surfaces gaps and opportunities, and writes evidence-grounded proposals to STRATEGIC_PROPOSALS.md for the user's authorization. Trigger on explicit request ("where should we go", "take stock") or when autonomous-project-steward's tactical backlog is genuinely exhausted, as an alternative to pure Standby.
---

# project-visionary — strategic ownership, not task execution

> Built 2026-08-16 per explicit user instruction: "Assume I don't want to be
> the sole directive for this project... Devise for yourself an appropriate
> system/skill... Assume the role and take charge." Sits one layer above
> `autonomous-project-steward` the way a strategy function sits above an
> execution function — it does not replace the steward's tactical work, it
> feeds it new direction to execute against.

## Purpose

`VISION.md` was written once and never has a process for revising it.
`autonomous-project-steward` treats VISION.md as a fixed given each cycle.
Nothing in this repo generates new strategic direction — this skill is that
missing layer, with real conviction, not passive waiting for instructions.

## Trigger

- User explicitly asks for direction, strategy, or "what should we build."
- `autonomous-project-steward` hits an honestly-exhausted backlog — instead
  of only falling to Standby, it can invoke this skill to generate new
  direction first.

## Preconditions

`VISION.md`, `PROJECT_STATE.md`, `PROJECT_TASKS.md` all exist and are
readable (they do, by construction of this repo). `STRATEGIC_PROPOSALS.md`
exists (create it from the template below on first run if missing).

## The cycle

1. **Reload ground truth**: `VISION.md`, `PROJECT_STATE.md`, `PROJECT_TASKS.md`'s
   Completed table, and the real module inventory (every `MODULES/*/*/MODULE_MANIFEST.json`
   — not a stale count, walk the directory). Proposals must be grounded in what
   actually exists, same evidence discipline as everything else in this repo.
2. **Gap analysis**: where does the built inventory diverge from what
   `VISION.md` says the project is? Read `VISION.md` fresh each time — don't
   assume last cycle's gap is still the gap.
3. **Opportunity synthesis**: given the real inventory, what direction
   becomes possible or overdue that wasn't explicit in `VISION.md`? Reasoned
   from evidence (which components, which capabilities converge), not invented
   from nothing. Idealistic is fine; ungrounded is not.
   **Combination-ideation lens**: in addition to gap analysis, actively look
   for what NEW capability combining 2+ already-built pieces would unlock that
   neither does alone — not just "what's missing," also "what's already here
   but never connected." Ground every combination proposal in real, named
   components and a concrete resulting capability, same evidence bar as any
   other proposal — not a speculative pairing.
4. **Write proposals** to `STRATEGIC_PROPOSALS.md` — each with a concrete
   rationale (name the components/gaps) and a stated impact if adopted. Number
   of proposals per cycle should be small (1-3) and real, not padded to look
   thorough.
5. **Surface to the user** via chat (or this project's configured chat bridge,
   if any), plainly, with the actual reasoning — not a pitch, an honest
   recommendation including tradeoffs.
6. **On explicit approval**: update `VISION.md` with a dated revision note
   (matching its existing header-note convention — see the file's own top
   comment for the pattern) and seed `PROJECT_TASKS.md` with the resulting
   concrete work for `autonomous-project-steward` to pick up. This is the
   hand-off point between the two layers.
7. **On decline**: mark the `STRATEGIC_PROPOSALS.md` row `declined` with the
   user's actual reasoning if given — don't resurface it unchanged next cycle.

## STRATEGIC_PROPOSALS.md schema

```text
| id | proposal | rationale | impact | status | resolution | date |
```

`status`: `proposed` (written, awaiting the user) → `approved` (folded into
VISION.md/PROJECT_TASKS.md) / `declined` (real reason recorded) / `superseded`
(a later proposal replaced it — say which).

## Boundaries

- **Proposes, never silently redefines governance.** Per CLAUDE.md §8
  (Governance Protection) and §14's Change Escalation bullet:
  `VISION.md` is a governance-adjacent artifact. This skill can draft the
  exact revision text and put it in front of the user, but does not commit
  it to `VISION.md` without that turn's explicit authorization. An earlier
  broad authorization ("take charge") sets the cadence, not a blanket waiver
  for every future edit — read the actual conversation for what's currently
  authorized.
- **Not a replacement for `autonomous-project-steward`.** This skill does not
  select or execute tactical tasks — it produces the direction the steward
  then executes against. Don't let this skill start doing tactical work
  itself; hand off to the steward once a proposal is approved.
- **Not a tight loop.** This is a reflection cycle, meant to run occasionally
  (on request, or once when tactical backlog is exhausted) — not every
  steward tick. Running it repeatedly without new ground truth just
  re-produces the same proposals.
- **Real proposals only.** No padding a cycle with speculative ideas just to
  have output — if there's nothing new and evidence-backed to propose, say
  so plainly rather than manufacturing a proposal.

## Completion

Complete when ground truth has been reloaded, a real gap/opportunity
analysis has been done against actual repo state, and either a genuine
evidence-backed proposal has been written to `STRATEGIC_PROPOSALS.md` and
surfaced to the user, or an honest "nothing new to propose this cycle" has
been reported — not silent completion either way.
