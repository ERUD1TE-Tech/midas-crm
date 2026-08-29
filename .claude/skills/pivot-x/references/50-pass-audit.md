# PIVOT-X §08 / §08A — The 50-Pass Audit Protocol

Structured as **10 phases with 5 passes each**. Each pass must seek **new information,
contradiction, falsification, or decision-changing uncertainty**. A branch terminates
when additional passes no longer materially change the decision model.

> **Diminished-returns stop rule.** Stop a research branch when **three consecutive
> iterations** fail to produce: materially new evidence, materially new risk, a
> confidence change above the selected threshold, or a decision change.

## How to run a single pass

For each pass, record:

1. **The question** (verbatim from the protocol below).
2. **Finding** — what was actually established, plainly.
3. **Evidence grade** (E0–E6) + **epistemic state** + source/provenance.
4. **Confidence** (0–100%) — separately from the finding's strength (§11).
5. **Falsifier** — what future observation would reverse this.
6. **Decision impact** — which gate(s) this feeds, and whether it moves any.
7. **Owning role(s)** — per the activation profile in `virtual-venture-team.md`.

A pass answered from assumption alone is **E0** and must be recorded as such — never
upgraded by confident phrasing (**P1**).

---

## Phase I — Problem Reality
*Feeds Gate A. Primary roles: 01, 02, 15.*

| Pass | Audit question |
|---|---|
| **01** | Does the problem actually exist? |
| **02** | How severe is the pain or cost? |
| **03** | How frequently does it occur? |
| **04** | What workaround or substitute is used today? |
| **05** | Would the problem persist if the proposed product vanished? |

**Running notes.** Pass 04 is the most commonly skipped and most diagnostic — an
existing workaround proves the problem is real *and* sets the switching bar. Pass 05 is
the falsification test for the whole phase: if the problem dissolves without the
product, the product was the problem's author, not its solution.

---

## Phase II — Customer Reality
*Feeds Gate B. Primary roles: 02, 11, 12, 03.*

| Pass | Audit question |
|---|---|
| **06** | Who precisely experiences the problem? |
| **07** | Is the user the buyer? |
| **08** | Who controls the budget or decision? |
| **09** | What behavioral evidence exists? |
| **10** | What would cause actual switching? |

**Running notes.** Passes 07–08 separate user from buyer from budget-holder — conflating
them is a primary cause of late-stage commercial failure. Pass 09 demands **E3+**;
interest and enthusiasm are E1 and carry no Gate B weight.

---

## Phase III — Market
*Feeds Gate B/J. Primary roles: 15, 10, 01.*

| Pass | Audit question |
|---|---|
| **11** | Does a real market exist? |
| **12** | What is defensible TAM/SAM/SOM? |
| **13** | Is the market growing, flat or contracting? |
| **14** | Who are direct and indirect competitors? |
| **15** | What structural asymmetry exists? |

**Running notes.** Pass 12's word is *defensible* — a top-down "1% of a huge market"
figure is E0. Pass 14 must include **indirect** competitors and substitutes (including
"do nothing" and spreadsheets). Pass 15 asks what *structurally* favors this venture;
absent an answer, record UNKNOWN rather than inventing a moat.

---

## Phase IV — Solution
*Feeds Gate C. Primary roles: 02, 03, 04.*

| Pass | Audit question |
|---|---|
| **16** | Does the solution fit the real problem? |
| **17** | Could a simpler alternative solve it? |
| **18** | What measurable value is created? |
| **19** | What UX friction could block adoption? |
| **20** | What behavior change is required? |

**Running notes.** Pass 17 is a direct application of **P4** — if a simpler alternative
solves it, the additional complexity requires explicit justification. Pass 20 is
frequently fatal and frequently unexamined: required behavior change is the hidden cost
customers actually refuse to pay.

---

## Phase V — Business Model
*Feeds Gate D. Primary roles: 13, 11, 10.*

| Pass | Audit question |
|---|---|
| **21** | Exactly how does money enter the system? |
| **22** | Why would the buyer accept the price? |
| **23** | What are true unit economics? |
| **24** | Do economics improve or survive at scale? |
| **25** | What happens under adverse assumptions? |

**Running notes.** Pass 23's word is *true* — include COGS, infrastructure, AI/inference
cost, support load and payment fees, not just price minus a guessed margin. Pass 25 runs
the §07 stress tests; a model that only works at the central case has not passed.
**Structurally negative unit economics is a hard stop** (§09), not a low score.

---

## Phase VI — Distribution
*Feeds Gate F. Primary roles: 10, 11, 13.*

| Pass | Audit question |
|---|---|
| **26** | How will customers discover the product? |
| **27** | What is a realistic CAC? |
| **28** | How dependent is acquisition on one platform/channel? |
| **29** | How much sales or onboarding friction exists? |
| **30** | Can acquisition scale without destroying economics? |

**Running notes.** Pass 27 requires a *basis* — a CAC figure with no channel evidence is
E0. Pass 28 is the concentration test: single-channel dependency is a Strategic risk
class item and must appear in the risk graph with its downstream exposure. Pass 30 is
where many otherwise-sound models fail — CAC rising with scale while price stays fixed.

---

## Phase VII — Technology
*Feeds Gate E. Primary roles: 04, 05, 08, 07.*

| Pass | Audit question |
|---|---|
| **31** | Can the product actually be built? |
| **32** | Is the architecture proportionate and coherent? |
| **33** | Can realistic threats be resisted? |
| **34** | Can the service remain reliable? |
| **35** | What happens to cost and latency at scale? |

**Running notes.** Pass 32's *proportionate* is the anti-over-engineering gate (**P4**).
Pass 33 uses the threat model, not a general security feeling. Pass 35 is mandatory for
AI products — inference cost and latency at real volume, with the `AI/API cost x5`
stress test applied. See `assurance-surfaces.md` for the full technical surface.

---

## Phase VIII — Operations
*Feeds Gate G/I. Primary roles: 07, 06, 12, 08.*

| Pass | Audit question |
|---|---|
| **36** | Can releases be deployed safely? |
| **37** | Will failures be detected quickly? |
| **38** | Is incident response defined? |
| **39** | Can service/data be restored? |
| **40** | Can the system be maintained economically for years? |

**Running notes.** Pass 39 requires a **tested** restore, not a configured backup — an
untested backup is E0 evidence of recoverability. Pass 40 introduces the long-horizon
maintenance cost that founder-built products routinely omit; it feeds Gate I and the
founder-economics analysis in §14.

---

## Phase IX — Legal / Governance
*Feeds Gate G. Primary roles: 14, 08.*

| Pass | Audit question |
|---|---|
| **41** | What regulatory regimes apply? |
| **42** | What personal or sensitive data is processed? |
| **43** | Who owns code, data, content and IP? |
| **44** | What liabilities/contracts matter? |
| **45** | Are there governance or ethical failure modes? |

**Running notes.** **A critical legal prohibition is a hard stop** (§09), not a risk to
price in. Pass 43 matters acutely for AI products (training data provenance, model
output ownership, third-party licence terms). Per §18, this phase **flags** where
jurisdiction-specific professional review is mandatory — it does not substitute for it.

---

## Phase X — Commercial Proof / Durability
*Feeds Gates H/I/J. Primary roles: 11, 12, 13, 15.*

| Pass | Audit question |
|---|---|
| **46** | Will people actually pay? |
| **47** | Do customers retain? |
| **48** | Do customers expand or repeat? |
| **49** | Does the advantage strengthen with scale/time? |
| **50** | Could the business remain healthy through technology, market and regulatory change? |

**Running notes.** Pass 46 requires **E4+** (transactional) — nothing below a real
payment/deposit/paid pilot clears it. Pass 47–48 require cohort evidence over time (E5+
for Gate H's *repeatable*). Pass 49 is the defensibility test; Pass 50 is the durability
stress test against the §15 durability threats.

---

## Phase → Gate → Decision mapping

| Phase | Passes | Primary gate(s) |
|---|---|---|
| I Problem Reality | 01–05 | **A** |
| II Customer Reality | 06–10 | **B** |
| III Market | 11–15 | **B**, J |
| IV Solution | 16–20 | **C** |
| V Business Model | 21–25 | **D** |
| VI Distribution | 26–30 | **F** |
| VII Technology | 31–35 | **E** |
| VIII Operations | 36–40 | **G**, I |
| IX Legal / Governance | 41–45 | **G** |
| X Commercial Proof / Durability | 46–50 | **H**, **I**, **J** |

## Completion criteria for the audit

The audit is complete when either: all passes appropriate to the decision-risk depth
(see SKILL.md "Audit depth") have been run and recorded with grades and falsifiers; or
the diminished-returns stop rule has terminated the remaining branches, with that
termination **explicitly recorded** as a stop decision rather than silently omitted.

Never report an unrun pass as passed. An unrun pass is `UNKNOWN` / `INSUFFICIENT
EVIDENCE` (**P2**) and, if it feeds a critical gate, blocks clearance on that gate.
