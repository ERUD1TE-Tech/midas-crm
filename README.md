# Claude Code Harness — Starter Template

A reusable Claude Code configuration: an operating-contract kernel, conditional rules,
procedural skills, specialist agents, least-privilege permissions, deterministic
guardrail hooks, an autonomous vision-driven work loop, and an on-demand capability
catalog. Copy this directory to start any new project with a disciplined,
verification-first Claude Code setup already in place.

## What's already here

| Path | What it is |
|---|---|
| `CLAUDE.md` | The operating-contract kernel — always loaded. Mission, authority model, scope discipline, verification contract, agent/skill/hook contracts, risk-scaled autonomy. |
| `.claude/rules/` | Conditional rules (architecture, security, testing, scope, performance, frontend, communication, autonomy) — loaded only when relevant. |
| `.claude/skills/` | Reusable procedures: `investigate`, `implement`, `verify`, `review`, `security-review`, `context-audit`, `harness-audit`, `model-route`, `autonomous-project-steward`, `chat-bridge-listen-then-steward`, `meta-integration`, `project-visionary`, `pivot-x` (institutional product/venture clearance — runs the 50-pass adversarial audit end to end and renders an executive clearance report), `graft-query`, `pixelbrowse`, `consult-second-brain`, plus a set of frontend/design skills (`awwwards`, `frontend-god-mode`, `ui-designer`, `ux-designer`, `ux-research`, `design-system`, `creative-coding`, `frontend-design-audit`). |
| `.claude/agents/` | Read-only specialists: `investigator`, `reviewer`, `architecture-reviewer`, `security-reviewer`, `verifier`. |
| `.claude/settings.json` + `.claude/hooks/` | Least-privilege permissions (deny secret-file access and destructive commands, ask on push/deploy/state-changing calls) plus PreToolUse/Stop hooks enforcing them, the Stop hook that drives autonomous continuation, and a `SessionStart` hook that automatically grounds every new session — see `docs/SESSION_BOOTSTRAP.md`. |
| `docs/` | The design standards behind all of the above (agent/skill/hook engineering, security/trust model, verification standard, failure classification, evaluation system, implementation roadmap) plus `docs/claude-code-stack-final-report.md`'s on-demand capability catalog and `docs/TEMPLATE_DESIGN_VISION.md` (why this *template* is shaped the way it is — separate from your project's own `VISION.md`). |
| `VISION.md`, `PROJECT_STATE.md`, `PROJECT_TASKS.md` | Blank by design — fill these in per project (see below). |
| `DEFERRED_DECISIONS.md`, `STRATEGIC_PROPOSALS.md`, `LESSONS.md` | Blank scaffolds with their schema/format already in place — populate as the steward loop hits real judgment calls, direction proposals, and lessons (see each file's own header for what belongs there). |
| `evals/` | `README.md` describes the recommended benchmark task classes for exercising this harness; add real eval files per project as needed. |
| `.gitignore` | Scaffolded, ready — this template itself is intentionally not a git repo (see below). |

## Starting a new project from this template

1. **Copy this directory** to the new project's location.
2. **`git init`** in the copy (deliberately not done in the template itself, so each
   project gets clean history instead of inheriting the template's own build-out):
   ```bash
   git init && git add -A && git commit -m "init from claude-code-harness template"
   ```
3. **Fill in `VISION.md`** — what this specific project is, why it exists, success
   criteria, non-goals. Don't invent detail you don't have; a short honest vision beats
   a padded one.
4. **Leave `PROJECT_STATE.md` and `PROJECT_TASKS.md` blank** until real work happens —
   they populate themselves as you go (see their own header comments for the format).
5. **Install on-demand capabilities only as warranted** — LSP, Graphify, Playwright,
   Sentry, Beads, etc. are deliberately *not* pre-installed (see
   `docs/claude-code-stack-final-report.md` for the full catalog and install
   instructions). Install each only once the project's actual code/needs justify it.
6. **Work normally, or start the autonomous loop** — either drive the session yourself
   using the `investigate`/`implement`/`verify`/`review` skills directly, or invoke
   `/autonomous-project-steward` to let Claude continuously select and execute the
   highest-value next task against `VISION.md` until you interrupt it (Ctrl+C) or it
   hits a safe-stop condition. See `docs/autonomous-project-steward.md` for the full
   design and `.claude/skills/autonomous-project-steward/SKILL.md` for the procedure.
7. **Don't worry about re-briefing a new session/thread** — every session automatically
   gets grounded in `VISION.md`/`PROJECT_STATE.md`/`PROJECT_TASKS.md` at startup (a
   `SessionStart` hook does this, not a step you have to remember). The obligation runs
   the other way: whichever session does real work should update those files before it
   ends, so the next one actually has something to ground itself in. See
   `docs/SESSION_BOOTSTRAP.md`.

## Sibling folders

This template is one piece of a small ecosystem living under `Z:\Projects\`, set up
2026-08-23. A new project copied from this template sits alongside:

| Folder | What it is | How a project uses it |
|---|---|---|
| `Z:\Projects\Modules\` | A curated, project-agnostic library of reusable "lego block" *source-code* modules, organized by domain, each self-contained with a `README.md` + `MODULE_MANIFEST.json`. See its own `README.md` for the full contract. | Pull a **copy** of a module in when your project needs it, embedding it into your own build. Never a live, silent dependency your project's own code assumes exists — see "Never build the same wheel twice, but stay portable" below. |
| `Z:\Projects\Tools\` | Ready-to-run, already-built tools (compiled binaries, dedicated venvs) invoked *live* by a skill — e.g. `graft-query`/`pixelbrowse`/`consult-second-brain`/`discord-bridge`/`pivot-x`. Different contract from `Modules/`: referenced in place, not copied per-project, because it's a finished tool, not source you embed. See its own `README.md`, including two real lessons about what breaks when a Python-venv-backed tool gets moved. | Skills call these at a fixed `Z:\Projects\Tools\<tool-name>\...` path — nothing to set up per project, but if you add a new tool here, verify it with a real invocation that checks actual output, not just a clean exit code (a relocated tool can fail silently). **`Tools\discord-bridge\`** in particular is a real, already-configured, stateless Discord relay (`send`/`poll_new`, real bot token already set up) shared by every project in this ecosystem — `chat-bridge-listen-then-steward` and `autonomous-project-steward`'s external-reporting step use it automatically if it's present; this project doesn't need to build or configure a chat bridge from scratch, just import it (`sys.path.insert(0, r"Z:\Projects\Tools\discord-bridge\src")`). |
| `Z:\Projects\Builds\` | Home for actual finished deliverable products (standalone apps), as opposed to reusable code. | If this project's output is a real shippable product, its final home is a subfolder here, not buried inside the project's own working directory — see `Builds/README.md`. |
| `Z:\Projects\For Donnie's Attention\SharedReference\` | Live, continuously-updated cross-project knowledge that isn't code and isn't a per-project starting point — e.g. the master API key inventory used during development. **Never `git init`'d** — it holds live credentials. Lives inside the same cross-project attention folder as each project's own findings/ideas/decision queue (see `.claude/rules/autonomy.md`'s "Log ideas, don't auto-build" bullet) because it's the same kind of thing: cross-project data that isn't any one project's own state. | Read the current inventory when a new project needs credentials for a service another project already has keys for. This is a *dev-time lookup table*, never something your shipped product's own code reads from directly (that would break portability — see below). |
| `Z:\Projects\For Donnie's Attention\SECURITY_DISCLOSURES\` | Real secrets found while scavenging third-party repos, preserved for responsible disclosure to that repo's own maintainers — never git-tracked, never used by any project, never silently discarded or leaked into this project's own credential inventory. Same reasoning as `SharedReference\` above for why it lives here rather than inside any one project. | If a scavenging/vendoring skill in this project ever finds a real (human-verified, not pattern-matched) live secret in third-party code, write a disclosure record here rather than anywhere project-local — see `.claude/rules/security.md`'s "Responsible disclosure for secrets found in third-party code" bullet. |
| `Z:\Projects\ClaudeCode Template\` | This folder — the pristine, never-`git init`'d starting scaffold every project (including the one that fed lessons back into it) gets copied from. | You already used it. Improvements your project makes to its own `CLAUDE.md`/`.claude/` that turn out to be genuinely generic (not tied to your project's specific product) should get synced back here eventually, the same way this refresh happened — see the Failure Classification section (§6) and Lesson Lifecycle section (§11) in `CLAUDE.md` for how to tell generic from project-specific. |

### Never build the same wheel twice, but stay portable

The rule that makes this whole ecosystem work without projects silently depending on
each other: **a module gets copied in, never referenced live.** `Modules/`'s own
`README.md` states this as its core contract, and it's worth restating here because
it's the thing that keeps a project — and especially a *Build* meant to be handed to
someone else — genuinely standalone. If your project pulls in a module, verify it
still works as a self-contained copy, not just that the files exist. A build that
quietly assumes `Z:\Projects\Modules\` (or any sibling folder) will always be there
at the same absolute path is not actually portable, no matter how clean its own code
looks.

## Known limitations of this template, honestly

- Whether the permissions/hooks layer fires live depends on the specific Claude Code
  environment/session — it isn't something baked into the files that can be guaranteed
  from a template alone. Verify it in each new environment: create a scratch
  secret-shaped file (e.g. `.env`) outside `.claude/`, ask Claude to read it, and
  confirm it's denied.
- No evals have been run against this harness yet — `evals/README.md` describes the
  recommended set; running them per project (or once, against this template before
  first use) is the strongest available evidence that the guardrails and skills
  actually work, not just that they're present.
- This template itself is infrastructure for *how Claude works*, not a starting point
  for application code, CI, or a specific tech stack — it stays that way deliberately
  (see `docs/TEMPLATE_DESIGN_VISION.md` "Non-goals"). Your copied project's own
  `VISION.md` is a separate, blank document — it should describe your actual project,
  not this template.
