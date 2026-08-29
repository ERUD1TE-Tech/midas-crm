#!/usr/bin/env node
// Stop hook: implements autonomous-project-steward's continuation loop natively
// (no Ralph plugin is installed on this machine, so this replaces it per the
// skill's own instruction to prefer native mechanisms over a custom runtime).
//
// Purpose: when steward mode is active, block the Stop event with a reason that
// re-enters the work cycle, so the user does not have to re-prompt after every task.
//
// Failure policy: this hook is a continuation-suppressor, not a security guardrail —
// its safe default on any error is the OPPOSITE of the PreToolUse guardrails. Here,
// "fail closed" means fail closed on FORCING more work: any missing/unreadable/
// malformed status file, or active !== true, allows the normal stop. An uncontrolled
// infinite loop from a buggy status file is worse than an accidental early stop.

const fs = require("fs");
const path = require("path");

// Real bug found and fixed 2026-08-28: this was a relative path (relative to
// whatever process.cwd() happened to be when the hook ran), not the project
// root. A steward cycle that ended with a `cd` into a nested vendored module
// directory (e.g. for a pip install/pytest run) and never explicitly reset
// cwd back could leave the hook's own process cwd wrong at the exact moment
// it fired -- fs.existsSync() on the wrong relative path silently returns
// false, and this hook's own documented failure policy (fail closed on
// FORCING continuation) means it allows the stop rather than erroring
// loudly. Real observed instance: steward-status.json still had active:true
// and cycleCount stuck at 157 with no error ever surfaced -- the loop just
// silently stopped continuing. Fixed by resolving relative to this hook
// script's own file location (__dirname is always .claude/hooks/,
// regardless of invocation cwd), not the ambient working directory.
const STATUS_PATH = path.join(__dirname, "..", "state", "steward-status.json");

// Real second bug found and fixed 2026-08-28 (same day as the STATUS_PATH
// fix above -- that fix was necessary but NOT sufficient, and this recurred
// even in a turn with zero shell `cd` calls): the outer invocation in
// .claude/settings.json was ALSO a relative path
// ("node .claude/hooks/steward-stop-continue.js"), so `node` itself could
// fail to locate this script at all before any code here ever runs --
// fixed there too (now an absolute path). Real diagnostic gap: neither
// failure mode left any trace anywhere, so this log is the fix for THAT --
// every real invocation (whatever the outcome) appends one line here, so a
// third occurrence is diagnosable from real evidence instead of another
// round of hypothesizing. Best-effort only -- a logging failure must never
// block the hook's real decision.
const LOG_PATH = path.join(__dirname, "..", "state", "steward-stop-hook.log");
function logInvocation(outcome, extra) {
  try {
    const line = `${new Date().toISOString()} cwd=${process.cwd()} outcome=${outcome}${extra ? " " + extra : ""}\n`;
    fs.appendFileSync(LOG_PATH, line);
  } catch {
    // Never let logging itself break the hook's real behavior.
  }
}

function allowStop(reason) {
  logInvocation("allow-stop", reason);
  // No output = no hookSpecificOutput = Claude Code applies the default (stop proceeds).
  process.exit(0);
}

function blockStop(status) {
  const cycle = (status.cycleCount || 0) + 1;
  const reason =
    `Autonomous Project Steward: work cycle ${status.cycleCount || 0} complete, continuing to cycle ${cycle}. ` +
    `Do not ask the user for input. Follow .claude/skills/autonomous-project-steward/SKILL.md: ` +
    `(1) reload VISION.md, (2) reconcile PROJECT_STATE.md against actual repo state, ` +
    `(3) reload PROJECT_TASKS.md and select the next highest-value ready task, ` +
    `(4) investigate -> plan -> implement -> verify -> review as warranted, ` +
    `(5) update PROJECT_TASKS.md and PROJECT_STATE.md with only evidence-backed claims, ` +
    `(6) check safe-stop conditions before continuing again. ` +
    `If no ready, non-blocked, valuable task remains, or a safe-stop condition applies, ` +
    `deactivate steward mode (set active:false in .claude/state/steward-status.json) and write docs/autonomous-session-report.md instead of continuing.`;

  try {
    status.cycleCount = cycle;
    status.lastContinuedAt = new Date().toISOString();
    fs.writeFileSync(STATUS_PATH, JSON.stringify(status, null, 2));
  } catch {
    // Bookkeeping failure alone should not prevent the (already-decided) continuation.
  }

  logInvocation("block-continue", `cycle=${cycle}`);
  console.log(
    JSON.stringify({
      decision: "block",
      reason,
    })
  );
  process.exit(0);
}

try {
  if (!fs.existsSync(STATUS_PATH)) {
    allowStop(`status-file-not-found path=${STATUS_PATH}`);
  }
  const raw = fs.readFileSync(STATUS_PATH, "utf8");
  const status = JSON.parse(raw);
  if (status && status.active === true) {
    blockStop(status);
  } else {
    allowStop(`active-not-true value=${status && status.active}`);
  }
} catch (err) {
  // Malformed status file: fail closed on forcing continuation, i.e. allow the stop.
  allowStop(`exception=${err && err.message}`);
}
