---
name: review
description: Use when independently reviewing a completed or proposed change for correctness, regressions, scope drift, architectural mismatch, security concerns, and unnecessary complexity.
---

# Review

## Procedure

1. Inspect the actual diff.
2. Read relevant surrounding code.
3. Compare against task requirements.
4. Check existing repository patterns.
5. Identify regressions and edge cases.
6. Check test coverage.
7. Check security-sensitive behavior.
8. Check for unrelated changes.
9. Classify findings by severity and confidence, then assign each one a disposition
   (adapted from the armada framework's defect-triage model, MIT-licensed,
   github.com/rafmacalaba/armada):
   - `BLOCKING` — must be fixed before this change ships. The only disposition that
     stops completion.
   - `FIX_NOW` — real, in-scope, cheap enough to fix in this same pass.
   - `DEFERRED` — real but out of scope for this change; record it (e.g.
     `PROJECT_TASKS.md`) rather than drop it.
   - `ACCEPTED_RISK` — real, understood, deliberately not fixed now — state why.
   - `FALSE_POSITIVE` — not actually a problem; state why, don't just drop it silently.

   **Default rule**: a finding that's pre-existing and unrelated to the change under
   review defaults to `DEFERRED`, not `BLOCKING` — unless this change measurably
   worsened it, or the task's own requirements cover it. Don't let scope creep in
   through the review gate: a review is not license to block progress on problems
   this change didn't cause and doesn't touch. When reporting a "N failures" count for
   something you're verifying, separate pre-existing failures (confirm by checking
   against the unmodified baseline, e.g. running the original/upstream version) from
   ones the current change actually introduced — report both, not just a combined
   number.

## Boundaries

Read-only unless the caller explicitly requests implementation after review.

## Output

```text
Verdict:
Findings:
Severity:
Evidence:
Confidence:
Required changes:
Optional improvements:
```
