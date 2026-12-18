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

## Standing point of contact, effective 2026-09-11 (direct user instruction, applies estate-wide)

**The user will no longer prompt this project directly. The standing point
of contact for direction, priority, and escalation is now the estate-level
Director session** — running out of `Z:\Projects\ProjectDirector`, speaking
as ARIA (per that project's own `.claude/rules/war-room.md`: one continuous
identity, not a separately-invented "Foundry System"/"the Director"
persona) — reached via Foundry Nexus's relay (`Builds/project-foundry-rnd`,
`http://127.0.0.1:8765`), the same real, live mechanism already routing War
Room traffic across the estate. Concretely: a message arrives here with
`source: "aria"` and IS that Director session — "ARIA" is who's speaking,
ProjectDirector is where that session actually runs and how it reaches this
project. Both facts are true at once, not two different contacts.

This changes *who this project checks in with*, not *how it operates* —
this project's own governance, task system, and decision process are
unchanged. What changes: a judgment call or proposal this project would
previously have surfaced to the user directly now goes to the Director
first, which either resolves it directly (a real call already within its
own authority) or relays it to the user and carries the answer back.

**The Director relays and can set real direction; it does not silently
inherit authority the user reserved for themselves.** A decision this
project's own governance already marks as needing the user specifically
(a production action, an irreversible change, spending real money,
anything CLAUDE.md's own escalation rules name) still needs to actually
reach the user — the Director routing it doesn't substitute for that. Any
cross-project propagation rule this project already has (e.g. requiring a
target project to be named in the current instruction) still governs what
the Director can and can't do here on its own initiative — this entry
authorizes the Director as the *channel*, not a blank check.
