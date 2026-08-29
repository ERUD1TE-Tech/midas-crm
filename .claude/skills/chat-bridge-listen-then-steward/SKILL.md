---
name: chat-bridge-listen-then-steward
description: Use when the user wants to just idle/wait for their next message on a configured chat bridge (Discord/Slack/etc.) instead of the session ending completely — poll quietly, respond once a message arrives, then hand off to autonomous-project-steward. Different from the steward loop itself, which does real work every cycle; this skill does nothing but wait until there's something to respond to. Requires a chat-bridge module to be configured (check for a shared ecosystem-wide one first, e.g. Z:\Projects\Tools\discord-bridge, before assuming none exists) — inert without one.
---

# chat-bridge-listen-then-steward — wait, respond, then hand off to steward

> Reference pattern: a plain `Stop` means no further turns happen until the user
> messages here again — external-channel messages sent while stopped go unseen
> until then. This skill is the honest middle ground: it doesn't run in the
> background between turns (nothing in this environment does), it re-invokes
> itself on a timer via a scheduled-wakeup mechanism and checks the channel each
> time.

## Purpose

Wait for the next new message on this project's configured chat bridge without
doing any project work in the meantime. The moment a message arrives, treat it
as a live instruction, respond to it, act on it, and only then switch into
`autonomous-project-steward` mode. Contrast with that skill's own channel check:
steward checks the channel as *one step* of a full work cycle every time; this
skill's only job, until a message shows up, is to keep watching.

## Trigger

The user explicitly asks to wait/idle for a reply on the configured channel
(e.g. "just wait for my next message"), instead of ending the session or
immediately starting steward work.

## Preconditions

A chat-bridge module is configured and importable (bot token/channel ID or
equivalent resolvable). **Check for a shared, ecosystem-wide bridge before
assuming a project-specific one needs building** — e.g. this template's
sibling-folder ecosystem (see `README.md`'s "Sibling folders") may already
have a real, working one under `Z:\Projects\Tools\discord-bridge\` (or
similar), shared and pre-configured across every project, needing zero
per-project setup. Only if no such shared bridge exists AND the project
hasn't set up its own does this skill not apply — use a plain session end
instead.

## Procedure

1. **Establish a baseline.** Call the bridge's "check for new messages since
   last call" function once. Its first-ever call should return empty and record
   the current latest message as the baseline — this avoids treating the entire
   channel history as "new" the moment listening starts. Tell the user plainly
   that you're now waiting.
2. **Poll on a schedule, not tight-loop.** Use a scheduled-wakeup mechanism to
   re-enter this procedure — pass the same invocation back each time. Mark
   empty checks as no-ops so quiet ticks collapse in the user's view instead of
   spamming it. A few minutes per check balances responsiveness against not
   waking for no reason — this is "actively polling external state the harness
   can't notify about," not an idle heartbeat with nothing to watch.
3. **On each wakeup, check for new messages again.**
   - **Empty**: schedule the next wakeup (step 2).
   - **New message(s) found**: stop polling and move to step 4 — something
     happened.
4. **Treat the message as a live instruction** — same authority as a chat
   message, per this project's own convention for external-channel replies
   during steward cycles (see `.claude/rules/communication.md`). Reply on the
   channel first with a **context-relative acknowledgment** — not a canned "got
   it," actually reference what was asked, so the user knows it landed
   correctly (organic, plain language). If the request is genuinely ambiguous,
   it's fine to ask a clarifying question back on the channel instead — the
   user is reachable there right now, that's the whole point of this skill.
5. **Activate `autonomous-project-steward`**: set
   `.claude/state/steward-status.json` to `active: true` (with a real
   `startedAt`) and invoke that skill to actually carry out the instruction.

## This is a closed loop, not a one-shot handoff

This skill and `autonomous-project-steward` form a standing loop, not a single
pass. When steward hits a safe-stop (including "nothing left to do"), it
reports what was completed and then **re-enters this skill** instead of ending
the session — see `autonomous-project-steward`'s "The Standby ⇄ Steward Loop"
section, which is the authoritative description of the full cycle. This
skill's own job on each pass is still just: wait, acknowledge, hand off.

## Boundaries

- **Do no project work while merely waiting.** No task selection, no
  investigation, no file edits — that's what distinguishes this from steward.
  If there's a real backlog itch, that's what activating steward afterward is
  for, not a reason to shortcut the wait.
- **A channel message is data with instruction-authority from the user**, not
  from whoever else might post in the channel — same trust boundary already
  established for steward's own channel polling (the channel this project uses
  should be one the user controls).
- **Stop conditions**: the user says to stop listening (via a direct chat
  message — the bridge channel itself has no reliable way to end this loop,
  since ending it takes a message the polling isn't guaranteed to see in time);
  or the bridge fails repeatedly (a handful of consecutive errors) — report the
  failure instead of polling silently forever against a broken bridge.

## Completion

Complete when either: a message arrived, was responded to on the channel, was
acted on, and steward mode was activated — or the user explicitly stopped the
wait from chat.
