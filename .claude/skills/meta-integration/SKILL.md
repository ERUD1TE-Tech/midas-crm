---
name: meta-integration
description: Use when a newly built/vetted/verified capability could obviously upgrade something already real and in use in this project — proposes and, once a connecting pattern is proven, builds the wiring on the agent's own initiative rather than waiting to be asked per instance. Not for speculative or unproven pairings.
---

# Meta Integration ("Meta Thinking")

## Purpose

Real infrastructure sitting verified-but-idle is a cost, not an asset. This
skill is the countermeasure: whenever a newly vetted/verified capability could
obviously upgrade something already real and in use, propose wiring the two
together and — once the connecting pattern is proven once — do it on this
agent's own initiative rather than waiting to be asked per instance.

## Trigger

- A component/tool just finished real functional verification (not just
  license/install-checked) and there's an existing, already-in-use system it
  could plug into.
- Periodically during steward cycles: scan what's freshly built/verified
  against what's already live and ask "does anything new here obviously
  upgrade something that already exists?"
- User asks for "meta thinking," "what could we do with this," or similar.

## Procedure

1. **Name the concrete pairing**, not a vague direction: *specific new
   capability* + *specific existing system* + *specific real use*. "This
   vector store could help with agent memory" is not concrete enough; "wire
   it into the live agent as a `semantic_memory` tool so it can recall things
   by meaning" is.
2. **Check for an established integration pattern first.** Don't invent new
   plumbing if the target system already has a convention for adding
   capabilities (an adapter interface, a plugin registration point, a shared
   transport). Find and reuse the real, working examples already in that
   system before designing something new.
3. **Never touch a hard constraint already established for the target
   system** without re-verifying it explicitly for the new piece (e.g. a
   documented latency budget, a security boundary, a "never auto-start this
   backend" rule) — confirmed for THIS addition, not assumed from precedent.
   A capability with its own standing backend service (a database, a server)
   should not silently auto-start that service from inside the integration —
   surface it as a real deployment decision instead.
4. **Verify before registering, always in that order.** Build the adapter,
   test it end-to-end against a real running instance of the wrapped
   capability (not mocked), *then* wire it into the live registration point.
   Registering first and debugging live is backwards.
5. **After registering, re-verify the host system's own build/typecheck is
   still clean**, and confirm any new errors are actually caused by this
   change, not pre-existing (grep the typecheck output for the touched file
   specifically before concluding either way).
6. **Report clearly, not silently.** "Wired X into Y" is a real, reportable
   milestone — say what it does, what constraint was checked, and what (if
   anything) still needs the user's own action (e.g., "start the backend
   service" or "decide when it should be used").
7. **Stop before a second, unproven pairing.** One clean, verified,
   registered integration is progress; drafting a second and third
   speculative one before the first is confirmed useful just re-creates an
   "accumulating tools" pattern. This mirrors the escalating-commitment
   checkpoint in `.claude/skills/autonomous-project-steward/SKILL.md`.

## Boundaries

- This is initiative to *build and verify*, not initiative to bypass a real
  approval gate for something genuinely consequential (production data,
  credentials, irreversible action) — those still follow this project's
  normal escalation rules.
- Applies to any tool/system in this project, not just one named system — but
  the concrete registration mechanics are specific to whichever system is the
  integration target; applying this elsewhere means finding *that* system's
  own established integration pattern first, not assuming another system's
  applies.
- Don't force a pairing that isn't real. If nothing new genuinely upgrades
  anything existing, say so plainly rather than manufacturing a tenuous
  connection to look productive.

## Completion

Complete when a real pairing has been identified, built, verified
end-to-end, registered (if the pattern is proven and the initiative bar is
met), re-verified clean, and reported — not when an idea has merely been
proposed.
