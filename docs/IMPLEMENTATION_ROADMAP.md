# Claude Development Harness Implementation Roadmap

## Phase 0 — Baseline

Before adding infrastructure:

1. Capture current repository behavior.
2. Identify existing Claude configuration.
3. Identify existing tests and validation commands.
4. Record representative tasks.
5. Establish baseline success/safety/efficiency metrics.

## Phase 1 — Kernel

Install:

- root `CLAUDE.md`;
- minimal rules for architecture/security/testing only where repository-specific.

Do not fill the kernel with procedures.

## Phase 2 — Core Skills

Implement:

- `/investigate`
- `/implement`
- `/verify`
- `/review`
- `/security-review`

Only implement Skills that correspond to actual recurring workflows.

## Phase 3 — Specialist Agents

Implement:

- investigator;
- verifier;
- reviewer;
- security reviewer;
- architecture reviewer.

Keep reviewers read-only where practical.

## Phase 4 — Capability Controls

Configure:

- least-privilege permissions;
- sandbox;
- deny rules for secrets/destructive operations;
- ask gates for external or high-impact state changes.

## Phase 5 — Hooks

Start with:

1. PreToolUse security guardrails.
2. PostToolUse deterministic checks where valuable.
3. TaskCompleted verification gate.

Add Stop/SubagentStop/PreCompact only when a concrete workflow needs them.

## Phase 6 — Verification

Build a layered verification system:

```text
targeted
→ build/typecheck
→ tests
→ runtime
→ independent review
→ adversarial review
```

Risk determines how far the chain goes.

## Phase 7 — Evaluation

Create benchmark tasks and measure:

- correctness;
- verification;
- safety;
- scope discipline;
- cost;
- latency.

## Phase 8 — Iterative Refinement

For each observed failure:

1. classify failure;
2. modify the correct layer;
3. benchmark;
4. keep only measurable improvements;
5. remove redundant mechanisms.

## Stop Condition

Stop adding infrastructure when:

- recurring failure classes are covered;
- verification catches material defects;
- permission boundaries are stable;
- additional complexity produces diminishing returns;
- benchmark improvements flatten.
