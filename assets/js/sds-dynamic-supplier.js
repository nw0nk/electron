/* Dynamic SDS engine - supplier SDS extraction layer (Accuracy Patch A2).
   Accepts parsed supplier-SDS data and merges it into the computed model M
   BEFORE the gap register and confidence score are computed. A field that
   exists in an ingested source may NEVER be reported as a gap.

   The parsed object shape:
   {
     meta: { supplier, revision, version, vintage, emergency, emergencyIs24h },
     physical: { kinematicViscosity:[{value,unit,temp}], vapourPressure:[{value,unit,temp}], autoignition, density, boilingPoint, flashPoint, flashMethod },
     ecotox:   { byCas: { cas: { fish:[{value,unit,species,temp}], daphnia:[...], algae:[...] } } },
     persistence:{ byCas: { cas: { percent, period, bodCod, method } } },
     bioaccum: { byCas: { cas: { logPow, bcf, koc, henry } } },
     dnelPnec: { byCas: { cas: { worker:[{route,type,value,unit,time}], population:[...], pnec:[{medium,value,unit}] } } },
     oel:      { byCas: { cas: { authority, type, value, unit, year } } },
     transport:{ un, psn, class, pg, sp:[], lq, tunnel, ems, pi },
     waste:    { ewc, hp:[], description }
   }

   Provided values carry Tier A provenance from the supplier document and are
   NEVER reported as missing by §16 confidence/gap register. */
(function () {
  'use strict';
  var D = window.SDSD = window.SDSD || {};

  D.SUPPLIER = D.SUPPLIER || {};
  D.SUPPLIER.ingested = null;   // last successful ingest
  D.SUPPLIER.ingestErr = null;  // last ingest error

  /* ---------- extraction normalisers ---------- */
  function casKey(cas) {
    return String(cas == null ? '' : cas).replace(/\s/g, '').toLowerCase();
  }
  function toNum(v) {
    if (v == null) return null;
    var n = Number(String(v).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : null;
  }
  function firstMatch(list, key) {
    if (!list || !list.length) return null;
    for (var i = 0; i < list.length; i++) {
      if (casKey(list[i].cas || list[i].id || '') === key) return list[i];
    }
    return null;
  }

  /* ---------- ingest a parsed supplier SDS into D.SUPPLIER ---------- */
  D.SUPPLIER.ingestSupplier = function (parsed) {
    if (!parsed || typeof parsed !== 'object') {
      D.SUPPLIER.ingestErr = 'not an object';
      D.SUPPLIER.ingested = null;
      return false;
    }
    try {
      var p = parsed;
      var out = { meta: {}, physical: {}, ecotox: { byCas: {} }, persistence: { byCas: {} },
        bioaccum: { byCas: {} }, dnelPnec: { byCas: {} }, oel: { byCas: {} },
        transport: {}, waste: {} };
      var m = p.meta || {};
      out.meta = {
        supplier: m.supplier || '',
        revision: m.revision || '',
        version: m.version || '',
        vintage: m.vintage || '',
        emergency: m.emergency || '',
        emergencyIs24h: !!m.emergencyIs24h,
        voc: m.voc != null ? toNum(m.voc) : null,
        vocContent: m.vocContent != null ? toNum(m.vocContent) : null,
        vocUnit: m.vocUnit || '',
        vocSupplyPct: m.vocSupplyPct != null ? toNum(m.vocSupplyPct) : null,
        vocLimit: m.vocLimit != null ? toNum(m.vocLimit) : null,
        vocCategory: m.vocCategory || '',
        vocDirective: m.vocDirective || '',
        vocYear: m.vocYear || '',
        csaStatement: m.csaStatement || '',
        pbtStatement: m.pbtStatement || ''
      };
      var phys = p.physical || {};
      out.physical = {
        kinematicViscosity: (Array.isArray(phys.kinematicViscosity) ? phys.kinematicViscosity : []).map(function (x) {
          return { value: toNum(x.value), raw: x.raw || '', unit: x.unit || '', temp: toNum(x.temp), source: x.source || 'supplier §9' };
        }),
        dynamicViscosity: (Array.isArray(phys.dynamicViscosity) ? phys.dynamicViscosity : []).map(function (x) {
          return { value: toNum(x.value), raw: x.raw || '', unit: x.unit || '', temp: toNum(x.temp), source: x.source || 'supplier §9' };
        }),
        vapourPressure: (Array.isArray(phys.vapourPressure) ? phys.vapourPressure : []).map(function (x) {
          return { value: toNum(x.value), unit: x.unit || '', temp: toNum(x.temp), source: x.source || 'supplier §9' };
        }),
        autoignition: toNum(phys.autoignition), density: toNum(phys.density), boilingPoint: toNum(phys.boilingPoint),
        flashPoint: toNum(phys.flashPoint), flashMethod: phys.flashMethod || '',
        explosiveProperties: phys.explosiveProperties || '', decompositionTemperature: phys.decompositionTemperature || '',
        vapourDensity: phys.vapourDensity || ''
      };
      var eco = p.ecotox || {};
      if (eco.byCas) Object.keys(eco.byCas).forEach(function (cas) {
        var e = eco.byCas[cas] || {};
        out.ecotox.byCas[casKey(cas)] = {
          fish: (Array.isArray(e.fish) ? e.fish : []).map(function (f) { return { value: toNum(f.value), unit: f.unit || '', species: f.species || '', temp: toNum(f.temp) }; }),
          daphnia: (Array.isArray(e.daphnia) ? e.daphnia : []).map(function (f) { return { value: toNum(f.value), unit: f.unit || '', species: f.species || '', temp: toNum(f.temp) }; }),
          algae: (Array.isArray(e.algae) ? e.algae : []).map(function (f) { return { value: toNum(f.value), unit: f.unit || '', species: f.species || '', temp: toNum(f.temp) }; })
        };
      });
      var pers = p.persistence || {};
      if (pers.byCas) Object.keys(pers.byCas).forEach(function (cas) {
        var e = pers.byCas[cas] || {};
        out.persistence.byCas[casKey(cas)] = { percent: toNum(e.percent), period: e.period || '', bodCod: toNum(e.bodCod), method: e.method || '' };
      });
      var bio = p.bioaccum || {};
      if (bio.byCas) Object.keys(bio.byCas).forEach(function (cas) {
        var e = bio.byCas[cas] || {};
        out.bioaccum.byCas[casKey(cas)] = { logPow: toNum(e.logPow), bcf: toNum(e.bcf), koc: toNum(e.koc), henry: toNum(e.henry) };
      });
      var dnp = p.dnelPnec || {};
      if (dnp.byCas) Object.keys(dnp.byCas).forEach(function (cas) {
        var e = dnp.byCas[cas] || {};
        out.dnelPnec.byCas[casKey(cas)] = {
          worker: (Array.isArray(e.worker) ? e.worker : []).map(function (w) { return { route: w.route || '', type: w.type || '', value: toNum(w.value), unit: w.unit || '', time: w.time || '' }; }),
          population: (Array.isArray(e.population) ? e.population : []).map(function (w) { return { route: w.route || '', type: w.type || '', value: toNum(w.value), unit: w.unit || '', time: w.time || '' }; }),
          pnec: (Array.isArray(e.pnec) ? e.pnec : []).map(function (w) { return { medium: w.medium || '', value: toNum(w.value), unit: w.unit || '' }; })
        };
      });
      var oel = p.oel || {};
      if (oel.byCas) Object.keys(oel.byCas).forEach(function (cas) {
        var e = oel.byCas[cas] || {};
        out.oel.byCas[casKey(cas)] = { authority: e.authority || '', type: e.type || '', value: e.value || '', unit: e.unit || '', year: e.year || '' };
      });
      var comp = p.composition || {};
      out.composition = { byCas: {} };
      if (comp.byCas) Object.keys(comp.byCas).forEach(function (cas) {
        var e = comp.byCas[cas] || {};
        out.composition.byCas[casKey(cas)] = {
          lo: toNum(e.lo), hi: toNum(e.hi), label: e.label || '',
          source: e.source || (out.meta.supplier + ' §3.2')
        };
      });
      var tr = p.transport || {};
      out.transport = { un: tr.un || '', psn: tr.psn || '', class: tr.class || '', pg: tr.pg || '',
        sp: (Array.isArray(tr.sp) ? tr.sp : []), lq: tr.lq || '', tunnel: tr.tunnel || '', ems: tr.ems || '', pi: tr.pi || '' };
      var w = p.waste || {};
      out.waste = { ewc: w.ewc || '', hp: (Array.isArray(w.hp) ? w.hp : []), description: w.description || '' };
      D.SUPPLIER.ingested = out;
      D.SUPPLIER.ingestErr = null;
      return true;
    } catch (e) {
      D.SUPPLIER.ingestErr = String(e && e.message ? e.message : e);
      D.SUPPLIER.ingested = null;
      return false;
    }
  };

  /* ---------- merge ingested supplier data into model M ---------- */
  D.SUPPLIER.mergeInto = function (M) {
    var ing = D.SUPPLIER.ingested;
    if (!ing) return M;
    var S = M.S;
    S.supplierOrigin = S.supplierOrigin || {};
    S.supplierOrigin.meta = ing.meta;

    /* ---------- §9 physical values ---------- */
    var phys = ing.physical;
    if (phys.flashPoint != null) {
      M.supplierFlash = M.supplierFlash || {};
      M.supplierFlash.value = phys.flashPoint;
      M.supplierFlash.method = phys.flashMethod || 'not stated by supplier — VERIFY';
      M.supplierFlash.origin = 'supplier-declared';
      M.supplierFlash.source = ing.meta.supplier + ' §9 · rev ' + ing.meta.revision;
    }
    if (phys.autoignition != null) {
      M.supplierAutoignition = phys.autoignition;
      M.supplierAutoignitionSource = ing.meta.supplier + ' §9';
    }
    if (phys.density != null) {
      M.supplierDensity = phys.density;
      M.supplierDensitySource = ing.meta.supplier + ' §9';
    }
    if (phys.boilingPoint != null) {
      M.supplierBoiling = phys.boilingPoint;
      M.supplierBoilingSource = ing.meta.supplier + ' §9';
    }
    if (phys.vapourPressure && phys.vapourPressure.length) {
      M.supplierVapourPressure = phys.vapourPressure;
      M.supplierVapourPressureSource = ing.meta.supplier + ' §9';
    }
    if (phys.kinematicViscosity && phys.kinematicViscosity.length) {
      M.supplierViscosity = phys.kinematicViscosity;
      M.supplierViscositySource = ing.meta.supplier + ' §9';
    }
    if (phys.dynamicViscosity && phys.dynamicViscosity.length) {
      M.supplierDynamicViscosity = phys.dynamicViscosity;
      M.supplierDynamicViscositySource = ing.meta.supplier + ' §9';
    }
    if (phys.explosiveProperties) { M.supplierExplosive = phys.explosiveProperties; M.supplierExplosiveSource = ing.meta.supplier + ' §9'; }
    if (phys.decompositionTemperature) { M.supplierDecomposition = phys.decompositionTemperature; M.supplierDecompositionSource = ing.meta.supplier + ' §9'; }
    if (phys.vapourDensity) { M.supplierVapourDensity = phys.vapourDensity; M.supplierVapourDensitySource = ing.meta.supplier + ' §9'; }

    /* ---------- §8 OEL / DNEL / PNEC ---------- */
    (M.comps || []).forEach(function (x) {
      var key = casKey(x.c.cas || x.c.id);
      var o = ing.oel.byCas[key];
      if (o) {
        x.supplierOel = o;
        x.supplierOelSource = (o.authority ? o.authority + ' · ' : '') + (o.year ? o.year + ' · ' : '') + ing.meta.supplier + ' §8.1';
      }
      var d = ing.dnelPnec.byCas[key];
      if (d) {
        x.supplierDnel = d.worker;
        x.supplierDnelPop = d.population;
        x.supplierPnec = d.pnec;
        x.supplierDnelPnecSource = ing.meta.supplier + ' §8.1';
      }
      var e = ing.ecotox.byCas[key];
      if (e) {
        x.supplierEcotox = e;
        x.supplierEcotoxSource = ing.meta.supplier + ' §12.1';
      }
      var pe = ing.persistence.byCas[key];
      if (pe) {
        x.supplierPersistence = pe;
        x.supplierPersistenceSource = ing.meta.supplier + ' §12.2';
      }
      var cr = ing.composition && ing.composition.byCas[key];
      if (cr) {
        x.supplierRange = cr.label || ((cr.lo != null ? cr.lo : '') + '–' + (cr.hi != null ? '<' + cr.hi : '') + ' %');
        x.supplierRangeLo = cr.lo;
        x.supplierRangeHi = cr.hi;
        x.supplierRangeSource = cr.source || (ing.meta.supplier + ' §3.2');
      }
      var b = ing.bioaccum.byCas[key];
      if (b) {
        x.supplierBioaccum = b;
        x.supplierBioaccumSource = ing.meta.supplier + ' §12.3/12.4';
      }
    });

    /* ---------- §14 transport ---------- */
    if (ing.transport.un || ing.transport.psn) {
      M.supplierTransport = ing.transport;
      M.supplierTransportSource = ing.meta.supplier + ' §14';
    }

    /* ---------- §13 waste ---------- */
    if (ing.waste.ewc || ing.waste.hp.length) {
      M.supplierWaste = ing.waste;
      M.supplierWasteSource = ing.meta.supplier + ' §13';
    }

    /* ---------- §1 emergency ---------- */
    if (ing.meta.emergency) {
      M.supplierEmergency = ing.meta.emergency;
      M.supplierEmergencyIs24h = !!ing.meta.emergencyIs24h;
      M.supplierEmergencySource = ing.meta.supplier + ' §1.4';
    }

    /* ---------- §12.5 PBT statement ---------- */
    if (ing.meta.pbtStatement) {
      M.supplierPbtStatement = ing.meta.pbtStatement;
      M.supplierPbtStatementSource = ing.meta.supplier + ' §12.5';
    }

    return M;
  };

  /* ---------- validation rules (ACC-* prefix) ---------- */
  D.SUPPLIER.validationRules = function (M) {
    var rules = [];
    var ing = D.SUPPLIER.ingested;
    if (!ing) return rules;
    var S = M.S;

    /* ACC-INGEST-1: ingested value reported as gap */
    /* Checked in the gap register via D.SUPPLIER.isIngested */

    /* ACC-GLOVE: numeric mixture breakthrough without supplier/test reference */
    if (S && S.fields && S.fields.gloveBreakthrough) {
      var gb = String(S.fields.gloveBreakthrough);
      var hasNumeric = /\d+\s*(min|minute|minutes|hour|hours)\b/i.test(gb);
      var isHypothetical = /(hypothetical|demo|example)/i.test(gb);
      var hasReference = /(supplier|test report|measured|verified|permeation|glove supplier)/i.test(gb);
      if ((hasNumeric && !hasReference) || isHypothetical) {
        rules.push({
          id: 'ACC-GLOVE', title: 'Glove breakthrough on mixture without reference',
          status: 'fail', section: 8,
          evidence: 'Numeric breakthrough printed on a mixture with no supplier/test reference: ' + gb.slice(0, 80),
          remedy: 'Remove the numeric value or add the supplier/test confirmation reference.',
          evidenceDetail: gb
        });
      }
    }

    /* ACC-JURIS: foreign-jurisdiction datum in governing column */
    /* Checked in upgrades legal register / flags rendering */

    /* ACC-PROV-1: real supplier value labelled hypothetical/demo */
    /* Checked per-field provenance below */

    /* ACC-VOC: VOC content and limit known, comparison not printed */
    var vocPrinted = (S && S.fields && S.fields.vocComparison) || (M.sections || []).some(function (s) {
      return (s.fields || []).some(function (f) { return f.id === 'upVocComparison'; });
    });
    if (ing.meta && ing.meta.vocContent != null && ing.meta.vocLimit != null) {
      if (!vocPrinted) {
        rules.push({
          id: 'ACC-VOC', title: 'VOC comparison not printed',
          status: 'fail', section: 8,
          evidence: 'Supplier VOC content and limit are known but no comparison is printed (§8).',
          remedy: 'Print VOC content vs limit with category and directive year; mark category VERIFY.'
        });
      }
    }

    /* ACC-CMR: Carc/Muta/Repr ≥ 0.1 % but public-sale restriction not evaluated */
    /* Checked in upgrades legal register */

    /* ACC-CURR: source pre-dates passed milestone, gap not stated */
    /* Checked in upgrades currency panel */

    return rules;
  };

  /* ---------- helpers used by sections / upgrades ---------- */
  D.SUPPLIER.isIngested = function (cas, domain) {
    var ing = D.SUPPLIER.ingested;
    if (!ing) return false;
    var key = casKey(cas);
    if (domain === 'ecotox' && ing.ecotox.byCas[key]) return true;
    if (domain === 'persistence' && ing.persistence.byCas[key]) return true;
    if (domain === 'bioaccum' && ing.bioaccum.byCas[key]) return true;
    if (domain === 'dnelPnec' && ing.dnelPnec.byCas[key]) return true;
    if (domain === 'oel' && ing.oel.byCas[key]) return true;
    if (domain === 'physical') return !!(ing.physical.flashPoint != null || ing.physical.density != null ||
      ing.physical.boilingPoint != null || ing.physical.autoignition != null ||
      ing.physical.vapourPressure.length || ing.physical.kinematicViscosity.length);
    return false;
  };
  D.SUPPLIER.summary = function () {
    var ing = D.SUPPLIER.ingested;
    if (!ing) return 'No supplier SDS ingested.';
    var parts = [ing.meta.supplier || 'supplier', ing.meta.revision || 'rev not stated', ing.meta.vintage || 'date not stated'];
    return parts.join(' · ');
  };

  /* ---------- seeded SIAM reference (parsed from [001_APT][EsmalteSIAMTN][3][en].PDF) ---------- */
  D.SUPPLIER.SIAM_REF = {
    meta: {
      supplier: 'SIAM - Soluciones Informáticas Ambientales',
      revision: 'v3',
      version: '3',
      vintage: '16/02/2017',
      emergency: '+351 808 250 143',
      emergencyIs24h: false,
      vocContent: 626.26, vocUnit: 'g/L', vocSupplyPct: 63.2,
      vocLimit: 300, vocCategory: 'A.d', vocDirective: '2004/42/EC', vocYear: '2010',
      csaStatement: 'The supplier has not carried out evaluation of chemical safety (SIAM §15.2)'
    },
    physical: {
      flashPoint: 22,
      flashMethod: '',
      autoignition: 343,
      density: 0.991,
      boilingPoint: 141,
      kinematicViscosity: [
        { value: 2.18, unit: 'cSt', temp: 20, source: 'SIAM §9' },
        { value: 20.5, raw: '< 20.5 cSt @ 40 °C', unit: 'cSt', temp: 40, source: 'SIAM §9' }
      ],
      dynamicViscosity: [
        { value: 2.16, unit: 'cP', temp: 20, source: 'SIAM §9' }
      ],
      vapourPressure: [
        { value: 1268, unit: 'Pa', temp: 20, source: 'SIAM §9' },
        { value: 6340, unit: 'Pa', temp: 50, source: 'SIAM §9' }
      ],
      /* SIAM §9 states these properties as "Non-applicable" for this liquid
         mixture — a stated value, not missing data. */
      explosiveProperties: 'not applicable (SIAM §9)',
      decompositionTemperature: 'not applicable (SIAM §9)',
      vapourDensity: 'not applicable (SIAM §9)'
    },
    oel: {
      byCas: {
        '71-36-3': { authority: 'SIAM §8.1', type: 'DNEL', value: '310 mg/m³', unit: 'mg/m³', year: '2017' },
        '123-86-4': { authority: 'SIAM §8.1', type: 'DNEL', value: '480 mg/m³', unit: 'mg/m³', year: '2017' },
        '54982-83-1': { authority: 'SIAM §8.1', type: 'DNEL', value: '182 mg/m³', unit: 'mg/m³', year: '2017' },
        '108-88-3': { authority: 'SIAM §8.1', type: 'IOELV', value: '50 ppm / 192 mg/m³', unit: 'ppm/mg/m³', year: '2015' },
        '84989-06-0': { authority: 'SIAM §8.1', type: 'DNEL', value: '7.05 mg/m³', unit: 'mg/m³', year: '2017' }
      }
    },
    dnelPnec: {
      byCas: {
        '71-36-3': {
          worker: [{ route: 'inhalation', type: 'long-term', value: 310, unit: 'mg/m³', time: '8 h' }],
          population: [{ route: 'inhalation', type: 'long-term', value: 55, unit: 'mg/m³', time: '8 h' }, { route: 'oral', type: 'long-term', value: 3.125, unit: 'mg/kg', time: '' }],
          pnec: [
            { medium: 'freshwater', value: 0.082, unit: 'mg/L' }, { medium: 'marine water', value: 0.0082, unit: 'mg/L' },
            { medium: 'STP', value: 2476, unit: 'mg/L' }, { medium: 'intermittent', value: 2.25, unit: 'mg/L' },
            { medium: 'sediment freshwater', value: 0.178, unit: 'mg/kg' }, { medium: 'sediment marine', value: 0.0178, unit: 'mg/kg' },
            { medium: 'soil', value: 0.015, unit: 'mg/kg' }
          ]
        },
        '123-86-4': {
          worker: [{ route: 'inhalation', type: 'long-term', value: 480, unit: 'mg/m³', time: '8 h' }, { route: 'inhalation', type: 'short-term', value: 960, unit: 'mg/m³', time: '15 min' }],
          population: [{ route: 'inhalation', type: 'long-term', value: 102.34, unit: 'mg/m³', time: '8 h' }],
          pnec: [
            { medium: 'freshwater', value: 0.18, unit: 'mg/L' }, { medium: 'marine water', value: 0.018, unit: 'mg/L' },
            { medium: 'STP', value: 35.6, unit: 'mg/L' }, { medium: 'intermittent', value: 0.36, unit: 'mg/L' },
            { medium: 'sediment freshwater', value: 0.981, unit: 'mg/kg' }, { medium: 'sediment marine', value: 0.0981, unit: 'mg/kg' },
            { medium: 'soil', value: 0.0903, unit: 'mg/kg' }
          ]
        },
        '54982-83-1': {
          worker: [{ route: 'inhalation', type: 'long-term', value: 182, unit: 'mg/m³', time: '8 h' }, { route: 'dermal', type: 'long-term', value: 25.8, unit: 'mg/kg', time: '' }],
          population: [{ route: 'inhalation', type: 'long-term', value: 53.9, unit: 'mg/m³', time: '8 h' }, { route: 'dermal', type: 'long-term', value: 15.5, unit: 'mg/kg', time: '' }, { route: 'oral', type: 'long-term', value: 15.5, unit: 'mg/kg', time: '' }],
          pnec: [
            { medium: 'freshwater', value: 0.00088, unit: 'mg/L' }, { medium: 'marine water', value: 0.000088, unit: 'mg/L' },
            { medium: 'STP', value: 1.8, unit: 'mg/L' }, { medium: 'intermittent', value: 0.0088, unit: 'mg/L' },
            { medium: 'sediment freshwater', value: 0.162, unit: 'mg/kg' }, { medium: 'sediment marine', value: 0.0162, unit: 'mg/kg' },
            { medium: 'soil', value: 0.0318, unit: 'mg/kg' }, { medium: 'oral', value: 138, unit: 'g/kg' }
          ]
        },
        '108-88-3': {
          worker: [{ route: 'inhalation', type: 'long-term', value: 192, unit: 'mg/m³', time: '8 h' }, { route: 'inhalation', type: 'short-term', value: 384, unit: 'mg/m³', time: '15 min' }, { route: 'dermal', type: 'long-term', value: 384, unit: 'mg/kg', time: '' }],
          population: [{ route: 'inhalation', type: 'long-term', value: 56.5, unit: 'mg/m³', time: '8 h' }, { route: 'oral', type: 'long-term', value: 8.13, unit: 'mg/kg', time: '' }],
          pnec: [
            { medium: 'freshwater', value: 0.68, unit: 'mg/L' }, { medium: 'marine water', value: 0.68, unit: 'mg/L' },
            { medium: 'STP', value: 13.61, unit: 'mg/L' }, { medium: 'intermittent', value: 0.68, unit: 'mg/L' },
            { medium: 'sediment freshwater', value: 16.39, unit: 'mg/kg' }, { medium: 'sediment marine', value: 16.39, unit: 'mg/kg' },
            { medium: 'soil', value: 2.89, unit: 'mg/kg' }
          ]
        },
        '84989-06-0': {
          worker: [{ route: 'inhalation', type: 'long-term', value: 7.05, unit: 'mg/m³', time: '8 h' }, { route: 'inhalation', type: 'short-term', value: 12.34, unit: 'mg/m³', time: '15 min' }, { route: 'dermal', type: 'long-term', value: 1, unit: 'mg/kg', time: '' }, { route: 'dermal', type: 'short-term', value: 1.75, unit: 'mg/kg', time: '' }],
          pnec: [
            { medium: 'freshwater', value: 0.1, unit: 'mg/L' }, { medium: 'marine water', value: 0.03, unit: 'mg/L' },
            { medium: 'STP', value: 1.14, unit: 'mg/L' }, { medium: 'intermittent', value: 0.044, unit: 'mg/L' },
            { medium: 'sediment freshwater', value: 0.532, unit: 'mg/kg' }, { medium: 'sediment marine', value: 0.16, unit: 'mg/kg' },
            { medium: 'soil', value: 0.38, unit: 'mg/kg' }, { medium: 'oral', value: 19.4, unit: 'g/kg' }
          ]
        }
      }
    },
    ecotox: {
      byCas: {
        '71-36-3': {
          fish: [{ value: 1740, unit: 'mg/L', species: 'Pimephales promelas', temp: 96 }],
          daphnia: [{ value: 1983, unit: 'mg/L', species: 'Daphnia magna', temp: 48 }],
          algae: [{ value: 500, unit: 'mg/L', species: 'Scenedesmus subspicatus', temp: 96 }]
        },
        '123-86-4': {
          fish: [{ value: 62, unit: 'mg/L', species: 'Leuciscus idus', temp: 96 }],
          daphnia: [{ value: 73, unit: 'mg/L', species: 'Daphnia magna', temp: 24 }],
          algae: [{ value: 675, unit: 'mg/L', species: 'Scenedesmus subspicatus', temp: 72 }]
        },
        '108-88-3': {
          fish: [{ value: 13, unit: 'mg/L', species: 'Carassius auratus', temp: 96 }],
          daphnia: [{ value: 11.5, unit: 'mg/L', species: 'Daphnia magna', temp: 48 }],
          algae: [{ value: 125, unit: 'mg/L', species: 'Scenedesmus subspicatus', temp: 48 }]
        },
        '54982-83-1': {
          fish: [{ value: 0.88, unit: 'mg/L', species: 'Oncorhynchus mykiss', temp: 96 }],
          daphnia: [],
          algae: [{ value: 17, unit: 'mg/L', species: 'Pseudokirchneriella subcapitata', temp: 72 }]
        },
        '84989-26-4': {
          fish: [{ value: null, unit: 'mg/L', species: 'range 10-100', temp: 96 }],
          daphnia: [{ value: null, unit: 'mg/L', species: 'range 10-100', temp: 48 }],
          algae: [{ value: null, unit: 'mg/L', species: 'range 10-100', temp: 96 }]
        }
      }
    },
    persistence: {
      byCas: {
        '71-36-3': { percent: 98, period: '19 d', bodCod: 0.69, method: 'SIAM §12.2' },
        '123-86-4': { percent: 84, period: '5 d', bodCod: 0.79, method: 'SIAM §12.2' },
        '84989-26-4': { percent: 0, period: '28 d', bodCod: null, method: 'SIAM §12.2' },
        '54982-83-1': { percent: 76, period: '28 d', bodCod: null, method: 'SIAM §12.2' },
        '108-88-3': { percent: 100, period: '14 d', bodCod: null, method: 'SIAM §12.2' }
      }
    },
    bioaccum: {
      byCas: {
        '71-36-3': { logPow: 0.88, bcf: 1, koc: 2.44, henry: 0.0539 },
        '123-86-4': { logPow: 1.78, bcf: 4, koc: null, henry: null },
        '108-88-3': { logPow: 2.73, bcf: 13, koc: 178, henry: 672.8 },
        '54982-83-1': { logPow: null, bcf: null, koc: 1800, henry: null }
      }
    },
    composition: {
      byCas: {
        '71-36-3': { lo: 25, hi: 50, label: '25 – <50 %' },
        '123-86-4': { lo: 10, hi: 25, label: '10 – <25 %' },
        '84989-26-4': { lo: 10, hi: 25, label: '10 – <25 %' },
        '54982-83-1': { lo: 10, hi: 25, label: '10 – <25 %' },
        '108-88-3': { lo: 10, hi: 25, label: '10 – <25 %' },
        '84989-06-0': { lo: 2.5, hi: 10, label: '2.5 – <10 %' }
      }
    },
    transport: {
      un: '1263', psn: 'PAINT', class: '3', pg: 'II',
      sp: ['163', '367', '640D', '650'], lq: '5 L', tunnel: 'D/E', ems: 'F-E, S-E', pi: ''
    },
    waste: {
      ewc: '08 01 11*',
      hp: ['HP3', 'HP4', 'HP5', 'HP7', 'HP10', 'HP11'],
      description: 'Waste paint and varnish containing organic solvents or other dangerous substances'
    }
  };

  /* NOTE: SIAM reference data is ingested on demand only — by the enamel
     demo loader (ui.js) or an explicit supplier import. It must never be
     auto-applied to unrelated blends. */
})();

