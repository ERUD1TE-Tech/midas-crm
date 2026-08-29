# Claude Code Handoff Instructions

## Objective

Implement the Claude Development Harness described in this repository.

Do not blindly create every possible mechanism. Establish the baseline first and then implement the harness incrementally.

## Required order

1. Inspect the repository.
2. Identify existing Claude Code configuration.
3. Identify existing tests/build/lint commands.
4. Identify current Skills, agents, hooks, permissions, and rules.
5. Reconcile them with this design.
6. Avoid duplicate infrastructure.
7. Implement the smallest viable harness.
8. Validate it with representative tasks.
9. Report measured improvements and remaining gaps.

## Important

Do not replace existing project governance silently.

Do not overwrite existing `.claude/` structures without inspection.

Do not assume the sample agents/Skills in this package are appropriate without checking repository-specific requirements.

Where current Claude Code behavior differs from this documentation, verify against the installed Claude Code version and official documentation before relying on the behavior.

## Desired End State

The repository should have:

- a compact root CLAUDE.md;
- conditional rules;
- reusable procedural Skills;
- narrow specialist agents;
- least-privilege permissions;
- sandboxing appropriate to the environment;
- deterministic hooks for enforceable controls;
- layered verification;
- evaluation tasks/metrics;
- clear governance boundaries.

## Completion Requirement

Do not declare the harness complete until:

- configuration is syntactically valid;
- important hooks have tests;
- important Skills have representative evaluations;
- permissions are reviewed;
- verification workflows actually run;
- the resulting system does not materially increase context or operational complexity without measurable benefit.
