# PIVOT-X §13 / §14 / §15 — Product, Commercial & Launch Assurance

---

# §13 — Product / Technical Assurance

## Architecture fitness

**Technical quality is a set of measurable constraints, not merely a design review.**
Set real targets per project; a constraint with no number is not a constraint.

```text
EXAMPLES
API p95 latency < target        Availability > target
Critical vulnerabilities = 0    Rollback < target time
Restore < target time           Infrastructure cost / revenue < target
AI error rate < target
```

## Production readiness surface

Each control requires a **recorded state** — present/absent/tested, not assumed.

| Control | Required treatment |
|---|---|
| **Backups** | Configured **and restoration tested** |
| **Observability** | Logs, metrics, tracing where appropriate |
| **Alerting** | Actionable alerts with ownership |
| **Authentication / Authorization** | Explicit controls; **no implicit trust** |
| **Secrets** | Centralized handling; **no source-code secrets** |
| **Dependencies** | Tracked, update strategy defined |
| **CI/CD** | Repeatable build and deployment path |
| **Rollback** | Defined and tested where feasible |
| **Incident Response** | Owner, severity model, communication path |
| **Privacy** | Collection/use/storage justified and controlled |
| **Analytics** | Events tied to **decisions** rather than vanity counts |

> "Configured" is not "tested". A backup that has never been restored is E0 evidence of
> recoverability (Pass 39).

## AI product extension

For AI products, add all of:

- **Task-specific evaluation sets** — real evals, not vibes.
- **Failure taxonomies** — categorized failure modes with rates.
- **Model/provider dependency analysis** — what breaks if the provider changes terms,
  pricing, availability or model behavior.
- **Inference cost modeling** — at real volume, with the `AI/API cost x5` stress test.
- **Latency budgets** — per user-facing path.
- **Fallback behavior** — what happens when the model fails or is unavailable.
- **Prompt/model versioning** — reproducibility of behavior over time.
- **Data provenance** — training/context data origin and rights (feeds Pass 43).
- **Human escalation** — where required, defined explicitly.

---

# §14 — Commercial & Distribution Assurance

## Customer-to-cash chain

```text
DISCOVERY -> ACTIVATION -> VALUE -> PURCHASE -> ONBOARDING -> RETENTION
          -> EXPANSION -> REFERRAL
```

Audit **every link**. A break anywhere collapses the chain — this is the commercial
analogue of the multiplicative scoring logic in §11.

## Critical commercial questions

| Surface | Audit |
|---|---|
| **ICP** | Specific enough to buy and reach? |
| **Positioning** | Does the value proposition connect to an important outcome? |
| **Acquisition** | What channel creates qualified demand? |
| **Conversion** | What evidence supports conversion assumptions? |
| **Pricing** | Does price map to value **and budget reality**? |
| **CAC** | Can acquisition remain economical? |
| **Retention** | Do customers receive continuing value? |
| **Expansion** | Can revenue grow without equivalent acquisition cost? |
| **Concentration** | What happens if the top customer/channel disappears? |

## Founder economics

For self-created software, **include**:

- Founder-level **opportunity cost** (what else that time could produce).
- **Time-to-validation** — how long before the market answers.
- **Reusable assets** — code, infrastructure, audience, credibility that survive a KILL.
- **Strategic learning** — capability gained regardless of commercial outcome.
- **Future optionality** — what this unlocks even if it doesn't win directly.

> **A project can be commercially modest yet strategically valuable — but the trade must
> be explicit.** Stating it is legitimate; letting it silently justify weak commercial
> evidence is not.

## Portfolio mode

```text
RANK OPPORTUNITIES BY
    Risk-Adjusted Profit + Reusable Asset Value + Strategic Option Value
MINUS
    Capital + Time Cost + Operational Burden + Downside Risk
```

---

# §15 — Launch / Operations / Durability

## Launch gate

**Launch readiness is an explicit clearance event, not an informal developer feeling.**
Security, reliability, legal posture, support, billing and observability must **each**
have a recorded state before Gate G clears.

## Operational maturity ladder

| Level | Meaning |
|---|---|
| **O0** | Runs only in controlled development context |
| **O1** | Repeatable deployment |
| **O2** | Observable production service |
| **O3** | Recoverable and supportable |
| **O4** | Predictable operations at meaningful scale |
| **O5** | Resilient / continuously improved operating system |

Record the honest current level. Gate G typically requires **O3** minimum; Gate I
(scale) typically requires **O4**.

## Durability threats — monitor continuously

`Platform dependency` · `Competitor commoditization` · `AI capability shifts` ·
`Pricing changes` · `Supplier failures` · `Regulation` · `Cybersecurity events` ·
`Customer concentration` · `Founder / key-person dependency`

## Re-audit triggers

Any one of these **reopens clearance**:

```text
COMPETITOR LAUNCH | PRICING CHANGE | MODEL RELEASE | REGULATORY CHANGE
MAJOR CUSTOMER LOSS | CAC SPIKE | CHURN SPIKE | SECURITY INCIDENT
VENDOR/API CHANGE | COST SPIKE | MAJOR ARCHITECTURE CHANGE
```

## Continuous clearance

> **A product can lose clearance after launch. Revalidation is a control loop, not a
> one-time certification.**

Operationally: every cleared decision records its re-audit triggers at decision time
(§16). When a trigger fires, the Continuous Monitor **reopens** the affected gates — it
does **not** silently redefine them (§04 authority posture, **P10**).
