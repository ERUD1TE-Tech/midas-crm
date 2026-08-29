# Template Design Vision

> This document describes what the *Claude Code harness template itself* is for —
> the reference configuration you're reading right now, before it's copied into a
> new project. It is background reading for understanding why the kernel/rules/
> skills/hooks are shaped the way they are, not a live artifact any project tracks.
> A copied project's own `VISION.md` describes *that project*, not this template —
> see `README.md`'s "Starting a new project from this template."
>
> Originally synthesized from `docs/HARNESS_ARCHITECTURE.md`,
> `docs/IMPLEMENTATION_ROADMAP.md`, and `docs/CLAUDE_CODE_HANDOFF.md` rather than
> invented — this template's own strategic documentation was scattered across
> `docs/`; this file consolidates it. Relocated out of the top-level `VISION.md`
> slot on 2026-08-29 so that slot could be a genuine blank scaffold (matching
> `PROJECT_STATE.md`/`PROJECT_TASKS.md`) instead of self-referential content a new
> project could mistake for its own vision.

## What this template is

This is a **Claude Code development harness** — a reference configuration
(CLAUDE.md kernel, conditional rules, procedural skills, specialist agents,
permissions, hooks, evaluation scaffolding) that turns a Claude Code session into
a disciplined, verification-first engineering agent. It is infrastructure for how
Claude works, not an application with end users.

## Why it exists

Per `docs/HARNESS_ARCHITECTURE.md` §7: the objective is not maximum autonomy, it is
*maximum useful autonomy inside a verified, bounded control system*. Ungoverned agent
autonomy produces scope drift, unverified claims, and silent architectural erosion; pure
literal instruction-following produces an agent too timid to be useful. This harness
exists to get both: high agency, bounded by evidence and reversibility.

## Desired capabilities (from `docs/CLAUDE_CODE_HANDOFF.md` "Desired End State")

- a compact root `CLAUDE.md`;
- conditional rules that load only when relevant;
- reusable procedural Skills;
- narrow specialist Agents;
- least-privilege permissions;
- deterministic hooks for enforceable controls;
- layered, evidence-producing verification;
- evaluation tasks/metrics that measure whether the harness itself works;
- clear governance boundaries;
- an autonomous project-stewardship loop that can advance a declared vision across
  many work cycles without a prompt-per-task.

## Success criteria (for the template itself)

Per `docs/CLAUDE_CODE_HANDOFF.md` "Completion Requirement" and
`docs/EVALUATION_SYSTEM.md`, the harness is succeeding when:

- configuration is syntactically valid and Claude Code actually discovers/loads it;
- important hooks have been pipe-tested and their failure policy is explicit
  (fail-closed for security, fail-open for continuation-suppression on error);
- important Skills have at least one representative evaluation;
- permissions have been reviewed for least privilege;
- verification workflows actually run and produce evidence, not assertions;
- the system does not materially increase context or operational complexity without
  measurable benefit (per `docs/EVALUATION_SYSTEM.md`'s regression principle).

## Architectural principles

- **Deterministic before probabilistic** (`docs/VERIFICATION_STANDARD.md`): prefer
  tests, schema validation, and hooks over asking the model to judge the same property.
- **The model is not the security boundary** (`docs/SECURITY_AND_TRUST_MODEL.md`):
  permissions and hooks are.
- **Failure gets classified before a new mechanism is added**
  (`docs/FAILURE_CLASSIFICATION.md`): a one-off mistake does not get a permanent rule.
- **Risk-scaled autonomy** (`docs/HARNESS_ARCHITECTURE.md` §4, CLAUDE.md §9): low-risk
  work proceeds directly; high-risk/critical work gets independent verification and,
  where irreversible, a human gate.
- **Existing patterns first**: do not create parallel infrastructure when an existing
  mechanism already serves the purpose (this governed the Stack Setup reconciliation —
  see `docs/claude-code-stack-final-report.md`).

## Non-goals (for the template itself)

- This is not an application repository — do not add product features, UI, or
  business logic here.
- Do not install third-party plugins/MCP servers/CLI tools "to be thorough" — every
  addition needs a demonstrated need in the actual project's real state.
- Do not treat token/context minimization as a goal in itself
  (`docs/EVALUATION_SYSTEM.md`: "do not retain complexity that does not produce
  measurable improvement," and the converse: do not strip evidence to save tokens).
- Do not chase 100% infrastructure completeness — `docs/IMPLEMENTATION_ROADMAP.md`'s
  stop condition applies: stop adding infrastructure once diminishing returns set in.

## Things this harness must never become

- A CLAUDE.md so large it stops being read.
- A collection of Skills/Agents/Hooks that duplicate each other's job.
- A system where "verified" is claimed without a check having actually run.
- A permissions/hooks setup that fails open on security-relevant errors.
- An autonomous loop that keeps "looking busy" (files touched, iterations run) without
  producing verified progress toward whatever vision it's pointed at.

## Constraints assumed by this template's own design

- Windows host (PowerShell primary, Git Bash available) — dual-shell coverage is
  required wherever shell-dependent config is written (see `.claude/settings.json`,
  `.claude/hooks/`). A project on a different OS should verify/adjust these.
- Designed for a fresh copy with no git repository yet — diff-based review and
  git-hygiene rules apply once/if the repo is initialized, not before.
- No task-tracking system (Beads or otherwise) assumed pre-installed — until one is
  warranted, `PROJECT_TASKS.md` is the task backlog of record (see "Memory
  Boundaries" in `.claude/skills/autonomous-project-steward/SKILL.md`).
