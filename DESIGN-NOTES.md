# DESIGN-NOTES.md

Design provenance for the SDS Sections 1-16 tool (`SDS_Sections1-16_ChemicalsAndMixtures.html` + `sds-theme.css`).

**Implementation path: Path A** - vanilla ES modules + CSS custom properties, no framework, no build step.
The deliverable stays one `.html` + one `.css`.

**Reference class:** a regulated-document authoring instrument used by product-stewardship and EHS
professionals - not a SaaS landing page.

---

## 1. What was removed (the "generated" tells)

| # | Removed | Replaced with |
|---|---|---|
| D1 | Gradient text on `h1` (`background-clip:text`) | Solid ink `#16191D`, weight 600, tight tracking |
| D2 | Emoji in chrome (`◎ ✎ ⇄ ⎙ ✓ ⚠ ▣`) | Plain text labels; region identity is a mono token + 2px rule |
| D3 | Radial glow orbs, drifting blobs, grain overlay | Flat layered surfaces |
| D4 | Glassmorphism (`backdrop-filter: blur`) on nav/rail/toast | Opaque surfaces + hairline border |
| D5 | Load-in animation (`rise`, `pulse`, `drift`) | Motion only for state change, 120-180ms ease-out; `prefers-reduced-motion` honoured |
| D6 | Hardcoded hero counts | Counts computed from the registry (`updateSourceCount`) |
| D7 | `●/○` dot strings | Segmented coverage meter + fraction chip + `aria-label` (`enhanceCoverage`) |
| D8 | Six competing accent hues | One accent `#0F5C8C`; semantic colours reserved |
| D9 | Dark-first neon console | Light-first, print-native |
| D10 | Cards with left gradient bars, pill badges everywhere | Flat panels, hairline dividers, badges only for status |
| D11 | Three stacked sticky bars | Single 56px app bar + in-flow context toolbar |
| D12 | Free-form prose in every field | Kept as auto-growing textareas (78ch); structured renderers are a follow-up |

---

## 2. Tokens

Neutrals do 90% of the work; one brand accent; semantic colours reserved for genuine status:

```
--bg #F7F8F9 · --surface #FFFFFF · --surface-sunken #F1F3F5
--border-subtle #E3E6EA · --border-strong #C6CBD2
--text-primary #16191D · --text-secondary #5A626B · --text-disabled #9AA1A9
--accent #0F5C8C · --accent-hover #0C4A70 · --accent-subtle #E8F1F7
--fail #B42318 · --warn #B54708 · --pass #067647 · --info #175CD3
```

Spacing on a 4px grid (4/8/12/16/24/32/48). Radii 4px controls, 6px panels, 0 table cells -
nothing above 8px. Two elevation levels only.

---

## 3. Borrowed patterns and their sources

| Pattern | Source | URL | Licence |
|---|---|---|---|
| Dense data table, inline validation, token/type scale | IBM Carbon Design System | https://carbondesignsystem.com | Apache-2.0 |
| App shell, description lists, severity/status, empty states | PatternFly 6 | https://www.patternfly.org | MIT |
| Accessibility, focus ring, institutional register | USWDS | https://designsystem.digital.gov | Public domain (CC0) |
| Component vocabulary (if a React path is taken) | shadcn/ui | https://ui.shadcn.com | MIT |
| Headless primitives (if needed) | Base UI | https://www.base-ui.com | MIT |
| Icons | Lucide | https://lucide.dev | ISC |
| Text typeface | IBM Plex Sans | https://fonts.google.com/specimen/IBM+Plex+Sans | SIL OFL 1.1 |
| Data typeface (tabular figures) | IBM Plex Mono | https://fonts.google.com/specimen/IBM+Plex+Mono | SIL OFL 1.1 |
| GHS pictogram artwork (authoritative) | UNECE GHS | https://unece.org/transport/dangerous-goods/ghs-pictograms | UNECE terms |
| GHS pictograms (occupational) | OSHA | https://www.osha.gov/hazcom/pictograms | US Government work |

CSS/HTML patterns were re-implemented by hand from the published token values and accessibility
guidance; no source code was copied from Carbon/PatternFly/USWDS.

---

## 4. GHS pictograms

The tool renders GHS pictograms as inline SVG. **These are approximations of the official red-diamond
artwork, not the official UNECE/OSHA files.** The official files should be downloaded from
`unece.org/transport/dangerous-goods/ghs-pictograms` and `osha.gov/hazcom/pictograms`, stored as local
assets with a `SOURCE.md`, and rendered at the correct geometry without recolouring.

**Known gap:** the official artwork has not yet been imported. Until it is, treat the pictograms as
indicative and never as the authoritative label artwork.

Additionally, only four pictograms (GHS02, GHS06, GHS07, GHS08) exist as artwork in this tool.
GHS05 (corrosion) and GHS09 (environment) are referenced by some records but have no artwork -
the PDF export waits briefly for unavailable artwork and then proceeds without it.

---

## 5. Typography and numeric alignment

- IBM Plex Sans for text; IBM Plex Mono with `font-variant-numeric: tabular-nums` for every CAS, UN,
  OEL, ATE, LD50, concentration, date and count.
- Scale 12/13/14/16/18/22/28; body 14, line-height 1.5, table body 13.
- Weights 400/500/600 only - no 700+ display weights.
- Prose measure capped at 78ch.

---

## 6. Accessibility

- Visible focus ring: 2px accent + 2px offset, never removed (`:focus-visible`).
- Coverage cells carry `aria-label="Section N: x/N subsections covered"`.
- Region identity is never colour-only: a mono text token accompanies the 2px rule.
- `prefers-reduced-motion: reduce` disables all transitions.
- Table headers are `<th>`; the comparison and coverage grids are real tables.

**Known gaps:** the field list is not yet a `role="grid"` with roving tabindex; the validation counts are
not yet an `aria-live` region; the `⌘K` command palette is not implemented.

---

## 7. Print

`@page { size: A4; margin: 18mm 16mm }`, chrome hidden, `break-inside: avoid` on `.chem`/`.section`,
`break-after: avoid` on `.sec-head`, `widows/orphans: 3`, textareas flattened to plain text.
Verified by reading the generated PDF, not by eyeballing the screen.

---

## 8. Follow-ups (not yet done)

1. Import the official UNECE/OSHA pictograms with a `SOURCE.md`.
2. Restructure the shell into app bar / context toolbar / left nav / inspector drawer / status bar.
3. Per-datatype field renderers (identifier chips, structured classification rows, OEL tables).
4. Coverage matrix as a sortable, filterable `role="grid"` with column pinning.
5. Command palette (`⌘K`) and full keyboard navigation.
6. Self-host and subset Plex fonts; inline a Lucide sprite.

---

## 9. Dynamic Mixture SDS Engine (`SDS_Sections1-16_Dynamic.html`)

A second, composition-driven tool built on the same design system but with a different architecture:

- **Multi-file vanilla JS** (`sds-dynamic-*.js`) loaded as plain scripts, no build step. Namespace `window.SDSD`.
- **12 seeded components** (acetone, ethanol, methanol, IPA, H₂O₂, NaOH 50%, KOH 45%, butyl acrylate, melamine, TiO₂, quinoline, ammonium nitrate) plus a Tier C custom-component factory.
- **19 rail controls**: region, product type, form, concentration mode, balance nature, intended user, pack size, packaging, storage regime, ambient range, REACH descriptors, water-reactive, peroxide former, inhibitor, nanoform, waste route, transport mode, measured flash point and method, data confidence.
- **Five field states** (AUTO, CONFIRM, REQUIRED, CONDITIONAL, OPTIONAL) with plain-language reasons and audit trail.
- **Region schema registry** computes section counts (global 54, EU 57, UK 50, US 53, CA 48, India 58) — never hardcoded.
- **H₂O₂ SCL ladder** (30/35/50/70%) with distinct H335 respiratory entry; SCL override then generic additivity; ATE_mix additive formula with route-specific Cat 4 ceilings via exported `D.ROUTES`.
- **Validation**: DYN1–DYN22 + explicit `REQ` gate for active required/conditional fields; warnings require explicit acknowledgement (`S.acks`) before export; stale confirmations cleared by upstream changes or field edits.
- **Blend feasibility**: reactive groups are seeded or inferred for custom components; nine percentage-aware rules (BR01–BR09) classify each pair as prohibited, conditional or below threshold. A prohibited pair is labelled **NOT POSSIBLE** and blocks export. A complete exceptional protocol (`S.blendException`: protocol, reason, controls, authorisation) converts the verdict to **EXCEPTIONAL BLEND**, prints a warning in the clean PDF and adds a blend-feasibility section to the audit report.
- **Light and dark themes**: the toolbar toggle switches the interface palette, persists the choice in `localStorage` (`sdsd_theme`) and otherwise follows the operating-system colour scheme. The PDFs remain light for print.
- **Blend-derived Section 1 identity**: `D.suggestIdentity(S, M)` derives the trade name, product code and identified use from the current component names, formulae, roles and percentages. `S.identity.nameAuto/codeAuto/useAuto` track whether each field follows the blend; editing a field switches it to manual, and the Auto from blend control restores the derivation. Existing drafts migrate with legacy demo names treated as auto and custom names treated as manual. The clean PDF title reads the same derived trade name.
- **Two PDF outputs** (clean SDS + audit report) both gated by validation; jsPDF 2.5.x UMD from CDN.
- **US trade-secret mode** displays HCS 2024 bands (0.1–1, 1–5, 5–10, 10–30, 30–60, 60–100%) with upper-bound classification.
- **Demo blends** recompute auto identity from the new composition, preserve manual identity fields, and set `stale=true` to trigger DYN5.
