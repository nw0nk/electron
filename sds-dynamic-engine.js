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
    stotSe3resp: { cutoff: 20, haz: 'stotSe3resp', label: 'STOT SE 3 (respiratory)', h: 'H335' },
    carc1B: { cutoff: 0.1, haz: 'carc1B', label: 'Carc. 1B', h: 'H350' },
    muta1B: { cutoff: 0.1, haz: 'muta1B', label: 'Muta. 1B', h: 'H340' },
    repr2: { cutoff: 3, haz: 'repr2', label: 'Repr. 2', h: 'H361d' },
    aspTox1: { cutoff: 10, haz: 'aspTox1', label: 'Asp. Tox. 1', h: 'H304' },
    stotRe2: { cutoff: 1, haz: 'stotRe2', label: 'STOT RE 2', h: 'H373' }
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
      started: false,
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
      /* Per-product edits to component records (storage band, density, vapour
         pressure, miscibility). Kept in the draft so the shared library
         records are never mutated; merged in D.compute. */
      compOverrides: {},
      identity: { nameAuto: true, codeAuto: true, useAuto: true },
      fields: {
        tradeName: '',
        productCode: '',
        supplier: 'Example Formulations Ltd. — replace with your legal entity',
        preparer: 'Competent person (name)',
        revisionDate: D.today(),
        engineeringControls: 'Local exhaust ventilation at the point of use; eye-wash and emergency shower within 10 seconds.',
        specificUses: '',
        wasteCode: '',
        ph: '',
        density: '',
        boilingBehaviour: '',
        gloveBreakthrough: ''
      },
      confirmed: {},
      acks: {},
      /* Legacy (PART 6 STEP 11): kept only so saved drafts migrate cleanly.
         Never surfaced in the UI; exceptionComplete stays false forever and
         no exceptional protocol can override the validity gate. */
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
    tio2: 'TiO2', quinoline: 'Q', ammonium_nitrate: 'AN',
    hcl: 'HCl', acetic_anhydride: 'Ac2O', mdi: 'PMDI'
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
    var bpMeasured = bp != null;
    /* The §9 boiling-behaviour row is a narrative field. If the numeric
       initial-BP control was left empty but the narrative says
       "initial boiling point 141 °C", use that value instead of silently
       falling back to the lowest-boiling component (which produced two
       different IBPs in the same section). */
    if (bp == null && S.fields && S.fields.boilingBehaviour) {
      var mBp = /(?:initial\s*boiling(?:\s*point)?|IBP|boiling\s*point)[^0-9]{0,20}(\d+(?:[.,]\d+)?)\s*°?\s*C/i.exec(String(S.fields.boilingBehaviour));
      if (mBp) { bp = parseFloat(mBp[1].replace(',', '.')); bpMeasured = true; }
    }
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
    p.flash = flash; p.bp = bp; p.bpMeasured = bpMeasured && !p.pureValue;
    var flamAny = M.comps.some(function (x) { return x.c.flags.flam || (x.c.flash != null && x.c.flash < 61); });
    p.required = flamAny && S.productType === 'mixture';
    /* Audit P0 — a single flammable substance with no flash value and no
       published flash cell must still provide one manually (Gate D treats
       it as REQUIRED, never CONFIRM, because there is nothing to adopt). */
    if (!p.required && M.mode === 'substance' && rows.length === 1 && flash == null) {
      var only = rows[0].c;
      var pubF = D.PUBLISHED ? D.PUBLISHED[only.id] : null;
      var pubFlam = !!(pubF && pubF.flash && pubF.flash.num != null && pubF.flash.num < 61);
      if (!pubFlam && (only.flags.flam || (only.flash != null && only.flash < 61))) p.required = true;
      if (!pubFlam && only.flags.flam) p.note = 'PENDING — this single flammable substance has no recorded flash point. Enter the measured flash point and method (Step 3); there is no published value to adopt.';
    }
    if (flash == null) {
      p.pending = p.required;
      p.note = measuredForOther ? p.note
        : p.required
          ? (M.mode === 'substance'
            ? 'PENDING — this single flammable substance has no recorded flash point. Enter the measured flash point and method (Step 3); there is no published value to adopt.'
            : 'PENDING — a measured mixture flash point and test method are required. Component flash points are not additive and are not used to classify the mixture.')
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
    var max = reduced ? 4 : 9;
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
    /* P301+P310 (swallowed: call a poison centre) must never appear without
       P331 (do NOT induce vomiting) when an aspiration hazard is present:
       inducing vomiting after an Asp. Tox. 1 product can be fatal. P331 is
       therefore ranked immediately after P301+P310. */
    var priority = ['P102', 'P210', 'P220', 'P280', 'P301+P310', 'P331', 'P305+P351+P338', 'P310', 'P302+P352', 'P304+P340', 'P308+P313', 'P303+P361+P353', 'P314', 'P370+P378', 'P391', 'P403+P235', 'P403+P233', 'P405', 'P501'];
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

  /* ---------- reactive groups / validity-gate bridge ---------- */
  D.reactiveGroups = function (c) {
    if (!c) return [];
    if (D.gateGroupsFor) return D.gateGroupsFor(c);
    var source = (c.groups && c.groups.length) ? c.groups : (c.reactive || []);
    return source.slice();
  };

  /* ---------- incompatibility / packaging ---------- */
  function groupsKnown(c) {
    if (D.gateGroupsKnown) return D.gateGroupsKnown(c);
    if (!c) return false;
    if (c.groupsKnown === true || c.inert) return true;
    if (c.groupsKnown === false) return false;
    return !!((c.groups && c.groups.length) || (c.reactive && c.reactive.length));
  }
  function incompat(S, M, findings) {
    var out = { pairs: [], matrix: [], text: '', empty: true };
    var rows = M.comps;
    var chem = (findings || []).filter(function (f) { return f.gate === 'A'; });
    function findingFor(a, b) {
      return chem.filter(function (f) {
        return (f.aId === a.c.id && f.bId === b.c.id) || (f.aId === b.c.id && f.bId === a.c.id);
      })[0] || null;
    }
    out.matrix = rows.map(function (a) {
      return rows.map(function (b) {
        if (a.c.id === b.c.id) return { code: '—', risk: 'none', text: 'same component' };
        var f = findingFor(a, b);
        if (f) {
          return {
            code: f.verdict === 'blocked' ? 'HIGH' : 'EXO',
            risk: f.verdict === 'blocked' ? 'high' : 'med',
            text: f.title + ' — ' + f.effect,
            source: 'Rule ' + f.ruleId + ' · fixed group matrix · ' + fmt(f.aPct, 2) + ' % / ' + fmt(f.bPct, 2) + ' %'
          };
        }
        var ga = D.reactiveGroups(a.c), gb = D.reactiveGroups(b.c);
        if (!groupsKnown(a.c) || !groupsKnown(b.c)) {
          return { code: '?', risk: 'none', text: 'Reactive group not declared — the fixed matrix cannot assess this pair. Do not assume compatible.', source: 'Gate A / VG14' };
        }
        return {
          code: '—', risk: 'none',
          text: 'No R01–R26 rule for ' + (ga.join(', ') || 'no declared group') + ' with ' + (gb.join(', ') || 'no declared group') + '.',
          source: 'Fixed group matrix'
        };
      });
    });
    for (var i = 0; i < rows.length; i++) {
      for (var j = i + 1; j < rows.length; j++) {
        var a = rows[i], b = rows[j];
        var f = findingFor(a, b);
        if (f) {
          out.pairs.push({
            a: f.a, b: f.b, hazard: f.title + ' — ' + f.effect,
            risk: f.verdict === 'blocked' ? 'high' : 'med',
            source: 'Rule ' + f.ruleId + ' · fixed group matrix · ' + fmt(f.aPct, 2) + ' % / ' + fmt(f.bPct, 2) + ' %'
          });
        }
      }
    }
    /* PART 6 STEP 1 — in substance mode Gate A emits self-hazard findings.
       They must reach §10.3/§10.5 exactly like pair findings (DYN20). */
    if (M.mode === 'substance') {
      chem.forEach(function (f) {
        if (!f.self) return;
        out.pairs.push({
          a: f.a, b: f.a, self: true,
          hazard: f.title + ' — ' + f.effect,
          risk: f.verdict === 'blocked' ? 'high' : (f.verdict === 'undetermined' ? 'unknown' : 'med'),
          source: 'Rule ' + f.ruleId + ' · self-hazard screening · single substance at ' + fmt(f.aPct, 2) + ' %'
        });
      });
    }
    if (out.pairs.length) {
      out.empty = false;
      var allSelf = out.pairs.every(function (p) { return !!p.self; });
      out.text = (allSelf ? 'Gate A self-hazard screening findings: ' : 'Fixed group matrix findings: ') +
        out.pairs.map(function (p) {
          return (p.self ? p.a + ' (self-hazard)' : p.a + ' + ' + p.b) + ' — ' + p.hazard + ' (' + p.source + ').';
        }).join(' ');
    } else {
      var unknown = rows.filter(function (x) { return !groupsKnown(x.c); });
      if (unknown.length) {
        out.text = 'The reactive-group matrix is incomplete: ' + unknown.map(function (x) { return x.c.name; }).join(', ') + ' has no declared reactive group. That is undetermined, never compatible.';
      } else {
        out.text = 'The fixed group matrix R01–R26 reports no cross-group reaction among the declared reactive groups. This is a matrix result, not a full chemical-safety assessment.';
      }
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
      var ov = (S.compOverrides || {})[row.id];
      if (ov) {
        var merged = {};
        Object.keys(c).forEach(function (k) { merged[k] = c[k]; });
        Object.keys(ov).forEach(function (k) { if (ov[k] != null && ov[k] !== '') merged[k] = ov[k]; });
        c = merged;
      }
      var pct = D.effPct(row);
      M.comps.push({ row: row, c: c, pct: pct, id: c.id, mode: row.mode });
    });
    /* Hazard classes a component carries that this engine cannot model.
       Collected so Gate D can block instead of silently under-classifying. */
    M.unmodelled = [];
    M.comps.forEach(function (x) {
      (x.c.unmodelled || []).forEach(function (u) { M.unmodelled.push(x.c.name + ': ' + u); });
    });
    M.sum = round(M.comps.reduce(function (a, x) { return a + x.pct; }, 0), 2);
    M.balance = round(100 - M.sum, 2);
    M.balanceKnown = S.balance !== 'unknown';

    /* PART 6 STEP 1 — single-substance path. Substance mode requires exactly
       one component row at 100 % (± 0.5) and an explicit product type that is
       not 'mixture'. Forcing 'mixture' with one row is respected (the user's
       explicit override) and surfaced as a note. */
    var singleRow = M.comps.length === 1 && Math.abs(M.comps[0].pct - 100) <= 0.5 && M.comps[0].mode === 'exact';
    M.mode = (singleRow && S.productType !== 'mixture') ? 'substance' : 'mixture';
    M.modeForcedMixture = !!(singleRow && S.productType === 'mixture');
    M.modeNote = M.modeForcedMixture
      ? 'Single component at 100 % assessed as a mixture because the product type is set to "mixture". Change the product type to use the single-substance path.'
      : '';

    /* PART 6 STEP 2 — presentation-only "not started" state. Never a verdict:
       the validity verdict is still computed as usual. false when the state is
       an untouched default (started === false) or the composition is empty.
       Legacy saved drafts without the key count as started. */
    M.started = (S.started !== false) && M.comps.length > 0;

    /* Solution-strength labelling: seeded solutions carry their strength so a
       100 % dose of a 50 % solution is never mistaken for pure solute. */
    M.effectiveStrength = M.comps.map(function (x) {
      var s = D.SOLUTION_STRENGTH ? D.SOLUTION_STRENGTH[x.c.id] : null;
      var e = {
        id: x.c.id, name: x.c.name,
        displayName: D.strengthDisplay ? D.strengthDisplay(x.c) : x.c.name,
        solutionPct: s ? s.pct : null, note: ''
      };
      if (s) {
        if (x.pct >= 99.5) {
          e.note = '100 % of a ' + s.pct + ' % solution → final ' + s.solute + ' concentration ≈ ' + s.pct + ' %.';
        } else if (x.pct > 0) {
          e.note = D.fmt(x.pct, 2) + ' % of a ' + s.pct + ' % solution contributes ≈ ' + fmt(round(x.pct * s.pct / 100, 2), 2) + ' % ' + s.solute + ' to the blend.';
        }
      }
      return e;
    });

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
    M.packaging = packaging(S, M);
    M.storage = storage(S, M);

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

    /* Part 5: the validity gate is the single authoring/export precondition. */
    M.validity = D.validityGate ? D.validityGate(S, M) : null;
    M.blend = D.blendFromGate ? D.blendFromGate(M) : { findings: [], prohibited: [], conditional: [], info: [], verdict: 'undetermined' };
    M.incompat = incompat(S, M, M.validity ? M.validity.findings : []);

    M.acuteSummary = !M.acute.any
      ? 'Not calculable — no component has an acute toxicity estimate (ATE). Criteria not met; no number is invented.'
      : M.acute.routes.map(function (r) {
        return r.label + ': ' + fmt(r.ate, r.ate < 10 ? 2 : 1) + ' ' + r.unit + ' → ' + (r.cat ? 'Acute Tox. ' + r.cat : 'not classified');
      }).join(' · ');

    return M;
  };
})();
