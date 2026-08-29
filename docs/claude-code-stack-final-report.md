# Claude Code Ideal Stack — Reconciliation Reference

Source package: `Stack Setup/` (MANIFEST version 1.0). This document records how that
package's 10-phase installer was reconciled with the harness already in this template,
and — since this repository is a template with no application source code of its own —
which components are conditional-on-demand rather than installed by default.

## Why nothing conditional is installed by default in the template itself

`Stack Setup/docs/CLAUDE_CODE_SETUP_PROMPT.md` targets an active software repository:
LSP per detected language, Graphify for code-relationship queries, Playwright for UI,
Sentry for observability, Beads for long-horizon task dependencies. A template with no
source code, no package manager, and no build/test/lint commands has nothing for those
tools to operate on *yet* — but a real project instantiated from this template will.
That's why these are recorded here as **on-demand capabilities**, not permanently
rejected ones.

Separately, and independent of fit: installing third-party plugins/MCP servers/CLI
tools means downloading and executing code from an outside source. That is outside what
an agent can do on its own authority regardless of instruction — a hard boundary, not a
per-repository judgment call. In a real project, the user runs these installs
themselves (or explicitly directs an agent session with the appropriate standing
authorization) using the commands below.

## Installed in this template (local, inspectable, no execution)

| Component | Action | Reason |
|---|---|---|
| `.claude/rules/scope.md` | Merged from `Stack Setup/config/` | New, non-duplicate conditional rule (scope discipline); later trimmed to remove content-level duplication with CLAUDE.md §4/§19 |
| `.claude/rules/performance.md` | Merged from `Stack Setup/config/` | New, non-duplicate conditional rule (context/perf economy); later trimmed similarly against §17 |
| `.claude/skills/context-audit/SKILL.md` | Merged from `Stack Setup/config/` | New capability, no existing equivalent |
| `.claude/skills/harness-audit/SKILL.md` | Merged from `Stack Setup/config/` | New capability, no existing equivalent |
| `.claude/skills/model-route/SKILL.md` | Merged from `Stack Setup/config/` | New capability; CLAUDE.md §18/§33f state the policy narratively but no executable Skill existed |

These are plain markdown procedure/rule files — no execution, no network access, no
third-party code — so merging them carried none of the risk below.

## Conflict resolved

`Stack Setup/config/.claude/skills/verify/SKILL.md` duplicated the template's existing
`.claude/skills/verify/SKILL.md` (same purpose: deterministic-first verification). The
existing version was kept as the superset — it already had the closed-loop framing,
acceptance-criteria mapping, and adversarial-falsification step that
`docs/VERIFICATION_STANDARD.md` references. The duplicate was not installed, to avoid a
parallel procedure for the same job.

## On-demand capabilities (install when a real project warrants it — not now, not by default)

| Component | Install when | How |
|---|---|---|
| LSP (per language) | The instantiated project has source code in a language with an official Claude Code LSP plugin | `/plugin` marketplace, or see https://code.claude.com/docs/en/plugins-reference — install only the language(s) actually present |
| Graphify | The project has enough code/relationships for repository-wide graph queries to add value over targeted search | https://github.com/Graphify-Labs/graphify — follow current upstream install instructions; after install, verify it can answer at least 3 real repository questions before relying on it |
| Playwright / Chrome DevTools | The project has a UI to test | Official Playwright MCP/plugin via `/plugin`, or Chrome DevTools MCP |
| Sentry | The project has a running/observable service already using Sentry | Official Sentry MCP/plugin via `/plugin` |
| Beads | The project has long-horizon, many-interdependent, multi-agent, or frequently-context-reset task state that a plain `PROJECT_TASKS.md` can't represent well | https://github.com/steveyegge/beads |
| Superpowers, Context7, Skill Creator | General-purpose value-adds, install if wanted | `/plugin` marketplace |
| RTK, context-mode, Headroom, alternative graph/memory systems | Never enable by default — benchmark against `evals/` first per `benchmarks/README.md`'s methodology; adopt only on measured improvement | See `Stack Setup/docs/CLAUDE_CODE_SETUP_PROMPT.md` Phase 8 |

**Who runs these:** the user, directly, or an agent session the user has explicitly
authorized to install third-party software for that specific project. Not something an
agent does unprompted or on a template with no code to justify the install yet.

## Verification (of what was actually installed)

- Confirmed each merged file's content before merging (read, not blind copy).
- Confirmed no filename collision was silently overwritten: the `verify` collision was
  resolved by keeping the existing file, not merging or overwriting.
- `.claude/rules` and `.claude/skills` listings after the merge showed both new rules
  and three new skill directories alongside all pre-existing ones, none removed.

## Rollback

To remove the merged components: delete `.claude/rules/scope.md`,
`.claude/rules/performance.md`, `.claude/skills/context-audit/`,
`.claude/skills/harness-audit/`, `.claude/skills/model-route/`. Nothing else was
changed by this reconciliation — the on-demand components above were never installed in
the first place.
