# Rule intake for Sections 1-16

This note defines what is needed to extend the dynamic SDS engine beyond the
current reference records (water, MEK, the MEK/water series and the seeded
component set) without weakening traceability.

## What a PDF corpus is used for

A collection of example MSDS/SDS reports is useful as:

- a reference corpus for layout, wording and section conventions;
- a source of rule candidates (cut-offs, mixture rules, regional wording);
- provenance records with an exact locator and revision date;
- golden test fixtures: a known composition must produce a known result.

It is **not** used to fine-tune model weights. "Predictive" output in this
engine means deterministic rule application, not a probabilistic guess. Every
printed statement must be reproducible from the composition, the component
records and the published rule-set version.

## 1. The reports

- Complete PDFs covering all 16 sections where possible.
- Native PDFs preferred; for scans, include the OCR text and the original.
- For every report: producer, revision date/version, region, language, and
  whether it is a supplier SDS, an authority publication or an internal draft.
- Written permission to use the material as an internal reference and test
  fixture, or a clear statement that it is public-domain material.

## 2. Matching input data (critical)

A PDF alone shows the output but not the input that produced it. For each
example, provide the matching input record:

- product / trade name and product code;
- components: name, CAS, EC and Index number, exact or range percentage;
- trade-secret status and the percentage basis actually used;
- measured physical data: flash point and method, initial boiling point, pH
  and temperature, density, viscosity, particle size, etc.;
- region and language of the report;
- the classification, H/P statements, label elements, transport entry, OELs
  and first-aid text as printed;
- supplier footnotes and the SDS revision date.

An example pair is only usable when the composition and the expected output
are both known. Otherwise it remains a layout reference, not a test.

## 3. Authoritative sources

List the source behind each expected result: CLP Annex VI, supplier SDS,
ICSC, CAMEO/NIOSH, ATSDR, OSHA, national OEL list, transport regulations.
A rule without a source and locator cannot enter the registry.

## 4. Scope and priority

- Regions to support first (EU, UK, US, Canada, India, Germany, France, Spain).
- Sections to automate first; proposed order: 1-5, then 9-12, then 6-8 and
  13-16.
- Product families and chemistries to cover first.
- Cases to exclude or quarantine (UVCB, polymers, nanomaterials, unknown
  composition, trade-secret bands that cannot be checked).

## 5. Expert review

Name the toxicologist and the regulatory reviewer who will approve new rules
and rule-set changes. First aid, legal classifications and exposure limits
must be signed off; the engine must never select them at random.

## Suggested folder format

```
examples/<example-id>/
  report.pdf          the published SDS/MSDS
  composition.csv     components, CAS, percentages, measured values
  expected.json       printed classification, H/P, first aid, transport, OELs
  notes.md            source, revision, region, permission, reviewer
```

`composition.csv` columns:

```
name,cas,ec,index,pct_min,pct_max,pct_basis,flash_c,flash_method,bp_c,ph,ph_temp_c,density,notes
```

`expected.json` should at minimum carry:

```json
{
  "region": "eu",
  "revision": "2026-01-01",
  "classification": ["Flam. Liq. 2", "Eye Irrit. 2", "STOT SE 3"],
  "h_codes": ["H225", "H319", "H336"],
  "first_aid": { "inhalation": "...", "skin": "...", "eye": "...", "ingestion": "..." },
  "transport": { "un": "UN1230", "name": "Methanol, solution", "class": "3", "pg": "II" },
  "oel": [{ "substance": "Methanol", "cas": "67-56-1", "value": "200 ppm TWA" }]
}
```

## Acceptance criteria for each new rule

- Exact condition, cut-off and CAS identity; no nearest-CAS or random fallback.
- Citation, locator, source tier and rule ID.
- Rule-set version and effective date.
- Golden test with input and expected output.
- Reviewer sign-off recorded.
- Unresolved measured, legal or expert values stay blank and block export.

## Current baseline

- First-aid rule set `A1-FA-2026.1`, effective 2026-12-09.
- 26 engine tests passing; A1 acceptance 12/12; FIX 15 PASS / 1 BLOCKED / 0 FAIL.
- CAS numbers are normalised and check-digit validated before a custom record
  is accepted.
- The audit PDF prints section D.1 with the per-route winner, rule ID,
  condition, actual percentage and source tier.
