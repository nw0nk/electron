# SDS Schema Studio — Region-Aware GHS Safety Data Sheets

Single-file, browser-based tools for authoring **region-aware 16-section GHS Safety Data Sheets** for substances and mixtures across multiple legal regimes.

> **Core idea:** the 16 sections are the shared language. Subsections are each region's grammar. Values are its vocabulary.

---

## Open the tools

| Tool | Link | What it does |
|---|---|---|
| **Sections 1-16 · Chemicals & Mixtures** | **[Open SDS_Sections1-16_ChemicalsAndMixtures.html](SDS_Sections1-16_ChemicalsAndMixtures.html)** | 11 records (3 substances, 3 mixtures, 5 products) with per-region subsection schemas, source cards, comparison matrix, 2026 regulatory clock + export gate, H₂O₂ SCL ladder, incompatibility matrix and S26 validation rules. |
| **Sections 1-16 · Dynamic Mixture Engine** | **[Open SDS_Sections1-16_Dynamic.html](SDS_Sections1-16_Dynamic.html?v=2026q)** | Compose arbitrary blends from 12 seeded components (or add custom Tier C). Exact, range, or US HCS 2024 trade-secret bands. Live GHS cascades through all 16 sections: SCL overrides, ATE additivity, H₂O₂ ladder, incompatibility matrix, packaging gate. 5 field states (AUTO/CONFIRM/REQUIRED/CONDITIONAL/OPTIONAL) with plain-language reasons. Section 1 trade name, product code and identified use follow the blend automatically, with manual overrides and Auto from blend. DYN1-22 + REQ validation gate, including percentage-aware blend feasibility (NOT POSSIBLE labels, exceptional-protocol path). Light and dark interface themes. Clean SDS PDF + audit report export. |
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
