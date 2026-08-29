# Vision

> Filled in 2026-08-29 from the existing dossier/build already in this repo — not
> invented fresh. See `MIDAS_DOSSIER.md` and `BRAND_RESEARCH.md` for full sourcing.
>
> For background on why the harness itself (CLAUDE.md/rules/skills/hooks) is
> shaped the way it is, see `docs/TEMPLATE_DESIGN_VISION.md` — that describes the
> template's own design, not this project.

## What this project is

**MIDAS Connect** — a demand-side CRM and social inbox built as a sales pitch for
MIDAS, the South African automotive parts & accessories franchise retailer (part of
Motus Aftermarket Parts / Parts Incorporated Africa, under Motus Holdings). Concretely,
it's a React/Vite single-page app (`src/`) that unifies WhatsApp, Facebook, Instagram,
TikTok, email, and website enquiries into one inbox, turns them into quotes and orders,
and gives franchise/HQ-level visibility across branches. The current build is scoped
and demo-branded to a single pilot store ("Midas Paarl" in the sidebar; "Midas
Bredasdorp" in the page title — this naming drift is itself an open item, see
`PROJECT_STATE.md`).

A pitch deck (`pitch/MIDAS-Connect-Proposal.html`) and a standalone exported build
(`app/MIDAS-Connect-App.html`, `midas-connect-artifact.html`) exist alongside the
Vite source as sales-facing deliverables for the same product.

## Why it exists

MIDAS's supply chain is already elite (300+ stores, 9 distribution centres, ~11,000
invoices/day, real-time platform), but per `MIDAS_DOSSIER.md`'s thesis, the
demand/relationship side is fragmented:
- 300+ independently-run franchise stores, with HQ lacking visibility into leads,
  enquiries, conversion, and customer-experience consistency.
- DIFM ("Do-It-For-Me" / workshop/trade) is the highest-margin, fastest-growing
  segment (~67% of aftermarket market share) but is managed ad-hoc via phone/WhatsApp/
  walk-in with no system of record.
- Quote speed determines who wins a sale (the workshop with a car on the ramp buys
  from whoever quotes first with stock) — no standardized fast-quote tool exists today.
- No persistent customer/vehicle record across visits or channels.
- No cross-channel/cross-branch lead attribution for HQ marketing spend.

## Success criteria

This is currently a **pre-sale pitch artifact**, not a live production system for a
paying customer — so success criteria are staged:
- **Pitch stage (current):** the demo convincingly shows MIDAS's own decision-makers
  a working, branded, click-through experience of the unified inbox → quote → order
  flow, backed by accurate MIDAS brand/catalogue/business facts.
- **If the pitch lands:** a real integration plan against MIDAS's actual systems
  (WooCommerce store, real-time ordering platform, franchise POS) replaces the current
  mock data (`src/data/*.js`) with live data sources.
- **Long-run:** measurable reduction in enquiry response time and measurable lift in
  DIFM quote-to-order conversion rate, visible in HQ-level reporting across branches.

## Non-goals

- Not a general-purpose CRM — scoped specifically to MIDAS's franchise/DIFM/DIY model
  and catalogue (auto parts, accessories, tools; not a fitment-lookup engine — MIDAS's
  own range is largely universal-fit, not make/model/year mechanical parts, per
  `BRAND_RESEARCH.md`'s note on fitment).
- Not (yet) wired to any real backend, franchise POS, or MIDAS system — all data in
  `src/data/` is illustrative/mock, built for the pitch demo.
- Not attempting e-commerce/checkout — MIDAS already has WooCommerce for DIY retail;
  this is the trade/enquiry/quoting layer, not a storefront replacement.

## Important constraints

- No issue tracker or task system installed in this environment — `PROJECT_TASKS.md`
  is the real backlog until/unless one is added (see that file's own header).
- No backend for real provider connections yet (see `docs/CONNECTORS.md` — a
  `server/` scaffold exists but isn't deployed anywhere): this is a static,
  client-only React build (Vite). Demo state itself now persists across a
  reload via `localStorage` (added 2026-08-29), with a "Reset demo" action for
  starting fresh between pitches. Any "live" claims about real WhatsApp/email/
  Facebook/Instagram connectivity in the pitch materials describe the target
  state once real credentials are provisioned, not the current build.
- Brand facts must trace to `MIDAS_DOSSIER.md` as the corrected/authoritative source,
  not `BRAND_RESEARCH.md` in isolation — the latter still shows an earlier, since-
  corrected brand-color reading (see `PROJECT_STATE.md` known defects).
