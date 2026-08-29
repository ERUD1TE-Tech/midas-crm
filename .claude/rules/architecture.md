# Architecture Rule

Apply when modifying architecture, shared abstractions, data flow, APIs, or system boundaries.

- Inspect existing architecture before introducing new structure.
- Identify the authoritative source of truth.
- Preserve established boundaries unless the task explicitly requires change.
- Do not create parallel sources of truth.
- Prefer additive, reversible changes.
- Escalate material governance or architectural conflicts.
- Keep architectural refactors separate from scoped feature work unless required.
- When designing a new multi-component assembly (not modifying existing code), define explicit ownership/contract boundaries between components as its own planning step, before scoping implementation phases. A phased plan optimized only for "smallest runnable increment per phase" does not by itself verify that later phases stay additive — a phase can pass its own acceptance test while still wiring components directly to each other in a way that makes the next swap or addition a rewrite. Check boundary ownership separately from runnability.
