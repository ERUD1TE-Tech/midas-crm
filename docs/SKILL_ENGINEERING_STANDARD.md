# Skill Engineering Standard

## Purpose

Skills are reusable procedural capabilities. Treat important Skills as software artifacts.

## Skill Contract

Every non-trivial Skill should define:

1. Purpose
2. Trigger conditions
3. Inputs
4. Preconditions
5. Allowed tools
6. Procedure
7. Forbidden actions
8. Evidence requirements
9. Completion criteria
10. Output contract
11. Failure/escalation behavior

## Trigger Quality

The description is routing metadata.

It should make the intended applicability obvious.

Prefer:

> Use when tracing an application behavior to its authoritative source of truth, including UI-to-service-to-data investigations.

Avoid:

> Helps investigate things.

## Single Responsibility

One Skill should have one primary procedural purpose.

Prefer:

- investigate
- implement
- verify
- review
- security-review

over one monolithic "development" Skill.

## Progressive Disclosure

Keep the main `SKILL.md` concise.

Move detailed reference material, examples, scripts, and large datasets into supporting files.

Do not duplicate project facts already available elsewhere.

## Completion Contract

A Skill should define objective completion criteria whenever possible.

Example:

```text
Complete only when:
- required behavior is implemented;
- targeted verification passes;
- expected observable state is confirmed;
- output contains evidence;
- unresolved limitations are stated.
```

## Boundary Contract

Explicitly state what the Skill must not do.

Example:

```text
This Skill is read-only.
Do not Edit, Write, deploy, modify state, or install dependencies.
```

## Skill Evaluation

Evaluate important Skills on:

- trigger rate;
- procedural compliance;
- boundary adherence;
- task outcome;
- evidence quality;
- tool efficiency;
- token/context cost;
- regression rate.

A Skill that exists but is not triggered reliably is not a successful Skill.

A Skill that triggers but is not followed reliably is not a successful Skill.

## Failure Classification

Do not create a new Skill because of one failure.

Determine whether the failure belongs in:

- routing metadata;
- Skill procedure;
- Rule;
- Hook;
- Permission;
- test/evaluation;
- agent specialization.

## Security

Treat third-party Skills as executable supply-chain dependencies.

Review:

- tool access;
- shell commands;
- network access;
- file writes;
- MCP usage;
- credentials;
- hooks;
- external state changes.
