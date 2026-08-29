---
name: verify
description: Use after implementation or repair to establish whether acceptance criteria are actually satisfied through a layered, evidence-producing verification loop.
---

# Verify

## Principle

Verification is a closed loop.

```text
check → observe → compare → repair if needed → recheck
```

## Procedure

1. Read the task acceptance criteria.
2. Map each criterion to an observable property.
3. Run the narrowest relevant checks.
4. Run build/type/static validation as appropriate.
5. Run targeted and relevant integration tests.
6. Observe runtime behavior when required.
7. Inspect the final diff.
8. For material changes, invoke an independent verifier.
9. For high-risk changes, attempt adversarial falsification.
10. Stop when evidence is sufficient.

## Prefer

Deterministic checks over model judgment.

## Output

```text
Acceptance criteria:
Checks:
Results:
Observed:
Independent verification:
Adversarial findings:
Unverified:
Residual risk:
Verdict:
```

Never report "verified" without evidence.
