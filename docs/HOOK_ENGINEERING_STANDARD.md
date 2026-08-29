# Hook Engineering Standard

## Purpose

Hooks are the runtime event/middleware layer.

Treat hooks as production code.

## Appropriate Uses

Good hook candidates:

- deterministic security checks;
- dangerous-command detection;
- secret-path protection;
- formatting;
- linting;
- state capture;
- completion gates;
- audit logging;
- lifecycle initialization.

## Deterministic First

If a condition can be checked deterministically, prefer a deterministic hook/test.

Use model-based prompt/agent hooks only when semantic judgment is genuinely required.

## Event Selection

Typical uses:

### SessionStart
Environment/state initialization.

### PreToolUse
Pre-action security/policy gates.

### PostToolUse
Post-action validation or formatting.

### PostToolUseFailure
Failure capture/diagnostics.

### SubagentStop
Validate specialist output.

### TaskCompleted
Completion gate.

### Stop
Final workflow verification when explicitly justified.

### PreCompact
Persist important transient state if required.

## Failure Policy

Every hook must explicitly define behavior for:

- success;
- policy violation;
- malformed input;
- timeout;
- checker crash;
- external dependency failure.

Security and deployment gates normally fail closed.

Optional telemetry normally fails open.

## Safety

Hook commands execute with the user's privileges.

Protect against:

- shell injection;
- path traversal;
- malformed tool input;
- unsafe interpolation;
- secret leakage;
- unbounded execution;
- recursive hook triggering.

## Complexity

Do not create one giant hook.

Prefer small, auditable checks.

## Testing

Test:

- expected allow;
- expected deny;
- malformed input;
- timeout;
- missing dependency;
- unexpected arguments;
- dangerous paths;
- shell metacharacters;
- boundary conditions.
