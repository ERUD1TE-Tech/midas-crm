# PIVOT-X §06 / §10 — Evidence & Epistemic Model + Experiment Engine

## Evidence hierarchy

| Grade | Evidence state | Decision weight |
|---|---|---|
| **E0** | Imagination / founder belief | Discovery only |
| **E1** | Anecdotal: isolated conversations, comments, friends | Weak |
| **E2** | Qualitative: repeated interviews / observation | Moderate |
| **E3** | Behavioral: signups, usage, repeat action, deliberate attempts | Strong |
| **E4** | Transactional: payments, deposits, paid pilots | Very strong |
| **E5** | Repeated commercial evidence: multiple customers / cohorts | Very strong |
| **E6** | Robust evidence across segments, channels and time | Highest |

**Grading discipline.** Grade the *evidence*, not the confidence of the person
presenting it. A strongly-worded E0 is still E0. Where a claim rests on multiple
sources, grade to the **weakest link in the causal chain**, not the strongest supporting
data point.

## Epistemic states

```text
KNOWN | PROBABLE | PLAUSIBLE | SPECULATIVE | UNKNOWN | CONTRADICTED | FALSIFIED
```

Per **P2**, these are *first-class outputs*. `UNKNOWN` is a legitimate, complete answer.
`CONTRADICTED` (evidence points against) and `FALSIFIED` (the falsifier fired) are
distinct and must not be softened into "needs more research".

## Claim record

Every material claim travels this chain, recorded in full:

```text
CLAIM -> ASSUMPTION -> HYPOTHESIS -> TEST -> RESULT -> EVIDENCE GRADE
      -> CONFIDENCE -> DECISION IMPACT -> FALSIFIER
```

## Evidence quality dimensions

A practical evidence score considers:

| Dimension | Question |
|---|---|
| **Strength** | How directly does this evidence bear on the claim? |
| **Independence** | Was it produced free of the interested party's influence? |
| **Recency** | Is it current, given this domain's volatility (**P9**)? |
| **Sample quality** | Who/what was measured, and is it representative of the ICP? |
| **Measurement quality** | Does the instrument actually measure the claimed thing? |

### Founder-bias penalty

**Founder-generated evidence receives a bias penalty** where the founder can influence
collection or interpretation. Apply it explicitly and visibly — e.g. friendly-network
interviews, self-run demos where the founder handles objections live, or self-selected
samples. This is a §19 mitigation for the *founder bias* failure mode, and pairs with
**P5** (independent assurance agents).

### The validation rule (hard)

> **Never write "validated" without recording what was tested, against what threshold,
> with which evidence, and what future observation would reverse the conclusion.**

A "validated" with no threshold and no falsifier is **evidence laundering** (§19) and
must be rejected in review.

## Evidence decay (P9)

Market, pricing, competitive and technical evidence goes stale. **Volatility determines
revalidation frequency** — set a decay horizon per evidence item at record time:

| Evidence type | Typical volatility | Suggested revalidation |
|---|---|---|
| Regulatory posture | Low–Medium | On regulatory-change trigger, else annually |
| Problem existence/severity | Low | Annually, or on segment shift |
| Competitive landscape | High | On competitor-launch trigger, else quarterly |
| Pricing / WTP | High | On pricing-change trigger, else quarterly |
| AI model capability & cost | Very high | On model-release / cost-spike trigger |
| CAC / channel performance | High | Continuously once live; on CAC-spike trigger |
| Retention / cohort behavior | Medium | Per cohort maturity |

Expired evidence reverts toward `UNKNOWN` — it does not silently retain its old grade.

---

# §10 — Experiment / Evidence Acquisition Engine

**The framework does not maximize research volume. It maximizes decision-relevant
information per unit of cost and time (P7).**

```text
EXPERIMENT VALUE = EXPECTED DECISION IMPROVEMENT / EXPERIMENT COST
```

## Evidence ladder

| Experiment | Relative information value | Typical grade produced |
|---|---|---|
| Open-ended survey | Low | E1–E2 |
| Customer interview | Low – Medium | E2 |
| Landing-page test | Medium | E3 |
| Demo / sales call | High | E2–E3 |
| Deposit / pre-order | Very high | E4 |
| Paid pilot | Extreme | E4 |
| Repeated paid usage | Highest for commercial validation | E5–E6 |

## Minimum Viable Evidence (MVE)

For **every critical assumption**, define all seven fields before testing:

1. **Minimum evidence threshold** — the least that would justify proceeding.
2. **Preferred evidence threshold** — what would give real confidence.
3. **Kill threshold** — the result that ends this thesis.
4. **Test owner** — which role (see `virtual-venture-team.md`).
5. **Test cost** — money and time.
6. **Test duration** — calendar time to a readable result.
7. **Falsifier** — the specific future observation that reverses the conclusion.

```text
ASSUMPTION -> CRITICALITY -> LOWEST-COST TEST -> THRESHOLD -> RESULT
           -> POSTERIOR CONFIDENCE -> NEXT TEST
```

Defining the **kill threshold before running the test** is what prevents post-hoc
rationalization — it is the operational form of *never manufacture certainty to preserve
a thesis*.

## Evidence escalation (hard rule)

> Use **weak evidence for discovery** and **strong evidence for commitment**.
> **Never use a low-grade signal to justify a high-cost irreversible action.**

Practical mapping:

| Action being justified | Minimum grade |
|---|---|
| Explore / continue research | E0–E1 |
| Invest design/prototype effort | E2 |
| Commit build effort (Gate C/D) | E3 |
| Commit to launch / real spend (Gate G) | E4 |
| Scale spend / expand scope (Gate H/I) | E5 |
| Treat as durable position (Gate J) | E6 |

This ladder pairs with **P8** — where evidence is below the bar for an irreversible
commitment, prefer the reversible, staged version of the same commitment.

## Research stop conditions

Stop researching a branch when **any** holds:
- The diminished-returns rule fires (3 consecutive iterations, no material change).
- Expected decision improvement no longer exceeds experiment cost.
- The decision is already determined by a hard-stop condition (further research on a
  legally prohibited product is waste, not diligence).
- The time/capital budget for this decision is exhausted — record what remains
  `UNKNOWN` rather than continuing past the budget (§19 *research procrastination*).
