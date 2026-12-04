# SDS Schema Studio — Region-Aware GHS Safety Data Sheets

A set of single-file, browser-based tools for authoring **region-aware 16-section GHS Safety Data Sheets** for three chemicals (Melamine, Titanium dioxide, Butyl acrylate) across multiple legal regimes.

> **Core idea:** the 16 sections are the shared language. Subsections are each region's grammar. Values are its vocabulary.

## Tools in this repository

| File | Description |
|---|---|
| `SDS_Schema_Studio.html` | **Main tool.** Dark "lab" UI with Author, Schema diff, Compliance and Export views. Schema-driven subsections per region, live compliance rules, region-aware export. |
| `SDS_Sections1-16_ThreeChemicals.html` | Earlier region-aware tool (Global / India / UK / France / USA / Germany / Spain / Canada) with source cards and comparison matrix. |
| `sds-theme.css` | Stylesheet used by `SDS_Sections1-16_ThreeChemicals.html`. |
| `SDS_Sections1-8_ThreeChemicals.html` | Legacy single-file tool. |
| `SDS_Sections1-8_TitaniumDioxide.html` | Legacy single-chemical tool. |
| `Section4_FirstAid_TitaniumDioxide.html` | Legacy first-aid view. |

## Reference documents

- `CHEMICAL_DATA_AUDIT_REPORT.md` — chemical data audit.
- `SDS_LABELLING_VERIFICATION_MAP.md` — labelling verification map.
- `INDIAN_LINKS_REVIEW_3_CHEMICALS.txt` — Indian source links.

## Regions supported

Global (GHS baseline) · India (IS 17889 / MSIHC) · United Kingdom (GB) · France (EU 2020/878) · USA (OSHA HCS) · Germany (EU + TRGS) · Spain (EU + INSST) · Canada (WHMIS 2015).

## How to open

No build step. Open any `.html` file directly in a modern browser, or serve the folder:

```bash
python -m http.server 8765
# then visit http://localhost:8765/SDS_Schema_Studio.html
```

## Notes

- Source PDFs (audited SDSs and the CPCB law series) are intentionally **not** committed (see `.gitignore`).
- The tools are study/authoring aids, not legal advice. Always verify against the current official text.