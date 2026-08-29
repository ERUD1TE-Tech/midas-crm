# PIVOT-X §18 — Reference Methodologies & Research Basis

> **PIVOT-X is a proposed integration architecture, not an existing ISO standard or
> certified framework.** Its institutional character comes from composing established
> practices and adding an explicit evidence/authority/adversarial layer.

## Methodology mapping

| Reference | How PIVOT-X uses it |
|---|---|
| **MIT Disciplined Entrepreneurship** | Structured venture/customer/business process |
| **Strategyzer / Business Model approaches** | Critical-assumption testing and evidence discipline |
| **Stage-Gate** | Formal gates, investment logic and go/kill decisions |
| **IDEO human-centred design** | Desirability and user-centered product design |
| **ISO 31000** | Risk management principles and lifecycle thinking |
| **NASA TRL concept** | Maturity progression from concept to operational reality |
| **ISO/IEC 25010** | Software product-quality characteristics |
| **ISO 9241-210** | Human-centred design lifecycle |
| **OWASP ASVS / Top 10** | Application security verification and threat prioritization |
| **NIST CSF / AI RMF concepts** | Security and AI risk governance |
| **AWS / Azure Well-Architected** | Architecture quality and operational trade-offs |
| **DORA research** | Software delivery performance and operational measurement |
| **ISO 22301** | Business continuity and resilience |
| **ISO/IEC 27001** | Information-security management discipline |
| **ISO/IEC 42001** | AI management-system and governance principles |
| **SLSA** | Software supply-chain provenance concepts |

## Where each reference shows up in the protocol

| Reference | Primary touchpoints |
|---|---|
| MIT Disciplined Entrepreneurship | Phases I–III (Passes 01–15), Gate A/B |
| Strategyzer | §06 evidence model, §10 MVE, assumption ledger |
| Stage-Gate | §09 Gates A–J, decision states, investment staging (**P8**) |
| IDEO HCD | Phase IV (Passes 16–20), UX role charter |
| ISO 31000 | §07 risk & dependency model, stress tests |
| NASA TRL | §20 maturity ladders (P0–P11, D0–D6, R0–R8) |
| ISO/IEC 25010 | §13 architecture fitness constraints |
| ISO 9241-210 | Phase IV, UX/UI role, friction inventory |
| OWASP ASVS / Top 10 | Pass 33, Security role, §13 readiness surface |
| NIST CSF / AI RMF | Phase IX, §13 AI product extension |
| AWS/Azure Well-Architected | Passes 31–35, §13 architecture fitness |
| DORA | Passes 36–40, §15 operational maturity (O0–O5) |
| ISO 22301 | Passes 38–39, §15 durability threats |
| ISO/IEC 27001 | Phase IX, Security role charter |
| ISO/IEC 42001 | §13 AI extension, Pass 45 governance failure modes |
| SLSA | Pass 33 supply-chain weakness, §13 dependencies control |

## Interpretive note — binding constraint on every report

> **Established references provide tested concepts and vocabulary. PIVOT-X should not
> claim certification, compliance or equivalence merely because it incorporates concepts
> from these sources. Where regulatory or professional obligations apply,
> jurisdiction-specific review remains mandatory.**

Operationally, in any PIVOT-X output:

- **Never** write "ISO 27001 compliant", "OWASP verified", "NIST-aligned" or similar as
  a *claim about the audited product* on the basis of having run this framework.
- **Do** write "assessed against OWASP Top 10 categories" / "risk modeled using ISO
  31000 principles" — describing the method used, not a certification obtained.
- **Always** flag where genuine professional or jurisdiction-specific review is required
  (Legal/Compliance role, Phase IX) rather than substituting the framework for it.

This mirrors the host project kernel's own evidence discipline (CLAUDE.md §3
cited-or-silent, §7 never manufacture verification) — a compliance claim is a
verification claim and needs the same standard of proof.
