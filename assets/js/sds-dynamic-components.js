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
      flags: { flam: true }, incompat: [], waste: 'spent solvent', role: 'solvent',
      groups: ['G-KETONE', 'G-ALCOHOL'], groupsKnown: true, densityNum: 0.79, vp: 24,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'miscible',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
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
      flags: { flam: true }, incompat: [], waste: 'spent solvent', role: 'solvent',
      groups: ['G-ALCOHOL'], groupsKnown: true, densityNum: 0.789, vp: 5.8,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'miscible',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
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
      flags: { flam: true, toxic: true }, incompat: [], waste: 'spent solvent / toxic', role: 'solvent',
      groups: ['G-ALCOHOL'], groupsKnown: true, densityNum: 0.792, vp: 12.8,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'miscible',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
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
      flags: { flam: true, peroxideFormer: true }, incompat: [], waste: 'spent solvent', role: 'solvent',
      groups: ['G-ALCOHOL', 'G-PEROXIDE'], groupsKnown: true, densityNum: 0.786, vp: 4.4,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'miscible',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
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
      waste: 'oxidiser / peroxide', role: 'oxidiser',
      groups: ['G-OX-STRONG'], groupsKnown: true, densityNum: 1.11, vp: 0.2,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'miscible',
      atmosphere: 'air', venting: 'vented',
      stabilisers: [{ name: 'Ammonium nitrate', cas: '6484-52-2', pct: 0.006, role: 'stabiliser' }],
      restrictions: [], moistureSensitive: false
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
      waste: 'corrosive alkaline', role: 'corrosive',
      groups: ['G-BASE-STRONG'], groupsKnown: true, densityNum: 1.52, vp: 0.1,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'miscible',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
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
      waste: 'corrosive alkaline', role: 'corrosive',
      groups: ['G-BASE-STRONG'], groupsKnown: true, densityNum: 1.45, vp: 0.1,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'miscible',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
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
      waste: 'reactive monomer / flammable', role: 'monomer',
      groups: ['G-MONOMER'], groupsKnown: true, densityNum: 0.90, vp: 0.5,
      miscibility: 'immiscible', waterMiscibility: 'immiscible', solubility: 'slightly soluble',
      atmosphere: 'air', venting: 'vented',
      stabilisers: [{ name: 'MEHQ (4-methoxyphenol)', cas: '150-76-5', pct: 0.01, role: 'inhibitor' }],
      restrictions: [], moistureSensitive: false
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
      waste: 'melamine resin / dust', role: 'powder',
      groups: ['G-AMINE'], groupsKnown: true, densityNum: 1.57, vp: 0,
      miscibility: 'insoluble', waterMiscibility: 'insoluble', solubility: 'insoluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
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
      waste: 'mineral powder', role: 'pigment / filler',
      groups: [], groupsKnown: true, inert: true, densityNum: 4.23, vp: 0,
      miscibility: 'insoluble', waterMiscibility: 'insoluble', solubility: 'insoluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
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
      flags: { combustible: true }, incompat: [], waste: 'toxic organic residue', role: 'carcinogen',
      groups: ['G-AMINE'], groupsKnown: true, densityNum: 1.09, vp: 0.03,
      miscibility: 'partial', waterMiscibility: 'partial', solubility: 'slightly soluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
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
      waste: 'oxidiser / fertiliser', role: 'oxidiser',
      groups: ['G-OX-MOD'], groupsKnown: true, densityNum: 1.72, vp: 0,
      miscibility: 'soluble', waterMiscibility: 'soluble', solubility: 'soluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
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
      a1: 'water', oelTier: 'none', sdsRequired: false,
      groups: ['G-WATER'], groupsKnown: true, densityNum: 1.00, vp: 2.3,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'miscible',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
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
      a1: 'mek', oelTier: 'C', sdsRequired: true,
      groups: ['G-KETONE'], groupsKnown: true, densityNum: 0.805, vp: 10.5,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'miscible',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      id: 'hcl', name: 'Hydrochloric acid 32 %', cas: '7647-01-0', ec: '231-595-7', index: '017-002-01-X',
      synonyms: ['hydrochloric acid', 'muriatic acid', 'HCl', 'hydrogen chloride solution'],
      formula: 'HCl', mw: '36.46', form: 'liquid', flash: null, bp: 53, density: '1.16 g/cm³ (32 %)',
      storeMin: 5, storeMax: 30, freeze: -30, decomp: null,
      classes: ['skinCorr1'],
      scl: { skinCorr1B: { min: 1, h: 'H314', label: 'Skin Corr. 1B' } },
      ate: null, ateRef: 'Corrosive — acute toxicity study waived under CLP',
      euH: [], aquatic: null, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'Supplier SDS / ECHA harmonised entry',
      oel: oel('5 ppm ceiling (OSHA PEL)', '5 ppm / 8 mg/m³ (IOELV)', '5 ppm / 8 mg/m³ (EH40)', '2 ppm / 3 mg/m³ (TRGS 900)', '5 ppm ceiling (provincial)', '5 ppm (ACGIH guidance)'),
      un: { no: '1789', name: 'Hydrochloric acid', cls: '8', pg: 'II' },
      storageClass: 'TRGS 510 class 8 (corrosive); vented, acid-resistant containment',
      ppe: 'Butyl-rubber or neoprene gloves; chemical splash goggles and face shield; acid-resistant apron; acid-vapour respirator if ventilation is poor.',
      flags: { caustic: true, noMetal: true, fume: true }, incompat: [],
      waste: 'corrosive acidic', role: 'corrosive',
      groups: ['G-ACID-STRONG'], groupsKnown: true, densityNum: 1.16, vp: 1.0,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'miscible',
      atmosphere: 'air', venting: 'vented', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      id: 'acetic_anhydride', name: 'Acetic anhydride', cas: '108-24-7', ec: '203-291-4', index: '607-008-00-9',
      synonyms: ['acetic anhydride', 'ethanoic anhydride', 'acetyl oxide'],
      formula: 'C4H6O3', mw: '102.09', form: 'liquid', flash: 49, bp: 140, density: '1.08 g/cm³',
      storeMin: 5, storeMax: 25, freeze: -73, decomp: null,
      classes: ['skinCorr1'],
      scl: { skinCorr1B: { min: 1, h: 'H314', label: 'Skin Corr. 1B' } },
      ate: null, ateRef: 'Corrosive — acute toxicity study waived under CLP',
      euH: [], aquatic: null, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'Supplier SDS / ECHA harmonised entry',
      oel: oel('5 ppm ceiling (OSHA PEL, acetic anhydride)', '5 ppm / 20 mg/m³ (IOELV)', '5 ppm / 20 mg/m³ (EH40)', '5 ppm / 20 mg/m³ (TRGS 900)', '5 ppm ceiling (provincial)', '5 ppm (ACGIH guidance)'),
      un: { no: '1710', name: 'Acetic anhydride', cls: '8', pg: 'II' },
      storageClass: 'TRGS 510 class 8 (corrosive); dry, vented, acid-resistant containment',
      ppe: 'Butyl-rubber gloves; chemical splash goggles and face shield; acid-resistant apron; organic-vapour/acid-gas respirator.',
      flags: { flam: true, caustic: true, moistureSensitive: true }, incompat: [],
      waste: 'corrosive acidic / anhydride', role: 'corrosive',
      groups: ['G-ANHYDRIDE', 'G-WATER-REACTIVE'], groupsKnown: true, densityNum: 1.08, vp: 0.5,
      miscibility: 'partial', waterMiscibility: 'partial', solubility: 'reacts with water',
      atmosphere: 'air', venting: 'vented', stabilisers: [], restrictions: [], moistureSensitive: true
    },
    {
      id: 'mdi', name: 'Polymeric MDI (PMDI)', cas: '9016-87-9', ec: '618-498-9', index: '—',
      synonyms: ['polymeric diphenylmethane diisocyanate', 'PMDI', 'MDI', 'polymethylene polyphenyl isocyanate'],
      formula: 'variable', mw: 'variable', form: 'liquid', flash: 200, bp: null, density: '1.24 g/cm³',
      storeMin: 15, storeMax: 25, freeze: 15, decomp: null,
      classes: ['skinIrrit2', 'eyeIrrit2', 'skinSens1', 'stotSe3resp'],
      scl: { skinSens1: { min: 0.1, h: 'H317', label: 'Skin Sens. 1' } },
      ate: null, ateRef: 'No acute ATE supplied in the verified set — not used',
      euH: [], aquatic: null, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'B', source: 'Established public data / supplier technical data — verify current entry',
      oel: oel('No OSHA PEL — ACGIH 0.005 ppm TLV (guidance)', '0.005 ppm / 0.05 mg/m³ (IOELV)', '0.005 ppm / 0.05 mg/m³ (EH40)', '0.005 ppm / 0.05 mg/m³ (TRGS 900)', '0.005 ppm (provincial)', '0.005 ppm (ACGIH guidance)'),
      un: { no: '2206', name: 'Isocyanates, toxic, n.o.s. (polymeric MDI)', cls: '6.1', pg: 'III' },
      storageClass: 'Dry, inert, 15–25 °C; protect from moisture and crystallisation',
      ppe: 'Nitrile or butyl-rubber gloves; chemical splash goggles; impervious clothing; supplied-air or A-type respirator for isocyanate vapour.',
      flags: { moistureSensitive: true, isocyanate: true }, incompat: [],
      waste: 'reactive isocyanate residue', role: 'component',
      groups: ['G-ISOCYANATE', 'G-WATER-REACTIVE'], groupsKnown: true, densityNum: 1.24, vp: 0.0001,
      miscibility: 'immiscible', waterMiscibility: 'immiscible', solubility: 'insoluble',
      atmosphere: 'inert', venting: 'vented', stabilisers: [], restrictions: [], moistureSensitive: true
    },
    {
      /* Coating library - solvent-borne enamel ingredients. Classification from
         the supplier SDS §3 / ECHA Annex VI Index; physical values not carried
         by the records are established public data marked verify (Tier B). */
      id: 'butanol', name: '1-Butanol', cas: '71-36-3', ec: '200-751-6', index: '603-004-00-6',
      synonyms: ['n-butanol', 'butan-1-ol', 'n-butyl alcohol', '1-butanol'],
      formula: 'C4H10O', mw: '74.12', form: 'liquid', flash: 35, bp: 117.7, density: '0.81 g/cm³',
      storeMin: 5, storeMax: 30, freeze: -90, decomp: null,
      classes: ['skinIrrit2', 'eyeDam1', 'stotSe3', 'stotSe3resp'],
      scl: {},
      ate: { oral: 2292, dermal: 3400, vapour: 24.66 },
      ateRef: 'LD50 oral 2292 mg/kg; dermal 3400 mg/kg; LC50 inhalation 24.66 mg/L (4 h) - SIAM SDS §11',
      euH: [], aquatic: null, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'B', source: 'ECHA Annex VI Index 603-004-00-6 + SIAM SDS §3; physical values to verify',
      oel: oel('Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL'),
      un: { no: '1120', name: 'Butanols', cls: '3', pg: 'III' },
      storageClass: 'TRGS 510 class 3 (flammable liquid)',
      ppe: 'Butyl-rubber gloves; splash goggles; organic-vapour respirator if ventilation is poor.',
      flags: { flam: true }, incompat: [], waste: 'spent solvent', role: 'solvent',
      groups: ['G-ALCOHOL'], groupsKnown: true, densityNum: 0.81, vp: 0.6,
      miscibility: 'partial', waterMiscibility: 'partial', solubility: 'soluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      id: 'butyl_acetate', name: 'Butyl acetate', cas: '123-86-4', ec: '204-658-1', index: '607-025-00-1',
      synonyms: ['n-butyl acetate', 'acetic acid butyl ester', 'butyl ethanoate'],
      formula: 'C6H12O2', mw: '116.16', form: 'liquid', flash: 22, bp: 126.1, density: '0.88 g/cm³',
      storeMin: 5, storeMax: 30, freeze: -78, decomp: null,
      classes: ['stotSe3'], euH: ['EUH066'], scl: {},
      ate: { oral: 12789, dermal: 14112, vapour: 23.4 },
      ateRef: 'LD50 oral 12789 mg/kg; dermal 14112 mg/kg; LC50 inhalation 23.4 mg/L (4 h) - SIAM SDS §11',
      aquatic: null, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'B', source: 'SIAM SDS §3 / established public data - verify',
      oel: oel('Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL'),
      un: { no: '1123', name: 'Butyl acetates', cls: '3', pg: 'II' },
      storageClass: 'TRGS 510 class 3 (flammable liquid)',
      ppe: 'Butyl-rubber gloves; splash goggles; organic-vapour respirator if ventilation is poor.',
      flags: { flam: true }, incompat: [], waste: 'spent solvent', role: 'solvent',
      groups: ['G-ORGANIC-FUEL'], groupsKnown: true, densityNum: 0.88, vp: 1.2,
      miscibility: 'partial', waterMiscibility: 'partial', solubility: 'slightly soluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      id: 'toluene', name: 'Toluene', cas: '108-88-3', ec: '203-625-9', index: '601-021-00-3',
      synonyms: ['methylbenzene', 'toluol', 'phenylmethane'],
      formula: 'C7H8', mw: '92.14', form: 'liquid', flash: 4.4, bp: 110.6, density: '0.867 g/cm³',
      storeMin: 5, storeMax: 30, freeze: -95, decomp: null,
      classes: ['skinIrrit2', 'stotSe3', 'aspTox1', 'repr2', 'stotRe2'],
      scl: {},
      ate: { oral: 5580, dermal: 12124, vapour: 28.1 },
      ateRef: 'LD50 oral 5580 mg/kg; dermal 12124 mg/kg; LC50 inhalation 28.1 mg/L (4 h) - SIAM SDS §11',
      euH: [], aquatic: null, iarc: 'IARC Group 3 (not classifiable as to carcinogenicity to humans)', prop65: true,
      prop65Text: 'WARNING: This product can expose you to toluene, which is known to the State of California to cause birth defects or other reproductive harm. For more information go to www.P65Warnings.ca.gov.',
      sara: false, reach: [], seveso: null,
      tier: 'B', source: 'ECHA Annex VI Index 601-021-00-3 / SIAM SDS §3; physical values to verify',
      oel: oel('Verify - national OEL', '50 ppm / 192 mg/m³ (8 h); 100 ppm / 384 mg/m³ STEL (IOELV) - verify', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'No Indian statutory value in the seeded set; EU IOELV 50 ppm (192 mg/m³) 8 h / 100 ppm (384 mg/m³) STEL and ACGIH TLV 20 ppm as references - verify with DGFASLI/state factory inspectorate'),
      oelTier: 'C',
      un: { no: '1294', name: 'Toluene', cls: '3', pg: 'II' },
      storageClass: 'TRGS 510 class 3 (flammable liquid); away from oxidisers',
      ppe: 'PVA or butyl-rubber gloves; splash goggles; organic-vapour respirator if ventilation is poor.',
      flags: { flam: true }, incompat: [], waste: 'spent solvent', role: 'solvent',
      groups: ['G-ORGANIC-FUEL'], groupsKnown: true, densityNum: 0.867, vp: 2.9,
      miscibility: 'miscible', waterMiscibility: 'immiscible', solubility: 'insoluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      id: 'acid_brown_355', name: 'C.I. Acid Brown 355', cas: '84989-26-4', ec: '284-915-2', index: '—',
      synonyms: ['acid brown 355', 'acid dye'],
      formula: 'variable', mw: 'variable', form: 'powder', flash: null, bp: null, density: '',
      storeMin: 5, storeMax: 30, freeze: null, decomp: null,
      classes: ['eyeDam1'],
      aquatic: { acute: null, m: null, chronic: 3 },
      scl: {},
      ate: { oral: 5792, dermal: 5500 },
      ateRef: 'LD50 oral 5792 mg/kg; dermal 5500 mg/kg; LC50 inhalation >5 mg/L (4 h) - SIAM SDS §11',
      euH: [], iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'B', source: 'SIAM SDS §3 / supplier data - verify',
      oel: oel('Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL'),
      un: { no: null, name: 'Not assigned - confirm with DGSA', cls: '—', pg: '—' },
      storageClass: 'Dry, ventilated; avoid dust',
      ppe: 'Dust mask, goggles, gloves; avoid dust generation.',
      flags: { dust: true }, incompat: [], waste: 'dye residue', role: 'pigment',
      groups: ['G-ORGANIC-FUEL'], groupsKnown: true, densityNum: null, vp: null,
      miscibility: 'soluble', waterMiscibility: 'soluble', solubility: 'soluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      id: 'zenolide', name: 'Zenolide', cas: '54982-83-1', ec: '259-423-6', index: '—',
      synonyms: ['fragrance ingredient', 'macrocyclic musk'],
      formula: 'variable', mw: 'variable', form: 'solid', flash: null, bp: null, density: '',
      storeMin: 5, storeMax: 30, freeze: null, decomp: null,
      classes: [],
      aquatic: { acute: 1, m: 1, chronic: null },
      scl: {},
      ate: { oral: 4500 },
      ateRef: 'LD50 oral 4500 mg/kg; dermal >2000 mg/kg; LC50 inhalation >20 mg/L (4 h) - SIAM SDS §11',
      euH: [], iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'B', source: 'SIAM SDS §3 / supplier data - verify',
      oel: oel('Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL'),
      un: { no: null, name: 'Not assigned - confirm with DGSA', cls: '—', pg: '—' },
      storageClass: 'Cool, dry, sealed',
      ppe: 'Gloves, goggles; dust mask if powder.',
      flags: {}, incompat: [], waste: 'fragrance residue', role: 'component',
      groups: ['G-ORGANIC-FUEL'], groupsKnown: true, densityNum: null, vp: null,
      miscibility: 'miscible', waterMiscibility: 'insoluble', solubility: 'soluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      id: 'distillate_phenols', name: 'Distillate phenols (coal tar)', cas: '84989-06-0', ec: '284-895-5', index: '648-122-00-9',
      synonyms: ['coal tar distillate', 'phenol distillate'],
      formula: 'variable', mw: 'variable', form: 'liquid', flash: null, bp: null, density: '',
      storeMin: null, storeMax: null, freeze: null, decomp: null,
      classes: ['carc1B', 'muta1B'],
      scl: {},
      ate: null,
      ateRef: 'LD50 oral >2000 mg/kg; dermal >2000 mg/kg; LC50 inhalation >5 mg/L (4 h) - reference values, not used as ATE',
      euH: [], aquatic: null, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'B', source: 'ECHA Annex VI Index 648-122-00-9 / SIAM SDS §3 - verify',
      oel: oel('Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL'),
      un: { no: null, name: 'Not assigned - confirm with DGSA', cls: '—', pg: '—' },
      storageClass: 'Cool, dry, ventilated; away from oxidisers',
      ppe: 'Nitrile gloves; goggles; impervious clothing; local exhaust ventilation.',
      flags: { toxic: true }, incompat: [], waste: 'coal tar residue', role: 'component',
      groups: ['G-PHENOL'], groupsKnown: true, densityNum: 1.05, vp: 0.01,
      miscibility: 'miscible', waterMiscibility: 'immiscible', solubility: 'insoluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      id: 'sodium_hypochlorite', name: 'Sodium hypochlorite', cas: '7681-52-9', ec: '231-668-3', index: '017-001-00-5',
      synonyms: ['bleach', 'sodium hypochlorite solution', 'hypochlorite'], formula: 'NaClO', mw: '74.44', form: 'liquid', flash: null, bp: null, density: '1.21 g/cm³',
      storeMin: 5, storeMax: 30, freeze: -15, decomp: 40,
      classes: ['oxLiq1', 'skinCorr1B', 'eyeDam1'], scl: {},
      ate: { oral: 5800, dermal: 10000 },
      ateRef: 'LD50 oral 5800 mg/kg; dermal 10000 mg/kg (estimated)',
      euH: [], aquatic: { acute: 1, m: 1, chronic: 2 }, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'B', source: 'Supplier SDS / ECHA registration',
      oel: oel('Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL'),
      un: { no: '1791', name: 'Hypochlorite solution', cls: '8', pg: 'II' },
      storageClass: 'Cool, ventilated, away from acids and organics',
      ppe: 'Butyl-rubber gloves; chemical splash goggles and face shield; acid-resistant apron.',
      flags: { oxidiser: true, caustic: true }, incompat: [], waste: 'oxidising liquid', role: 'disinfectant',
      groups: ['G-HYPOCHLORITE'], groupsKnown: true, densityNum: 1.21, vp: 0.5,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'soluble',
      atmosphere: 'air', venting: 'vented', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      id: 'toluene_new', name: 'Toluene', cas: '108-88-3', ec: '203-625-9', index: '601-021-00-3',
      synonyms: ['methylbenzene', 'toluol', 'phenylmethane'], formula: 'C7H8', mw: '92.14', form: 'liquid', flash: 4.4, bp: 110.6, density: '0.867 g/cm³',
      storeMin: 5, storeMax: 30, freeze: -95, decomp: null,
      classes: ['flam2', 'aspTox1', 'repr2', 'stotRe2', 'skinIrrit2', 'stotSe3'],
      scl: {}, ate: { oral: 5580, dermal: 12124, vapour: 28.1 },
      ateRef: 'LD50 oral 5580 mg/kg; dermal 12124 mg/kg; LC50 inhalation 28.1 mg/L (4 h) - SIAM SDS §11',
      euH: [], aquatic: null, iarc: 'IARC Group 3 (not classifiable as to carcinogenicity to humans)', prop65: true, sara: false, reach: [], seveso: null,
      tier: 'B', source: 'ECHA Annex VI Index 601-021-00-3 / SIAM SDS §3; physical values to verify',
      oel: oel('Verify - national OEL', '50 ppm / 192 mg/m³ (8 h); 100 ppm / 384 mg/m³ STEL (IOELV) - verify', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'No Indian statutory value in the seeded set; EU IOELV 50 ppm (192 mg/m³) 8 h / 100 ppm (384 mg/m³) STEL and ACGIH TLV 20 ppm as references - verify with DGFASLI/state factory inspectorate'),
      oelTier: 'C',
      un: { no: '1294', name: 'Toluene', cls: '3', pg: 'II' },
      storageClass: 'TRGS 510 class 3 (flammable liquid); away from oxidisers',
      ppe: 'PVA or butyl-rubber gloves; splash goggles; organic-vapour respirator if ventilation is poor.',
      flags: { flam: true }, incompat: [], waste: 'spent solvent', role: 'solvent',
      groups: ['G-ORGANIC-FUEL'], groupsKnown: true, densityNum: 0.867, vp: 2.9,
      miscibility: 'miscible', waterMiscibility: 'immiscible', solubility: 'insoluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      id: 'aluminium_powder', name: 'Aluminium powder', cas: '7429-90-5', ec: '231-072-3', index: '013-001-00-9',
      synonyms: ['aluminium powder', 'aluminum powder', 'aluminium dust'], formula: 'Al', mw: '26.98', form: 'solid', flash: null, bp: null, density: '2.70 g/cm³',
      storeMin: 15, storeMax: 30, freeze: null, decomp: null,
      classes: ['flam1'], scl: {}, ate: null,
      ateRef: 'Not flammable as dust; dust explosion risk (Kst 130 bar·m/s) - reference',
      euH: [], aquatic: null, iarc: null, prop65: false, sara: false, reach: [], seveso: 'Seveso III / Annex I explosives precursor; licensing applies',
      tier: 'B', source: 'Supplier SDS / ECHA registration',
      oel: oel('Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL'),
      un: { no: '1309', name: 'Aluminium powder', cls: '4.1', pg: 'II' },
      storageClass: 'Cool, dry, segregated from water and acids',
      ppe: 'Dust mask (P2/P3), goggles, gloves; explosion-proof equipment for dust handling.',
      flags: { flam: true }, incompat: [], waste: 'metal dust', role: 'metal powder',
      groups: ['G-METAL-POWDER'], groupsKnown: true, densityNum: 2.70, vp: null,
      miscibility: 'immiscible', waterMiscibility: 'immiscible', solubility: 'insoluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: true
    },
    {
      id: 'sodium_sulfide', name: 'Sodium sulfide', cas: '1313-82-2', ec: '215-105-9', index: '016-005-00-1',
      synonyms: ['sodium sulfide', 'Na2S', 'sodium sulphide'], formula: 'Na2S', mw: '78.04', form: 'solid', flash: null, bp: null, density: '1.86 g/cm³',
      storeMin: 5, storeMax: 30, freeze: null, decomp: null,
      classes: ['metCorr1', 'skinCorr1B', 'aquaticAcute1'], scl: {},
      ate: { oral: 200, dermal: 250 },
      ateRef: 'LD50 oral 200 mg/kg; dermal 250 mg/kg (estimated)',
      euH: [], aquatic: { acute: 1, m: 10, chronic: 2 }, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'B', source: 'Supplier SDS / ECHA registration',
      oel: oel('Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL'),
      un: { no: '1849', name: 'Sodium sulfide, solid', cls: '8', pg: 'II' },
      storageClass: 'Cool, dry, ventilated; away from acids',
      ppe: 'Butyl-rubber gloves; chemical splash goggles; face shield; acid-resistant apron.',
      flags: { caustic: true, toxic: true }, incompat: [], waste: 'alkaline sulphide waste', role: 'reagent',
      groups: ['G-SULFIDE'], groupsKnown: true, densityNum: 1.86, vp: null,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'soluble',
      atmosphere: 'air', venting: 'vented', stabilisers: [], restrictions: [], moistureSensitive: true
    },
    {
      id: 'citric_acid', name: 'Citric acid', cas: '77-92-9', ec: '201-069-1', index: '607-709-00-2',
      synonyms: ['citric acid', '2-hydroxypropane-1,2,3-tricarboxylic acid'], formula: 'C6H8O7', mw: '192.12', form: 'solid', flash: null, bp: null, density: '1.66 g/cm³',
      storeMin: 5, storeMax: 30, freeze: null, decomp: 175,
      classes: ['eyeIrrit2'], scl: {}, ate: { oral: 3000, dermal: 2000 },
      ateRef: 'LD50 oral 3000 mg/kg; dermal 2000 mg/kg (estimated)',
      euH: [], aquatic: null, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'Supplier SDS / Food grade',
      oel: oel('Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL'),
      un: { no: 'Not regulated', name: 'Not regulated for transport', cls: '—', pg: '—' },
      storageClass: 'Cool, dry, ventilated',
      ppe: 'Dust mask (P2/P3), safety glasses, gloves',
      flags: { dust: true }, incompat: [], waste: 'organic acid waste', role: 'acidulant',
      groups: ['G-ACID-WEAK'], groupsKnown: true, densityNum: 1.66, vp: null,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'soluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      id: 'thf', name: 'Tetrahydrofuran (THF)', cas: '109-99-9', ec: '203-726-3', index: '603-029-00-7',
      synonyms: ['THF', 'tetrahydrofuran', 'oxolane'], formula: 'C4H8O', mw: '72.11', form: 'liquid', flash: -14, bp: 66, density: '0.889 g/cm³',
      storeMin: 5, storeMax: 30, freeze: -108, decomp: null,
      classes: ['flam2', 'perox1', 'eyeIrrit2', 'stotSe3'], scl: { perox1: { min: 0.1, h: 'H317', label: 'Peroxide former' } },
      ate: { oral: 1650, dermal: 2900, vapour: 55 },
      ateRef: 'LD50 oral 1650 mg/kg; dermal 2900 mg/kg; LC50 inhalation 55 mg/L (4 h) - reference values',
      euH: [], aquatic: { acute: 3, chronic: 3 }, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'Supplier SDS / ECHA harmonised entry',
      oel: oel('50 ppm TWA (OSHA PEL)', '50 ppm / 150 mg/m³ (IOELV)', '50 ppm TWA (EH40)', '50 ppm / 150 mg/m³ (TRGS 900)', '50 ppm (provincial)', '50 ppm (ACGIH guidance)'),
      un: { no: '2056', name: 'Tetrahydrofuran', cls: '3', pg: 'II' },
      storageClass: 'TRGS 510 class 3 (flammable liquid); peroxide former, cool, vented',
      ppe: 'Butyl-rubber gloves; safety goggles; organic-vapour respirator; peroxide testing required.',
      flags: { flam: true, peroxideFormer: true }, incompat: [], waste: 'spent solvent', role: 'solvent',
      groups: ['G-ETHER', 'G-PEROXIDE'], groupsKnown: true, densityNum: 0.889, vp: 18,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'soluble',
      atmosphere: 'air', venting: 'vented', stabilisers: ['BHT'], restrictions: [], moistureSensitive: true
    },
    {
      id: 'acetaldehyde', name: 'Acetaldehyde', cas: '75-07-0', ec: '200-836-8', index: '605-003-00-1',
      synonyms: ['ethanal', 'acetaldehyde'], formula: 'C2H4O', mw: '44.05', form: 'liquid', flash: -39, bp: 20.2, density: '0.788 g/cm³',
      storeMin: -20, storeMax: 30, freeze: -123, decomp: null,
      classes: ['flam1', 'carc1B', 'eyeIrrit2', 'skinIrrit2', 'stotSe3'], scl: { carc1B: { min: 0.5, h: 'H350', label: 'Carc. 1B' } },
      ate: { oral: 661, dermal: 3540, vapour: 13.3 },
      ateRef: 'LD50 oral 661 mg/kg; dermal 3540 mg/kg; LC50 inhalation 13.3 mg/L (4 h) - reference values',
      euH: [], aquatic: { acute: 3, chronic: 2 }, iarc: 'IARC Group 2B (possibly carcinogenic to humans)', prop65: true, sara: false, reach: [], seveso: null,
      tier: 'B', source: 'ECHA Annex VI / Supplier SDS',
      oel: oel('25 ppm TWA (OSHA PEL)', '25 ppm / 45 mg/m³ (IOELV)', '25 ppm TWA (EH40)', '25 ppm / 45 mg/m³ (TRGS 900)', '25 ppm (provincial)', '25 ppm (ACGIH guidance)'),
      un: { no: '1089', name: 'Acetaldehyde', cls: '3', pg: 'I' },
      storageClass: 'TRGS 510 class 1 (flammable liquid); cool, vented, peroxide testing',
      ppe: 'Butyl-rubber gloves; safety goggles; organic-vapour respirator.',
      flags: { flam: true, peroxideFormer: true }, incompat: [], waste: 'spent solvent', role: 'solvent',
      groups: ['G-ALDEHYDE'], groupsKnown: true, densityNum: 0.788, vp: 74,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'soluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      id: 'ammonia_solution', name: 'Ammonia solution (25 %)', cas: '1336-21-6', ec: '231-635-3', index: '007-001-00-9',
      synonyms: ['ammonia solution', 'ammonium hydroxide', 'aqua ammonia'], formula: 'NH3·H2O', mw: '35.05', form: 'liquid', flash: null, bp: -33, density: '0.91 g/cm³',
      storeMin: 5, storeMax: 25, freeze: -57, decomp: null,
      classes: ['skinCorr1B', 'eyeDam1', 'aquaticAcute1', 'stotSe3resp'], scl: {},
      ate: { oral: 350, dermal: 1000 },
      ateRef: 'LD50 oral 350 mg/kg; dermal 1000 mg/kg (estimated)',
      euH: ['EUH071'], aquatic: { acute: 1, m: 1, chronic: 1 }, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'Supplier SDS / ECHA registration',
      oel: oel('25 ppm TWA (OSHA PEL)', '20 ppm / 14 mg/m³ (IOELV)', '20 ppm / 14 mg/m³ (EH40)', '20 ppm / 14 mg/m³ (TRGS 900)', '20 ppm (provincial)', '20 ppm (ACGIH guidance)'),
      un: { no: '2672', name: 'Ammonia solution', cls: '8', pg: 'II' },
      storageClass: 'Cool, ventilated; pressure vessel if concentrated',
      ppe: 'Butyl-rubber gloves; chemical splash goggles and face shield; acid-resistant apron; full-face respirator with ammonia cartridge.',
      flags: { caustic: true, toxic: true }, incompat: [], waste: 'ammoniacal waste', role: 'reagent',
      groups: ['G-AMINE'], groupsKnown: true, densityNum: 0.91, vp: 8.6,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'soluble',
      atmosphere: 'air', venting: 'vented', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      id: 'sodium_borohydride', name: 'Sodium borohydride', cas: '16940-66-2', ec: '231-120-3', index: '005-001-00-6',
      synonyms: ['NaBH4', 'sodium borohydride', 'sodium tetrahydridoborate'], formula: 'NaBH4', mw: '37.83', form: 'solid', flash: null, bp: null, density: '1.07 g/cm³',
      storeMin: 5, storeMax: 30, freeze: null, decomp: 140,
      classes: ['flam1', 'waterReactive1'], scl: {}, ate: { oral: 1600 },
      ateRef: 'LD50 oral 1600 mg/kg; reacts violently with water - reference',
      euH: ['EUH014', 'EUH029'], aquatic: { acute: 1, m: 1, chronic: 1 }, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'B', source: 'Supplier SDS / ECHA registration',
      oel: oel('Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL'),
      un: { no: '1426', name: 'Sodium borohydride', cls: '4.3', pg: 'I' },
      storageClass: 'Cool, dry, inerted; protect from moisture',
      ppe: 'Butyl-rubber gloves; chemical splash goggles; face shield; dry sand for spill.',
      flags: { flam: true, waterReactive: true }, incompat: [], waste: 'reducing agent residue', role: 'reducing agent',
      groups: ['G-REDUCING', 'G-WATER-REACTIVE'], groupsKnown: true, densityNum: 1.07, vp: null,
      miscibility: 'reacts', waterMiscibility: 'reacts', solubility: 'reacts with water',
      atmosphere: 'inert', venting: 'inerted', stabilisers: [], restrictions: [], moistureSensitive: true
    },
    {
      id: 'sodium_cyanide', name: 'Sodium cyanide', cas: '143-33-9', ec: '206-115-0', index: '006-005-00-1',
      synonyms: ['NaCN', 'sodium cyanide'], formula: 'NaCN', mw: '49.01', form: 'solid', flash: null, bp: null, density: '1.60 g/cm³',
      storeMin: 5, storeMax: 30, freeze: null, decomp: null,
      classes: ['acuteTox1', 'aquaticAcute1', 'metCorr1'], scl: {},
      ate: { oral: 6.4, dermal: 10, vapour: 5 },
      ateRef: 'LD50 oral 6.4 mg/kg; dermal 10 mg/kg; LC50 inhalation 5 mg/L (4 h) - reference values',
      euH: ['EUH032'], aquatic: { acute: 1, m: 10, chronic: 1 }, iarc: null, prop65: true, sara: false, reach: [], seveso: 'Seveso III / Annex I named substance at ≥5 %',
      tier: 'A', source: 'Supplier SDS / ECHA registration',
      oel: oel('5 mg/m³ TWA (OSHA PEL)', '1 mg/m³ / 0.45 mg/m³ (IOELV)', '5 mg/m³ / 1 mg/m³ (EH40)', '5 mg/m³ / 0.45 mg/m³ (TRGS 900)', '5 mg/m³ (provincial)', '5 mg/m³ (ACGIH guidance)'),
      un: { no: '1689', name: 'Sodium cyanide', cls: '6.1', pg: 'I' },
      storageClass: 'Cool, dry, ventilated; cyanide antidote on site',
      ppe: 'Butyl-rubber gloves; chemical splash goggles; face shield; full-face respirator with cyanide cartridge.',
      flags: { toxic: true }, incompat: [], waste: 'cyanide waste', role: 'reagent',
      groups: ['G-CYANIDE'], groupsKnown: true, densityNum: 1.60, vp: null,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'soluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      id: 'phenol', name: 'Phenol', cas: '108-95-2', ec: '203-632-7', index: '604-001-00-8',
      synonyms: ['phenol', 'hydroxybenzene', 'carbolic acid'], formula: 'C6H6O', mw: '94.11', form: 'solid', flash: 79, bp: 181.7, density: '1.07 g/cm³',
      storeMin: 5, storeMax: 30, freeze: 41, decomp: null,
      classes: ['skinCorr1B', 'eyeDam1', 'acuteTox3', 'muta1B', 'repr2', 'stotRe2'], scl: { muta1B: { min: 0.5, h: 'H340', label: 'Muta. 1B' } },
      ate: { oral: 317, dermal: 630, vapour: 10.1 },
      ateRef: 'LD50 oral 317 mg/kg; dermal 630 mg/kg; LC50 inhalation 10.1 mg/L (4 h) - reference values',
      euH: [], aquatic: { acute: 3, chronic: 2 }, iarc: 'IARC Group 3 (not classifiable as to carcinogenicity to humans)', prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'ECHA Annex VI Index 604-001-00-8 / Supplier SDS',
      oel: oel('5 ppm TWA (OSHA PEL)', '1 ppm / 3.8 mg/m³ (IOELV)', '5 ppm / 3.8 mg/m³ (EH40)', '5 ppm / 3.8 mg/m³ (TRGS 900)', '5 ppm (provincial)', '5 ppm (ACGIH guidance)'),
      un: { no: '2312', name: 'Phenol', cls: '6.1', pg: 'II' },
      storageClass: 'Cool, dry, ventilated; away from oxidisers',
      ppe: 'Butyl-rubber gloves; chemical splash goggles; face shield; organic-vapour respirator.',
      flags: { caustic: true, toxic: true }, incompat: [], waste: 'phenol waste', role: 'reagent',
      groups: ['G-PHENOL'], groupsKnown: true, densityNum: 1.07, vp: 0.4,
      miscibility: 'miscible', waterMiscibility: 'partial', solubility: 'soluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      id: 'benzoyl_peroxide', name: 'Benzoyl peroxide', cas: '94-36-0', ec: '202-327-6', index: '617-008-00-5',
      synonyms: ['BPO', 'benzoyl peroxide', 'dibenzoyl peroxide'], formula: 'C14H10O4', mw: '242.23', form: 'solid', flash: null, bp: 103, density: '1.33 g/cm³',
      storeMin: 5, storeMax: 25, freeze: null, decomp: 50,
      classes: ['oxSol1', 'skinSens1', 'eyeIrrit2', 'skinIrrit2', 'stotSe3'], scl: { oxSol1: { min: 1, h: 'H242', label: 'Ox. Sol. 1' } },
      ate: { oral: 5000, dermal: 5000 },
      ateRef: 'LD50 oral >5000 mg/kg; dermal >5000 mg/kg; not classified for acute toxicity',
      euH: ['EUH044'], aquatic: { acute: 2, chronic: 2 }, iarc: null, prop65: false, sara: false, reach: [], seveso: 'Seveso III / Annex I named substance at ≥50 % (verify)',
      tier: 'B', source: 'Supplier SDS / ECHA registration',
      oel: oel('Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL'),
      un: { no: '3108', name: 'Benzoyl peroxide', cls: '5.2', pg: 'II' },
      storageClass: 'Cool, dry, ventilated; away from heat and contamination',
      ppe: 'Dust mask (P2/P3), safety glasses, gloves; avoid friction and heat.',
      flags: { oxidiser: true }, incompat: [], waste: 'organic peroxide waste', role: 'initiator',
      groups: ['G-PEROXIDE'], groupsKnown: true, densityNum: 1.33, vp: null,
      miscibility: 'insoluble', waterMiscibility: 'insoluble', solubility: 'insoluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      /* Ethylenediamine — genuine reactive aliphatic amine for R20/R24/R25 */
      id: 'ethylenediamine', name: 'Ethylenediamine', cas: '107-15-3', ec: '203-468-6', index: '612-055-00-5',
      synonyms: ['1,2-diaminoethane', 'EDA', 'ethylenediamine'],
      formula: 'C2H8N2', mw: '60.10', form: 'liquid', flash: 34, bp: 116.5, density: '0.90 g/cm³',
      storeMin: 5, storeMax: 30, freeze: 8.5, decomp: null,
      classes: ['skinCorr1B', 'eyeDam1', 'skinSens1', 'acuteTox4', 'repr2'], scl: {},
      ate: { oral: 1070, dermal: 1480, vapour: 5.1 },
      ateRef: 'LD50 oral 1070 mg/kg; dermal 1480 mg/kg; LC50 vapour 5.1 mg/L (4 h) - reference values',
      euH: [], aquatic: { acute: 2, chronic: 2 }, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'ECHA registration / Supplier SDS',
      oel: oel('10 ppm TWA (OSHA PEL)', '10 ppm / 25 mg/m³ (IOELV)', '10 ppm / 25 mg/m³ (EH40)', '10 ppm / 25 mg/m³ (TRGS 900)', '10 ppm (provincial)', '10 ppm (ACGIH guidance)'),
      un: { no: '1604', name: 'Ethylenediamine', cls: '8', pg: 'II' },
      storageClass: 'Cool, ventilated; away from oxidisers and acids',
      ppe: 'Butyl-rubber gloves; chemical splash goggles and face shield; acid-resistant apron; organic-vapour respirator.',
      flags: { caustic: true, toxic: true }, incompat: [], waste: 'amine waste', role: 'reagent',
      groups: ['G-AMINE'], groupsKnown: true, densityNum: 0.90, vp: 1.2,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'soluble',
      atmosphere: 'air', venting: 'vented', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      /* Sodium hypochlorite — unlocks R04, R10, R24 */
      id: 'sodium_hypochlorite', name: 'Sodium hypochlorite', cas: '7681-52-9', ec: '231-668-3', index: '017-002-00-4',
      synonyms: ['NaOCl', 'bleach', 'hypochlorite solution'],
      formula: 'NaClO', mw: '74.44', form: 'liquid', flash: null, bp: 101, density: '1.21 g/cm³ (12 %)',
      storeMin: 5, storeMax: 25, freeze: -15, decomp: null,
      classes: ['metCorr1', 'skinCorr1B', 'eyeDam1', 'acuteTox4', 'aquaticAcute1'], scl: {},
      ate: { oral: 2000, dermal: 10000, vapour: 10.5 },
      ateRef: 'LD50 oral 2000 mg/kg; dermal 10000 mg/kg; LC50 vapour 10.5 mg/L (4 h) - reference values',
      euH: ['EUH031'], aquatic: { acute: 1, m: 10, chronic: 1 }, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'ECHA registration / Supplier SDS',
      oel: oel('Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL'),
      un: { no: '1791', name: 'Hypochlorite solution', cls: '8', pg: 'II' },
      storageClass: 'Cool, ventilated; away from acids and amines',
      ppe: 'Butyl-rubber or neoprene gloves; chemical splash goggles and face shield; acid-resistant apron; chlorine cartridge respirator.',
      flags: { oxidiser: true, caustic: true }, incompat: [], waste: 'oxidiser / hypochlorite waste', role: 'reagent',
      groups: ['G-HYPOCHLORITE', 'G-OX-STRONG'], groupsKnown: true, densityNum: 1.21, vp: 0.5,
      miscibility: 'miscible', waterMiscibility: 'miscible', solubility: 'soluble',
      atmosphere: 'air', venting: 'vented', stabilisers: [], restrictions: [], moistureSensitive: false
    },
    {
      /* Aluminium powder — unlocks R13 */
      id: 'aluminium_powder', name: 'Aluminium powder', cas: '7429-90-5', ec: '231-072-3', index: '013-001-00-6',
      synonyms: ['Al powder', 'aluminum powder', 'aluminium metal powder'],
      formula: 'Al', mw: '26.98', form: 'solid', flash: null, bp: 2470, density: '2.70 g/cm³',
      storeMin: 5, storeMax: 30, freeze: null, decomp: null,
      classes: ['flamSol1', 'waterReactive2'], scl: {},
      ate: { oral: 15900, dermal: null, vapour: null },
      ateRef: 'LD50 oral >15900 mg/kg; water-reactive - reference values',
      euH: ['EUH014'], aquatic: { acute: 1, m: 1, chronic: 1 }, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'ECHA registration / Supplier SDS',
      oel: oel('15 mg/m³ TWA (OSHA PEL, total dust)', '10 mg/m³ (IOELV)', '10 mg/m³ (EH40)', '1.25 mg/m³ (TRGS 900, Al respirable)', '10 mg/m³ (provincial)', '1 mg/m³ (ACGIH guidance, respirable)'),
      un: { no: '1309', name: 'Aluminium powder', cls: '4.3', pg: 'II' },
      storageClass: 'Cool, dry, inerted; protect from moisture and acids',
      ppe: 'Dust mask (P2/P3), safety glasses, gloves; dry sand for spill.',
      flags: { flam: true, waterReactive: true }, incompat: [], waste: 'metal powder waste', role: 'component',
      groups: ['G-METAL-POWDER'], groupsKnown: true, densityNum: 2.70, vp: null,
      miscibility: 'immiscible', waterMiscibility: 'reacts', solubility: 'insoluble',
      atmosphere: 'inert', venting: 'inerted', stabilisers: [], restrictions: [], moistureSensitive: true
    },
    {
      /* Sodium sulfide — unlocks R03, R09 */
      id: 'sodium_sulfide', name: 'Sodium sulfide', cas: '1313-82-2', ec: '215-211-5', index: '016-005-00-1',
      synonyms: ['Na2S', 'sodium sulfide', 'sodium sulphide'],
      formula: 'Na2S', mw: '78.04', form: 'solid', flash: null, bp: null, density: '1.86 g/cm³',
      storeMin: 5, storeMax: 30, freeze: null, decomp: null,
      classes: ['skinCorr1B', 'eyeDam1', 'acuteTox3', 'aquaticAcute1'], scl: {},
      ate: { oral: 200, dermal: 500, vapour: null },
      ateRef: 'LD50 oral 200 mg/kg; dermal 500 mg/kg; reference values',
      euH: ['EUH031'], aquatic: { acute: 1, m: 10, chronic: 1 }, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'ECHA registration / Supplier SDS',
      oel: oel('Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL'),
      un: { no: '1382', name: 'Sodium sulfide, anhydrous', cls: '4.2 + 8', pg: 'II' },
      storageClass: 'Cool, dry, inerted; protect from moisture and acids',
      ppe: 'Butyl-rubber gloves; chemical splash goggles and face shield; H2S detection; supplied-air respirator.',
      flags: { caustic: true, waterReactive: true, toxic: true }, incompat: [], waste: 'sulfide waste', role: 'reagent',
      groups: ['G-SULFIDE', 'G-WATER-REACTIVE'], groupsKnown: true, densityNum: 1.86, vp: null,
      miscibility: 'miscible', waterMiscibility: 'reacts', solubility: 'soluble',
      atmosphere: 'inert', venting: 'vented', stabilisers: [], restrictions: [], moistureSensitive: true
    },
    {
      /* Citric acid — unlocks R08, R09, R10, R12 */
      id: 'citric_acid', name: 'Citric acid', cas: '77-92-9', ec: '201-069-1', index: '607-594-00-8',
      synonyms: ['2-hydroxypropane-1,2,3-tricarboxylic acid', 'citric acid monohydrate'],
      formula: 'C6H8O7', mw: '192.12', form: 'solid', flash: null, bp: 175, density: '1.66 g/cm³',
      storeMin: 5, storeMax: 30, freeze: null, decomp: 175,
      classes: ['eyeIrrit2'], scl: {},
      ate: { oral: 5400, dermal: null, vapour: null },
      ateRef: 'LD50 oral 5400 mg/kg; reference values',
      euH: [], aquatic: { acute: null, m: null, chronic: null }, iarc: null, prop65: false, sara: false, reach: [], seveso: null,
      tier: 'A', source: 'ECHA registration / Supplier SDS',
      oel: oel('Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL', 'Verify - national OEL'),
      un: { no: null, name: 'Not regulated for transport', cls: '—', pg: '—' },
      storageClass: 'Cool, dry, ventilated; away from strong bases',
      ppe: 'Nitrile gloves; safety goggles; dust mask if powder.',
      flags: { }, incompat: [], waste: 'organic acid waste', role: 'reagent',
      groups: ['G-ACID-WEAK'], groupsKnown: true, densityNum: 1.66, vp: null,
      miscibility: 'soluble', waterMiscibility: 'soluble', solubility: 'soluble',
      atmosphere: 'air', venting: 'closed', stabilisers: [], restrictions: [], moistureSensitive: false
    },
  ];

  D.COMPONENTS = C;
  /* Legacy entity keys kept for saved drafts and deep links. The records themselves
     keep their canonical ids; the alias only resolves them. */
  var COMPONENT_ALIASES = { mel: 'melamine', ba: 'butyl_acrylate' };
  D.COMPONENT_ALIASES = COMPONENT_ALIASES;
  D.compById = function (id, custom) {
    var key = COMPONENT_ALIASES[id] || id;
    var list = C.concat(custom || []);
    for (var i = 0; i < list.length; i++) if (list[i].id === key) return list[i];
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
  /* Audit — CAS lookup for the unlisted-component dialog: find a seeded or
     custom record by CAS number (hyphens/spaces ignored), so entering just
     a CAS can fill the whole record. */
  D.compByCas = function (cas, custom) {
    var key = String(cas || '').replace(/[^0-9]/g, '');
    if (!key) return null;
    var list = C.concat(custom || []);
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].cas || '').replace(/[^0-9]/g, '') === key) return list[i];
    }
    return null;
  };
  /* Display naming for fetched chemicals: PubChem synonyms are often
     lowercase ("toluene", "acetic acid"). Sentence-case the first letter for
     display while leaving acronyms (TNT) and mixed-case names (HCl) alone. */
  D.prettyChemicalName = function (s) {
    var t = String(s || '').trim().replace(/\s+/g, ' ');
    if (!t) return t;
    if (/[A-Z]/.test(t) && t === t.toUpperCase()) return t;
    return t.charAt(0).toUpperCase() + t.slice(1);
  };
  /* Pick the most display-worthy common name from a synonym list: prefer a
     short, plain name (ideally capitalised, no locant digits/commas) over a
     systematic IUPAC-style string. */
  D.pickCommonName = function (syns) {
    var best = '', bestScore = -1e9;
    (syns || []).forEach(function (raw) {
      var s = String(raw || '').trim();
      if (!s || s.length < 3 || s.length > 60 || !/^[A-Za-z]/.test(s)) return;
      var score = 0;
      if (/^[A-Z]/.test(s)) score += 1;
      if (!/\d/.test(s)) score += 2; else score -= 2;
      if (!/,/.test(s)) score += 1;
      var words = s.split(/\s+/).length;
      if (words <= 3) score += 2; else if (words > 5) score -= 2;
      if (s.length <= 24) score += 1;
      /* a plain lowercase common name (toluene, mesitylene) beats a
         capitalised systematic synonym (Phenylmethane) for display */
      if (/^[a-z][a-z0-9 \-']*$/.test(s)) score += 2;
      if (words === 1 && /^[A-Za-z]+$/.test(s)) score += 1;
      if (score > bestScore) { bestScore = score; best = s; }
    });
    return best || String((syns || [])[0] || '');
  };

  /* ------------------------------------------------------------------
     PART 6 STEP 1 — published physical data for single-substance products.
     Seeded from the supplier SDS records already in D.COMPONENTS (each
     record cites its own source). Provenance rule: a value carried by a
     Tier A component record keeps Tier A and cites that record; anything
     the records do not carry (pH strings, bulk density, test-method
     labels, published glove breakthrough) is Tier B with verify:true.
     Nothing here is silently Tier A. Values follow the component record
     where one exists; the record wins over any secondary table.
     ------------------------------------------------------------------ */
  function pubCell(c, value, opts) {
    opts = opts || {};
    if (value == null || value === '') return null;
    var tierA = !!(c && c.tier === 'A' && opts.inRecord !== false);
    return {
      value: value,
      num: opts.num != null ? opts.num : null,
      method: opts.method || '',
      tier: tierA ? 'A' : 'B',
      verify: !tierA,
      source: tierA
        ? ((c.source || 'Supplier SDS') + ' §9')
        : (opts.source || 'Public reference data — check it before use')
    };
  }
  var PUBLISHED = {};
  (function buildPublished() {
    function cell(id, value, opts) { return pubCell(D.compById(id), value, opts); }
    /* acetone — record flash -17, bp 56, density 0.79; UN 1090 II */
    PUBLISHED.acetone = {
      flash: cell('acetone', '−17 °C', { num: -17, method: 'closed cup' }),
      bp: cell('acetone', '56.0 °C', { num: 56 }),
      density: cell('acetone', '0.79 g/cm³', { num: 0.79 }),
      ph: cell('acetone', '5–6 @ 395 g/l', { inRecord: false, source: 'Supplier SDS §9 (aqueous preparation) — check it' }),
      un: cell('acetone', 'UN 1090', {}), pg: 'II',
      glove: cell('acetone', 'Butyl rubber, 480 min / 0.7 mm', { inRecord: false, source: 'Published glove data (supplier SDS §8.2) — confirm against your glove and use conditions' })
    };
    /* ethanol — flash 13, bp 78, density 0.789; UN 1170 II */
    PUBLISHED.ethanol = {
      flash: cell('ethanol', '13 °C', { num: 13, method: 'closed cup' }),
      bp: cell('ethanol', '78 °C', { num: 78 }),
      density: cell('ethanol', '0.789 g/cm³', { num: 0.789 }),
      un: cell('ethanol', 'UN 1170', {}), pg: 'II'
    };
    /* methanol — flash 10–11, bp 64.7, density 0.792; UN 1230 II */
    PUBLISHED.methanol = {
      flash: cell('methanol', '10–11 °C', { num: 10.5, method: 'closed cup' }),
      bp: cell('methanol', '64.7 °C', { num: 64.7 }),
      density: cell('methanol', '0.792 g/cm³', { num: 0.792 }),
      un: cell('methanol', 'UN 1230', {}), pg: 'II'
    };
    /* isopropyl alcohol — flash 12, bp 82–83, density 0.786 (record); UN 1219 II */
    PUBLISHED.ipa = {
      flash: cell('ipa', '12 °C', { num: 12, method: 'closed cup' }),
      bp: cell('ipa', '82–83 °C', { num: 82.5 }),
      density: cell('ipa', '0.786 g/cm³', { num: 0.786 }),
      un: cell('ipa', 'UN 1219', {}), pg: 'II'
    };
    /* MEK — flash -9, bp 79.6, density 0.805; UN 1193 II */
    PUBLISHED.mek = {
      flash: cell('mek', '−9 °C', { num: -9, method: 'closed cup' }),
      bp: cell('mek', '79.6 °C', { num: 79.6 }),
      density: cell('mek', '0.805 g/cm³', { num: 0.805 }),
      un: cell('mek', 'UN 1193', {}), pg: 'II'
    };
    /* hydrogen peroxide 30 % — not combustible; bp 107; density 1.11; pH 2–4; UN 2014 */
    PUBLISHED.h2o2 = {
      flash: cell('h2o2', 'not combustible', {}),
      bp: cell('h2o2', '107 °C', { num: 107 }),
      density: cell('h2o2', '1.11 g/cm³', { num: 1.11 }),
      ph: cell('h2o2', '2–4', { inRecord: false, source: 'Supplier SDS §9 — check it' }),
      un: cell('h2o2', 'UN 2014 (5.1 + 8)', {}), pg: 'II'
    };
    /* sodium hydroxide 50 % — non-combustible; bp 142; density 1.52 (record); pH 14; UN 1824 II */
    PUBLISHED.naoh = {
      flash: cell('naoh', 'non-combustible', {}),
      bp: cell('naoh', '142 °C', { num: 142 }),
      density: cell('naoh', '1.52 g/cm³ (50 %)', { num: 1.52 }),
      ph: cell('naoh', '14', { inRecord: false, source: 'Supplier SDS §9 — check it' }),
      un: cell('naoh', 'UN 1824', {}), pg: 'II'
    };
    /* potassium hydroxide 45 % — non-combustible; density 1.45; pH 14; UN 1814 II */
    PUBLISHED.koh = {
      flash: cell('koh', 'non-combustible', {}),
      bp: null,
      density: cell('koh', '1.45 g/cm³', { num: 1.45 }),
      ph: cell('koh', '14', { inRecord: false, source: 'Supplier SDS §9 — check it' }),
      un: cell('koh', 'UN 1814', {}), pg: 'II'
    };
    /* hydrochloric acid 32 % — non-combustible; density 1.16; pH <1; UN 1789 II */
    PUBLISHED.hcl = {
      flash: cell('hcl', 'non-combustible', {}),
      bp: null,
      density: cell('hcl', '1.16 g/cm³ (32 %)', { num: 1.16 }),
      ph: cell('hcl', '< 1', { inRecord: false, source: 'Supplier SDS §9 — check it' }),
      un: cell('hcl', 'UN 1789', {}), pg: 'II'
    };
    /* titanium dioxide — not applicable flash; fusion range; density 4.23 (record); bulk 850; pH 6 */
    PUBLISHED.tio2 = {
      flash: cell('tio2', 'not applicable', {}),
      bp: cell('tio2', '2500–3000 °C (fusion range; no true boiling point)', { inRecord: false, source: 'Public reference data — check it' }),
      density: cell('tio2', '4.23 g/cm³', { num: 4.23 }),
      bulk: cell('tio2', '850 kg/m³', { inRecord: false, source: 'Supplier SDS §9 (bulk density) — check it' }),
      ph: cell('tio2', '6 (slurry, 10 % in water)', { inRecord: false, source: 'Public reference data — check it' }),
      un: cell('tio2', 'not regulated for transport', {}), pg: '—',
      glove: cell('tio2', 'Nitrile, 480 min / 0.11 mm', { inRecord: false, source: 'Published glove data (supplier SDS §8.2) — confirm against your glove and use conditions' })
    };
    /* melamine — not applicable; decomposes > 345 °C; density 1.57 */
    PUBLISHED.melamine = {
      flash: cell('melamine', 'not applicable', {}),
      bp: cell('melamine', 'decomposes above 345 °C', { num: null }),
      density: cell('melamine', '1.57 g/cm³', { num: 1.57 }),
      un: cell('melamine', 'not regulated for transport', {}), pg: '—'
    };
    /* butyl acrylate — flash 36–37 closed cup; bp 145; density 0.90 (record); UN 2348 III */
    PUBLISHED.butyl_acrylate = {
      flash: cell('butyl_acrylate', '36–37 °C', { num: 37, method: 'closed cup' }),
      bp: cell('butyl_acrylate', '145 °C', { num: 145 }),
      density: cell('butyl_acrylate', '0.90 g/cm³', { num: 0.9 }),
      un: cell('butyl_acrylate', 'UN 2348', {}), pg: 'III'
    };
    /* acetic anhydride — flash 49 (record); bp 140 (record); density 1.08; UN 1710 record entry */
    PUBLISHED.acetic_anhydride = {
      flash: cell('acetic_anhydride', '49 °C', { num: 49, method: 'closed cup' }),
      bp: cell('acetic_anhydride', '140 °C', { num: 140 }),
      density: cell('acetic_anhydride', '1.08 g/cm³', { num: 1.08 }),
      un: cell('acetic_anhydride', 'UN 1710', {}), pg: 'II'
    };
    /* polymeric MDI — flash >200; density 1.24 (record); Tier B record → every cell Tier B */
    PUBLISHED.mdi = {
      flash: cell('mdi', '> 200 °C', { num: 200 }),
      bp: null,
      density: cell('mdi', '1.24 g/cm³', { num: 1.24 }),
      un: cell('mdi', 'UN 2206', {}), pg: 'III'
    };
    /* quinoline — flash 101; bp 237; density 1.09; UN 2656 III; Tier B record */
    PUBLISHED.quinoline = {
      flash: cell('quinoline', '101 °C', { num: 101 }),
      bp: cell('quinoline', '237 °C', { num: 237 }),
      density: cell('quinoline', '1.09 g/cm³', { num: 1.09 }),
      un: cell('quinoline', 'UN 2656', {}), pg: 'III'
    };
    /* ammonium nitrate — non-combustible; decomposes; density 1.72; UN 1942 III */
    PUBLISHED.ammonium_nitrate = {
      flash: cell('ammonium_nitrate', 'non-combustible', {}),
      bp: cell('ammonium_nitrate', 'decomposes before boiling', { num: null }),
      density: cell('ammonium_nitrate', '1.72 g/cm³', { num: 1.72 }),
      un: cell('ammonium_nitrate', 'UN 1942', {}), pg: 'III'
    };
    /* water — not applicable; bp 100; density 1.00; pH 7 */
    PUBLISHED.water = {
      flash: cell('water', 'not applicable', {}),
      bp: cell('water', '100 °C', { num: 100 }),
      density: cell('water', '1.00 g/cm³', { num: 1 }),
      ph: cell('water', '7', { inRecord: false, source: 'Established public data' }),
      un: cell('water', 'not regulated for transport', {}), pg: '—'
    };
  })();
  D.PUBLISHED = PUBLISHED;
  D.publishedRow = function (id) { return PUBLISHED[id] || null; };
  /* Flat text of a published cell, e.g. "−17 °C · closed cup". */
  D.publishedText = function (cell) {
    if (!cell) return '';
    return cell.value + (cell.method ? ' · ' + cell.method : '');
  };

  /* Solution-strength labelling: seeded solutions must display their
     strength everywhere the component is named. */
  var SOLUTION_STRENGTH = {
    naoh: { pct: 50, solute: 'NaOH', stabilised: false },
    koh: { pct: 45, solute: 'KOH', stabilised: false },
    hcl: { pct: 32, solute: 'HCl', stabilised: false },
    h2o2: { pct: 30, solute: 'H₂O₂', stabilised: true }
  };
  D.SOLUTION_STRENGTH = SOLUTION_STRENGTH;
  D.strengthDisplay = function (c) {
    if (!c) return '';
    var s = SOLUTION_STRENGTH[c.id];
    if (!s) return c.name;
    var base = String(c.name).replace(/\s*\d+(?:[.,]\d+)?\s*%.*$/, '');
    return base + ' ' + s.pct + ' % (' + (s.stabilised ? 'stabilised' : 'aqueous') + ')';
  };

  /* Reactive-group inference for user-supplied components. The result is
     expressed in the stable G-* taxonomy used by the fixed rule matrix.
     Inference is a convenience only: an empty result is not "inert" and
     forces the validity gate to UNDETERMINED. */
  D.inferReactive = function (f) {
    f = f || {};
    var hay = [f.name, f.formula, f.cas, Array.isArray(f.synonyms) ? f.synonyms.join(' ') : String(f.synonyms || '')].join(' ').toLowerCase();
    var g = [];
    function add(x) { if (g.indexOf(x) < 0) g.push(x); }
    if (/(hydrochloric|muriatic|\bhcl\b|sulfuric|sulphuric|h2so4|nitric|\bhno3\b|phosphoric|\bh3po4\b|perchloric|trifluoroacetic)/.test(hay)) add('G-ACID-STRONG');
    else if (/(acetic acid|formic acid|citric acid|oxalic acid|weak acid|\bacid\b)/.test(hay)) add('G-ACID-WEAK');
    if (/(hydroxide|\bnaoh\b|\bkoh\b|\blioh\b|caustic|\blye\b|alkali)/.test(hay)) add('G-BASE-STRONG');
    if (/(amine|ammonia|\bnh3\b|melamine|ethanolamine|diethylamine|triethylamine)/.test(hay)) add('G-AMINE');
    if (/(hypochlorite|bleach|\bnaocl\b|\bclo-\b)/.test(hay)) add('G-HYPOCHLORITE');
    if (/(cyanide|\bhcn\b|\bnacn\b|\bkcn\b)/.test(hay)) add('G-CYANIDE');
    if (/(sulfide|sulphide|\bh2s\b|\bna2s\b)/.test(hay)) add('G-SULFIDE');
    if (/(sodium metal|potassium metal|lithium metal|calcium carbide|metal hydride|sodium hydride|acid chloride|thionyl chloride|phosphorus pentachloride)/.test(hay)) add('G-WATER-REACTIVE');
    if (/(acetone|butanone|methyl ethyl ketone|\bmek\b|ketone|cyclohexanone|mibk)/.test(hay)) add('G-KETONE');
    else if (/(formaldehyde|acetaldehyde|aldehyde|glutaraldehyde)/.test(hay)) add('G-ALDEHYDE');
    else if (/(methanol|ethanol|propanol|isopropanol|\bipa\b|butanol|glycol|alcohol)/.test(hay)) add('G-ALCOHOL');
    else if (/(acrylate|methacrylate|styrene|vinyl acetate|monomer)/.test(hay)) add('G-MONOMER');
    else if (/(isocyanate|\bmdi\b|\btdi\b|\bhdi\b)/.test(hay)) add('G-ISOCYANATE');
    else if (/(anhydride|acid chloride|acetyl chloride)/.test(hay)) add('G-ANHYDRIDE');
    else if (/(ether|thf|dioxane|diethyl ether|mtbe)/.test(hay)) add('G-ETHER');
    else if (/(phenol|cresol|resorcinol)/.test(hay)) add('G-PHENOL');
    else if (/(metal powder|aluminium powder|aluminum powder|zinc dust|magnesium powder|iron powder)/.test(hay)) add('G-METAL-POWDER');
    else if (/(toluene|xylene|hexane|heptane|benzene|solvent|ester|organic|petroleum|naphtha)/.test(hay)) add('G-ORGANIC-FUEL');
    if (!g.length && /(permanganate|dichromate|chlorate|perchlorate|ozone|hydrogen peroxide|peroxide|oxidiser|oxidizer|persulfate|perborate)/.test(hay)) add('G-OX-STRONG');
    else if (!g.length && /(nitrate|nitrite|oxidiser|oxidizer)/.test(hay)) add('G-OX-MOD');
    if (/(^|\b)water(\b|$)|\bh2o\b|aqueous/.test(hay) && !/peroxide/.test(hay)) add('G-WATER');
    return g;
  };

  function customNumber(v) {
    if (v === '' || v == null) return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }
  function customDensity(v) {
    if (v == null) return null;
    if (typeof v === 'number') return isFinite(v) && v > 0 ? v : null;
    var m = /([0-9]+(?:[.,][0-9]+)?)/.exec(String(v));
    if (!m) return null;
    var n = Number(String(m[1]).replace(',', '.'));
    return isFinite(n) && n > 0 ? n : null;
  }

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
    var explicitGroups = [];
    (f.groups || []).forEach(function (raw) {
      var code = D.gateNormalizeGroup ? D.gateNormalizeGroup(raw) : String(raw || '').trim();
      if (code && explicitGroups.indexOf(code) < 0) explicitGroups.push(code);
    });
    var inert = !!(f.inert || f.inertGroup);
    var inferred = (explicitGroups.length || inert) ? [] : D.inferReactive(f);
    var groups = inert ? [] : (explicitGroups.length ? explicitGroups : inferred);
    var groupsKnown = inert || groups.length > 0;
    var misc = String(f.miscibility || 'unknown').toLowerCase();
    var waterMisc = String(f.waterMiscibility || (misc !== 'unknown' ? misc : 'unknown')).toLowerCase();
    var stabilisers = Array.isArray(f.stabilisers) ? f.stabilisers.slice() : [];
    if (!stabilisers.length && String(f.stabiliserName || '').trim() && isFinite(Number(f.stabiliserPct))) {
      stabilisers.push({ name: String(f.stabiliserName).trim(), cas: String(f.stabiliserCas || '').trim(), pct: Number(f.stabiliserPct), role: f.stabiliserRole || 'stabiliser' });
    }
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
      densityNum: f.densityNum != null && isFinite(Number(f.densityNum)) ? Number(f.densityNum) : customDensity(f.density),
      vp: customNumber(f.vp),
      storeMin: customNumber(f.storeMin),
      storeMax: customNumber(f.storeMax),
      freeze: customNumber(f.freeze),
      decomp: customNumber(f.decomp),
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
      groups: groups.slice(), groupsKnown: groupsKnown, inert: inert,
      miscibility: misc, waterMiscibility: waterMisc, solubility: String(f.solubility || 'unknown').toLowerCase(),
      atmosphere: String(f.atmosphere || 'air').toLowerCase(), venting: String(f.venting || 'closed').toLowerCase(),
      stabilisers: stabilisers, restrictions: Array.isArray(f.restrictions) ? f.restrictions.slice() : [],
      moistureSensitive: !!(f.moistureSensitive || f.waterReactive),
      reactive: groups.slice(),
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
