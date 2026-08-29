#!/usr/bin/env node
// PreToolUse guardrail (Bash|PowerShell): deny destructive command patterns.
// Defense in depth alongside permissions.deny in settings.json.
// Fails closed: any parse/read error denies rather than allowing through.
// Commands whose text references a scratch/temp path are exempted.

const SCRATCH_HINT = /[\\/](temp[\\/]claude|scratchpad)[\\/]/i;

const DESTRUCTIVE_PATTERNS = [
  /\brm\s+-[a-z]*r[a-z]*f[a-z]*\b/i, // rm -rf / -fr / -Rf etc.
  /\brm\s+-[a-z]*f[a-z]*r[a-z]*\b/i,
  /git\s+push\s+(--force|-f)\b/i,
  /git\s+push[^\n]*--no-verify\b/i,
  /git\s+reset\s+--hard\b/i,
  /git\s+clean\s+-[a-z]*f\b/i,
  /git\s+branch\s+-D\b/i,
  /Remove-Item[^\n]*-Recurse[^\n]*-Force\b/i,
  /Remove-Item[^\n]*-Force[^\n]*-Recurse\b/i,
];

function deny(reason) {
  console.log(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: reason,
    },
  }));
  process.exit(0);
}

function allow() {
  console.log(JSON.stringify({
    hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "allow" },
  }));
  process.exit(0);
}

let raw = "";
process.stdin.on("data", (chunk) => (raw += chunk));
process.stdin.on("end", () => {
  try {
    const input = JSON.parse(raw);
    const command = (input.tool_input && input.tool_input.command) || "";
    if (SCRATCH_HINT.test(command)) {
      allow();
      return;
    }
    const hit = DESTRUCTIVE_PATTERNS.find((re) => re.test(command));
    if (hit) {
      deny(
        `Destructive command pattern blocked by PreToolUse guardrail (deny-destructive-commands.js): matched ${hit}.`
      );
    } else {
      allow();
    }
  } catch (err) {
    deny(`deny-destructive-commands.js guardrail error - failing closed: ${err.message}`);
  }
});
process.stdin.on("error", (err) => {
  deny(`deny-destructive-commands.js stdin error - failing closed: ${err.message}`);
});
