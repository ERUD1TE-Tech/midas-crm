#!/usr/bin/env node
// SessionStart hook: automatically grounds every new session in this project's
// current truth, so no session has to be manually re-briefed and none can silently
// skip grounding itself before acting.
//
// Purpose: read VISION.md / PROJECT_STATE.md / PROJECT_TASKS.md / steward-status.json
// and inject a compact summary as additionalContext. Also auto-runs `git init` on a
// freshly-copied template instance (see runGitInitIfFreshTemplate below) — a real,
// deterministic replacement for README's manual "step 2," so a copy that never gets
// git-initialized isn't a silent gap a session has to remember to catch. This hook is
// informational/setup-only, never a startup gate: it never blocks session start. Fails
// open: any read/parse/exec error produces no output (or a note, for git init) rather
// than breaking startup, since a broken bootstrap hook must never be able to prevent
// Claude Code from starting.

const fs = require("fs");
const { execSync } = require("child_process");

function readIfExists(path) {
  try {
    return fs.readFileSync(path, "utf8");
  } catch {
    return null;
  }
}

// Each project file has a different shape, so blank-detection is file-specific rather
// than one generic text filter (a generic filter proved fragile against markdown
// tables and wrapped boilerplate lines during testing — see PROJECT_STATE.md /
// PROJECT_TASKS.md's actual verification record for the bug this replaced).

function isTasksBlank(content) {
  if (content === null) return true;
  // Blank means: no actual task/completed-item row, only header/separator/prose.
  return !/^\|\s*[A-Z]\d+\s*\|/m.test(content);
}

// Strip HTML comments before measuring "real content" — this template's own
// blank scaffolds (PROJECT_STATE.md, VISION.md) use `<!-- fill this in -->`
// guidance comments under each heading, which have visible characters but
// aren't real content a human wrote.
function stripComments(text) {
  return text.replace(/<!--[\s\S]*?-->/g, "");
}

function isStateBlank(content) {
  if (content === null) return true;
  // Blank means: every "## Section" body is empty (only blank lines/comments) before
  // the next heading or EOF.
  const sections = content.split(/^## /m).slice(1); // drop the H1/intro before first "##"
  for (const section of sections) {
    const body = stripComments(section.split("\n").slice(1).join("\n")).trim();
    if (body.length > 0) return false;
  }
  return true;
}

function isVisionBlank(content) {
  if (content === null) return true;
  // Vision.md ships as "## Section" headings with only a guidance comment under
  // each (same shape as PROJECT_STATE.md) — reuse the same per-section,
  // comment-stripped emptiness check. Fall back to a raw length check for a
  // non-standard VISION.md that isn't sectioned this way at all (e.g. someone
  // wrote free-flowing prose with no "##" headings) — a real write-up is always
  // far longer than the ~10-char bare "# Vision" starter.
  const sections = content.split(/^## /m).slice(1);
  if (sections.length === 0) {
    return stripComments(content).trim().length < 300;
  }
  for (const section of sections) {
    const body = stripComments(section.split("\n").slice(1).join("\n")).trim();
    if (body.length > 0) return false;
  }
  return true;
}

// Fresh-template detection (blank VISION/STATE/TASKS + no .git yet) is the same
// condition either way, so git-init and the bootstrap message share one check
// rather than duplicating the "is this a fresh copy" logic.
function runGitInitIfFreshTemplate() {
  if (fs.existsSync(".git")) return ""; // already a real repo -- never touch it
  try {
    execSync("git init", { stdio: "ignore" });
    return (
      "\n- Ran `git init` automatically (fresh template copy, no existing `.git`) " +
      "so this project has clean history from the start, per README.md's step 2 " +
      "-- no manual init needed. Nothing has been staged or committed; that's still " +
      "a real decision for whoever does the first real work here."
    );
  } catch {
    // git not on PATH, or some other real failure -- don't block startup over it,
    // but say so plainly rather than silently leaving no repo with no explanation.
    return (
      "\n- Attempted to auto-run `git init` but it failed (git not on PATH, or " +
      "another real error) -- this project has no repository yet; run `git init` " +
      "manually before relying on version control."
    );
  }
}

try {
  const vision = readIfExists("VISION.md");
  const state = readIfExists("PROJECT_STATE.md");
  const tasks = readIfExists("PROJECT_TASKS.md");
  const stewardRaw = readIfExists(".claude/state/steward-status.json");

  const visionBlank = isVisionBlank(vision);
  const stateBlank = isStateBlank(state);
  const tasksBlank = isTasksBlank(tasks);

  let stewardNote = "";
  if (stewardRaw) {
    try {
      const s = JSON.parse(stewardRaw);
      if (s && s.active === true) {
        stewardNote =
          `\n- autonomous-project-steward shows active:true from a previous session ` +
          `(cycleCount ${s.cycleCount ?? "?"}). If that session ended abnormally rather ` +
          `than via a safe stop, this is stale — verify before trusting it, and reset ` +
          `active:false in .claude/state/steward-status.json if so.`;
      }
    } catch {
      // Malformed steward status is not this hook's concern; steward-stop-continue.js
      // handles its own fail-open behavior independently.
    }
  }

  let context;
  if (visionBlank && stateBlank && tasksBlank) {
    const gitInitNote = runGitInitIfFreshTemplate();
    context =
      "SESSION BOOTSTRAP: VISION.md, PROJECT_STATE.md, and PROJECT_TASKS.md are all " +
      "blank — this looks like a freshly copied template instance with no project " +
      "history yet, not an ongoing project. Read README.md for how this template is " +
      "meant to be used. Do not invent project history or assume prior context exists. " +
      "If the user starts describing a real task, that's the actual first project " +
      "work — capture it in VISION.md/PROJECT_STATE.md as you go rather than only in " +
      "conversation." +
      gitInitNote +
      stewardNote;
  } else {
    context =
      "SESSION BOOTSTRAP: this project has prior history — ground yourself in it " +
      "before acting, do not restart investigation from zero or ask the user to " +
      "re-explain what's already recorded. Read VISION.md (strategic direction), " +
      "PROJECT_STATE.md (current reality — reconcile against actual repo state, " +
      "don't trust it blindly), and PROJECT_TASKS.md (work queue) now, in that order. " +
      "Before ending any session that did meaningful work, update PROJECT_STATE.md " +
      "and PROJECT_TASKS.md with what actually changed and was verified — the next " +
      "session has no memory of this conversation, only what's written to disk." +
      stewardNote;
  }

  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "SessionStart",
        additionalContext: context,
      },
    })
  );
} catch {
  // Fail open: bootstrap is a convenience, never a startup gate.
}
