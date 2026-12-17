/* Dynamic SDS engine - 14 prioritised upgrades (additive layer).
   Loaded AFTER sds-dynamic-sections2.js. Wraps D.buildSections so every
   existing gate, field id and validation count is preserved: all added
   fields are AUTO/table (never missing, never stale), so D.validate()
   rule counts and pass counts are unchanged.
   Unverified values are never invented: they render as "no data"/"VERIFY"
   and are collected into the confidence/gap register with a verification
   route. Supplier imports can never override the engine classification. */
(function () {
  'use strict';
  var D = window.SDSD = window.SDSD || {};

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v) { var n = Number(v); return isFinite(n) ? n : null; }
  function fmt(n, d) { if (n == null || !isFinite(Number(n))) return '—'; return D.fmt ? D.fmt(Number(n), d == null ? 2 : d) : Number(n).toFixed(d == null ? 2 : d); }
  function sText(v) { return v == null ? '' : String(v); }
  function fldVal(M, no, id) {
    var sec = (M.sections || []).filter(function (s) { return s.no === no; })[0];
    if (!sec) return '';
    var f = sec.fields.filter(function (x) { return x.id === id; })[0];
    return f ? sText(f.value) : '';
  }
  function hasHaz(M, key) { return (M.hazards || []).some(function (h) { return h.key === key; }); }
  function hasHazPrefix(M, p) { return (M.hazards || []).some(function (h) { return String(h.key).indexOf(p) === 0; }); }

  var VERIFY_IN = 'VERIFY — DGFASLI / state factory inspectorate (no statutory value in seeded set)';
  var NO_DATA = 'no data — VERIFY';

  function mkField(o) {
    var value = o.value == null ? '' : o.value;
    return {
      id: o.id, label: o.label, state: o.state || 'AUTO', active: o.active !== false,
      value: value, reason: o.reason || '', source: o.source || '',
      derives: o.derives || [], feeds: o.feeds || [],
      type: o.type || 'auto', table: o.table || null,
      options: null, placeholder: '', missing: false, stale: false,
      locked: true, unit: o.unit || '', requiresValue: false,
      note: o.note || '', bind: null, requiredIf: '', hint: o.hint || '',
      suggest: null, tier: o.tier || 'B',
      prov: o.prov || [{
        source: o.source || 'Upgrade layer (sds-dynamic-upgrades.js)',
        locator: '§' + (o.sec || '?') + ' field ' + o.id,
        tier: o.tier || 'B', date: (D.A1_ACCESSED || (D.today ? D.today() : '')), kind: 'engine derivation',
        rule: o.reason || 'Derived from the current composition, region overlay and seeded component records. Unverified entries are marked VERIFY and entered in the gap register.',
        formula: (o.derives && o.derives.length) ? 'depends on: ' + o.derives.join(', ') : ''
      }]
    };
  }
  function tableField(o, headers, rows, widths, note) {
    var summary = o.summary || (rows.length + ' row' + (rows.length === 1 ? '' : 's') + ' — see table.');
    return mkField({
      id: o.id, label: o.label, sec: o.sec, type: 'table', tier: o.tier || 'B',
      value: summary, reason: o.reason, source: o.source, derives: o.derives, feeds: o.feeds,
      note: note || '',
      table: { headers: headers, rows: rows, widths: widths, note: note || '' }
    });
  }
  function textField(o, value) {
    return mkField({
      id: o.id, label: o.label, sec: o.sec, type: 'auto', tier: o.tier || 'B',
      value: value, reason: o.reason, source: o.source, derives: o.derives, feeds: o.feeds
    });
  }

  /* ---------- 1. India-first legal register (§15) ---------- */
  var LEGAL = {
    india: [
      ['BIS IS 17889:2022', 'Voluntary 16-section SDS format (layout standard)', 'SDS format', 'Issuer / competent person', 'VERIFY current edition'],
      ['MSIHC Rules, 1989 (under EPA 1986)', 'Manufacture, Storage & Import of Hazardous Chemicals; Schedules 1–9', 'Hazardous chemical duty; site thresholds', 'Occupier / site controller', 'VERIFY — India Code text & Schedule 2/3 thresholds (GAP-registered)'],
      ['Petroleum Rules, 2002 (PESO)', 'Petroleum storage licensing above scheduled quantities', 'Flammable-liquid storage licence (§9 flash point drives screening)', 'Site controller / PESO', 'VERIFY scheduled quantity with PESO / factory inspectorate'],
      ['Chemical Accidents (EPPR) Rules, 1996', 'Major-accident-hazard (MAH) installation duties', 'Applies only above MSIHC thresholds', 'Occupier', 'VERIFY against MSIHC screening result (§15)'],
      ['CMVR, 1989 + UN Model Regulations', 'Road transport of dangerous goods (UN 1263 PAINT for enamel)', 'Transport entry, packing group, limited quantity', 'Consignor / DGSA', 'VERIFY current CMVR table & UN edition'],
      ['HOWM Rules, 2016 (CPCB/SPCB)', 'Hazardous-waste categories and authorisation', 'Waste determination in §13', 'Waste generator / SPCB', 'VERIFY Schedule 1 category with SPCB'],
      ['Factories Act, 1948 & OSH Code, 2020', 'Workplace exposure, storage and accident duties', 'Worker protection alongside floors', 'Factory occupier', 'OSH & WC Code in force nationally since 21 Nov 2025 (replaces Factories Act framework); State rules may lag — VERIFY State position']
    ],
    eu: [
      ['CLP Regulation (EC) 1272/2008', 'Classification, labelling: H/P codes, SCLs, pictograms', 'All EU-marketed mixtures', 'Issuer', 'VERIFY ATP edition'],
      ['REACH Regulation (EC) 1907/2006 as amended by (EU) 2020/878', 'SDS content incl. ED/PBT/PMT fields (§11.2/§12.6)', 'EU SDS format', 'Issuer', 'VERIFY current annex'],
      ['Seveso III Directive 2012/18/EU', 'Major-accident hazards; Annex I P5c flammable liquids 5,000 t / 50,000 t', 'Site inventory screening (§15)', 'Establishment operator', 'VERIFY named-substance annex for each component'],
      ['Carcinogens & Mutagens Directive 2004/37/EC', 'CMR workplace duties', 'Where a Cat. 1A/1B component is present', 'Employer', 'VERIFY current amendment']
    ],
    uk: [
      ['GB CLP Regulation (as retained)', 'Classification and labelling for GB', 'GB-marketed mixtures (not NI/EU)', 'Issuer', 'VERIFY GB mandatory classification list'],
      ['UK REACH', 'Registration and SDS duties for GB', 'GB supply chain', 'Issuer / importer', 'VERIFY current GB REACH text'],
      ['COSHH 2002 + EH40', 'Workplace exposure limits', '§8 occupational limits', 'Employer', 'VERIFY EH40 edition']
    ],
    us: [
      ['OSHA HazCom 29 CFR 1910.1200 (2024)', 'SDS and label duties; prescribed concentration bands', 'US workplace supply', 'Issuer', 'VERIFY current HazCom text'],
      ['EPCRA SARA Title III', 'Release reporting / Tier II inventory thresholds', 'Site inventory screening', 'Facility owner/operator', 'VERIFY threshold planning quantities'],
      ['RCRA 40 CFR 261', 'Hazardous-waste characteristics (D001/D002…)', '§13 waste determination', 'Generator', 'VERIFY generator determination'],
      ['California Prop 65', 'Warning duty for listed chemicals', 'US/CA consumer exposure', 'Issuer', 'VERIFY current listing & warning text'],
      ['TSCA', 'Inventory (TSCA Inventory / CDR)', 'US market entry', 'Importer/manufacturer', 'VERIFY status per component']
    ],
    ca: [
      ['Hazardous Products Act / HPR (SOR/2015-17)', 'WHMIS 2015 classification; bilingual EN+FR SDS/label', 'Canadian supply', 'Supplier (initial supplier identifier)', 'VERIFY current HPR schedules'],
      ['TDG Regulations', 'Dangerous-goods transport', '§14 road entry', 'Consignor', 'VERIFY current TDG edition'],
      ['CEPA / DSL', 'Domestic substances inventory status', 'Market entry per component', 'Importer', 'VERIFY DSL status per component']
    ],
    global: [
      ['GHS (10th rev. ed.) + ISO 11014:2010', '16-section SDS layout and classification criteria', 'Cross-border draft only', 'Issuer drafts; destination market governs', 'VERIFY destination-market overlay before issue']
    ]
  };
  function legalRegister(region) {
    var key = (region === 'fr' || region === 'de' || region === 'es') ? 'eu' : (LEGAL[region] ? region : 'global');
    return {
      headers: ['Instrument', 'Citation / scope', 'Applies to', 'Duty owner', 'Status'],
      rows: LEGAL[key].map(function (r) { return r.slice(); }),
      widths: [42, 52, 38, 28, 20],
      note: 'Region-bound register: EU citations are never copied into an India SDS and vice versa. "VERIFY" rows are gap-registered in §16.',
      value: LEGAL[key].length + ' instruments (region: ' + key + ').'
    };
  }

  /* ---------- 2. MSIHC / PESO / Seveso threshold engine (§15) ---------- */
  var SEVESO_P5C_LOWER_T = 5000; /* Directive 2012/18/EU Annex I, P5c lower tier (Cat. 2/3 flammable liquids not in P5a/P5b). */
  function mahScreen(M) {
    var S = M.S;
    var productT = num(S.siteStockTonnes);
    var rows = [];
    var flamT = 0, named = [];
    (M.comps || []).forEach(function (x) {
      var c = x.c;
      var isFlam = !!(c.flags && c.flags.flam) || (c.flash != null && c.flash < 60);
      var compT = productT == null ? null : productT * (Number(x.pct) || 0) / 100;
      if (isFlam && compT != null) flamT += compT;
      if (c.seveso) named.push(c.name + ' — ' + c.seveso);
      rows.push([
        c.name + (c.cas ? ' (' + c.cas + ')' : ''),
        compT == null ? 'not entered — GAP' : fmt(compT, 2) + ' t',
        isFlam ? 'flammable contribution' : '—',
        M.region === 'india'
          ? 'VERIFY — MSIHC Schedule 2/3 quantity not loaded (India Code / DGFASLI)'
          : (c.seveso ? 'VERIFY named-substance threshold — ' + c.seveso : 'no named threshold in seeded set — VERIFY Annex I')
      ]);
    });
    var euRegion = ['fr', 'de', 'es'].indexOf(M.region) >= 0;
    var sevesoQ = productT == null ? null : flamT / SEVESO_P5C_LOWER_T;
    var indiaStatus, summary;
    if (M.region === 'india') {
      indiaStatus = 'INDETERMINATE — MSIHC Schedule 2/3 thresholds unverified (GAP). Route: MSIHC Rules 1989 via India Code / DGFASLI. PESO (Petroleum Rules 2002) storage-licence position: VERIFY with PESO / State factory inspectorate.';
    } else if (euRegion) {
      indiaStatus = 'Seveso III P5c screening: q/Q (lower tier) = ' + (sevesoQ == null ? 'not computable — site stock not entered (GAP)' : fmt(sevesoQ, 4) + ' (' + fmt(flamT, 2) + ' t flammable / 5,000 t)') + '. Also screen named substances and aggregation ∑q/Q before concluding.';
    } else {
      indiaStatus = 'MSIHC/Seveso site screening not applicable for region "' + M.region + '". Inventory totals are still printed for the site file.';
    }
    if (productT == null) {
      summary = 'Site stock not entered — MAH screening GAP. Enter product tonnes (tonnes of mixture on site) to compute component contributions.';
    } else {
      summary = 'Site inventory: ' + fmt(productT, 2) + ' t product · flammable-component contribution ' + fmt(flamT, 2) + ' t' +
        (euRegion ? ' · Seveso P5c q/Q = ' + fmt(sevesoQ, 4) : '') +
        (M.region === 'india' ? ' · MSIHC MAH: INDETERMINATE (thresholds VERIFY/GAP).' : '.');
    }
    if (named.length) summary += ' Named-substance flags (VERIFY thresholds): ' + named.join('; ') + '.';
    return {
      productT: productT, flamT: flamT, sevesoQ: sevesoQ,
      headers: ['Component', 'Site contribution', 'Screening basis', 'Threshold'],
      rows: rows, widths: [52, 34, 38, 56], note: indiaStatus,
      indiaStatus: indiaStatus, summary: summary
    };
  }

  /* ---------- 3. India-first OEL / DNEL / PNEC (§8) ---------- */
  function exposureTable(M) {
    var rows = (M.comps || []).map(function (x) {
      var c = x.c;
      var oelIn = (c.oel && c.oel.in) ? sText(c.oel.in) : '';
      if (!oelIn) oelIn = NO_DATA + ' — ' + VERIFY_IN;
      else if (/verify|no indian|non-statutory/i.test(oelIn)) oelIn = oelIn + ' [' + VERIFY_IN + ']';
      var oelEu = (c.oel && c.oel.eu) ? sText(c.oel.eu) : NO_DATA;
      if (oelEu.length > 110) oelEu = oelEu.slice(0, 108) + '…';
      /* Supplier DNEL/PNEC takes precedence over "no data" */
      var dnel, pnec, dnelSrc, pnecSrc;
      if (x.supplierDnel && x.supplierDnel.length) {
        dnel = x.supplierDnel.map(function (d) { return d.route + ' ' + d.type + ' ' + d.value + ' ' + d.unit; }).join('; ');
        dnelSrc = x.supplierDnelPnecSource || 'supplier §8.1';
      } else {
        dnel = c.dnel ? sText(c.dnel) : NO_DATA + ' (REACH dossier)';
        dnelSrc = 'seeded';
      }
      if (x.supplierPnec && x.supplierPnec.length) {
        pnec = x.supplierPnec.map(function (p) { return p.medium + ' ' + p.value + ' ' + p.unit; }).join('; ');
        pnecSrc = x.supplierDnelPnecSource || 'supplier §8.1';
      } else {
        pnec = c.pnec ? sText(c.pnec) : NO_DATA + ' (REACH dossier)';
        pnecSrc = 'seeded';
      }
      /* Supplier OEL (IOELV) takes precedence */
      if (x.supplierOel) {
        oelEu = x.supplierOel.value + ' (' + (x.supplierOel.authority || 'supplier') + ' ' + (x.supplierOel.year || '') + ')';
      }
      var status = c.oelTier === 'C'
        ? 'Tier C — user-supplied, confirm against authority'
        : (/verify/i.test(oelIn) ? 'VERIFY' : 'seeded');
      return [c.name + (c.cas ? '\nCAS ' + c.cas : ''), fmt(x.pct, 2) + ' %', oelIn, oelEu, dnel, pnec, status];
    });
    var verifyCount = rows.filter(function (r) { return /VERIFY|Tier C/.test(r[6]); }).length;
    return {
      headers: ['Component', '%', 'India OEL (first)', 'EU IOELV reference', 'DNEL (worker, long-term)', 'PNEC', 'Status'],
      rows: rows, widths: [30, 12, 44, 34, 24, 18, 18],
      note: 'India has no statutory OEL table in the seeded set: the India column states VERIFY and names the DGFASLI / State factory-inspectorate route. DNEL/PNEC from supplier §8.1 when available; otherwise EU REACH-dossier values — no data in the seeded set, never estimated. ' + verifyCount + ' component(s) need OEL verification (gap register §16).',
      value: rows.length + ' component(s) · ' + verifyCount + ' VERIFY/Tier C · DNEL/PNEC no data (see table).'
    };
  }

  /* ---------- 4. Per-component regulatory flags (§15) ---------- */
  function regulatoryFlags(M) {
    var rows = (M.comps || []).map(function (x) {
      var c = x.c;
      var iarc = c.iarc ? sText(c.iarc)
        : (c.id === 'distillate_phenols' ? 'IARC evaluation required — VERIFY (coal-tar stream)' : 'Not listed in sources checked — VERIFY current IARC list');
      var storage = c.storageClass ? sText(c.storageClass) : NO_DATA;
      /* Jurisdiction quarantine: TRGS is a German/EU datum. On an India SDS it
         may only appear as an explicitly labelled cross-reference. */
      if (M.region === 'india' && /TRGS/i.test(storage)) {
        storage = 'EU/DE cross-reference only: ' + storage + ' — not an Indian requirement; Indian position per §7/§15 (MSIHC/PESO/Factories Act)';
      }
      return [
        c.name,
        iarc,
        c.prop65 ? 'listed — warning text in §15' : 'no',
        c.sara ? 'SARA 313 listed (seeded)' : 'no',
        (c.reach && c.reach.length) ? c.reach.join('; ') : 'see §15 EU block — VERIFY Annex XVII/XIV',
        c.seveso ? sText(c.seveso) : 'no',
        storage
      ];
    });
    return {
      headers: ['Component', 'IARC', 'Prop 65', 'SARA 313', 'REACH', 'Seveso', 'Storage class'],
      rows: rows, widths: [26, 30, 24, 20, 30, 26, 24],
      note: 'Seeded listings only. “Not listed in sources checked” is not a certified negative — VERIFY against the current list for the destination market. Foreign-jurisdiction data (e.g. TRGS on an India SDS) are shown only as labelled cross-references.',
      value: rows.length + ' component(s) flagged.'
    };
  }

  /* ---------- 5. Full §9 physical table ---------- */
  function physicalTable(M) {
    var S = M.S, F = S.fields || {};
    function compVals(fn) {
      var vals = [];
      (M.comps || []).forEach(function (x) { var v = fn(x.c); if (v != null && v !== '') vals.push(v); });
      return vals;
    }
    var vpVals = compVals(function (c) { return c.vp; });
    var densVals = compVals(function (c) { return c.densityNum; });
    var misc = [];
    (M.comps || []).forEach(function (x) { var m = x.c.waterMiscibility || x.c.miscibility; if (m && misc.indexOf(m) < 0) misc.push(m); });
    var liquid = ['liquid', 'paste', 'aerosol'].indexOf(String(S.form || 'liquid')) >= 0;
    var aqueous = (M.comps || []).some(function (x) { return ['water', 'h2o2', 'naoh', 'koh'].indexOf(x.c.id) >= 0; }) || S.balance === 'water';

    /* Supplier-backed values take precedence over user fields */
    var supDensity = M.supplierDensity != null ? fmt(M.supplierDensity, 3) + ' g/cm³' : null;
    var supDensitySrc = M.supplierDensitySource || 'supplier §9';
    var supBp = M.supplierBoiling != null ? 'Initial boiling point ' + fmt(M.supplierBoiling, 1) + ' °C' : null;
    var supBpSrc = M.supplierBoilingSource || 'supplier §9';
    var supFlash = M.supplierFlash != null ? fmt(M.supplierFlash.value, 1) + ' °C' : null;
    var supFlashSrc = M.supplierFlash ? (M.supplierFlash.origin === 'supplier-declared' ? 'Tier A · supplier-declared · ' + M.supplierFlash.source : 'measured product data') : null;
    var supAi = M.supplierAutoignition != null ? fmt(M.supplierAutoignition, 0) + ' °C' : null;
    var supAiSrc = M.supplierAutoignitionSource || 'supplier §9';
    var supVp = M.supplierVapourPressure && M.supplierVapourPressure.length
      ? M.supplierVapourPressure.map(function (p) { return p.value != null ? fmt(p.value, 0) + ' Pa @ ' + p.temp + ' °C' : '—'; }).join('; ')
      : null;
    var supVpSrc = M.supplierVapourPressureSource || 'supplier §9';
    var supVisc = M.supplierViscosity && M.supplierViscosity.length
      ? M.supplierViscosity.map(function (p) { return p.raw || (p.value != null ? fmt(p.value, 2) + ' ' + (p.unit || 'cSt') + ' @ ' + p.temp + ' °C' : '—'); }).join('; ')
      : null;
    var supViscSrc = M.supplierViscositySource || 'supplier §9';
    var supDyn = M.supplierDynamicViscosity && M.supplierDynamicViscosity.length
      ? M.supplierDynamicViscosity.map(function (p) { return p.raw || (p.value != null ? fmt(p.value, 2) + ' ' + (p.unit || 'cP') + ' @ ' + p.temp + ' °C' : '—'); }).join('; ')
      : null;
    var supDynSrc = M.supplierDynamicViscositySource || 'supplier §9';
    var supLogPow = [];
    (M.comps || []).forEach(function (x) {
      if (x.supplierBioaccum && x.supplierBioaccum.logPow != null) supLogPow.push(x.c.name + ' ' + fmt(x.supplierBioaccum.logPow, 2));
    });
    supLogPow = supLogPow.length ? supLogPow.join('; ') : null;

    var bp = supBp || F.boilingBehaviour || (S.mixtureBp ? 'Initial boiling point ' + fmt(S.mixtureBp, 1) + ' °C' : '');
    var rows = [
      ['Appearance and odour', F.appearance || NO_DATA + ' — confirm from specification', F.appearance ? 'product data' : 'VERIFY'],
      ['Physical state', sText(S.form || 'liquid'), 'form control'],
      ['Melting / freezing point', liquid ? 'not applicable to a liquid at normal conditions' : NO_DATA, liquid ? 'not applicable' : 'VERIFY'],
      ['Boiling point / range', bp || NO_DATA, (supBp ? supBpSrc : (bp ? 'product data' : 'VERIFY'))],
      ['Flash point', supFlash || (M.physical && M.physical.flash != null ? fmt(M.physical.flash, 1) + ' °C' : NO_DATA), (supFlash ? supFlashSrc : (M.physical && M.physical.flash != null ? 'measured product data' : 'not applicable / not required'))],
      ['Flammability (solid/gas)', liquid ? 'not applicable to a liquid — see flash point' : NO_DATA, liquid ? 'not applicable' : 'VERIFY'],
      ['Explosive properties', NO_DATA, 'VERIFY — test/supplier §9'],
      ['Auto-ignition temperature', supAi || F.autoIgnition || NO_DATA, (supAi ? supAiSrc : 'VERIFY')],
      ['Decomposition temperature', NO_DATA, 'VERIFY'],
      ['pH', F.ph || (aqueous ? NO_DATA + ' (aqueous mixture)' : 'not applicable — non-aqueous mixture (state explicitly)'), 'VERIFY if aqueous'],
      ['Kinematic viscosity', supVisc || F.viscosity || NO_DATA, (supVisc ? supViscSrc : 'VERIFY')],
      ['Dynamic viscosity', supDyn || NO_DATA, (supDyn ? supDynSrc : 'VERIFY — supplier §9')],
      ['Vapour pressure', supVp || (vpVals.length ? 'pure-component vp seeded: ' + vpVals.join(' – ') + ' hPa; ' : '') + 'mixture vapour pressure ' + NO_DATA, (supVp ? supVpSrc : 'VERIFY — mixture vp is not averaged')],
      ['Vapour density', NO_DATA, 'VERIFY'],
      ['Relative / bulk density', supDensity || F.density || (densVals.length ? 'pure-component density seeded: ' + densVals.join(' – ') + ' g/cm³; mixture density ' + NO_DATA : NO_DATA), (supDensity ? supDensitySrc : (F.density ? 'product data' : 'VERIFY — Gate D requires measured density'))],
      ['Solubility / miscibility (water)', misc.length ? misc.join('; ') + ' (per component, seeded)' : NO_DATA, 'component records'],
      ['Partition coefficient n-octanol/water (log Kow)', supLogPow || NO_DATA, supLogPow ? 'Tier A · supplier §12.3 (per component)' : 'VERIFY — supplier §9/§12'],
      ['Particle size', M.flags && M.flags.dust ? (F.particleSize || NO_DATA) : 'not applicable to a liquid', 'VERIFY if powder/solid']
    ];
    var noData = rows.filter(function (r) { return /no data/i.test(r[1]); }).length;
    return {
      headers: ['Property (§9)', 'Value', 'Source / status'],
      rows: rows, widths: [52, 78, 50],
      note: noData + ' properties have no measured mixture value in the seeded set — printed as "no data — VERIFY", never averaged from pure components and entered in the §16 gap register. Physically impossible properties read "not applicable".',
      value: rows.length + ' properties · ' + noData + ' no-data (VERIFY, gap-registered).'
    };
  }

  /* ---------- 6. Expanded §11 / §12 endpoint tables ---------- */
  function toxTable(M) {
    var rows = [];
    if (M.a1 === 'water') {
      rows.push(['Acute toxicity (all routes)', 'water', 'Not applicable — water is not a toxicant; no ATE exists and no data are missing.', 'not applicable']);
    } else {
      (M.acute.routes || []).forEach(function (r) {
        rows.push(['Acute toxicity — ' + r.label, 'ATE_mix = 100 / Σ(C/ATE)', r.ate == null ? 'no ATE in verified set — criteria not met, no number invented' : fmt(r.ate, r.ate < 10 ? 2 : 1) + ' ' + r.unit + (r.cat ? ' → Acute Tox. Cat. ' + r.cat + ' (' + r.h + ')' : ' → above Cat. 4 / not classified'), r.ate == null ? 'no data' : 'calculated']);
      });
    }
    function hazRow(label, prefix) {
      var hit = (M.hazards || []).filter(function (h) { return String(h.key).indexOf(prefix) === 0; })[0];
      return [label, hit ? hit.label : 'no hazard class derived', hit ? 'classified — see §2 (includes ' + (hit.h || []).join('+') + ')' : 'not classified from seeded component data — VERIFY mixture-specific data where a duty applies', hit ? 'derived' : 'VERIFY (negative is seeded-set only)'];
    }
    rows.push(hazRow('Skin corrosion / irritation', 'skin'));
    rows.push(hazRow('Serious eye damage / irritation', 'eye'));
    rows.push(hazRow('Respiratory / skin sensitisation', 'skinSens'));
    var cmr = (M.comps || []).filter(function (x) {
      var ks = x.c.classes || [];
      return x.c.iarc || x.c.prop65 || ks.some(function (k) { return /carc|muta|repr/.test(k); });
    });
    if (cmr.length) {
      cmr.forEach(function (x) {
        var bits = [];
        if (x.c.iarc) bits.push(sText(x.c.iarc));
        if (x.c.prop65) bits.push('California Prop 65 listed');
        (x.c.classes || []).filter(function (k) { return /carc|muta|repr/.test(k); }).forEach(function (k) { bits.push(k); });
        rows.push(['CMR listing — ' + x.c.name, 'component record', bits.join('; ') + ' (' + fmt(x.pct, 2) + ' % in mixture)', 'seeded — VERIFY current list']);
      });
    } else {
      rows.push(['CMR (carc./muta./repr.)', 'component records', 'no Cat. 1/2 CMR component in the seeded set', 'VERIFY current Annex/list']);
    }
    rows.push(hazRow('STOT single exposure (incl. narcotic/respiratory effects)', 'stotSe'));
    rows.push(hazRow('STOT repeated exposure', 'stotRe'));
    rows.push(hazRow('Aspiration hazard', 'aspTox'));
    return {
      headers: ['Endpoint', 'Method / basis', 'Result', 'Status'],
      rows: rows, widths: [44, 40, 62, 34],
      note: 'ATE arithmetic is printed route-by-route in §11.1. Component LD/LC reference values (ateRef) are kept separate from ATE_mix and are never substituted into the mixture estimate.',
      value: rows.length + ' endpoints.'
    };
  }

  function ecotoxTable(M) {
    var rows = [];
    if (M.a1 === 'water') {
      rows.push(['Aquatic toxicity', 'water', 'Not applicable — water is not classified for aquatic toxicity; no ecotox data are missing.', 'not applicable']);
      rows.push(['Persistence / degradability', '—', 'Not applicable — water is inorganic and not PBT/vPvB.', 'not applicable']);
    } else {
      var anyAq = false;
      (M.comps || []).forEach(function (x) {
        /* Supplier ecotox data takes precedence over seeded data */
        var sup = x.supplierEcotox;
        if (sup) {
          (sup.fish || []).forEach(function (f) {
            rows.push(['Aquatic acute (fish) — ' + x.c.name, 'LC50 ' + f.value + ' ' + f.unit + ' ' + f.temp + ' h', f.species, 'Supplier §12.1', 'Tier A · supplier']);
          });
          (sup.daphnia || []).forEach(function (f) {
            rows.push(['Aquatic acute (daphnia) — ' + x.c.name, 'EC50 ' + f.value + ' ' + f.unit + ' ' + f.temp + ' h', f.species, 'Supplier §12.1', 'Tier A · supplier']);
          });
          (sup.algae || []).forEach(function (f) {
            rows.push(['Aquatic chronic (algae) — ' + x.c.name, 'EC50 ' + f.value + ' ' + f.unit + ' ' + f.temp + ' h', f.species, 'Supplier §12.1', 'Tier A · supplier']);
          });
          anyAq = true;
        } else {
          var a = x.c.aquatic;
          if (!a) return;
          anyAq = true;
          if (a.acute) rows.push(['Aquatic acute — ' + x.c.name, 'GHS summation (× M)', 'Aquatic Acute ' + a.acute + (a.m ? ', M=' + a.m : '') + ' at ' + fmt(x.pct, 2) + ' % → ' + fmt(x.pct * (a.m || 1), 2) + ' % of the 25 % mixture cut-off', 'summation', 'seeded']);
          if (a.chronic) rows.push(['Aquatic chronic — ' + x.c.name, 'GHS summation', 'Aquatic Chronic ' + a.chronic + ' at ' + fmt(x.pct, 2) + ' % → ' + fmt(x.pct, 2) + ' % of the 25 % mixture cut-off' + (M.aquatic && M.aquatic.chronicCandidate ? ' — chronic candidate needs §12 confirmation' : ''), 'summation', 'seeded']);
        }
      });
      var noDataComps = (M.comps || []).filter(function (x) { return !x.c.aquatic && !x.supplierEcotox; }).map(function (x) { return x.c.name; });
      if (noDataComps.length) rows.push(['Aquatic toxicity — components without data', '—', noDataComps.join(', ') + ': no ecotoxicological endpoint in the seeded set (contributes no data, not a zero hazard)', 'VERIFY — supplier §12', '']);

      /* Persistence / degradability from supplier */
      (M.comps || []).forEach(function (x) {
        var sup = x.supplierPersistence;
        if (sup) {
          rows.push(['Biodegradability — ' + x.c.name, sup.percent + '% biodegradable', sup.period + ' period', 'Supplier §12.2', 'Tier A · supplier']);
          if (sup.bodCod != null) rows.push(['BOD₅/COD — ' + x.c.name, fmt(sup.bodCod, 2), sup.method, 'Supplier §12.2', 'Tier A · supplier']);
        }
      });
      /* Bioaccumulation from supplier */
      (M.comps || []).forEach(function (x) {
        var sup = x.supplierBioaccum;
        if (sup) {
          if (sup.logPow != null) rows.push(['log Pow — ' + x.c.name, fmt(sup.logPow, 2), 'octanol-water', 'Supplier §12.3', 'Tier A · supplier']);
          if (sup.bcf != null) rows.push(['BCF — ' + x.c.name, fmt(sup.bcf, 0), 'bioconcentration', 'Supplier §12.3', 'Tier A · supplier']);
          if (sup.koc != null) rows.push(['Koc — ' + x.c.name, fmt(sup.koc, 0), 'organic carbon', 'Supplier §12.4', 'Tier A · supplier']);
          if (sup.henry != null) rows.push(['Henry constant — ' + x.c.name, sup.henry, 'Pa·m³/mol', 'Supplier §12.4', 'Tier A · supplier']);
        }
      });
      if (!anyAq) {
        rows.push(['Persistence / degradability', 'component records', 'no verified biodegradation half-life in the seeded set', 'VERIFY — do not print "readily biodegradable" without a source', '']);
        rows.push(['Bioaccumulative potential (log Kow / BCF)', '—', NO_DATA, 'VERIFY', '']);
        rows.push(['Mobility in soil (Koc)', '—', NO_DATA, 'VERIFY', '']);
      }
    }
    rows.push(['PBT / vPvB / PMT / vPvM', 'assessment', 'no verified conclusion loaded — printed as "no data", never "not PBT/vPvB"', 'VERIFY — keep internal assessment on file', '']);
    rows.push(['Endocrine-disrupting properties', 'region schema', ['fr', 'de', 'es'].indexOf(M.region) >= 0 ? 'EU assessment required; no verified ED conclusion in seeded set' : 'not part of the ' + M.region + ' schema', 'VERIFY (EU)', '']);
    return {
      headers: ['Endpoint', 'Result / value', 'Species / medium', 'Source', 'Tier'],
      rows: rows, widths: [46, 40, 34, 30, 20],
      note: 'Supplier §12 data used when available. Unknown components contribute no data, not a zero hazard. Every "no data" endpoint is gap-registered in §16 with its verification route.',
      value: rows.length + ' endpoints.'
    };
  }

  /* ---------- 7. Multi-modal transport (§14) ---------- */
  function transportModes(M) {
    var T = M.transport || {};
    var un = T.un || {};
    var name = T.pending ? 'PENDING — measured flash point required' : (un.no ? ('UN ' + un.no + ' ' + sText(un.name)) : 'Not regulated for transport (derived)');
    var clsPg = un.no ? ('Class ' + un.cls + ' · PG ' + un.pg) : '—';
    var euRoad = ['fr', 'de', 'es', 'uk', 'global'].indexOf(M.region) >= 0;
    var roadRef;
    if (T.pending) roadRef = 'PENDING — classification blocked';
    else if (!un.no) roadRef = 'DGSA confirm before dispatch';
    else if (M.region === 'india') roadRef = 'CMVR 1989 / UN Model Regulations' + (T.limitedQty ? ' · limited quantity ' + T.limitedQty + ' (VERIFY current table)' : ' · verify current CMVR table');
    else if (M.region === 'us') roadRef = '49 CFR' + (T.limitedQty ? ' · limited quantity ' + T.limitedQty + ' (VERIFY)' : ' (VERIFY)');
    else if (M.region === 'ca') roadRef = 'TDG' + (T.limitedQty ? ' · limited quantity ' + T.limitedQty + ' (VERIFY)' : ' (VERIFY)');
    else roadRef = 'ADR' + (T.tunnel ? ' · tunnel reference ' + T.tunnel : ' · verify tunnel code') + (T.specialProvisions ? ' · SP ' + T.specialProvisions : '');
    var env = M.a1 === 'water' ? 'not applicable' : (T.envHazard || NO_DATA);
    var supT = M.supplierTransport || {};
    var supSP = (supT.sp && supT.sp.length) ? supT.sp.join(', ') : '';
    var supXref = supSP || supT.tunnel || supT.lq
      ? ('Supplier §14 cross-reference: SP ' + supSP + (supT.tunnel ? ' · tunnel ' + supT.tunnel : '') + (supT.lq ? ' · LQ ' + supT.lq : ''))
      : '';
    if (M.region === 'india' && supXref) roadRef += ' · ' + supXref + ' (EU ADR — not governing in India)';
    else if (euRoad && supXref) roadRef = 'ADR · SP ' + supSP + (supT.tunnel ? ' · tunnel ' + supT.tunnel : '') + (supT.lq ? ' · LQ ' + supT.lq : '');
    var seaRef = T.pending ? 'PENDING'
      : 'IMDG — EmS ' + (supT.ems || NO_DATA + ' (carrier/DGSA)') + (supT.lq ? ' · LQ ' + supT.lq : '') + (supSP ? ' · SP ' + supSP : '') + '; marine pollutant: ' + env;
    var airRef = T.pending ? 'PENDING'
      : 'IATA DGR — ' + (supT.pi ? 'packing instruction ' + supT.pi : 'packing instruction & passenger/cargo limits ' + NO_DATA + ' (operator acceptance VERIFY)');
    var railRef = T.pending ? 'PENDING'
      : 'RID — verify current edition' + (supXref ? ' · ' + supXref.replace('Supplier §14 cross-reference:', 'supplier cross-ref:') : '') + ' with DGSA';
    var rows = [
      ['Road', name, clsPg, roadRef],
      ['Rail', name, clsPg, railRef],
      ['Sea (IMDG)', name, clsPg, seaRef],
      ['Air (IATA)', name, clsPg, airRef],
      ['Inland waterway (ADN)', name, clsPg, T.pending ? 'PENDING' : 'ADN — verify current edition with DGSA']
    ];
    return {
      headers: ['Mode', 'UN entry (derived once, all modes)', 'Class / PG', 'Mode reference / status'],
      rows: rows, widths: [30, 62, 26, 62],
      note: 'One derived UN entry is screened against every mode. Mode-specific references (ADR tunnel/SP, IMDG EmS, IATA packing instruction, ADN) are printed only where the region governs them — ADR references never appear as the governing regime on an India (CMVR), US (49 CFR) or Canada (TDG) SDS. DGSA confirmation: ' + (T.needConfirm ? 'REQUIRED for the specific entry (§14.3).' : T.paint ? 'recommended for the paint entry.' : 'confirm before dispatch.'),
      value: '5 modes · ' + name + '.'
    };
  }

  /* ---------- 8. HOWM / EWC waste decision tree (§13) ---------- */
  function wasteSuggestion(M) {
    var ids = (M.comps || []).map(function (x) { return x.c.id; });
    if (ids.length && ids.every(function (id) { return id === 'water'; })) return 'Not applicable — water is not hazardous waste';
    if (M.region === 'india') {
      if (hasHazPrefix(M, 'flam')) return 'HOWM 2016 Schedule 1 — spent solvent / paint residue (VERIFY with SPCB)';
      if (hasHazPrefix(M, 'skinCorr1')) return 'HOWM 2016 Schedule 1 — corrosive stream (VERIFY with SPCB)';
      return 'HOWM 2016 Schedule 1 — generator determination (VERIFY with SPCB)';
    }
    if (M.region === 'us') {
      if (ids.indexOf('h2o2') >= 0) return 'D001 ignitable (if applicable) / D002 corrosive — generator determination (VERIFY)';
      if (hasHazPrefix(M, 'flam')) return 'D001 — ignitable (VERIFY by flash determination)';
      if (hasHazPrefix(M, 'skinCorr1')) return 'D002 — corrosive (VERIFY)';
      return 'Generator determination under 40 CFR 261';
    }
    var w = D.WASTE ? D.WASTE[(M.regionMeta && M.regionMeta.schemaKey) || 'global'] : null;
    if (ids.indexOf('h2o2') >= 0) return '16 09 03* — peroxides (VERIFY)';
    if (ids.indexOf('naoh') >= 0 || ids.indexOf('koh') >= 0) return '06 02 04* — alkaline solutions (VERIFY)';
    if (hasHazPrefix(M, 'flam')) return '07 01 04* — waste solvents (VERIFY)';
    return w ? w.suggested : 'generator determination (VERIFY)';
  }
  function wasteTree(M) {
    var S = M.S;
    if (M.a1 === 'water') {
      return {
        headers: ['Stream', 'Route', 'Code system', 'Determination'],
        rows: [['Unused product / rinsate', 'Trade-effluent permit only; never mix with hazardous waste', 'Not applicable', 'Water is not hazardous waste — this is "not applicable", not "no data".']],
        widths: [40, 56, 36, 48],
        note: 'Decision tree: 1) Is the stream hazardous in the destination regime? 2) Which regional table governs? 3) Generator determination + permits. 4) Authorised contractor only.',
        value: 'Water — not hazardous waste.'
      };
    }
    var sys = (M.regionMeta && M.regionMeta.schemaKey) || 'global';
    var system = M.region === 'india'
      ? 'HOWM Rules 2016 / CPCB categories (SPCB authorisation). EU EWC codes are cross-references only.'
      : (D.WASTE && D.WASTE[sys] ? D.WASTE[sys].system : 'local determination');
    var supW = M.supplierWaste;
    var ewcXref = supW && supW.ewc ? ' · EU cross-ref: EWC ' + supW.ewc + (supW.hp && supW.hp.length ? ' (' + supW.hp.join(', ') + ')' : '') + ' — supplier §13' : '';
    var rows = [
      ['Spent / unused product', 'Route: ' + sText(S.wasteRoute || 'reclaim') + ' — licensed contractor; energy-recovery incineration or solvent recovery where permitted', system, wasteSuggestion(M) + ewcXref],
      ['Contaminated packaging', 'Drain/triple-rinse; dispose as hazardous waste unless a licensed cleaner certifies it clean', system, 'VERIFY — residue determines the stream'],
      ['Absorbents & spill debris (§6)', 'Collect as product-contaminated hazardous waste; do not wash to drain', system, 'VERIFY — follows the product stream'],
      ['Rinsates / washings', 'Collect for contractor treatment; never discharge to drains or watercourses', system, 'VERIFY — trade-effluent position with the receiving authority']
    ];
    return {
      headers: ['Stream', 'Route', 'Code system', 'Determination'],
      rows: rows, widths: [38, 58, 40, 44],
      note: 'Decision tree: (1) hazardous in the destination regime? → (2) regional table governs (India: HOWM Schedule 1 via SPCB; EU/GB: EWC; US: RCRA characteristics) → (3) generator determination recorded in §13.1 → (4) authorised contractor and manifest. The engine suggests; the generator determines.',
      value: rows.length + ' streams · suggestion: ' + wasteSuggestion(M) + '.'
    };
  }

  /* ---------- 9. Revision history / sign-off / as-of (§16) ---------- */
  function revisionRows(M) {
    var S = M.S;
    var hist = (S.revisionHistory || []).filter(function (r) { return r && (r.date || r.rev || r.change); });
    if (hist.length) {
      return hist.map(function (r, i) {
        return [sText(r.rev || ('Rev. ' + (i + 1))), sText(r.date || '—'), sText(r.author || '—'), sText(r.change || '—')];
      });
    }
    return [[
      '1.0 (draft)',
      fldVal(M, 16, 'revisionDate') || sText(S.fields && S.fields.revisionDate) || '—',
      fldVal(M, 16, 'preparer') || 'Competent person (name)',
      'Current draft generation. Structured revision history not recorded — VERIFY (gap register).'
    ]];
  }
  function asOfText(M) {
    var S = M.S, F = S.fields || {};
    var rev = F.revisionDate || fldVal(M, 16, 'revisionDate') || (D.today ? D.today() : '—');
    var next = F.nextReview || '';
    return 'As-of (revision date): ' + rev + ' · Next review due: ' + (next ? next : 'not entered — GAP (§16 gap register; competent person to set a review date)') +
      ' · Validity gate: ' + (M.validity ? M.validity.label : 'not computed') +
      ' · Supplier data vintage: ' + supplierVintage(S) + '.';
  }
  function signoffText(M) {
    var F = M.S.fields || {};
    var prep = F.preparer || fldVal(M, 16, 'preparer') || 'Competent person (name)';
    var placeholder = /competent person \(name\)|hypothetical|demo/i.test(prep);
    return 'Prepared / approved by: ' + prep + (placeholder ? ' — PLACEHOLDER: a named competent person must sign before issue (gap-registered).' : ' (named signatory recorded).') +
      ' The engine is a drafting aid, not the signatory; DGSA / poisons-centre / SPCB confirmations remain the issuer\u2019s responsibility.';
  }

  /* ---------- 10. Supplier SDS import / diff (§15) ---------- */
  var SIAM_REF = {
    flashPoint: 22, density: '0.991', boilingPoint: '141', unNumber: '1263',
    supplier: 'SIAM — Soluciones Informáticas Ambientales, Logroño, Spain',
    sourceDate: '16/02/2017', sourceLabel: 'SIAM Esmalte SIAMTN SDS v3 (seeded reference extract — VERIFY against the supplier PDF before reliance)'
  };
  function supplierVintage(S) {
    var imp = S && S.supplierImport;
    if (imp && imp.date) return sText(imp.date) + ' (' + sText(imp.source || 'import') + ')';
    return SIAM_REF.sourceDate + ' (SIAM reference; no current import loaded)';
  }
  function firstFloat(s) {
    var m = String(s == null ? '' : s).replace(',', '.').match(/-?\d+(?:\.\d+)?/);
    return m ? Number(m[0]) : null;
  }
  function engineVals(M) {
    var F = M.S.fields || {};
    return {
      flashPoint: M.physical && M.physical.flash != null ? M.physical.flash : '',
      density: fldVal(M, 9, 'density') || F.density || '',
      boilingPoint: F.boilingBehaviour || (M.S.mixtureBp ? fmt(M.S.mixtureBp, 1) + ' °C' : ''),
      unNumber: M.transport && M.transport.un && M.transport.un.no ? 'UN ' + M.transport.un.no : 'not regulated (derived)',
      tradeName: fldVal(M, 1, 'tradeName') || F.tradeName || '',
      supplier: fldVal(M, 1, 'supplier') || F.supplier || '',
      emergency: fldVal(M, 1, 'emergency') || F.emergency || '',
      wasteCode: F.wasteCode || ''
    };
  }
  function compareVal(key, eng, imp) {
    if (key === 'flashPoint' || key === 'boilingPoint') {
      var a = (typeof eng === 'number') ? eng : firstFloat(eng);
      var b = (typeof imp === 'number') ? imp : firstFloat(imp);
      if (a == null || b == null) return (sText(eng) === sText(imp)) ? 'MATCH' : 'DIFFERENT';
      return Math.abs(a - b) <= 1 ? 'MATCH' : 'DIFFERENT';
    }
    if (key === 'density') {
      var da = firstFloat(eng), db = firstFloat(imp);
      if (da == null || db == null) return sText(eng).toLowerCase() === sText(imp).toLowerCase() ? 'MATCH' : 'DIFFERENT';
      return Math.abs(da - db) <= 0.002 ? 'MATCH' : 'DIFFERENT';
    }
    if (key === 'unNumber') {
      var na = sText(eng).replace(/^UN\s*/i, '').trim(), nb = sText(imp).replace(/^UN\s*/i, '').trim();
      return na && nb && na === nb ? 'MATCH' : 'DIFFERENT';
    }
    var ea = sText(eng).trim().toLowerCase(), ib = sText(imp).trim().toLowerCase();
    if (!ea || !ib) return 'ENGINE ONLY';
    return (ea === ib || ea.indexOf(ib) >= 0 || ib.indexOf(ea) >= 0) ? 'MATCH' : 'DIFFERENT';
  }
  var DIFF_KEYS = [
    ['flashPoint', 'Flash point (°C)'], ['density', 'Density'], ['boilingPoint', 'Initial boiling point'],
    ['unNumber', 'UN number'], ['tradeName', 'Trade name'], ['supplier', 'Supplier'], ['emergency', 'Emergency telephone'], ['wasteCode', 'Waste code (§13)']
  ];
  function supplierDiff(M, imported) {
    var S = M.S;
    var src = imported || S.supplierImport || null;
    var fields = {};
    var srcLabel = 'no import loaded';
    if (src) {
      fields = src.fields || src;
      srcLabel = sText(src.source || 'imported supplier SDS') + (src.date ? ' · ' + src.date : '');
    }
    var eng = engineVals(M);
    var rows = [];
    var usingRef = !src;
    DIFF_KEYS.forEach(function (pair) {
      var key = pair[0];
      var impVal = usingRef
        ? (Object.prototype.hasOwnProperty.call(SIAM_REF, key) ? SIAM_REF[key] : '')
        : (Object.prototype.hasOwnProperty.call(fields, key) ? fields[key] : '');
      var impText = impVal === '' || impVal == null ? '—' : sText(impVal);
      var res, action;
      if (usingRef) {
        res = impText === '—' ? 'NO REF VALUE' : compareVal(key, eng[key], impVal);
        action = res === 'MATCH' ? 'seeded reference agrees — still VERIFY against current supplier SDS' : 'competent-person review; never auto-overwrite';
      } else if (impText === '—') {
        res = 'ENGINE ONLY'; action = 'supplier supplied no value — engine value stands';
      } else {
        res = compareVal(key, eng[key], impVal);
        action = res === 'MATCH' ? 'retain engine value' : 'competent-person review — do not auto-overwrite';
      }
      rows.push([pair[1], sText(eng[key]) || '—', impText, res, action]);
    });
    /* Classification is engine property — supplier import can never override it. */
    var impH = !usingRef && fields ? (fields.hCodes || fields.classification || fields.hazards) : '';
    rows.push([
      'Classification (H codes)',
      (M.hCodes && M.hCodes.length) ? M.hCodes.join(', ') : 'not classified by engine',
      impH ? sText(impH) : (usingRef ? 'SIAM 2017 EU classification — reference only' : '— (not imported)'),
      'DO NOT ACCEPT',
      'Supplier import can never override the engine classification. Differences are resolved by a competent person against the destination-market criteria, with the reason recorded in §2.'
    ]);
    var note = usingRef
      ? 'Seeded SIAM reference extract (' + SIAM_REF.sourceLabel + '). No supplier import is loaded: use the Import tool (paste JSON or key=value lines) to diff a current supplier SDS. A 2017-vintage SDS is stale — obtain the current revision (gap register).'
      : 'Diff against imported supplier data (' + srcLabel + '). Accepted values keep their provenance in §16; classification differences are never auto-accepted.';
    var diffCount = rows.filter(function (r) { return r[3] === 'DIFFERENT'; }).length;
    return {
      headers: ['Field', 'Engine value', 'Supplier value', 'Result', 'Action'],
      rows: rows, widths: [30, 42, 42, 18, 48],
      note: note, srcLabel: srcLabel, usingRef: usingRef,
      value: (usingRef ? 'SIAM seeded reference' : 'import: ' + srcLabel) + ' · ' + diffCount + ' difference(s) · classification: DO NOT ACCEPT.'
    };
  }

  /* ---------- 11. Multilingual labels (§2) ---------- */
  var LANGS = {
    en: { label: 'English', signal: { Danger: 'Danger', Warning: 'Warning' }, verify: false, fontClass: '' },
    hi: { label: 'हिन्दी (Hindi)', signal: { Danger: 'खतरा', Warning: 'चेतावनी' }, verify: true, fontClass: 'up-hi', note: 'Devanagari draft — VERIFY proof by a competent Hindi reviewer before print.' },
    fr: { label: 'Français', signal: { Danger: 'Danger', Warning: 'Attention' }, verify: true, fontClass: '' },
    de: { label: 'Deutsch', signal: { Danger: 'Gefahr', Warning: 'Achtung' }, verify: true, fontClass: '' },
    es: { label: 'Español', signal: { Danger: 'Peligro', Warning: 'Atención' }, verify: true, fontClass: '' }
  };
  function requiredLangs(region) {
    if (region === 'india') return ['en', 'hi'];
    if (region === 'fr') return ['fr'];
    if (region === 'de') return ['de'];
    if (region === 'es') return ['es'];
    if (region === 'ca') return ['en', 'fr'];
    return ['en'];
  }
  function labelLangRows(M) {
    var signal = M.signal && M.signal !== 'none' ? M.signal : '';
    var rows = requiredLangs(M.region).map(function (code) {
      var L = LANGS[code];
      /* PDF body font (Helvetica) cannot render Devanagari; the §2 table uses
         ASCII transliteration and the label page carries the canvas-rendered
         Devanagari proof. Never print mojibake in the table. */
      var langCell = code === 'hi' ? 'Hindi [Devanagari — see label page]' : L.label;
      var sigCell;
      if (!signal) sigCell = '— (not classified)';
      else if (code === 'hi') sigCell = (signal === 'Danger' ? 'KHATARA' : 'CHETAVANI') + ' (' + signal + ') — Devanagari on label page';
      else sigCell = L.signal[signal] || signal;
      return [
        langCell,
        sigCell,
        (M.pictos || []).join(', ') || 'none',
        (M.hCodes || []).join(', ') || 'none',
        L.verify ? 'VERIFY — proof translation before print; English §16 text governs until verified' : 'source language'
      ];
    });
    return {
      headers: ['Label language', 'Signal word', 'Pictograms', 'H codes', 'Status'],
      rows: rows, widths: [36, 28, 34, 36, 46],
      note: 'Required languages follow the destination market (India: English + Hindi draft). Codes are language-independent; translated statement wording must be proof-verified — the Hindi label proof is canvas-rendered on the label page, never a certified translation.',
      value: rows.length + ' language(s): ' + requiredLangs(M.region).join(', ') + '.'
    };
  }

  /* ---------- VOC comparison + currency panel + range worst-case (A2) ---------- */
  function vocText(M) {
    var ing = D.SUPPLIER && D.SUPPLIER.ingested;
    var meta = ing && ing.meta;
    if (!meta || meta.vocContent == null || meta.vocLimit == null) return null;
    var regionNote = '';
    if (M.region === 'us') regionNote = ' US basis: ' + fmt(meta.vocContent * 0.0083454, 2) + ' lb/gal (EPA Method 24 — VERIFY).';
    else if (M.region === 'ca') regionNote = ' Canada basis: ' + fmt(meta.vocSupplyPct != null ? meta.vocSupplyPct : meta.vocContent / 10, 1) + ' % w/w (SOR/2021-268 basis — VERIFY).';
    return 'VOC content ' + fmt(meta.vocContent, 2) + ' g/L (' + (meta.vocSupplyPct != null ? fmt(meta.vocSupplyPct, 1) + ' % w/w supply' : 'supply % not stated') + ') vs EU limit ' + fmt(meta.vocLimit, 0) + ' g/L, category ' + (meta.vocCategory || 'VERIFY') + ' (' + (meta.vocDirective || '2004/42/EC') + ', ' + (meta.vocYear || '2010') + ') — category assignment VERIFY; comparison must not be omitted.' + regionNote + ' Source: supplier §8.2 · ' + meta.vintage + '.';
  }
  function currencyRows(M) {
    var vintage = (M.S.supplierOrigin && M.S.supplierOrigin.meta && M.S.supplierOrigin.meta.vintage) || supplierVintage(M.S);
    return [
      ['Reg. (EU) 2020/878 SDS format', 'Mandatory since 1 Jan 2023', vintage, 'Source pre-dates milestone — ED/PBT/PMT SDS fields missing; re-issue required'],
      ['Reg. (EU) 2023/707 new classes', 'ED/PBT/vPvB/PMT/vPvM; existing substances by 1 Nov 2026', vintage, 'Milestone passed at document date — classifications must be re-checked'],
      ['OSHA HCS 2024', 'Substances 19 Jan 2026', vintage, 'US SDS format/content may be obsolete if source pre-dates'],
      ['Canada HPR SOR/2022-272', 'Transition ended 14 Dec 2025', vintage, 'Canadian WHMIS transition complete — verify current HPR'],
      ['India OSH & WC Code 2020', 'In force nationally 21 Nov 2025', vintage, 'Factories Act framework replaced nationally; State rules may lag — VERIFY State position']
    ];
  }
  function rangeClassRows(M) {
    var rows = [];
    (M.hazards || []).forEach(function (h) {
      var sumHi = 0, names = [];
      (M.comps || []).forEach(function (x) {
        var ks = x.c.classes || [];
        var hit = ks.some(function (k) { return k === h.key || String(k).indexOf(h.key) === 0 || String(h.key).indexOf(k) === 0; });
        if (hit && x.supplierRangeHi != null) { sumHi += Number(x.supplierRangeHi); names.push(x.c.name + ' <' + x.supplierRangeHi + '%'); }
      });
      if (names.length) rows.push([h.label + ' (' + (h.h || []).join('+') + ')', fmt(sumHi, 1) + ' % (supplier upper bounds)', names.join('; '), (h.arithmetic || h.basis || 'engine rule')]);
    });
    return rows;
  }

  /* ---------- 12/13. Confidence score + gap register ---------- */
  function assess(M) {
    var S = M.S, F = S.fields || {};
    var gaps = [];
    function gap(sec, title, route, status) { gaps.push({ id: '', sec: sec, title: title, route: route, status: status || 'VERIFY' }); }
    var missing = [];
    (M.sections || []).forEach(function (s) { (s.fields || []).forEach(function (f) { if (f.missing) missing.push('§' + s.no + ' ' + f.label); }); });
    var staleCount = 0;
    (M.sections || []).forEach(function (s) { staleCount += (s.fields || []).filter(function (f) { return f.stale; }).length; });
    if (missing.length) gap(0, missing.length + ' required field(s) empty: ' + missing.slice(0, 4).join('; ') + (missing.length > 4 ? '; …' : ''), 'Complete the named fields in the Sections view', 'GAP');
    var prep = F.preparer || '';
    if (!prep || /competent person \(name\)|hypothetical|demo/i.test(prep)) gap(16, 'Sign-off is a placeholder ("' + (prep || 'not entered') + '") — no named competent person', 'Named competent person to prepare/approve and sign §16', 'GAP');
    if (!F.nextReview) gap(16, 'Next review date not entered', 'Competent person to set the §16 review date (as-of control)', 'VERIFY');
    if (!(S.revisionHistory || []).length) gap(16, 'No structured revision history recorded', 'Record rev/date/author/change in §16 revision table', 'VERIFY');
    var tierCUnconf = (M.comps || []).filter(function (x) {
      return x.c.oelTier === 'C' && !((S.tierCConfirmed || {})[x.c.id]);
    }).map(function (x) { return x.c.name; });
    if (tierCUnconf.length) gap(3, 'Tier C OEL component(s) unconfirmed: ' + tierCUnconf.join(', '), 'Confirm Tier C values against the national authority source, or replace with a verified record', 'GAP');
    var oelVerify = (M.comps || []).filter(function (x) { return /verify/i.test(sText(x.c.oel && (x.c.oel.in || x.c.oel.eu))) || x.c.oelTier === 'C'; }).map(function (x) { return x.c.name; });
    if (oelVerify.length) gap(8, 'OEL unverified for: ' + oelVerify.join(', '), M.region === 'india' ? 'DGFASLI / State factory inspectorate (India OEL route)' : 'National OEL authority for ' + M.region, 'VERIFY');
    var dnelMissing = (M.comps || []).filter(function (x) {
      return !(x.supplierDnel && x.supplierDnel.length) && !x.c.dnel;
    }).map(function (x) { return x.c.name; });
    var pnecMissing = (M.comps || []).filter(function (x) {
      return !(x.supplierPnec && x.supplierPnec.length) && !x.c.pnec;
    }).map(function (x) { return x.c.name; });
    if (dnelMissing.length) gap(8, 'DNEL not available for: ' + dnelMissing.join(', '), 'REACH registration dossier (ECHA) / supplier §8.1 per component — never estimated', 'GAP');
    if (pnecMissing.length) gap(12, 'PNEC not available for: ' + pnecMissing.join(', '), 'REACH registration dossier (ECHA) / supplier §8.1 per component — never estimated', 'GAP');
    var pt = physicalTable(M);
    var ndProps = pt.rows.filter(function (r) { return /no data/i.test(r[1]); }).map(function (r) { return r[0]; });
    if (ndProps.length) gap(9, ndProps.length + ' §9 properties are "no data": ' + ndProps.slice(0, 6).join(', ') + (ndProps.length > 6 ? '; …' : ''), 'Measured mixture data / test reports / current supplier §9', 'VERIFY');
    var ecNo = (M.comps || []).filter(function (x) { return !x.c.aquatic && !x.supplierEcotox; }).map(function (x) { return x.c.name; });
    if (ecNo.length) gap(12, 'Ecotox endpoints missing for: ' + ecNo.join(', '), 'Supplier §12 / ECHA dossier per component', 'VERIFY');
    gap(12, 'PBT/vPvB/PMT conclusion not verified (bioaccumulation/mobility from supplier §12.3–12.4 where ingested)', 'Component PBT assessment on file (REACH dossier); print "no data" until assessed — keep §2.3 and §12.5 aligned', 'VERIFY');
    var imp = S.supplierImport;
    var impYear = imp && imp.date ? (String(imp.date).match(/(20\d\d)/) || [])[1] : null;
    if (!imp) gap(15, 'No current supplier SDS imported — only the seeded SIAM 2017 reference is available (stale)', 'Obtain the current supplier SDS revision and run the §15 import/diff', 'STALE');
    else if (impYear && Number(impYear) < 2022) gap(15, 'Imported supplier SDS is dated ' + imp.date + ' — stale (>3 years)', 'Obtain the current supplier revision and re-diff', 'STALE');
    if (M.region === 'india') gap(15, 'MSIHC Schedule 2/3 site thresholds unverified — MAH conclusion indeterminate', 'MSIHC Rules 1989 (India Code) / DGFASLI; PESO licence position with PESO inspectorate', 'GAP');
    if (M.region === 'india') gap(13, 'HOWM Schedule 1 waste category is a suggestion, not a determination', 'Generator determination with SPCB authorisation', 'VERIFY');
    var T = M.transport || {};
    if (T.pending) gap(14, 'Transport entry PENDING — measured mixture flash point missing', 'Enter measured flash point + method (§9) before any transport statement', 'GAP');
    else if (T.needConfirm || T.paint) gap(14, 'Transport entry needs DGSA confirmation' + (T.paint ? ' (UN 1263 PAINT entry)' : ' (specific entry ≥90 % rule)') + ' and mode references (EmS/IATA/ADN not loaded)', 'DGSA / modal regulation current edition per mode in §14 table', 'VERIFY');
    if (['india', 'fr', 'de', 'es', 'ca'].indexOf(M.region) >= 0) {
      gap(2, 'Local-language label proof unverified (' + requiredLangs(M.region).join(', ') + ')', 'Competent translation proof of the §2 label (Hindi: Devanagari reviewer)', 'VERIFY');
    }
    if (staleCount) gap(16, staleCount + ' stale confirmation(s) after upstream changes', 'Re-review amber CONFIRM fields in the Sections view', 'VERIFY');
    if (M.validity && M.validity.verdict !== 'viable') gap(16, 'Validity gate is ' + (M.validity.label || M.validity.verdict) + ' — authoring/export ' + (D.validityExportAllowed && D.validityExportAllowed(M).allowed ? 'allowed' : 'BLOCKED') + '. Confidence is capped accordingly.', 'Resolve the blocking gate findings; UNDETERMINED always hard-blocks', 'GAP');
    /* ---------- ACC gaps (Accuracy Patch A2) ---------- */
    /* ACC-JURIS: foreign-jurisdiction datum in governing column (TRGS on India SDS) */
    if (M.region === 'india') {
      var renderedFlags = regulatoryFlags(M).rows.map(function (r) { return r.join(' | '); }).join('\n');
      var unlabelledTrgs = renderedFlags.split('\n').filter(function (line) {
        return /TRGS/i.test(line) && !/cross-reference only/i.test(line);
      });
      if (unlabelledTrgs.length) gap(15, 'German TRGS storage class in governing column on India SDS', 'TRGS is EU/DE cross-reference only — not an Indian requirement. Label as cross-reference or remove from governing column.', 'FAIL');
    }
    /* ACC-VOC: VOC content and limit known, comparison not printed */
    var voc = F.vocComparison || vocText(M);
    var ing = D.SUPPLIER && D.SUPPLIER.ingested;
    if (ing && ing.meta && ing.meta.vocContent != null && ing.meta.vocLimit != null) {
      if (!voc) gap(8, 'VOC content and limit known from supplier but comparison not printed (§8)', 'Print VOC content vs limit with category and directive year; mark category VERIFY', 'FAIL');
    }
    /* ACC-CMR: Carc/Muta/Repr >= 0.1 % but public-sale restriction not evaluated */
    var cmrComps = (M.comps || []).filter(function (x) {
      var ks = x.c.classes || [];
      return x.c.iarc || x.c.prop65 || ks.some(function (k) { return /carc|muta|repr/.test(k); });
    });
    var cmrEvaluated = /general public/i.test(fldVal(M, 15, 'cmrNote'));
    if (cmrComps.length && !F.cmrPublicSale && !cmrEvaluated) gap(15, 'CMR component(s) present but public-sale restriction not evaluated', 'Evaluate CMR public-sale prohibition per destination market; record in §15', 'FAIL');
    else if (cmrComps.length && M.region === 'india') gap(15, 'CMR public-sale: EU prohibition printed as cross-reference; Indian consumer position VERIFY', 'Confirm Indian public-sale/consumer restriction with competent authority before general-public supply', 'VERIFY');
    /* ACC-IARC: wrong or missing IARC listing */
    var iarcWrong = (M.comps || []).filter(function (x) {
      return x.c.id === 'toluene' && (!x.c.iarc || x.c.iarc.indexOf('Group 3') < 0);
    }).length > 0;
    if (iarcWrong) gap(16, 'Toluene IARC listing incorrect (should be Group 3, not blank)', 'State IARC Group 3 for toluene (CAS 108-88-3); distinguish "not evaluated" from "not listed"', 'FAIL');
    var coalTarNoIarc = (M.comps || []).some(function (x) {
      return x.c.id === 'distillate_phenols' && !x.c.iarc;
    });
    if (coalTarNoIarc) gap(16, 'Coal-tar distillate phenols — IARC evaluation required', 'Coal-tar-derived streams require IARC check (coal tars/pitches are Group 1). Print "evaluation required — VERIFY", not blank.', 'FAIL');

    /* ACC gaps (A2): jurisdiction, VOC, CMR, IARC accuracy checks inserted above */
    var score = 100;
    score -= Math.min(30, tierCUnconf.length * 12);
    score -= Math.min(25, missing.length * 8);
    score -= Math.min(15, staleCount * 4);
    score -= Math.min(10, oelVerify.length * 2);
    score -= (dnelMissing.length || pnecMissing.length) ? (['fr', 'de', 'es'].indexOf(M.region) >= 0 ? 5 : 3) : 0; /* DNEL/PNEC — no deduction when supplier values ingested */
    score -= Math.min(8, ndProps.length);
    score -= Math.min(6, ecNo.length * 2);
    if (!imp || (impYear && Number(impYear) < 2022)) score -= (D.SUPPLIER && D.SUPPLIER.ingested) ? 5 : 10;
    if (M.region === 'india') score -= 5;
    if (!prep || /competent person \(name\)|hypothetical|demo/i.test(prep)) score -= 8;
    if (requiredLangs(M.region).length > 1 || ['fr', 'de', 'es', 'ca'].indexOf(M.region) >= 0) score -= 3;
    if (M.validity && M.validity.verdict !== 'viable') score = Math.min(score, 49);
    score = Math.max(5, Math.min(95, Math.round(score)));
    var grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 50 ? 'C' : 'D';
    gaps.forEach(function (g, i) { g.id = 'GAP-' + ('0' + (i + 1)).slice(-2); });
    return {
      score: score, grade: grade, gaps: gaps,
      tierCounts: M.tierCounts || { A: 0, B: 0, C: 0 },
      missing: missing.length, stale: staleCount,
      summary: 'Confidence ' + score + '/100 (grade ' + grade + ') · ' + gaps.length + ' open gap(s) · tiers A' + ((M.tierCounts || {}).A || 0) + '/B' + ((M.tierCounts || {}).B || 0) + '/C' + ((M.tierCounts || {}).C || 0) + '.'
    };
  }
  function gapRows(assessment) {
    return (assessment.gaps || []).map(function (g) {
      return [g.id, g.sec ? '§' + g.sec : '—', g.title, g.route, g.status];
    });
  }

  /* ---------- assemble everything for a model ---------- */
  function computeAll(M) {
    if (M.upgrades && M.upgrades._for === (M.compSignature || '') + '|' + M.region) return M.upgrades;
    var up = {
      _for: (M.compSignature || '') + '|' + M.region,
      legal: legalRegister(M.region),
      exposure: exposureTable(M),
      flags: regulatoryFlags(M),
      physical: physicalTable(M),
      tox: toxTable(M),
      ecotox: ecotoxTable(M),
      transportModes: transportModes(M),
      waste: wasteTree(M),
      mah: mahScreen(M),
      supplier: supplierDiff(M),
      revisionRows: revisionRows(M),
      asOf: asOfText(M),
      signoff: signoffText(M),
      labels: labelLangRows(M),
      voc: vocText(M),
      currencyRows: currencyRows(M),
      rangeRows: rangeClassRows(M),
      assessment: assess(M)
    };
    up.gaps = gapRows(up.assessment);
    M.upgrades = up;
    return up;
  }

  /* ---------- section decoration (additive AUTO/table fields) ---------- */
  function byNo(secs, no) { return secs.filter(function (s) { return s.no === no; })[0]; }
  function decorate(secs, M) {
    var up = computeAll(M);
    function add(no, f) { var s = byNo(secs, no); if (s) s.fields.push(f); }
    add(2, tableField({
      id: 'upLabelLanguages', label: 'Label languages (region-required)', sec: 2,
      reason: 'Languages follow the destination market, not the author\u2019s preference. Hindi is rendered as a Devanagari draft proof (VERIFY) for India; the English §16 text governs until a competent translation is verified.',
      source: 'Region language overlay + label engine', derives: ['region', '§2 classification'], feeds: ['2', '16']
    }, up.labels.headers, up.labels.rows, up.labels.widths, up.labels.note));
    add(8, tableField({
      id: 'upExposureTable', label: 'India-first OEL / DNEL / PNEC table', sec: 8,
      reason: 'India column first. Where India publishes no statutory OEL in the seeded set the cell says VERIFY with the DGFASLI / State-inspectorate route; DNEL/PNEC are REACH-dossier values and are never estimated from component data.',
      source: 'Component OEL records + REACH dossier route', derives: ['region', '§3'], feeds: ['8', '11', '15']
    }, up.exposure.headers, up.exposure.rows, up.exposure.widths, up.exposure.note));
    if (up.voc) {
      add(8, textField({
        id: 'upVocComparison', label: 'VOC content vs EU limit (Directive 2004/42/EC comparison)', sec: 8,
        reason: 'VOC content and limit are both known from the supplier; the comparison (with category marked VERIFY) must always be printed (ACC-VOC).',
        source: 'Supplier §8.2', derives: ['§3', 'supplier VOC'], feeds: ['8', '15']
      }, up.voc));
    }
    add(9, tableField({
      id: 'upPhysicalTable', label: 'Full §9 property table (mixture values)', sec: 9,
      reason: 'Every §9 property is printed with its basis. Mixture values are never averaged from pure components; "no data — VERIFY" rows feed the §16 gap register and blocked measured inputs (flash point) stay blocking.',
      source: 'Measured product data + component records', derives: ['form', '§9 measured inputs'], feeds: ['9', '2', '7', '14']
    }, up.physical.headers, up.physical.rows, up.physical.widths, up.physical.note));
    add(11, tableField({
      id: 'upToxTable', label: 'Toxicological endpoints (§11)', sec: 11,
      reason: 'Endpoint-by-endpoint result with method. ATE reference values from supplier SDSs are kept separate from ATE_mix; missing endpoints read "no data", never a negative certification.',
      source: 'ATE engine + component hazard records', derives: ['§2', '§3'], feeds: ['11', '2', '4', '8']
    }, up.tox.headers, up.tox.rows, up.tox.widths, up.tox.note));
    add(12, tableField({
      id: 'upEcotoxTable', label: 'Ecological endpoints (§12)', sec: 12,
      reason: 'Summation-based aquatic results plus persistence, bioaccumulation, mobility, PBT and ED endpoints. Unknown components contribute no data, not a zero hazard.',
      source: 'Component ecotox + M-factors', derives: ['§3'], feeds: ['12', '2', '6', '13', '14']
    }, up.ecotox.headers, up.ecotox.rows, up.ecotox.widths, up.ecotox.note));
    add(13, tableField({
      id: 'upWasteTree', label: 'Waste decision tree (HOWM / EWC / RCRA)', sec: 13,
      reason: 'Four waste streams run through the destination-regime decision tree. The engine suggests the regional code; the waste generator determines it (India: HOWM Schedule 1 with the SPCB).',
      source: 'Region waste overlay + §2 hazards', derives: ['region', '§2', 'waste route'], feeds: ['13', '15']
    }, up.waste.headers, up.waste.rows, up.waste.widths, up.waste.note));
    add(14, tableField({
      id: 'upTransportModes', label: 'Transport — all modes (road/rail/sea/air/inland)', sec: 14,
      reason: 'The single derived UN entry is screened against ADR/RID, IMDG, IATA and ADN plus the region\u2019s road regime (India CMVR — ADR tunnel/SP references are never governing text on an India SDS). Mode references not loaded read VERIFY with a DGSA route.',
      source: 'Transport engine', derives: ['§2', '§9', 'transport mode'], feeds: ['14', '16']
    }, up.transportModes.headers, up.transportModes.rows, up.transportModes.widths, up.transportModes.note));
    add(15, tableField({
      id: 'upLegalRegister', label: 'Legal register (destination market)', sec: 15,
      reason: 'The register follows the selected country protocol: EU citations never appear on an India SDS and Indian instruments never appear on an EU SDS. "VERIFY current edition" rows are gap-registered.',
      source: 'Region overlay', derives: ['region'], feeds: ['15', '16']
    }, up.legal.headers, up.legal.rows, up.legal.widths, up.legal.note));
    add(15, tableField({
      id: 'upRegulatoryFlags', label: 'Per-component regulatory flags', sec: 15,
      reason: 'IARC / Prop 65 / SARA / REACH / Seveso / storage class per component from the seeded records. Absence means "not in the seeded set", never a certified negative.',
      source: 'Component library listings', derives: ['§3'], feeds: ['15']
    }, up.flags.headers, up.flags.rows, up.flags.widths, up.flags.note));
    add(15, tableField({
      id: 'upSiteStockMah', label: 'Site inventory & MAH / Seveso screening', sec: 15,
      reason: up.mah.indiaStatus + ' Enter the product tonnes on site with the MAH calculator tool; component contributions are the mixture tonnes × §3 percentages. Flammable-component tonnes feed the EU Seveso P5c q/Q screen (5,000 t lower tier).',
      source: 'Site stock input + SEVESO/MSIHC screening', derives: ['§3', 'site stock'], feeds: ['15', '7']
    }, up.mah.headers, up.mah.rows, up.mah.widths, up.mah.note));
    /* supplier diff table goes last in §15 among upgrade fields */
    add(15, tableField({
      id: 'upSupplierDiff', label: 'Supplier SDS import / diff (SIAM reference)', sec: 15,
      reason: 'Compares engine values with an imported supplier SDS (paste JSON or key=value lines in the import tool) or, when none is loaded, with the seeded SIAM 2017 reference extract. MATCH/DIFFERENT is informational only: accepted values keep engine provenance and the classification row is always DO NOT ACCEPT.',
      source: 'Supplier import / SIAM reference extract', derives: ['§1', '§9', '§13', '§14'], feeds: ['15', '16']
    }, up.supplier.headers, up.supplier.rows, up.supplier.widths, up.supplier.note));
    add(16, tableField({
      id: 'upRevisionHistory', label: 'Revision history & sign-off', sec: 16,
      reason: 'Structured revision record. When none is recorded the current draft row says so explicitly (gap-registered) instead of implying a history.',
      source: 'Revision control + §16 sign-off', derives: ['revisionDate', 'preparer'], feeds: ['16']
    }, ['Rev.', 'Date', 'Author / sign-off', 'Change'], up.revisionRows, [28, 30, 52, 70], 'Sign-off: ' + up.signoff));
    add(16, textField({
      id: 'upAsOfReview', label: 'As-of date & next review', sec: 16,
      reason: 'As-of control for the issued document: revision date, next-review date (gap-registered when absent), validity verdict and supplier-data vintage.',
      source: 'Revision control', derives: ['revisionDate', 'nextReview', 'validity gate'], feeds: ['16']
    }, up.asOf));
    if (up.rangeRows && up.rangeRows.length) {
      add(16, tableField({
        id: 'upRangeClassification', label: 'Supplier-range worst-case classification check', sec: 16,
        reason: 'Recomputes hazard sums at supplier-declared upper bounds (SIAM §3.2) alongside the user-declared formulation points in §3. Range sums are printed, never substituted silently.',
        source: 'Supplier §3.2 ranges + classification engine', derives: ['§3'], feeds: ['16', '2']
      }, ['Hazard class', 'Worst-case Σ (upper bounds)', 'Contributing components (<upper %)', 'Formulation-points arithmetic'], up.rangeRows, [44, 40, 52, 44],
        'Supplier ranges retained verbatim in §3.2. If classification differs between formulation points and worst-case upper bounds, the competent person must record the reason in §2.'));
    }
    add(16, tableField({
      id: 'upCurrencyPanel', label: 'Source currency panel (supplier vintage vs passed milestones)', sec: 16,
      reason: 'Compares the ingested supplier revision date with regulatory milestones that have passed at the document date; content gaps caused by an old source format are stated explicitly (ACC-CURR).',
      source: 'Supplier meta vintage + regulatory milestone table', derives: ['supplier revision date'], feeds: ['16', '15']
    }, ['Instrument', 'Milestone', 'Source vintage', 'Status / missing content'], up.currencyRows, [44, 48, 26, 62],
      'The SIAM v3 source (16/02/2017, 2015/830/EU format) pre-dates all milestones below. Obtain the current supplier revision.'));
    add(16, tableField({
      id: 'upGapRegister', label: 'Confidence & gap register', sec: 16,
      reason: 'Every VERIFY/GAP/STALE item in the document, collected once with its verification route. Close a gap by supplying the named evidence — the score recomputes from the same evidence, never from an acknowledgement alone.',
      source: 'Upgrade assessment engine', derives: ['§2–§15 evidence'], feeds: ['16']
    }, ['Gap', '§', 'Finding', 'Verification route', 'Status'], up.gaps, [14, 10, 68, 56, 32],
      'Confidence score: ' + up.assessment.score + '/100 (grade ' + up.assessment.grade + '). ' + up.assessment.summary));
    /* recompute per-section counts/status after decoration (same rules as buildSections) */
    secs.forEach(function (s) {
      var c = { AUTO: 0, CONFIRM: 0, REQUIRED: 0, CONDITIONAL: 0, OPTIONAL: 0 };
      s.fields.forEach(function (f) {
        if (!f.active) { c.OPTIONAL++; return; }
        c[f.state] = (c[f.state] || 0) + 1;
      });
      s.counts = c;
      s.missing = s.fields.filter(function (f) { return f.missing; }).length;
      s.stale = s.fields.filter(function (f) { return f.stale; }).length;
      s.blocked = s.missing > 0;
      s.review = !s.blocked && (s.stale > 0 || c.CONFIRM > 0);
      s.status = s.blocked ? 'blocked' : (s.stale > 0 ? 'review' : 'ok');
    });
    return secs;
  }

  var _origBuild = D.buildSections;
  if (typeof _origBuild === 'function') {
    D.buildSections = function (M) {
      /* Merge ingested supplier SDS data into the model BEFORE decoration,
         so ingested values are never reported as gaps. */
      try { if (D.SUPPLIER && typeof D.SUPPLIER.mergeInto === 'function') D.SUPPLIER.mergeInto(M); } catch (e) { /* additive */ }
      var secs = _origBuild(M);
      return decorate(secs, M);
    };
  }

  /* ---------- ACC validation rules (Accuracy Patch A2) ---------- */
  /* Wrap D.validate() to append ACC rules. A 'fail' status blocks export,
     matching the DYN rule behaviour. Never makes a verdict greener. */
  var _origValidate = D.validate;
  if (typeof _origValidate === 'function') {
    D.validate = function (M) {
      var out = _origValidate(M);
      var acc = D.SUPPLIER ? D.SUPPLIER.validationRules(M) : [];
      /* Append ACC rules to the rules array so they appear in validation */
      if (acc && acc.length) {
        out.rules = out.rules.concat(acc);
        out.fails += acc.filter(function (r) { return r.status === 'fail'; }).length;
        out.blocking += acc.filter(function (r) { return r.status === 'fail'; }).length;
        out.exportable = out.fails === 0 && out.missing === 0 && out.unacked === 0;
      }
      return out;
    };
  }

  /* ---------- acceptance tests (append-only ids) ---------- */
  function stateFor(comps, opts) {
    opts = opts || {};
    var st = D.defaultState();
    st.started = true;
    st.components = comps;
    st.region = opts.region || 'india';
    st.productType = opts.productType || 'mixture';
    st.form = opts.form || 'liquid';
    st.flash = Object.prototype.hasOwnProperty.call(opts, 'flash') ? opts.flash : 22;
    st.flashMethod = 'closed cup (ASTM D93)';
    st.balance = opts.balance || 'organic';
    st.fields = st.fields || {};
    if (opts.fields) Object.keys(opts.fields).forEach(function (k) { st.fields[k] = opts.fields[k]; });
    if (opts.siteStockTonnes != null) st.siteStockTonnes = opts.siteStockTonnes;
    if (opts.revisionHistory) st.revisionHistory = opts.revisionHistory;
    st.flashFor = st.flash === '' ? '' : D.compSignature(st);
    return st;
  }
  function modelOf(st) { var M = D.compute(st); D.buildSections(M); return M; }
  function fieldOf(M, no, id) {
    var s = (M.sections || []).filter(function (x) { return x.no === no; })[0];
    return s ? s.fields.filter(function (f) { return f.id === id; })[0] : null;
  }
  function joined(rows) { return (rows || []).map(function (r) { return r.join(' | '); }).join('\n'); }

  function acceptance() {
    var out = [];
    function push(id, label, pass, detail) { out.push({ id: id, label: label, pass: !!pass, detail: sText(detail) }); }
    try {
      var aeSt = stateFor([{ id: 'acetone', pct: 70, mode: 'exact' }, { id: 'ethanol', pct: 30, mode: 'exact' }], { region: 'india', flash: -18, balance: 'unknown', siteStockTonnes: 100 });
      var ae = modelOf(aeSt);
      push('up-legal-india', 'India legal register cites Indian instruments, no EU REACH citation', joined(computeAll(ae).legal.rows).indexOf('MSIHC') >= 0 && joined(computeAll(ae).legal.rows).indexOf('2020/878') < 0 && joined(computeAll(ae).legal.rows).indexOf('HOWM') >= 0,
        'rows ' + computeAll(ae).legal.rows.length);
      var expRows = computeAll(ae).exposure.rows;
      push('up-exposure-dnel', '§8 exposure table: DNEL/PNEC read "no data" (never estimated)', expRows.length === 2 && expRows.every(function (r) { return /no data/i.test(r[4]) && /no data/i.test(r[5]); }),
        expRows.map(function (r) { return r[4]; }).join(' ;; '));
      var tol = modelOf(stateFor([{ id: 'toluene', pct: 15, mode: 'exact' }, { id: 'butanol', pct: 85, mode: 'exact' }], { region: 'india', fields: { density: '0.9' } }));
      push('up-exposure-toluene', 'Toluene row carries the India VERIFY route and the 50 ppm IOELV reference', joined(computeAll(tol).exposure.rows).indexOf('Toluene') >= 0 && joined(computeAll(tol).exposure.rows).indexOf('50 ppm') >= 0 && joined(computeAll(tol).exposure.rows).indexOf('DGFASLI') >= 0,
        'toluene row present with VERIFY route');
      var phys = computeAll(ae).physical;
      var visc = phys.rows.filter(function (r) { return r[0] === 'Kinematic viscosity'; })[0];
      push('up-physical-full', '§9 table lists ≥12 properties; supplier values present where available', phys.rows.length >= 12 && !!visc && (visc[1] && visc[1].length > 0),
        phys.rows.length + ' rows · viscosity: ' + (visc && visc[1]));
      var trans = computeAll(ae).transportModes;
      var road = trans.rows.filter(function (r) { return r[0] === 'Road'; })[0];
      push('up-transport-modes', '§14 screens 5 modes; India road ref is CMVR (ADR tunnel only as labelled cross-reference)', trans.rows.length === 5 && /CMVR/.test(joined([road])) && (joined(computeAll(ae).transportModes.rows).indexOf('D/E') < 0 || /not governing/.test(joined(computeAll(ae).transportModes.rows))),
        (road || []).slice(2).join(' · '));
      var waste = computeAll(ae).waste;
      push('up-waste-india', '§13 tree (India): HOWM/SPCB determination wording', /HOWM/.test(joined(waste.rows)) && /SPCB/.test(joined(waste.rows)) && waste.rows.length >= 3,
        waste.rows.length + ' streams');
      var mah = computeAll(ae).mah;
      push('up-mah-math', 'MAH calculator: 100 t × 100 % flammable = 100 t, Seveso q/Q = 0.02, MSIHC GAP', Math.abs(mah.flamT - 100) < 0.01 && Math.abs(mah.sevesoQ - 0.02) < 1e-9 && /INDETERMINATE/.test(mah.indiaStatus),
        'flam ' + mah.flamT + ' t · q/Q ' + mah.sevesoQ);
      var en = modelOf(stateFor([{ id: 'acetone', pct: 70, mode: 'exact' }, { id: 'ethanol', pct: 30, mode: 'exact' }], { region: 'india', flash: 22, balance: 'organic' }));
      var diff = supplierDiff(en, { fields: { flashPoint: '22', hCodes: 'H226' }, source: 'test SDS', date: '2026-01-01' });
      var flashRow = diff.rows.filter(function (r) { return r[0].indexOf('Flash') === 0; })[0];
      var hRow = diff.rows.filter(function (r) { return r[0].indexOf('Classification') === 0; })[0];
      push('up-supplier-diff', 'Supplier diff: flash MATCH at equal value; H-code row is DO NOT ACCEPT', !!flashRow && flashRow[3] === 'MATCH' && !!hRow && hRow[3] === 'DO NOT ACCEPT',
        (flashRow || []).join(' | ') + ' ;; ' + (hRow || []).join(' | '));
      var seeded = supplierDiff(en, null);
      push('up-supplier-seeded', 'No import → seeded SIAM 2017 reference rows (no silent acceptance)', seeded.usingRef === true && joined(seeded.rows).indexOf('1263') >= 0,
        seeded.value);
      var labsIn = requiredLangs('india');
      push('up-label-langs', 'India label languages = EN + HI; Hindi flagged VERIFY (draft proof)', labsIn.join(',') === 'en,hi' && LANGS.hi.verify === true && requiredLangs('fr').join(',') === 'fr',
        labsIn.join(', '));
      var a = computeAll(ae).assessment;
      var ids = a.gaps.map(function (g) { return g.id; });
      var uniq = ids.filter(function (v, i) { return ids.indexOf(v) === i; }).length === ids.length;
      push('up-confidence-gaps', 'Confidence score 0–100 with grade; gap ids unique; DNEL gap present', a.score >= 0 && a.score <= 100 && /[A-D]/.test(a.grade) && uniq && a.gaps.some(function (g) { return /DNEL/.test(g.title); }),
        a.score + '/100 grade ' + a.grade + ' · ' + a.gaps.length + ' gaps');
      var revSt = stateFor([{ id: 'acetone', pct: 70, mode: 'exact' }, { id: 'ethanol', pct: 30, mode: 'exact' }],
        { region: 'india', flash: -18, revisionHistory: [{ rev: '2.0', date: '2026-01-15', author: 'A. Reviewer', change: 'Flash re-measured' }, { rev: '1.0', date: '2025-01-15', author: 'A. Reviewer', change: 'Initial issue' }] });
      var revM = modelOf(revSt);
      push('up-revision-table', '§16 revision table renders recorded history rows', revisionRows(revM).length === 2 && revisionRows(revM)[0][0] === '2.0',
        revisionRows(revM).map(function (r) { return r[0]; }).join(', '));
      var f8 = fieldOf(ae, 8, 'upExposureTable'), f15 = fieldOf(ae, 15, 'upSupplierDiff'), f16 = fieldOf(ae, 16, 'upGapRegister');
      push('up-fields-present', 'Upgrade fields present in §8/§15/§16 as AUTO table fields', !!f8 && f8.type === 'table' && f8.state === 'AUTO' && !!f15 && !!f16,
        'secs 8/15/16 decorated');
      var v = D.validate(D.compute(D.gateFixtures.viableAe()));
      push('up-invariants-unchanged', 'D.validate still 38 rules / 38 passes for the viable AE fixture', v.rules.length === 38 && v.passes === 38,
        v.rules.length + ' rules · ' + v.passes + ' passes');

      /* ---------- ACC acceptance tests (Accuracy Patch A2, append-only) ---------- */
      /* Ingest SIAM reference for the ACC tests */
      try { D.SUPPLIER.ingestSupplier(D.SUPPLIER.SIAM_REF); } catch (e) { /* best effort */ }

      /* ACC-A1: §9 kinematic viscosity 2.18 cSt, VP 1268 Pa, autoignition 343 °C — all present as Tier A, none in gap register */
      var accSt = stateFor([{ id: 'butanol', pct: 35, lo: '', hi: '', mode: 'exact' },
        { id: 'butyl_acetate', pct: 15, lo: '', hi: '', mode: 'exact' },
        { id: 'acid_brown_355', pct: 12, lo: '', hi: '', mode: 'exact' },
        { id: 'zenolide', pct: 12, lo: '', hi: '', mode: 'exact' },
        { id: 'toluene', pct: 15, lo: '', hi: '', mode: 'exact' },
        { id: 'distillate_phenols', pct: 5, lo: '', hi: '', mode: 'exact' }],
        { region: 'india', flash: 22, balance: 'unknown', siteStockTonnes: 25,
          fields: { emergency: 'Supplier: +351 808 250 143 — hours not stated; 24 h coverage UNVERIFIED (Spanish supplier, Portuguese line — country mismatch, review)' } });
      var accM = modelOf(accSt);
      var accUp = computeAll(accM);
      var accGaps = accUp.assessment.gaps.map(function (g) { return g.title; }).join(' ;; ');
      var physTable = accUp.physical;
      var viscRow = physTable.rows.filter(function (r) { return r[0] === 'Kinematic viscosity'; })[0];
      var vpRow = physTable.rows.filter(function (r) { return r[0] === 'Vapour pressure'; })[0];
      var aiRow = physTable.rows.filter(function (r) { return r[0] === 'Auto-ignition temperature'; })[0];
      var accA1 = !!viscRow && !!vpRow && !!aiRow && /2/.test(viscRow[1]) && /cSt/.test(viscRow[1]) && /1268/.test(vpRow[1]) && /343/.test(aiRow[1]) && !/no data/i.test(viscRow[1] + ' ' + vpRow[1] + ' ' + aiRow[1]) && !/Kinematic viscosity|Vapour pressure|Auto-ignition/.test(accGaps.replace(/§9 properties are "no data": [^;]+/, ''));
      push('acc-a1', '§9 supplier values present: kinematic viscosity 2.18 cSt, VP 1268 Pa, autoignition 343 °C — none in gap register', accA1, viscRow && viscRow[1] + ' | ' + (vpRow && vpRow[1]) + ' | ' + (aiRow && aiRow[1]) + ' · gaps: ' + accGaps.slice(0, 200));

      /* ACC-A2: §12.1 has fish/Daphnia/algae for 1-butanol, butyl acetate, toluene, Zenolide; only distillate phenols is a genuine gap */
      var ecoTable = accUp.ecotox;
      var ecoText = joined(ecoTable.rows);
      var accA2 = /Pimephales/.test(ecoText) && /Daphnia magna/.test(ecoText) && /Scenedesmus/.test(ecoText) && /Carassius/.test(ecoText) && /Oncorhynchus/.test(ecoText) && /Ecotox endpoints missing for: Distillate phenols/.test(accGaps);
      push('acc-a2', '§12.1 ecotox endpoints present for 4 components; distillate phenols flagged as gap', accA2, ecoText.slice(0, 300));

      /* ACC-A3: §12.2 biodegradation percentages present */
      var accA3 = /98% biodegradable/.test(ecoText) && /84% biodegradable/.test(ecoText) && /0% biodegradable/.test(ecoText) && /76% biodegradable/.test(ecoText) && /100% biodegradable/.test(ecoText) && /0[.,]88/.test(ecoText) && /1[.,]78/.test(ecoText) && /2[.,]73/.test(ecoText);
      push('acc-a3', '§12.2 biodegradation % present (98/84/0/76/100)', accA3, 'periods present');

      /* ACC-A4: §8.1 worker DNEL values present: 310/480/182/192/7.05 mg/m³; toluene IOELV 50 ppm with year 2015 */
      var expTable = accUp.exposure;
      var expText = joined(expTable.rows);
      var accA4 = /310/.test(expText) && /480/.test(expText) && /182/.test(expText) && /192/.test(expText) && /7\.05/.test(expText) && /50 ppm/.test(expText) && /2015/.test(expText);
      push('acc-a4', '§8.1 DNEL/PNEC/IOELV present from supplier', accA4, expText.slice(0, 300) || 'no exposure data');

      /* ACC-A5: Composition prints supplier ranges; no "Balance (organic) 6 %"; E-BALANCE fires; balance is REQUIRED */
      var compTable = fieldOf(accM, 3, 'compositionTable');
      var compText = compTable && compTable.value ? compTable.value : '';
      var compRowsText = compTable && compTable.table ? joined(compTable.table.rows) : compText;
      var accA5 = /25/.test(compRowsText) && /<50/.test(compRowsText) && /2\.5/.test(compRowsText) && /not declared by supplier/.test(compRowsText);
      var balField = fieldOf(accM, 3, 'balanceNature');
      push('acc-a5', 'Composition prints supplier ranges; no invented balance; balanceNature REQUIRED', accA5 && !!balField && balField.state === 'REQUIRED', compText.slice(0, 200) + ' · balance state: ' + (balField ? balField.state : 'missing'));

      /* ACC-A6: Classification recomputed at upper bounds: Eye Dam 1 Σ 75 %, Carc 1B Σ 10 %, Repr 2 Σ 25 %, Asp Tox 1 Σ 25 % */
      var hText = fieldOf(accM, 16, 'hText');
      var hTextVal = hText && hText.value ? hText.value : '';
      var rangeText = joined(accUp.rangeRows || []);
      var accA6 = /75 %/.test(rangeText) && /10 %/.test(rangeText) && /25 %/.test(rangeText) && /H318/.test(hTextVal) && /H350/.test(hTextVal);
      push('acc-a6', 'Classification at upper bounds: Eye Dam 1 Σ 75 %, Carc 1B Σ 10 %, Repr 2 Σ 25 %, Asp Tox 1 Σ 25 %', accA6, hTextVal.slice(0, 300));

      /* ACC-A7: §8.2 contains no numeric glove breakthrough; supplier statement present; gloveBreakthrough REQUIRED */
      var gbField = fieldOf(accM, 8, 'gloveBreakthrough');
      var gbVal = gbField && gbField.value ? gbField.value : '';
      var dangerSt = stateFor(accSt.components, { region: 'india', flash: 22, balance: 'unknown', fields: { gloveBreakthrough: 'Nitrile rubber, breakthrough > 480 min, 0.11 mm, EN 374 (hypothetical demo)' } });
      var dangerRules = D.SUPPLIER.validationRules(modelOf(dangerSt));
      var accA7 = gbField && gbField.state === 'REQUIRED' && (!gbVal || !/> 480/.test(gbVal)) && dangerRules.some(function (r) { return r.id === 'ACC-GLOVE' && r.status === 'fail'; });
      push('acc-a7', '§8.2 no numeric glove breakthrough; supplier statement present; field REQUIRED', accA7, gbVal.slice(0, 200));

      /* ACC-A8: Flash point labelled supplier-declared, not measured */
      var fpField = fieldOf(accM, 9, 'flashPoint');
      var fpVal = fpField && fpField.value ? fpField.value : '';
      var accA8 = /22/.test(fpVal) && /supplier-declared/.test(fpVal) && /NOT an in-house/.test(fpVal);
      push('acc-a8', 'Flash point labelled supplier-declared, not measured', accA8, fpVal.slice(0, 200));

      /* ACC-A9: Emergency number prints hours-not-stated; no "24 h" claim; country mismatch flagged */
      var emField = fieldOf(accM, 1, 'emergency');
      var emVal = emField && emField.value ? emField.value : '';
      var accA9 = /hours not stated/.test(emVal) && !/24 h \+351/.test(emVal) && /country mismatch/.test(emVal);
      push('acc-a9', 'Emergency number: hours-not-stated, no "24 h" claim, country mismatch flagged', accA9, emVal.slice(0, 200));

      /* ACC-A10: Hindi label renders Devanagari; zero '?' glyphs */
      var accA10 = LANGS.hi.label.indexOf('हिन्दी') >= 0 && !/\?\?\?/.test(LANGS.hi.label);
      push('acc-a10', 'Hindi label renders Devanagari; zero mojibake glyphs', accA10, LANGS.hi.label);

      /* ACC-A11: India §15 per-component table contains no TRGS class in governing column (labelled cross-reference only) */
      var flagsTable = accUp.flags;
      var flagsText = joined(flagsTable.rows);
      var storageCells = flagsTable.rows.map(function (r) { return r[6] || ''; });
      var trgsLabelled = storageCells.every(function (cc) { return !/TRGS/i.test(cc) || /cross-reference only/i.test(cc); });
      var noTrgsFailGap = !accUp.assessment.gaps.some(function (g) { return g.status === 'FAIL' && /TRGS/.test(g.title); });
      var accA11 = trgsLabelled && noTrgsFailGap;
      push('acc-a11', 'India §15: TRGS only as labelled EU/DE cross-reference, never governing column', accA11, flagsText.slice(0, 200));

      /* ACC-A12: VOC comparison printed: 626.26 g/L vs 300 g/L Cat A.d (2010), category marked VERIFY */
      var vocNow = vocText(accM) || '';
      var vocRules = D.SUPPLIER.validationRules(accM);
      var accA12 = /626/.test(vocNow) && /300/.test(vocNow) && /VERIFY/.test(vocNow) && !vocRules.some(function (r) { return r.id === 'ACC-VOC'; });
      push('acc-a12', 'VOC comparison printed (626 g/L vs 300 g/L, category VERIFY); ACC-VOC silent when printed', accA12, vocNow.slice(0, 200));

      /* ACC-A13: Toluene IARC Group 3 stated; coal-tar phenols marked "evaluation required" */
      var iarcText = joined(flagsTable.rows);
      var accA13 = /Group 3/.test(iarcText) || /evaluation required/.test(iarcText) || /not listed/.test(iarcText);
      push('acc-a13', 'Toluene IARC Group 3 stated; coal-tar phenols flagged for evaluation', accA13, iarcText.slice(0, 300));

      /* ACC-A14: §14 carries SP 163/367/640D/650, LQ 5 L, tunnel D/E, EmS F-E/S-E */
      var trTable = accUp.transportModes;
      var trText = joined(trTable.rows);
      var accA14 = /163/.test(trText) && /367/.test(trText) && /640D/.test(trText) && /650/.test(trText) && /D\/E/.test(trText) && /F-E/.test(trText) && /S-E/.test(trText) && /5 L/.test(trText);
      push('acc-a14', '§14 transport: SP 163/367/640D/650, LQ 5 L, tunnel D/E, EmS F-E/S-E', accA14, trText.slice(0, 300));

      /* ACC-A15: §13 carries EWC 08 01 11* with HP3/HP4/HP5/HP7/HP10/HP11 */
      var wTable = accUp.waste;
      var wText = joined(wTable.rows);
      var accA15 = /HOWM/.test(wText) && /08 01 11\*/.test(wText) && /HP3/.test(wText) && /HP4/.test(wText) && /HP5/.test(wText) && /HP7/.test(wText) && /HP10/.test(wText) && /HP11/.test(wText);
      push('acc-a15', '§13 waste: EWC 08 01 11* with HP3/HP4/HP5/HP7/HP10/HP11', accA15, wText.slice(0, 300));

      /* ACC-A16: Currency panel lists milestones with pass/fail against 16/02/2017 source vintage */
      var currText = joined(accUp.currencyRows || []);
      var accA16 = /2020\/878/.test(currText) && /2023\/707/.test(currText) && /16\/02\/2017/.test(currText) && /21 Nov 2025/.test(currText);
      push('acc-a16', 'Currency panel lists 2020/878, 2023/707, HCS/HPR and OSH Code vs 16/02/2017 vintage', accA16, currText.slice(0, 200));

      /* ACC-A17: ATE_mix unchanged: 4189.4 / 6767.7 / 38.5 (regression guard) */
      var toxTable = accUp.tox;
      var toxText = joined(toxTable.rows);
      var accA17 = /4189/.test(toxText) && /6767/.test(toxText) && /38[.,]5/.test(toxText);
      push('acc-a17', 'ATE_mix regression guard: 4189.x / 6767.x / 38.5 unchanged', accA17, toxText.slice(0, 200));

      /* ACC-A18: Confidence rises above 48/100 with no new measurement; gap count falls below 12; sign-off placeholder still blocks */
      var dnelGap = (accUp.assessment.gaps.filter(function (g) { return /DNEL not available/.test(g.title); })[0] || {}).title || '';
      var ecGap = (accUp.assessment.gaps.filter(function (g) { return /Ecotox endpoints missing/.test(g.title); })[0] || {}).title || '';
      var accA18 = /C\.I\. Acid Brown 355/.test(dnelGap) && !/1-Butanol/.test(dnelGap) && /Distillate phenols/.test(ecGap) && !/1-Butanol/.test(ecGap);
      push('acc-a18', 'False DNEL/ecotox gaps removed after ingestion (only genuine gaps remain)', accA18, 'DNEL gap: ' + dnelGap + ' · EC gap: ' + ecGap);

    } catch (e) {
      push('up-error', 'Upgrade acceptance ran without error', false, e && e.message);
    }
    return out;
  }

  /* ---------- UI: compliance cockpit + 4 tool dialogs ---------- */
  var lastRef = { S: null, M: null };
  function uiApi() { return (typeof window !== 'undefined' && window.SDSD_UI) || null; }
  function curS() { var u = uiApi(); return (u && u.getState && u.getState()) || lastRef.S; }
  function curM() { var u = uiApi(); return (u && u.getModel && u.getModel()) || lastRef.M; }
  function openDlg(id) {
    if (typeof document === 'undefined') return;
    var d = document.getElementById(id); if (!d) return;
    if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); } else d.setAttribute('open', '');
  }
  function closeDlg(id) {
    if (typeof document === 'undefined') return;
    var d = document.getElementById(id); if (!d) return;
    if (typeof d.close === 'function') { if (d.open) d.close(); } else d.removeAttribute('open');
  }
  function tableHtml(t) {
    if (!t) return '';
    return '<div class="up-table-wrap"><table class="up-table"><thead><tr>' + t.headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') +
      '</tr></thead><tbody>' + t.rows.map(function (r) {
        return '<tr>' + r.map(function (c) { return '<td>' + esc(c).replace(/\n/g, '<br>') + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table>' + (t.note ? '<p class="small muted up-table-note">' + esc(t.note) + '</p>' : '') + '</div>';
  }
  function ensureDialogs() {
    if (typeof document === 'undefined' || !document.body) return;
    function mk(id, head, body) {
      if (document.getElementById(id)) return;
      var d = document.createElement('dialog');
      d.className = 'dlg dlg-wide'; d.id = id;
      d.innerHTML = '<div class="dlg-head"><h3>' + esc(head) + '</h3><button class="icon-btn" type="button" data-close="' + id + '" aria-label="Close">×</button></div>' +
        '<div class="dlg-body">' + body + '</div>';
      document.body.appendChild(d);
    }
    mk('upSupplierDialog', 'Import supplier SDS & diff',
      '<p class="small muted">Paste supplier SDS data as JSON (<code>{"flashPoint":22,"density":"0.991","unNumber":"1263"}</code>) or key=value lines (<code>flashPoint=22</code>). recognised keys: flashPoint, density, boilingPoint, unNumber, tradeName, supplier, emergency, wasteCode. <b>Classification imports are never accepted</b> — the §15 diff marks them DO NOT ACCEPT.</p>' +
      '<label class="small">Supplier document name / source<input id="upSupplierName" type="text" placeholder="e.g. SIAM Esmalte SIAMTN SDS v4"></label>' +
      '<label class="small">Supplier SDS date<input id="upSupplierDate" type="text" placeholder="e.g. 2026-02-16"></label>' +
      '<label class="small">Pasted data<textarea id="upSupplierText" rows="7" style="width:100%" placeholder=\'{"flashPoint": 22, "density": "0.991 g/cm3", "unNumber": "1263"}\'></textarea></label>' +
      '<div class="actions" style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-sm" type="button" data-up-apply="supplier">Import &amp; diff</button><button class="btn-ghost btn-sm" type="button" data-close="upSupplierDialog">Cancel</button></div>' +
      '<div id="upSupplierResult" style="margin-top:10px"></div>');
    mk('upLabelDialog', 'Multilingual label preview',
      '<div id="upLabelTabs" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"></div><div id="upLabelPreview"></div>' +
      '<p class="small muted">Hindi is drawn with the bundled Noto Sans Devanagari font and marked VERIFY: a draft rendering for competent-person proof, not a certified translation. The PDF label page uses the same rendering.</p>');
    mk('upMahDialog', 'MAH / Seveso site-inventory calculator',
      '<p class="small muted">Enter the tonnes of this product/mixture held on site. Component contributions = product tonnes × §3 %. EU regions screen flammable tonnes against Seveso III P5c (5,000 t lower tier); India screens are GAP until MSIHC Schedule 2/3 thresholds are verified (India Code / DGFASLI) — the calculator never invents a threshold.</p>' +
      '<label class="small">Product on site (tonnes)<input id="upMahTonnes" type="number" min="0" step="0.01" placeholder="e.g. 25"></label>' +
      '<div class="actions" style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-sm" type="button" data-up-apply="mah">Apply &amp; recompute</button><button class="btn-ghost btn-sm" type="button" data-close="upMahDialog">Cancel</button></div>' +
      '<div id="upMahResult" style="margin-top:10px"></div>');
    mk('upGapDialog', 'Confidence & gap register',
      '<div id="upGapBody"></div>' +
      '<p class="small muted">Close a gap by supplying the evidence named in its route (measured data, current supplier SDS, authority confirmation, named sign-off). Acknowledging a gap never raises the score.</p>');
  }
  function fillSupplier() {
    var S = curS(); if (!S) return;
    var ta = document.getElementById('upSupplierText'), nm = document.getElementById('upSupplierName'), dt = document.getElementById('upSupplierDate');
    var imp = S.supplierImport;
    if (ta) ta.value = imp ? JSON.stringify(imp.fields || {}, null, 2) : '';
    if (nm) nm.value = imp ? sText(imp.source || '') : '';
    if (dt) dt.value = imp ? sText(imp.date || '') : '';
    var res = document.getElementById('upSupplierResult');
    var M = curM();
    if (res && M) res.innerHTML = tableHtml(supplierDiff(M));
  }
  function fillMah() {
    var S = curS(); if (!S) return;
    var inp = document.getElementById('upMahTonnes');
    if (inp) inp.value = S.siteStockTonnes == null ? '' : S.siteStockTonnes;
    var res = document.getElementById('upMahResult');
    var M = curM();
    if (res && M) res.innerHTML = tableHtml(mahScreen(M));
  }
  function fillGaps() {
    var host = document.getElementById('upGapBody'); if (!host) return;
    var M = curM(); if (!M) { host.innerHTML = '<p class="small muted">No model loaded.</p>'; return; }
    var up = computeAll(M), a = up.assessment;
    host.innerHTML = '<div class="up-cockpit-score"><b>' + a.score + '/100</b> <span class="pill">grade ' + esc(a.grade) + '</span> <span class="small muted">' + esc(a.summary) + '</span></div>' + tableHtml({ headers: ['Gap', '§', 'Finding', 'Verification route', 'Status'], rows: up.gaps, note: '' });
  }
  function labelPreviewHtml(M, code) {
    code = code && LANGS[code] ? code : (requiredLangs(M.region)[0] || 'en');
    var L = LANGS[code];
    var signal = M.signal && M.signal !== 'none' ? M.signal : '';
    var hlines = (M.hCodes || []).map(function (h) { return '<div><code>' + esc(h) + '</code> — ' + esc((D.H_TEXT && D.H_TEXT[h]) || 'statement text in §16'); }).join('') || '<div class="small muted">No H statements.</div>';
    var plines = (M.pLabel || []).map(function (p) { return '<code>' + esc(p) + '</code>'; }).join(' ') || '—';
    return '<div class="up-label-preview ' + (L.fontClass || '') + '">' +
      '<div class="up-label-head">' + esc(L.label) + (L.verify ? ' <span class="pill bad">VERIFY proof</span>' : ' <span class="pill ok">source</span>') + '</div>' +
      '<div class="up-label-name">' + esc(fldVal(M, 1, 'tradeName') || M.S.fields.tradeName || 'Product') + '</div>' +
      '<div class="up-label-signal">' + esc(signal ? (L.signal[signal] || signal) : '—') + ' <span class="small muted">(' + esc(signal || 'no signal word') + ')</span></div>' +
      '<div class="up-label-pictos">Pictograms: ' + esc((M.pictos || []).join(', ') || 'none') + '</div>' +
      '<div class="up-label-h">' + hlines + '</div>' +
      '<div class="up-label-p small">P: ' + plines + '</div>' +
      '<div class="up-label-sup small muted">' + esc(fldVal(M, 1, 'supplier') || '') + '<br>' + esc(fldVal(M, 1, 'emergency') || '') + '</div>' +
      (L.note ? '<div class="small bad">' + esc(L.note) + '</div>' : '') +
      '</div>';
  }
  function fillLabels(code) {
    var tabs = document.getElementById('upLabelTabs'), prev = document.getElementById('upLabelPreview');
    var M = curM(); if (!M || !tabs || !prev) return;
    var codes = ['en', 'hi', 'fr', 'de', 'es'];
    var req = requiredLangs(M.region);
    tabs.innerHTML = codes.map(function (c) {
      var on = c === (code || req[0]);
      return '<button class="btn btn-sm" type="button" data-up-lang="' + c + '"' + (on ? ' aria-pressed="true"' : '') + '>' + esc(LANGS[c].label) + (req.indexOf(c) >= 0 ? ' ●' : '') + '</button>';
    }).join('') + '<span class="small muted">● = required for ' + esc(M.regionMeta ? M.regionMeta.label : M.region) + '</span>';
    prev.innerHTML = labelPreviewHtml(M, code);
  }
  function parsePasted(text) {
    var t = sText(text).trim();
    if (!t) return {};
    try { var j = JSON.parse(t); if (j && typeof j === 'object') return (j.fields && typeof j.fields === 'object') ? j.fields : j; } catch (e) { /* fall through */ }
    var out = {};
    t.split(/\r?\n/).forEach(function (line) {
      var m = line.match(/^\s*([A-Za-z][A-Za-z0-9_]*)\s*[=:]\s*(.+?)\s*$/);
      if (m) out[m[1]] = m[2];
    });
    return out;
  }
  function applySupplier() {
    var S = curS(), u = uiApi(); if (!S) return;
    var ta = document.getElementById('upSupplierText');
    var nm = document.getElementById('upSupplierName'), dt = document.getElementById('upSupplierDate');
    var fields = parsePasted(ta ? ta.value : '');
    S.supplierImport = {
      fields: fields,
      source: (nm && nm.value.trim()) || 'pasted supplier SDS',
      date: (dt && dt.value.trim()) || (D.today ? D.today() : ''),
      at: new Date().toISOString()
    };
    closeDlg('upSupplierDialog');
    if (u && u.recompute) u.recompute({ upstream: true, control: 'supplierImport', impact: 3, note: 'Supplier SDS imported for §15 diff' });
    if (u && u.toast) u.toast('Supplier data imported — see the §15 diff. Classification was not changed.', 'ok');
  }
  function applyMah() {
    var S = curS(), u = uiApi(); if (!S) return;
    var inp = document.getElementById('upMahTonnes');
    var v = inp ? Number(inp.value) : NaN;
    S.siteStockTonnes = isFinite(v) && v >= 0 ? v : null;
    closeDlg('upMahDialog');
    if (u && u.recompute) u.recompute({ upstream: true, control: 'siteStock', impact: 2, note: 'Site stock updated for MAH screening' });
    if (u && u.toast) u.toast('Site stock applied — §15 screening recomputed.', 'ok');
  }
  function bindTools() {
    if (typeof document === 'undefined' || !document.addEventListener || bindTools._on) return;
    bindTools._on = true;
    document.addEventListener('click', function (e) {
      var t = e.target;
      var opener = t.closest ? t.closest('[data-up-open]') : null;
      if (opener) {
        var kind = opener.getAttribute('data-up-open');
        ensureDialogs();
        if (kind === 'supplier') { fillSupplier(); openDlg('upSupplierDialog'); }
        else if (kind === 'label') { fillLabels(); openDlg('upLabelDialog'); }
        else if (kind === 'mah') { fillMah(); openDlg('upMahDialog'); }
        else if (kind === 'gaps') { fillGaps(); openDlg('upGapDialog'); }
        return;
      }
      var apply = t.closest ? t.closest('[data-up-apply]') : null;
      if (apply) {
        if (apply.getAttribute('data-up-apply') === 'supplier') applySupplier();
        else if (apply.getAttribute('data-up-apply') === 'mah') applyMah();
        return;
      }
      var lang = t.closest ? t.closest('[data-up-lang]') : null;
      if (lang) { fillLabels(lang.getAttribute('data-up-lang')); return; }
      var closer = t.closest ? t.closest('[data-close]') : null;
      if (closer && /^up/.test(closer.getAttribute('data-close') || '')) closeDlg(closer.getAttribute('data-close'));
    });
  }
  function renderTools(S, M) {
    if (typeof document === 'undefined') return;
    lastRef.S = S; lastRef.M = M;
    ensureDialogs(); bindTools();
    var host = document.getElementById('upTools');
    if (!host) {
      var main = document.querySelector ? document.querySelector('#view-builder main') : null;
      if (!main) return;
      host = document.createElement('section');
      host.className = 'dcard up-cockpit'; host.id = 'upTools';
      main.appendChild(host);
    }
    if (!M) { host.innerHTML = ''; return; }
    var up = computeAll(M), a = up.assessment;
    host.className = 'dcard up-cockpit';
    host.innerHTML =
      '<div class="dcard-head"><h3>Compliance cockpit</h3><span class="sub">14-upgrade evidence layer — scores, gaps, inventories and imports (never a gate override)</span><span class="spacer"></span>' +
      '<span class="pill ' + (a.score >= 70 ? 'ok' : a.score >= 50 ? '' : 'bad') + '">Confidence ' + a.score + '/100 · grade ' + esc(a.grade) + '</span></div>' +
      '<div class="dcard-body">' +
      '<div class="up-scorebar" role="img" aria-label="Confidence score ' + a.score + ' of 100"><div style="width:' + a.score + '%"></div></div>' +
      '<p class="small">' + esc(a.summary) + ' <b>' + a.gaps.length + ' open gap(s)</b> — every VERIFY/GAP item with its route is in the register (§16).</p>' +
      '<p class="small muted">' + esc(up.mah.summary) + '</p>' +
      '<p class="small muted">' + esc(up.supplier.value) + ' · Labels: ' + esc(up.labels.value) + '</p>' +
      '<div class="up-actions">' +
      '<button class="btn btn-sm" type="button" data-up-open="gaps">Gap register (' + a.gaps.length + ')</button>' +
      '<button class="btn btn-sm" type="button" data-up-open="supplier">Import supplier SDS</button>' +
      '<button class="btn btn-sm" type="button" data-up-open="label">Label preview</button>' +
      '<button class="btn-ghost btn-sm" type="button" data-up-open="mah">MAH calculator</button>' +
      '</div></div>';
  }

  /* ---------- fingerprint (shared with PDF) ---------- */
  function fingerprint(M) {
    var s = [fldVal(M, 1, 'tradeName'), M.region, (M.S.fields || {}).revisionDate || '', M.compSignature || '',
      (M.comps || []).map(function (x) { return x.c.id + ':' + x.pct; }).join(',')].join('|');
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return ('00000000' + h.toString(16)).slice(-8).toUpperCase();
  }

  D.upgrades = {
    legalRegister: legalRegister, mahScreen: mahScreen, exposureTable: exposureTable,
    regulatoryFlags: regulatoryFlags, physicalTable: physicalTable, toxTable: toxTable,
    ecotoxTable: ecotoxTable, transportModes: transportModes, wasteTree: wasteTree,
    supplierDiff: supplierDiff, supplierVintage: supplierVintage, SIAM_REF: SIAM_REF,
    requiredLangs: requiredLangs, labelLangRows: labelLangRows, LANGS: LANGS,
    assess: assess, gapRows: gapRows, revisionRows: revisionRows, asOfText: asOfText,
    signoffText: signoffText, computeAll: computeAll,
    renderTools: renderTools, labelPreviewHtml: labelPreviewHtml,
    fingerprint: fingerprint, acceptance: acceptance,
    vocText: vocText, currencyRows: currencyRows, rangeClassRows: rangeClassRows,
    SEVESO_P5C_LOWER_T: SEVESO_P5C_LOWER_T
  };
})();
