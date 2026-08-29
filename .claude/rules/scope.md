# Scope Rule

> Supplements CLAUDE.md §4 (Inspect, Reuse, Minimize, Stay in Scope) and §8
> (Governance Protection) — only the marginal points not already stated there.
> Trimmed 2026-08-13 (harness-audit found the original restated those sections
> near-verbatim). Section references updated 2026-08-28 after CLAUDE.md's two-tier
> restructure merged the old §4 Scope Control and §5 Architecture Preservation into
> one new §4, and moved Governance Protection from §19 to §8.

- Do not introduce duplicate memory, task, retrieval, or review systems (specific
  instance of §4's "no parallel sources of truth," called out because this repo has
  already hit this once — see `docs/claude-code-stack-final-report.md`).
- Treat experimental optimizers (RTK, context-mode, Headroom, alternative graph/memory
  systems) as opt-in until benchmarked — not covered elsewhere in CLAUDE.md.
