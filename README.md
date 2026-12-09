# SDS Schema Studio — Region-Aware GHS Safety Data Sheets

Single-file, browser-based tools for authoring **region-aware 16-section GHS Safety Data Sheets** for substances and mixtures across multiple legal regimes.

> **Core idea:** the 16 sections are the shared language. Subsections are each region's grammar. Values are its vocabulary.

---

## Open the tools

| Tool | Link | What it does |
|---|---|---|
| **Sections 1-16 · Chemicals & Mixtures** | **[Open SDS_Sections1-16_ChemicalsAndMixtures.html](SDS_Sections1-16_ChemicalsAndMixtures.html)** | 11 records (3 substances, 3 mixtures, 5 products) with per-region subsection schemas, source cards, comparison matrix, 2026 regulatory clock + export gate, H₂O₂ SCL ladder, incompatibility matrix and S26 validation rules. |
| **Sections 1-16 · Dynamic Mixture Engine** | **[Open SDS_Sections1-16_Dynamic.html](SDS_Sections1-16_Dynamic.html?v=2026x)** | Compose arbitrary blends from 14 seeded components including Water and MEK (or add custom Tier C). Exact, range, or US HCS 2024 trade-secret bands. Live GHS cascades through all 16 sections: SCL overrides, ATE additivity, H₂O₂ ladder, incompatibility matrix, packaging gate. 5 field states (AUTO/CONFIRM/REQUIRED/CONDITIONAL/OPTIONAL) with plain-language reasons. Section 1 trade name, product code and identified use follow the blend automatically, with manual overrides and Auto from blend. DYN1-22 + REQ validation gate, percentage-aware blend feasibility (NOT POSSIBLE labels, exceptional-protocol path), plus the A1 accuracy layer: legal SDS-required gate, substance-specific first aid, measured-flash-point block, Tier C quarantine, per-field provenance and the Compare & Explain delta view. Light and dark interface themes. Clean SDS PDF, voluntary information sheet + audit report export, each carrying the Electron mark. |
| **Design system** | [sds-theme.css](sds-theme.css) | Carbon / PatternFly / USWDS-inspired, light-first, responsive. |

### Reference documents

- [Chemical data audit](CHEMICAL_DATA_AUDIT_REPORT.md)
- [Labelling verification map](SDS_LABELLING_VERIFICATION_MAP.md)
- [Indian source links](INDIAN_LINKS_REVIEW_3_CHEMICALS.txt)
- [Design notes and provenance](DESIGN-NOTES.md)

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

In the **Dynamic Mixture Engine** the A1 layer is a separate module, `sds-dynamic-a1.js`, loaded after
the engine. It adds:

- Eight region packs that change citations, emergency route, language, OEL authority, waste system and the §15 block, but never clinical first-aid text, thresholds or H/P codes.
- Water and MEK component records marked Tier A, MEK's OELs quarantined as Tier C until explicitly confirmed.
- A measured-flash-point gate keyed to the composition signature: any composition change discards the measurement, and no flammable or transport class is derived from a component bound.
- The Compare & Explain view: component A alone / component B alone / resulting mixture across all 16 sections with `UNCHANGED`, `STRENGTHENED`, `WEAKENED`, `ADDED`, `REMOVED` and `PENDING INPUT` markers, a one-line rule or threshold reason and a live concentration slider.
- FIX1-FIX16 and acceptance A1-A5 rendered in Validation; the same checks are exposed as `D.a1FixRules()` and `D.a1AcceptanceTests()`.
- A **voluntary product information sheet** export that is visually distinct from an SDS. It omits classification, H/P codes, transport hazard and first-aid measures entirely and is the only export allowed while the legal gate is closed or pending. Clean and audit exports are both blocked until the gate clears; once it does, the clean SDS remains blocked until every DYN warning is acknowledged and every Tier C value is confirmed.

`README` note: the static and dynamic A1 implementations share the same clinical records and acceptance
criteria; the dynamic one keeps its own `D.a1Gate`, `D.a1Delta` and export enforcement.
