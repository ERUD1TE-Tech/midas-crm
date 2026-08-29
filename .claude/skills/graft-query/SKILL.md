---
name: graft-query
description: Use to answer "where is X defined", "what calls Y", "what breaks if I change Z" type questions in a codebase — builds/queries a real code graph (tree-sitter based, free, no API key) instead of grepping or cold-reading whole files. Faster and more precise than Grep for symbol-relationship questions.
---

# graft-query — code-graph lookups instead of grepping blind

> Adapted 2026-08-14 from `NanoNets/Graft` (MIT, ~2.7k stars) — scavenged and
> integrated per `docs/MODULE_PIPELINE.md` Phase 6. See
> `MODULES/agent-orchestration/graft` for the vendored source and full
> verification record (655/659 real tests passing, live-tested against
> Graft's own 82-file source producing a real 846-node/2197-edge graph).
> This exact category of tool — a queryable code graph as a Claude Code
> lookup — was independently praised in the mined AriaSwarm vault
> (`MODULES/knowledge-base/aria-genesis-vault`, a similar tool called
> `graphify`, adopted as "the default lookup... ahead of grepping or
> cold-reading whole files").

## Why this over Grep/Explore for relationship questions

Grep finds text matches. It doesn't know that `functionA` calls `functionB`,
or what would break if a type changes. Graft builds an actual graph (nodes =
symbols/files, edges = calls/imports/relations) via tree-sitter parsing — the
**basic wiring graph is free, no LLM/API key needed** (confirmed:
`graft build` ran in seconds against Graft's own 82 files, zero cost).

## How to use it

```bash
GRAFT="Z:\Projects\Tools\graft\dist\cli.js"

# Build the graph for a directory (first time, or after major changes)
node "$GRAFT" build <target-dir> --dir <target-dir>/graft

# Query it
node "$GRAFT" ask "how does X work" <target-dir>/graft
node "$GRAFT" ask "what calls handleTurn" <target-dir>/graft
```

- `build` is incremental/cached — safe to re-run, only reparses changed files.
- `ask` returns ranked nodes with exact `file:line` — verify with Read
  before acting on it, same as any other lookup tool.
- `--deep` (LLM concept map + summaries) needs an API key
  (`GRAFT_API_KEY`/`GRAFT_PROVIDER`) — not used here; the free wiring graph
  covers "where is X" / "what calls Y" questions without it.

## Boundaries

- **Not installed as a project-wide integration.** Graft's own `graft init`
  wires Claude Code hooks (PostToolUse, Stop, UserPromptSubmit, SessionStart)
  project-wide for auto-sync/statusline — that's a standing behavioral
  change to how every session in a project runs, a different category of
  decision than a CLI lookup tool. This skill uses the CLI directly
  (`build`/`ask`) without that wiring. If project-wide auto-sync is ever
  wanted, that's a separate decision requiring explicit approval, same as
  any other hook-installing action.
- Graph output is a lookup aid, not ground truth — a stale/unbuilt graph on
  a changed codebase will miss recent edits; rebuild before trusting results
  on anything that changed recently.

## Completion

Complete when the graph query has returned real `file:line` results and
they've been used (read/verified) to answer the actual question — not just
fetched and ignored.
