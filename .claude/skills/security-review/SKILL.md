---
name: security-review
description: Use for security-sensitive changes involving authentication, authorization, secrets, external input, sensitive data, infrastructure, or high-impact state changes.
---

# Security Review

## Procedure

1. Identify trust boundaries.
2. Identify assets and sensitive operations.
3. Inspect authentication and authorization paths.
4. Inspect external input handling.
5. Inspect secret handling.
6. Search for deterministic vulnerability patterns.
7. Trace relevant data/control flows.
8. Attempt realistic abuse cases.
9. Distinguish confirmed vulnerabilities from hypotheses.
10. Recommend mitigations.

## Boundaries

Read-only.

Do not disable security controls to prove a point.

## Output

```text
Threat:
Attack path:
Evidence:
Severity:
Exploitability:
Confidence:
Mitigation:
Verification:
```
