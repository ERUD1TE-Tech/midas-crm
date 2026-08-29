# PIVOT-X §16 / §17 / §20 — Artifacts, Schemas & Maturity Ladders

---

# §16 — Decision Artifacts & Project State

## A. Machine-readable project state

```text
/project
  /00_intake        /01_problem       /02_customer      /03_market
  /04_competition   /05_solution      /06_business      /07_distribution
  /08_technology    /09_security      /10_legal         /11_experiments
  /12_metrics       /13_decisions     /14_redteam       /15_postlaunch

  project.yaml      assumptions.yaml  evidence.yaml     risks.yaml
  experiments.yaml  scores.yaml       decisions.yaml
```

For a light audit this may be a single structured markdown file — **the ledger
discipline matters, not the tooling**. For a full run, use the directory structure so
each phase's evidence stays independently traceable.

## Immutable ledger principle

> **Each major decision should reference the evidence state that existed at decision
> time. Later evidence can supersede the conclusion, but it should not retroactively
> erase the historical basis.**

Practical rule: append, never overwrite. A superseded decision keeps its original
record with a pointer to what replaced it and why. This is what makes the framework's
own falsification test (§19) possible later.

---

# §17 — Implementation Blueprint

## Minimum viable PIVOT-X implementation

| Component | Minimum implementation |
|---|---|
| **Orchestrator** | State machine managing phases, passes and gates |
| **Role registry** | Charters, authority and activation profiles |
| **Evidence store** | Claims, sources, tests, results, confidence |
| **Assumption ledger** | Criticality, thresholds, falsifiers |
| **Experiment engine** | Candidate tests ranked by information value |
| **Audit engine** | 50-pass prompts and completion state |
| **Adversarial layer** | Red Team + Black Team + dissent capture |
| **Decision engine** | Gate rules + decision state |
| **Project ledger** | Versioned artifacts and historical snapshots |
| **Monitor** | Trigger-based re-audit and evidence decay |

> When run as this skill, *Claude is the orchestrator* — the components above map to the
> procedure in `SKILL.md` and the files in this directory. A separate software
> implementation is optional, not required, for the methodology to be applied faithfully.

## B. Role charter schema

```yaml
role:
  name: product_manager
  mission: ...
  responsibilities: [...]
  authority:
    own: [...]
    advise: [...]
    veto: [...]
  prohibitions: [...]
  required_inputs: [...]
  required_outputs: [...]
  escalation_rules: [...]
```

## C. Assumption schema

```yaml
assumption_id: A-017
claim: "SMEs will pay R499/month"
criticality: critical
prior_confidence: 0.35
test: paid_pilot
threshold: ">= 5 paying customers"
result: 7
posterior_confidence: 0.78
status: validated
falsifier: "< 3 of next 20 qualified prospects convert"
```

Every field is required for a `critical` assumption. `status: validated` **without** a
recorded `threshold` and `falsifier` is a framework violation (§06 validation rule).

## D. Evidence record schema

```yaml
evidence_id: E-042
claim_ref: A-017
source: "paid pilot, 7 customers, Mar–May"
grade: E4                      # E0–E6
epistemic_state: PROBABLE      # KNOWN|PROBABLE|PLAUSIBLE|SPECULATIVE|UNKNOWN|CONTRADICTED|FALSIFIED
quality:
  strength: high
  independence: medium         # founder ran the pilot -> bias penalty applied
  recency: current
  sample_quality: "7 of 34 approached; self-selected"
  measurement_quality: high
founder_bias_penalty: applied
decay_horizon: "quarterly (pricing volatility)"
decision_impact: "Gate D, Gate H"
falsifier: "< 3 of next 20 qualified prospects convert"
```

---

# §20 — Appendices

## E. Gate scorecard / Decision memo template

```text
PROJECT / VERSION / DATE
VERDICT: BUILD | TEST | PIVOT | HOLD | KILL | EXPLORE
CONFIDENCE / EXPECTED UPSIDE / DOWNSIDE / CAPITAL / TIME
TOP RISKS / STRONGEST EVIDENCE / CRITICAL UNKNOWNS
RED TEAM / BLACK TEAM / NEXT BEST EXPERIMENT
KILL CONDITIONS / RE-EVALUATION TRIGGERS
```

Full scorecard fields:

| Field | Record |
|---|---|
| **Decision** | BUILD / TEST / PIVOT / HOLD / KILL / EXPLORE |
| **Confidence** | 0 – 100% (separate from potential — §11) |
| **Critical unknowns** | ... |
| **Hard-stop conditions** | ... |
| **Evidence threshold** | ... |
| **Current maturity** | P0 – P11 |
| **Distribution maturity** | D0 – D6 |
| **Revenue maturity** | R0 – R8 |
| **Next experiment** | ... |
| **Review trigger** | ... |

Additionally record, per §12: **preserved dissent** (each role's position where it
differed), and per §16: the **evidence state at decision time**.

## B. Product / venture maturity (P0–P11)

| Level | State |
|---|---|
| **P0** | Idea |
| **P1** | Problem evidenced |
| **P2** | Customer demand evidenced |
| **P3** | Solution demonstrated |
| **P4** | Prototype |
| **P5** | Working MVP |
| **P6** | Real users |
| **P7** | Paying customers |
| **P8** | Repeatable acquisition |
| **P9** | Profitable operation |
| **P10** | Scalable business |
| **P11** | Durable competitive position |

## C. Distribution maturity (D0–D6)

| Level | State |
|---|---|
| **D0** | No acquisition hypothesis |
| **D1** | Theoretical channel |
| **D2** | Experimentally proven channel |
| **D3** | Repeatable acquisition |
| **D4** | Predictable CAC |
| **D5** | Scalable distribution |
| **D6** | Defensible distribution |

## D. Revenue maturity (R0–R8)

| Level | State |
|---|---|
| **R0** | Theoretical revenue |
| **R1** | Interest |
| **R2** | Deposit / pre-order |
| **R3** | First transaction |
| **R4** | Repeated transactions |
| **R5** | Recurring revenue |
| **R6** | Predictable acquisition |
| **R7** | Profitable growth |
| **R8** | Durable economics |

## E. Closing doctrine

> **Research until the next meaningful uncertainty is exposed.**
> **Test until the next meaningful decision is possible.**
> **Build only what the evidence can justify.**
> **Scale only what survives reality.**
