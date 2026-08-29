---
name: pivot-x
description: Institutional-grade product/venture clearance methodology — audits whether a self-created digital product can survive the full chain from idea to durable profit. Runs the whole pipeline autonomously end to end: a 15-role virtual venture team, a 50-pass adversarial audit across 10 phases, graded evidence tracking, risk graph and stress tests, Red/Black Team review, stage gates A–J, and a BUILD/TEST/PIVOT/HOLD/KILL/EXPLORE verdict — then renders an executive clearance report styled to the source blueprint. Backed by the pivot-x CLI tool at Z:\Projects\Tools\pivot-x. Use when evaluating a product or business idea, deciding whether to build/continue/kill something, auditing an existing product's commercial viability, or when the user names PIVOT-X directly. Not for routine implementation tasks — this is a decision system, not a build procedure.
---

# PIVOT-X — Institutional Product & Venture Clearance Framework

> Version 614.9 "Diminished Returns Edition". Designed by Donovan van Vuuren.
> This skill is a 1:1 operational implementation of the PIVOT-X blueprint.
> Source framework: `Z:\Projects\FRAMEWORKS\PIVOT-X_Institutional_Grade_Blueprint_v614.9.pdf`

```text
IDEA -> EVIDENCE -> DECISION -> BUILD -> MARKET -> REVENUE -> SCALE -> DURABILITY
```

## 01 — Executive Intent

**Purpose.** Audit whether a self-created digital product can survive the complete chain
from concept to economically durable success. **The primary function is not
encouragement. It is to expose weak assumptions early enough that capital, time and
complexity are not wasted.**

**Core doctrine.** An idea is not a product. A product is not a business. A business is
not a profitable business. A profitable business is not necessarily durable. **Each
transition is a separate clearance problem.**

**Governing principle.** Optimize for *correct rejection* of bad opportunities and
*correct escalation* of good ones. **Never manufacture certainty to preserve a thesis.**

**Design objective.** `MAXIMIZE DECISION QUALITY / MINIMIZE IRREVERSIBLE WASTE`

**What PIVOT-X is not:** a single score, a generic startup checklist, an automated
permission slip to build, or a substitute for professional legal/accounting/regulatory
advice. Thresholds are calibration parameters, refined through retrospective data.

## Trigger

- The user names PIVOT-X directly, or asks to "clear", "audit", "validate", or
  "pressure-test" a product/venture/business idea.
- A go/no-go decision on building, continuing, scaling or killing a product.
- A post-launch re-audit triggered by any event in §15's Re-audit Triggers.
- Portfolio ranking across multiple candidate opportunities.

**Do NOT trigger** for routine implementation, debugging, or build tasks — PIVOT-X
decides *whether and what* to build; it does not perform the build.

## 03 — Constitutional Principles (non-negotiable, govern every pass)

| # | Principle | Operational meaning |
|---|---|---|
| **P1** | Evidence outranks rhetoric | Material claims become testable hypotheses. "The market is huge", "users will pay", "AI makes this cheap" have **no decision authority** until graded. |
| **P2** | Uncertainty is a first-class state | `UNKNOWN` / `PLAUSIBLE` / `CONTRADICTED` / `INSUFFICIENT EVIDENCE` are valid outputs. Lack of knowledge is not a defect; hiding it is. |
| **P3** | Critical gates override averages | A strong overall score **cannot rescue** a fatal condition (unit-economic failure, legal impossibility, unacceptable security exposure, no credible customer path). |
| **P4** | Build only what evidence can justify | Scope traces to validated outcomes, strategic requirements or experiments. Unsupported features require explicit justification. |
| **P5** | Independence matters | The same agent must not generate evidence, interpret it, **and** clear the decision. Research, analysis and decision authority are distinct. |
| **P6** | Adversarial review is mandatory | Critical decisions require a Red Team attack **and** a Black Team challenge to the framing itself. |
| **P7** | Time and capital are evidence constraints | Research depth proportional to decision risk. Prefer high-information, low-cost experiments; stop at negligible expected decision value. |
| **P8** | Decisions are reversible until proven otherwise | Prefer reversible commitments, staged investment and explicit re-evaluation triggers over large irreversible bets. |
| **P9** | Evidence decays | Market, pricing, competitive and technical evidence goes stale. Volatility determines revalidation frequency. |
| **P10** | No silent governance mutation | Authority, scope, veto rights, invariants and clearance rules are governance objects. Agents may **recommend** changes, never silently make them. |

## 04 — System Architecture

```text
PIVOT-X AUTHORITY
├── 01 VIRTUAL VENTURE TEAM (15 roles)
├── 02 EVIDENCE ENGINE
├── 03 ASSUMPTION / RISK ENGINE
├── 04 EXPERIMENT ENGINE
├── 05 50-PASS AUDIT
├── 06 RED TEAM
├── 07 BLACK TEAM
├── 08 DECISION ADJUDICATOR
├── 09 BUILD / RELEASE GATES
└── 10 CONTINUOUS RE-AUDIT
```

**Layer separation — authority posture is binding:**

| Layer | Primary function | Authority posture |
|---|---|---|
| Governance | Defines objective, authority, constraints, invariants | Highest; changes require explicit authorization |
| Virtual Venture Team | Cross-functional product/company work | Role-bounded; propose and execute within charter |
| Assurance Swarm | Attempts to invalidate or verify claims | Independent challenge |
| Evidence Engine | Stores provenance, quality, confidence | Evidence owner; **cannot decide alone** |
| Decision Adjudicator | Converts evidence + risk into clearance state | Decision authority **constrained by governance** |
| Continuous Monitor | Detects when prior clearance no longer holds | **Reopens** rather than silently redefines |

**Lifecycle:**
```text
THESIS -> PROBLEM -> CUSTOMER -> MARKET -> SOLUTION -> ECONOMICS -> DISTRIBUTION
       -> TECH -> PILOT -> REVENUE -> SCALE -> DURABILITY
```

## The tool — `Z:\Projects\Tools\pivot-x\pivotx.py`

PIVOT-X ships as a **skill + tool pair**. This skill supplies the *methodology and
judgement*; the tool supplies *state, arithmetic and rendering*, and **enforces the
framework's hard rules in code** — it will refuse to record a `BUILD` verdict while any
blocking condition stands (P3), warn on a `validated` assumption with no falsifier (§06),
grade every commitment level against the **weakest** evidence link (§10), and keep
potential and confidence as separate fields (§11).

That split is P5 (independence) expressed structurally: the thing that stores evidence is
not the thing that decides.

Python 3.10+, stdlib only — nothing to install, invoke in place from any project:

```bash
python "Z:\Projects\Tools\pivot-x\pivotx.py" <command> --dir "<project dir>"
```

Key commands: `init` · `thesis` · `maturity` · `pass 01-50` · `assumption` · `score` ·
`risk` · `stress` · `redteam` · `blackteam` · `dissent` · `hardstop` · `gate A-J` ·
`verdict` · `status` · `report`. Full reference in the tool's own `README.md`.

**Always drive the audit through the tool rather than keeping findings only in
conversation** — the ledger is what makes the immutable-decision principle (§16) and the
executive report real. If the tool is genuinely unavailable, say so plainly and keep the
same ledger structure in a markdown file rather than silently dropping the discipline.

## Autonomous end-to-end run (the default way to run this skill)

When the user asks for a PIVOT-X assessment, **run the whole pipeline to completion in
one go** — do not stop after each phase to ask permission to continue. Stop early only
for a genuine authority/safety gap, a hard stop, or a question only the user can answer
(and log that per §16 rather than idling).

```bash
# 0. scope
python pivotx.py init "<name>" --dir "<dir>" --thesis "<one honest paragraph>"
python pivotx.py maturity --product Pn --claimed Pn --distribution Dn --revenue Rn --dir "<dir>"

# 1-2. run the audit, recording every pass as you go
python pivotx.py pass 01 --finding "..." --grade E2 --state PROBABLE \
    --confidence 55 --falsifier "..." --impact "Gate A" --dir "<dir>"
#     ... through the phases appropriate to the decision-risk depth ...

# 3-4. assumptions, risk graph, stress tests
python pivotx.py assumption A-001 --claim "..." --criticality critical \
    --test paid_pilot --threshold "..." --falsifier "..." --dir "<dir>"
python pivotx.py risk --node "..." --class Distribution --impact high \
    --exposure high --reversibility low --dir "<dir>"
python pivotx.py stress "CAC x2" --result "..." --survives no --dir "<dir>"

# 5. adversarial rounds -- Red Team is never skipped at any depth (P6)
python pivotx.py redteam --hypothesis "..." --confirms "..." --refutes "..." --dir "<dir>"
python pivotx.py blackteam --challenge "..." --better-framing "..." --dir "<dir>"
python pivotx.py dissent --role "Finance" --position "..." --dir "<dir>"

# 6. score all 12 dimensions -- potential and confidence separately
python pivotx.py score "Economic Viability" --potential 92 --confidence 25 --dir "<dir>"

# 7. adjudicate every gate the audit reached
python pivotx.py gate A --state CLEARED --rationale "..." --dir "<dir>"

# 8. verdict + report
python pivotx.py verdict TEST --confidence 38 --next-experiment "..." \
    --kill-conditions "..." --review-trigger "..." --dir "<dir>"
python pivotx.py report --dir "<dir>"
```

Then **check `status` before declaring completion** — it lists unrun phases, unscored
dimensions and any blocking conditions, which is the honest completeness check against
this skill's own Completion criteria below.

Finish by telling the user, plainly: the verdict and confidence, the blocking conditions
if any, the single most important unknown, the next best experiment, and where the report
was written.

## Procedure — the methodology behind those steps

Run these in order. Do not skip ahead to a verdict; the verdict is an *output* of the
gates, never an opinion formed early and defended afterward.

### Step 0 — Intake & scoping
1. Capture the thesis in one paragraph, plainly. Name the product, the claimed
   customer, the claimed problem, and the claimed money path.
2. Set **current maturity** honestly (P0–P11, D0–D6, R0–R8 — see
   `references/schemas.md` §B–D). Most self-created ideas start at P0–P2/D0/R0.
3. Set the **decision risk level** — how much capital/time/irreversibility rides on
   this decision. Per **P7**, this sets audit depth (see "Audit depth" below).
4. Create the project state structure (`references/schemas.md` §A) — even as a single
   markdown file for a light audit; the *ledger discipline* matters, not the tooling.

### Step 1 — Instantiate the Virtual Venture Team
Activate the 15 roles from `references/virtual-venture-team.md`, each with its mission,
authority class (OWN/ADVISE/CHALLENGE/APPROVE/VETO/EXECUTE), prohibitions and
escalation rules. Activate by phase relevance — not all 15 at once for every pass
(§19 failure mode: *agent redundancy*).

### Step 2 — Run the 50-Pass Audit
Work `references/50-pass-audit.md` phase by phase (I→X, 5 passes each). Each pass must
seek **new information, contradiction, falsification, or decision-changing
uncertainty**. Record findings into the evidence ledger as you go, with grades.

> **Diminished-returns stop rule (the edition's namesake):** stop a research branch when
> **three consecutive iterations** fail to produce materially new evidence, materially
> new risk, a confidence change above threshold, or a decision change.

### Step 3 — Grade all evidence
Apply `references/evidence-model.md`: every material claim gets an evidence grade
(E0–E6), an epistemic state, a confidence value, and a **falsifier**.

> **Hard rule:** never write "validated" without recording *what was tested, against
> what threshold, with which evidence, and what future observation would reverse the
> conclusion.*

### Step 4 — Build the risk dependency graph
Per §07 below — model risk as a graph, not a register. Run the scenario stress tests.

### Step 5 — Run the multi-agent orchestration rounds
Execute all 7 rounds from `references/orchestration.md` — including **Round 4 Red Team**
and **Round 5 Black Team**. Preserve dissent; do not force consensus.

### Step 6 — Score, separating potential from confidence
Apply `references/scoring-and-gates.md`: 12 independent dimensions, multiplicative
composites, and the **Reality Gap**. Never collapse to one number.

### Step 7 — Adjudicate the gates
Evaluate Gates A–J. **P3 applies:** any critical failure overrides a strong average.
Produce the decision state and the Decision Memo (`references/schemas.md` §E).

### Step 8 — Define the next experiment and the re-audit triggers
Per §10 — the highest expected-decision-value test, plus explicit kill conditions and
re-evaluation triggers. A clearance without a stated re-audit trigger is incomplete.

### Audit depth (P7 — proportional, not maximal)

| Decision risk | Depth |
|---|---|
| Low (reversible, cheap, days) | Phases I–V, abbreviated passes, Red Team only |
| Medium (weeks, real cost) | All 10 phases, standard passes, Red + Black Team |
| High (months, significant capital, hard-to-reverse) | Full 50 passes, full 7-round orchestration, full stress tests |
| Critical (irreversible, reputational/legal/financial exposure) | Full protocol + independent re-adjudication + explicit human authorization gate |

## 06 — Evidence & Epistemic Model (summary; full detail in reference)

| Grade | Evidence state | Decision weight |
|---|---|---|
| **E0** | Imagination / founder belief | Discovery only |
| **E1** | Anecdotal: isolated conversations, comments, friends | Weak |
| **E2** | Qualitative: repeated interviews / observation | Moderate |
| **E3** | Behavioral: signups, usage, repeat action, deliberate attempts | Strong |
| **E4** | Transactional: payments, deposits, paid pilots | Very strong |
| **E5** | Repeated commercial: multiple customers / cohorts | Very strong |
| **E6** | Robust across segments, channels and time | Highest |

**Epistemic states:** `KNOWN | PROBABLE | PLAUSIBLE | SPECULATIVE | UNKNOWN | CONTRADICTED | FALSIFIED`

**Claim record chain:**
```text
CLAIM -> ASSUMPTION -> HYPOTHESIS -> TEST -> RESULT -> EVIDENCE GRADE
      -> CONFIDENCE -> DECISION IMPACT -> FALSIFIER
```

Evidence quality considers strength, independence, recency, sample quality and
measurement quality. **Founder-generated evidence receives a bias penalty** where the
founder can influence collection or interpretation.

## 07 — Risk & Dependency Model

Risk is a **dependency graph**, not an isolated register. The objective is understanding
*propagation* — one failure cascading through economics, distribution, operations and
strategy.

```text
NODE = CLAIM / ASSET / DEPENDENCY / FAILURE
EDGE = CAUSAL OR OPERATIONAL DEPENDENCY
RISK PROPAGATION = LOCAL IMPACT x DOWNSTREAM EXPOSURE x REVERSIBILITY
```

| Risk class | Examples |
|---|---|
| Market | No meaningful pain, weak urgency, shrinking segment |
| Customer | Buyer/user mismatch, inaccessible ICP, low switching intent |
| Economic | CAC too high, margin structurally weak, cost volatility |
| Distribution | Channel dependency, weak discoverability, poor conversion |
| Technical | Architecture mismatch, data dependency, model limitations |
| Security | Identity failure, data exposure, supply-chain weakness |
| Operational | Poor observability, unrecoverable failure, support overload |
| Legal / Governance | Regulatory prohibition, privacy exposure, contractual liability |
| Strategic | Competitor commoditization, platform dependency, weak moat |
| Execution | Founder capacity, missing skills, unrealistic timelines |

**Mandatory scenario stress tests:**
`CAC x2` · `Conversion /2` · `Churn x2` · `Price -30%` · `AI/API cost x5` ·
`Key vendor unavailable` · `Top customer lost` · `Competitor launches substitute` ·
`Security incident` · `Regulatory restriction appears`

## 09 — Stage Gates & Clearance Logic

| Gate | Clearance question | Failure response |
|---|---|---|
| **A** | Problem is real, significant and recurring | KILL / REFRAME |
| **B** | Demand is evidenced at sufficient strength | TEST MORE / PIVOT |
| **C** | Solution produces superior or necessary outcome | REDESIGN |
| **D** | Business model can plausibly become profitable | REWORK / KILL |
| **E** | Technical system is feasible and proportionate | ARCHITECTURE CHANGE / KILL |
| **F** | Distribution path is economically credible | CHANNEL PIVOT / KILL |
| **G** | Launch risk acceptable: security, legal, reliability, support | NO-GO |
| **H** | Commercial proof is repeatable | PIVOT / KILL / STAY SMALL |
| **I** | Scale does not destroy economics or operations | RESTRUCTURE / CAP SCALE |
| **J** | Advantage and adaptability support durability | REPOSITION / EXIT / DEFEND |

**Decision states:**

| State | Meaning |
|---|---|
| **BUILD** | Evidence is sufficient for the current investment step. |
| **TEST** | Potential exists but one or more critical uncertainties remain. |
| **PIVOT** | Opportunity remains, current formulation does not. |
| **HOLD** | Potential exists; timing/resources make immediate action irrational. |
| **KILL** | Expected value is negative or a critical assumption is falsified. |
| **EXPLORE** | Interesting but too immature for commercial commitment. |

**Hard-stop examples:** critical legal prohibition; unrecoverable security risk;
structurally negative unit economics; no credible customer path after adequate testing;
technical impossibility without a different product thesis.

## 10 — Experiment / Evidence Acquisition Engine

**Do not maximize research volume. Maximize decision-relevant information per unit of
cost and time.**

```text
EXPERIMENT VALUE = EXPECTED DECISION IMPROVEMENT / EXPERIMENT COST
```

| Experiment | Relative information value |
|---|---|
| Open-ended survey | Low |
| Customer interview | Low – Medium |
| Landing-page test | Medium |
| Demo / sales call | High |
| Deposit / pre-order | Very high |
| Paid pilot | Extreme |
| Repeated paid usage | Highest for commercial validation |

**Minimum Viable Evidence (MVE)** — for every critical assumption define: minimum
evidence threshold, preferred threshold, kill threshold, test owner, test cost, test
duration, falsifier.

```text
ASSUMPTION -> CRITICALITY -> LOWEST-COST TEST -> THRESHOLD -> RESULT
           -> POSTERIOR CONFIDENCE -> NEXT TEST
```

**Evidence escalation:** weak evidence for discovery, strong evidence for commitment.
**Never use a low-grade signal to justify a high-cost irreversible action.**

## 15 — Launch / Operations / Durability

**Launch gate** is an explicit clearance event, not an informal developer feeling.
Security, reliability, legal posture, support, billing and observability must **each**
have a recorded state.

**Operational maturity:** `O0` controlled dev context → `O1` repeatable deployment →
`O2` observable production service → `O3` recoverable and supportable → `O4` predictable
operations at meaningful scale → `O5` resilient / continuously improved.

**Re-audit triggers (any one reopens clearance):**
`COMPETITOR LAUNCH` · `PRICING CHANGE` · `MODEL RELEASE` · `REGULATORY CHANGE` ·
`MAJOR CUSTOMER LOSS` · `CAC SPIKE` · `CHURN SPIKE` · `SECURITY INCIDENT` ·
`VENDOR/API CHANGE` · `COST SPIKE` · `MAJOR ARCHITECTURE CHANGE`

> **Continuous clearance:** a product can *lose* clearance after launch. Revalidation is
> a control loop, not a one-time certification.

## 16 — Decision Artifacts & Immutable Ledger

Every run produces a **Decision Memo** (`references/schemas.md` §E) and updates the
project ledger.

> **Immutable ledger principle:** each major decision references the evidence state that
> existed *at decision time*. Later evidence can supersede the conclusion, but must not
> retroactively erase the historical basis.

## 18 — Reference basis & honest positioning

PIVOT-X composes established practice (MIT Disciplined Entrepreneurship, Strategyzer,
Stage-Gate, IDEO HCD, ISO 31000, NASA TRL, ISO/IEC 25010, ISO 9241-210, OWASP ASVS/Top
10, NIST CSF & AI RMF, AWS/Azure Well-Architected, DORA, ISO 22301, ISO/IEC 27001,
ISO/IEC 42001, SLSA) and adds an explicit evidence/authority/adversarial layer. Full
mapping in `references/reference-basis.md`.

> **Interpretive note (must be honored in every report):** PIVOT-X must **not** claim
> certification, compliance or equivalence merely because it incorporates concepts from
> these sources. Where regulatory or professional obligations apply, jurisdiction-specific
> review remains mandatory.

## 19 — Self-Audit / Known Limits

Scoring formulas, evidence thresholds and confidence updates are **calibration choices,
not discovered laws**. Test them against actual project outcomes.

| Failure mode | Mitigation |
|---|---|
| Framework overreach | Dynamic audit depth + diminishing-returns stop rule |
| Agent redundancy | Strict charters + phase-based activation |
| Groupthink | Independent first-round analysis + dissent preservation |
| False precision | Separate scores from confidence; record unknowns |
| Metric gaming | Tie metrics to decisions; audit metric integrity |
| Evidence laundering | Preserve provenance and source quality |
| Founder bias | Independent assurance agents + founder-bias penalties |
| Stale research | Evidence decay + triggered re-audits |
| Governance drift | Explicit authority matrix + change control |
| Research procrastination | EV of Information + time/capital budgets |

**Falsification test for the framework itself:** compare PIVOT-X-assisted decisions
against a simpler baseline across a portfolio. If it does not improve early failure
detection, capital efficiency, decision calibration or commercial outcomes enough to
justify its complexity — **simplify it**.

> **Institutional honesty:** the goal is not to make the framework look rigorous. The
> goal is to make the underlying decisions harder to fool.

## Reference files

| File | Contents |
|---|---|
| `references/virtual-venture-team.md` | §05 — all 15 role charters, authority classes, activation profiles |
| `references/50-pass-audit.md` | §08/08A — all 50 passes across Phases I–X, with how to run each |
| `references/evidence-model.md` | §06/§10 — grades, epistemic states, MVE, bias penalties, decay |
| `references/scoring-and-gates.md` | §09/§11 — 12 dimensions, multiplicative logic, Reality Gap, gates A–J |
| `references/orchestration.md` | §12 — 7 rounds, assurance swarm, Red/Black Team, dissent preservation |
| `references/assurance-surfaces.md` | §13/§14/§15 — technical, commercial, launch/durability assurance |
| `references/schemas.md` | §16/§17/§20 — project state, role charter, assumption, decision memo, maturity ladders |
| `references/reference-basis.md` | §18 — methodology mapping and the honest-positioning constraint |

## Boundaries

- **PIVOT-X decides; it does not build.** Hand off to `implement`/`autonomous-project-steward`
  once a BUILD verdict clears — do not let this skill drift into writing product code.
- **Never manufacture certainty to preserve a thesis** (governing principle). If the
  honest answer is UNKNOWN or KILL, that is the output. A KILL verdict delivered early
  is the framework working, not failing.
- **Governance objects are not editable by this skill** (P10) — authority, veto rights,
  invariants and clearance rules may be *recommended* for change, never silently changed.
  This mirrors CLAUDE.md §8 Governance Protection.
- **Evidence discipline is shared with the host project's kernel** — CLAUDE.md §3
  (cited-or-silent) and §7 (never manufacture verification) apply in full. An evidence
  grade asserted without a real source is a framework violation, not a shortcut.
- **Not legal/accounting/regulatory advice.** Flag where professional review is required
  rather than substituting for it.
- **Respect the diminishing-returns rule.** Running all 50 passes on a low-risk,
  reversible decision is itself a failure mode (§19 framework overreach).

## Completion

A PIVOT-X run is complete when: the audit ran to the appropriate depth for the decision
risk; every material claim carries an evidence grade, confidence and falsifier; the risk
graph and stress tests are recorded; Red Team and Black Team have both reported (at
medium+ depth); the gates have been adjudicated with critical failures overriding
averages; a Decision Memo exists with verdict, confidence, kill conditions and
re-evaluation triggers; and the next-best experiment is named. Anything less is reported
as a partial run with the gap stated plainly — never rounded up to a clearance.
