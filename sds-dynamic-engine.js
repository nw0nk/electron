/* Dynamic SDS engine - computation core.
   Implements the composition -> classification -> label -> storage/reaction cascade. */
(function () {
  'use strict';
  var D = window.SDSD = window.SDSD || {};

  var GENERIC = {
    eyeDam1: { cutoff: 3, haz: 'eyeDam1', label: 'Eye Dam. 1', h: 'H318' },
    eyeIrrit2: { cutoff: 10, haz: 'eyeIrrit2', label: 'Eye Irrit. 2', h: 'H319' },
    skinCorr1: { cutoff: 5, haz: 'skinCorr1', label: 'Skin Corr. 1', h: 'H314', aliases: ['skinCorr1A', 'skinCorr1B'] },
    skinIrrit2: { cutoff: 10, haz: 'skinIrrit2', label: 'Skin Irrit. 2', h: 'H315' },
    skinSens1: { cutoff: 0.1, haz: 'skinSens1', label: 'Skin Sens. 1', h: 'H317' },
    stotSe1: { cutoff: 10, haz: 'stotSe1', label: 'STOT SE 1', h: 'H370' },
    stotSe2: { cutoff: 10, haz: 'stotSe2', label: 'STOT SE 2', h: 'H371' },
    stotSe3: { cutoff: 20, haz: 'stotSe3', label: 'STOT SE 3', h: 'H336' },
    carc1B: { cutoff: 0.1, haz: 'carc1B', label: 'Carc. 1B', h: 'H350' }
  };

  var ROUTES = {
    oral: { label: 'Oral', unit: 'mg/kg', h: { 1: 'H300', 2: 'H300', 3: 'H301', 4: 'H302' }, thr: [5, 50, 300, 2000], p: { 1: 'P301+P310', 2: 'P301+P310', 3: 'P301+P310', 4: 'P301+P312' } },
    dermal: { label: 'Dermal', unit: 'mg/kg', h: { 1: 'H310', 2: 'H310', 3: 'H311', 4: 'H312' }, thr: [50, 200, 1000, 2000], p: { 1: 'P302+P352', 2: 'P302+P352', 3: 'P302+P352', 4: 'P302+P352' } },
    vapour: { label: 'Inhalation — vapour', unit: 'mg/L/4 h', h: { 1: 'H330', 2: 'H330', 3: 'H331', 4: 'H332' }, thr: [0.5, 2, 10, 20], p: { 1: 'P304+P340', 2: 'P304+P340', 3: 'P304+P340', 4: 'P304+P340' } },
    dust: { label: 'Inhalation — dust/mist', unit: 'mg/L/4 h', h: { 1: 'H330', 2: 'H330', 3: 'H331', 4: 'H332' }, thr: [0.05, 0.5, 1, 5], p: { 1: 'P304+P340', 2: 'P304+P340', 3: 'P304+P340', 4: 'P304+P340' } },
    gas: { label: 'Inhalation — gas', unit: 'ppmV/4 h', h: { 1: 'H330', 2: 'H330', 3: 'H331', 4: 'H332' }, thr: [100, 500, 2500, 20000], p: { 1: 'P304+P340', 2: 'P304+P340', 3: 'P304+P340', 4: 'P304+P340' } }
  };
  D.ROUTES = ROUTES;

  function num(v) { if (v === '' || v == null) return null; var n = Number(v); return isFinite(n) ? n : null; }
  function round(n, d) { var f = Math.pow(10, d == null ? 2 : d); return Math.round((n + Number.EPSILON) * f) / f; }
  function fmt(n, d) {
    if (n == null) return '—';
    var v = round(n, d == null ? 2 : d);
    return String(v).replace('.', ',');
  }
  function uniq(a) { var seen = {}, out = []; a.forEach(function (x) { if (!seen[x]) { seen[x] = 1; out.push(x); } }); return out; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  D.util = { num: num, round: round, fmt: fmt, uniq: uniq, esc: esc, clone: clone };
  D.num = num; D.round = round; D.fmt = fmt; D.uniq = uniq; D.esc = esc; D.clone = clone;

  /* ---------- default authoring state ---------- */
  D.defaultState = function () {
    var st = {
      version: 1,
      region: 'global',
      productType: 'mixture',
      form: 'liquid',
      concMode: 'exact',
      balance: 'unknown',
      user: 'industrial',
      packSize: 5,
      packUnit: 'L',
      packaging: 'hdpe',
      storageRegime: 'ambient',
      ambientMin: 15,
      ambientMax: 25,
      su: 'SU3', proc: 'PROC7', pc: 'PC35', erc: 'ERC7',
      waterReactive: 'unknown',
      peroxide: 'unknown',
      inhibitor: 'none',
      inhibitorPpm: '',
      nano: 'no',
      wasteRoute: 'reclaim',
      transportMode: 'road',
      flash: -18,
      flashFor: '',
      flashMethod: 'closed cup (ASTM D56)',
      mixtureBp: '',
      tierCConfirmed: {},
      dataConfidence: 'B',
      components: [
        { id: 'acetone', pct: 70, lo: '', hi: '', mode: 'exact' },
        { id: 'ethanol', pct: 30, lo: '', hi: '', mode: 'exact' }
      ],
      custom: [],
      identity: { nameAuto: true, codeAuto: true, useAuto: true },
      fields: {
        tradeName: '',
        productCode: '',
        supplier: 'Example Formulations Ltd. — replace with your legal entity',
        preparer: 'Competent person (name)',
        revisionDate: D.today(),
        engineeringControls: 'Local exhaust ventilation at the point of use; eye-wash and emergency shower within 10 seconds.'
      },
      confirmed: {},
      acks: {},
      blendException: { protocol: '', reason: '', controls: '', confirmed: false },
      stale: false,
      cascade: 0,
      impact: {}
    };
    var idn = D.suggestIdentity(st);
    st.fields.tradeName = idn.tradeName;
    st.fields.productCode = idn.productCode;
    st.fields.recommendedUse = idn.recommendedUse;
    st.flashFor = D.compSignature(st);
    return st;
  };

  /* A measured flash point belongs to one composition. The signature makes
     the value stale as soon as a component or concentration changes; it is
     never carried across to a different blend. */
  D.compSignature = function (S) {
    return (S && S.components || []).map(function (row) {
      return row.id + ':' + round(D.effPct(row), 2);
    }).sort().join('|');
  };

  D.effPct = function (row) {
    if (!row) return 0;
    if (row.mode === 'exact') return num(row.pct) || 0;
    var hi = num(row.hi);
    if (hi != null) return hi;
    return num(row.pct) || 0;
  };
  D.tsBand = function (hi) {
    var v = Number(hi) || 0;
    if (v <= 1) return [0.1, 1];
    if (v <= 5) return [1, 5];
    if (v <= 10) return [5, 10];
    if (v <= 30) return [10, 30];
    if (v <= 60) return [30, 60];
    return [60, 100];
  };
  D.pctLabel = function (row, region) {
    if (row.mode === 'exact') return fmt(num(row.pct) || 0, 2) + ' %';
    if (row.mode === 'trade' && region === 'us') {
      var b = D.tsBand(row.hi != null ? row.hi : row.pct);
      return fmt(b[0], b[1]) + '–' + fmt(b[1], 0) + ' % (HCS 2024 band)';
    }
    var lo = num(row.lo), hi = num(row.hi);
    if (lo == null && hi == null) return fmt(num(row.pct) || 0, 2) + ' %';
    return fmt(lo, 2) + '–' + fmt(hi, 2) + ' %' + (row.mode === 'trade' ? ' (trade secret)' : '');
  };

  /* ---------- product identity derived from the blend ---------- */
  var ID_ABBREV = {
    acetone: 'A', ethanol: 'E', methanol: 'M', ipa: 'IPA', h2o2: 'H2O2',
    naoh: 'NaOH', koh: 'KOH', butyl_acrylate: 'BA', melamine: 'MEL',
    tio2: 'TiO2', quinoline: 'Q', ammonium_nitrate: 'AN'
  };
  var ID_ROLE_NAME = {
    solvent: 'Solvent', oxidiser: 'Oxidiser', corrosive: 'Corrosive',
    monomer: 'Monomer', powder: 'Powder', pigment: 'Pigment',
    carcinogen: 'Specialty chemical', component: 'Chemical'
  };
  var ID_ROLE_USE = {
    solvent: 'solvent and degreasing',
    oxidiser: 'oxidising, bleaching and disinfection',
    monomer: 'polymerisation and resin manufacture',
    powder: 'powder formulation and coating',
    pigment: 'pigment dispersion and coating',
    carcinogen: 'contained industrial processing',
    component: 'chemical processing'
  };
  function identityComps(S, M) {
    if (M && M.comps && M.comps.length) {
      return M.comps.map(function (x) { return { c: x.c, pct: x.pct }; });
    }
    var out = [];
    (S.components || []).forEach(function (row) {
      var c = D.compById ? D.compById(row.id, S.custom) : null;
      if (c) out.push({ c: c, pct: D.effPct(row) });
    });
    return out;
  }
  function identityRole(c) {
    var r = String((c && c.role) || 'component').toLowerCase();
    if (/solvent/.test(r)) return 'solvent';
    if (/oxid/.test(r)) return 'oxidiser';
    if (/corros|acid|alkali|base/.test(r)) return 'corrosive';
    if (/monomer/.test(r)) return 'monomer';
    if (/powder/.test(r)) return 'powder';
    if (/pigment|filler/.test(r)) return 'pigment';
    if (/carcin/.test(r)) return 'carcinogen';
    if (/component|unassigned|unknown|other/.test(r) || !r) {
      var hay = String(c.name || '') + ' ' + (c.synonyms || []).join(' ') + ' ' + String(c.formula || '');
      if (/acid|hydrochloric|sulfuric|sulphuric|nitric|phosphoric/.test(hay)) return 'corrosive';
      if (/hydroxide|alkali|\bbase\b/.test(hay)) return 'corrosive';
      if (/peroxide|oxid/.test(hay)) return 'oxidiser';
      if (/solvent|alcohol|acetone|ethanol|methanol|propanol|isopropanol/.test(hay)) return 'solvent';
      if (/acrylate|monomer|styrene/.test(hay)) return 'monomer';
      if (/titanium dioxide|pigment|filler/.test(hay)) return 'pigment';
      if (/powder|dust/.test(hay)) return 'powder';
      if (/carcinogen/.test(hay)) return 'carcinogen';
    }
    return 'component';
  }
  function identityAcid(c) {
    return /acid/i.test(String(c.name || '') + ' ' + String(c.role || '') + ' ' + (c.synonyms || []).join(' '));
  }
  function identityUsePhrase(c) {
    var role = identityRole(c);
    if (role === 'corrosive') return identityAcid(c) ? 'acid cleaning and pH adjustment' : 'alkaline cleaning and pH adjustment';
    return ID_ROLE_USE[role];
  }
  function identityAbbrev(c) {
    if (ID_ABBREV[c.id]) return ID_ABBREV[c.id];
    if (c.formula && /^[A-Za-z0-9]+$/.test(c.formula) && c.formula.length <= 8) return c.formula;
    var words = String(c.name || '').replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
    if (words.length > 1) return words.map(function (w) { return w.charAt(0).toUpperCase(); }).join('').slice(0, 4);
    return String(c.name || 'X').replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase() || 'X';
  }
  function identityPct(p) { return String(Math.round((Number(p) || 0) * 100) / 100); }
  function identityCodePct(p) { return identityPct(p).replace(/[.,]/g, ''); }
  function identityCodeStem(codes) {
    if (codes.length === 1) return codes[0];
    if (codes.every(function (c) { return c.length === 1; })) return codes.join('');
    return codes.join('-');
  }
  function identityBaseName(name) {
    return String(name || '').replace(/\s+\d+(?:[.,]\d+)?\s*%\s*$/, '').trim();
  }
  D.suggestIdentity = function (S, M) {
    S = S || {};
    var comps = identityComps(S, M);
    var descriptors = [S.su || 'SU3', S.proc || 'PROC7', S.pc || 'PC35', S.erc || 'ERC7'].join(' / ');
    if (!comps.length) {
      return {
        tradeName: 'Untitled mixture',
        productCode: 'NEW-MIX',
        recommendedUse: 'No components selected. Add components to generate the identified use. Descriptors: ' + descriptors + '.'
      };
    }
    var pcts = comps.map(function (x) { return identityPct(x.pct); });
    var codes = comps.map(function (x) { return identityAbbrev(x.c); });
    var codeStem = identityCodeStem(codes);
    var roles = uniq(comps.map(function (x) { return identityRole(x.c); }));
    var tradeName;
    if (comps.length === 1) {
      var c0 = comps[0].c, p0 = Number(comps[0].pct) || 0;
      var base = identityBaseName(c0.name);
      if (p0 > 0 && p0 < 99.995) {
        var formWord = '';
        if (c0.id === 'h2o2' || (identityRole(c0) === 'oxidiser' && S.balance === 'water')) formWord = ' aqueous solution';
        else if (S.form === 'powder' || c0.form === 'powder') formWord = ' powder';
        else if (S.form === 'solid' || c0.form === 'solid') formWord = ' solid';
        else if (S.form === 'gas' || c0.form === 'gas') formWord = ' gas';
        else formWord = ' solution';
        tradeName = base + ' ' + pcts[0] + ' %' + formWord;
      } else {
        tradeName = c0.name;
      }
    } else if (roles.length === 1) {
      tradeName = ID_ROLE_NAME[roles[0]] + ' blend ' + codeStem + '-' + pcts.join('/');
    } else if (comps.length === 2) {
      tradeName = identityBaseName(comps[0].c.name) + ' / ' + identityBaseName(comps[1].c.name) + ' ' + pcts.join('/');
    } else {
      tradeName = 'Chemical blend ' + codeStem + '-' + pcts.join('/');
    }
    var productCode = codeStem + '-' + pcts.map(function (p) { return identityCodePct(Number(p)); }).join('');
    var phrases = uniq(comps.map(function (x) { return identityUsePhrase(x.c); }));
    var useLead = phrases.length === 1
      ? 'Industrial ' + phrases[0] + ' use.'
      : 'Industrial use: ' + phrases.join('; ') + '.';
    return {
      tradeName: tradeName,
      productCode: productCode,
      recommendedUse: useLead + ' Descriptors: ' + descriptors + '.'
    };
  };
  D.applyIdentity = function (S, M) {
    var idn = D.suggestIdentity(S, M);
    S.fields = S.fields || {};
    S.identity = S.identity || { nameAuto: true, codeAuto: true, useAuto: true };
    if (S.identity.nameAuto !== false) S.fields.tradeName = idn.tradeName;
    if (S.identity.codeAuto !== false) S.fields.productCode = idn.productCode;
    if (S.identity.useAuto !== false) S.fields.recommendedUse = idn.recommendedUse;
    return idn;
  };
  D.migrateIdentity = function (S) {
    var sug = D.suggestIdentity(S);
    var name = String((S.fields && S.fields.tradeName) || '');
    var code = String((S.fields && S.fields.productCode) || '');
    var use = String((S.fields && S.fields.recommendedUse) || '');
    function legacyName(v) {
      return !v || v === sug.tradeName ||
        /^Solvent blend [A-Z]+-\d/.test(v) ||
        /^Hydrogen peroxide \d+(?:[.,]\d+)? % aqueous solution$/.test(v) ||
        /^Acetone \/ sodium hydroxide 70\/30$/.test(v) ||
        /^Hydrogen peroxide \/ sodium hydroxide 30\/20$/.test(v);
    }
    function legacyCode(v) {
      return !v || v === sug.productCode ||
        /^(AE|AEM|H2O2|AE-NaOH|H2O2-NaOH)-/.test(v);
    }
    return {
      nameAuto: legacyName(name),
      codeAuto: legacyCode(code),
      useAuto: !use || use === sug.recommendedUse || /^Industrial solvent and degreasing use\. Descriptors:/.test(use)
    };
  };

  /* ---------- hazard add / merge helpers ---------- */
  function addHaz(M, key, meta, basis, arithmetic, extra) {
    if (!meta) return;
    var h = meta.h ? (Array.isArray(meta.h) ? meta.h : [meta.h]) : [];
    var existing = M.hazards.filter(function (x) { return x.key === key; })[0];
    if (existing) {
      existing.basis = existing.basis ? existing.basis + '; ' + basis : basis;
      existing.arithmetic = existing.arithmetic ? existing.arithmetic + ' · ' + arithmetic : arithmetic;
      if (extra && extra.targets) existing.targets = uniq((existing.targets || []).concat(extra.targets));
      return existing;
    }
    var hz = {
      key: key, label: meta.label, h: h, p: (meta.p || []).slice(),
      signal: meta.signal || 'Warning', pictos: (meta.pictos || []).slice(),
      basis: basis || '', arithmetic: arithmetic || '', targets: (extra && extra.targets) || [],
      feeds: extra && extra.feeds ? extra.feeds : ['2', '4', '5', '6', '7', '8', '11', '13', '14', '15', '16']
    };
    M.hazards.push(hz);
    return hz;
  }

  function hasHaz(M, key) { return M.hazards.some(function (x) { return x.key === key; }); }
  function removeHaz(M, key) { M.hazards = M.hazards.filter(function (x) { return x.key !== key; }); }

  /* ---------- physical hazard ---------- */
  function physical(S, M) {
    var form = S.form, rows = M.comps;
    var applicable = form === 'liquid' || form === 'paste' || form === 'aerosol';
    var p = {
      applicable: applicable, form: form, flash: null, method: S.flashMethod, bp: null,
      cat: null, pending: false, required: false, note: '', basis: '', arithmetic: '',
      flamComponents: rows.filter(function (x) { return x.c.flags.flam || (x.c.flash != null && x.c.flash < 61); }).map(function (x) { return x.c.name; })
    };
    if (!applicable) {
      p.note = form === 'solid' || form === 'powder'
        ? 'Flammable-liquid classification is not applicable to a solid/powder. Dust explosion and combustible-dust controls are assessed in §7 and §9.'
        : 'Flammable-liquid classification is not applicable to a gas. Gas flammability requires test data.';
      if (form === 'powder' || form === 'solid') {
        var dust = rows.filter(function (x) { return x.c.flags.dust || x.c.flags.combustibleDust; });
        if (dust.length) p.note += ' Dust-forming components: ' + dust.map(function (x) { return x.c.name; }).join(', ') + '.';
      }
      return p;
    }
    var flash = num(S.flash);
    var bp = num(S.mixtureBp);
    var sig = D.compSignature(S);
    var measuredForOther = !!(S.flashFor && S.flashFor !== sig && flash != null);
    if (measuredForOther) {
      p.staleFlash = true;
      p.note = 'The measured flash point was entered for a different composition (' + S.flashFor + '). Re-enter it for the current composition; the stale value is not used.';
      flash = null;
    }
    if (S.productType === 'substance' && rows.length === 1) {
      flash = rows[0].c.flash;
      bp = rows[0].c.bp;
      p.basis = 'Substance data (component flash / initial boiling point).';
      p.pureValue = true;
    } else if (rows.length === 1 && rows[0].pct >= 99.5 && flash == null && rows[0].c.flash != null) {
      flash = rows[0].c.flash;
      bp = rows[0].c.bp;
      p.basis = 'Single component at 100 %: the substance flash point is used as the pure-substance value.';
      p.pureValue = true;
    } else {
      var bps = rows.map(function (x) { return x.c.bp; }).filter(function (v) { return v != null; });
      if (bp == null && bps.length) bp = Math.min.apply(null, bps);
      p.basis = 'Mixture data: measured flash point and initial boiling point; component values are indicative only.';
    }
    p.flash = flash; p.bp = bp;
    p.required = M.comps.some(function (x) { return x.c.flags.flam || (x.c.flash != null && x.c.flash < 61); }) && S.productType === 'mixture';
    if (flash == null) {
      p.pending = p.required;
      p.note = measuredForOther ? p.note
        : p.required
          ? 'PENDING — a measured mixture flash point and test method are required. Component flash points are not additive and are not used to classify the mixture.'
          : 'Flash point: not applicable — no flammable component is present and the product is not combustible.';
      return p;
    }
    if (flash > 93) {
      p.cat = null; p.note = 'Flash point above 93 °C: not classified as a flammable liquid.';
      return p;
    }
    if (flash > 60) {
      if (S.region === 'fr' || S.region === 'de' || S.region === 'es' || S.region === 'uk') {
        p.cat = null;
        p.note = 'Flash point ' + fmt(flash, 1) + ' °C falls in GHS Category 4 (60–93 °C), but Category 4 is not adopted under CLP / GB CLP. Not classified.';
        return p;
      }
      p.cat = 4;
    } else if (flash >= 23) {
      p.cat = 3;
    } else {
      p.cat = (bp != null && bp <= 35) ? 1 : 2;
    }
    if (p.cat === 1 || p.cat === 2) { p.arithmetic = 'FP ' + fmt(flash, 1) + ' °C < 23 °C; initial BP ' + fmt(bp, 1) + ' °C ' + (p.cat === 1 ? '≤ 35 °C' : '> 35 °C') + ' → Cat ' + p.cat; }
    else { p.arithmetic = 'FP ' + fmt(flash, 1) + ' °C → Cat ' + p.cat; }
    if (flash < 23 && bp == null) p.note = 'Initial boiling point not supplied; Category 2 used provisionally. Enter a measured initial BP to confirm Cat 1 vs Cat 2.';
    if (S.form === 'aerosol') p.note = 'Aerosol form: the liquid-fraction flash point is shown, but aerosol flammability / ignition-distance testing is also required.';
    addHaz(M, 'flam' + p.cat, D.HAZ['flam' + p.cat], p.basis, p.arithmetic, { feeds: ['2', '4', '5', '7', '8', '13', '14', '15', '16'] });
    return p;
  }

  /* ---------- special H2O2 ladder ---------- */
  function h2o2Hazards(M) {
    M.comps.forEach(function (x) {
      if (x.c.special !== 'h2o2') return;
      var pct = x.pct, n = x.c.name;
      if (pct >= 70) {
        addHaz(M, 'oxLiq1', D.HAZ.oxLiq1, n, pct + ' % ≥ 70 % → Ox. Liq. 1');
        addHaz(M, 'skinCorr1A', D.HAZ.skinCorr1A, n, pct + ' % ≥ 70 % → Skin Corr. 1A');
      } else if (pct >= 50) {
        addHaz(M, 'oxLiq2', D.HAZ.oxLiq2, n, pct + ' % in 50–<70 % → Ox. Liq. 2');
        addHaz(M, 'skinCorr1B', D.HAZ.skinCorr1B, n, pct + ' % in 50–<70 % → Skin Corr. 1B');
      } else if (pct >= 35) {
        addHaz(M, 'skinIrrit2', D.HAZ.skinIrrit2, n, pct + ' % in 35–<50 % → Skin Irrit. 2');
      }
      if (pct >= 8 && pct < 50) addHaz(M, 'eyeDam1', D.HAZ.eyeDam1, n, pct + ' % in 8–<50 % → Eye Dam. 1');
      else if (pct >= 5 && pct < 8) addHaz(M, 'eyeIrrit2', D.HAZ.eyeIrrit2, n, pct + ' % in 5–<8 % → Eye Irrit. 2');
      if (pct >= 35) addHaz(M, 'stotSe3resp', D.HAZ.stotSe3resp, n, pct + ' % ≥ 35 % → STOT SE 3 (respiratory)');
      if (pct >= 25) {
        addHaz(M, 'aquaticAcute1', D.HAZ.aquaticAcute1, n, pct + ' % × M 1 = ' + fmt(pct, 2) + ' ≥ 25 % → Aquatic Acute 1');
        M.aquaticChronicCandidate = true;
      }
    });
  }

  /* ---------- health hazards: SCL override then generic additivity ---------- */
  function health(S, M) {
    Object.keys(GENERIC).forEach(function (key) {
      var def = GENERIC[key];
      var sum = 0, triggers = [], excluded = [];
      M.comps.forEach(function (x) {
        if (x.c.special === 'h2o2') return;
        var sclKeys = [key].concat(def.aliases || []);
        var scl = null, sclKey = null;
        sclKeys.forEach(function (k) { if (x.c.scl && x.c.scl[k] && !scl) { scl = x.c.scl[k]; sclKey = k; } });
        if (scl) {
          if (x.pct >= scl.min && (scl.max == null || x.pct < scl.max)) {
            triggers.push({ c: x, scl: scl, sclKey: sclKey });
          } else {
            excluded.push({ c: x, scl: scl });
          }
          return;
        }
        if ((x.c.classes || []).indexOf(key) >= 0) sum += x.pct;
      });
      if (!triggers.length && sum < def.cutoff) return;
      var metaKey = triggers.length ? (triggers[0].sclKey || def.haz) : def.haz;
      var meta = D.HAZ[metaKey] || D.HAZ[def.haz] || { label: def.label, h: def.h, signal: 'Warning', pictos: ['GHS07'], p: [] };
      var basisParts = [], arithParts = [], targets = [];
      triggers.forEach(function (t) {
        basisParts.push(t.c.c.name + ' SCL ' + t.scl.min + (t.scl.max != null ? '–<' + t.scl.max : '+') + ' %');
        arithParts.push(fmt(t.c.pct, 2) + ' % ≥ ' + t.scl.min + ' % (' + t.c.c.name + ' SCL)');
        if (t.scl.targets) targets = targets.concat(t.scl.targets);
      });
      if (sum >= def.cutoff) {
        var contributors = M.comps.filter(function (x) { return x.c.special !== 'h2o2' && (x.c.classes || []).indexOf(key) >= 0 && !(x.c.scl && (x.c.scl[key] || (def.aliases || []).some(function (a) { return x.c.scl[a]; }))); });
        basisParts.push('generic cut-off ≥ ' + def.cutoff + ' %');
        arithParts.push(fmt(sum, 2) + ' % = Σ ' + contributors.map(function (x) { return fmt(x.pct, 2) + ' % ' + x.c.name; }).join(' + ') + ' ≥ ' + def.cutoff + ' %');
      }
      if (!triggers.length && excluded.length && sum < def.cutoff) {
        arithParts.push('SCL excluded: ' + excluded.map(function (e) { return e.c.c.name + ' ' + fmt(e.c.pct, 2) + ' % < ' + e.scl.min + ' %'; }).join('; '));
      }
      addHaz(M, metaKey, meta, basisParts.join('; '), arithParts.join(' · '), { targets: uniq(targets), feeds: ['2', '4', '6', '8', '11', '16'] });
      M.healthRules.push({ key: key, sum: sum, cutoff: def.cutoff, triggers: triggers.length, excluded: excluded.length, arithmetic: arithParts.join(' · ') });
    });

    /* metal corrosion for caustic components */
    var caustic = M.comps.filter(function (x) { return x.c.flags.caustic && x.pct >= 2; });
    if (caustic.length) addHaz(M, 'metCorr1', D.HAZ.metCorr1, caustic.map(function (x) { return x.c.name; }).join(', '), 'caustic concentration ≥ 2 % → Met. Corr. 1', { feeds: ['2', '7', '10', '14'] });

    /* supersession: keep the most severe class only */
    if (hasHaz(M, 'skinCorr1A') || hasHaz(M, 'skinCorr1B')) removeHaz(M, 'skinIrrit2');
    if (hasHaz(M, 'eyeDam1')) removeHaz(M, 'eyeIrrit2');
    if (hasHaz(M, 'stotSe1')) { removeHaz(M, 'stotSe2'); removeHaz(M, 'stotSe3'); }
    else if (hasHaz(M, 'stotSe2')) removeHaz(M, 'stotSe3');
  }

  /* ---------- acute toxicity ATE_mix ---------- */
  function acute(M) {
    var out = { routes: [], hazards: [], any: false, contributions: [] };
    Object.keys(ROUTES).forEach(function (r) {
      var def = ROUTES[r], sum = 0, parts = [];
      M.comps.forEach(function (x) {
        var v = x.c.ate && x.c.ate[r];
        if (v == null || !(v > 0)) return;
        sum += x.pct / v;
        parts.push({ name: x.c.name, pct: x.pct, ate: v });
      });
      if (!parts.length || sum <= 0) return;
      var ate = 100 / sum;
      var cat = null;
      for (var i = 0; i < def.thr.length; i++) { if (ate <= def.thr[i]) { cat = i + 1; break; } }
      out.any = true;
      out.routes.push({ route: r, label: def.label, unit: def.unit, ate: ate, cat: cat, parts: parts, sum: sum, h: cat ? def.h[cat] : null });
      out.contributions = out.contributions.concat(parts);
    });
    var byCat = {};
    out.routes.forEach(function (r) { if (r.cat) { (byCat[r.cat] = byCat[r.cat] || []).push(r); } });
    Object.keys(byCat).forEach(function (cat) {
      var rs = byCat[cat], hcodes = [], pictos = Number(cat) <= 3 ? ['GHS06'] : ['GHS07'];
      rs.forEach(function (r) { hcodes.push(r.h); });
      hcodes = uniq(hcodes);
      var merged = mergeAcuteCodes(hcodes);
      var meta = {
        label: 'Acute Tox. ' + cat + ' (' + rs.map(function (r) { return r.label.replace('Inhalation — ', ''); }).join(', ') + ')',
        h: merged, signal: Number(cat) <= 3 ? 'Danger' : 'Warning', pictos: pictos,
        p: ['P264', 'P270'].concat(rs.map(function (r) { return ROUTES[r.route].p[cat]; })).concat(['P321', 'P405', 'P501'])
      };
      addHaz(M, 'acute' + cat, meta, 'ATE_mix calculated from component ATE values', rs.map(function (r) { return r.label + ': 100 / Σ(C/ATE) = ' + fmt(r.ate, 1) + ' ' + r.unit; }).join(' · '), { feeds: ['2', '4', '8', '11', '14', '16'] });
      out.hazards.push(meta);
    });
    return out;
  }
  function mergeAcuteCodes(codes) {
    var set = {}; codes.forEach(function (c) { set[c] = 1; });
    if (set.H300 && set.H310 && set.H330) return ['H300+H310+H330'];
    if (set.H301 && set.H311 && set.H331) return ['H301+H311+H331'];
    if (set.H302 && set.H312 && set.H332) return ['H302+H312+H332'];
    return codes;
  }

  /* ---------- label assembly ---------- */
  function label(S, M) {
    var pictos = [], signal = 'none';
    M.hazards.forEach(function (h) {
      (h.pictos || []).forEach(function (p) { if (pictos.indexOf(p) < 0) pictos.push(p); });
      if (h.signal === 'Danger') signal = 'Danger';
      else if (h.signal === 'Warning' && signal !== 'Danger') signal = 'Warning';
    });
    var order = ['GHS01', 'GHS02', 'GHS03', 'GHS04', 'GHS05', 'GHS06', 'GHS07', 'GHS08', 'GHS09'];
    pictos.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
    M.signal = signal; M.pictos = pictos;

    /* H codes */
    var hcodes = [];
    M.hazards.forEach(function (h) { hcodes = hcodes.concat(h.h); });
    var euh = [];
    M.comps.forEach(function (x) {
      (x.c.euH || []).forEach(function (e) {
        /* A1: EUH066 is carried above its 10 % cut-off and drops at 5 %.
           Other supplemental statements keep the 1 % floor. */
        if (e === 'EUH066' ? x.pct >= 10 : x.pct >= 1) euh.push(e);
      });
    });
    if (S.productType === 'mixture' && S.user === 'consumer') euh.push('EUH210');
    if ((S.form === 'powder' || S.form === 'solid') && M.comps.some(function (x) { return x.c.flags.dust; })) euh.push('EUH212');
    euh = uniq(euh);
    if (S.fields && S.fields.additionalEuh) {
      String(S.fields.additionalEuh).split(/[,;]+/).forEach(function (x) { x = x.trim().toUpperCase(); if (x) euh.push(x); });
    }
    var hList = [], seen = {};
    hcodes = uniq(hcodes);
    hcodes.forEach(function (c) {
      if (seen[c]) return; seen[c] = 1;
      var text = D.hTextWithTarget(c, collectTargets(M, c));
      hList.push({ code: c, text: text, kind: 'H' });
    });
    euh.forEach(function (c) {
      if (seen[c]) return; seen[c] = 1;
      hList.push({ code: c, text: D.hText(c) || 'Statement text not loaded', kind: 'EUH' });
    });
    M.hList = hList;
    M.hCodes = hList.map(function (x) { return x.code; });
    M.euh = euh;

    /* P codes */
    var pall = [];
    M.hazards.forEach(function (h) { pall = pall.concat(h.p || []); });
    if (S.user === 'consumer') pall.push('P102');
    if (M.aquatic && M.aquatic.triggered) pall.push('P273', 'P391');
    pall = uniq(pall).filter(function (p) { return D.P_TEXT[p] || /^P\d/.test(p); });
    if (S.form === 'powder' || S.form === 'solid') {
      pall = pall.filter(function (p) { return p !== 'P261'; });
      if (!pall.some(function (p) { return p === 'P260'; }) && pall.some(function (p) { return p === 'P271' || p === 'P304+P340'; })) pall.push('P260');
    } else {
      pall = pall.filter(function (p) { return p !== 'P260'; });
      if (!pall.some(function (p) { return p === 'P261'; }) && pall.some(function (p) { return p === 'P271' || p === 'P304+P340'; })) pall.push('P261');
    }
    pall = sortP(uniq(pall));
    var reduced = (S.region === 'fr' || S.region === 'de' || S.region === 'es') && Number(S.packSize) > 0 && Number(S.packSize) <= 0.125 && S.packUnit === 'L';
    var max = reduced ? 4 : 6;
    var labelP = pickLabelP(pall, max);
    M.pAll = pall; M.pLabel = labelP; M.reducedLabel = reduced;
    M.labelRationale = (S.fields && S.fields.labelRationale) || (reduced
      ? 'Reduced labelling (≤125 mL): ' + max + ' highest-priority statements retained; the full derived set is printed in §2.2.'
      : 'GHS prudence rule: the six highest-priority statements are shown on the label; the full derived set is printed in §2.2.');
  }
  function collectTargets(M, code) {
    if (code !== 'H370' && code !== 'H371' && code !== 'H372' && code !== 'H373') return [];
    var t = [];
    M.hazards.forEach(function (h) { if (h.h.indexOf(code) >= 0) t = t.concat(h.targets || []); });
    return uniq(t);
  }
  function sortP(arr) {
    return arr.slice().sort(function (a, b) {
      var na = parseInt(String(a).replace(/^P/, ''), 10) || 0;
      var nb = parseInt(String(b).replace(/^P/, ''), 10) || 0;
      return na - nb;
    });
  }
  function pickLabelP(all, max) {
    var priority = ['P102', 'P210', 'P220', 'P280', 'P301+P310', 'P301+P312', 'P303+P361+P353', 'P305+P351+P338', 'P310', 'P314', 'P391', 'P403+P235', 'P403+P233', 'P405', 'P501'];
    var out = [];
    priority.forEach(function (p) { if (out.length < max && all.indexOf(p) >= 0) out.push(p); });
    all.forEach(function (p) { if (out.length < max && out.indexOf(p) < 0) out.push(p); });
    return sortP(out);
  }

  /* ---------- storage band ---------- */
  function storage(S, M) {
    var out = { rows: [], lo: null, hi: null, conflict: false, ambientOK: true, notes: [], sentences: [], classes: [] };
    M.comps.forEach(function (x) {
      var c = x.c, mins = [], maxs = [];
      if (c.storeMin != null) mins.push(c.storeMin);
      if (c.freeze != null) mins.push(c.freeze + 2);
      if (c.storeMax != null) maxs.push(c.storeMax);
      if (c.decomp != null) maxs.push(c.decomp - 10);
      var lo = mins.length ? Math.max.apply(null, mins) : null;
      var hi = maxs.length ? Math.min.apply(null, maxs) : null;
      out.rows.push({ name: c.name, pct: x.pct, storeMin: c.storeMin, storeMax: c.storeMax, freeze: c.freeze, decomp: c.decomp, lo: lo, hi: hi });
      if (lo != null) out.lo = out.lo == null ? lo : Math.max(out.lo, lo);
      if (hi != null) out.hi = out.hi == null ? hi : Math.min(out.hi, hi);
      if (c.storageClass && out.classes.indexOf(c.storageClass) < 0) out.classes.push(c.storageClass);
      if (c.specialStore) out.notes.push(c.specialStore);
    });
    out.conflict = out.lo != null && out.hi != null && out.lo > out.hi;
    var amin = num(S.ambientMin), amax = num(S.ambientMax);
    out.ambientOK = !(out.conflict || (out.lo != null && amin != null && amin < out.lo) || (out.hi != null && amax != null && amax > out.hi));
    if (out.conflict) out.sentences.push('CONFLICT — no common storage band exists for the selected components. They cannot be co-stored without segregation.');
    else if (out.lo != null && out.hi != null) {
      out.sentences.push('Store between ' + fmt(out.lo, 0) + ' °C and ' + fmt(out.hi, 0) + ' °C.');
      if (amin != null && amin < out.lo) out.sentences.push('Do not store at ambient: the site minimum (' + fmt(amin, 0) + ' °C) is below the ' + fmt(out.lo, 0) + ' °C lower limit.');
      if (amax != null && amax > out.hi) out.sentences.push('Do not store at ambient: the site maximum (' + fmt(amax, 0) + ' °C) exceeds the ' + fmt(out.hi, 0) + ' °C upper limit.');
    }
    M.comps.forEach(function (x) {
      if (x.c.id === 'naoh' || x.c.id === 'koh') out.sentences.push('Do not store below 12 °C — the caustic liquor freezes in the 10–15 °C range.');
      if (x.c.id === 'h2o2') out.sentences.push('No metal containers. Closure must vent internal pressure. Protect from light and keep away from combustibles; decomposition occurs above 100 °C.');
      if (x.c.id === 'butyl_acrylate') out.sentences.push('Keep inhibited (MEHQ), within 15–25 °C and temperature-monitored. Do not blanket with inert gas; test for polymerisation.');
      if (x.c.flags.peroxideFormer) out.sentences.push(x.c.name + ' can form peroxides on storage. Record date of receipt and opening; test before distillation; never distil to dryness.');
    });
    return out;
  }

  /* ---------- blend feasibility ---------- */
  var SEED_REACT = {
    acetone: ['organic'],
    ethanol: ['organic'],
    methanol: ['organic'],
    ipa: ['organic'],
    mek: ['organic'],
    water: [],
    h2o2: ['peroxide', 'oxidiser'],
    naoh: ['base'],
    koh: ['base'],
    butyl_acrylate: ['organic'],
    melamine: ['organic'],
    tio2: [],
    quinoline: ['organic', 'base'],
    ammonium_nitrate: ['oxidiser']
  };

  D.reactiveGroups = function (c) {
    if (!c) return [];
    if (c.reactive && c.reactive.length) return c.reactive.slice();
    if (SEED_REACT[c.id]) return SEED_REACT[c.id].slice();
    if (D.inferReactive) return D.inferReactive({ name: c.name, formula: c.formula, cas: c.cas, synonyms: c.synonyms });
    return [];
  };

  /* Percentage-aware pair rules. minA/minB are the standard threshold percentages.
     verdict 'prohibited' means the blend is NOT POSSIBLE as a standard formulation;
     'conditional' means it needs a documented expert protocol. */
  var BLEND_RULES = [
    {
      id: 'BR01', a: 'peroxide', b: 'acid', minA: 3, minB: 1, verdict: 'prohibited',
      title: 'Peroxide with acid',
      effect: 'Acid catalyses peroxide decomposition. With hydrochloric acid this can release chlorine gas; with sulfuric acid it releases oxygen and heat. A closed container can pressurise.',
      protocol: 'Do not blend. If the process is unavoidable: dedicated acid-resistant closed reactor, gas scrubbing, chlorine detection, written HAZOP and an emergency plan.',
      standard: 'No acid contact with hydrogen peroxide above 1 % acid or 3 % peroxide.',
      basis: 'Oxidiser/peroxide incompatibility; HCl + H2O2 can form chlorine.'
    },
    {
      id: 'BR02', a: 'hypochlorite', b: 'acid', minA: 1, minB: 1, verdict: 'prohibited',
      title: 'Hypochlorite with acid',
      effect: 'Releases chlorine gas immediately. Even household bleach plus a descaler can be fatal in a confined space.',
      protocol: 'Never mix. Use a closed dosing system with chlorine detection and forced ventilation if the process demands contact.',
      standard: 'No acid/hypochlorite contact at any concentration.',
      basis: 'NaOCl + acid releases Cl2.'
    },
    {
      id: 'BR03', a: 'cyanide', b: 'acid', minA: 0.5, minB: 0.5, verdict: 'prohibited',
      title: 'Cyanide with acid',
      effect: 'Releases hydrogen cyanide (HCN), a highly toxic gas. Fatal at low concentrations.',
      protocol: 'Never acidify cyanide-bearing waste or process streams. Use alkaline handling, closed systems and HCN detection.',
      standard: 'No acid/cyanide contact. Segregate and label cyanide waste.',
      basis: 'NaCN + acid releases HCN.'
    },
    {
      id: 'BR04', a: 'sulfide', b: 'acid', minA: 0.5, minB: 0.5, verdict: 'prohibited',
      title: 'Sulfide with acid',
      effect: 'Releases hydrogen sulfide (H2S), a toxic and flammable gas that deadens the sense of smell.',
      protocol: 'Never acidify sulfide-bearing streams. Use closed systems, H2S detection and supplied-air respiratory protection.',
      standard: 'No acid/sulfide contact.',
      basis: 'Sulfide + acid releases H2S.'
    },
    {
      id: 'BR05', a: 'peroxide', b: 'organic', minA: 8, minB: 5, verdict: 'prohibited',
      title: 'Peroxide with organic solvent',
      effect: 'Hydrogen peroxide can form explosive organic peroxides with acetone, alcohols and other solvents. Acid traces accelerate the reaction.',
      protocol: 'Do not blend at these concentrations. If the process needs a peroxide/organic mixture, use a dedicated reactor with temperature control, peroxide testing and a written HAZOP.',
      standard: 'No hydrogen peroxide above 8 % with more than 5 % organic solvent.',
      basis: 'Organic peroxide formation; H2O2 decomposition.'
    },
    {
      id: 'BR06', a: 'peroxide', b: 'base', minA: 8, minB: 2, verdict: 'conditional',
      title: 'Peroxide with alkali',
      effect: 'Exothermic decomposition with oxygen evolution. Heat can accelerate the reaction and pressurise a closed container.',
      protocol: 'Use a vented, temperature-controlled reactor; add peroxide slowly; monitor temperature and oxygen; keep a written procedure.',
      standard: 'Standard practice: below 8 % peroxide with dilute alkali, with cooling and venting.',
      basis: 'H2O2 + alkali causes exothermic decomposition.'
    },
    {
      id: 'BR07', a: 'oxidiser', b: 'organic', minA: 5, minB: 5, verdict: 'prohibited',
      title: 'Oxidiser with organic fuel',
      effect: 'Fire or explosion risk. Ammonium nitrate with organic solvents is a classic example.',
      protocol: 'Do not blend. Keep oxidisers segregated from fuels; if the process requires contact, use a dedicated facility with inerting, grounding and explosion protection.',
      standard: 'No oxidiser above 5 % with more than 5 % organic fuel.',
      basis: 'Oxidiser + combustible organic.'
    },
    {
      id: 'BR08', a: 'waterReactive', b: 'water', minA: 1, minB: 1, verdict: 'prohibited',
      title: 'Water-reactive component with water',
      effect: 'Violent reaction, flammable gas release or heat. Water must not be present in the blend or used for spill control.',
      protocol: 'Keep water out of the process and the spill kit. Use dry media and closed handling; record the water-free procedure.',
      standard: 'No water contact with a water-reactive component.',
      basis: 'Water-reactive material + water.'
    },
    {
      id: 'BR09', a: 'acid', b: 'base', minA: 5, minB: 5, verdict: 'conditional',
      title: 'Acid with base',
      effect: 'Neutralisation releases heat. Concentrated streams can boil, splash or pressurise a closed vessel.',
      protocol: 'Add slowly with cooling and agitation; use a vented vessel; record the neutralisation procedure and temperature limit.',
      standard: 'Standard practice: dilute, cooled, slow addition; not a standard blend above 5 % of each.',
      basis: 'Acid-base neutralisation enthalpy.'
    }
  ];
  D.BLEND_RULES = BLEND_RULES;

  function blendFinding(rule, a, b, aPct, bPct, severity) {
    return {
      ruleId: rule.id, severity: severity,
      title: severity === 'info' ? 'Below the standard threshold — ' + rule.title : rule.title,
      a: a.c.name, b: b.c.name, aId: a.c.id, bId: b.c.id,
      aPct: aPct, bPct: bPct,
      aGroup: rule.a, bGroup: rule.b, minA: rule.minA, minB: rule.minB,
      threshold: rule.a + ' >= ' + rule.minA + ' % and ' + rule.b + ' >= ' + rule.minB + ' %',
      effect: severity === 'info'
        ? 'The entered percentages are below the standard prohibition threshold, but the pair is still chemically incompatible in principle. Review before scaling up.'
        : rule.effect,
      protocol: rule.protocol, standard: rule.standard, basis: rule.basis
    };
  }

  function blendCheck(S, M) {
    var out = {
      findings: [], prohibited: [], conditional: [], info: [],
      verdict: 'standard', summary: '', exception: S.blendException || {},
      exceptionComplete: false
    };
    var ex = out.exception || {};
    out.exceptionComplete = !!(String(ex.protocol || '').trim() && String(ex.reason || '').trim() && String(ex.controls || '').trim() && ex.confirmed);
    var comps = M.comps || [];
    var seen = {};
    for (var i = 0; i < comps.length; i++) {
      for (var j = i + 1; j < comps.length; j++) {
        var x = comps[i], y = comps[j];
        var gx = D.reactiveGroups(x.c), gy = D.reactiveGroups(y.c);
        BLEND_RULES.forEach(function (r) {
          var variants = [];
          if (gx.indexOf(r.a) >= 0 && gy.indexOf(r.b) >= 0) variants.push([x, y]);
          if (gy.indexOf(r.a) >= 0 && gx.indexOf(r.b) >= 0) variants.push([y, x]);
          variants.forEach(function (v) {
            var a = v[0], b = v[1];
            var key = r.id + '|' + [a.c.id, b.c.id].sort().join('|');
            if (seen[key]) return;
            var aPct = a.pct || 0, bPct = b.pct || 0;
            var above = aPct >= r.minA && bPct >= r.minB;
            if (!above) {
              if (r.verdict === 'prohibited' && aPct > 0 && bPct > 0) {
                seen[key] = 1;
                var info = blendFinding(r, a, b, aPct, bPct, 'info');
                out.findings.push(info); out.info.push(info);
              }
              return;
            }
            seen[key] = 1;
            var f = blendFinding(r, a, b, aPct, bPct, r.verdict);
            out.findings.push(f);
            if (r.verdict === 'prohibited') out.prohibited.push(f); else out.conditional.push(f);
          });
        });
      }
    }
    var pairText = function (list) {
      return list.map(function (f) { return f.a + ' ' + fmt(f.aPct, 2) + ' % + ' + f.b + ' ' + fmt(f.bPct, 2) + ' % (' + f.title + ')'; }).join('; ');
    };
    if (out.prohibited.length) {
      var dot = function (x) { return String(x == null ? '' : x).replace(/[\s.]+$/, ''); };
      out.verdict = out.exceptionComplete ? 'exceptional' : 'prohibited';
      out.summary = out.exceptionComplete
        ? 'EXCEPTIONAL BLEND — NOT A STANDARD FORMULATION. Protocol: ' + dot(ex.protocol) + '. Reason: ' + dot(ex.reason) + '. Controls: ' + dot(ex.controls) + '.'
        : 'NOT POSSIBLE — ' + pairText(out.prohibited) + '. Export is blocked until the composition is changed or an exceptional protocol is recorded.';
      if (out.conditional.length) out.summary += ' Also requires an expert protocol: ' + pairText(out.conditional) + '.';
    } else if (out.conditional.length) {
      out.verdict = 'conditional';
      out.summary = 'EXPERT PROTOCOL REQUIRED — ' + pairText(out.conditional) + '. This is not a standard blend until the controls are recorded and the warning is acknowledged.';
    } else {
      out.verdict = 'standard';
      out.summary = 'Standard blend: no prohibited combination detected at the stated percentages. Undetermined pairs are not assessed and must not be assumed compatible.';
    }
    return out;
  }
  D.blendCheck = blendCheck;

  /* ---------- incompatibility / packaging ---------- */
  var PAIR_TEXT = {
    'h2o2|acetone': ['Explosion risk — organic peroxide formation', 'high', 'H₂O₂ §10.3 lists acetone; acetone §10.3 lists peroxides'],
    'h2o2|ethanol': ['Explosion risk — organic peroxide formation', 'high', 'H₂O₂ §10.3 lists alcohols'],
    'h2o2|methanol': ['Explosion risk — organic peroxide formation', 'high', 'H₂O₂ §10.3 lists methanol'],
    'h2o2|ipa': ['Explosion risk — organic peroxide formation', 'high', 'H₂O₂ §10.3 lists alcohols'],
    'h2o2|naoh': ['Exothermic reaction — heat and oxygen evolution', 'med', 'H₂O₂ §10.3 lists alkali hydroxides'],
    'h2o2|koh': ['Exothermic reaction — heat and oxygen evolution', 'med', 'H₂O₂ §10.3 lists alkali hydroxides'],
    'ammonium_nitrate|acetone': ['Fire / explosion risk — oxidiser with organic fuel', 'high', 'Oxidiser + combustible organic'],
    'ammonium_nitrate|ethanol': ['Fire / explosion risk — oxidiser with organic fuel', 'high', 'Oxidiser + combustible organic'],
    'ammonium_nitrate|methanol': ['Fire / explosion risk — oxidiser with organic fuel', 'high', 'Oxidiser + combustible organic'],
    'ammonium_nitrate|ipa': ['Fire / explosion risk — oxidiser with organic fuel', 'high', 'Oxidiser + combustible organic'],
    'ammonium_nitrate|butyl_acrylate': ['Fire / explosion risk — oxidiser with organic fuel', 'high', 'Oxidiser + combustible organic']
  };
  function incompat(S, M, findings) {
    var out = { pairs: [], matrix: [], text: '', empty: true };
    var rows = M.comps;
    function findingFor(a, b) {
      return (findings || []).filter(function (f) {
        return (f.aId === a.c.id && f.bId === b.c.id) || (f.aId === b.c.id && f.bId === a.c.id);
      })[0] || null;
    }
    out.matrix = rows.map(function (a) {
      return rows.map(function (b) {
        if (a.c.id === b.c.id) return { code: '—', risk: 'none', text: 'same component' };
        var f = findingFor(a, b);
        if (f) return { code: f.severity === 'prohibited' ? 'HIGH' : 'EXO', risk: f.severity === 'prohibited' ? 'high' : 'med', text: f.title + ' — ' + f.effect, source: 'Blend rule ' + f.ruleId + ' at ' + fmt(f.aPct, 2) + ' % / ' + fmt(f.bPct, 2) + ' %' };
        var k1 = a.c.id + '|' + b.c.id, k2 = b.c.id + '|' + a.c.id;
        var t = PAIR_TEXT[k1] || PAIR_TEXT[k2];
        if (!t) return { code: '?', risk: 'none', text: 'no data — do not assume compatible' };
        return { code: t[1] === 'high' ? 'HIGH' : 'EXO', risk: t[1], text: t[0], source: t[2] };
      });
    });
    for (var i = 0; i < rows.length; i++) {
      for (var j = i + 1; j < rows.length; j++) {
        var a = rows[i], b = rows[j];
        var f = findingFor(a, b);
        if (f) {
          out.pairs.push({ a: f.a, b: f.b, hazard: f.title + ' — ' + f.effect, risk: f.severity === 'prohibited' ? 'high' : 'med', source: 'Blend rule ' + f.ruleId + ' at ' + fmt(f.aPct, 2) + ' % / ' + fmt(f.bPct, 2) + ' %' });
          continue;
        }
        var key = a.c.id + '|' + b.c.id, key2 = b.c.id + '|' + a.c.id;
        var t = PAIR_TEXT[key] || PAIR_TEXT[key2];
        if (t) out.pairs.push({ a: a.c.name, b: b.c.name, hazard: t[0], risk: t[1], source: t[2] });
      }
    }
    if (out.pairs.length) {
      out.empty = false;
      out.text = 'Documented incompatible pairs: ' + out.pairs.map(function (p) { return p.a + ' + ' + p.b + ' — ' + p.hazard + ' (' + p.source + ').'; }).join(' ');
      if (M.blend && M.blend.exceptionComplete && M.blend.prohibited.length) {
        out.text += ' Exceptional blend authorised under protocol ' + M.blend.exception.protocol + '; not a standard formulation.';
      }
    } else {
      out.text = 'No documented cross-component incompatibility among the selected components. Undetermined pairs are not assessed and must not be assumed compatible.';
    }
    M.pairs = out.pairs;
    return out;
  }

  function packaging(S, M) {
    var issues = [], mat = S.packaging;
    var p = D.PACKAGING[mat] || { label: mat };
    M.comps.forEach(function (x) {
      var c = x.c;
      if (p.metals && c.flags.noMetal) issues.push({ level: 'fail', text: c.name + ' must not be stored in metal containers. Select HDPE, glass or a lined container with a vented closure.' });
      if (p.light && c.flags.noAluminium) issues.push({ level: 'fail', text: c.name + ' is corrosive to aluminium and light metals. Aluminium packaging is incompatible.' });
      if (mat === 'aluminium' && c.id === 'methanol') issues.push({ level: 'fail', text: 'Methanol can corrode aluminium, especially when dry. Aluminium packaging is incompatible.' });
      if (mat === 'carbon' && c.id === 'h2o2') issues.push({ level: 'fail', text: 'Hydrogen peroxide decomposes on contact with carbon steel; no metal containers.' });
    });
    return { material: p.label || mat, issues: issues, ok: issues.length === 0 };
  }

  /* ---------- main compute ---------- */
  D.compute = function (S) {
    var M = {
      S: S, region: S.region, regionMeta: D.REGIONS[S.region] || D.REGIONS.global,
      schema: D.schemaFor(S.region), schemaCount: D.schemaCount(S.region),
      comps: [], hazards: [], healthRules: [], pairs: [], pAll: [], pLabel: [],
      hList: [], hCodes: [], euh: [], signal: 'none', pictos: [], blend: null
    };
    S.components.forEach(function (row) {
      var c = D.compById(row.id, S.custom);
      if (!c) return;
      var pct = D.effPct(row);
      M.comps.push({ row: row, c: c, pct: pct, id: c.id, mode: row.mode });
    });
    M.sum = round(M.comps.reduce(function (a, x) { return a + x.pct; }, 0), 2);
    M.balance = round(100 - M.sum, 2);
    M.balanceKnown = S.balance !== 'unknown';
    M.tierCounts = { A: 0, B: 0, C: 0 };
    M.comps.forEach(function (x) { M.tierCounts[x.c.tier] = (M.tierCounts[x.c.tier] || 0) + 1; });
    M.tierC = M.comps.filter(function (x) { return x.c.tier === 'C'; }).map(function (x) { return x.c; });
    M.custom = S.custom || [];

    M.physical = physical(S, M);
    h2o2Hazards(M);
    health(S, M);
    M.acute = acute(M);
    M.aquatic = {
      triggered: M.hazards.some(function (h) { return h.key === 'aquaticAcute1'; }),
      chronicCandidate: !!M.aquaticChronicCandidate
    };
    if (S.fields && S.fields.confirmChronic && M.aquatic.chronicCandidate) {
      addHaz(M, 'aquaticChronic3', D.HAZ.aquaticChronic3, 'component chronic data confirmed by user', 'Aquatic Chronic 3 retained after review', { feeds: ['2', '12', '16'] });
    }
    label(S, M);
    M.storage = storage(S, M);
    M.blend = blendCheck(S, M);
    M.incompat = incompat(S, M, M.blend.findings);
    M.packaging = packaging(S, M);

    M.flags = {
      waterReactive: S.waterReactive === 'yes' || M.comps.some(function (x) { return x.c.flags.waterReactive; }),
      waterUnknown: S.waterReactive === 'unknown' && !M.comps.some(function (x) { return x.c.flags.waterReactive; }),
      peroxideFormer: S.peroxide === 'yes' || M.comps.some(function (x) { return x.c.flags.peroxideFormer; }),
      peroxideUnknown: S.peroxide === 'unknown' && !M.comps.some(function (x) { return x.c.flags.peroxideFormer; }),
      inhibitor: (M.comps.filter(function (x) { return x.c.flags.inhibitor; })[0] || {}).c && (M.comps.filter(function (x) { return x.c.flags.inhibitor; })[0].c.flags.inhibitor) || (S.inhibitor !== 'none' ? S.inhibitor : null),
      inhibitorPpm: S.inhibitorPpm,
      nano: S.nano === 'yes' || M.comps.some(function (x) { return x.c.flags.nanoReactive && S.nano === 'yes'; }),
      dust: S.form === 'powder' || S.form === 'solid',
      oxidiser: M.comps.some(function (x) { return x.c.flags.oxidiser; })
    };
    M.flags.inhibitorSource = M.comps.filter(function (x) { return x.c.flags.inhibitor; }).map(function (x) { return x.c.name + ' (' + x.c.flags.inhibitor + ')'; });

    M.compSignature = D.compSignature(S);
    M.firstAid = D.a1FirstAid ? D.a1FirstAid(M) : null;
    M.gate = D.a1Gate ? D.a1Gate(M) : null;
    M.a1 = M.firstAid && M.firstAid.a1 ? M.firstAid.a1 : null;

    M.acuteSummary = !M.acute.any
      ? 'Not calculable — no component has an acute toxicity estimate (ATE). Criteria not met; no number is invented.'
      : M.acute.routes.map(function (r) {
        return r.label + ': ' + fmt(r.ate, r.ate < 10 ? 2 : 1) + ' ' + r.unit + ' → ' + (r.cat ? 'Acute Tox. ' + r.cat : 'not classified');
      }).join(' · ');

    return M;
  };
})();
