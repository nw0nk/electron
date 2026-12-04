# SDS & Label Verification Map — Sections 1–16

### Systematic verification route for CAS identity and full SDS content — Melamine · Titanium Dioxide · Butyl Acrylate

*Companion document to `CHEMICAL_DATA_AUDIT_REPORT.md` (28 organizations). This map turns the 16 standard SDS/CLP sections into a repeatable verification checklist: what to verify in each section, which audited website proves it, and which URL to open.*

> **How the sections are used:** Every item below is a *verification step*, not copied SDS text. Work top to bottom: **lock the identity first (Sections 1 & 3 + CAS routine)**, then hazards/label elements (Section 2), then the technical sections (4–12), then transport/regulatory (13–15), then sign-off (16). Sources are the same 28 organizations already audited — full details, access and login status for each are in the main report.

---

## Table of Contents

1. [Chemical & CAS Quick Reference](#chemical--cas-quick-reference)
2. [CAS Number Verification Routine](#cas-number-verification-routine)
3. [Source Key (short name → URL)](#source-key-short-name--url)
4. [SDS Sections 1–16 — Verification Map](#sds-sections-116--verification-map)
5. [Master Index — Which Source Serves Which Sections](#master-index--which-source-serves-which-sections)
6. [Special Focus — Packaging & Labelling Checklist for Powders](#special-focus--packaging--labelling-checklist-for-powders)
7. [Final Label Sign-Off Checklist](#final-label-sign-off-checklist)
8. [Caveats](#caveats)

---

# Chemical & CAS Quick Reference

- **Melamine**
  - **CAS number:** 108-78-1
  - **PubChem CID:** 7955 — https://pubchem.ncbi.nlm.nih.gov/compound/7955
  - **Formula / MW:** C₃H₆N₆ · about 126.12 g/mol (NIST WebBook + PubChem confirmed)
  - **ICSC safety card:** 1154 — https://chemicalsafety.ilo.org/dyn/icsc/showcard.display?p_card_id=1154
  - **IARC:** Group 2B — possibly carcinogenic to humans
  - **Transport:** Not dangerous goods (white powder, avoid dust)
  - **Key SDS anchors:** white powder · dust-explosion risk · decomposes above ~345 °C (HCN / NH₃ / NOx)
- **Titanium dioxide (TiO₂)**
  - **CAS number:** 13463-67-7
  - **PubChem CID:** 26042 — https://pubchem.ncbi.nlm.nih.gov/compound/26042
  - **Formula / MW:** TiO₂ · about 79.87 g/mol (anatase and rutile forms share the CAS number)
  - **ICSC safety card:** 0338 — https://chemicalsafety.ilo.org/dyn/icsc/showcard.display?p_card_id=0338
  - **IARC:** Group 2B (Monographs 47, 93) · **EFSA:** E171 "no longer considered safe as a food additive" (2021)
  - **Transport:** Not dangerous goods (do not transport with food)
  - **Key SDS anchors:** GHS08 pictogram · signal word **DANGER** · "suspected of causing cancer by inhalation"
- **Butyl acrylate (n-butyl acrylate)**
  - **CAS number:** 141-32-2
  - **PubChem CID:** 8846 — https://pubchem.ncbi.nlm.nih.gov/compound/8846
  - **Formula / MW:** C₇H₁₂O₂ · about 128.17 g/mol (NIST WebBook also notes "UN 2348")
  - **ICSC safety card:** 0400 — https://chemicalsafety.ilo.org/dyn/icsc/showcard.display?p_card_id=0400
  - **IARC:** Group 3 — not classifiable
  - **Transport:** **UN 2348, Class 3, Packing Group III** — ERG Guide 129
  - **Key SDS anchors:** liquid · flash point ~36 °C · absorbs through skin · sensitization · OSHA PEL-STEL 2 ppm

---

# CAS Number Verification Routine

Run this routine **before** filling Sections 1 and 3 — a wrong CAS invalidates the whole sheet.

1. **Format check** — a CAS Registry Number is `#######-#-#` (up to 7 digits, hyphen, 2 digits, hyphen, 1 check digit). All three: `108-78-1`, `13463-67-7`, `141-32-2`.
2. **Check-digit check** — the last digit is a checksum: sum each digit (ignoring hyphens) multiplied by its position from the right, then take the last digit of the total. If it does not match, the CAS number is mistyped.
3. **Authoritative confirm** — CAS Common Chemistry (free lookup): https://commonchemistry.cas.org/
4. **Synonym cross-check** — PubChem synonyms list must contain the supplier's name (any trade name → map to the real substance): https://pubchem.ncbi.nlm.nih.gov/
5. **Formula/MW confirm** — NIST Chemistry WebBook must agree with the formula and molecular weight on the draft SDS: https://webbook.nist.gov/chemistry/
6. **Watch for these traps**
   - **TiO₂:** one CAS for both anatase and rutile; a *nano* or *pigment-grade* claim must be stated separately — check ECHA substance identity.
   - **Melamine:** do not confuse with melamine cyanurate or melamine-formaldehyde resin (different CAS).
   - **Butyl acrylate:** transport name is "butyl acrylates, **stabilized**" (UN 2348) — the stabilizer matters for Section 14.
   - **Mixtures:** if the product is a mixture (Section 3 concentration %), the *product* has no CAS — every component does.

---

# Source Key (short name → URL)

- **CAS Common Chemistry** — https://commonchemistry.cas.org/
- **PubChem** — https://pubchem.ncbi.nlm.nih.gov/
- **NIST Chemistry WebBook** — https://webbook.nist.gov/chemistry/
- **ECHA (EU CLP/REACH)** — https://echa.europa.eu/
- **ICSC (ILO/WHO)** — https://chemicalsafety.ilo.org/dyn/icsc/showcard.home
- **GESTIS (DGUV)** — https://gestis.dguv.de/
- **OSHA Chemical Data** — https://www.osha.gov/chemicaldata
- **IARC Monographs** — https://monographs.iarc.who.int/
- **EFSA** — https://www.efsa.europa.eu/
- **NIOSH Pocket Guide** — https://www.cdc.gov/niosh/npg/
- **ACGIH (TLVs — paid)** — https://www.acgih.org/
- **CAMEO Chemicals** — https://cameochemicals.noaa.gov/
- **ERG (PHMSA)** — https://www.phmsa.dot.gov/hazmat/erg
- **UN/UNECE Model Regulations** — https://unece.org/transport/dangerous-goods/un-model-regulations-rev-24
- **IATA (DGR)** — https://www.iata.org/en/publications/
- **IMO (IMDG Code)** — https://www.imo.org/en/publications/Pages/IMDG%20Code.aspx
- **EPA CompTox Dashboard** — https://www.epa.gov/comptox-tools/comptox-chemicals-dashboard
- **EPA ECOTOX** — https://www.epa.gov/comptox-tools/ecotoxicology-ecotox-knowledgebase-resource-hub
- **ATSDR Toxicological Profiles** — https://www.atsdr.cdc.gov/toxprofiles/
- **MoEFCC (India)** — https://moef.gov.in/
- **CPCB (India)** — https://cpcb.nic.in/
- **DGFT (India)** — https://www.dgft.gov.in/
- **BIS (India)** — https://www.bis.gov.in/
- **PESO (India)** — https://www.peso.gov.in/web/
- **OECD eChemPortal** — https://www.oecd.org/en/data/tools/echemportal-global-portal-to-information-on-chemical-substances.html

---

# SDS Sections 1–16 — Verification Map

## Section 1 — Identification

- **Verify:** exact chemical name, synonyms, CAS number, recommended use (e.g. "industrial powder"), supplier details for the product being labelled.
- **Where to check**
  - CAS Common Chemistry (exact CAS identity): https://commonchemistry.cas.org/
  - PubChem (synonyms + chemical identity): https://pubchem.ncbi.nlm.nih.gov/
  - NIST WebBook (molecular formula / weight): https://webbook.nist.gov/chemistry/
- **Record:** name · synonyms (incl. trade names) · CAS · formula · MW · recommended use.
- **Anchor:** all three CAS numbers are pre-verified above — never accept a supplier CAS without this check.

## Section 2 — Hazard Identification (CRITICAL FOR LABELLING)

- **Verify:** GHS pictograms (e.g. **GHS08 for TiO₂**), signal word (**DANGER / WARNING**), hazard statements (H-codes), precautionary statements (P-codes). For powders: "dust explosion" and "suspected of causing cancer by inhalation".
- **Where to check**
  - ECHA (EU CLP classification & labelling — 100 % legal standard for the EU): https://echa.europa.eu/
  - ICSC (GHS pictograms & signal words): https://chemicalsafety.ilo.org/dyn/icsc/showcard.home
  - GESTIS (hazard text and classification): https://gestis.dguv.de/
  - OSHA (US HazCom / NFPA ratings): https://www.osha.gov/chemicaldata
  - IARC (carcinogenicity Group 2B / 3): https://monographs.iarc.who.int/
- **Record:** pictogram(s) · signal word · H-statements · P-statements · NFPA/WHMIS squares where used.
- **Anchors (verified in audit):**
  - TiO₂ (ICSC 0338): **GHS08 + DANGER** — "suspected of causing cancer"; OSHA NFPA not set, dust control applies.
  - Melamine (ICSC 1154): dust-explosion hazard; IARC **Group 2B**.
  - Butyl acrylate (ICSC 0400): UN Class 3 PG III, flash 36 °C, skin absorption/sensitization; IARC **Group 3**.

## Section 3 — Composition / Information on Ingredients

- **Verify:** chemical name, CAS number, concentration percentages (100 % for a pure powder, or component ranges for mixtures).
- **Where to check**
  - CAS Common Chemistry: https://commonchemistry.cas.org/
  - PubChem: https://pubchem.ncbi.nlm.nih.gov/
- **Record:** component · CAS · % (w/w) · impurities/stabilizers (butyl acrylate is sold **stabilized**).
- **Trap:** a mixture has no CAS of its own — list every component with its own verified CAS.

## Section 4 — First-Aid Measures

- **Verify:** actions for inhalation (critical for powders), skin contact, eye contact, ingestion; "seek medical advice" phrasing.
- **Where to check**
  - ICSC: https://chemicalsafety.ilo.org/dyn/icsc/showcard.home
  - CAMEO Chemicals: https://cameochemicals.noaa.gov/
  - NIOSH Pocket Guide: https://www.cdc.gov/niosh/npg/
- **Record:** inhalation · skin · eye · ingestion, each with the source card used.

## Section 5 — Fire-Fighting Measures

- **Verify:** extinguishing media, specific hazards (e.g. **melamine dust-explosion risk**), protective equipment for firefighters.
- **Where to check**
  - ERG (emergency response guide): https://www.phmsa.dot.gov/hazmat/erg
  - ICSC: https://chemicalsafety.ilo.org/dyn/icsc/showcard.home
  - CAMEO Chemicals: https://cameochemicals.noaa.gov/
  - GESTIS: https://gestis.dguv.de/
- **Record:** media · hazards (dust/explosion, decomposition gases) · firefighter PPE.
- **Anchor:** melamine decomposes above ~345 °C releasing HCN / NH₃ / NOx — state it in "specific hazards".

## Section 6 — Accidental Release Measures

- **Verify:** spill containment and cleanup (e.g. "avoid generating dust, use HEPA vacuum, **do not dry sweep**"), personal precautions, environmental precautions.
- **Where to check**
  - ICSC: https://chemicalsafety.ilo.org/dyn/icsc/showcard.home
  - CAMEO Chemicals: https://cameochemicals.noaa.gov/
  - ERG: https://www.phmsa.dot.gov/hazmat/erg
- **Record:** PPE for responders · containment · cleanup method · disposal of sweepings.

## Section 7 — Handling and Storage

- **Verify:** safe handling (dust control, ventilation), storage conditions (keep container tightly closed, dry, away from oxidants), incompatible materials.
- **Where to check**
  - ICSC: https://chemicalsafety.ilo.org/dyn/icsc/showcard.home
  - CAMEO Chemicals: https://cameochemicals.noaa.gov/
  - GESTIS: https://gestis.dguv.de/
  - PESO (India — storage licensing for hazardous substances): https://www.peso.gov.in/web/
- **Record:** engineering controls · handling rules · storage incompatibilities · Indian licensing note if stored in India.
- **Anchor:** butyl acrylate — fireproof, cool, dark store, away from oxidants (ICSC 0400).

## Section 8 — Exposure Controls / Personal Protection

- **Verify:** occupational exposure limits (OELs / PELs / RELs / TLVs), engineering controls (dust extraction), PPE (N95 / P3 for powders, gloves, goggles).
- **Where to check**
  - OSHA (US permissible exposure limits): https://www.osha.gov/chemicaldata
  - NIOSH (US RELs and IDLH): https://www.cdc.gov/niosh/npg/
  - ACGIH (global TLVs — paid/subscription): https://www.acgih.org/
  - GESTIS (occupational limits): https://gestis.dguv.de/
- **Record:** limit + source + date · controls · PPE matrix.
- **Anchors (verified):** butyl acrylate PEL-STEL **2 ppm** (OSHA `/chemicaldata/260`); TiO₂ PEL **15 mg/m³ total dust** (OSHA `/chemicaldata/246`); TiO₂ TLV 10 mg/m³ and butyl acrylate TLV 2 ppm (ICSC); melamine — **no limit set** (ICSC 1154).

## Section 9 — Physical and Chemical Properties (CRITICAL FOR PACKAGING)

- **Verify:** appearance (white/black powder), odor, pH, melting/boiling point, flash point, dust explosion limits (LEL/UEL), physical state wording.
- **Where to check**
  - NIST WebBook (thermochemical properties): https://webbook.nist.gov/chemistry/
  - GESTIS (physical properties & dust explosion data): https://gestis.dguv.de/
  - PubChem: https://pubchem.ncbi.nlm.nih.gov/
  - ICSC: https://chemicalsafety.ilo.org/dyn/icsc/showcard.home
- **Record:** state at 20 °C (must literally say **"powder"** or **"solid"**) · flash point · LEL/UEL · decomposition temperature.
- **Anchors (verified):** butyl acrylate flash point 36 °C, LEL/UEL 1.5–9.9 %, NFPA **3-2-2** (OSHA); melamine decomposition >345 °C.

## Section 10 — Stability and Reactivity

- **Verify:** chemical stability, hazardous decomposition products (melamine >345 °C → HCN/NH₃), incompatible materials.
- **Where to check**
  - ICSC: https://chemicalsafety.ilo.org/dyn/icsc/showcard.home
  - CAMEO Chemicals (reactivity & incompatibilities): https://cameochemicals.noaa.gov/
  - GESTIS: https://gestis.dguv.de/
- **Record:** stability conditions · dangerous products · incompatibilities (oxidants for butyl acrylate).

## Section 11 — Toxicological Information

- **Verify:** acute toxicity (LD50), skin corrosion/irritation, serious eye damage, respiratory sensitization, carcinogenicity.
- **Where to check**
  - IARC (carcinogen classification): https://monographs.iarc.who.int/
  - EFSA (toxicity / food safety verdicts): https://www.efsa.europa.eu/
  - ATSDR (toxicological profiles): https://www.atsdr.cdc.gov/toxprofiles/
  - EPA CompTox (hazard & bioactivity datasets): https://www.epa.gov/comptox-tools/comptox-chemicals-dashboard
  - GESTIS: https://gestis.dguv.de/
- **Record:** routes · effects · carcinogenicity classification + source volume/date.
- **Anchors (verified):** IARC melamine **2B**, TiO₂ **2B**, n-butyl acrylate **3**; EFSA melamine TDI (food contaminant) and **E171 not safe as feed/food additive (2021)**; butyl acrylate absorbs through skin and is a sensitizer (ICSC 0400).

## Section 12 — Ecological Information

- **Verify:** aquatic toxicity, persistence, bioaccumulation potential (P/vP/vB).
- **Where to check**
  - EPA ECOTOX (ecological toxicity studies): https://www.epa.gov/comptox-tools/ecotoxicology-ecotox-knowledgebase-resource-hub
  - GESTIS: https://gestis.dguv.de/
  - ECHA: https://echa.europa.eu/
- **Record:** organism + endpoint + value · P/vP/vB flags.
- **Note:** ECOTOX had **no confirmed direct record** for any of the three in the quick review — treat "no data found" as "search again live", not as "safe".

## Section 13 — Disposal Considerations

- **Verify:** waste disposal methods, contaminated packaging handling, local environmental regulations.
- **Where to check**
  - MoEFCC (India — hazardous waste rules): https://moef.gov.in/
  - CPCB (India — pollution/waste guidance): https://cpcb.nic.in/
  - ECHA (EU waste framework): https://echa.europa.eu/
  - ICSC: https://chemicalsafety.ilo.org/dyn/icsc/showcard.home
- **Record:** waste code (region-specific) · packaging disposal · sewer rules (never drain for powders).

## Section 14 — Transport Information (CRITICAL FOR PACKAGING/SHIPPING)

- **Verify:** UN number, proper shipping name, transport hazard class(es), packing group, marine pollutant status. Powders like melamine/TiO₂ are usually non-DG; a **flammable powder** needs strict UN labelling (Class 4.1/4.2).
- **Where to check**
  - UN/UNECE Model Regulations (global transport rules): https://unece.org/transport/dangerous-goods/un-model-regulations-rev-24
  - ERG (road/rail transport guide): https://www.phmsa.dot.gov/hazmat/erg
  - IATA (air transport — DGR): https://www.iata.org/en/publications/
  - IMO (sea transport — IMDG Code): https://www.imo.org/en/publications/Pages/IMDG%20Code.aspx
  - CAMEO Chemicals: https://cameochemicals.noaa.gov/
- **Record:** UN number · shipping name · class · PG · marine pollutant yes/no · ERG guide number.
- **Anchors (verified):** **butyl acrylate = UN 2348, Class 3, PG III, ERG Guide 129** (ICSC 0400, IATA DGR, IMDG all agree); melamine and TiO₂ are **not UN-classified**.

## Section 15 — Regulatory Information (CRITICAL FOR REGIONAL COMPLIANCE)

- **Verify:** national/regional regulations, chemical safety assessments, bans/restrictions (e.g. **EFSA banning TiO₂ E171 in EU food**).
- **Where to check**
  - ECHA (EU REACH / Annex XVII restrictions): https://echa.europa.eu/
  - EFSA (EU food/feed bans): https://www.efsa.europa.eu/
  - OSHA (US HazCom): https://www.osha.gov/chemicaldata
  - EPA CompTox (US TSCA context): https://www.epa.gov/comptox-tools/comptox-chemicals-dashboard
  - DGFT (India — import/export control): https://www.dgft.gov.in/
  - BIS (India — product standards): https://www.bis.gov.in/
  - MoEFCC (India — hazardous chemical rules): https://moef.gov.in/
- **Record:** each region's list/restriction/permission + date checked.
- **Anchors (verified):** **E171 banned as an EU food additive** (EFSA 2021 → EU ban) — food-grade TiO₂ cannot be labelled as a food additive; DGFT controls import; BIS covers Indian product standards.

## Section 16 — Other Information

- **Verify:** date of preparation/revision, abbreviations, disclaimers, sources used (list every URL above that was consulted).
- **Where to check**
  - OECD eChemPortal (cross-check latest global regulatory updates): https://www.oecd.org/en/data/tools/echemportal-global-portal-to-information-on-chemical-substances.html
  - CAS Common Chemistry (verify no recent CAS updates): https://commonchemistry.cas.org/
- **Record:** preparation date · revision date · SDS version · reference list · reviewer name.

---

# Master Index — Which Source Serves Which Sections

- **ICSC (ILO/WHO)** → Sections 2, 4, 5, 6, 7, 9, 10, 13 — *the single most useful free source; use it first for every section except identity, limits and transport.*
- **GESTIS (DGUV)** → Sections 2, 5, 7, 8, 9, 10, 11, 12 — *hazard text, occupational limits, physical/dust-explosion data.*
- **CAMEO Chemicals** → Sections 4, 5, 6, 7, 10, 14 — *first aid, fire, spill, reactivity, transport identifiers.*
- **NIST WebBook** → Sections 1, 9 — *formula, MW, thermochemistry.*
- **PubChem** → Sections 1, 3, 9 — *identity, synonyms, CAS cross-check.*
- **CAS Common Chemistry** → Sections 1, 3, 16 — *authoritative CAS identity.*
- **ECHA** → Sections 2, 12, 13, 15 — *EU legal classification, hazard, waste, restrictions.*
- **OSHA** → Sections 2, 8, 15 — *PELs, HazCom, NFPA.*
- **NIOSH** → Sections 4, 8 — *RELs, IDLH, first aid.*
- **ACGIH** → Section 8 — *TLVs (paid/subscription — record "retrieved date" or mark unavailable).*
- **IARC** → Sections 2, 11 — *carcinogenicity groups.*
- **EFSA** → Sections 11, 15 — *food/feed safety verdicts and bans.*
- **ATSDR** → Section 11 — *toxicological profiles.*
- **EPA CompTox** → Sections 11, 15 — *hazard/bioactivity, TSCA context.*
- **EPA ECOTOX** → Section 12 — *ecotoxicity studies.*
- **ERG (PHMSA)** → Sections 5, 6, 14 — *response guide and transport.*
- **UN/UNECE** → Section 14 — *authoritative UN entry.*
- **IATA / IMO** → Section 14 — *air and sea transport rules (paid publications).*
- **PESO** → Section 7 — *Indian storage licensing.*
- **MoEFCC / CPCB** → Section 13 — *Indian waste and disposal rules.*
- **DGFT / BIS / MoEFCC** → Section 15 — *Indian import control, standards, hazardous chemical rules.*
- **OECD eChemPortal** → Section 16 — *global regulatory cross-check.*

---

# Special Focus — Packaging & Labelling Checklist for Powders

When you print the label for a bag, drum or container of white/black powder, pull data specifically from these sections to stay legally compliant.

- **Product identifier (Sections 1 & 3)**
  - Must match **CAS Common Chemistry** exactly: https://commonchemistry.cas.org/
  - Do not use trade names only — the scientific name + CAS must appear.
- **GHS pictograms & signal word (Section 2)**
  - **Titanium dioxide:** must carry **GHS08 (health hazard)** and signal word **DANGER** — per ECHA/ICSC.
  - **Melamine:** must warn about **dust explosion** — per GESTIS/ICSC.
  - **Butyl acrylate:** flammable liquid pictogram (GHS02), DANGER, UN 2348 wording.
- **Precautionary statements (Section 2)**
  - Must include **"Avoid breathing dust" (P260)**.
  - Must include **"Use only outdoors or in a well-ventilated area" (P271)** where dust exposure is possible.
- **Net weight & packaging type (Section 9)**
  - Physical state must be explicitly written as **"powder"** or **"solid"** — verify on NIST/GESTIS/ICSC.
- **UN transport label (Section 14)**
  - Non-hazardous powders (melamine, TiO₂) → **no UN diamond required**.
  - Flammable powders → **UN Class 4.1 or 4.2 diamond** per UN/UNECE, IATA DGR and IMO IMDG.
  - Butyl acrylate (liquid) → **UN 2348 Class 3 diamond**, packing group III.
- **Regional ban warning (Section 15)**
  - Shipping to the EU: **food-grade TiO₂ cannot be labelled as a food additive** — EFSA 2021 ban (E171).
  - India: check DGFT import control and BIS product standards before shipping.

---

# Final Label Sign-Off Checklist

- [ ] CAS number format + check digit verified (CAS Common Chemistry)
- [ ] Synonyms cross-checked in PubChem; formula/MW confirmed in NIST WebBook
- [ ] Section 2 pictograms, signal word and H/P statements copied from ECHA/ICSC/GESTIS
- [ ] Exposure limits recorded with source + date (OSHA / NIOSH / GESTIS / ACGIH)
- [ ] Physical state literally says "powder"/"solid"; flash point & LEL/UEL filled (Section 9)
- [ ] Decomposition and incompatibility text filled (Section 10)
- [ ] Carcinogenicity line matches IARC (2B / 2B / 3)
- [ ] Transport: UN entry or explicit "not regulated as DG" recorded (Section 14)
- [ ] Regional restrictions checked (EFSA E171, REACH Annex XVII, DGFT, BIS, MoEFCC)
- [ ] Section 16 dates, version, sources and reviewer name filled

---

# Caveats

1. This map tells you **where to verify**, not what to copy — always re-open the listed URL and read the live record; database entries change.
2. **"No record found" ≠ "no hazard"** — e.g. EPA ECOTOX returned no confirmed record for the three chemicals in the quick review; re-check live before writing "no data".
3. **ACGIH TLVs are paid** and the exact current value needs a subscription — mark the date of access or "not retrieved".
4. **PESO was unreachable** during the original audit (502/tunnel failure); Indian storage licensing must be re-verified live.
5. Values marked as anchors (PELs, IARC groups, UN numbers, EFSA verdict, flash point) were verified during the audit recorded in `CHEMICAL_DATA_AUDIT_REPORT.md` (Parts A–E) — re-verify before issuing a legally binding SDS.
6. This document is a **verification workflow**, not an SDS template and not legal advice; the final SDS/label must be issued under the applicable regulation (GHS/CLP, OSHA HazCom, BIS, etc.).
