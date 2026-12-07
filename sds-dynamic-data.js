/* Dynamic SDS engine - core data: regions, schemas, statements, rule catalogue.
   Plain script, no build step. Exposes window.SDSD. */
(function () {
  'use strict';
  var D = window.SDSD = window.SDSD || {};

  /* ---------- schemas: denominators are computed, never typed as results ---------- */
  function buildSchema(spec) {
    var out = [];
    Object.keys(spec).forEach(function (n) {
      spec[n].forEach(function (s) { out.push(n + '.' + s); });
    });
    return out;
  }

  var SCHEMAS = {
    global: buildSchema({
      1: ['1', '2', '3', '4'], 2: ['1', '2', '3'], 3: ['1', '2'],
      4: ['1', '2', '3'], 5: ['1', '2', '3'], 6: ['1', '2', '3', '4'],
      7: ['1', '2', '3'], 8: ['1', '2'], 9: ['1', '2', '3'],
      10: ['1', '2', '3', '4', '5', '6'], 11: ['1', '2'],
      12: ['1', '2', '3', '4', '5', '6'], 13: ['1', '2'],
      14: ['1', '2', '3', '4', '5', '6'], 15: ['1', '2'], 16: ['1', '2', '3']
    }),
    eu: buildSchema({
      1: ['1', '2', '3', '4'], 2: ['1', '2', '3'], 3: ['1', '2'],
      4: ['1', '2', '3'], 5: ['1', '2', '3'], 6: ['1', '2', '3', '4'],
      7: ['1', '2', '3'], 8: ['1', '2', '3'], 9: ['1', '2', '3'],
      10: ['1', '2', '3', '4', '5', '6'], 11: ['1', '2'],
      12: ['1', '2', '3', '4', '5', '6', '7'], 13: ['1', '2'],
      14: ['1', '2', '3', '4', '5', '6', '7'], 15: ['1', '2'], 16: ['1', '2', '3']
    }),
    uk: buildSchema({
      1: ['1', '2', '3', '4'], 2: ['1', '2', '3'], 3: ['1', '2'],
      4: ['1', '2', '3'], 5: ['1', '2', '3'], 6: ['1', '2', '3', '4'],
      7: ['1', '2', '3'], 8: ['1', '2'], 9: ['1', '2'],
      10: ['1', '2', '3', '4', '5'], 11: ['1'], 12: ['1', '2', '3', '4', '5', '6'],
      13: ['1'], 14: ['1', '2', '3', '4', '5', '6'], 15: ['1', '2'], 16: ['1', '2', '3']
    }),
    us: buildSchema({
      1: ['1', '2', '3', '4', '5'], 2: ['1', '2', '3'], 3: ['1', '2'],
      4: ['1', '2', '3'], 5: ['1', '2', '3'], 6: ['1', '2', '3', '4'],
      7: ['1', '2', '3'], 8: ['1', '2'], 9: ['1', '2', '3'],
      10: ['1', '2', '3', '4', '5'], 11: ['1', '2'],
      12: ['1', '2', '3', '4', '5'], 13: ['1', '2'],
      14: ['1', '2', '3', '4', '5', '6'], 15: ['1', '2', '3'], 16: ['1', '2']
    }),
    ca: buildSchema({
      1: ['1', '2', '3', '4'], 2: ['1', '2', '3'], 3: ['1', '2'],
      4: ['1', '2', '3'], 5: ['1', '2', '3'], 6: ['1', '2', '3', '4'],
      7: ['1', '2', '3'], 8: ['1', '2'], 9: ['1', '2'],
      10: ['1', '2', '3', '4', '5'], 11: ['1', '2'],
      12: ['1', '2', '3', '4', '5'], 13: ['1'],
      14: ['1', '2', '3', '4', '5'], 15: ['1', '2'], 16: ['1', '2']
    }),
    in: buildSchema({
      1: ['1', '2', '3', '4', '5'], 2: ['1', '2', '3'], 3: ['1', '2'],
      4: ['1', '2', '3'], 5: ['1', '2', '3'], 6: ['1', '2', '3', '4'],
      7: ['1', '2', '3'], 8: ['1', '2', '3'], 9: ['1', '2', '3'],
      10: ['1', '2', '3', '4', '5', '6'], 11: ['1', '2'],
      12: ['1', '2', '3', '4', '5', '6', '7'], 13: ['1', '2'],
      14: ['1', '2', '3', '4', '5', '6', '7'], 15: ['1', '2', '3'], 16: ['1', '2']
    })
  };
  D.SCHEMAS = SCHEMAS;
  D.schemaFor = function (regionKey) {
    var r = D.REGIONS[regionKey];
    return SCHEMAS[(r && r.schemaKey) || 'global'] || SCHEMAS.global;
  };
  D.schemaCount = function (regionKey) { return D.schemaFor(regionKey).length; };
  D.sectionSchemaCount = function (regionKey, n) {
    var pre = String(n) + '.';
    return D.schemaFor(regionKey).filter(function (x) { return x.indexOf(pre) === 0; }).length;
  };

  /* ---------- region overlays ---------- */
  D.REGIONS = {
    global: {
      label: 'Global / GHS', short: 'Global', schemaKey: 'global',
      schema: 'GHS 10th revised edition (indicative)', lang: 'English', langCode: 'en',
      legal: 'GHS 10th revised edition; ISO 11014:2010; UN Model Regulations 23rd revised edition',
      oel: 'ACGIH TLV / NIOSH REL (guidance, not statute)',
      oelAuthority: 'ACGIH TLVs and BEIs', oelEdition: '2025 edition, accessed 2026-12-07',
      waste: 'Local hazardous-waste determination; no single code system',
      transport: 'UN Model Regulations; mode-specific rules apply',
      emergency: 'Local emergency services; CHEMTREC +1 703 527 3887',
      note: 'Internal draft / cross-border reference only. Confirm the destination market before issue.'
    },
    india: {
      label: 'India', short: 'India', schemaKey: 'in',
      schema: 'BIS IS 17889:2022 / MSIHC Schedule 9 (named elements)', lang: 'English', langCode: 'en',
      legal: 'BIS IS 17889:2022; Manufacture, Storage and Import of Hazardous Chemical Rules 1989 (MSIHC) Schedule 9; OSH&WC Code 2020',
      oel: 'No single statutory OEL table in IS 17889; ACGIH TLV as guidance (NON-STATUTORY)',
      oelAuthority: 'IS 17889 / MSIHC (no statutory OEL); ACGIH guidance', oelEdition: 'IS 17889:2022; ACGIH 2025',
      waste: 'HOWM Rules 2016 / CPCB hazardous-waste categories',
      transport: 'CMVR / PESO licensing; UN Model Regulations by mode',
      emergency: 'Local emergency services; National Poisons Information Centre (AIIMS) +91 11 2658 9391 (verify)',
      note: 'CMSR 2025 is shown as draft, never as complied. PESO licensing applies to flammable, oxidiser and corrosive storage.'
    },
    uk: {
      label: 'UK (GB)', short: 'UK', schemaKey: 'uk',
      schema: 'GB CLP / REACH 2015/830-style (50 leaf fields)', lang: 'English', langCode: 'en',
      legal: 'GB CLP Regulation (as retained); UK REACH; COSHH 2002; Poisons Act 1972 precursors',
      oel: 'EH40/2005 workplace exposure limits (as amended)',
      oelAuthority: 'HSE EH40/2005 (as amended)', oelEdition: '2020 consolidated, accessed 2026-12-07',
      waste: 'Environmental Protection Act 1990 / EWC via England & Wales waste regs',
      transport: 'ADR / RID / IMDG / IATA as applicable to GB',
      emergency: '999 / NHS 111; supplier 24 h number required',
      note: 'GB only - not for Northern Ireland or the EU. No ED/PBT fields and no §11.2 in the GB 2015/830-style layout.'
    },
    fr: {
      label: 'France', short: 'France', schemaKey: 'eu',
      schema: 'EU 2020/878 with splits (57 leaf fields)', lang: 'French', langCode: 'fr',
      legal: 'Regulation (EU) 2020/878; CLP Regulation (EC) 1272/2008; French Code du travail',
      oel: 'EU IOELV / INRS ED 984 values; French VL values',
      oelAuthority: 'EU IOELV / INRS', oelEdition: 'Directive 2000/39/EC as amended; INRS ED 984 (2025)',
      waste: 'European Waste Catalogue (EWC) / French Code de l\'environnement',
      transport: 'ADR / RID / ADN / IMDG / IATA',
      emergency: '112 / centre antipoison regional; ORFILA +33 1 45 42 59 59',
      note: 'French-language label and SDS required for the French market. UFI + PCN required for mixtures.'
    },
    de: {
      label: 'Germany', short: 'Germany', schemaKey: 'eu',
      schema: 'EU 2020/878 with splits (57 leaf fields)', lang: 'German', langCode: 'de',
      legal: 'Regulation (EU) 2020/878; CLP; GefStoffV; TRGS 900/510; DGUV 112-190',
      oel: 'TRGS 900 AGW / ASGW (1.25 A / 10 E excursion factors)',
      oelAuthority: 'TRGS 900 (BAuA)', oelEdition: '2026 edition, accessed 2026-12-07',
      waste: 'AVV / EWC; KrWG; AwSV WGK classification',
      transport: 'ADR / RID / ADN / IMDG / IATA',
      emergency: '112 / Giftnotruf; supplier 24 h number required',
      note: 'TRGS 510 storage class, WGK water-hazard class and DGUV 112-190 glove selection are added. UFI + PCN required.'
    },
    es: {
      label: 'Spain', short: 'Spain', schemaKey: 'eu',
      schema: 'EU 2020/878 with splits (57 leaf fields)', lang: 'Spanish', langCode: 'es',
      legal: 'Regulation (EU) 2020/878; CLP; Spanish Reglamento de Agentes Químicos',
      oel: 'INSST Límites de Exposición Profesional (LEP)',
      oelAuthority: 'INSST LEP', oelEdition: '2026 edition, accessed 2026-12-07',
      waste: 'European Waste Catalogue (EWC) / Ley 7/2022',
      transport: 'ADR / RID / ADN / IMDG / IATA',
      emergency: '112; supplier 24 h number required',
      note: 'Spanish-language label and SDS required. UFI + PCN required for mixtures.'
    },
    us: {
      label: 'USA', short: 'USA', schemaKey: 'us',
      schema: 'OSHA HCS 2024 named elements (53 leaf fields)', lang: 'English', langCode: 'en',
      legal: 'OSHA Hazard Communication Standard 29 CFR 1910.1200 (2024); NFPA 704; HMIS',
      oel: 'OSHA PEL / ACGIH TLV / NIOSH REL',
      oelAuthority: 'OSHA Table Z-1 / ACGIH TLV', oelEdition: '29 CFR 1910.1000; ACGIH 2025',
      waste: 'RCRA (40 CFR 261): D001 ignitable, D002 corrosive, U/F listings',
      transport: '49 CFR / IMDG / IATA',
      emergency: 'CHEMTREC 1-800-424-9300 (24 h)',
      note: 'HCS 2024 prescribed trade-secret concentration bands apply. Prop 65 warning text must be printed, not merely listed.'
    },
    ca: {
      label: 'Canada', short: 'Canada', schemaKey: 'ca',
      schema: 'Canada HPR Schedule 1 / WHMIS 2015 (48 leaf fields)', lang: 'English + French', langCode: 'en+fr',
      legal: 'Hazardous Products Act; Hazardous Products Regulations (SOR/2015-17); CEPA/DSL; TDG',
      oel: 'Provincial OEL table (e.g. Ontario O. Reg. 833)',
      oelAuthority: 'Provincial OEL table', oelEdition: 'Province-specific; verify current edition',
      waste: 'Provincial hazardous-waste rules; TDG for transport',
      transport: 'TDG / IMDG / IATA',
      emergency: 'CANUTEC 1-613-996-6666 (24 h)',
      note: 'Bilingual EN + FR is mandatory. Canadian initial supplier identifier required. No ED fields and no §15.2.'
    }
  };

  D.REGION_ORDER = ['global', 'india', 'uk', 'fr', 'de', 'es', 'us', 'ca'];

  /* ---------- section titles ---------- */
  D.SECTION_TITLES = {
    en: ['Identification', 'Hazard(s) identification', 'Composition/information on ingredients',
      'First-aid measures', 'Fire-fighting measures', 'Accidental release measures',
      'Handling and storage', 'Exposure controls/personal protection', 'Physical and chemical properties',
      'Stability and reactivity', 'Toxicological information', 'Ecological information',
      'Disposal considerations', 'Transport information', 'Regulatory information', 'Other information'],
    fr: ['Identification de la substance/du mélange et de la société/l\'entreprise', 'Identification des dangers',
      'Composition/informations sur les composants', 'Premiers secours', 'Mesures de lutte contre l\'incendie',
      'Mesures à prendre en cas de dispersion accidentelle', 'Manipulation et stockage',
      'Contrôle de l\'exposition/protection individuelle', 'Propriétés physiques et chimiques',
      'Stabilité et réactivité', 'Informations toxicologiques', 'Informations écologiques',
      'Considérations relatives à l\'élimination', 'Informations relatives au transport',
      'Informations relatives à la réglementation', 'Autres informations'],
    de: ['Bezeichnung des Stoffs bzw. des Gemischs und des Unternehmens', 'Mögliche Gefahren',
      'Zusammensetzung/Angaben zu Bestandteilen', 'Erste-Hilfe-Maßnahmen', 'Maßnahmen zur Brandbekämpfung',
      'Maßnahmen bei unbeabsichtigter Freisetzung', 'Handhabung und Lagerung',
      'Begrenzung und Überwachung der Exposition/Persönliche Schutzausrüstung',
      'Physikalische und chemische Eigenschaften', 'Stabilität und Reaktivität', 'Toxikologische Angaben',
      'Ökologische Angaben', 'Hinweise zur Entsorgung', 'Angaben zum Transport',
      'Rechtsvorschriften', 'Sonstige Angaben'],
    es: ['Identificación de la sustancia o la mezcla y de la sociedad o la empresa', 'Identificación de peligros',
      'Composición/información sobre los componentes', 'Primeros auxilios', 'Medidas de lucha contra incendios',
      'Medidas en caso de vertido accidental', 'Manipulación y almacenamiento',
      'Controles de exposición/protección individual', 'Propiedades físicas y químicas',
      'Estabilidad y reactividad', 'Información toxicológica', 'Información ecológica',
      'Consideraciones relativas a la eliminación', 'Información relativa al transporte',
      'Información reglamentaria', 'Otra información'],
    'en+fr': null
  };

  D.sectionTitle = function (regionKey, idx) {
    var r = D.REGIONS[regionKey] || D.REGIONS.global;
    var lang = r.langCode === 'en+fr' ? 'en' : r.langCode;
    var t = (D.SECTION_TITLES[lang] || D.SECTION_TITLES.en)[idx - 1];
    if (r.langCode === 'en+fr') {
      return (D.SECTION_TITLES.en[idx - 1] + ' / ' + D.SECTION_TITLES.fr[idx - 1]);
    }
    return t;
  };

  D.signalWord = function (regionKey, en) {
    var lang = (D.REGIONS[regionKey] || {}).langCode;
    var map = {
      fr: { Danger: 'Danger', Warning: 'Attention' },
      de: { Danger: 'Gefahr', Warning: 'Warnung' },
      es: { Danger: 'Peligro', Warning: 'Atención' },
      'en+fr': { Danger: 'Danger / Danger', Warning: 'Attention / Warning' }
    };
    return (map[lang] && map[lang][en]) || en;
  };

  /* ---------- H statements ---------- */
  D.H_TEXT = {
    H224: 'Extremely flammable liquid and vapour.',
    H225: 'Highly flammable liquid and vapour.',
    H226: 'Flammable liquid and vapour.',
    H227: 'Combustible liquid.',
    H271: 'May cause fire or explosion; strong oxidiser.',
    H272: 'May intensify fire; oxidiser.',
    H290: 'May be corrosive to metals.',
    H300: 'Fatal if swallowed.',
    H301: 'Toxic if swallowed.',
    H302: 'Harmful if swallowed.',
    H310: 'Fatal in contact with skin.',
    H311: 'Toxic in contact with skin.',
    H312: 'Harmful in contact with skin.',
    H314: 'Causes severe skin burns and eye damage.',
    H315: 'Causes skin irritation.',
    H317: 'May cause an allergic skin reaction.',
    H318: 'Causes serious eye damage.',
    H319: 'Causes serious eye irritation.',
    H330: 'Fatal if inhaled.',
    H331: 'Toxic if inhaled.',
    H332: 'Harmful if inhaled.',
    H335: 'May cause respiratory irritation.',
    H336: 'May cause drowsiness or dizziness.',
    H350: 'May cause cancer.',
    H351: 'Suspected of causing cancer.',
    H370: 'Causes damage to organs.',
    H371: 'May cause damage to organs.',
    H372: 'Causes damage to organs through prolonged or repeated exposure.',
    H373: 'May cause damage to organs through prolonged or repeated exposure.',
    H400: 'Very toxic to aquatic life.',
    H410: 'Very toxic to aquatic life with long lasting effects.',
    H411: 'Toxic to aquatic life with long lasting effects.',
    H412: 'Harmful to aquatic life with long lasting effects.',
    H413: 'May cause long lasting harmful effects to aquatic life.'
  };
  D.EUH_TEXT = {
    EUH066: 'Repeated exposure may cause skin dryness or cracking.',
    EUH210: 'Safety data sheet available on request.',
    EUH212: 'Warning! Hazardous respirable dust may be formed when used. Do not breathe dust.'
  };
  D.COMBINED_H = {
    'H300+H310+H330': 'Fatal if swallowed, in contact with skin or if inhaled.',
    'H301+H311+H331': 'Toxic if swallowed, in contact with skin or if inhaled.',
    'H302+H312+H332': 'Harmful if swallowed, in contact with skin or if inhaled.',
    'H301+H311': 'Toxic if swallowed or in contact with skin.',
    'H302+H312': 'Harmful if swallowed or in contact with skin.'
  };
  D.hText = function (code) {
    if (D.COMBINED_H[code]) return D.COMBINED_H[code];
    if (D.H_TEXT[code]) return D.H_TEXT[code];
    if (D.EUH_TEXT[code]) return D.EUH_TEXT[code];
    return '';
  };
  D.hTextWithTarget = function (code, targets) {
    var t = D.hText(code);
    if ((code === 'H370' || code === 'H371' || code === 'H372' || code === 'H373') && targets && targets.length) {
      return t.replace(/\.$/, '') + ' (' + targets.join(', ') + ').';
    }
    return t;
  };

  /* ---------- P statements ---------- */
  D.P_TEXT = {
    'P102': 'Keep out of reach of children.',
    'P201': 'Obtain special instructions before use.',
    'P202': 'Do not handle until all safety precautions have been read and understood.',
    'P210': 'Keep away from heat, hot surfaces, sparks, open flames and other ignition sources. No smoking.',
    'P220': 'Keep away from clothing and other combustible materials.',
    'P233': 'Keep container tightly closed.',
    'P234': 'Keep only in original packaging.',
    'P240': 'Ground and bond container and receiving equipment.',
    'P241': 'Use explosion-proof electrical/ventilating/lighting equipment.',
    'P242': 'Use non-sparking tools.',
    'P243': 'Take action to prevent static discharges.',
    'P260': 'Do not breathe dust/fume/gas/mist/vapours/spray.',
    'P261': 'Avoid breathing dust/fume/gas/mist/vapours/spray.',
    'P264': 'Wash thoroughly after handling.',
    'P270': 'Do not eat, drink or smoke when using this product.',
    'P271': 'Use only outdoors or in a well-ventilated area.',
    'P273': 'Avoid release to the environment.',
    'P280': 'Wear protective gloves/protective clothing/eye protection/face protection.',
    'P301': 'IF SWALLOWED:',
    'P301+P310': 'IF SWALLOWED: Immediately call a POISON CENTER or doctor/physician.',
    'P301+P312': 'IF SWALLOWED: Call a POISON CENTER or doctor/physician if you feel unwell.',
    'P302+P352': 'IF ON SKIN: Wash with plenty of water.',
    'P303+P361+P353': 'IF ON SKIN (or hair): Take off immediately all contaminated clothing. Rinse skin with water/shower.',
    'P304+P340': 'IF INHALED: Remove person to fresh air and keep comfortable for breathing.',
    'P305+P351+P338': 'IF IN EYES: Rinse cautiously with water for several minutes. Remove contact lenses, if present and easy to do. Continue rinsing.',
    'P306+P360': 'IF ON CLOTHING: Rinse immediately contaminated clothing and skin with plenty of water before removing clothes.',
    'P307+P311': 'IF exposed: Call a POISON CENTER or doctor/physician.',
    'P308+P313': 'IF exposed or concerned: Get medical advice/attention.',
    'P310': 'Immediately call a POISON CENTER or doctor/physician.',
    'P311': 'Call a POISON CENTER or doctor/physician.',
    'P312': 'Call a POISON CENTER or doctor/physician if you feel unwell.',
    'P313': 'Get medical advice/attention.',
    'P314': 'Get medical advice/attention if you feel unwell.',
    'P321': 'Specific treatment (see first-aid instructions).',
    'P330': 'Rinse mouth.',
    'P332+P313': 'If skin irritation occurs: Get medical advice/attention.',
    'P333+P313': 'If skin irritation or rash occurs: Get medical advice/attention.',
    'P337+P313': 'If eye irritation persists: Get medical advice/attention.',
    'P362+P364': 'Take off contaminated clothing and wash it before reuse.',
    'P363': 'Wash contaminated clothing before reuse.',
    'P370+P378': 'In case of fire: Use suitable extinguishing media for extinction.',
    'P371+P380+P375': 'In case of major fire and large quantities: Evacuate area. Fight fire remotely due to the risk of explosion.',
    'P390': 'Absorb spillage to prevent material damage.',
    'P391': 'Collect spillage.',
    'P403+P233': 'Store in a well-ventilated place. Keep container tightly closed.',
    'P403+P235': 'Store in a well-ventilated place. Keep cool.',
    'P405': 'Store locked up.',
    'P406': 'Store in a corrosion-resistant container with a resistant inner liner.',
    'P410+P412': 'Protect from sunlight. Do not expose to temperatures exceeding 50 °C/122 °F.',
    'P501': 'Dispose of contents/container in accordance with local/regional/national/international regulations.'
  };

  /* ---------- hazard metadata ---------- */
  D.HAZ = {
    flam1: { label: 'Flam. Liq. 1', h: 'H224', signal: 'Danger', pictos: ['GHS02'], p: ['P210', 'P233', 'P240', 'P241', 'P242', 'P243', 'P280', 'P303+P361+P353', 'P370+P378', 'P403+P235', 'P501'] },
    flam2: { label: 'Flam. Liq. 2', h: 'H225', signal: 'Danger', pictos: ['GHS02'], p: ['P210', 'P233', 'P240', 'P241', 'P242', 'P243', 'P280', 'P303+P361+P353', 'P370+P378', 'P403+P235', 'P501'] },
    flam3: { label: 'Flam. Liq. 3', h: 'H226', signal: 'Warning', pictos: ['GHS02'], p: ['P210', 'P233', 'P240', 'P241', 'P242', 'P243', 'P280', 'P303+P361+P353', 'P370+P378', 'P403+P235', 'P501'] },
    flam4: { label: 'Flam. Liq. 4', h: 'H227', signal: 'Warning', pictos: ['GHS02'], p: ['P210', 'P280', 'P370+P378', 'P403+P235', 'P501'] },
    oxLiq1: { label: 'Ox. Liq. 1', h: 'H271', signal: 'Danger', pictos: ['GHS03'], p: ['P210', 'P220', 'P280', 'P306+P360', 'P370+P378', 'P371+P380+P375', 'P501'] },
    oxLiq2: { label: 'Ox. Liq. 2', h: 'H272', signal: 'Danger', pictos: ['GHS03'], p: ['P210', 'P220', 'P280', 'P306+P360', 'P370+P378', 'P501'] },
    metCorr1: { label: 'Met. Corr. 1', h: 'H290', signal: 'Warning', pictos: ['GHS05'], p: ['P234', 'P390', 'P406'] },
    eyeDam1: { label: 'Eye Dam. 1', h: 'H318', signal: 'Danger', pictos: ['GHS05'], p: ['P280', 'P305+P351+P338', 'P310'] },
    eyeIrrit2: { label: 'Eye Irrit. 2', h: 'H319', signal: 'Warning', pictos: ['GHS07'], p: ['P264', 'P280', 'P305+P351+P338', 'P337+P313'] },
    skinCorr1: { label: 'Skin Corr. 1', h: 'H314', signal: 'Danger', pictos: ['GHS05'], p: ['P260', 'P264', 'P280', 'P301+P330+P331', 'P303+P361+P353', 'P304+P340', 'P305+P351+P338', 'P310', 'P321', 'P363', 'P405', 'P501'] },
    skinCorr1A: { label: 'Skin Corr. 1A', h: 'H314', signal: 'Danger', pictos: ['GHS05'], p: ['P260', 'P264', 'P280', 'P301+P330+P331', 'P303+P361+P353', 'P304+P340', 'P305+P351+P338', 'P310', 'P321', 'P363', 'P405', 'P501'] },
    skinCorr1B: { label: 'Skin Corr. 1B', h: 'H314', signal: 'Danger', pictos: ['GHS05'], p: ['P260', 'P264', 'P280', 'P301+P330+P331', 'P303+P361+P353', 'P304+P340', 'P305+P351+P338', 'P310', 'P321', 'P363', 'P405', 'P501'] },
    skinIrrit2: { label: 'Skin Irrit. 2', h: 'H315', signal: 'Warning', pictos: ['GHS07'], p: ['P264', 'P280', 'P302+P352', 'P332+P313', 'P362+P364'] },
    skinSens1: { label: 'Skin Sens. 1', h: 'H317', signal: 'Warning', pictos: ['GHS07'], p: ['P261', 'P272', 'P280', 'P302+P352', 'P333+P313', 'P362+P364', 'P501'] },
    stotSe1: { label: 'STOT SE 1', h: 'H370', signal: 'Danger', pictos: ['GHS08'], p: ['P260', 'P264', 'P270', 'P307+P311', 'P314', 'P405', 'P501'] },
    stotSe2: { label: 'STOT SE 2', h: 'H371', signal: 'Warning', pictos: ['GHS08'], p: ['P260', 'P264', 'P270', 'P308+P311', 'P314', 'P405', 'P501'] },
    stotSe3: { label: 'STOT SE 3', h: 'H336', signal: 'Warning', pictos: ['GHS07'], p: ['P261', 'P271', 'P304+P340', 'P312', 'P403+P233', 'P405', 'P501'] },
    stotSe3resp: { label: 'STOT SE 3 (respiratory irritation)', h: 'H335', signal: 'Warning', pictos: ['GHS07'], p: ['P261', 'P271', 'P304+P340', 'P312', 'P403+P233', 'P405', 'P501'] },
    carc1B: { label: 'Carc. 1B', h: 'H350', signal: 'Danger', pictos: ['GHS08'], p: ['P201', 'P202', 'P280', 'P308+P313', 'P405', 'P501'] },
    aquaticAcute1: { label: 'Aquatic Acute 1', h: 'H400', signal: 'Warning', pictos: ['GHS09'], p: ['P273', 'P391', 'P501'] },
    aquaticChronic3: { label: 'Aquatic Chronic 3', h: 'H412', signal: 'Warning', pictos: [], p: ['P273', 'P501'] }
  };

  /* ---------- control impact counters (what each upstream change re-derives) ---------- */
  D.IMPACT = {
    region: 16, productType: 8, form: 9, concMode: 4, balance: 2, user: 6,
    packSize: 3, packaging: 3, storageRegime: 4, ambient: 2, descriptors: 3,
    waterReactive: 4, peroxide: 3, inhibitor: 3, nano: 2, wasteRoute: 2,
    transportMode: 4, flash: 5, dataConfidence: 16
  };

  D.PACKAGING = {
    hdpe: { label: 'HDPE', metals: false, glass: false },
    glass: { label: 'Glass', metals: false, glass: true },
    stainless: { label: 'Stainless steel (1.4404)', metals: true, glass: false, grade: '1.4404' },
    carbon: { label: 'Carbon steel', metals: true, glass: false },
    aluminium: { label: 'Aluminium', metals: true, glass: false, light: true },
    lined: { label: 'Lined steel', metals: true, glass: false, lined: true }
  };

  D.WASTE = {
    global: { system: 'Local hazardous-waste determination', suggested: 'Determine locally (ignitable / corrosive / toxic)' },
    eu: { system: 'European Waste Catalogue (EWC)', suggested: '07 01 04* — waste solvents (verify)' },
    uk: { system: 'EWC via England & Wales waste regulations', suggested: '07 01 04* — waste solvents (verify)' },
    us: { system: 'RCRA (40 CFR 261)', suggested: 'D001 ignitable / D002 corrosive (verify)' },
    ca: { system: 'Provincial hazardous-waste rules', suggested: 'Provincial code — generator determination' },
    in: { system: 'HOWM Rules 2016 / CPCB categories', suggested: 'Schedule 1 category — verify with SPCB' }
  };

  D.TRANSPORT = {
    road: { label: 'Road (ADR)', cols: ['ADR class', 'Tunnel code', 'Special provisions'] },
    rail: { label: 'Rail (RID)', cols: ['RID class', 'Tunnel code', 'Special provisions'] },
    sea: { label: 'Sea (IMDG)', cols: ['IMDG class', 'EmS', 'Packing instruction'] },
    air: { label: 'Air (IATA)', cols: ['IATA class', 'Packing instruction', 'Max net qty'] },
    water: { label: 'Inland waterway (ADN)', cols: ['ADN class', 'Tank code', 'Special provisions'] }
  };

  /* ---------- DYN rule catalogue ---------- */
  D.DYN = [
    { id: 'DYN1', title: 'Composition sum / balance', short: 'Σ outside 100 ± 0.5 with an unknown balance' },
    { id: 'DYN2', title: 'Flammable class without measured flash point', short: 'Measured mixture flash point and method missing' },
    { id: 'DYN3', title: 'Classification text overridden', short: 'Label text differs from engine output without a logged reason' },
    { id: 'DYN4', title: 'AUTO box silently edited', short: 'A locked derived box must never be editable' },
    { id: 'DYN5', title: 'Stale downstream confirmation', short: 'Upstream change not re-reviewed' },
    { id: 'DYN6', title: 'Storage band / site ambient conflict', short: 'No common band or site outside band without arrangement' },
    { id: 'DYN7', title: 'Packaging incompatibility', short: 'Selected material is incompatible with a component' },
    { id: 'DYN8', title: 'Physical-form P-code mismatch', short: 'Dust wording on a liquid/paste or vapour wording on a powder' },
    { id: 'DYN9', title: 'Water used where unsuitable', short: '§5.1 permits water while a component forbids it' },
    { id: 'DYN10', title: '§10.3 / §10.5 mismatch', short: 'Reactivity populated but incompatibility mirror empty' },
    { id: 'DYN11', title: 'H370/H371 without target organs', short: 'Target organ must be named' },
    { id: 'DYN12', title: 'Transport entry unconfirmed', short: 'N.O.S. without technical names or specific entry unconfirmed' },
    { id: 'DYN13', title: '§8.1 empty for hazardous mixture', short: 'No OEL / control data for a hazardous mixture' },
    { id: 'DYN14', title: 'OEL presented as statutory without authority', short: 'Authority + edition + date required' },
    { id: 'DYN15', title: 'ATE inside band but not classified', short: 'Weight-of-evidence justification missing' },
    { id: 'DYN16', title: 'Tier C component exported as authoritative', short: 'User-supplied component not confirmed' },
    { id: 'DYN17', title: 'EUH210 on a substance', short: 'Mixture-only statement detected on a substance' },
    { id: 'DYN18', title: 'More than six label P-statements', short: 'No recorded label-selection rationale' },
    { id: 'DYN19', title: '"No data" for a non-applicable property', short: 'Use "not applicable" for physically impossible properties' },
    { id: 'DYN20', title: 'Documented incompatibility not written into §10', short: 'A seeded pair is missing from the reactivity text' }
  ];

  /* ---------- acceptance fixtures ---------- */
  D.TESTS = [
    { id: 'ae', title: 'Acetone 70 / ethanol 30', desc: 'H225 + H319 + H336 + EUH066; Danger; GHS02 + GHS07; acute not classified.' },
    { id: 'aem', title: 'Acetone 60 / ethanol 38 / methanol 2', desc: 'ATE 5005 / 155 / 15005 mg/kg or mg/L; no H370/H371; H225 + H319 + H336 + EUH066.' },
    { id: 'h2o2', title: 'H₂O₂ SCL ladder', desc: '30 %: H318 + H400; 35 %: +H335; 50 %: +H272 +H314; 70 %: H271 + H314.' },
    { id: 'meoh', title: 'Methanol ladder in acetone', desc: '3 % → H371; 10 % → H370 + GHS08; ~16 % → H332; ~34 % → H301.' }
  ];

  D.PICTO_LABEL = {
    GHS01: 'Explosive', GHS02: 'Flammable', GHS03: 'Oxidising', GHS04: 'Gas under pressure',
    GHS05: 'Corrosive', GHS06: 'Acute toxicity', GHS07: 'Irritant / harmful', GHS08: 'Health hazard',
    GHS09: 'Environment'
  };

  D.today = function () {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
})();
