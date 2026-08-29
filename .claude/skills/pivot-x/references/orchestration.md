# PIVOT-X §12 — AI Multi-Agent Orchestration

## Operating model — the 7 rounds

Run in strict order. The ordering is the anti-groupthink mechanism, not a formality.

| Round | Name | What happens |
|---|---|---|
| **1** | Independent role analysis | Each activated role forms its view **without** seeing the others' reasoning. |
| **2** | Blind cross-review | Roles review each other's conclusions, still without a merged narrative. |
| **3** | Evidence reconciliation | Conflicting findings resolved *by evidence grade*, not by seniority or confidence. |
| **4** | Red Team attack | Build the strongest possible case that **this will fail**. |
| **5** | Black Team reframing | Challenge the **assumptions behind the framing itself**. |
| **6** | Adjudication | Decision Adjudicator converts evidence + risk into a clearance state. |
| **7** | Decision + experiment | Verdict recorded, next-best experiment defined, triggers set. |

### Information boundaries (Round 1 is load-bearing)

> **Agents should not all consume the same prior reasoning before forming an initial
> view. Early independence reduces anchoring and groupthink.**

Operationally: do not paste a summary of the thesis-so-far into every role's context
before Round 1. Give each role the **raw inputs relevant to its charter**, let it form a
view, *then* open cross-review in Round 2. This is the §19 mitigation for *groupthink*.

### Mandatory disagreement preservation

> **Do not force consensus. Preserve each role's position, evidence basis and dissent.
> Consensus is a possible outcome, not a required one.**

Record dissent in the Decision Memo. A unanimous report on a genuinely uncertain question
is a signal of process failure, not of clarity.

## Assurance swarm

Independent challenge layer — distinct from the Virtual Venture Team, which *does* the
work. Per **P5**, the swarm attacks claims it did not produce.

| Agent | Core attack surface |
|---|---|
| **Problem Auditor** | Existence / severity / recurrence |
| **Customer Psychologist** | Motivation / behavior / switching |
| **Market Analyst** | Market size / trend / segmentation |
| **Competitor Hunter** | Direct / indirect / substitute threats |
| **Pricing Scientist** | WTP / pricing architecture |
| **Unit Economics Analyst** | CAC / LTV / margin / cashflow |
| **Distribution Analyst** | Acquisition channels / concentration |
| **Architect** | Feasibility / architecture / complexity |
| **Security Engineer** | Threats / controls / attack paths |
| **Reliability Engineer** | Failure / recovery / observability |
| **Legal / Risk Analyst** | Regulation / privacy / liability |
| **AI Evaluation Engineer** | Model capability / quality / failure rates |
| **Red Team** | Best case for "this will fail" |
| **Black Team** | Challenge assumptions behind the framing |
| **Decision Adjudicator** | Evidence-consistent final state |

## Red Team (Round 4)

**Mandate:** construct the strongest honest case that this venture fails. Not
devil's-advocacy theatre — a genuine best-effort prosecution.

Required coverage:
- The single most likely cause of failure, named specifically.
- The weakest evidence link supporting the current verdict.
- Which stress test (§07) breaks the model first, and at what threshold.
- What a competent competitor does in response to this launch.
- Which "validated" claim would not survive an independent re-test.

**Output:** ranked failure hypotheses, each with the evidence that would confirm it and
the observation that would refute it.

## Black Team (Round 5)

**Mandate:** challenge the **framing**, not the execution. Red Team asks "will this
fail?"; Black Team asks "are we even answering the right question?"

Required coverage:
- Is the stated problem the *real* problem, or a symptom of a different one?
- Is the chosen customer the right customer, or the most accessible one?
- Does the objective function itself encode a mistaken assumption?
- Is there a materially better formulation of this opportunity (→ PIVOT)?
- Are the thresholds and gates calibrated for *this* decision, or inherited unexamined?
- Is the venture's success being measured by something the founder can influence rather
  than something the market determines?

**Output:** reframing candidates, each with what would have to be true for it to beat the
current framing.

## Decision Adjudicator (Round 6)

**Authority:** converts evidence + risk into a clearance state. **Constrained by
governance** — cannot override a hard stop, cannot amend gates or thresholds (**P10**),
cannot clear a gate whose feeding passes are unrun.

**Inputs:** graded evidence ledger, risk graph + stress results, all 12 dimension scores
with separate confidence, Red Team report, Black Team report, preserved dissent, active
VETOs.

**Output:** decision state + confidence + the Decision Memo (`schemas.md` §E).

**Prohibited:** producing a verdict that no combination of the recorded evidence
supports; softening a hard stop into a monitored risk; merging potential and confidence
into one number.

## Round-to-depth mapping

Per **P7**, not every decision earns all 7 rounds:

| Decision risk | Rounds run |
|---|---|
| Low | 1, 3, 4, 6, 7 (Red Team retained — it is the cheapest high-value round) |
| Medium | 1–7, single pass |
| High | 1–7, with Round 2 blind cross-review across all activated roles |
| Critical | 1–7 + independent re-adjudication + explicit human authorization gate |

**Round 4 (Red Team) is never skipped at any depth** — **P6** makes adversarial review
mandatory for critical decisions, and the cost of the round is trivial relative to its
information value.
