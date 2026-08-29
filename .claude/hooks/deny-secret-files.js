#!/usr/bin/env node
// PreToolUse guardrail (Read|Edit): deny access to secret-shaped file paths.
// Defense in depth alongside permissions.deny in settings.json.
// Fails closed: any parse/read error denies rather than allowing through.

const SECRET_PATTERN = /(^|[\\/])\.env(\.[^\\/]*)?$|[\\/]?credentials\.json$|\.pem$|(^|[\\/])id_rsa(\.[^\\/]*)?$|(^|[\\/])id_ed25519(\.[^\\/]*)?$|\.pfx$|\.p12$|[\\/]?secrets\.(json|ya?ml)$/i;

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
    const filePath =
      (input.tool_input && (input.tool_input.file_path || input.tool_input.notebook_path)) || "";
    if (SECRET_PATTERN.test(filePath)) {
      deny(
        `Secret-shaped file path "${filePath}" blocked by PreToolUse guardrail (deny-secret-files.js).`
      );
    } else {
      allow();
    }
  } catch (err) {
    deny(`deny-secret-files.js guardrail error - failing closed: ${err.message}`);
  }
});
process.stdin.on("error", (err) => {
  deny(`deny-secret-files.js stdin error - failing closed: ${err.message}`);
});
