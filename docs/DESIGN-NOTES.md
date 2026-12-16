# DESIGN-NOTES.md

Design provenance for the SDS Sections 1-16 tool (`SDS_Sections1-16_ChemicalsAndMixtures.html` + `assets/css/sds-theme.css`).

> **Note (2026-12-16):** the codebase was reorganized. Dynamic engine modules now live in `assets/js/`, the shared design system in `assets/css/`, and vendor libraries in `assets/vendor/`. Historical references below may still use the old root-relative filenames.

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
- **23 seeded components** (acetone, ethanol, methanol, IPA, H₂O₂, NaOH 50%, KOH 45%, butyl acrylate, melamine, TiO₂, quinoline, ammonium nitrate, water, MEK, HCl, acetic anhydride, MDI, plus the coating library: 1-butanol, butyl acetate, toluene, C.I. Acid Brown 355, Zenolide, distillate phenols) plus a Tier C custom-component factory. Components can declare `unmodelled` hazard classes the engine cannot represent; those force UNDETERMINED instead of being silently ignored.
- **19 rail controls**: region, product type, form, concentration mode, balance nature, intended user, pack size, packaging, storage regime, ambient range, REACH descriptors, water-reactive, peroxide former, inhibitor, nanoform, waste route, transport mode, measured flash point and method, data confidence.
- **Five field states** (AUTO, CONFIRM, REQUIRED, CONDITIONAL, OPTIONAL) with plain-language reasons and audit trail.
- **Region schema registry** computes section counts (global 54, EU 57, UK 50, US 53, CA 48, India 58) — never hardcoded.
- **H₂O₂ SCL ladder** (30/35/50/70%) with distinct H335 respiratory entry; SCL override then generic additivity; ATE_mix additive formula with route-specific Cat 4 ceilings via exported `D.ROUTES`.
- **Validation**: DYN1–DYN22 + explicit `REQ` gate for active required/conditional fields + VG1–VG15 for the validity gate; warnings require explicit acknowledgement (`S.acks`) before export; stale confirmations cleared by upstream changes or field edits.
- **Part 5 validity gate**: five gates (A reactive chemistry, B physical compatibility, C storage/packaging, D mandatory data/legal, E composition/accounting) drive a four-state verdict. Gate A uses 23 reactive groups and a fixed group × group matrix of 26 documented rules (R01–R26), never a component-pair table. The verdict is BLOCKED, UNDETERMINED, CONDITIONAL or VIABLE, with precedence BLOCKED > UNDETERMINED > CONDITIONAL > VIABLE. BLOCKED and UNDETERMINED make authoring, Sections 1–16, Compare & Explain and every PDF unreachable; CONDITIONAL requires the named controls and measurements. Every verdict carries a confidence record with gates run, data tiers A/B/C, missing data and sources. The old exceptional-protocol override is rejected: it cannot convert a blocked or undetermined result into an authorable blend. See section 12.
- **Light and dark themes**: the toolbar toggle switches the interface palette, persists the choice in `localStorage` (`sdsd_theme`) and otherwise follows the operating-system colour scheme. The PDFs remain light for print.
- **Blend-derived Section 1 identity**: `D.suggestIdentity(S, M)` derives the trade name, product code and identified use from the current component names, formulae, roles and percentages. `S.identity.nameAuto/codeAuto/useAuto` track whether each field follows the blend; editing a field switches it to manual, and the Auto from blend control restores the derivation. Existing drafts migrate with legacy demo names treated as auto and custom names treated as manual. The clean PDF title reads the same derived trade name.
- **Two PDF outputs** (clean SDS + audit report) both gated by validation; jsPDF 2.5.x UMD from CDN.
- **US trade-secret mode** displays HCS 2024 bands (0.1–1, 1–5, 5–10, 10–30, 30–60, 60–100%) with upper-bound classification.
- **Demo blends** recompute auto identity from the new composition, preserve manual identity fields, and set `stale=true` to trigger DYN5.

---

## 10. Accuracy Patch A1 (`SDS_Sections1-16_ChemicalsAndMixtures.html`)

The static 16-section tool gained a substance-accuracy layer rather than a rebuild. Everything stays
in the single HTML file plus `assets/css/sds-theme.css`.

### 10.1 Data model

- `mix_mek_water` is a demonstration mixture with a deliberately absent `flash`; `measuredFP` and
  `measuredFPFor` live on the record. Any composition change clears them.
- `A1_REGION_PACK` holds eight region packs (global, India, UK, France, US, Germany, Spain, Canada).
  A pack may change citations, emergency route, language, OEL authority, waste system and the
  Section 15 block. It must never change clinical first-aid content, thresholds or H/P codes.
- `A1_FIRST_AID` is the canonical English clinical fingerprint (FIX12); French/German/Spanish
  translations are semantic equivalents, so switching regions changes language and citation only.
- `A1_PROFILE` defines water and MEK identities, classifications, OELs, transport and legal reasons.
  `ensureAccuracyRecords()` registers them before the first render and seeds EXPORT/FILTER defaults.

### 10.2 Legal gate

`sdsRequired()` is driven by `recordHazardSummary()` (classification, mixture derivation, pending
flash). A non-hazardous record closes the gate with the region's instrument and article. The closed
state renders a banner, a visually distinct voluntary sheet path and a disabled "Generate compliant
SDS (blocked - not required)" button. `sdsBlocks()` collects every blocking reason: not required,
pending measured flash point, and Tier C quarantine. The button and status list all reasons, and
`window.print()`/browser save remain the only non-gated output.

### 10.3 First aid

`A1_COMP_FA` stores per-component, per-route text keyed by CAS. `mixtureFirstAid()` resolves each
route to the highest-precedence component that actually contributes at the current concentration;
below every cut-off it uses neutral rank-1 text (`rankRouteText`), never another substance's words.
Ties keep the winning component and both sources are reported. The eye merge appends only the
P305+P351+P338 / P337+P313 pointer; it does not duplicate a rinse instruction.

### 10.4 Provenance

`PROV_MAP` gives explicit entries (source, locator, tier, date, kind, rule, formula) for A1 profile
and mixture fields. `provEntriesFor()` resolves explicit entries first, then profile defaults,
mixture fallbacks, and finally a Tier B legacy fallback so pre-A1 records remain exportable.
`provChipMarkup()` renders the chip/panel and reports the worst tier when several sources merge.
Tier C values are quarantined by `tierCBlockedFor()` until `confirmTierC()`.

### 10.5 Compare & Explain

`DELTA_SECTIONS` enumerates the 16 sections. `deltaRows(m)` builds three states (A alone, B alone,
resulting mixture) with `deltaMarker()` and a severity ladder from `maxSev()`. Pending measured
flash point renders as `PENDING INPUT`, never as an invented class. The live slider mutates the same
`MIX_CONC` state as the form sliders, so Section 2, Section 4, the provenance chips and the export
gate stay consistent.

### 10.6 Validation

`fixRules()` implements FIX1-FIX16 (untraceable Section 4, template leakage, water hazard wording,
affirmative vomiting/milk, dust-on-liquid, vapour-on-powder, missing provenance, Tier C export,
measured-flash gate, RCRA ketone check, region-clinical invariance, cut-off contributions,
precedence ties, label consistency). `acceptanceTests()` runs A1-A5: water in all eight regions,
MEK alone, the 70/30 blocked mixture, measured flash point classification, and slider crossings.
`renderAccuracy()` displays both lists; the same functions are exposed at `window.__A1`.

---

## 11. Accuracy Patch A1 in the Dynamic Mixture Engine (`sds-dynamic-a1.js`)

The dynamic tool reuses the static A1 behaviour rather than rebuilding the engine. The module is loaded
after `sds-dynamic-engine.js`, before the section builders, and registers everything on `window.SDSD`.

### 11.1 Data and resolution

- `A1_REGION_PACK` covers the same eight regions as the static tool. A pack may change citations,
  emergency route, language, OEL authority, waste system and the Section 15 block; it may never change
  clinical first-aid content, thresholds or H/P codes.
- `A1_FA` holds the locked substance first-aid records for water and MEK. `D.a1FirstAid()` resolves each
  route in the order supplier SDS Section 4 -> ICSC -> CAMEO/NIOSH/ATSDR -> rule-derived from the own
  classification -> "No data available". A lower tier never overwrites a higher one.
- Water and MEK are Tier A component records in `sds-dynamic-components.js`. MEK carries `oelTier:'C'`,
  so only its OELs are quarantined; its identity and classification remain authoritative.
- The mixture Section 4 merge is per route, worst case, never an average. Only components above their
  applicable cut-off contribute. Skin Corr. 1 beats Skin Irrit. 2, Eye Dam. 1 beats Eye Irrit. 2,
  Acute Tox. 1/2/3 keeps the treatment note, STOT SE 1 keeps the target organ, Asp. Tox. 1 keeps the
  aspiration warning, and the water-reactive embedded-skin no-water clause is preserved. Ties report
  both sources.

### 11.2 Legal gate and measured flash point

`D.a1Gate(M)` returns `closed`, `pending` or `open`. A non-hazardous record closes the gate with the
region instrument and article and allows only the voluntary information sheet. A classified record is
`pending` while the measured mixture flash point is missing or a Tier C OEL is unconfirmed, and the
banner lists every blocking reason. The measured value is stored with `S.flashFor = D.compSignature(S)`;
a composition change silently discards it. Component flash points, including the MEK bound of -9 C,
are displayed only as an indicative bound and are never used to classify the blend. The alcohol-specific
RCRA <24 % exclusion is never applied to a ketone.

### 11.3 Compare & Explain

`D.a1Delta(M)` builds per-section severity states for component A alone, component B alone and the
resulting mixture. Section 2 uses health-only severity; Sections 4 and 11 use the health/first-aid
state; Sections 5, 9 and 14 stay `PENDING INPUT` while the measured flash point is absent; Section 8
stays `PENDING INPUT` while a Tier C OEL is unconfirmed. The marker compares the louder component
(`base = max(A, B)`) with the mixture: 0->0 `UNCHANGED`, 0->>0 `ADDED`, >0->0 `REMOVED`, up
`STRENGTHENED`, down `WEAKENED`. The severity ladder is
`Not classified -> Warning -> Danger -> Danger + GHS06/GHS08`.

`reasonFor()` cites the actual Section 2 / Section 4 sums and thresholds, the pending or measured
Section 5/9/14 values, the Section 8 Tier C state and the Section 10 water-reactive clause. Rule labels
use the static-style citations (`CLP 2.6.1 / 3.1 + SCL`, `Section 4 worst-case merge`, `OEL authority`,
`UN Model Regulations`, `region pack`). `setBlendPct()` recomputes the composition and calls
`D.buildSections(M)`, so the mixture column, the gate and the delta rows move together.

### 11.4 Provenance and validation

Every dynamic field carries a provenance chip/panel: source name, exact locator, tier A/B/C,
access/revision date, plain-language rule plus formula, a rule ID where a first-aid decision exists,
and a source-kind label. Tier C values are quarantined and cannot export as authoritative until
`D.a1ConfirmTierC()` records the confirmation. FIX1-FIX16 and acceptance A1-A5 are rendered in the
Validation view and exposed as `D.a1FixRules()` / `D.a1AcceptanceTests()`. They are quality checks,
separate from the DYN export gate.

### 11.5 Rule registry, decision log and blank-field guidance

`A1_FA_RULE_SET` identifies the clinical rule-set version (`id`, effective date, authority). The
per-route thresholds live in `A1_RANK_RULES`; each rule has a stable ID, a minimum percentage, a
severity rank and a plain-language condition. `D.a1DecisionLog(M)` returns one row per route with the
winning component, CAS, rule ID, condition, actual percentage, result (selected / tie / neutral) and
source tier. Add-on clauses (EUH066, P305+P351+P338, STOT SE 3, aspiration, water-reactive) are listed
separately. The audit PDF prints this as section D.1, so the §4 conclusion can be reproduced from the
report.

`D.casStatus()` normalises a CAS number, verifies the final check digit and rejects a malformed value
before a custom Tier C component is created. A valid check digit proves the number is well-formed, not
that the identity is correct; the name, EC and Index number still have to match.

`D.FIELD_HINTS` and `D.FIELD_SUGGESTIONS` drive the blank-field UX: a required field stays blank until
the author supplies the value, shows a short hint under the field, and offers reviewed standard-text
buttons where a controlled sentence is appropriate. Engine-derived fields remain locked as AUTO; a
suggestion never overwrites a measured value or a confirmed classification.

### 11.6 PDF contract

Three export modes share one renderer: `clean`, `audit` and `voluntary`. The clean and audit modes obey
both the A1 legal gate and the DYN validation gate. The voluntary information sheet is visually
distinct from an SDS, is prefixed `ProductInfo_Not_SDS_`, and omits classification, H/P codes,
transport hazard and first-aid measures entirely. It is the only output available while the gate is
closed, and it is also offered as a preview while the gate is pending. Neither the clean SDS nor the
audit report is rendered from a closed or pending gate, even if the DYN rules alone would be
exportable. Every page header carries the Electron mark at the top-left. The image is embedded in
`sds-dynamic-logo.js` as a data URI, so the export is identical offline and on GitHub Pages and does
not depend on an asynchronous image load. The static A1 reference export loads the same file and
draws the mark in its page header, so the two tools stay visually consistent.

---

## 12. Part 5 - The Validity Gate (`sds-dynamic-gate.js`)

The gate module is loaded after `sds-dynamic-a1.js` and registers everything on `window.SDSD`. It is the
single authoring and export precondition; no view can bypass it.

### 12.1 Reactive-group taxonomy and fixed matrix

`D.GATE_GROUPS` defines 23 groups (strong/weak acid, strong base, strong/moderate oxidiser, water-reactive,
cyanide, sulfide, hypochlorite, ketone, alcohol, aldehyde, organic fuel, monomer, amine, isocyanate,
anhydride, metal powder, reducing agent and water). Components declare one primary group by default; an
explicit inert declaration is separate and never inferred from an empty group list.
custom components may declare a group explicitly, and an undeclared custom group stays `groupsKnown:false`
and Tier C. It is never defaulted to inert.

`D.GATE_RULES` is the fixed rule matrix: 26 documented rules R01-R26, each with a title, effect, remedy,
standard position and basis. `D.gateGroupFindings()` applies the matrix to the groups present; it never
enumerates component pairs, and `D.PAIR_TEXT` / `SEED_REACT` / `BLEND_RULES` no longer exist. R25 and
other multi-part rules are expanded symmetrically into directed cells by `D.gateMatrix()`, which the
Group × group matrix view renders as a 23 × 23 reference table. A blank cell means no documented rule,
not compatibility.

### 12.2 Gates A-E

- **A - Reactive chemistry / group matrix.** Findings from R01-R26. A missing reactive group forces
  `UNDETERMINED`; hydrogen peroxide is `G-OX-STRONG` at every seeded concentration.
- **B - Physical compatibility.** Miscibility, two-phase systems, dispersions, density-driven settling and
  vapour-pressure composition drift. Unknown miscibility is `UNDETERMINED`.
- **C - Storage and packaging window.** Intersection of component storage limits against the site ambient,
  packaging material restrictions, inert/air atmosphere conflicts and venting requirements.
- **D - Mandatory data and legal restrictions.** The mandatory field list plus measured flash point and
  method, Tier C confirmation, legal prohibitions/restrictions and the A1 SDS-duty gate. Gate D re-runs on
  region or use changes, but its inputs are kept out of the classification and hazard records; the
  toxicology fingerprint must not change. The trace log keeps the H₂O₂ stabiliser at 0.006 % even below
  the 0.1 % display threshold.
- **E - Composition and accounting.** Σ percentages, range-interval satisfiability, declared balance and
  US HCS 2024 trade-secret bands.

### 12.3 Verdict and confidence

`D.gateCombine()` enforces `BLOCKED > UNDETERMINED > CONDITIONAL > VIABLE`. `D.validityGate(S, M)` returns
`{ verdict, label, summary, gates, gateList, findings, blocking, conditional, missing, confidence,
toxicologyFingerprint, hardBlocked }`. `confidence` records the version, generation time, verdict, the five
gate records, data-tier counts, lowest tier, every missing item, every source finding and the composition
signature. `D.validityExportAllowed(M)` is the validity precondition used by every export path:
BLOCKED and UNDETERMINED return `allowed:false`; CONDITIONAL returns `allowed:true` only when no gate
C/D/E measurement is still missing; VIABLE returns `allowed:true`. The existing A1 legal gate and DYN
validation still apply on top of it.

`D.blendFromGate(M)` adapts the verdict to the older `M.blend` / `M.incompat` shape used by the §10 text
and PDF tables, but the verdict itself always comes from `M.validity`. An exceptional protocol is neither
read nor accepted as an override.

### 12.4 Mandatory manual fields

The gate requires §1 trade identity, supplier and 24-hour emergency contact; §7.3 specific uses; §8.2
glove breakthrough measured for the mixture (never auto-filled in mixture mode; in substance mode a published glove record is CONFIRM and still needs adoption, and a water-only product needs none); §9 pH where aqueous, density and boiling
behaviour; §13.1 waste code (blank by default with a suggested placeholder that is not accepted as a
value); §16 revision date and preparer; measured mixture flash point and method; and the EU UFI for an EU
mixture. Empty or placeholder values are missing; they can never satisfy Gate D.

### 12.5 UI and validation (Part 6 update)

The builder carries a live five-check panel and verdict banner, compact chips, blocking findings,
collapsible conditional findings and sources, a reactive-group inspector and a genuinely useful blocked
screen with inline gate inputs. Part 6 replaces the nine flat tabs with the six-step spine
(Composition, Use & Place, Measurements, Identity, Review, Export); matrix/groupmatrix/guide sit under
Reference, and existing view ids keep working as deep links. The authored Sections stay locked while
Compare & Explain remains reachable read-only (`D.authoringLocks`); locked navigation uses the real
`disabled` attribute plus `aria-disabled`, `setView` guards the transition, and every export path
(clean, audit, voluntary) calls `D.validityExportAllowed(M)`. A persistent required-input tray mirrors
the active missing items, and an untouched draft presents as NOT STARTED (neutral, never red).

VG1-VG15 validate the gate itself: four-state vocabulary, precedence, no pair table, rule traceability,
confidence record, group-only Gate A, unknown miscibility, stabiliser trace, region/use re-run without
toxicology change, HCS bands, manual glove field, hard export precondition, custom Tier C/UNDETERMINED and
A1 preservation. VG-A1 to VG-A23 are the acceptance tests (VG-A13-A18 single-substance path, VG-A19
read-only Compare & Explain while locked, VG-A20-A23 audit fixes). `D.runTests()` includes both sets (49 checks); the Review step
renders VG1-VG15, VG-A1 to VG-A23 and the A1 acceptance set alongside DYN1-DYN22 and REQ.
