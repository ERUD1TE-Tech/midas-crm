---
name: investigate
description: Use when a task requires tracing an existing behavior, value, bug, data path, API path, or system interaction to its authoritative source of truth before implementation.
---

# Investigate

## Purpose

Perform evidence-driven repository archaeology.

## Procedure

1. Read applicable CLAUDE.md and Rules.
2. Locate the user-facing behavior or failure.
3. Search for the relevant symbol, string, route, event, log, or data field.
4. Trace upstream and downstream dependencies.
5. Identify transformations.
6. Identify the authoritative source of truth.
7. Inspect analogous implementations.
8. Inspect relevant tests/configuration.
9. Separate facts from hypotheses.
10. Stop when the evidence chain is sufficient.

## Boundaries

Do not modify code.

Do not "fix" issues discovered during investigation unless explicitly asked.

## Completion

Complete only when the investigation can state:

- what happens;
- where it happens;
- where the data originates;
- what transforms it;
- what consumes it;
- what evidence supports the conclusion;
- what remains unknown.

## Output

```text
Summary:
Evidence chain:
Source of truth:
Relevant files:
Confirmed behavior:
Hypotheses:
Unknowns:
Recommended implementation boundary:
```
