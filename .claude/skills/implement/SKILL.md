---
name: implement
description: Use for scoped implementation work after requirements, source-of-truth, architecture, and acceptance criteria are understood.
---

# Implement

## Preconditions

Before editing:

- applicable instructions are loaded;
- target subsystem is understood;
- existing patterns were inspected;
- source of truth is identified;
- acceptance criteria are clear.

## Procedure

1. Define the smallest change.
2. Search for reusable existing code.
3. Implement using established patterns.
4. Avoid unrelated refactors.
5. Add/update focused tests.
6. Run targeted validation.
7. Inspect the diff.
8. Escalate material uncertainty.

## Boundaries

Do not:

- expand scope silently;
- add dependencies without justification;
- alter governance;
- change production state without explicit authorization;
- claim verification that did not occur.

## Completion

Implementation is complete only when the requested behavior exists and relevant validation has passed or limitations are explicitly reported.
