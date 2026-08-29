---
name: context-audit
description: Diagnose why a Claude Code task is consuming excessive context, tools, latency, or cost and recommend the lowest-complexity remedy.
---

# Context Audit

Determine whether context cost comes from:

- CLAUDE.md;
- Rules;
- Skills;
- MCP tool definitions;
- raw tool outputs;
- unnecessary files;
- repeated exploration;
- missing memory;
- missing graph retrieval;
- poor model routing;
- failed verification loops;
- excessive subagent delegation.

Recommend only the smallest effective change.

Never recommend compression solely because it reduces visible token count.
