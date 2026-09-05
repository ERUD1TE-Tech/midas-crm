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

## Agent-dispatch discipline (cross-cutting, all facets)

**Real finding, 2026-09-01, via a direct TSB (`consult-second-brain`) audit
of a sibling project's own token usage**: a long session repeatedly
dispatched many parallel background Agents for read-only investigation/
verification over the same repo, when a direct Grep/Read/Bash call in the
main loop would have answered the same question — CLAUDE.md §14 already said
"agents for broad exploration/independent perspective/context isolation, not
by default," but the rule wasn't holding under real work pressure. Every
spawned agent restarts cold (re-reads CLAUDE.md, re-derives context the main
loop already has), and per this project's own §10 evidence requirements its
findings usually get re-verified by the main loop anyway — paying the
context cost twice for work that could have been paid once.

**The concrete test, before spawning any Agent for investigation/verification
(applies to any subsystem, not just one domain)**: *could a Grep, Read, or a
couple of Bash calls in the main loop answer this just as well, without
needing a fresh context?* If yes, do that instead. Spawn an Agent only when
at least one of these genuinely holds:
- The work is broad enough that pulling it into the main loop would bloat it
  more than a separate agent's cold-start cost.
- Multiple genuinely independent domains can run in true parallel (not
  several investigators reading the same repo for the same underlying
  question).
- The value is a **different reasoning process that can disagree** — this is
  why `consult-second-brain`/TSB is the one dispatch pattern that's
  justified almost every time, unlike a read-only investigator agent over
  files already in context.

**Concrete before/after** (the shape that actually made a rule stick
elsewhere in this project, per `.claude/rules/communication.md`'s own
note — pairing the abstract principle with a real example, not just
restating it more strongly): **before** (the anti-pattern to avoid) —
spawning 2-3 separate background Agents to each read the same file/directory
and report back a summary, which then gets re-verified by the main loop
anyway. **after** (what this rule actually requires) — one direct
`Grep`/`Read` in the main loop for the same information, or one Agent
dispatch only when the work is genuinely independent/parallel/
disagreement-seeking per the criteria above.

**Also apply the same "deterministic mechanism over a rule the model can
skip" principle everywhere**: per CLAUDE.md §6's Failure Classification
table, a recurring "remember to do X" rule is itself a smell — check whether
X can become a standalone script/hook/CLI check instead, removing the
judgment call entirely rather than adding another sentence to remember.
