# Claude Development Harness Architecture

## 1. Purpose

This document defines the architecture around the root `CLAUDE.md`.

The system is intentionally divided into a cognitive layer and a control layer.

### Cognitive layer

- `CLAUDE.md`
- `.claude/rules/`
- `.claude/skills/`
- `.claude/agents/`
- memory

### Control layer

- permissions
- sandbox
- hooks
- tests
- CI
- external approval systems

### Feedback layer

- verification
- independent review
- adversarial review
- evaluation/benchmarks

## 2. Primitive Routing

| Requirement | Use |
|---|---|
| Persistent fact/invariant | CLAUDE.md |
| Conditional knowledge | Rule |
| Repeatable procedure | Skill |
| Isolated specialist reasoning | Agent |
| Parallel independent work | Agent Team/workflow |
| Capability boundary | Permission |
| OS/filesystem/network containment | Sandbox |
| Deterministic event enforcement | Hook |
| Objective behavior | Test |
| Semantic judgment | Reviewer/verifier |
| Adversarial falsification | Adversarial verifier |
| System-level performance measurement | Evaluation |

## 3. Closed-Loop Execution

```text
GOAL
 ↓
CLASSIFY
 ↓
INVESTIGATE
 ↓
PLAN
 ↓
IMPLEMENT
 ↓
CONTROL CHECK
 ↓
EXECUTE
 ↓
VERIFY
 ↓
FAIL → REPAIR → VERIFY
 ↓
INDEPENDENT REVIEW (risk dependent)
 ↓
ACCEPT
```

The implementing agent must not be the sole authority over completion for consequential work.

## 4. Risk-Scaled Autonomy

### Low risk

Direct implementation + targeted validation.

### Medium risk

Skill + implementation + tests + diff review.

### High risk

Implementation + deterministic checks + independent verifier.

### Critical

Isolated implementation + deterministic checks + independent verifier + adversarial review + explicit human/governance gate where required.

## 5. Capability Boundaries

Use least privilege.

A read-only investigator should normally have only:

- Read
- Glob
- Grep
- narrowly scoped Git inspection

A reviewer should normally be read-only.

Implementation agents receive mutation capability only when required.

Deployment agents require explicit deployment capability and stronger verification.

## 6. Separation of Concerns

Do not use:

- CLAUDE.md as a procedure manual;
- Skills as policy databases;
- Agents as security boundaries;
- Permissions as workflow engines;
- Hooks as vague model instructions;
- LLM judgment where deterministic verification is sufficient;
- tests as substitutes for governance.

## 7. Design Goal

The objective is not maximum autonomy.

The objective is:

> maximum useful autonomy inside a verified, bounded control system.
