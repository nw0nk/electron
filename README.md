# SDS Schema Studio — Region-Aware GHS Safety Data Sheets

Single-file, browser-based tools for authoring **region-aware 16-section GHS Safety Data Sheets** for substances and mixtures across multiple legal regimes.

> **Core idea:** the 16 sections are the shared language. Subsections are each region's grammar. Values are its vocabulary.

## Tools in this repository

| File | Description |
|---|---|
| `SDS_Sections1-16_ChemicalsAndMixtures.html` | **Main tool.** 11 records (3 substances, 3 mixtures, 5 products) with per-region subsection schemas, source cards, comparison matrix, 2026 regulatory clock + export gate, H₂O₂ SCL ladder, cross-chemical incompatibility matrix and S26 validation rules. |
| `SDS_Schema_Studio.html` | Schema Studio: dark "lab" UI with Author, Schema diff, Compliance and Export views. |
| `sds-theme.css` | Design system used by the main tool (Carbon / PatternFly / USWDS-inspired, light-first, responsive). |

## Reference documents

- `CHEMICAL_DATA_AUDIT_REPORT.md` — chemical data audit.
- `SDS_LABELLING_VERIFICATION_MAP.md` — labelling verification map.
- `INDIAN_LINKS_REVIEW_3_CHEMICALS.txt` — Indian source links.
- `DESIGN-NOTES.md` — design provenance, borrowed patterns and licences.

## Regions supported

Global (GHS baseline) · India (IS 17889 / MSIHC) · United Kingdom (GB) · France (EU 2020/878) · USA (OSHA HCS) · Germany (EU + TRGS) · Spain (EU + INSST) · Canada (WHMIS 2015).

Each region has its own subsection schema, e.g.:

| Region | Schema |
|---|---|
| France / Germany / Spain | EU REACH Annex II as amended by Reg. (EU) 2020/878 |
| United Kingdom (GB) | UK REACH Annex II, 2015/830-style (2020/878 not adopted) |
| USA | OSHA HazCom 29 CFR 1910.1200 Appendix D |
| Canada | WHMIS 2015 — HPR SOR/2015-17 as amended by SOR/2022-272 |
| India | BIS IS 17889:2022 + MSIHC 1989 Schedule 9 cross-reference |

## Deployed

GitHub Pages: **https://nw0nk.github.io/electron/**

## How to open locally

No build step. Open any `.html` file directly in a modern browser, or serve the folder:

```bash
python -m http.server 8765
# then visit http://localhost:8765/SDS_Sections1-16_ChemicalsAndMixtures.html
```

## Notes

- Source PDFs (audited SDSs and the CPCB law series) are intentionally **not** committed (see `.gitignore`).
- The tools are study/authoring aids, not legal advice. Always verify against the current official text.
