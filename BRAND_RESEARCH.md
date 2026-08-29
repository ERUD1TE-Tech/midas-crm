# MIDAS Brand & Catalogue Research
Captured 2026-07-18 from https://midas.co.za (WooCommerce) via live browser inspection.

> **Correction (see `MIDAS_DOSSIER.md` §6, added later):** the "primary red" reading
> below was a misread of a *3M* logo in the source page's supplier carousel. MIDAS's
> actual primary color is **MIDAS Orange — Pantone 172 C (~#F5631E / #ED6B1F)**. The
> readings below are preserved as-captured for record; treat the dossier as
> authoritative for brand color, not this file.

## Visual identity
- **Primary red (logo solid fill) — SUPERSEDED, see correction above:** `#ED1B2C` (rgb 237,27,44)
- **Vivid red (edge/accent) — SUPERSEDED, see correction above:** `#F71528`
- **Ink / body text:** `#334155`-ish near-black on white
- **Background:** white `#FFFFFF`, light grey sections
- **Typeface:** **Roboto** (headings + body), weights 400–900
- **Logo:** https://midas.co.za/wp-content/uploads/2024/04/midas-logo-w-slogan.png
- **Favicon (M mark):** https://midas.co.za/wp-content/uploads/2024/04/cropped-Midas-Favicon-1-1-192x192.png
- Tagline on logo: "For the love of cars."
- WordPress palette reds seen: #CF2E2E, #D63637 (secondary)

## Company facts
- 40+ years; part of **Motus Aftermarket Parts** / Africa Automotive Aftermarket Solutions
- 300+ franchise outlets across Southern Africa; 8 distribution centres; 150,000+ part numbers
- Segments: **Trade** (workshops, credit accounts, free delivery) + **Retail/DIY**
- Customer care: 086 036 7463

## In-house / house brands
- **Midas** — engine oils, anti-freeze, lubricants
- **Autogear** — accessories (hoses, compressors, car covers, wheel covers, roof racks)
- **Ampro** — tools
- **MidasPro** — tools/spanners
- Also stocked: Osram (globes), Sparco (seat/steering covers), Castrol, NGK, Bosch, Willard, etc.

## Real top-level categories (WooCommerce, parent=0) with product counts
- Accessories and Car Care — 1204
- Tools — 1780
- Breakdown and Emergency — 277
- Additives, Sealants/Adhesive And Lubricants — 96
- Auto Electrical — 41
- Workshop and Garage — 63
- Anti-Freeze — 5
- Cloths — 5
- Sponges And Brushes — 5
- Diesel Injection System — 2
- Vouchers — 1

Sub-categories are deep (e.g. Tools → Sockets Ratchets Bars And Bits, Combination Spanner (171), Air Power Tools (91), Battery Chargers and Jump Starts (53); Accessories → Car Seat Covers and Mats (178), Car Covers and Protection (219), Car Cleaning and Detailing (110)).

## Data source
- Live JSON: `GET /wp-json/wc/store/v1/products` and `/products/categories` (prices in ZAR minor units ×100).
- Price format on site: `R927,00` (comma decimal, space thousands).

## Note on fitment
MIDAS online is **browsed by category**, not a make/model/year mechanical-parts lookup. Range is accessories, tools, consumables, lubricants, auto-electrical — mostly universal-fit. A few items are vehicle-specific (e.g. `RMTH06` "Hilux Double Cab Auto Gd6 2016+"). CRM keeps make/model/year as an optional quote context, catalogue is real category-driven.

See [[midas-crm-project]].
