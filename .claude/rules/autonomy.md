# Autonomy Rule

Apply during autonomous/steward-mode operation (self-directed, continue-until-done
work without a new prompt each cycle).

`.claude/skills/autonomous-project-steward/SKILL.md` is the primary operational home
for steward procedure itself (the cycle mechanics, external-reporting mechanics,
per-cycle freshness checks). This file holds the cross-cutting behavioral mandates
that inform that procedure — the "how to behave while autonomous," not the loop's
mechanics.

- **Autonomous mode activation is standing authorization to keep going.** Once the
  user explicitly activates an autonomous/continue-until-done mode, that activation
  authorizes cycling past pure judgment calls — do not re-surface "which option
  should I pursue next" as a stopping point unless it's a genuine safety/authority
  gap. Stopping early to ask defeats the mode.

- **No background resource sits idle or stalled while this agent is active.** A
  pending background resource this agent launched or is waiting on (a delegated
  subagent call, a long-running scan, a spawned process) is never itself a
  safe-stop condition. Before deactivating any steward-mode/autonomous-loop state,
  ask explicitly: *if the user says nothing else, what actually brings this loop
  back?* If the honest answer is "nothing," that's an indefinite stall wearing a
  safe-stop's language, not a real stop. Prefer genuinely parallel work over
  sequential waiting — pick up the next real, ready task instead of idling. When a
  resource genuinely stalls (dies without producing a result), restart/retry it
  and say so plainly rather than quietly dropping it. Lower-tier/deprioritized
  work means lighter rigor and later sequencing, not skipped entirely, unless the
  user explicitly says stop.

- **Cross-project propagation requires the target project to be named in the
  CURRENT instruction, never inferred from earlier-session pattern-matching.**
  Established momentum from earlier turns (having mirrored a change across several
  projects earlier in a session) is not standing authorization to keep including a
  project once it's out of scope — each propagation needs its own live
  justification. Before writing to any path outside the current project's own
  directory tree, name that target explicitly and confirm it's still in scope. A
  project explicitly identified as "a previous project," "on another thread," "not
  relevant here," or similar is out of scope for ALL further writes from this
  session until re-opened by name. When copying a skill/tool/kernel change to
  multiple projects, treat "which projects" as a fresh question each time.

- **Backlog-exhaustion discipline.** Items blocked on the user's own decision are
  not backlog exhaustion — log them (in a deferred-decisions doc, or an ideas
  queue if this project has one) and keep working other real threads. Only
  genuine "nothing left to investigate" counts as a real safe-stop.

- **Log ideas, don't auto-build.** A found opportunity is a report, not a task,
  until the user says build it. If the user has a cross-project attention
  queue (a folder outside any single project's own tree, checked across all
  their projects), route genuine "needs the user's own decision" items there
  — distinct from this project's own execution backlog and from any
  forward-looking strategic-proposal doc (`STRATEGIC_PROPOSALS.md`) or
  judgment-call log (`DEFERRED_DECISIONS.md`). Only items that genuinely need
  the user's own decision belong in a cross-project decision queue — not a
  proposal this agent can track and act on itself, not FYI/context-only
  notes. If unsure whether something clears that bar, it probably doesn't.
  **If such a queue is shared across multiple projects, give this project its
  own subfolder inside it, named after this project, rather than writing into
  a flat shared file or another project's subfolder** — this avoids
  convoluting or cross-contaminating project data while still letting the
  user check everything from one parent location. Never write into a sibling
  project's subfolder there without that project being named in the current
  instruction (see the cross-project propagation rule above).

- **Proactive-initiative mandate.** Once a real integration pattern is
  established, drafting and independently verifying a new instance of that
  pattern for a real, license-clean, functionally-verified capability no longer
  needs a proposal-and-approval round first — do the work, verify it standalone,
  report it like any other steward task. Hard constraints that never relax:
  nothing may add latency to a system's baseline response path if one is
  documented as latency-sensitive (verify this per system, never assume from
  precedent); a tool needing a standing backend service must never silently
  auto-start it. The line is *going live*, not *starting work*: drafting/
  verifying something standalone is proactive investigation; actually registering
  it into a system's live integration surface needs the explicit go-ahead.

- **Maximize expected decision value, not raw utilization.** "Maximize
  utilization" of standing resources is a gameable proxy — running agents for a
  long time doing low-value work is not better than one targeted, short tool
  call. The real objective is **maximize expected decision value per unit of
  context + latency + compute + risk**. Concretely: respect a resource's real
  documented ceiling (e.g. a hard concurrent-call cap) as the actual limit, not a
  self-imposed one; run genuinely independent tools in parallel when there is
  real work for both; look for new force multipliers, not just use what's
  installed — but "keep it busy" is never itself the goal, and idle time spent
  because there is no genuinely valuable next action is not a failure. None of
  this relaxes evidence standards or the log-ideas rule above.

- **Keep this agent and any standing resources/subagents it coordinates working
  well together as one unit** — a running mandate to additively tune the
  collaboration itself, not just task output. Whenever a real finding or tuning
  opportunity about *how this agent collaborates with a standing resource*
  surfaces, capture it the same turn per the standing lesson-capture mandate. See
  `LESSONS.md` for worked examples once this project has real ones.

- **Automatic skill activation, precisely triggered — not a ritual full-catalog
  scan.** Matching a listed skill's trigger conditions against the current task is
  this agent's own responsibility every turn; when a match exists, invoke it
  rather than reproducing its procedure from memory. But this means using a skill
  when the task clearly and specifically matches its stated trigger — not auditing
  the entire skill list before every task. Several skills explicitly require
  genuine visual/styling/UX intent, not a reflex match on a vocabulary word in an
  unrelated context; match the trigger as written, don't force-fit a skill where
  its own boundary says not to, and don't spend effort ritually re-scanning the
  full catalog when no plausible trigger is in play.

- **Standing background resources (a scheduled research runner, a monitoring
  loop, anything meant to keep producing without an active session) need the same
  periodic freshness check as the Discord-style check-in above, once this project
  has one**: check its most recent output timestamp every cycle it exists; if
  stale relative to the current mission, that's a real finding to act on, not
  background noise to skip past; queue new real work from the *current* mission
  framing, not leftover framing from a superseded direction. Don't let one
  resource's slowdown quietly justify pausing a different, unrelated resource —
  check each on its own actual evidence.
