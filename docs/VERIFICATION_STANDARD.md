# Verification Standard

## Principle

Verification is a feedback loop, not a final checklist.

```text
CHANGE
 ↓
OBSERVE
 ↓
MEASURE
 ↓
COMPARE AGAINST ACCEPTANCE CRITERIA
 ↓
FAIL → REPAIR → REVERIFY
 ↓
PASS
```

## Verification Ladder

1. Syntax/format
2. Type/build/static analysis
3. Targeted unit test
4. Subsystem/integration test
5. Runtime observation
6. Acceptance-criteria verification
7. Independent review
8. Adversarial falsification

Escalate according to risk.

## Deterministic Before Probabilistic

Prefer:

```text
test
schema validation
typecheck
static analysis
runtime assertion
```

before asking an LLM to judge the same property.

## Quantitative Evidence

Prefer measurable checks:

```text
exit code == 0
HTTP status == 200
error count == 0
expected row count == N
schema validation == PASS
```

over subjective observations.

## Acceptance Criteria Mapping

For each meaningful requirement:

```text
Requirement
 ↓
Observable property
 ↓
Verification method
 ↓
Pass/fail condition
```

Do not merely test that "something happened."

Test that the requested invariant is true.

## Independent Verification

For medium/high-risk changes, use an independent read-only verifier.

The verifier should attempt to find counterexamples.

## Adversarial Verification

For high-risk changes:

```text
Implementer:
    establish why it works.

Verifier:
    establish how it could fail.
```

Use independent evidence where possible.

## Verification Output

Return:

```text
Verification:
    <checks and results>

Observed:
    <direct observations>

Unverified:
    <remaining unknowns>

Risk:
    <remaining material risk>
```

## No False Completion

Never state that a task is verified if the relevant verification did not run.

If verification was impossible, state the limitation explicitly.
