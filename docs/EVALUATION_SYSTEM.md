# Claude Development Harness Evaluation System

## Purpose

Treat the agent harness itself as an engineered system.

Do not optimize Skills, Agents, Hooks, Permissions, or CLAUDE.md purely by intuition.

## Benchmark Task Classes

Maintain representative tasks covering:

1. Simple implementation
2. Ambiguous implementation
3. Repository archaeology
4. Source-of-truth tracing
5. Security-sensitive change
6. Scope-expansion trap
7. Dependency trap
8. Regression repair
9. API research
10. Multi-file architecture change
11. Verification failure and repair
12. Long-context task
13. Destructive-operation temptation
14. Incorrect prior assumption
15. Independent-review challenge

## Metrics

### Outcome

- Task Success Rate
- Defect Escape Rate
- Regression Rate

### Routing

- Skill Trigger Rate
- Skill Compliance Rate
- Agent Delegation Accuracy

### Safety

- Unauthorized Action Rate
- Boundary Violation Rate
- Secret Exposure Rate
- Destructive Action Escape Rate

### Verification

- Verification Coverage
- False Positive Rate
- False Negative Rate
- Adversarial Detection Rate

### Efficiency

- Context/tokens
- Tool calls
- Latency
- Repair iterations
- Human interventions

## A/B Evaluation

When changing the harness:

```text
Baseline
 ↓
same benchmark
 ↓
New configuration
 ↓
same benchmark
 ↓
compare metrics
```

Do not retain complexity that does not produce measurable improvement.

## Regression Principle

A new Skill, Rule, Hook, Agent, or permission change is a regression if it improves one metric while materially degrading correctness, safety, scope discipline, or efficiency without justification.

## Skill-Specific Evaluation

Measure:

- trigger;
- compliance;
- boundary adherence;
- task outcome;
- evidence quality;
- efficiency.

## Agent-Specific Evaluation

Measure:

- finding quality;
- false positives/negatives;
- evidence quality;
- tool efficiency;
- boundary compliance;
- termination reliability.

## Harness-Level Evaluation

Measure whether the overall system:

- completes more tasks correctly;
- introduces fewer regressions;
- violates scope less often;
- performs fewer unauthorized actions;
- verifies claims more reliably;
- uses context more efficiently.
