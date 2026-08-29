# Security Rule

Apply whenever credentials, authentication, authorization, external systems, production infrastructure, or sensitive data are involved.

- Never expose secrets.
- Do not weaken security controls to make implementation easier.
- Use permissions/sandbox for capability boundaries.
- Use deterministic checks for deterministic security properties.
- Treat third-party Skills/MCP integrations as supply-chain dependencies.
- Escalate uncertain security behavior rather than guessing.
- **Telemetry/malware check on any third-party code brought into the repo**
  (vendored dependency, scavenged module, copy-pasted snippet): before marking
  it verified, grep it for known telemetry SDKs (PostHog, Sentry, Mixpanel,
  Segment, Amplitude, and similar) and for real outbound network calls
  (`requests`/`httpx`/`urllib`/raw sockets) that aren't part of its stated
  purpose. Read the actual call site, not just the import — a defensive check
  (e.g. an SSRF guard blocking internal IPs) is not telemetry. Report findings
  plainly either way (clean, or a real concern) rather than only reporting
  when something's found.
- **Responsible disclosure for secrets found in third-party code**: a real
  secret found in a third-party repo goes to the repo owner (a disclosure
  record, if this project keeps one), not into this project's own credential
  inventory. Always verify before treating a pattern match as real — automated
  secret scanners have a high false-positive rate (test fixtures, vendor
  example credentials, dummy synthetic keys); read the actual file/line for
  every hit before treating any of it as real, and only an
  individually-verified real hit goes into a disclosure/incident record. A
  live key found and confirmed real belonging to *this* project goes straight
  into its credential inventory, no need to ask each time.

## Skill Trust Tiers

Classify Skills — especially third-party ones — by capability, and scale
isolation/review/approval accordingly:

- **T0** read-only (research/inspection)
- **T1** local mutation (code edits)
- **T2** external access (network/API/MCP)
- **T3** state-changing (git push, deployment, DB mutation)
- **T4** high-impact (production infrastructure, credentials, irreversible actions)

Treat third-party Skills/MCP integrations as supply-chain dependencies: review
source, maintainer, tool access, shell commands, network behavior, hooks, and
credential requirements before installation or use.
