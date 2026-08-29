# PIVOT-X §11 / §09 — Scoring & Confidence Architecture + Stage Gates

## The core rejection

**PIVOT-X rejects a single "startup score" as the primary decision object.** It uses
multiple independent dimensions plus gate logic. Any output that collapses to one number
has violated the framework.

## The 12 scoring dimensions

| Dimension | Question |
|---|---|
| **Problem Strength** | Is the problem worth solving? |
| **Customer Strength** | Is there a reachable, motivated buyer? |
| **Market Attractiveness** | Is the opportunity sufficiently large / attractive? |
| **Solution Strength** | Does the solution materially win? |
| **Economic Viability** | Can unit economics and cashflow work? |
| **Technical Feasibility** | Can the system be built and operated? |
| **Distribution Potential** | Can demand be reached economically? |
| **Operational Readiness** | Can the business deliver consistently? |
| **Security / Compliance** | Can critical obligations be met? |
| **Defensibility** | Does the advantage resist commoditization? |
| **Execution Capability** | Can *this particular team* execute? |
| **Evidence Confidence** | How trustworthy is the supporting evidence? |

Score each 0–100 **independently**. Do not let a strong dimension inflate a weak one.

## Multiplicative logic

Composites are **multiplicative, not additive** — a near-zero in any factor collapses
the composite, which is the intended behavior:

```text
OPPORTUNITY ≈ Problem × Demand × Economics × Distribution × Execution
TECHNICAL   ≈ Feasibility × Reliability × Security × Maintainability
DURABILITY  ≈ Retention × Margin × Distribution × Defensibility × Adaptability
```

This is the arithmetic expression of **P3** — averages hide fatal conditions;
multiplication exposes them.

## Confidence separation (mandatory reporting format)

**Report potential and confidence separately.** Example, verbatim from the framework:

> "Economic potential 92/100; evidence confidence 25%."

**A high theoretical opportunity with weak evidence is not a high-confidence
opportunity.** Never merge the two into a single blended figure — that is the §19
*false precision* failure mode.

## Reality Gap

```text
REALITY GAP = CLAIMED MATURITY - EVIDENCE-BACKED MATURITY
```

Compute against the maturity ladders (P0–P11, D0–D6, R0–R8 in `schemas.md`). A large
Reality Gap is itself a finding — it measures how far the stated position has drifted
from what the evidence supports, and is often the single most decision-relevant number
in a founder-run project.

---

# §09 — Stage Gates & Clearance Logic

## Gates A–J

| Gate | Clearance question | Failure response | Fed by |
|---|---|---|---|
| **A** | Problem is real, significant and recurring | KILL / REFRAME | Phase I |
| **B** | Demand is evidenced at sufficient strength | TEST MORE / PIVOT | Phases II, III |
| **C** | Solution produces superior or necessary outcome | REDESIGN | Phase IV |
| **D** | Business model can plausibly become profitable | REWORK / KILL | Phase V |
| **E** | Technical system is feasible and proportionate | ARCHITECTURE CHANGE / KILL | Phase VII |
| **F** | Distribution path is economically credible | CHANNEL PIVOT / KILL | Phase VI |
| **G** | Launch risk is acceptable: security, legal, reliability, support | NO-GO | Phases VIII, IX |
| **H** | Commercial proof is repeatable | PIVOT / KILL / STAY SMALL | Phase X |
| **I** | Scale does not destroy economics or operations | RESTRUCTURE / CAP SCALE | Phases VIII, X |
| **J** | Advantage and adaptability support durability | REPOSITION / EXIT / DEFEND | Phases III, X |

## Adjudication rules

1. **Critical gates override averages (P3).** A fatal condition at any gate blocks
   clearance regardless of composite scores elsewhere.
2. **Evidence grade must meet the escalation ladder** (`evidence-model.md`) for the
   commitment level the gate authorizes.
3. **A gate with an unrun feeding pass is not cleared** — it is `INSUFFICIENT EVIDENCE`
   (**P2**), which is distinct from failed.
4. **The Decision Adjudicator clears gates, not the role that produced the evidence**
   (**P5**).
5. **VETO authority is absolute within charter** — Architect (technical impossibility),
   Finance (structurally negative economics), Security (unrecoverable exposure), Legal
   (prohibition), QA (unacceptable defect state at release), DevOps (unsafe/unrecoverable
   deployment). A veto is not outvoted by enthusiasm elsewhere.

## Decision states

| State | Meaning | Typical next move |
|---|---|---|
| **BUILD** | Evidence is sufficient for the current investment step. | Execute the *current step only*; re-gate at the next. |
| **TEST** | Potential exists but one or more critical uncertainties remain. | Run the highest-EV experiment (§10). |
| **PIVOT** | Opportunity remains, current formulation does not. | Reframe and re-enter at the earliest affected gate. |
| **HOLD** | Potential exists; timing/resources make immediate action irrational. | Set explicit re-evaluation trigger and revisit date. |
| **KILL** | Expected value is negative or a critical assumption is falsified. | Record the falsification; preserve reusable assets/learning (§14). |
| **EXPLORE** | Interesting but too immature for commercial commitment. | Cheap discovery only; no build commitment. |

> **BUILD is scoped to the current investment step**, never to the whole venture (**P8**
> — prefer reversible, staged commitments over large irreversible bets).

## Hard-stop conditions (§09)

Any one of these ends the run regardless of every other score:

- Critical **legal prohibition**.
- **Unrecoverable security risk**.
- **Structurally negative unit economics**.
- **No credible customer path** after adequate testing.
- **Technical impossibility** without a different product thesis.

A hard stop produces **KILL** or **PIVOT** — never a conditional BUILD with the hard stop
listed as a "risk to monitor".

## Portfolio mode (§14)

When ranking multiple opportunities rather than clearing one:

```text
RANK BY   Risk-Adjusted Profit + Reusable Asset Value + Strategic Option Value
MINUS     Capital + Time Cost + Operational Burden + Downside Risk
```

Per §14's founder economics: **a project can be commercially modest yet strategically
valuable — but the trade must be explicit**, never an unstated justification for
proceeding on weak commercial evidence.
