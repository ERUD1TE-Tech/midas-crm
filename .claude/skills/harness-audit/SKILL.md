---
name: harness-audit
description: Audit the Claude Code setup for capability gaps, duplicate infrastructure, context overhead, security exposure, verification gaps, and unnecessary complexity.
---

# Harness Audit

Inspect:

- CLAUDE.md hierarchy
- Rules
- Skills
- Agents
- Hooks
- Permissions
- MCP
- Plugins
- LSP
- Graphify
- Memory
- task/state tooling

Classify each component:

KEEP / ADAPT / REMOVE / ADD / EXPERIMENT

Look for:

- duplicate capability;
- globally loaded information that should be scoped;
- unnecessary MCPs;
- unnecessary Skills;
- overlapping agents;
- missing verification;
- dangerous permissions;
- stale configuration;
- cost/performance regressions.

Do not modify anything during the audit unless explicitly asked.

Output evidence and recommended changes.
