# Failure Classification

Do not automatically add persistent instructions after a failure.

Classify the failure first.

| Failure | Correct remediation |
|---|---|
| Missing universal project fact | CLAUDE.md |
| Conditional/path-specific knowledge | Rule |
| Missing repeatable procedure | Skill |
| Repeated specialist reasoning need | Agent |
| Deterministic violation | Hook |
| Unauthorized capability | Permission/sandbox |
| Missing objective check | Test |
| Weak semantic verification | Verifier |
| Repeated regression | Evaluation/CI |
| Stale knowledge | Update source documentation |
| One-off mistake | Usually no persistent change |
| Context overload | Decompose/reroute |
| Architecture conflict | Governance/architecture review |

## Decision Test

Before adding a mechanism, ask:

1. Is the failure recurring?
2. Is it project-specific?
3. Does it need to be loaded every session?
4. Is it procedural?
5. Can a deterministic mechanism enforce it?
6. Can a test enforce it?
7. Is it already enforced elsewhere?
8. What would make the new mechanism obsolete?

The goal is not maximum configuration.

The goal is maximum reliable behavior per unit of persistent complexity.
