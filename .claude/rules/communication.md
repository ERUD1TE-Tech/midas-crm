# Communication Rule

Apply to any chat response and any async/external status update (e.g. a chat-bridge
message sent from an autonomous cycle).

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
