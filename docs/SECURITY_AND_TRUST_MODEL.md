# Security and Trust Model

## Core Principle

The model is not the security boundary.

Use deterministic capability controls.

## Layers

```text
Model cognition
 ↓
Permissions
 ↓
Sandbox
 ↓
Hooks
 ↓
Execution
 ↓
Verification
```

## Permissions

Permissions answer:

> May this operation execute?

Use least privilege.

Examples of candidates for deny/ask policies:

- secret files;
- credentials;
- destructive filesystem operations;
- force pushes;
- production deployment;
- destructive migrations;
- external state-changing APIs.

## Sandbox

Use sandboxing to constrain Bash filesystem/network reach.

Do not rely on a model instruction to prevent sandbox escape or secret access.

## Hooks

Use hooks for dynamic deterministic policy enforcement and auditing.

## Model-Based Guards

Prompt/agent hooks are suitable for semantic judgment.

They are not substitutes for:

- permissions;
- sandboxing;
- deterministic policy checks.

## Trust Tiers for Skills

Conceptually classify Skills:

### T0 — Read-only
Research, inspection, analysis.

### T1 — Local mutation
Code edits.

### T2 — External access
Network/API/MCP access.

### T3 — State-changing
Git push, deployment, database mutation.

### T4 — High-impact
Production infrastructure, credentials, irreversible actions.

As trust tier increases:

- permission restrictions increase;
- isolation increases;
- review increases;
- verification increases;
- human approval increases.

## Third-Party Skills

Treat external Skills as software dependencies.

Review before installation or use:

- source;
- maintainer;
- tool access;
- shell commands;
- network behavior;
- hooks;
- credential requirements;
- mutation capabilities.
