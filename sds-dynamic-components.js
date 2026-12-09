/* Dynamic SDS engine - seeded component library.
   Values are the fixtures supplied in the specification and supplier SDS set.
   Tier A = verified supplier SDS / harmonised entry; B = established public data;
   C = user-supplied, unverified (custom components only). */
(function () {
  'use strict';
  var D = window.SDSD = window.SDSD || {};

  function oel(us, eu, uk, de, ca, india) {
    return {
      us: us, eu: eu, uk: uk, de: de, ca: ca, in: india,
      fr: eu, es: eu, global: eu
    };
  }

  /* ---------- CAS identity guard ----------
     The CAS Registry Number is an identifier, not a hazard class. Accept
     the canonical n...n-nn-c form, normalise a bare digit string, and verify
     the final check digit. A valid check digit only proves the number is
     well-formed; identity still has to be confirmed against the name/EC/Index. */
  D.normalizeCas = function (value) {
    var s = String(value == null ? '' : value).trim().replace(/\s+/g, '');
    if (/^\d{4,10}$/.test(s)) s = s.slice(0, -3) + '-' + s.slice(-3, -1) + '-' + s.slice(-1);
    return s;
  };
  D.casStatus = function (value) {
    var raw = String(value == null ? '' : value).trim();
    var normal = D.normalizeCas(raw);
    if (!raw) return { ok: false, empty: true, normalized: '', reason: 'No CAS number supplied.' };
    var m = /^(\d{2,7})-(\d{2})-(\d)$/.exec(normal);
    if (!m) return { ok: false, empty: false, normalized: normal, reason: 'Expected the form 1234-56-7.' };
    var digits = (m[1] + m[2]).split('').reverse();
    var sum = digits.reduce(function (a, d, i) { return a + Number(d) * (i + 1); }, 0);
    var check = sum % 10;
    if (check !== Number(m[3])) {
      return { ok: false, empty: false, normalized: normal, reason: 'Check digit should be ' + check + ', not ' + m[3] + '.' };
    }
    return { ok: true, empty: false, normalized: normal, reason: 'CAS format and check digit valid.' };
  };
  D.isValidCas = function (value) { return D.casStatus(value).ok; };

  var C = [
    {
      id: 'acetone', name: 'Acetone', cas: '67-64-1', ec: '200-662-2', index: '606-001-00-8',
      synonyms: ['propan-2-one', 'propanone', 'dimethyl ketone', 'acetone'],
      formula: 'C3H6O', mw: '58.08', form: 'liquid', flash: -17, bp: 56, density: '0.79 g/cm³',
      storeMin: -20, storeMax: 30, freeze: -95, decomp: null,
      classes: ['eyeIrrit2', 'stotSe3'],
      scl: { stotSe3: { min: 20, h: 'H336', label: 'STOT SE 3', targets: ['central nervous system'] } },
      ateRef: 'LD50 oral 5,800 mg/kg; dermal 20,000 mg/kg; LC50 vapour 76 mg/L (reference values, not used as ATE)',
      ate: null,
      euH: ['EUH066'],
      aquatic: null, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'Supplier SDS / PubChem / ECHA harmonised entry',
      oel: oel('1,000 ppm TWA (OSHA PEL)', '500 ppm / 1,215 mg/m³ (IOELV)', '500 ppm / 1,215 mg/m³ (EH40)', '500 ppm / 1,200 mg/m³ (TRGS 900)', '500 ppm TWA (provincial)', '500 ppm (ACGIH guidance)'),
      un: { no: '1090', name: 'Acetone', cls: '3', pg: 'II' },
      storageClass: 'TRGS 510 class 3 (flammable liquid)',
      ppe: 'Butyl-rubber gloves; safety goggles; organic-vapour respirator if ventilation is poor.',
      flags: { flam: true }, incompat: [], waste: 'spent solvent', role: 'solvent'
    },
    {
      id: 'ethanol', name: 'Ethanol', cas: '64-17-5', ec: '200-578-6', index: '603-002-00-5',
      synonyms: ['ethyl alcohol', 'alcohol', 'ethanol'],
      formula: 'C2H6O', mw: '46.07', form: 'liquid', flash: 13, bp: 78, density: '0.789 g/cm³',
      storeMin: -20, storeMax: 30, freeze: -114, decomp: null,
      classes: ['eyeIrrit2'],
      scl: {},
      ateRef: 'LD50 oral 10,470 mg/kg; LC50 vapour 124.7 mg/L (reference values, not used as ATE)',
      ate: null,
      euH: [], aquatic: null, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'Supplier SDS / ECHA harmonised entry',
      oel: oel('1,000 ppm TWA (OSHA PEL)', '1,000 ppm / 1,900 mg/m³ (IOELV)', '1,000 ppm / 1,920 mg/m³ (EH40)', '500 ppm / 960 mg/m³ (TRGS 900)', '1,000 ppm TWA (provincial)', '1,000 ppm (ACGIH guidance)'),
      un: { no: '1170', name: 'Ethanol (ethyl alcohol)', cls: '3', pg: 'II' },
      storageClass: 'TRGS 510 class 3 (flammable liquid)',
      ppe: 'Nitrile or butyl-rubber gloves; safety glasses; avoid inhalation in confined spaces.',
      flags: { flam: true }, incompat: [], waste: 'spent solvent', role: 'solvent'
    },
    {
      id: 'methanol', name: 'Methanol', cas: '67-56-1', ec: '200-659-6', index: '603-001-00-X',
      synonyms: ['methyl alcohol', 'wood alcohol', 'methanol'],
      formula: 'CH3OH', mw: '32.04', form: 'liquid', flash: 10.5, bp: 64.7, density: '0.792 g/cm³',
      storeMin: -20, storeMax: 25, freeze: -98, decomp: null,
      classes: ['stotSe1', 'stotSe2'],
      scl: {
        stotSe1: { min: 10, h: 'H370', label: 'STOT SE 1', targets: ['eyes', 'central nervous system'] },
        stotSe2: { min: 3, max: 10, h: 'H371', label: 'STOT SE 2', targets: ['eyes', 'central nervous system'] }
      },
      ate: { oral: 100.1, dermal: 300.1, vapour: 3.1 },
      ateRef: 'ATE oral 100.1 mg/kg; dermal 300.1 mg/kg; vapour 3.1 mg/L/4 h',
      euH: [], aquatic: null, iarc: null, prop65: false, sara: true, reach: [], seveso: null,
      tier: 'A', source: 'Supplier SDS / ECHA harmonised entry',
      oel: oel('200 ppm TWA (OSHA PEL, skin)', '100 ppm / 130 mg/m³, skin (IOELV)', '200 ppm / 266 mg/m³, skin (EH40)', '100 ppm / 130 mg/m³, skin (TRGS 900)', '200 ppm TWA, skin (provincial)', '200 ppm, skin (ACGIH guidance)'),
      un: { no: '1230', name: 'Methanol', cls: '3', pg: 'II' },
      storageClass: 'TRGS 510 class 3 (flammable liquid)',
      ppe: 'Butyl-rubber gloves; chemical splash goggles; supplied-air or full-face organic-vapour respirator.',
      flags: { flam: true, toxic: true }, incompat: [], waste: 'spent solvent / toxic', role: 'solvent'
    },
    {
      id: 'ipa', name: 'Isopropyl alcohol', cas: '67-63-0', ec: '200-661-7', index: '603-117-00-0',
      synonyms: ['isopropanol', 'propan-2-ol', 'IPA', 'isopropyl alcohol'],
      formula: 'C3H8O', mw: '60.10', form: 'liquid', flash: 12, bp: 82.5, density: '0.786 g/cm³',
      storeMin: -20, storeMax: 30, freeze: -89, decomp: null,
      classes: ['eyeIrrit2', 'stotSe3'], scl: {},
      ateRef: 'LD50 oral 4,700–5,840 mg/kg; dermal 12,800–16,400 mg/kg; LC50 vapour 72.6 mg/L (reference values)',
      ate: null,
      euH: [], aquatic: null, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'Supplier SDS / ECHA harmonised entry',
      oel: oel('400 ppm TWA (OSHA PEL)', '200 ppm / 500 mg/m³ (IOELV)', '400 ppm / 999 mg/m³ (EH40)', '200 ppm / 500 mg/m³ (TRGS 900)', '400 ppm TWA (provincial)', '400 ppm (ACGIH guidance)'),
      un: { no: '1219', name: 'Isopropanol (isopropyl alcohol)', cls: '3', pg: 'II' },
      storageClass: 'TRGS 510 class 3 (flammable liquid)',
      ppe: 'Butyl-rubber gloves; safety goggles; organic-vapour respirator if ventilation is poor.',
      flags: { flam: true, peroxideFormer: true }, incompat: [], waste: 'spent solvent', role: 'solvent'
    },
    {
      id: 'h2o2', name: 'Hydrogen peroxide', cas: '7722-84-1', ec: '231-765-0', index: '008-003-00-9',
      synonyms: ['hydrogen peroxide', 'H2O2', 'peroxide'],
      formula: 'H2O2', mw: '34.01', form: 'liquid', flash: null, bp: 107, density: '1.11 g/cm³ (30 %)',
      storeMin: 5, storeMax: 25, freeze: -0.4, decomp: 100,
      classes: [], scl: {}, special: 'h2o2',
      ate: { oral: 693.7, dermal: null, vapour: 11.1 },
      ateRef: 'ATE oral 693.7 mg/kg; vapour 11.1 mg/L/4 h; dermal >2,000 mg/kg',
      euH: [], aquatic: { acute: 1, m: 1, chronic: 3 }, iarc: null, prop65: false, sara: false,
      reach: [], seveso: 'Seveso III named substance at ≥50 % (verify current Annex)',
      tier: 'A', source: 'Supplier SDS / ECHA harmonised entry + SCL ladder',
      oel: oel('1 ppm TWA (OSHA PEL)', '0.5 ppm / 0.71 mg/m³ (IOELV)', '1 ppm / 1.4 mg/m³ (EH40)', '0.5 ppm / 0.71 mg/m³ (TRGS 900)', '1 ppm TWA (provincial)', '1 ppm (ACGIH guidance)'),
      un: { no: '2014', name: 'Hydrogen peroxide, aqueous solution', cls: '5.1', pg: 'II' },
      storageClass: 'TRGS 510 class 5.1B (oxidising)',
      ppe: 'Butyl-rubber or neoprene gloves; chemical splash goggles; face shield for >10 %.',
      flags: { oxidiser: true, noMetal: true, vented: true, lightSensitive: true },
      incompat: ['acetone', 'ethanol', 'methanol', 'ipa', 'naoh', 'koh'],
      waste: 'oxidiser / peroxide', role: 'oxidiser'
    },
    {
      id: 'naoh', name: 'Sodium hydroxide 50 %', cas: '1310-73-2', ec: '215-185-5', index: '011-002-00-6',
      synonyms: ['caustic soda', 'sodium hydroxide', 'NaOH', 'lye'],
      formula: 'NaOH', mw: '40.00', form: 'liquid', flash: null, bp: 142, density: '1.52 g/cm³ (50 %)',
      storeMin: 12, storeMax: 30, freeze: 10, decomp: null,
      classes: [],
      scl: {
        skinCorr1A: { min: 5, h: 'H314', label: 'Skin Corr. 1A' },
        skinCorr1B: { min: 2, max: 5, h: 'H314', label: 'Skin Corr. 1B' },
        skinIrrit2: { min: 0.5, max: 2, h: 'H315', label: 'Skin Irrit. 2' }
      },
      ate: null,
      ateRef: 'Corrosive — acute toxicity study waived under CLP',
      euH: [], aquatic: null, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'Supplier SDS / ECHA harmonised entry',
      oel: oel('2 mg/m³ ceiling (OSHA PEL)', '2 mg/m³ (IOELV)', '2 mg/m³ ceiling (EH40)', '2 mg/m³ (TRGS 900)', '2 mg/m³ ceiling (provincial)', '2 mg/m³ (guidance)'),
      un: { no: '1824', name: 'Sodium hydroxide solution', cls: '8', pg: 'II' },
      storageClass: 'TRGS 510 class 8 (corrosive); protect below 12 °C',
      ppe: 'Butyl-rubber or nitrile gloves; chemical splash goggles and face shield; acid-resistant apron.',
      flags: { caustic: true, noAluminium: true }, incompat: ['h2o2'],
      specialStore: 'Freezes in the 10–15 °C range; do not store below 12 °C. Corrosive to aluminium and light metals.',
      waste: 'corrosive alkaline', role: 'corrosive'
    },
    {
      id: 'koh', name: 'Potassium hydroxide 45 %', cas: '1310-58-3', ec: '215-181-3', index: '019-002-00-8',
      synonyms: ['caustic potash', 'potassium hydroxide', 'KOH'],
      formula: 'KOH', mw: '56.11', form: 'liquid', flash: null, bp: 132, density: '1.45 g/cm³',
      storeMin: 12, storeMax: 30, freeze: 8, decomp: null,
      classes: [],
      scl: {
        skinCorr1A: { min: 5, h: 'H314', label: 'Skin Corr. 1A' },
        skinCorr1B: { min: 2, max: 5, h: 'H314', label: 'Skin Corr. 1B' },
        skinIrrit2: { min: 0.5, max: 2, h: 'H315', label: 'Skin Irrit. 2' }
      },
      ate: null, ateRef: 'Acute Tox. 4 oral per supplier data — verified value pending; not used as ATE',
      euH: [], aquatic: null, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'B', source: 'Established public data — acute value to verify',
      oel: oel('2 mg/m³ (guidance)', '2 mg/m³ (IOELV)', '2 mg/m³ (EH40)', '2 mg/m³ (TRGS 900)', '2 mg/m³ (provincial)', '2 mg/m³ (guidance)'),
      un: { no: '1814', name: 'Potassium hydroxide solution', cls: '8', pg: 'II' },
      storageClass: 'TRGS 510 class 8 (corrosive); protect below 12 °C',
      ppe: 'Butyl-rubber gloves; chemical splash goggles and face shield; acid-resistant apron.',
      flags: { caustic: true, noAluminium: true }, incompat: ['h2o2'],
      specialStore: 'Protect from freezing; corrosive to aluminium and light metals.',
      waste: 'corrosive alkaline', role: 'corrosive'
    },
    {
      id: 'butyl_acrylate', name: 'Butyl acrylate', cas: '141-32-2', ec: '205-480-7', index: '607-062-00-3',
      synonyms: ['n-butyl acrylate', 'butyl acrylate', 'acrylic acid butyl ester'],
      formula: 'C7H12O2', mw: '128.17', form: 'liquid', flash: 37, bp: 145, density: '0.90 g/cm³',
      storeMin: 15, storeMax: 25, freeze: -64, decomp: null,
      classes: ['skinIrrit2', 'eyeIrrit2', 'skinSens1', 'stotSe3'],
      scl: { skinSens1: { min: 0.1, h: 'H317', label: 'Skin Sens. 1' } },
      ateRef: 'No acute ATE supplied in the verified set — not used',
      ate: null,
      euH: [], aquatic: null, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'Supplier SDS / ECHA harmonised entry',
      oel: oel('No OSHA PEL — ACGIH 2 ppm (guidance)', 'No IOELV — national OEL (verify)', 'No EH40 value — verify', 'No TRGS 900 value — verify', 'Provincial OEL — verify', 'ACGIH 2 ppm (guidance)'),
      un: { no: '2348', name: 'Butyl acrylates, stabilised', cls: '3', pg: 'III' },
      storageClass: 'Cool, inhibited, temperature-monitored; TRGS 510 class 3',
      ppe: 'Butyl-rubber gloves; goggles; impervious clothing; avoid skin contact (sensitiser).',
      flags: { flam: true, inhibitor: 'MEHQ', polymerisable: true }, incompat: [],
      specialStore: 'Keep inhibited and within 15–25 °C. Monitor temperature; do not blanket with inert gas. Shelf life is limited.',
      waste: 'reactive monomer / flammable', role: 'monomer'
    },
    {
      id: 'melamine', name: 'Melamine', cas: '108-78-1', ec: '203-615-4', index: '612-101-00-9',
      synonyms: ['melamine', '1,3,5-triazine-2,4,6-triamine'],
      formula: 'C3H6N6', mw: '126.12', form: 'solid', flash: null, bp: null, density: '1.57 g/cm³',
      storeMin: 5, storeMax: 30, freeze: null, decomp: 345,
      classes: [], scl: {}, ate: null,
      ateRef: 'LD50 oral 3,160 mg/kg (reference value, not used as ATE)',
      euH: [], aquatic: null, iarc: 'IARC Group 2B (possibly carcinogenic to humans)',
      prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'Supplier SDS / PubChem / IARC',
      oel: oel('15 mg/m³ total dust (PNOR, OSHA)', 'No EU OEL — national value (verify)', 'No EH40 value — verify', 'No TRGS 900 value — verify', 'Provincial OEL — verify', 'No statutory OEL — ACGIH guidance'),
      un: { no: null, name: 'Not regulated for transport', cls: '—', pg: '—' },
      storageClass: 'Dry, ambient, away from acids and oxidisers',
      ppe: 'Dust mask (P2/P3), safety glasses, gloves; local exhaust ventilation.',
      flags: { dust: true, combustibleDust: true }, incompat: [],
      waste: 'melamine resin / dust', role: 'powder'
    },
    {
      id: 'tio2', name: 'Titanium dioxide', cas: '13463-67-7', ec: '236-675-5', index: '022-001-00-2',
      synonyms: ['titanium dioxide', 'TiO2', 'titania'],
      formula: 'TiO2', mw: '79.87', form: 'solid', flash: null, bp: null, density: '4.23 g/cm³',
      storeMin: 5, storeMax: 30, freeze: null, decomp: null,
      classes: [], scl: {}, ate: null,
      ateRef: 'LD50 oral >5,000 mg/kg; dermal >5,000 mg/kg; LC50 vapour >6.82 mg/L',
      euH: [], aquatic: null, iarc: 'IARC Group 2B (inhaled); EU harmonised classification annulled 1 Aug 2025',
      prop65: true, prop65Text: 'WARNING: This product can expose you to titanium dioxide, which is known to the State of California to cause cancer when inhaled. For more information go to www.P65Warnings.ca.gov.',
      sara: false, reach: [], seveso: null,
      tier: 'A', source: 'Supplier SDS / IARC / EU annulment note',
      oel: oel('15 mg/m³ total dust (PNOR, OSHA)', '10 mg/m³ inhalable (national, verify)', '10 mg/m³ inhalable (EH40, verify)', 'No TRGS 900 value — verify', 'Provincial OEL — verify', 'No statutory OEL — guidance'),
      un: { no: null, name: 'Not regulated for transport', cls: '—', pg: '—' },
      storageClass: 'Dry, ambient; avoid dust generation',
      ppe: 'P2/P3 dust mask, safety glasses, gloves; local exhaust ventilation.',
      flags: { dust: true, nanoRelevant: true }, incompat: [],
      waste: 'mineral powder', role: 'pigment / filler'
    },
    {
      id: 'quinoline', name: 'Quinoline', cas: '91-22-5', ec: '202-051-6', index: '613-033-00-6',
      synonyms: ['quinoline', '1-azanaphthalene', 'benzopyridine'],
      formula: 'C9H7N', mw: '129.16', form: 'liquid', flash: 101, bp: 237, density: '1.09 g/cm³',
      storeMin: 15, storeMax: 25, freeze: -15, decomp: null,
      classes: ['carc1B', 'eyeIrrit2', 'skinIrrit2'],
      scl: { carc1B: { min: 0.1, h: 'H350', label: 'Carc. 1B' } },
      ate: { oral: 331 }, ateRef: 'ATE oral 331 mg/kg (derive from LD50)',
      euH: [], aquatic: null, iarc: null, prop65: true,
      prop65Text: 'WARNING: This product can expose you to quinoline, which is known to the State of California to cause cancer. For more information go to www.P65Warnings.ca.gov.',
      sara: false, reach: [], seveso: null,
      tier: 'B', source: 'Established public data — verify current harmonised entry',
      oel: oel('No PEL — ACGIH TLV (verify)', 'No IOELV — national OEL (verify)', 'No EH40 value — verify', 'No TRGS 900 value — verify', 'Provincial OEL — verify', 'No statutory OEL — guidance'),
      un: { no: '2656', name: 'Quinoline', cls: '6.1', pg: 'III' },
      storageClass: 'TRGS 510 class 10 (combustible liquid); away from oxidisers',
      ppe: 'Nitrile gloves; goggles; impervious clothing; local exhaust ventilation.',
      flags: { combustible: true }, incompat: [], waste: 'toxic organic residue', role: 'carcinogen'
    },
    {
      id: 'ammonium_nitrate', name: 'Ammonium nitrate', cas: '6484-52-2', ec: '229-347-8', index: '—',
      synonyms: ['ammonium nitrate', 'AN', 'nitric acid ammonium salt'],
      formula: 'NH4NO3', mw: '80.04', form: 'solid', flash: null, bp: null, density: '1.72 g/cm³',
      storeMin: 5, storeMax: 30, freeze: null, decomp: 210,
      classes: [], scl: {}, ate: null,
      ateRef: 'No acute ATE used in this set',
      euH: [], aquatic: null, iarc: null, prop65: false, sara: false,
      reach: [], seveso: 'Seveso III / Annex I explosives precursor; licensing applies',
      tier: 'B', source: 'Established public data — verify current Annex I entry',
      oel: oel('15 mg/m³ total dust (PNOR, OSHA)', 'No EU OEL — national value (verify)', 'No EH40 value — verify', 'No TRGS 900 value — verify', 'Provincial OEL — verify', '15 mg/m³ (guidance)'),
      un: { no: '1942', name: 'Ammonium nitrate', cls: '5.1', pg: 'III' },
      storageClass: 'TRGS 510 class 5.1 (oxidising solid); segregated from fuels and acids',
      ppe: 'Dust mask, safety glasses, gloves; avoid contamination and confinement.',
      flags: { oxidiser: true, explosivePrecursor: true }, incompat: [],
      waste: 'oxidiser / fertiliser', role: 'oxidiser'
    },
    {
      /* ACCURACY PATCH A1 - water reference substance.
         Not classified, no pictogram, no signal word, no H/P code, no OEL,
         not regulated for transport, and no SDS duty is triggered. */
      id: 'water', name: 'Water', cas: '7732-18-5', ec: '231-791-2', index: '—',
      synonyms: ['water', 'aqua', 'dihydrogen monoxide'],
      formula: 'H2O', mw: '18.015', form: 'liquid', flash: null, bp: 100, density: '1.00 g/cm³',
      storeMin: 5, storeMax: 30, freeze: 0, decomp: null,
      classes: [], scl: {}, ate: null,
      ateRef: 'Not applicable — water is not a toxicant and no acute toxicity estimate is assigned',
      euH: [], aquatic: null, iarc: 'Not listed', prop65: false, sara: false,
      reach: [], seveso: null,
      tier: 'A', source: 'Supplier SDS / PubChem CID 962 / established physical data',
      oel: oel('No OSHA PEL — not applicable', 'No IOELV — not applicable', 'No EH40 WEL — not applicable', 'No TRGS 900 AGW — not applicable', 'No provincial OEL — not applicable', 'No OEL — not applicable'),
      un: { no: null, name: 'Not regulated for transport', cls: '—', pg: '—' },
      storageClass: 'Ambient, closed container; no special storage hazard',
      ppe: 'No special PPE beyond good industrial practice; safety glasses for splash.',
      flags: {}, incompat: [],
      waste: 'Aqueous effluent / water', role: 'carrier / diluent',
      a1: 'water', oelTier: 'none', sdsRequired: false
    },
    {
      /* ACCURACY PATCH A1 - butanone (MEK) reference substance.
         Annex VI Index 606-003-00-3; Flam. Liq. 2 H225, Eye Irrit. 2 H319,
         STOT SE 3 H336, EUH066; FP about -9 C; UN 1193 Class 3 PG II.
         The OELs are Tier C and are MEK values, never acetone/2-heptanone. */
      id: 'mek', name: 'Butanone (MEK)', cas: '78-93-3', ec: '201-159-0', index: '606-003-00-3',
      synonyms: ['butanone', 'methyl ethyl ketone', 'MEK', '2-butanone'],
      formula: 'C4H8O', mw: '72.11', form: 'liquid', flash: -9, bp: 79.6, density: '0.805 g/cm³',
      storeMin: 5, storeMax: 30, freeze: -86, decomp: null,
      classes: ['eyeIrrit2', 'stotSe3'], scl: {},
      ate: null, ateRef: 'LD50 oral about 2,737 mg/kg (reference value; not used as an ATE and not classified)',
      euH: ['EUH066'], aquatic: null, iarc: 'Not listed', prop65: false, sara: false,
      reach: [], seveso: null,
      tier: 'A', source: 'ECHA Annex VI Index 606-003-00-3 / supplier SDS / UN Model Regulations',
      oel: oel('200 ppm TWA / 300 ppm STEL (OSHA PEL / NIOSH REL; ACGIH TLV) — Tier C, verify',
        '200 ppm TWA / 300 ppm STEL (national IOELV check required) — Tier C, verify',
        '200 ppm TWA / 300 ppm STEL (EH40 check required) — Tier C, verify',
        '200 ppm TWA / 300 ppm STEL (TRGS 900 check required) — Tier C, verify',
        '200 ppm TWA / 300 ppm STEL (provincial check required) — Tier C, verify',
        '200 ppm TWA / 300 ppm STEL (ACGIH guidance) — Tier C, verify'),
      un: { no: '1193', name: 'Butanone (methyl ethyl ketone)', cls: '3', pg: 'II' },
      storageClass: 'TRGS 510 class 3 (flammable liquid); keep away from ignition sources and oxidisers',
      ppe: 'Butyl-rubber or PVA gloves; chemical splash goggles; organic-vapour respirator if ventilation is inadequate.',
      flags: { flam: true }, incompat: [],
      waste: 'Spent ketone solvent / flammable liquid', role: 'solvent',
      a1: 'mek', oelTier: 'C', sdsRequired: true
    }
  ];

  D.COMPONENTS = C;
  D.compById = function (id, custom) {
    var list = C.concat(custom || []);
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  };
  D.searchComp = function (q, custom) {
    q = String(q || '').toLowerCase().trim();
    var list = C.concat(custom || []);
    if (!q) return list;
    return list.filter(function (c) {
      var hay = [c.name, c.cas, c.ec, c.index, (c.synonyms || []).join(' '), c.formula].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  };

  /* reactive-group inference for user-supplied components */
  D.inferReactive = function (f) {
    f = f || {};
    var hay = [f.name, f.formula, f.cas, (f.synonyms || []).join(' ')].join(' ').toLowerCase();
    var g = [];
    function add(x) { if (g.indexOf(x) < 0) g.push(x); }
    if (/(hydrochloric|muriatic|\bhcl\b|sulfuric|sulphuric|h2so4|nitric|hno3|phosphoric|h3po4|acetic acid|formic acid|\bacid\b)/.test(hay)) add('acid');
    if (/(hydroxide|\bnaoh\b|\bkoh\b|caustic|\blye\b|\bammonia\b|\bamine\b)/.test(hay)) add('base');
    if (/(hypochlorite|bleach|\bnaocl\b)/.test(hay)) add('hypochlorite');
    if (/(cyanide|\bhcn\b|\bnacn\b|\bkcn\b)/.test(hay)) add('cyanide');
    if (/(sulfide|sulphide|\bh2s\b|\bna2s\b)/.test(hay)) add('sulfide');
    if (/(peroxide|\bh2o2\b)/.test(hay)) add('peroxide');
    if (/(nitrate|permanganate|dichromate|chlorate|perchlorate|hypochlorite|peroxide|ozone|oxidiser|oxidizer)/.test(hay)) add('oxidiser');
    if (/(acetone|ethanol|methanol|propanol|isopropanol|\bipa\b|solvent|toluene|xylene|hexane|heptane|benzene|ether|ester|ketone|aldehyde|acrylate|alcohol|organic)/.test(hay)) add('organic');
    if (/(^|\b)water(\b|$)|\bh2o\b/.test(hay)) add('water');
    if (/(sodium metal|potassium metal|lithium metal|calcium carbide|metal hydride|sodium hydride|acid chloride|thionyl chloride|phosphorus pentachloride)/.test(hay)) add('waterReactive');
    return g;
  };

  /* custom component factory - every custom row starts Tier C */
  D.makeCustom = function (f) {
    f = f || {};
    var classes = (f.classes || []).slice();
    var scl = {};
    if (f.sclClass && f.sclMin !== '' && f.sclMin != null) {
      scl[f.sclClass] = { min: Number(f.sclMin), max: f.sclMax === '' ? null : Number(f.sclMax), h: f.sclH || '', label: (D.HAZ[f.sclClass] || {}).label || f.sclClass, targets: f.targets ? String(f.targets).split(',').map(function (s) { return s.trim(); }) : [] };
    }
    var ate = {};
    ['oral', 'dermal', 'vapour', 'dust', 'gas'].forEach(function (r) {
      var v = f['ate_' + r];
      if (v !== '' && v != null && isFinite(Number(v))) ate[r] = Number(v);
    });
    var name = String(f.name || 'Unlisted component').trim();
    var casInfo = D.casStatus(f.cas);
    return {
      id: 'custom_' + name.toLowerCase().replace(/[^a-z0-9]+/g, '_') + '_' + Math.random().toString(36).slice(2, 6),
      name: name,
      cas: casInfo.ok ? casInfo.normalized : String(f.cas || '').trim(),
      casValid: casInfo.ok,
      casNormalized: casInfo.normalized,
      ec: f.ec || '', index: f.index || '',
      synonyms: String(f.synonyms || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean),
      formula: f.formula || '', mw: f.mw || '',
      form: f.form || 'liquid',
      flash: (f.flash === '' || f.flash == null || !isFinite(Number(f.flash))) ? null : Number(f.flash),
      bp: (f.bp === '' || f.bp == null || !isFinite(Number(f.bp))) ? null : Number(f.bp),
      density: f.density || '',
      storeMin: f.storeMin === '' ? null : Number(f.storeMin),
      storeMax: f.storeMax === '' ? null : Number(f.storeMax),
      freeze: f.freeze === '' ? null : Number(f.freeze),
      decomp: f.decomp === '' ? null : Number(f.decomp),
      classes: classes, scl: scl, special: f.special || null,
      ate: Object.keys(ate).length ? ate : null,
      ateRef: f.ateRef || (Object.keys(ate).length ? 'User-supplied ATE' : 'No ATE supplied'),
      euH: f.euh ? String(f.euh).split(',').map(function (s) { return s.trim(); }).filter(Boolean) : [],
      aquatic: f.aquaticM ? { acute: Number(f.aquaticM) >= 1 ? 1 : null, m: Number(f.aquaticM), chronic: null } : null,
      iarc: f.iarc || null, prop65: !!f.prop65, prop65Text: f.prop65Text || '',
      sara: false, reach: [], seveso: null,
      tier: 'C', source: 'User-supplied — unverified' + (f.sourceNote ? ' (' + f.sourceNote + ')' : ''),
      oel: oel('Verify — user data', 'Verify — user data', 'Verify — user data', 'Verify — user data', 'Verify — user data', 'Verify — user data'),
      un: { no: null, name: 'Not assigned — confirm with DGSA', cls: '—', pg: '—' },
      storageClass: f.storageClass || 'Not classified — user to confirm',
      ppe: f.ppe || 'User to specify',
      flags: {
        flam: !!f.flam, dust: f.form === 'powder' || f.form === 'solid', oxidiser: !!f.oxidiser,
        waterReactive: !!f.waterReactive, peroxideFormer: !!f.peroxideFormer,
        inhibitor: f.inhibitor || null, noAluminium: !!f.noAluminium, noMetal: !!f.noMetal
      },
      incompat: [], waste: f.waste || 'User to determine', role: f.role || 'component',
      reactive: (f.groups && f.groups.length) ? f.groups.slice() : D.inferReactive(f),
      custom: true, confirmed: false
    };
  };

  D.oelFor = function (comp, region) {
    var key = region;
    if (region === 'fr' || region === 'de' || region === 'es') key = 'eu';
    if (region === 'india') key = 'in';
    return (comp.oel && (comp.oel[key] || comp.oel.eu)) || 'No published statutory OEL — NON-STATUTORY';
  };
})();
