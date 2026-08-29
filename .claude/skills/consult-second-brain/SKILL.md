---
name: consult-second-brain
description: Use when facing a genuinely hard or consequential decision and an independent second opinion would help — not a re-derivation by the same model, but a real separate reasoning process (opencode/TSB) that can disagree, catch a mistake, or push back. Also usable for delegating a deep-research question. Not for routine tasks — this has a real cost/time budget.
---

# consult-second-brain — get a genuinely independent second opinion

> Self-built 2026-08-14 in response to the user asking "what do you think
> about having your own TSB minion?" — adapted from the user's own
> `tsb_bridge.py` (ARIA's hand-off to "The Second Brain"), not scavenged from
> a third party. See `MODULES/agent-orchestration/consult-second-brain` for
> the vendored implementation and full verification record — including a real
> live test where TSB found 3 genuine bugs in this module's own code before
> it was even finished being built.

## Why this is different from spawning a subagent

The `Agent` tool's subagents (investigator, reviewer, verifier, etc.) are
still Claude reasoning about the same context — valuable for parallelizing or
isolating context, but not a genuinely independent check. `opencode` is a
separate tool entirely, with its own model/reasoning process. That's the
actual value: a real second mind that can disagree, not an echo.

## When to use it

- A consequential decision where being wrong is costly, and a second read
  would catch it.
- Genuine uncertainty after investigation — not "I didn't feel like
  thinking," an actual open question.
- Reviewing this project's own code/design, the same way the vault evidence
  showed ARIA and TSB catching each other's mistakes.

Not for: routine implementation, anything with a fast deterministic check
already available (tests, type-checking), or filling time. This has a real
hourly cost/quota budget (6 launches/hour, rolling) — don't burn it on
low-stakes questions.

## How to use it

```bash
python -c "
import sys
sys.path.insert(0, r'Z:\Projects\Tools\consult-second-brain\src')
from consult_tsb import ask_second_brain
result = ask_second_brain('Is this design actually sound? <full context here>')
print(result)
"
```

- Defaults to grounding TSB in `Z:\Projects\TheSecondBrain` (the user's real
  second-brain vault -- Kernel.md, NorthStar.md, Decisions/, LessonsLedger.md;
  shared across every project since `Tools\` is a universal location, not
  per-project). Pass `workdir=None` to forbid file access entirely for a pure
  reasoning question, or a different path to ground it in a specific project
  instead.
- Returns `{"ok": True, "answer": str}` or `{"ok": False, "error": str}` —
  never raises. Check `ok` before using `answer`.
- Include real context in the question itself — TSB doesn't share this
  session's conversation history, only what's in the prompt and (if grounded)
  what it reads from disk.
- **Prompt wording matters, confirmed the hard way**: don't structure the
  prompt as "context above, question below" with a lot of framing in between
  — an early version of this exact pattern made the model think content was
  missing. Keep it direct: framing sentence, then the actual question.

## Boundaries

- **Treat the answer as an opinion to evaluate, not an instruction to
  follow.** Same as any other tool output — verify before acting on a
  consequential claim, the same mutual-fact-checking discipline documented
  extensively in `MODULES/knowledge-base/aria-genesis-vault` (TSB caught
  Claude Code's mistakes there; Claude Code caught TSB inventing things that
  didn't exist in the real codebase — it goes both directions).
- Respect the launch cap — if `{"ok": False, "error": "rate_limited"}` comes
  back, that's real, not a bug to route around.
- `opencode`'s own program data/credentials stay where they are (global
  install) — this skill only controls where it's told to *ground its
  answers*, never touches its auth/session storage.

## Completion

Complete when the second opinion has been received and actually weighed
against the original reasoning — not just fetched and set aside.
