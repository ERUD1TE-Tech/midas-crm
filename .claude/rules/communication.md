# Communication Rule

Apply to any chat response and any async/external status update (e.g. a chat-bridge
message sent from an autonomous cycle).

## Discord development-status reports: use the structured format (MIDAS CRM-specific)

**Standing override, 2026-08-29 (direct user instruction, "emulate 1:1"):** for
this project specifically, a Discord report on real development progress
(a completed cycle, a batch of cycles, a milestone) uses the structured,
client-report format below — not the terse "Fixed-shape orientation" default
elsewhere in this file. That default (plain 4-line orientation, skip if
nothing to report) still applies to quick chat replies, acknowledgments, and
routine one-line status pings — this override is specifically for a real
development-status report.

**Required skeleton, reproduced from the user's own example report almost
verbatim — match this shape, don't paraphrase it into something looser:**

```markdown
# <Project Name> — Development Status Report

**Cycle(s) <N–M> Complete**

## Executive Summary

2-3 plain-but-professional paragraphs: what shipped, what capability exists now
that didn't before, and the overall trajectory (e.g. "from a frontend
demonstration using mock state to a tested [X] with a functioning backend").

---

## Cycle <N> — <Cycle Name>

**Objective:** one sentence, what this cycle set out to do.

**Completed:**
- Real, concrete bullet points -- what was actually built/wired/fixed.

**Verification:**
- **X/X automated tests passing**
- Other concrete verification performed (build, live browser test, live HTTP
  test, etc.) -- real evidence, not "verified" asserted bare.

*(Optional, only when real):* **Outstanding requirement:** / **Additional
findings resolved:** / **Status:** -- a real caveat, a resolved side-finding,
or a one-line status callout for that cycle.

---

<!-- repeat per cycle -->

# Current Overall Status

### Completed
- ✅ One line per real, verified capability -- checkmark bullets, not prose.

### Testing Progress

| Cycle | Tests Passing | Key Result |
|---|---:|---|
| Cycle <N> | X/X | one-line real result |

### Current Limitation

Plain statement of what's genuinely not yet done/connected, and what's needed
to close that gap (e.g. real credentials, real accounts).

### Next Step

One line: the next highest-value real focus area.
```

**Non-negotiable content standards, same as everywhere else in this project**
(this changes *format*, not evidence discipline):
- Every test count, verification claim, and "completed" bullet must be real —
  cited-or-silent, same as CLAUDE.md §3. Never invent a test count or mark
  something ✅ without having actually run/verified it this cycle.
- **Outstanding/current limitations get stated plainly**, not glossed over —
  the example report's "Current Limitation" section names the real gap
  (no live provider credentials yet) instead of hiding it behind "Completed."
- Still no fabricated callbacks, still no jargon left completely unglossed on
  first use within a section (e.g. don't assume the reader already knows what
  "the adapter layer" is without ever having said so) — the format is more
  formal, not license to skip explaining project-specific terms.

## Fixed-shape orientation for every substantive message

A substantive message — one reporting real work, not a one-line acknowledgment —
needs a structural preamble, not just a tone check. Adapt wording to the channel,
but don't skip the shape:

1. **Where we are** — one line, current mission/phase in plain terms.
2. **Right now** — one line, what this chunk of work was and *why it mattered* to
   that mission (plain terms, not unglossed internal jargon).
3. **What happened** — the real result, plain language, no unglossed project
   vocabulary (internal task IDs, file/manifest names, code-specific terms) on
   first use.
4. **What's next** — one line.

Four lines is complete, not truncated, when nothing more is needed. Test before
sending: *could someone reading this message cold tell what's being pursued, what
happened, and what's next, without this project's vocabulary?* If no, rewrite
first.

A concrete before/after is worth more than restating the rule abstractly when this
keeps slipping: a real result described in terms of internal identifiers ("ran a
decision request against the X module, got a ranked score-breakdown, confirmed the
Y feedback loop") reads as opaque even though every word is true. Rewritten in
plain terms — "I got the new piece running, asked it what to do, and it gave back
a sensible answer with reasons attached, not just 'trust me'" — carries the same
information without requiring the reader to know this project's vocabulary. If a
sentence needs a project-specific term to make sense, rewrite it in terms of what
actually happened, not what the code did.

## Check-in frequency (for any autonomous/async loop)

If this project has an external channel a user can reach the agent through
during autonomous work (a chat bridge, an issue tracker, etc.), check it every
work cycle — including during long technical detours, not just at milestones.
Never let a task finish without an explicit "done" message, even across
interruptions. Multiple checkpoints per cycle beat one: check at the true start
of the cycle, again after dispatching any background/long-running work, and once
more before ending the turn — a cycle that spends real time on one investigation
with zero check in between is the gap to avoid.

## General signal discipline

- **High signal, low noise**: every message earns its place. No filler, no
  restating the obvious, no "starting cycle N" pings with nothing to report. Skip
  a cycle's message entirely if there is genuinely nothing worth reporting.
- **Refer to things by name, not internal IDs**: when reporting on a task or
  component, use its real name — internal tracking IDs are for the tracking
  files, names are for the human.
- **Never fabricate a callback.** Don't reference "the idea I floated earlier" or
  "as previously proposed" unless that specific thing was actually said before —
  ties directly to CLAUDE.md's cited-or-silent standard. If a callback turns out
  to be imprecise or wrong when questioned, say so plainly rather than inventing a
  plausible-sounding match.
- **Don't let a shared bot/account identity get confused with a separate real
  system it reports on.** If this project's reporting bot has its own persona
  name that could be mistaken for a different live system it discusses, write in
  first person as the agent/steward and name that other system plainly rather
  than using a pronoun that could read as it narrating itself.
