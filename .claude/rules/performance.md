# Performance and Context Rule

> Supplements CLAUDE.md §14's Context Economy bullet — only the marginal points not
> already stated there. Trimmed 2026-08-13 (harness-audit found the original restated
> that section near-verbatim, and referenced LSP/Graphify which are not installed in
> this repo). Section reference updated 2026-08-28 after CLAUDE.md's two-tier
> restructure moved Context Economy from its own §17 into §14's compact bullet list.

- Do not optimize raw token count without measuring successful-task cost — token
  reduction is not itself success (ties to `docs/EVALUATION_SYSTEM.md`'s regression
  principle, not otherwise stated in CLAUDE.md).
- If LSP or Graphify are ever installed here, prefer them for symbol navigation /
  repository-wide relationship queries respectively — currently N/A, neither is
  installed (see `docs/claude-code-stack-final-report.md`).
