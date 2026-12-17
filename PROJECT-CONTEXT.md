# Project Context — SDS Schema Studio / Dynamic SDS Engine

> **Single source of truth for the project.**
> Last updated: **2026-12-16**
> Functional baseline: commit `a7298d9` — *Fix country protocols and SDS label inconsistencies*.
> Repository organization: commit `e26927e` — code under `assets/`, docs under `docs/`, evidence under `reference/`, legacy under `archive/`.
> This document was added during that file-organization pass.

---

## 1. What this project is

A **browser-based, no-build-step authoring environment for region-aware 16-section GHS Safety Data Sheets (SDS)** for substances and mixtures.

The core idea:

> The 16 sections are the shared language. Subsections are each region’s grammar. Values are its vocabulary.

There are two tools:

| Tool | Entry point | Purpose |
|---|---|---|
| **Static reference tool** | `SDS_Sections1-16_ChemicalsAndMixtures.html` | 11 reference records (3 substances, 3 mixtures, 5 products) with per-region schemas, source cards, comparison matrix, 2026 regulatory clock, export gate, H₂O₂ SCL ladder, incompatibility matrix and validation. |
| **Dynamic mixture engine** | `SDS_Sections1-16_Dynamic.html` | Compose arbitrary blends from 23 seeded components (or custom Tier C by CAS), derive all 16 sections live, pass the five-gate validity check, and export a clean SDS PDF. |

### What it is not

- **Not a legal SDS issuer.** Every output is marked *draft for competent-person review before issue*.
- **Not legal advice.** Always verify against the current official text and the competent authority.
- **Not a substitute for measured data.** Mixture flash point, pH, density, boiling point, glove breakthrough and similar measurements are never auto-filled.
- **Not a supplier SDS archive.** Reference PDFs are evidence/provenance, not product records.

---

## 2. Quick start

### Open locally

No build step. Open `index.html` directly in a browser, or serve the folder:

```bash
cd D:\electron
python -m http.server 8765
```

Then open:

- `http://localhost:8765/` — landing page
- `http://localhost:8765/SDS_Sections1-16_Dynamic.html` — dynamic engine
- `http://localhost:8765/SDS_Sections1-16_ChemicalsAndMixtures.html` — static reference tool

### Run the invariants

```bash
node scripts/verify.js
```

Expected:

```text
PASS runTests: "55/55"
PASS gateAcceptance: "29/29"
PASS a1Acceptance: "12/12"
PASS upgradesAcceptance: "14/14"
PASS validate(viableAe).passes: 38
PASS gateMatrix().ruleCount: 26
PASS GATE_RULES.length: 26
PASS GATE_GROUPS.length: 23
PASS selfRules (S01-S05, not in GATE_RULES): "S01,S02,S03,S04,S05"
INFO default verdict: undetermined (started=false)
INFO viable fixture verdict: viable
```

### Live site

- Landing: `https://nw0nk.github.io/electron/`
- Dynamic engine: `https://nw0nk.github.io/electron/SDS_Sections1-16_Dynamic.html`
- GitHub Pages rebuilds after a push. Hard-refresh once (`Ctrl+F5`) when JavaScript changes because the HTML pins cache-busting query strings.

---

## 3. Repository layout

```text
D:\electron\
├─ index.html                                  landing page
├─ SDS_Sections1-16_ChemicalsAndMixtures.html  static 11-record reference tool
├─ SDS_Sections1-16_Dynamic.html               dynamic mixture engine
├─ README.md                                   quick start
├─ PROJECT-CONTEXT.md                          this document
├─ .gitignore
│
├─ assets\
│  ├─ css\
│  │  ├─ sds-theme.css                         shared design system
│  │  └─ sds-dynamic.css                       dynamic engine layout
│  ├─ js\
│  │  ├─ sds-dynamic-data.js                   region packs, schemas, H/P texts, waste, transport
│  │  ├─ sds-dynamic-components.js             23 component records, CAS guard, OELs, coating library
│  │  ├─ sds-dynamic-engine.js                 classification/physical/label/validity bridge
│  │  ├─ sds-dynamic-a1.js                     A1 accuracy layer, region packs, first aid, delta
│  │  ├─ sds-dynamic-gate.js                   gates A–E, R01–R26, S01–S05, acceptance tests
│  │  ├─ sds-dynamic-sections1.js              sections 1–8
│  │  ├─ sds-dynamic-sections2.js              sections 9–16, transport, waste, §15
│  │  ├─ sds-dynamic-upgrades.js               14-upgrade layer (legal register, OEL/DNEL/PNEC, §9/§11/§12 tables, transport, waste, MAH, supplier diff, confidence/gaps)
│  │  ├─ sds-dynamic-ui.js                     builder, six-step spine, demo, export controls, SDSD_UI API
│  │  ├─ sds-dynamic-pdf.js                    jsPDF clean/audit/voluntary exports
│  │  └─ sds-dynamic-logo.js                   Electron mark as a data URI
│  ├─ vendor\
│  │  ├─ jspdf.umd.min.js
│  │  ├─ qrcode-generator.js                    QR fingerprint encoder (MIT)
│  │  ├─ tom-select.complete.min.js
│  │  └─ tom-select.min.css
│  ├─ fonts\
│  │  └─ NotoSansDevanagari-Regular.ttf         Hindi label rendering (OFL)
│  └─ img\
│     └─ electron.jpg                          Electron mark (source image)
│
├─ docs\
│  ├─ DESIGN-NOTES.md                          design provenance and historical decisions
│  ├─ RULE-INTAKE.md                           rule/fixture intake format
│  ├─ CHEMICAL_DATA_AUDIT_REPORT.md            chemical data audit
│  ├─ SDS_LABELLING_VERIFICATION_MAP.md        labelling verification map
│  ├─ INDIAN_LINKS_REVIEW_3_CHEMICALS.txt      Indian source links and review notes
│  ├─ PCLS_7th_Edition_Study_Notes.md          CPCB Pollution Control Law Series notes
│  └─ source\
│     ├─ CHEMICAL_DATA_AUDIT_REPORT.docx
│     ├─ SDS_LABELLING_VERIFICATION_MAP.docx
│     └─ Chemical_Website_Quick_Comparison_Section_7_Products_Services.docx
│
├─ reference\
│  ├─ supplier\
│  │  └─ [001_APT][EsmalteSIAMTN][3][en].PDF   supplier SIAM SDS, EU REACH, rev. 2017
│  ├─ substances\                              acetone, methanol, IPA, acids, NaOH, H₂O₂, etc.
│  ├─ tio2\                                    TiO₂ SDS set for CA/DE/IN/ES/UK/US/FR
│  ├─ regulatory\
│  │  └─ 7thEditionPollutionControlLawSeries2021.pdf
│  └─ coatings\
│     └─ MAC Color master Final.pdf
│
├─ generated\                                  exported PDFs (git-ignored)
│  ├─ SDS_Esmalte_SIAMTN_demo_india_2026-12-16.pdf
│  ├─ SDS_Esmalte_SIAMTN_demo_india_v2_2026-12-16.pdf
│  └─ SDS_Esmalte_SIAMTN_india_2026-12-16.pdf
│
├─ scripts\
│  └─ verify.js                                headless invariant harness
│
└─ archive\
   ├─ legacy\                                  old HTML tools, zip, engine-context-2026-12.md
   ├─ duplicates\                              Enamel MSDS.pdf (byte-identical duplicate)
   └─ personal\                                setup/personal files, old cloud notes, info.php
```

### Git and publication rules

- `*.pdf`, `*.zip`, `*.docx` and `archive/` are **git-ignored**.
- `generated/` PDFs are local artifacts; regenerate them rather than committing them.
- Source PDFs in `reference/` are evidence documents and stay local.
- `docs/source/*.docx` are local source documents; the Markdown versions are tracked.
- The three HTML entry points stay at the repository root so the live URLs remain stable.
- `assets/`, `docs/`, `reference/`, `scripts/` are safe to publish; `archive/` is not published.
- `reference/`, `generated/` and `docs/source/` each carry a small tracked `README.md` so the folder structure survives a clone even though the PDFs and DOCX files are ignored.

---

## 4. Module map

| Module | Responsibility |
|---|---|
| `assets/js/sds-dynamic-data.js` | Region overlays (`D.REGIONS`), section schemas (`D.SCHEMAS`), H/EUH/P statement texts, waste metadata (`D.WASTE`), transport metadata (`D.TRANSPORT`), common helpers. |
| `assets/js/sds-dynamic-components.js` | 23 seeded component records, CAS normalization/check digit, aliases, search, custom component factory, OEL lookup (`D.oelFor`), coating ingredients (1-butanol, butyl acetate, toluene, C.I. Acid Brown 355, Zenolide, distillate phenols). |
| `assets/js/sds-dynamic-engine.js` | `D.compute(S)`: composition, classification cascade, physical/flash/boiling logic, storage band, incompatibilities, label selection, H/P codes, validity bridge. |
| `assets/js/sds-dynamic-a1.js` | A1 accuracy layer: eight region packs, water/MEK reference records, substance-specific first aid, measured-flash-point enforcement, Tier C quarantine, Compare & Explain, FIX1–FIX16 and A1–A5 acceptance. |
| `assets/js/sds-dynamic-gate.js` | Five gates A–E, 23 reactive groups, fixed 26-rule group × group matrix R01–R26, self rules S01–S05, verdict precedence, confidence record, gate acceptance tests. |
| `assets/js/sds-dynamic-sections1.js` | Section builders §1–§8, Tier C OEL table, PPE text, storage fields, incompatibility mirror, label fields, composition balance. |
| `assets/js/sds-dynamic-sections2.js` | Section builders §9–§16, transport derivation, waste lookup, ecotoxic narrative, India §15 block, DYN validation and acceptance fixtures. |
| `assets/js/sds-dynamic-upgrades.js` | Additive 14-upgrade layer wrapping `D.buildSections`: §15 legal register, MSIHC/PESO/Seveso screening (thresholds VERIFY/GAP — never invented), India-first OEL/DNEL/PNEC table, per-component regulatory flags, full §9 table, §11/§12 endpoint tables, 5-mode transport table, HOWM/EWC/RCRA waste tree, revision/sign-off/as-of, supplier import/diff (classification row always DO NOT ACCEPT), multilingual label data, confidence score + gap register, compliance cockpit + 4 tool dialogs, `D.upgrades.acceptance()` (14 tests). All added fields are AUTO/table so validation counts are unchanged. |
| `assets/js/sds-dynamic-ui.js` | State store, six-step builder, region/product/form controls, component picker, demo prefill, required-input tray, export buttons, theme. |
| `assets/js/sds-dynamic-pdf.js` | Clean SDS PDF, voluntary information sheet, audit report; jsPDF drawing helpers. |
| `assets/js/sds-dynamic-logo.js` | Electron mark embedded as a data URI so offline and GitHub Pages exports match. |

### Load order in the dynamic page

```text
sds-dynamic-data.js
sds-dynamic-components.js
sds-dynamic-engine.js
sds-dynamic-a1.js
sds-dynamic-gate.js
sds-dynamic-sections1.js
sds-dynamic-sections2.js
sds-dynamic-upgrades.js
sds-dynamic-ui.js
sds-dynamic-logo.js
sds-dynamic-pdf.js
```

The order matters: the engine builds on the data/components; A1 adds records and region packs; the gate wraps the validity model; sections consume the finished `M`; the UI and PDF consume the sections.

### Core data flow

```text
UI state S
   │
   ├─ D.compute(S) → model M
   │     ├─ composition and balance
   │     ├─ classification and H/P codes
   │     ├─ physical/flash/boiling
   │     ├─ storage/incompatibility
   │     ├─ validity gate M.validity
   │     └─ label selection
   │
   ├─ D.buildSections(M) → section models for §1–§16
   │
   └─ UI / PDF export
         └─ only when D.validityExportAllowed(M).allowed
```

---

## 5. Data model and invariants

### Composition

- Exact percentages, ranges (`lo`/`hi`), or US HCS 2024 trade-secret bands.
- The sum check must close to `100 ± 0.5 %`; an unknown balance blocks export (DYN1).
- A declared organic balance is flagged; if it represents an undisclosed resin/binder, replace it with the real component before issue.
- A mixture is not a CAS substance. The enamel demo is an approximation.

### Component tiers

| Tier | Meaning | Examples |
|---|---|---|
| **A** | Verified supplier SDS / harmonised entry / measured value | Water, MEK, SIAM supplier data |
| **B** | Established public data, to verify | Most seeded solvents |
| **C** | User-supplied or unverified | Custom components, quarantined OELs |

- Tier C values are never silently promoted.
- A custom component with no declared reactive group forces `UNDETERMINED`.
- Undeclared reactive groups read “no data”, never “inert”.

### Validity gates

| Gate | Question | Typical evidence |
|---|---|---|
| **A** | Is the reactive chemistry safe as a group combination? | 23 reactive groups, fixed R01–R26 matrix |
| **B** | Is the physical mixture one product? | miscibility, phase/dispersion, density, vapour pressure, stabilisers |
| **C** | Can it be stored and packaged? | temperature band, ambient range, packaging, atmosphere, venting |
| **D** | Is the mandatory data present and lawful? | identity, UFI/emergency, §7.3 uses, glove breakthrough, §9 pH/density/boiling, §13.1 waste, §16 revision/preparer, measured flash + method, Tier C confirmation |
| **E** | Does the composition account? | Σ percentages, range bounds, declared balance, trade-secret bands |

Verdict precedence:

```text
BLOCKED > UNDETERMINED > CONDITIONAL > VIABLE
```

**UNDETERMINED is never treated as viable.** While the verdict is BLOCKED or UNDETERMINED, authored SDS sections, clean/audit PDFs and SDS text are locked. The builder and inline gate inputs stay available; Compare & Explain stays reachable read-only.

### Hard invariants

These must stay green after every change:

```text
SDSD.runTests()                         55/55
SDSD.gateAcceptance()                   29/29
SDSD.a1Acceptance()                     12/12
SDSD.validate(compute(viableAe())).passes  38
SDSD.gateMatrix().ruleCount             26
SDSD.GATE_RULES.length                  26
SDSD.GATE_GROUPS.length                 23
SDSD.gateMatrix().selfRules             S01,S02,S03,S04,S05
```

Rules for changing the engine:

1. **Never weaken a gate** to make a fixture pass.
2. **UNDETERMINED always hard-blocks** export and authored SDS text.
3. **Never auto-fill mixture measurements** (flash, pH, density, boiling point, glove breakthrough).
4. **No SDS text or PDF** unless `D.validityExportAllowed(M).allowed`.
5. **Keep existing test IDs**; append new IDs only.
6. **Do not add back EU-only citations** to an India SDS. Match the depth, not the jurisdiction.
7. If a rule count or schema count changes, update this document and the acceptance harness deliberately.

### Field states

| State | Meaning |
|---|---|
| `AUTO` | Engine-derived and locked. |
| `CONFIRM` | Engine proposes; a competent person must confirm. |
| `REQUIRED` | Must be supplied before export. |
| `CONDITIONAL` | Required only when the named condition applies. |
| `OPTIONAL` | Helpful but not blocking. |

---

## 6. Regions and country protocols

### Region schema counts

| Region key | Region | Leaf fields |
|---|---|---:|
| `global` | Global / GHS baseline | 54 |
| `india` | India | 58 |
| `uk` | United Kingdom (GB) | 50 |
| `fr` | France | 57 |
| `de` | Germany | 57 |
| `es` | Spain | 57 |
| `us` | USA | 53 |
| `ca` | Canada | 48 |

### Region order

```text
global, india, uk, fr, de, es, us, ca
```

### Country-protocol overlays

Sections 7, 13, 14 and 15 follow the selected region, not a fixed EU template.

| Region | Format / legal basis | Storage (§7) | Road transport (§14) | Waste (§13) | Emergency (§1.4) |
|---|---|---|---|---|---|
| **India** | BIS IS 17889:2022; MSIHC 1989 | Petroleum Rules 2002 / PESO; Factories Act; state fire authority | CMVR 1989 / UN Model Regulations; UN 1263 PAINT | HOWM Rules 2016 / CPCB; EWC cross-reference only | AIIMS poison centre + supplier 24 h |
| **Germany** | EU 2020/878 | TRGS 510 / BetrSichV | ADR / RID / ADN | AVV / KrWG / AwSV | Giftnotruf |
| **France** | EU 2020/878 | National storage rules + fire authority | ADR / RID / ADN | EWC / Code de l’environnement | ORFILA |
| **Spain** | EU 2020/878 | APQ | ADR / RID / ADN | EWC / Ley 7/2022 | 112 |
| **United Kingdom** | UK REACH | DSEAR 2002 / HSG51 | ADR / RID / IMDG / IATA | Environmental Protection Act 1990 / EWC | 999 / NHS 111 |
| **USA** | OSHA HCS 2024 | NFPA 30 / 29 CFR 1910.106 | 49 CFR | RCRA | CHEMTREC |
| **Canada** | WHMIS 2015 | National Fire Code / provincial fire code | TDG | Provincial rules / TDG | CANUTEC |

### Country-specific implementation rules

- **TRGS 510 classes are printed only for Germany.** Every other region prints its own storage regime.
- **ADR tunnel codes, special provisions and limited quantities** are printed only for EU/UK/global road mode.
- **India, USA and Canada** print their own road regime:
  - India: `CMVR 1989 / UN Model Regulations`
  - USA: `49 CFR 173.150 limited quantity`
  - Canada: `TDG limited quantity`
- **Waste lookup is keyed by `schemaKey`**, not by `M.region`:
  - `in`, `eu`, `uk`, `us`, `ca`, `global`.
- **India waste** uses HOWM Rules 2016 / CPCB categories; EU EWC is a cross-reference only.
- **Prop 65** appears only for US/Canada.
- **Seveso** listing appears only for EU/UK.
- **EU/GB regulatory block** is inactive for India; **US/Canada blocks** are inactive for non-US/CA regions.
- **Emergency contacts** are region-specific.
- **DGSA** is a European concept; India text says “DGSA or the national dangerous-goods authority”.

### India-specific legal basis in the generated report

The current India report cites:

- **BIS IS 17889:2022** — voluntary 16-section SDS format.
- **MSIHC Rules 1989** — Manufacture, Storage and Import of Hazardous Chemical Rules; Schedule 9 cross-reference and Schedule 1/2/3 threshold logic.
- **Petroleum Rules 2002 / PESO** — flammable-liquid storage licensing above the scheduled quantity.
- **CMVR 1989** — road transport of dangerous goods.
- **HOWM Rules 2016 / CPCB** — hazardous and other waste management.
- **Chemical Accidents (EPPR) Rules 1996** — MAH installation emergency planning.
- **OSH and WC Code 2020** — occupational safety, health and working conditions.
- **Factories Act 1948** — hazardous processes, permissible exposure limits, safety committee (mentioned in §7; not yet a full §15 block).
- **AIIMS National Poisons Information Centre** — emergency route (verify the number before issue).

### Important legal nuance

SIAM’s SDS is an **EU REACH/CLP** document. Its §15 cites REACH 1907/2006, 2015/830, CLP 1272/2008, Seveso, VOC 2004/42/EC and many other EU instruments. **Those citations do not belong in an India SDS.** The Indian equivalents are MSIHC, PESO/Petroleum Rules, CMVR, HOWM, EPPR and the Factories Act. The goal is to match SIAM’s **structure and specificity**, not its jurisdiction.

---

## 7. Labels and statements

- H and P texts live in `assets/js/sds-dynamic-data.js`.
- The label selection is priority-based:
  - prevention → response → storage → disposal.
  - **P301+P310 must always be paired with P331** when an aspiration hazard is present. Inducing vomiting after an Asp. Tox. 1 product can be fatal.
- The normal label subset is up to **9** safety-critical statements. Small packs (≤ 0.125 L) in FR/DE/ES use a reduced 4-statement label.
- The full derived P set is printed in §16.
- The label includes pictograms, signal word, H/EUH codes and the component names.
- The enamel demo label includes P331 and the H304/H340/H361d texts.

---

## 8. The enamel demo

### What it is

A fully prefilled, **hypothetical** India demo for a solvent-borne enamel. It lets a user see the whole workflow and export a clean PDF in a few clicks.

### Prefilled scenario

| Item | Demo value |
|---|---|
| Trade name | `Esmalte SIAMTN (demo)` |
| Product code | `ESM-SIAMTN-DEMO-2026` |
| Composition | 1-butanol 35 %, butyl acetate 15 %, C.I. Acid Brown 355 12 %, Zenolide 12 %, toluene 15 %, distillate phenols 5 %, organic balance 6 % |
| Flash point | 22 °C, closed cup (ASTM D93) |
| Initial boiling point | 141 °C |
| Density | 0.991 g/cm³ at 20 °C |
| Appearance | Beige liquid; characteristic odour |
| Fire media | ABC powder, foam or CO₂; water spray only to cool containers |
| Glove | Nitrile rubber, breakthrough > 480 min, 0.11 mm, EN 374 |
| Importer/distributor | Electron, Mumbai, India |
| Manufacturer | SIAM — Soluciones Informáticas Ambientales, Logroño, Spain |
| Emergency | AIIMS +91 11 2658 9391 (verify); supplier +351 808 250 143 |
| Uses | Paints and varnishes; adhesive; professional/industrial only |
| Waste | HOWM Rules 2016 Schedule 1; EWC 08 01 11* as cross-reference |
| Transport | UN 1263 PAINT, class 3, PG II, CMVR 1989 |

> **All demo values are hypothetical.** Replace the resin/binder, measured values, supplier details and OELs before any real submission.

### Export workflow

1. Open `SDS_Sections1-16_Dynamic.html`.
2. Select **India**.
3. Load the **Esmalte SIAMTN** demo.
4. Click **Export clean SDS PDF**.
5. The PDF downloads; copy it to `generated/`.

Current output:

```text
generated/SDS_Esmalte_SIAMTN_demo_india_v2_2026-12-16.pdf
```

8 pages, ~39.6 KB. The report carries the current country-protocol fixes and the “hypothetical demo” markers.

### Supplier comparison verdict

- `reference/supplier/[001_APT][EsmalteSIAMTN][3][en].PDF` is the supplier SIAM SDS: 14 pages, EU REACH 1907/2006 + 2015/830, rev. 16/02/2017 v3.
- `generated/SDS_Esmalte_SIAMTN_india_2026-12-16.pdf` is the earlier generated India report.
- `archive/duplicates/Enamel MSDS.pdf` is **byte-identical** to that generated report (SHA256 `A8ABF9…E44B`), not a second supplier SDS.
- **Verdict:** the supplier SDS is the more reliable **product-data source**; the generated India SDS is the more relevant **India document** after correction. Neither is sufficient alone.

### Corrected inconsistencies in the generated report

- Missing H304/H340/H361d texts → added.
- Missing P331; P301+P310 without P331 → paired.
- IBP 110.6 °C estimate vs 141 °C measured → measured value used.
- Tier C text said “MEK values” → names the actual toluene OEL and confirmation state.
- EU EWC as India waste code → HOWM/CPCB, EWC cross-reference.
- UN 1993 N.O.S. → UN 1263 PAINT.
- ADR tunnel/special provisions in India → CMVR road mode.
- TRGS 510 storage class in India → Germany only.
- Dust masks for a liquid paint → removed.
- “Corrosive contact” narrative without Skin Corr. → hazard-driven §11 symptoms.
- No aquatic component explanation → Acid Brown/Zenolide cut-off arithmetic.
- Prop 65 in India → US/Canada only.
- CMSR meta text → MSIHC/BIS/PESO/EPPR/HOWM/CMVR text.
- 6 % organic balance hiding the binder → flagged.
- Label heading “(≤6)” with 9 statements → heading corrected.

---

## 9. Data sources and provenance

### Supplier SDS

```text
reference/supplier/[001_APT][EsmalteSIAMTN][3][en].PDF
```

- 14 pages.
- EU REACH 1907/2006 + 2015/830.
- Revised 16/02/2017, version 3.
- Key data: UN 1263 PAINT, class 3, PG II, tunnel D/E, special provisions 163/367/640D/650, LQ 5 L, EWC 08 01 11*, VOC 626.26 g/L (63.2 %), flash 22 °C, BP 141 °C, density 0.991.

### Reference PDFs

- `reference/substances/` — acetone, methanol, IPA, hydrochloric acid, hydrogen peroxide, sodium hydroxide, sulphuric acid, etc.
- `reference/tio2/` — Canada, Germany, India, France, Spain, UK, USA TiO₂ SDS set.
- `reference/regulatory/` — CPCB Pollution Control Law Series, 7th edition.
- `reference/coatings/` — MAC Color master reference.

### Documentation

- `docs/DESIGN-NOTES.md` — design provenance and historical decisions.
- `docs/RULE-INTAKE.md` — how to submit a rule/fixture.
- `docs/CHEMICAL_DATA_AUDIT_REPORT.md` — chemical data audit.
- `docs/SDS_LABELLING_VERIFICATION_MAP.md` — labelling verification map.
- `docs/INDIAN_LINKS_REVIEW_3_CHEMICALS.txt` — Indian source links and review notes.
- `docs/PCLS_7th_Edition_Study_Notes.md` — CPCB law series study notes.

### Provenance model

Each field can expose:

- source name,
- exact locator (section/page),
- tier A/B/C,
- access or revision date,
- plain-language rule plus formula,
- source kind (GHS/CLP rule, harmonised entry, supplier SDS, national authority, safety card, measured value).

Tier C values remain quarantined until explicitly confirmed.

---

## 10. Current status

### Completed

- Region-aware §7/§13/§14/§15 overlays for India, Germany, France, Spain, UK, USA and Canada.
- Country-specific storage, transport and waste text.
- India legal basis and AIIMS emergency route.
- H304/H340/H361d and P331 texts.
- P301+P310/P331 pairing; label subset up to 9.
- Measured IBP from §9 narrative; “measured mixture value” label.
- Tier C text names the actual OEL and confirmation state.
- Hazard-driven §11 symptoms.
- Ecotoxic component summary.
- Region-gated Prop 65 and Seveso.
- UN 1263 PAINT for coatings.
- India CMVR road mode; ADR references only for EU/UK/global.
- TRGS 510 only for Germany.
- Enamel demo complete prefill and two-click export.
- File organization into `assets/`, `docs/`, `reference/`, `archive/`.
- Invariants: 55/55, 29/29, 12/12, 38, 26, 23.
- 14-upgrade layer (`sds-dynamic-upgrades.js`): region-bound legal register (§15), MSIHC/PESO/Seveso screening with VERIFY/GAP thresholds, India-first OEL/DNEL/PNEC table (§8), per-component regulatory flags (§15), full §9 property table, §11/§12 endpoint tables, 5-mode transport table (§14, CMVR for India road), HOWM/EWC/RCRA waste decision tree (§13), revision history/sign-off/as-of/next-review (§16), supplier SDS import/diff (§15, seeded SIAM 2017 reference; classification always DO NOT ACCEPT), multilingual label preview (§2 + PDF label page, Hindi canvas draft marked VERIFY), PDF bookmarks/TOC/emergency quick card/QR fingerprint/language metadata, MAH calculator (cockpit dialog), confidence score + gap register (cockpit + §16). Clean India enamel PDF regenerated: 15 pages, 18 bookmarks (v3 in `generated/`, git-ignored).

### Known gaps

1. **Exact Indian OELs** for 1-butanol, butyl acetate, Acid Brown 355, Zenolide and distillate phenols still read “Verify — national OEL”. Toluene has EU IOELV/ACGIH references. India has no single statutory OEL table in IS 17889; confirm with DGFASLI/state factory inspectorate.
2. **MSIHC/PESO quantity thresholds** are cited by instrument, but the site-specific scheduled quantity is not populated.
3. **HOWM Schedule 1 category** still needs confirmation with the SPCB.
4. **French/German/Spanish body text** is not translated; only labels/overlays change.
5. **No Portuguese (`pt`) region** exists.
6. **Resin/binder** is represented by the 6 % organic balance; replace with the actual binder CAS for a real submission.
7. **Supplier SDS is from 2017**; re-verify classification and OELs against current sources.
8. **§15 legal register / DNEL-PNEC / full §9 / multi-modal transport / supplier diff now exist** (upgrade layer) but their unverified cells are explicitly VERIFY/GAP and gap-registered: Indian OELs, DNEL/PNEC values, MSIHC Schedule 2/3 thresholds, HOWM category confirmation, DGSA mode references (EmS/IATA/ADN), ecotox/PBT endpoints and Hindi label proof still need the named authority/supplier evidence.
9. **FR/DE/ES body translation** and certified Hindi translation remain open (label drafts only, marked VERIFY).

### Roadmap

**Phase 1 — regulatory depth**

- Structured India legal register in §15.
- MSIHC/PESO threshold engine and deadlines.
- Missing Indian instruments: Environment (Protection) Act 1986, Air Act 1981, Water Act 1974, Public Liability Insurance Act 1991, Disaster Management Act 2005, Motor Vehicles Act 1988, Factories Act 1948 in §15, state fire rules.
- OEL/DNEL/PNEC reference table.
- Revision history, sign-off, next review date, regulatory as-of date.
- Per-component regulatory flags.
- PDF bookmarks and label preview.

**Phase 2 — data completeness**

- Full §9 physical table.
- Expanded §11/§12 endpoint tables.
- Multi-modal transport table.
- Waste decision tree.
- Supplier SDS import/diff.
- Hindi/English labels; FR/DE/ES body text.

**Phase 3 — differentiators**

- Regulatory change watch.
- MAH/Seveso inventory calculator.
- QR verification and emergency quick card.
- Digital signature/audit trail.
- API/JSON export.

---

## 11. Maintenance guide

### Add a component

1. Edit `assets/js/sds-dynamic-components.js`, array `C`.
2. Include: `id`, `name`, `cas`, `ec`, `index`, `formula`, `mw`, `form`, `flash`, `bp`, `density`, `storeMin`, `storeMax`, `freeze`, `decomp`, `classes`, `scl`, `ate`, `ateRef`, `euH`, `aquatic`, `iarc`, `prop65`, `sara`, `reach`, `seveso`, `tier`, `source`, `oel`, `un`, `storageClass`, `ppe`, reactive groups and miscibility fields.
3. Verify the CAS check digit and the name/EC/Index match.
4. Run `node scripts/verify.js`.

### Add a region

1. Add a region object to `D.REGIONS` in `assets/js/sds-dynamic-data.js`.
2. Add a schema to `D.SCHEMAS` keyed by `schemaKey`.
3. Add the key to `D.REGION_ORDER`.
4. Add the region pack in `assets/js/sds-dynamic-a1.js` if it affects first aid/citations.
5. Update `D.oelFor` mapping in `assets/js/sds-dynamic-components.js`.
6. Update waste/transport overlays.
7. Update tests and this document.

### Add a gate rule

1. Add the rule in `assets/js/sds-dynamic-gate.js`.
2. Keep existing rule IDs stable; append new ones.
3. Update `GATE_RULES.length`, `gateMatrix().ruleCount` and the acceptance tests **deliberately**.
4. Do not weaken an existing rule to make a fixture pass.
5. Document the rule in `docs/RULE-INTAKE.md` and this file.

### Add a section field

1. Add a `field({...})` entry in `assets/js/sds-dynamic-sections1.js` (sections 1–8) or `sds-dynamic-sections2.js` (sections 9–16).
2. Set `id`, `label`, `state`, `type`, `value`, `reason`, `source`, `derives`, `feeds` and `active`.
3. Keep existing field IDs stable; append new ones.
4. Run the tests and regenerate the demo PDF.

### Update cache busters

The dynamic HTML pins versions:

```text
assets/js/*.js?v=2026aw
assets/css/sds-theme.css?v=2026c
assets/css/sds-dynamic.css?v=2026u
assets/js/sds-dynamic-logo.js?v=2026x
assets/js/sds-dynamic-pdf.js?v=2026y
```

When you change JavaScript, bump the eight engine/UI scripts together (data, components, engine, a1, gate, sections1, sections2, ui). Bump the logo/PDF versions only when those files change. Then hard-refresh (`Ctrl+F5`).

### Regenerate the enamel demo PDF

1. Start `python -m http.server 8765`.
2. Open `http://127.0.0.1:8765/SDS_Sections1-16_Dynamic.html`.
3. Clear local storage if the state is stale.
4. Select **India**.
5. Load the **Esmalte SIAMTN** demo.
6. Click **Export clean SDS PDF**.
7. Copy the download from the browser’s file list into `generated/`.

### Run tests and commit

```bash
node scripts/verify.js
git diff --check
git status
git add --all
git commit -m "Describe the change"
git push origin main
```

GitHub Pages rebuilds from `main`. Hard-refresh the live page after the rebuild.

---

## 12. Glossary

| Term | Meaning |
|---|---|
| **SDS** | Safety Data Sheet. |
| **GHS** | Globally Harmonized System of Classification and Labelling of Chemicals. |
| **CLP** | EU Classification, Labelling and Packaging Regulation (EC) 1272/2008. |
| **REACH** | EU Regulation (EC) 1907/2006 on chemicals. |
| **BIS IS 17889:2022** | Indian standard for the 16-section SDS format. |
| **MSIHC** | Manufacture, Storage and Import of Hazardous Chemical Rules, 1989 (India). |
| **PESO** | Petroleum and Explosives Safety Organisation (India). |
| **HOWM** | Hazardous and Other Wastes (Management and Transboundary Movement) Rules, 2016 (India). |
| **CMVR** | Central Motor Vehicles Rules, 1989 (India). |
| **EPPR** | Chemical Accidents (Emergency Planning, Preparedness and Response) Rules, 1996 (India). |
| **OEL** | Occupational Exposure Limit. |
| **DNEL** | Derived No-Effect Level. |
| **PNEC** | Predicted No-Effect Concentration. |
| **ATE** | Acute Toxicity Estimate. |
| **SCL** | Specific Concentration Limit. |
| **STOT** | Specific Target Organ Toxicity. |
| **CMR** | Carcinogenic, Mutagenic or toxic to Reproduction. |
| **PBT / vPvB** | Persistent, Bioaccumulative and Toxic / very Persistent and very Bioaccumulative. |
| **LQ** | Limited Quantity. |
| **PG** | Packing Group. |
| **ADR** | European Agreement concerning the International Carriage of Dangerous Goods by Road. |
| **RID** | Regulations concerning the International Carriage of Dangerous Goods by Rail. |
| **ADN** | European Agreement concerning the International Carriage of Dangerous Goods by Inland Waterways. |
| **IMDG** | International Maritime Dangerous Goods Code. |
| **IATA** | International Air Transport Association dangerous-goods rules. |
| **TDG** | Canadian Transportation of Dangerous Goods Regulations. |
| **MAH** | Major Accident Hazard installation. |
| **UFI** | Unique Formula Identifier (EU). |
| **PCN** | Poison Centre Notification (EU). |
| **DGSA** | Dangerous Goods Safety Adviser (EU). |

---

## 13. Change log

| Date | Change |
|---|---|
| **2026-12-16** | Country-protocol fixes (`a7298d9`): H304/H340/H361d, P331 pairing, measured IBP, Tier C OEL text, HOWM waste, UN 1263 PAINT, CMVR road mode, TRGS 510 Germany-only, India §15, region-gated Prop 65/Seveso, hazard-driven §11, ecotoxic summary, enamel demo prefill. |
| **2026-12-16** | File organization: code to `assets/`, docs to `docs/`, PDFs to `reference/`, legacy to `archive/`; paths updated; static tool's double-encoded UTF-8 repaired; tracked folder READMEs added; `PROJECT-CONTEXT.md` added. |
| **2026-12-16** | Enamel demo complete hypothetical scenario (`a75b681`). |
| **2026-12-17** | Accuracy Patch A3 (close the loop): FAIL-status gaps now hard-block export (rule A3-01) unless acknowledged by a named competent person with recorded rationale (assess downgrades acknowledged FAIL → VERIFY); cross-section contradiction pass (X-01 glove, X-02 media, X-03 codes, X-04 §2.3/§12.5 alignment incl. new §2.3 row, X-05 §10.3/§10.5, X-06 storage band, X-07 PG, X-08 ecotox placement, X-09 acute WoE); self-claim pass CLAIM-01…07 (verbatim ranges, §16 range arithmetic, measured-flash origin, 24 h scope, false “no data”, hypothetical-on-supplier, §9 count); TOKEN-01 substance test for controlledArrangement/waste code + placeholder sign-off as FAIL gap with issued=false; ingestion completed (SIAM §9 not-applicable properties, Henry constants, population DNELs); render integrity (quick-card word-boundary ellipsis, §10 matrix sentence once, zero mojibake, §2.3 row renders); confidence rescored with printed breakdown — enamel India demo **81/100 (B), 3 blocking gaps, 0 unacknowledged FAIL, issuable**, clean PDF 18 pp. Invariants: 55/55, 29/29, 12/12, upgrades 38/38, validate 38, rules 26, groups 23. Cache-busters `20261217g`. |
| **2026-12-17** | Full PDF audit + Accuracy Patch A2 completion: fixed `field()` factories in sections1/2 discarding `table` (the root cause of §3.2/§8.1/§8.4/§11.1/§12/§16 tables rendering as text); supplier extraction layer (`sds-dynamic-supplier.js`, SIAM v3 rev 16/02/2017 ingested on demand by the enamel demo — never globally); §9 supplier values (viscosity 2.18 cSt, VP 1268 Pa, autoignition 343 °C), §8 DNEL/PNEC/IOELV, §12 ecotox/persistence/bioaccumulation, §14 SP/tunnel/EmS, §13 EWC+HP codes, VOC 626.26 vs 300 g/L comparison, supplier ranges in §3.2 with user-declared formulation points, dangerous glove-breakthrough claim removed (ACC-GLOVE), flash provenance (supplier-declared), emergency “hours not stated”, jurisdiction quarantine (TRGS labelled cross-reference only on India SDS), clean-PDF de-duplication (one systematic table per subsection), SIAM-style subsection headings (full-width bold), PPE pictogram strip, Hindi canvas word-wrap (no truncation/mojibake), title/company-header overlap fixed, label page before closing page with dynamic version. Enamel India demo now exports CONDITIONAL (allowed); confidence 49/100 with only genuine gaps. Invariants: 55/55, 29/29, 12/12, upgrades 32/32, validate 38, rules 26, groups 23. Cache-busters bumped to `20261217d`. |
| **2026-12-16** | Page header now prints the governing regulation citation on every PDF page ("According to BIS IS 17889:2022; MSIHC Rules, 1989; ..." for India; region-gated for EU/UK/US/CA/global), mirroring the supplier SDS "According to ..." header, so rules and regulations are visible on the generated PDF itself, not only in Section 15. |
| **2026-12-16** | 14-upgrade layer: `sds-dynamic-upgrades.js` (legal register, threshold screening, OEL/DNEL/PNEC, §9/§11/§12 tables, transport modes, waste tree, revision/sign-off, supplier diff, labels, confidence/gaps) + cockpit dialogs; PDF bookmarks/TOC/emergency card/QR/language/label page; vendored QR encoder + Devanagari font; invariants unchanged (55/55, 29/29, 12/12, 38, 26, 23) plus `upgradesAcceptance` 14/14. |
| **2026-12-11** | Tier C OEL confirm buttons name the actual component (`4ca05ec`). |
| **2026-12-09** | Asp. Tox., Muta. 1B, Repr. 2, STOT RE 2 and STOT SE 3 (resp) modelled (`6fe370d`). |
| **2026-12-09** | Coating library: enamel ingredients, persistent component editor, unmodelled-hazard block (`cf6ba44`). |

---

## 14. Final note

The project is deliberately conservative:

- It refuses to invent measurements.
- It refuses to classify an unknown as inert.
- It refuses to export an SDS while the gate is blocked or undetermined.
- It keeps every country’s legal regime separate.

That is the difference between a **document generator** and an **authoring system**. Keep the gates strong, keep the provenance visible, and keep the country packs honest.
