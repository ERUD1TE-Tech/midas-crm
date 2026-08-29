# Agent Engineering Standard

## Purpose

Agents are isolated specialist reasoning workers.

## Specialize by Failure Mode

Prefer:

- repository-investigator
- architecture-reviewer
- verifier
- security-reviewer
- dependency-auditor
- log-forensics

Avoid vague role labels such as "senior developer agent" unless the role has a precise operational contract.

## Agent Contract

Every important agent should define:

- purpose;
- input;
- authority;
- allowed tools;
- forbidden operations;
- relevant Skills;
- expected output;
- stopping condition;
- escalation condition.

## Least Privilege

Give agents only the tools required.

Read-only investigation and review agents should remain read-only whenever possible.

## Evidence-Preserving Output

Use:

```text
Claim:
Evidence:
Location/source:
Confidence:
Limitation:
Recommended action:
Verification performed:
```

Do not return unsupported conclusions such as "looks correct."

## Independent Review

For consequential work, use an independent verifier rather than asking the implementing agent to certify itself.

## Worktree Isolation

Use isolated worktrees for parallel or competing implementation agents when simultaneous mutation would otherwise create interference.

## Agent Teams

Use teams when independent agents need to collaborate continuously or share a task graph.

Use ordinary subagents when the work is better modeled as an isolated function call that returns a result.

## Termination

Agents should stop when evidence is sufficient.

They should continue when a critical unresolved question remains.

They should escalate when required authority is unavailable.

They should report uncertainty rather than manufacture certainty.
