# SDS Schema Studio — Region-Aware GHS Safety Data Sheets

Browser-based, no-build-step tools for authoring **region-aware 16-section GHS Safety Data Sheets** for substances and mixtures across multiple legal regimes. The static reference tool is a single HTML file; the dynamic engine is split into small modules under `assets/js/`.

> **Core idea:** the 16 sections are the shared language. Subsections are each region's grammar. Values are its vocabulary.

---

## Open the tools

| Tool | Link | What it does |
|---|---|---|
| **Sections 1-16 · Chemicals & Mixtures** | **[Open SDS_Sections1-16_ChemicalsAndMixtures.html](SDS_Sections1-16_ChemicalsAndMixtures.html)** | 11 records (3 substances, 3 mixtures, 5 products) with per-region subsection schemas, source cards, comparison matrix, 2026 regulatory clock + export gate, H₂O₂ SCL ladder, incompatibility matrix and S26 validation rules. |
| **Sections 1-16 · Dynamic Mixture Engine** | **[Open SDS_Sections1-16_Dynamic.html](SDS_Sections1-16_Dynamic.html?v=2026aw)** | Compose arbitrary blends from 23 seeded components including Water, MEK, HCl, MDI and paint solvents (toluene, 1-butanol, butyl acetate) (or add custom Tier C by CAS). Exact, range, or US HCS 2024 trade-secret bands. Live GHS cascades through all 16 sections: SCL overrides, ATE additivity, H₂O₂ ladder, packaging gate. 5 field states (AUTO/CONFIRM/REQUIRED/CONDITIONAL/OPTIONAL) with plain-language reasons. Section 1 trade name, product code and identified use follow the blend automatically, with manual overrides and Auto from blend. **Part 5 validity gate**: five gates A–E, 23 reactive groups and a fixed 26-rule group × group matrix (R01–R26) produce only BLOCKED / UNDETERMINED / CONDITIONAL / VIABLE; BLOCKED or UNDETERMINED makes authoring, Sections 1–16, Compare & Explain and every PDF unreachable. Every verdict carries a confidence record. DYN1–22 + REQ + VG1–15 validation, plus the A1 accuracy layer: legal SDS-required gate, substance-specific first aid, measured-flash-point block, Tier C quarantine, per-field provenance and the Compare & Explain delta view. Light and dark interface themes. Clean SDS PDF, voluntary information sheet + audit report export, each carrying the Electron mark. |
| **Design system** | [sds-theme.css](assets/css/sds-theme.css) | Carbon / PatternFly / USWDS-inspired, light-first, responsive. |

### Repository layout

```text
/
├─ index.html                              landing page
├─ SDS_Sections1-16_ChemicalsAndMixtures.html   static 11-record reference tool
├─ SDS_Sections1-16_Dynamic.html           dynamic mixture engine
├─ README.md                               quick start
├─ PROJECT-CONTEXT.md                      full project context and maintenance guide
├─ assets/
│  ├─ css/                                 sds-theme.css, sds-dynamic.css
│  ├─ js/                                  10 dynamic engine modules
│  ├─ vendor/                              jsPDF, Tom Select
│  └─ img/                                 Electron mark
├─ docs/                                   design notes, rule intake, audits, source DOCX
├─ reference/                              supplier SDS, substance/TiO₂ PDFs, CPCB law series
├─ generated/                              exported PDFs (git-ignored)
├─ scripts/verify.js                       headless invariant harness
└─ archive/                                legacy HTML, duplicate PDFs, personal setup files
```

See **[PROJECT-CONTEXT.md](PROJECT-CONTEXT.md)** for the architecture, invariants, country protocols, data model, known gaps and maintenance workflow.

### Reference documents

- [Chemical data audit](docs/CHEMICAL_DATA_AUDIT_REPORT.md)
- [Labelling verification map](docs/SDS_LABELLING_VERIFICATION_MAP.md)
- [Indian source links](docs/INDIAN_LINKS_REVIEW_3_CHEMICALS.txt)
- [Design notes and provenance](docs/DESIGN-NOTES.md)
- [Rule intake and fixture format](docs/RULE-INTAKE.md)

---

## Regions supported

Global (GHS baseline) · India (IS 17889 / MSIHC) · United Kingdom (GB) · France (EU 2020/878) · USA (OSHA HCS) · Germany (EU + TRGS) · Spain (EU + INSST) · Canada (WHMIS 2015).

Each region has its own subsection schema:

| Region | Schema |
|---|---|
| France / Germany / Spain | EU REACH Annex II as amended by Reg. (EU) 2020/878 |
| United Kingdom (GB) | UK REACH Annex II, 2015/830-style (2020/878 not adopted) |
| USA | OSHA HazCom 29 CFR 1910.1200 Appendix D |
| Canada | WHMIS 2015 — HPR SOR/2015-17 as amended by SOR/2022-272 |
| India | BIS IS 17889:2022 + MSIHC 1989 Schedule 9 cross-reference |

### Country-protocol overlays

Sections 7, 13, 14 and 15 follow the selected region rather than a fixed EU template:

| Region | Storage (§7) | Waste (§13) | Road transport (§14) | Emergency (§1.4) |
|---|---|---|---|---|
| India | Petroleum Rules 2002 / PESO, Factories Act, state fire authority | HOWM Rules 2016 / CPCB; EWC is a cross-reference only | CMVR 1989 / UN Model Regulations; UN 1263 PAINT | AIIMS poison centre + supplier 24 h |
| Germany | TRGS 510 / BetrSichV | AVV / KrWG / AwSV | ADR / RID / ADN | Giftnotruf |
| France | National storage rules + fire authority | EWC / Code de l'environnement | ADR / RID / ADN | ORFILA |
| Spain | APQ | EWC / Ley 7/2022 | ADR / RID / ADN | 112 |
| United Kingdom | DSEAR 2002 / HSG51 | Environmental Protection Act 1990 / EWC | ADR / RID / IMDG / IATA | 999 / NHS 111 |
| USA | NFPA 30 / 29 CFR 1910.106 | RCRA | 49 CFR | CHEMTREC |
| Canada | National Fire Code / provincial fire code | Provincial rules / TDG | TDG | CANUTEC |

TRGS 510 classes are printed only for Germany. ADR tunnel codes, special provisions and limited quantities are printed only for EU/UK/global road mode; India, the USA and Canada print their own road regime.

---

## How to open locally

No build step. Open any `.html` file directly in a modern browser, or serve the folder:

```bash
python -m http.server 8765
# then visit http://localhost:8765/SDS_Sections1-16_ChemicalsAndMixtures.html
```

---

## Notes

- Source PDFs (audited SDSs and the CPCB law series) are intentionally **not** committed (see `.gitignore`).
- The tools are study/authoring aids, not legal advice. Always verify against the current official text.

---

## Accuracy Patch A1 - substance-specific first aid, legal gate and delta view

Both tools carry an accuracy layer for the reference records
**Water (7732-18-5)** and **Butanone / MEK (78-93-3)**, plus the **MEK / water dilution series**:

- **Legal SDS-required gate.** Water is not classified, has no OEL and is not regulated for transport, so the gate closes with a region-specific citation: EU REACH Art. 31, UK REACH SI 2019/758, US 29 CFR 1910.1200, Canada HPA + HPR SOR/2015-17 as amended by SOR/2022-272, India MSIHC 1989 Schedule 9 + BIS IS 17889:2022. A closed gate offers a *voluntary product information sheet* only - visually distinct from an SDS, never carrying fabricated classification, H/P codes or first aid.
- **Substance-specific Section 4.** Resolution order: supplier SDS Section 4 > ICSC > CAMEO/NIOSH/ATSDR > rule-derived from the record's own classification > "No data available". Water gets route-appropriate "no special measures" text; MEK gets ketone-specific first aid. Lower tiers never overwrite higher ones.
- **Mixture Section 4 worst-case merge.** Per route, the highest-precedence component contributes its own text; ties record both sources. Skin Corr. 1 beats Skin Irrit. 2, Eye Dam. 1 beats Eye Irrit. 2, Acute Tox. 1/2/3 keeps the treatment note, STOT SE 1 keeps the target organ, Asp. Tox. 1 keeps the aspiration warning, and the water-reactive embedded-skin no-water clause is preserved. No averaging.
- **Only components above their cut-off contribute.** The MEK/water ladder (100 %, 70/30, 15/85, 5/95) shows classification and Section 4 transitions at the CLP thresholds (Eye Irrit. 10 %, STOT SE 3 20 %, EUH066 10 %).
- **Measured flash point gate.** No flammable class or transport class is asserted for the mixture until a *measured* mixture flash point is entered. The component value (-9 C) is shown only as an indicative bound, never as a classification input. Changing composition invalidates the measurement. The alcohol-specific RCRA <24 % exclusion is never applied to a ketone.
- **Provenance chips on every field.** Each field exposes a panel with source name, exact locator, tier A/B/C, access/revision date, the rule in plain language plus its formula, and a source-kind label (GHS/CLP rule, harmonised entry, supplier SDS, national authority, safety card, measured value). Tier C values (MEK OELs) are quarantined and block authoritative SDS export until confirmed.
- **Compare & Explain view.** For any two-component mixture: Component A alone / Component B alone / Resulting mixture across all 16 sections, with UNCHANGED / STRENGTHENED / WEAKENED / ADDED / REMOVED / PENDING INPUT markers, a one-line rule or threshold reason, the severity ladder (Not classified -> Warning -> Danger -> Danger + GHS06/GHS08) and a live composition slider.
- **Validation.** FIX1-FIX16 and acceptance tests A1-A5 are visible in the **Accuracy A1** view; the same checks are exposed at `window.__A1.fixRules()` and `window.__A1.acceptanceTests()`.
- **First-aid rule IDs and decision log.** Each route cites a stable rule ID (`FA-SKIN-CORR-01`, `FA-EYE-IRR-01`, etc.), the condition that matched, the actual percentage and the source tier. The audit report prints the full decision log in section D.1, including add-on clauses, so the §4 text can be reproduced from the report.
- **CAS identity guard and blank-field guidance.** A custom component's CAS number is normalised and check-digit validated before it is accepted. Required fields stay blank until the author supplies the value, show a short hint, and offer reviewed standard-text buttons where a controlled sentence is appropriate. Engine-derived fields remain locked as AUTO.

All A1 records are engine-derived: saved textareas cannot override the current classification, gate or clinical first-aid text after reload or a region switch.

In the **Dynamic Mixture Engine** the A1 layer is a separate module, `assets/js/sds-dynamic-a1.js`, loaded after
the engine. It adds:

- Eight region packs that change citations, emergency route, language, OEL authority, waste system and the §15 block, but never clinical first-aid text, thresholds or H/P codes.
- Water and MEK component records marked Tier A, MEK's OELs quarantined as Tier C until explicitly confirmed.
- A measured-flash-point gate keyed to the composition signature: any composition change discards the measurement, and no flammable or transport class is derived from a component bound.
- The Compare & Explain view: component A alone / component B alone / resulting mixture across all 16 sections with `UNCHANGED`, `STRENGTHENED`, `WEAKENED`, `ADDED`, `REMOVED` and `PENDING INPUT` markers, a one-line rule or threshold reason and a live concentration slider.
- FIX1-FIX16 and acceptance A1-A5 rendered in Validation; the same checks are exposed as `D.a1FixRules()` and `D.a1AcceptanceTests()`.
- A **voluntary product information sheet** export that is visually distinct from an SDS. It omits classification, H/P codes, transport hazard and first-aid measures entirely and is the only export allowed while the legal gate is closed or pending. Clean and audit exports are both blocked until the gate clears; once it does, the clean SDS remains blocked until every DYN warning is acknowledged and every Tier C value is confirmed.

`README` note: the static and dynamic A1 implementations share the same clinical records and acceptance
criteria; the dynamic one keeps its own `D.a1Gate`, `D.a1Delta` and export enforcement.

---

## Part 5 - The Validity Gate

A selected composition must pass five gates before any SDS text is authored:

| Gate | Question | Typical data |
|---|---|---|
| **A** | Is the reactive chemistry safe as a group combination? | 23 reactive-group declarations and the fixed R01-R26 group × group matrix |
| **B** | Is the physical mixture one product? | miscibility, two-phase/dispersion, density, vapour pressure, stabilisers |
| **C** | Can it be stored and packaged? | temperature band, ambient range, packaging material, atmosphere, venting |
| **D** | Is the mandatory data present and lawful? | §1 identity/UFI/emergency, §7.3 uses, §8.2 glove breakthrough, §9 pH/density/boiling, §13.1 waste code, §16 revision/preparer, measured flash point + method, Tier C confirmation, legal restrictions |
| **E** | Does the composition account? | Σ percentages, range bounds, declared balance, US HCS 2024 trade-secret bands |

The verdict vocabulary is fixed to four states, with precedence
**BLOCKED > UNDETERMINED > CONDITIONAL > VIABLE**. `UNDETERMINED` is never treated as viable.
While the verdict is BLOCKED or UNDETERMINED, the authored Sections , every PDF export and the clean/audit
paths are locked; the builder and the inline gate inputs stay available, and Compare & Explain stays
reachable read-only (diff and change reasons only — no authorable SDS text, no export control).
CONDITIONAL may proceed only with the controls and measurements named in the findings, and any remaining
mandatory measurement still blocks export. Every verdict carries `D.validity.confidence`: the five gates
run, data tiers A/B/C, missing data, sources and the composition signature. An exceptional-protocol
override is rejected and cannot convert a blocked or undetermined result into an authorable blend.

The engine uses reactive groups rather than a component-pair lookup. A custom component with no
declared group is Tier C and forces `UNDETERMINED`; it is never defaulted to inert. Glove breakthrough
for the mixture is a manual field and is never auto-filled. Gate D re-runs when the region or use changes
but cannot alter the toxicology fingerprint.

Validation is visible in the **Review** step as VG1-VG15, with 23 acceptance tests (VG-A1 to
VG-A23); the same checks are exposed as `D.gateValidate(M)`, `D.gateAcceptance()` and `D.gateMatrix()`.
VG-A13 to VG-A18 cover the single-substance path: substance-mode detection, self-hazard screening
(S01-S05), published-value CONFIRM fields, seeded-stabiliser acceptance and the water legal-duty case.
VG-A19 proves Compare & Explain stays reachable while the authored Sections are locked; VG-A20–VG-A23
cover the audit fixes (custom-substance flash required, exact-row-only substance mode, water glove N/A,
§3.1 stabiliser naming).
`D.runTests()` runs 55 checks (14 engine fixtures, 12 A1 acceptance checks, VG-A1 to VG-A23) and
`D.validate(compute(viableAe())).passes` stays 38. Headless check: `node scripts/verify.js`. The **Group × group matrix** view defaults to the
groups in the current product (full 23 × 23 behind a toggle), and the builder carries the live
five-check panel, banner, useful blocked screen, reactive-group inspector and collapsible sources.

---

## Part 6 - Single substance, guided workflow, plain language

- **Single-substance path (`M.mode`).** Exactly one row at 100 % (±0.5) with `productType !== 'mixture'`
  is a substance: Gate A screens the component itself (S01 peroxide-former, S02/S03 monomer with/without
  inhibitor, S04 low decomposition/H₂O₂, S05 moisture-reactive), Gate B is skipped ("nothing to mix"),
  and §9/§8.2 physical data become CONFIRM from `D.PUBLISHED` (Tier A from the component record, Tier B
  with `verify` otherwise). Nothing publishes silently: a CONFIRM stays blocking (`D-CONFIRM`) until the
  user adopts the value or enters their own. Mixture mode is unchanged — measurements stay manual.
  Seeded solutions show their strength (`Sodium hydroxide 50 % (aqueous)`), with `M.effectiveStrength`
  per component and §3.1/§3.2 switching by mode. Self rules live in `D.GATE_SELF_RULES` /
  `gateMatrix().selfRules`; `D.GATE_RULES.length` stays 26.
- **First run.** An untouched default shows a neutral **NOT STARTED** banner and a Start card
  (Single chemical / Mixture of chemicals). `M.validity.started` is presentation-only; the verdict
  stays `UNDETERMINED` and export stays blocked.
- **Six-step spine.** Composition → Use & Place → Measurements → Identity → Review → Export, with live
  completion counts and free navigation. Matrix, group matrix and Guide live under **Reference**.
  Existing view ids (`builder`, `sections`, `explain`, …) keep working as deep links. Step 1 opens by
  asking the product/trade name (auto-suggested from the blend, editable) and Single/Mixture, with the
  chemical picker autofocused at the top of the step; the settings rail sits below the composition on
  narrow screens, and a sticky bottom bar (Back · Step n of 6 · Continue, becoming **Generate report**
  at Export) carries the user to the report. Full gate detail lives in Review (Step 5), not above the picker.
  Unlisted components can be added by CAS number alone — **Fetch details by CAS** fills the record from a
  seeded match or from PubChem (name optional; classes/groups still need confirmation).
- **Required-input tray.** A fixed, collapsible tray (state remembered) lists only active missing
  items, grouped by step, with plain labels and [Enter] jumps to the real field. In substance mode it
  shrinks because published data is CONFIRM.
- **Plain language.** Cannot proceed / Information missing / Allowed with controls / Ready, with the
  internal codes kept in tooltips, the audit PDF and the confidence record. Findings read
  title → what happens → what to do, with `ruleId · standard · basis` behind a Source disclosure.
- **Blocked screen.** One sentence naming the main blocker, **Fix these first** (max 3, inline inputs),
  **Then these** (collapsed), **What changed**, then full check detail behind a disclosure.
- **Export blockers.** The three reasons are listed separately (information missing, validation,
  legal SDS duty), each expandable with [Fix] jumps.
- **Matrix honesty.** Blend-only by default, per-rule `≥ 0.1 %` thresholds shown, and the standing note
  that no rule does not mean safe. Known-group pairs with no rule set `screeningOnly`/`noRulePairs`
  in the confidence record.
- **Form-adapted labels.** Density is Bulk density (kg/m³) for powder, Density (g/cm³) for solid and
  Relative density (water = 1) otherwise; pH gains "(aqueous solution)" for a solid aqueous product.
- **Editing safety.** Undo (8-second toast) for component removal/clearing, a header autosave indicator
  (`Saved · HH:MM` / `Saving…`), and a confirmation before a percentage edit invalidates an entered
  measured flash point. `S.blendException` is legacy state only and is no longer surfaced in the UI.

## 14-upgrade layer — compliance cockpit, structured tables, PDF front-matter

An additive layer (`assets/js/sds-dynamic-upgrades.js`, loaded after the
section builders) decorates every region/report path without touching any
gate: all new fields are AUTO/table, so the invariants stay
55/55 · 29/29 · 12/12 · validate 38 · rules 26 · groups 23 (plus
`upgradesAcceptance` 14/14 in `node scripts/verify.js`).

- **Compliance cockpit** (builder view): confidence score/grade, open-gap
  count, MAH summary, and four tools — **Gap register**, **Import supplier
  SDS**, **Label preview**, **MAH calculator**. Unverified values are never
  invented: they print as `no data — VERIFY` with a verification route and
  enter the §16 gap register.
- **§15** gains a destination-market legal register (India: BIS IS 17889,
  MSIHC 1989, Petroleum Rules/PESO, CMVR, HOWM, EPPR — never EU citations),
  per-component regulatory flags, a site-inventory/MAH screen (Seveso P5c
  q/Q for the EU; MSIHC Schedule 2/3 stays INDETERMINATE/GAP for India
  until thresholds are verified via India Code/DGFASLI), and a supplier
  diff (paste JSON or `key=value` lines; seeded SIAM 2017 reference when
  nothing is imported). Classification imports are always **DO NOT ACCEPT**.
- **§8** India-first OEL/DNEL/PNEC table · **§9** full 17-property mixture
  table · **§11/§12** endpoint tables · **§13** HOWM/EWC/RCRA waste tree ·
  **§14** all five transport modes (India road = CMVR, never ADR as
  governing text) · **§16** revision history, sign-off, as-of/next-review
  and the gap register.
- **PDF (clean SDS)**: page-1 contents + emergency quick card + QR document
  fingerprint, bookmarks for §§1–16, `/Lang` metadata, structured tables in
  place, and a closing label-preview page (Hindi rendered to canvas with
  the bundled Noto Sans Devanagari font, marked VERIFY). The audit PDF
  gains the same tables and bookmarks.
- The enamel demo now seeds site stock (25 t), revision history and
  as-of/next-review dates, and still exports in a few clicks when India is
  selected (hypothetical values — replace before real use).
