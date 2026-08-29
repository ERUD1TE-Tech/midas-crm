# Session Bootstrap & Handoff

How this template ensures a new session/thread working from this folder doesn't have
to be manually re-briefed, and doesn't silently lose progress made in a prior session.

## The problem this solves

A fresh Claude Code session has no memory of any previous conversation — only what's
on disk. Without a forcing mechanism, two failure modes are equally likely:
1. The new session ignores `VISION.md`/`PROJECT_STATE.md`/`PROJECT_TASKS.md` and starts
   from zero, asking the user to re-explain context that's already written down.
2. A session does real work but never writes anything back to those files, so the
   *next* session has nothing to inherit even though progress was made.

Neither failure mode is solved by writing good instructions into `CLAUDE.md` alone —
instructions can be skipped. Per this project's own principle (`docs/HOOK_ENGINEERING_
STANDARD.md`: "deterministic first"), the actual fix is a mechanism, not a reminder.

## The mechanism: a `SessionStart` hook

`.claude/hooks/session-bootstrap.js`, wired in `.claude/settings.json` under
`hooks.SessionStart`, runs automatically at the start of every session in this
directory — no invocation needed, nothing to remember. It reads `VISION.md`,
`PROJECT_STATE.md`, `PROJECT_TASKS.md`, and `.claude/state/steward-status.json`, and
injects a grounding instruction directly into the new session's context via
`hookSpecificOutput.additionalContext`.

It distinguishes two situations:

- **All three files are still blank** (a freshly copied, not-yet-instantiated template
  instance) → the injected context says so explicitly, points at `README.md`, and
  instructs Claude not to invent project history that doesn't exist yet.
- **Any of them has real content** (an ongoing project) → the injected context
  instructs Claude to read all three before acting, not restart investigation from
  zero, and — critically — to update `PROJECT_STATE.md`/`PROJECT_TASKS.md` before
  ending any session that did meaningful work, since the next session has no other way
  to know what happened.

It also flags stale `steward-status.json` (`active: true` left over from a session that
didn't exit cleanly), since blindly trusting that flag could cause an unwanted
autonomous continuation.

**Failure policy:** this hook fails open, deliberately, the opposite direction from the
security guardrail hooks. It is informational, never a gate — if it can't read a file
or hits any error, it produces no output and session start proceeds normally. A broken
bootstrap hook must never be able to prevent Claude Code from starting.

**Blank-detection is file-specific, not one generic filter** — an earlier draft used a
single regex-based "strip markdown noise and check what's left" filter that broke on
this project's own multi-column tables and wrapped boilerplate text (verified by
testing, not assumed). The actual implementation checks each file the way its structure
actually works: `PROJECT_TASKS.md` by whether any row starts with an ID pattern
(`T001`, `C001`, etc.), `PROJECT_STATE.md` and `VISION.md` by whether any `## Section`
has non-empty body content once HTML guidance comments (`<!-- fill this in -->`) are
stripped out — both ship with the same "headed sections, comment placeholder" shape, so
they share the same detection logic. `VISION.md` falls back to a raw length threshold
(calibrated well above its blank starter size and well below any genuine write-up) only
if it isn't sectioned with `##` headings at all, e.g. someone replaced it with
free-flowing prose.

## The handoff contract (what makes this actually work, not just start)

Bootstrapping the *start* of a session is only half the mechanism — the other half is
that sessions must actually write state back before ending, or there's nothing for the
next session's bootstrap to find. This isn't separately hook-enforced (a Stop hook that
tries to detect "was PROJECT_STATE.md meaningfully updated this session" would need to
diff against session start, which is more machinery than the value justifies right
now) — it's an explicit obligation stated in the injected bootstrap context itself, and
in `CLAUDE.md`'s own verification/evidence discipline: don't claim work is done without
updating the record of what's done.

Practically, before ending a session that did real work:
1. Update `PROJECT_STATE.md` — "Last meaningful state transition," and whichever of
   Known blockers / Important discoveries / Current priorities / Verification status
   actually changed. Reconcile, don't just append.
2. Update `PROJECT_TASKS.md` — move finished items to Completed with real verification
   evidence, add newly discovered work, update status on anything blocked/in-progress.
3. If steward mode was active and is stopping, confirm `steward-status.json` reflects
   `active: false` and (for a full autonomous run) that
   `docs/autonomous-session-report.md` was written per
   `docs/autonomous-project-steward.md`'s template.

## Relationship to `autonomous-project-steward`

The steward skill already does all of this *within* a single long-running autonomous
session (see its "One Work Cycle" step 11, "Update state"). Session bootstrap is the
complementary mechanism for the more common case: a normal, human-driven session that
isn't running the steward loop but should still leave usable state behind. Both write
to the same two files, so either mode of working is legible to the other.

## Verifying this mechanism yourself

Pipe-test directly (mirrors how every other hook in this repo was verified — see
`docs/claude-code-stack-final-report.md` and `PROJECT_STATE.md`'s verification
practice):

```bash
echo '{}' | node .claude/hooks/session-bootstrap.js
```

Should print a `SessionStart` `additionalContext` block. To confirm the blank-vs-history
branching specifically, temporarily blank all three files (back them up first), rerun,
then restore from the backups — do not leave the project files altered by this test.
