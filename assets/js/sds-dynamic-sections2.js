/* Dynamic SDS engine - section automation, part 2 (Sections 9-16),
   transport overlay, section assembly, DYN validation and acceptance fixtures. */
(function () {
  'use strict';
  var D = window.SDSD = window.SDSD || {};

  function v(S, id, def) { return Object.prototype.hasOwnProperty.call(S.fields, id) ? S.fields[id] : def; }
  function val(S, id, def) { var x = v(S, id, def); return x == null ? '' : x; }
  function ateInBand(M) {
    return (M.acute.routes || []).some(function (r) {
      var def = D.ROUTES && D.ROUTES[r.route];
      var ceiling = def ? def.thr[def.thr.length - 1] : 2000;
      return !r.cat && r.ate <= ceiling;
    });
  }
  function field(o) {
    var active = o.active !== false, value = o.value == null ? '' : o.value, state = o.state || 'OPTIONAL';
    var missing = active && (state === 'REQUIRED' || state === 'CONDITIONAL') && o.requiresValue !== false && !String(value).trim();
    return {
      id: o.id, label: o.label, state: state, active: active, value: value, reason: o.reason || '',
      source: o.source || '', derives: o.derives || [], feeds: o.feeds || [], prov: o.prov || null, tier: o.tier || '', type: o.type || 'auto', table: o.table || null,
      options: o.options || null, placeholder: o.placeholder || '', missing: missing,
      stale: active && state === 'CONFIRM' && !!o.stale, locked: state === 'AUTO', unit: o.unit || '',
      requiresValue: o.requiresValue !== false, note: o.note || '', bind: o.bind || null, requiredIf: o.requiredIf || '',
      hint: o.hint || (D.FIELD_HINTS && D.FIELD_HINTS[o.id]) || '',
      suggest: o.suggest || (D.FIELD_SUGGESTIONS && D.FIELD_SUGGESTIONS[o.id]) || null
    };
  }
  function hasKey(M, p) { return M.hazards.some(function (h) { return h.key.indexOf(p) === 0; }); }
  function hasExact(M, k) { return M.hazards.some(function (h) { return h.key === k; }); }
  function names(M) { return M.comps.map(function (x) { return x.c.name; }); }
  function symptomText(M) {
    var s = [];
    if (hasExact(M, 'eyeDam1')) s.push('Causes serious eye damage.');
    if (hasKey(M, 'skinCorr1')) s.push('Causes severe skin burns and eye damage.');
    else if (hasExact(M, 'skinIrrit2')) s.push('Causes skin irritation.');
    if (hasExact(M, 'carc1B')) s.push('May cause cancer.');
    if (hasExact(M, 'muta1B')) s.push('May cause genetic defects.');
    if (hasExact(M, 'repr2')) s.push('Suspected of damaging the unborn child.');
    if (hasExact(M, 'aspTox1')) s.push('Aspiration hazard: may be fatal if swallowed and enters airways; do not induce vomiting.');
    if (hasExact(M, 'stotSe3')) s.push('May cause drowsiness or dizziness.');
    if (hasExact(M, 'stotSe3resp')) s.push('May cause respiratory irritation.');
    if (hasExact(M, 'stotRe2')) s.push('May cause damage to organs through prolonged or repeated exposure.');
    if (M.comps.some(function (x) { return (x.c.euH || []).indexOf('EUH066') >= 0 && x.pct >= 10; })) s.push('Repeated exposure may cause skin dryness or cracking.');
    if (!s.length) s.push('No specific health effects are derived from the selected classification.');
    return s.join(' ') + ' Treat symptomatically and show this SDS to the physician.';
  }
  function ecotoxText(M) {
    if (M.a1 === 'water') return 'Not applicable - water is not classified for aquatic toxicity. No ecotoxicological data are missing; this is not "No data available".';
    var rows = [];
    M.comps.forEach(function (x) {
      var a = x.c.aquatic;
      if (!a) return;
      if (a.acute) {
        rows.push(x.c.name + ': Aquatic Acute ' + a.acute + ' (H400)' + (a.m ? ', M=' + a.m : '') +
          ' at ' + D.fmt(x.pct, 2) + ' % → ' + D.fmt(x.pct * (a.m || 1), 2) + ' % of the 25 % mixture cut-off');
      }
      if (a.chronic) {
        rows.push(x.c.name + ': Aquatic Chronic ' + a.chronic + ' (H412) at ' + D.fmt(x.pct, 2) + ' % → ' + D.fmt(x.pct, 2) + ' % of the 25 % mixture cut-off');
      }
    });
    if (M.aquatic.triggered) {
      return 'Aquatic Acute 1 (H400) derived from the component concentration × M-factor ≥ 25 %. ' +
        (rows.length ? rows.join('; ') + '. ' : '') +
        (M.aquatic.chronicCandidate ? 'The component also carries chronic data; confirm the chronic classification in §12.7.' : '');
    }
    return 'Mixture not classified for aquatic hazards. ' + (rows.length ? rows.join('; ') + '. ' : '') +
      'Components without ecotoxicological data are not classified, and are not assumed safe.';
  }
  function wasteKey(M) {
    var r = D.REGIONS[M.region];
    return (r && r.schemaKey) || 'global';
  }

  function suggestWaste(M) {
    var ids = M.comps.map(function (x) { return x.c.id; });
    if (ids.length && ids.every(function (id) { return id === 'water'; })) {
      return 'Not applicable - water is not a hazardous waste. Discharge to drain only under a trade-effluent permit; do not mix with hazardous waste.';
    }
    if (M.region === 'us') {
      if (ids.indexOf('h2o2') >= 0) return 'D001 (ignitable, if applicable) / D002 (corrosive) — verify';
      if (hasKey(M, 'flam')) return 'D001 — ignitable';
      if (hasKey(M, 'skinCorr1') || hasKey(M, 'metCorr1')) return 'D002 — corrosive (pH ≥ 12.5)';
      return 'Generator determination under 40 CFR 261';
    }
    if (M.region === 'india') {
      if (hasKey(M, 'flam')) return 'Schedule 1 category — spent solvent (verify with SPCB)';
      if (hasKey(M, 'skinCorr1')) return 'Schedule 1 category — corrosive (verify with SPCB)';
      return 'HOWM 2016 Schedule 1 — generator determination';
    }
    if (ids.indexOf('h2o2') >= 0) return '16 09 03* — peroxides (verify)';
    if (ids.indexOf('naoh') >= 0 || ids.indexOf('koh') >= 0) return '06 02 04* — alkaline solutions (verify)';
    if (hasKey(M, 'flam')) return '07 01 04* — waste solvents (verify)';
    return D.WASTE[wasteKey(M)] ? D.WASTE[wasteKey(M)].suggested : D.WASTE.global.suggested;
  }

  function transport(M) {
    var S = M.S, rows = M.comps, flam = M.hazards.filter(function (h) { return h.key.indexOf('flam') === 0; })[0];
    var ox = M.hazards.filter(function (h) { return h.key.indexOf('oxLiq') === 0; })[0];
    var corr = M.hazards.filter(function (h) { return h.key.indexOf('skinCorr1') === 0; })[0];
    var h2o2 = rows.filter(function (x) { return x.c.id === 'h2o2'; })[0];
    var naoh = rows.filter(function (x) { return x.c.id === 'naoh'; })[0];
    var dominant = rows.slice().sort(function (a, b) { return b.pct - a.pct; })[0];
    var paint = /paint|enamel|varnish|coating|lacquer/i.test([S.fields && S.fields.tradeName, S.fields && S.fields.specificUses, S.fields && S.fields.recommendedUse].join(' '));
    var t = { nos: false, specific: false, needConfirm: false, pending: false, paint: false, tunnel: null, specialProvisions: null, limitedQty: null, un: { no: null, name: 'Not regulated for transport', cls: '—', pg: '—' }, technical: rows.map(function (x) { return x.c.name; }).join(', '), note: '' };
    if (M.physical && M.physical.pending) {
      t.pending = true;
      t.un = { no: null, name: 'PENDING - measured mixture flash point required', cls: '—', pg: '—' };
      t.note = 'Flammable classification and transport are blocked until the measured mixture flash point is entered. Component flash points, including the MEK bound of -9 °C, are not additive and are not used to classify the blend.';
    } else if (h2o2 && h2o2.pct >= 8) {
      t.un = { no: '2014', name: 'Hydrogen peroxide, aqueous solution', cls: '5.1', pg: h2o2.pct >= 20 ? 'II' : 'III' };
      t.specific = true;
      t.note = 'Specific entry for a hydrogen peroxide solution. Confirm the concentration band and PG against the current UN Model Regulations / ADR.';
    } else if (naoh && naoh.pct >= 5) {
      t.un = { no: '1824', name: 'Sodium hydroxide solution', cls: '8', pg: naoh.pct >= 25 ? 'II' : 'III' };
      t.specific = true;
      t.note = 'Specific entry for a sodium hydroxide solution. PG depends on concentration; confirm the current UN entry.';
    } else if (S.productType === 'substance' && rows.length === 1 && rows[0].c.un && rows[0].c.un.no) {
      t.un = rows[0].c.un; t.specific = true; t.note = 'Single-substance specific entry from the component record.';
    } else if (flam) {
      t.un = { no: '1993', name: 'Flammable liquid, n.o.s.', cls: '3', pg: (flam.key === 'flam1' || flam.key === 'flam2') ? 'II' : 'III' };
      t.nos = true;
      if (paint) {
        /* A solvent-borne paint/enamel has its own UN entry (UN 1263 PAINT),
           rather than the generic flammable-liquid N.O.S. entry. */
        t.un = { no: '1263', name: 'PAINT', cls: '3', pg: (flam.key === 'flam1' || flam.key === 'flam2') ? 'II' : 'III' };
        t.nos = false;
        t.paint = true;
        t.tunnel = 'D/E';
        t.specialProvisions = '163, 367, 640D, 650';
        t.limitedQty = '5 L';
        t.note = 'Paint entry (UN 1263) selected because the product is a coating; confirm with a DGSA or the national dangerous-goods authority.';
      } else {
        t.note = 'N.O.S. entry for a flammable-liquid mixture. The technical names must be printed (DYN12).';
      }
    } else if (ox) {
      t.un = { no: '2014', name: 'Hydrogen peroxide, aqueous solution', cls: '5.1', pg: 'II' }; t.specific = true;
    } else if (corr) {
      t.un = { no: '1824', name: 'Sodium hydroxide solution', cls: '8', pg: 'II' }; t.specific = true;
    } else if (dominant && dominant.pct >= 90 && dominant.c.un && dominant.c.un.no) {
      t.un = dominant.c.un; t.specific = true; t.needConfirm = true;
      t.note = 'One component dominates (≥ 90 %). A specific UN entry is suggested but must be confirmed before use.';
    } else if (rows.some(function (x) { return x.c.id === 'ammonium_nitrate'; })) {
      t.un = { no: '1942', name: 'Ammonium nitrate', cls: '5.1', pg: 'III' }; t.specific = true;
      t.note = 'Ammonium nitrate specific entry; explosive-precursor licensing may also apply.';
    } else {
      t.note = 'No transport class derived from the selected hazards. Confirm with a DGSA before dispatch.';
    }
    var tm = D.TRANSPORT[S.transportMode] || D.TRANSPORT.road;
    var modeLabel = tm.label;
    if (S.transportMode === 'road') {
      if (M.region === 'india') modeLabel = 'Road (CMVR 1989 / UN Model Regulations)';
      else if (M.region === 'us') modeLabel = 'Road (49 CFR)';
      else if (M.region === 'ca') modeLabel = 'Road (TDG)';
    }
    t.mode = modeLabel;
    /* ADR tunnel codes, special provisions and limited quantities are European
       road references. They must not appear as the governing regime on an
       India (CMVR), US (49 CFR) or Canada (TDG) SDS. */
    var adrRoad = ['fr', 'de', 'es', 'uk', 'global'].indexOf(M.region) >= 0;
    var cols = [];
    if (t.un.no) cols.push('Class ' + t.un.cls, 'PG ' + t.un.pg);
    if (t.paint && S.transportMode === 'road') {
      if (adrRoad) {
        cols.push('ADR reference: tunnel ' + t.tunnel, 'special provisions ' + t.specialProvisions, 'limited quantity ' + t.limitedQty);
      } else if (M.region === 'india') {
        cols.push('UN Model Regulations / CMVR 1989', 'limited quantity ' + t.limitedQty + ' (verify)');
      } else if (M.region === 'us') {
        cols.push('49 CFR 173.150 limited quantity ' + t.limitedQty + ' (verify)');
      } else if (M.region === 'ca') {
        cols.push('TDG limited quantity ' + t.limitedQty + ' (verify)');
      }
    } else {
      cols = cols.concat(tm.cols);
    }
    t.modeCols = cols.join(' · ');
    t.envHazard = M.aquatic.triggered ? 'ENVIRONMENTALLY HAZARDOUS — Aquatic Acute 1 (H400). Marine pollutant marking may apply; confirm with the carrier.' : 'Not environmentally hazardous for transport under the derived classification.';
    t.special = t.nos ? 'Technical names required. Segregate from foodstuffs and incompatible materials.'
      : (t.paint ? 'Paint entry; keep containers closed; segregate from foodstuffs and incompatible materials.' +
          (adrRoad ? ' The tunnel code and special provisions are ADR references.' : ' Confirm the paint entry and packing with the national competent authority.')
        : (M.flags.oxidiser ? 'Oxidiser — keep away from combustible materials and reducing agents.' : 'No special precautions beyond the segregation in §7 and §10.'));
    return t;
  }

  D.part2 = function (M) {
    var S = M.S, R = M.region, RM = M.regionMeta, T = M.transport;
    var secs = [], eu = R === 'fr' || R === 'de' || R === 'es';
    var aqueous = (M.comps || []).some(function (x) { return x.c.id === 'water' || x.c.id === 'h2o2' || x.c.id === 'naoh' || x.c.id === 'koh'; }) || S.balance === 'water';
    var liquidForm = ['liquid', 'paste', 'aerosol'].indexOf(String(S.form || 'liquid')) >= 0;

    /* PART 6 STEP 1 — in substance mode the published-value fields are
       CONFIRM (pre-filled proposal + provenance), never silently satisfied:
       Gate D still blocks on D-CONFIRM until the user adopts or enters. */
    var subConfirm = {};
    if (typeof D.gateSubstanceConfirms === 'function') {
      D.gateSubstanceConfirms(M).forEach(function (cf) { subConfirm[cf.id] = cf; });
    }
    function confirmState(id, fallback) { return subConfirm[id] ? 'CONFIRM' : fallback; }
    function confirmReason(id, base) {
      var cf = subConfirm[id];
      return cf
        ? 'Single substance — supplier-published value: ' + cf.published + ' (' + (cf.tier === 'A' ? 'Published / verified' : 'Public data — check it') + '). Adopt it with one click or enter your own; nothing exports until you confirm. ' + base
        : base;
    }

    /* ---------------- 9 ---------------- */
    var s9 = [];
    var flashSupplierDeclared = !!(M.supplierFlash && S.flashOrigin !== 'measured-in-house');
    s9.push(field({
      id: 'flashPoint', label: flashSupplierDeclared ? 'Flash point (supplier-declared)' : 'Measured mixture flash point', state: confirmState('flash', 'REQUIRED'), active: M.physical.required || !!subConfirm.flash, type: 'auto',
      value: M.physical.flash == null ? '' : D.fmt(M.physical.flash, 1) + ' °C' + (flashSupplierDeclared ? ' — supplier-declared · ' + (M.supplierFlash.source || 'supplier §9') + ' · method: ' + (M.supplierFlash.method || 'not stated by supplier — VERIFY') + ' · NOT an in-house measurement' : ''),
      suggest: subConfirm.flash ? { label: 'Adopt published value', value: subConfirm.flash.published, num: subConfirm.flash.num, tier: subConfirm.flash.tier, source: subConfirm.flash.source } : null,
      reason: subConfirm.flash ? confirmReason('flash', '')
        : M.physical.required
          ? (M.physical.staleFlash ? 'The measured value belonged to a different composition and was discarded. Enter a measured flash point for the current blend.' : 'Required: a flammable-liquid mixture must be classified from a measured flash point, not from an average of component values. Enter it in the control rail (§9 physical data).')
          : 'Inactive: no flammable-liquid classification applies. Water is not combustible; this is Not applicable, not "No data available".',
      source: flashSupplierDeclared ? 'Supplier SDS §9 (supplier-declared)' : (M.physical.flash != null ? 'Measured product data' : 'Supplier SDS §9 (published)'), requiredIf: 'any flammable component in a mixture', feeds: ['2', '7', '14'], bind: 'flash',
      prov: M.physical.flash != null ? [{
        source: flashSupplierDeclared ? ('Supplier-declared flash point · ' + (M.supplierFlash.source || 'supplier §9')) : (M.physical.pureValue ? 'Substance flash point for the pure component' : 'Measured mixture flash point'),
        locator: M.physical.pureValue ? 'component record / supplier SDS §9' : 'measured value for composition ' + (S.flashFor || M.compSignature),
        tier: 'A', date: D.A1_ACCESSED, kind: flashSupplierDeclared ? 'supplier-declared' : (M.physical.pureValue ? 'supplier SDS' : 'measured value'),
        rule: M.physical.pureValue ? 'A 100 % single component uses its own substance flash point.' : 'A measured value is tied to one composition; it is invalidated when the composition signature changes.',
        formula: 'signature = sorted(component id:concentration); measured FP valid only while signature matches'
      }] : null
    }));
    s9.push(field({
      id: 'flashMethod', label: 'Flash-point test method', state: confirmState('flashMethod', 'REQUIRED'), active: M.physical.required || !!subConfirm.flashMethod, type: 'text',
      value: S.flashMethod || '',
      placeholder: 'e.g. closed cup, ASTM D93 / ISO 3679 — method and laboratory',
      suggest: subConfirm.flashMethod ? { label: 'Adopt published method', value: subConfirm.flashMethod.published, tier: subConfirm.flashMethod.tier, source: subConfirm.flashMethod.source } : null,
      reason: confirmReason('flashMethod', 'A measured flash point without its method is not a compliant §9 value. Gate D requires both the number and the method for a flammable mixture.'),
      source: 'Test laboratory report', requiredIf: 'flammable-liquid mixture', feeds: ['2', '9', '14']
    }));
    s9.push(field({
      id: 'formFields', label: 'Physical and chemical properties for this form', state: 'AUTO', type: 'auto',
      value: 'Physical state: ' + S.form + '\nColour / appearance: see confirmed row\nOdour: see confirmed row\nInitial boiling point: ' + (M.physical.bp == null ? 'not applicable / no data' : D.fmt(M.physical.bp, 1) + ' °C' + (M.physical.pureValue ? ' (substance value)' : (M.physical.bpMeasured ? ' (measured mixture value)' : ' (estimated from lowest-boiling component; confirm)'))) +
        '\nFlash point: ' + (!M.physical.applicable ? 'not applicable to this form' : (M.physical.flash == null ? (M.physical.pending ? 'pending measured value' : 'not applicable - no flammable component') : D.fmt(M.physical.flash, 1) + ' °C')) +
        '\nVapour pressure / density / pH / particle size: see optional rows below.',
      reason: 'The field set changes with physical form. Solids do not get a flash point; powders get particle size and dust characterisation; liquids get vapour pressure and flash point.',
      source: 'Physical form', derives: ['form'], feeds: ['9', '2', '7']
    }));
    s9.push(field({
      id: 'appearance', label: 'Appearance and odour', state: 'CONFIRM', type: 'text',
      value: v(S, 'appearance', M.a1 === 'water' ? 'Clear, colourless, odourless liquid.' : (M.flags.dust ? 'White to off-white powder; odourless.' : 'Clear, colourless liquid; characteristic solvent odour.')),
      reason: 'The engine cannot observe the product. Confirm or amend from the specification.',
      source: 'Product specification', derives: ['form'], feeds: ['9'], stale: S.stale
    }));
    s9.push(field({
      id: 'particleSize', label: 'Particle size and measurement method', state: 'CONDITIONAL', active: M.flags.dust, type: 'textarea',
      value: val(S, 'particleSize', ''),
      reason: 'Required for a powder/solid: particle size distribution and the method used. Nanoform also needs characterisation in §3.',
      source: 'Product data', requiredIf: 'form is solid/powder', feeds: ['9', '3', '15']
    }));
    /* PART 6 STEP 10 — field labels adapt to the physical form. */
    var densityLabel = S.form === 'powder' ? 'Bulk density (kg/m³)'
      : (S.form === 'solid' ? 'Density (g/cm³)' : 'Relative density (water = 1)');
    var phLabel = (S.form === 'solid' && aqueous) ? 'pH (aqueous solution)' : 'pH';
    s9.push(field({
      id: 'ph', label: phLabel, state: confirmState('ph', 'REQUIRED'), active: aqueous, type: 'text', value: val(S, 'ph', ''),
      placeholder: 'Measured pH of the mixture (or state the method)',
      suggest: subConfirm.ph ? { label: 'Adopt published value', value: subConfirm.ph.published, tier: subConfirm.ph.tier, source: subConfirm.ph.source } : null,
      reason: subConfirm.ph ? confirmReason('ph', '')
        : aqueous ? 'Required for an aqueous mixture by Gate D. Enter the measured pH; the engine does not estimate pH from component values.' : 'Inactive: pH is only required for an aqueous solution or dispersion. State "not applicable" in the property table for a non-aqueous blend.',
      source: 'Product data', requiredIf: 'aqueous mixture', feeds: ['9']
    }));
    s9.push(field({
      id: 'density', label: densityLabel, state: confirmState('density', 'REQUIRED'), type: 'text', value: val(S, 'density', ''),
      placeholder: 'e.g. 0.95 g/cm³ at 20 °C (measured)',
      suggest: subConfirm.density ? { label: 'Adopt published value', value: subConfirm.density.published, tier: subConfirm.density.tier, source: subConfirm.density.source } : null,
      reason: confirmReason('density', 'Mandatory for §9 and for spill/transport calculations. The engine does not average component densities. Gate D blocks authoring until supplied.'),
      source: 'Product data', requiredIf: 'always (Gate D)', feeds: ['9', '14']
    }));
    s9.push(field({
      id: 'boilingBehaviour', label: 'Boiling behaviour / initial boiling point', state: confirmState('boilingBehaviour', 'REQUIRED'), active: liquidForm, type: 'textarea', value: val(S, 'boilingBehaviour', ''),
      placeholder: 'e.g. initial BP 78 °C; no decomposition on boiling; method',
      suggest: subConfirm.boilingBehaviour ? { label: 'Adopt published value', value: subConfirm.boilingBehaviour.published, tier: subConfirm.boilingBehaviour.tier, source: subConfirm.boilingBehaviour.source } : null,
      reason: confirmReason('boilingBehaviour', liquidForm ? 'Required for a liquid or paste by Gate D. Record the initial boiling point and whether the mixture decomposes or changes composition on boiling.' : 'Inactive: boiling behaviour is not required for a solid at normal conditions.'),
      source: 'Product data / test report', requiredIf: 'liquid, paste or aerosol', feeds: ['9']
    }));
    s9.push(field({
      id: 'naProperties', label: 'Not-applicable properties', state: 'AUTO', type: 'auto',
      value: M.comps.length && M.comps.every(function (x) { return x.c.id === 'water'; })
        ? 'Flash point and auto-ignition temperature: not applicable - water is not combustible. Particle size: not applicable to a liquid. These are "not applicable", not "no data".'
        : (M.flags.dust ? 'Flash point, vapour pressure and boiling point: not applicable to a solid at normal conditions (state "not applicable", not "no data").' : 'Particle size: not applicable to a liquid. Auto-ignition temperature: no data unless measured.'),
      reason: 'DYN19 distinguishes "no data" from "not applicable". A physically impossible property must never read "no data".',
      source: 'Form + property set', derives: ['form'], feeds: ['9']
    }));
    secs.push({ no: 9, title: D.sectionTitle(R, 9), fields: s9, autoNote: 'Form-dependent property set. Flash point is a blocking required input for a flammable mixture.' });

    /* ---------------- 10 ---------------- */
    var s10 = [];
    s10.push(field({
      id: 'reactivity', label: '§10.1 Reactivity', state: 'AUTO', type: 'auto',
      value: (M.incompat.pairs.length ? 'Gate A matrix findings are present: ' + M.incompat.pairs.map(function (p) { return p.a + ' + ' + p.b; }).join('; ') + '. ' + M.incompat.text : 'No dangerous reactivity expected under normal handling and storage conditions.') +
        (M.flags.waterReactive ? ' Water-reactive: contact with water can generate heat, gas or an explosive atmosphere.' : ''),
      reason: 'Derived from Gate A of the validity gate: the fixed reactive-group × group matrix R01–R26. Undetermined groups stay "no data", never compatible.',
      source: 'Gate A / fixed group matrix', derives: ['§3', '§7'], feeds: ['§10', '§7', '§14']
    }));
    s10.push(field({
      id: 'incompatText', label: '§10.3 Possibility of hazardous reactions', state: 'CONFIRM', type: 'textarea',
      value: v(S, 'incompatText', M.incompat.text),
      reason: 'Must contain every Gate A finding. A finding missing from this text raises DYN20.',
      source: 'Matrix + user review', derives: ['§3'], feeds: ['§10', '§7'], stale: S.stale
    }));
    s10.push(field({
      id: 'conditions', label: '§10.4 Conditions to avoid', state: 'AUTO', type: 'auto',
      value: 'Heat, sparks, open flames and hot surfaces. ' + (M.flags.peroxideFormer ? 'Light and long storage without peroxide testing. ' : '') + (M.flags.waterReactive ? 'Water, humidity and damp containers. ' : '') + (M.flags.inhibitor ? 'Loss of inhibitor, contamination and temperature excursion. ' : '') + 'Do not allow incompatible materials to contact the product.',
      reason: 'Derived from the hazard flags. Every flag is printed as a condition, not an adjective.',
      source: 'Component flags', derives: ['§7'], feeds: ['§10']
    }));
    s10.push(field({
      id: 'incompatMirror', label: '§10.5 Materials to avoid (incompatible materials)', state: 'CONFIRM', type: 'textarea',
      value: v(S, 'incompatMirror', M.incompat.text),
      reason: 'Materials to avoid. Must mirror every Gate A finding in §10.3; DYN10 blocks an empty mirror.',
      source: '§10.3 mirror + supplier SDS §10.5', derives: ['§10.3'], feeds: ['§10'], stale: S.stale
    }));
    s10.push(field({
      id: 'decomp', label: '§10.6 Hazardous decomposition products', state: 'AUTO', type: 'auto',
      value: (M.comps.some(function (x) { return x.c.id === 'h2o2'; }) ? 'Oxygen and water vapour; decomposition is accelerated above 100 °C and by contaminants. ' : '') +
        'Carbon oxides and irritating fumes if burned. ' + (M.comps.some(function (x) { return x.c.id === 'naoh' || x.c.id === 'koh'; }) ? 'Corrosive alkaline fumes.' : '') + ' See §5 for combustion products.',
      reason: 'Derived from composition and the storage/decomposition data.',
      source: 'Component data', derives: ['§3', '§5'], feeds: ['§10', '§5']
    }));
    s10.push(field({
      id: 'polymerisation', label: '§10.2 Chemical stability / inhibitor controls', state: 'CONDITIONAL', active: !!M.flags.inhibitor, type: 'textarea',
      value: val(S, 'polymerisation', M.flags.inhibitor ? 'Keep the inhibitor at the specified concentration, monitor temperature and exclude initiators. Do not blanket with inert gas. Observe shelf life.' : ''),
      reason: 'Required for an inhibited or polymerisable component.',
      source: 'Component flags', requiredIf: 'inhibitor present', feeds: ['10', '7']
    }));
    secs.push({ no: 10, title: D.sectionTitle(R, 10), fields: s10, autoNote: 'Reactivity and the incompatibility mirror are derived from Gate A. §10.3 must contain every Gate A finding; §10.5 must mirror it.' });

    /* ---------------- 11 ---------------- */
    var s11 = [];
    var ateRows = [];
    if (M.a1 === 'water') {
      ateRows.push(['All routes', 'Not applicable', '—', 'Water is not a toxicant', 'Not applicable']);
    } else if (M.acute.any) {
      M.acute.routes.forEach(function (r) {
        ateRows.push([
          r.label,
          r.ate == null ? 'No ATE' : D.fmt(r.ate, r.ate < 10 ? 2 : 1) + ' ' + r.unit,
          r.cat ? 'Acute Tox. Cat. ' + r.cat + ' ' + r.h : 'Above Cat. 4 / not classified',
          'Additive formula 100 / Σ(C/ATE)',
          r.parts.map(function (p) { return D.fmt(p.pct, 2) + '%'; }).join(', ')
        ]);
      });
    } else {
      ateRows.push(['All routes', 'No ATE in verified set', 'Not classified', 'No component ATE values', 'Criteria not met']);
    }
    var ateSummary = M.a1 === 'water'
      ? 'Not applicable - water is not a toxicant. No acute toxicity estimate exists and no toxicological data are missing.'
      : M.acute.any
        ? M.acute.routes.map(function (r) {
          return r.label + ': ATE_mix = ' + (r.ate == null ? 'no ATE' : D.fmt(r.ate, r.ate < 10 ? 2 : 1) + ' ' + r.unit) + ' → ' + (r.cat ? 'Acute Tox. Cat. ' + r.cat + ' ' + r.h : 'above Cat 4 / not classified');
        }).join('\n')
        : 'No component ATE values in the verified set. Criteria not met — no acute toxicity number is invented.';
    s11.push(field({
      id: 'ateTable', label: '§11.1 Acute toxicity estimate (ATE_mix) by route', state: 'AUTO', type: 'table',
      value: ateSummary,
      table: {
        headers: ['Route', 'ATE_mix', 'Classification', 'Method', 'Components'],
        rows: ateRows,
        widths: [34, 34, 44, 46, 42],
        note: 'GHS additive formula applied component by component. A component with no ATE contributes nothing. Supplier SDS reference LD/LC values are kept separate from ATE_mix and are never substituted into the mixture estimate.'
      },
      reason: 'GHS additive formula, component by component. A component with no ATE contributes nothing. The method is printed beside every result.',
      source: 'Component ATE + §3 composition', derives: ['§3'], feeds: ['2', '4', '8', '11', '16']
    }));
    s11.push(field({
      id: 'acuteClass', label: 'Acute toxicity classification', state: 'AUTO', type: 'auto',
      value: M.a1 === 'water' ? 'Not applicable - water is not classified for acute toxicity; no ATE_mix is assigned.' : M.acuteSummary,
      reason: 'Thresholds: oral 5 / 50 / 300 / 2000; dermal 50 / 200 / 1000 / 2000; vapour 0.5 / 2 / 10 / 20; dust 0.05 / 0.5 / 1 / 5 mg/L; gas 100 / 500 / 2500 / 20000 ppmV.',
      source: 'ATE engine', derives: ['§11.1'], feeds: ['2', '4', '8']
    }));
    s11.push(field({
      id: 'carcTable', label: 'Carcinogenicity / component reference values', state: 'AUTO', type: 'auto',
      value: M.comps.map(function (x) {
        var c = x.c;
        var listing = c.iarc ? String(c.iarc) : (c.id === 'distillate_phenols' ? 'IARC evaluation required for coal-tar-derived stream — VERIFY' : 'No IARC listing in sources checked — VERIFY current IARC list');
        if (c.prop65 && (M.region === 'us' || M.region === 'ca')) listing += '; California Prop 65 listed';
        return c.name + ': ' + listing + '. ' + (c.ateRef || '');
      }).join('\n'),
      reason: 'Reference LD/LC and listing values from the component library. They are not substituted into ATE_mix.',
      source: 'Component library', derives: ['§3'], feeds: ['11', '15']
    }));
    s11.push(field({
      id: 'symptoms', label: 'Symptoms / health effects narrative', state: 'CONFIRM', type: 'textarea',
      value: M.a1 === 'water'
        ? 'None known under normal use. Not applicable - there is no hazard to characterise; this is not "No data available".'
        : v(S, 'symptoms', symptomText(M)),
      reason: 'The engine proposes a narrative from the hazard classes; a competent person confirms it.',
      source: 'Hazard profile', derives: ['§2', '§11.1'], feeds: ['11'], stale: S.stale
    }));
    s11.push(field({
      id: 'woe', label: 'Weight-of-evidence justification', state: 'CONDITIONAL', active: ateInBand(M), type: 'textarea',
      value: val(S, 'woe', ''),
      reason: 'Required only when a calculated value sits inside a category band but the mixture is not classified. The engine does not silently suppress such a result.',
      source: 'User input', requiredIf: 'ATE value inside a band but not classified', feeds: ['11']
    }));
    s11.push(field({
      id: 'targetOrgans', label: 'Target organs (H370/H371)', state: 'AUTO', type: 'auto',
      value: (function () {
        var t = [];
        M.hazards.forEach(function (h) { if (h.targets) t = t.concat(h.targets); });
        t = D.util.uniq(t);
        return t.length ? t.join(', ') : 'No STOT SE 1/2 target organ in the selected set.';
      })(),
      reason: 'H370/H371 must name the target organ. DYN11 fails a bare code.',
      source: 'Component SCL targets', derives: ['§2'], feeds: ['2', '11', '16']
    }));
    secs.push({ no: 11, title: D.sectionTitle(R, 11), fields: s11, autoNote: 'ATE arithmetic is visible route by route. Component LD/LC references are kept separate from ATE_mix.' });

    /* ---------------- 12 ---------------- */
    var s12 = [];
    var ecotoxRows = [];
    if (M.a1 === 'water') {
      ecotoxRows.push(['Aquatic toxicity', 'Water', 'Not applicable', 'Water is not classified for aquatic toxicity', 'Not applicable']);
    } else {
      M.comps.forEach(function (x) {
        var sup = x.supplierEcotox;
        if (sup) {
          (sup.fish || []).forEach(function (f) {
            ecotoxRows.push([x.c.name, 'Fish LC50' + (f.value == null ? ' (range)' : ' ' + f.value + ' ' + f.unit), D.fmt(x.pct, 2) + '%', (f.species || '') + (f.temp ? ', ' + f.temp + ' h' : ''), 'Tier A · supplier §12.1']);
          });
          (sup.daphnia || []).forEach(function (f) {
            ecotoxRows.push([x.c.name, 'Daphnia EC50' + (f.value == null ? ' (range)' : ' ' + f.value + ' ' + f.unit), D.fmt(x.pct, 2) + '%', (f.species || '') + (f.temp ? ', ' + f.temp + ' h' : ''), 'Tier A · supplier §12.1']);
          });
          (sup.algae || []).forEach(function (f) {
            ecotoxRows.push([x.c.name, 'Algae EC50' + (f.value == null ? ' (range)' : ' ' + f.value + ' ' + f.unit), D.fmt(x.pct, 2) + '%', (f.species || '') + (f.temp ? ', ' + f.temp + ' h' : ''), 'Tier A · supplier §12.1']);
          });
        }
        var a = x.c.aquatic;
        if (!a) {
          if (!sup) ecotoxRows.push([x.c.name, 'No data in seeded set', '—', 'VERIFY — supplier §12', 'Contributes no data']);
        } else {
          if (a.acute) {
            ecotoxRows.push([x.c.name, 'Aquatic Acute ' + a.acute + (a.m ? ', M=' + a.m : ''), D.fmt(x.pct, 2) + '%', 'GHS summation × M-factor', D.fmt(x.pct * (a.m || 1), 2) + '% of 25% cut-off']);
          }
          if (a.chronic) {
            ecotoxRows.push([x.c.name, 'Aquatic Chronic ' + a.chronic, D.fmt(x.pct, 2) + '%', 'GHS summation', D.fmt(x.pct, 2) + '% of 25% cut-off' + (M.aquatic && M.aquatic.chronicCandidate ? ' — confirm' : '')]);
          }
        }
      });
    }
    s12.push(field({
      id: 'ecotox', label: '§12.1 Aquatic toxicity (ecotoxicity)', state: 'AUTO', type: 'table',
      table: {
        headers: ['Component', 'Endpoint', 'Concentration', 'Method', 'Result'],
        rows: ecotoxRows,
        widths: [46, 44, 24, 44, 42],
        note: 'Computed with the GHS summation method from component M-factors and concentrations. Unknown components contribute no data, not a zero hazard.'
      },
      reason: 'Computed with the GHS summation method from component M-factors and concentrations. Unknown components contribute no data, not a zero hazard.',
      source: 'Component ecotox + M-factor', derives: ['§3'], feeds: ['2', '6', '12', '13', '14']
    }));
    var persistRows = [];
    if (M.a1 === 'water') {
      persistRows.push(['Persistence / degradability', 'Water', 'Not applicable', 'Water is inorganic and not PBT/vPvB', 'No data missing']);
    } else if (M.comps.some(function (x) { return x.c.id === 'h2o2'; })) {
      persistRows.push(['Hydrogen peroxide', 'Water', '—', 'Readily degraded / reactive in water', 'Rapid degradation indicated']);
    } else {
      var anySupplierPersist = false;
      M.comps.forEach(function (x) {
        var pe = x.supplierPersistence;
        if (pe) {
          anySupplierPersist = true;
          persistRows.push([x.c.name, 'Biodegradability', pe.percent + '% in ' + pe.period, pe.method + (pe.bodCod != null ? ' · BOD5/COD ' + pe.bodCod : ''), 'Tier A · supplier §12.2']);
        }
        var bi = x.supplierBioaccum;
        if (bi) {
          anySupplierPersist = true;
          if (bi.logPow != null) persistRows.push([x.c.name, 'log Pow', String(bi.logPow), 'octanol–water', 'Tier A · supplier §12.3']);
          if (bi.bcf != null) persistRows.push([x.c.name, 'BCF', String(bi.bcf), 'bioconcentration', 'Tier A · supplier §12.3']);
          if (bi.koc != null) persistRows.push([x.c.name, 'Koc', String(bi.koc), 'organic carbon', 'Tier A · supplier §12.4']);
          if (bi.henry != null) persistRows.push([x.c.name, 'Henry constant', String(bi.henry) + ' Pa·m³/mol', 'air–water', 'Tier A · supplier §12.4']);
        }
      });
      if (!anySupplierPersist) {
        persistRows.push(['Mixture', 'Biodegradability', 'No verified data', 'VERIFY — supplier §12', 'No verified biodegradation half-life']);
        persistRows.push(['Mixture', 'Bioaccumulation (log Kow / BCF)', 'No verified data', 'VERIFY — supplier §12', 'no data — VERIFY']);
        persistRows.push(['Mixture', 'Mobility in soil (Koc)', 'No verified data', 'VERIFY — supplier §12', 'no data — VERIFY']);
      }
    }
    s12.push(field({
      id: 'persistence', label: '§12.2–12.4 Persistence, bioaccumulation and mobility', state: 'AUTO', type: 'table',
      table: {
        headers: ['Endpoint', 'Substance', 'Status', 'Method / basis', 'Result'],
        rows: persistRows,
        widths: [44, 34, 40, 46, 36],
        note: 'Data-driven only. The engine does not invent a degradation rate.'
      },
      reason: 'Data-driven only. The engine does not invent a degradation rate.',
      source: 'Component data', derives: ['§3'], feeds: ['12']
    }));
    s12.push(field({
      id: 'pbt', label: '§12.5 PBT / vPvB / PMT / vPvM', state: 'AUTO', type: 'auto',
      value: (M.supplierPbtStatement ? 'Supplier states: ' + M.supplierPbtStatement + ' (' + (M.supplierPbtStatementSource || 'supplier §12.5') + ')' : (eu ? 'EU 2020/878 requires an ED/PBT/vPvB/PMT/vPvM assessment for substances (transition expired 1 Nov 2026). For a mixture, assess each component; no verified PBT conclusion is available in this set.'
        : 'No verified PBT/vPvB/PMT/vPvM conclusion is loaded for the selected components. State "no data" rather than "not PBT/vPvB"; keep the internal assessment on file.')),
      reason: 'Region-gated wording: the EU schema requires the ED/PBT assessment; other regions state "no data" rather than implying a negative conclusion. Supplier §12.5 statement takes precedence when ingested.',
      source: 'Region overlay + supplier §12.5', derives: ['region', '§3', 'supplier §12.5'], feeds: ['12', '15']
    }));
    s12.push(field({
      id: 'ed', label: '§12.6 Endocrine-disruptor assessment', state: 'AUTO', type: 'auto',
      value: eu ? 'Component-level ED assessment required for substances under the EU regime. No verified ED conclusion is loaded; do not print "not an endocrine disruptor" without a source.' : 'Endocrine-disruptor assessment is out of schema for the ' + R + ' region — no ED conclusion is printed in this document.',
      reason: 'EU-specific field set. It disappears when the region changes to UK/CA/global.',
      source: 'Region overlay', derives: ['region'], feeds: ['12', '15']
    }));
    s12.push(field({
      id: 'confirmChronic', label: 'Confirm Aquatic Chronic 3 (H412) from component data', state: 'CONDITIONAL', active: M.aquatic.chronicCandidate, type: 'checkbox',
      value: !!v(S, 'confirmChronic', false),
      reason: 'The H₂O₂ component data carry a chronic classification. Confirm after reviewing rapid degradability; checking this adds H412 to the label and §2.',
      source: 'Component chronic data', requiredIf: 'chronic candidate present', feeds: ['2', '12', '16']
    }));
    s12.push(field({
      id: 'reconcile', label: 'Chronic / rapid-degradability reconciliation', state: 'CONDITIONAL', active: M.aquatic.triggered, type: 'textarea',
      value: val(S, 'reconcile', 'Acute classification is based on the component concentration and M-factor. Rapid degradability is considered for the chronic outcome; it does not remove the acute classification.'),
      reason: 'Required when an aquatic hazard is present. Reconcile the chronic summation with the degradation data.',
      source: 'Assessment', requiredIf: 'Aquatic Acute 1 present', feeds: ['12']
    }));
    secs.push({ no: 12, title: D.sectionTitle(R, 12), fields: s12, autoNote: 'Ecotoxicity is summation-based. Unknown data stays unknown; the chronic candidate needs a human confirmation.' });

    /* ---------------- 13 ---------------- */
    var s13 = [];
    s13.push(field({
      id: 'wasteSystem', label: 'Waste-code system (region)', state: 'AUTO', type: 'auto',
      value: (D.WASTE[wasteKey(M)] || D.WASTE.global).system + '. Route selected: ' + S.wasteRoute + '.' +
        (R === 'india' ? ' The EU EWC code is a cross-reference only; determine the HOWM Schedule 1 category with the SPCB.' : ''),
      reason: 'The system is region-bound; the actual code is a generator determination.',
      source: 'Region overlay', derives: ['region'], feeds: ['13', '15']
    }));
    s13.push(field({
      id: 'wasteCode', label: 'Waste code / category', state: 'REQUIRED', type: 'text',
      value: val(S, 'wasteCode', ''),
      placeholder: 'Suggested: ' + suggestWaste(M) + ' — confirm the generator determination',
      reason: 'The engine can suggest a code but must not prefill it. The waste generator must determine and confirm the actual code for the region; Gate D blocks authoring until this field is completed.',
      source: 'Generator determination', requiredIf: 'always', feeds: ['13', '15']
    }));
    s13.push(field({
      id: 'disposalText', label: 'Disposal method', state: 'CONFIRM', type: 'textarea',
      value: M.a1 === 'water'
        ? 'Not applicable - water is not a hazardous waste. Discharge to drain only under a trade-effluent permit; do not mix with hazardous waste.'
        : v(S, 'disposalText', S.wasteRoute === 'reclaim' ? 'Recover or regenerate the solvent where a licensed contractor can do so. Otherwise incinerate in a permitted facility with energy recovery and flue-gas treatment.' : 'Dispose of through a licensed hazardous-waste contractor. Do not discharge to drains or watercourses.'),
      reason: 'Wording must match the actual waste route and the regional code system.',
      source: 'Waste route control', derives: ['waste route', '§13.1'], feeds: ['13'], stale: S.stale
    }));
    s13.push(field({
      id: 'packagingWaste', label: 'Contaminated packaging', state: 'AUTO', type: 'auto',
      value: M.a1 === 'water'
        ? 'Not applicable - water does not leave a hazardous residue. The container can be reused or recycled after rinsing.'
        : 'Empty packaging retains residues. Triple-rinse or drain thoroughly; do not reuse for food, drink or household purposes. Dispose of as hazardous waste unless a licensed cleaner certifies it.',
      reason: 'Derived from the product hazard and packaging material; no user input is required for the standard warning.',
      source: 'Hazard + packaging', derives: ['§7', '§13.1'], feeds: ['13']
    }));
    secs.push({ no: 13, title: D.sectionTitle(R, 13), fields: s13, autoNote: 'The system is automatic; the actual waste code is a required generator determination.' });

    /* ---------------- 14 ---------------- */
    var s14 = [];
    s14.push(field({
      id: 'unNumber', label: 'UN number', state: 'AUTO', type: 'auto',
      value: T.pending ? 'PENDING - measured mixture flash point required' : (T.un.no ? 'UN ' + T.un.no : 'Not regulated for transport'),
      reason: 'Derived from the dominant transport class, the specific-entry check and the model regulations. A mixture normally takes an N.O.S. entry unless a specific entry exists.',
      source: 'Transport engine', derives: ['§2', '§3', 'transport mode'], feeds: ['14', '16']
    }));
    s14.push(field({
      id: 'shippingName', label: 'Proper shipping name', state: 'AUTO', type: 'auto',
      value: T.un.name, reason: 'Generated with the UN entry; technical names are handled separately for N.O.S.', source: 'Transport engine', derives: ['§14.1'], feeds: ['14']
    }));
    s14.push(field({
      id: 'classPg', label: 'Transport class / packing group', state: 'AUTO', type: 'auto',
      value: T.pending
        ? 'PENDING - flammable classification and transport are blocked until the measured mixture flash point is entered. Component values are indicative only.'
        : T.un.no
          ? 'Class ' + T.un.cls + ' · Packing group ' + T.un.pg + ' · Mode: ' + T.mode + '\n' + T.modeCols
          : 'Not applicable - not dangerous goods. Mode: ' + T.mode,
      reason: 'Packing group follows the flammable-liquid category or the specific-entry concentration band. Confirm with a DGSA before dispatch.',
      source: 'Transport engine', derives: ['§2', '§9'], feeds: ['14']
    }));
    s14.push(field({
      id: 'technicalNames', label: 'Technical names for N.O.S.', state: 'CONDITIONAL', active: T.nos, type: 'text',
      value: val(S, 'technicalNames', T.technical),
      reason: 'A N.O.S. entry must print the technical names of the hazardous components (DYN12).',
      source: 'Composition', requiredIf: 'N.O.S. entry selected', feeds: ['14']
    }));
    s14.push(field({
      id: 'specificConfirm', label: 'Confirm specific entry', state: 'CONDITIONAL', active: T.needConfirm, type: 'checkbox',
      value: !!v(S, 'specificConfirm', false),
      reason: 'A dominant component suggests a specific UN entry. A competent person must confirm it before the entry is used (DYN12).',
      source: 'User confirmation', requiredIf: 'specific entry suggested from a ≥90 % component', feeds: ['14']
    }));
    s14.push(field({
      id: 'envHazard', label: 'Environmental transport hazard', state: 'AUTO', type: 'auto',
      value: M.a1 === 'water' ? 'Not applicable - water is not classified for environmental hazards.' : T.envHazard,
      reason: 'Derived from the aquatic classification; marine-pollutant marking is carrier/mode dependent.', source: 'Transport engine', derives: ['§12'], feeds: ['14']
    }));
    s14.push(field({
      id: 'specialPrec', label: 'Special precautions for the user', state: 'AUTO', type: 'auto',
      value: M.a1 === 'water' ? 'Not applicable - water is not dangerous goods in any mode. No special transport precautions are required.' : T.special + ' ' + T.note,
      reason: 'Generated from the entry and hazard flags; confirm current modal regulations.', source: 'Transport engine', derives: ['§14.1'], feeds: ['14']
    }));
    secs.push({ no: 14, title: D.sectionTitle(R, 14), fields: s14, autoNote: 'UN candidate and PG are derived. N.O.S. technical names and a specific-entry choice are blocking confirmations.' });

    /* ---------------- 15 ---------------- */
    var s15 = [];
    var prop65 = M.comps.filter(function (x) { return x.c.prop65; });
    var seveso = M.comps.filter(function (x) { return x.c.seveso; });
    s15.push(field({
      id: 'euListings', label: 'EU / GB listings', state: 'AUTO', type: 'auto',
      value: (eu || R === 'uk'
        ? 'REACH registered components; CLP classification applied. ' +
          (seveso.length ? 'Seveso: ' + seveso.map(function (x) { return x.c.name + ' — ' + x.c.seveso; }).join('; ') + '. ' : 'No Seveso-named substance in the selected set. ') +
          (M.comps.some(function (x) { return x.c.id === 'ammonium_nitrate'; }) ? 'Explosives-precursor restrictions may apply. ' : '')
        : 'EU/GB block inactive for the selected region.'),
      reason: 'Region-gated listing block. A listing is printed with its legal basis, not as a bare flag.',
      source: 'Region overlay + component listings', derives: ['region', '§3'], feeds: ['15']
    }));
    s15.push(field({
      id: 'usListings', label: 'US listings', state: 'AUTO', type: 'auto',
      value: R === 'us' ? 'SARA 313: ' + (M.comps.filter(function (x) { return x.c.sara; }).map(function (x) { return x.c.name; }).join(', ') || 'none in the selected set') + '. Prop 65: ' + (prop65.map(function (x) { return x.c.name; }).join(', ') || 'none in the selected set') + '. RCRA: see §13.' : 'US block inactive for the selected region.',
      reason: 'HCS 2024 / SARA / Prop 65 overlay. Prop 65 requires the warning text, not merely a listing.',
      source: 'US overlay', derives: ['region', '§3'], feeds: ['15']
    }));
    s15.push(field({
      id: 'caListings', label: 'Canada listings', state: 'AUTO', type: 'auto',
      value: R === 'ca' ? 'DSL/CEPA status must be confirmed for each component. WHMIS 2015 classification follows HPR Schedule 1. Bilingual EN + FR is mandatory.' : 'Canada block inactive for the selected region.',
      reason: 'Canadian HPR overlay. The engine cannot certify DSL status without a component-by-component check.',
      source: 'Canada overlay', derives: ['region', '§3'], feeds: ['15']
    }));
    s15.push(field({
      id: 'inListings', label: 'India listings', state: 'AUTO', type: 'auto',
      value: R === 'india'
        ? 'MSIHC Rules 1989: the product is a hazardous chemical; check the Schedule 9 named entry and the Schedule 2/3 site threshold. BIS IS 17889:2022 is the voluntary 16-section SDS format. PESO / Petroleum Rules 2002 licensing applies to flammable-liquid storage above the scheduled quantity. Chemical Accidents (EPPR) Rules 1996 apply to a MAH installation. Hazardous waste: HOWM Rules 2016. Transport: CMVR 1989 / UN Model Regulations. OSH and WC Code 2020 as notified.'
        : 'India block inactive for the selected region.',
      reason: 'India overlay: the SDS duty, storage threshold and transport regime are cited separately from the voluntary BIS layout.',
      source: 'India overlay', derives: ['region', '§3'], feeds: ['15']
    }));
    s15.push(field({
      id: 'nationalBlock', label: 'National / regional regulatory block', state: 'AUTO', type: 'auto',
      value: RM.legal + '. ' + RM.note,
      reason: 'Legal basis and national note for the selected market.',
      source: 'Region overlay', derives: ['region'], feeds: ['15']
    }));
    s15.push(field({
      id: 'prop65', label: 'California Prop 65 warning text', state: 'CONDITIONAL', active: R === 'us' && prop65.length > 0, type: 'textarea',
      value: val(S, 'prop65', prop65.map(function (x) { return x.c.prop65Text; }).filter(Boolean).join('\n')),
      reason: 'Prop 65 requires the warning text, not merely "listed". Required when a listed component is present in the US market.',
      source: 'Component listing', requiredIf: 'US region and a Prop 65 component', feeds: ['15']
    }));
    s15.push(field({
      id: 'reachRestrictions', label: 'REACH restrictions / authorisation', state: 'AUTO', type: 'auto',
      value: eu || R === 'uk' ? 'Check Annex XVII entries for the components and the intended use. A consumer aerosol may trigger entry 40. No Annex XIV authorisation is loaded in this set; verify before issue.' : 'REACH block inactive for the selected region.',
      reason: 'Region-gated restriction screen. The engine flags the aerosol/consumer case; it does not certify Annex XVII compliance.',
      source: 'EU/GB overlay', derives: ['region', 'intended user', 'form'], feeds: ['15']
    }));
    s15.push(field({
      id: 'cmrNote', label: 'CMR / nano / other notes', state: 'AUTO', type: 'auto',
      value: (M.comps.filter(function (x) { return (x.c.classes || []).some(function (k) { return /carc|muta|repr/.test(k); }); }).length
        ? 'CMR trigger present (Carc./Muta./Repr. component at ≥0.1 %): sale and distribution to the general public is prohibited in the EU (supplier §15, Annex XVII / Directive 90/394/EC arts. 4–5 as cross-reference). ' + (R === 'india' ? 'Indian consumer/public-sale position: VERIFY with the competent authority — do not supply to the general public pending that determination.' : 'Apply the destination-market CMR public-sale and workplace restrictions.') + ' '
        : '') +
        (M.comps.some(function (x) { return x.c.iarc; }) ? 'IARC listing present: ' + M.comps.filter(function (x) { return x.c.iarc; }).map(function (x) { return x.c.name + ' (' + x.c.iarc + ')'; }).join('; ') + '. ' : '') + (S.nano === 'yes' ? 'Nanoform obligations apply; see §3 and §9. ' : ''),
      reason: 'Derived from component listings and the nanoform control.',
      source: 'Component listings', derives: ['§3'], feeds: ['15']
    }));
    secs.push({ no: 15, title: D.sectionTitle(R, 15), fields: s15, autoNote: 'Region-gated listing block. Prop 65 warning text is a blocking conditional in the US.' });

    /* ---------------- 16 ---------------- */
    var s16 = [];
    s16.push(field({
      id: 'hText', label: 'Full H / EUH statement text', state: 'AUTO', type: 'auto',
      value: M.hList.map(function (h) { return h.code + ' — ' + h.text; }).join('\n') || 'No H statements apply.',
      reason: 'Full text of every derived H/EUH code, including target organs. This is the reference for the label abbreviations.',
      source: 'Label engine', derives: ['§2'], feeds: ['16']
    }));
    s16.push(field({
      id: 'pText', label: 'Full P statement text', state: 'AUTO', type: 'auto',
      value: M.pAll.map(function (p) { return p + ' — ' + (D.P_TEXT[p] || 'statement text not loaded'); }).join('\n') || 'No P statements apply.',
      reason: 'Full derived P set. The label subset is printed in §2.',
      source: 'Label engine', derives: ['§2'], feeds: ['16']
    }));
    s16.push(field({
      id: 'abbreviations', label: 'Abbreviations and acronyms', state: 'AUTO', type: 'auto',
      value: 'ATE — acute toxicity estimate; SCL — specific concentration limit; OEL — occupational exposure limit; STOT SE — specific target organ toxicity, single exposure; PBT/vPvB — persistent, bioaccumulative and toxic / very persistent and very bioaccumulative; ED — endocrine disruptor; N.O.S. — not otherwise specified; PG — packing group; UFI — unique formula identifier; PCN — poison centre notification.',
      reason: 'Standard reference block; no user input is required.',
      source: 'Fixed glossary', derives: [], feeds: ['16']
    }));
    s16.push(field({
      id: 'classificationMethod', label: 'Classification method per class', state: 'AUTO', type: 'auto',
      value: M.hazards.map(function (h) { return h.label + ': ' + (h.arithmetic || h.basis || 'engine rule'); }).join('\n') || 'No classification derived.',
      reason: 'The audit trail: each class shows its method and arithmetic. This is what a reviewer reads to reproduce the result.',
      source: 'Derivation engine', derives: ['§2'], feeds: ['16']
    }));
    var classProcRows = M.hazards.map(function (h) {
      return [h.label, h.h.join(' + '), h.signal || '—', (h.arithmetic || 'Calculation method'), h.basis || 'GHS criteria'];
    });
    s16.push(field({
      id: 'classProcTable', label: 'Classification procedure table', state: 'AUTO', type: 'table',
      table: {
        headers: ['Hazard class', 'H code(s)', 'Signal word', 'Procedure', 'Basis'],
        rows: classProcRows,
        widths: [44, 34, 24, 44, 34],
        note: 'Each classification is derived from the component data, SCL bands and ATE arithmetic shown in §2 and §11. No classification is inherited from another product.'
      },
      reason: 'Documents how each hazard class was derived, per SIAM SDS §16 classification procedure format.',
      source: 'Derivation engine', derives: ['§2'], feeds: ['16']
    }));
    s16.push(field({
      id: 'litSources', label: 'Key literature and data sources', state: 'AUTO', type: 'auto',
      value: 'ECHA Annex VI harmonised classifications · SIAM Esmalte SIAMTN SDS v3 (16/02/2017) · ACGIH TLVs · IS 17889:2022 · MSIHC Rules 1989 · HOWM Rules 2016 · CMVR 1989 · UN Model Regulations.',
      reason: 'Lists the authoritative sources used for classification and regulatory citations. Component-specific sources are shown in the component library.',
      source: 'Engine configuration', derives: [], feeds: ['16']
    }));
    s16.push(field({
      id: 'training', label: 'Training advice', state: 'AUTO', type: 'auto',
      value: 'Minimal training is recommended to prevent industrial risks for staff using this product, to facilitate their comprehension and interpretation of this SDS and of the label on the product.',
      reason: 'Standard training recommendation per SIAM SDS §16.',
      source: 'Fixed text', derives: [], feeds: ['16']
    }));
    s16.push(field({
      id: 'revisionDate', label: 'Revision date', state: 'REQUIRED', type: 'text',
      value: val(S, 'revisionDate', D.today()),
      reason: 'The SDS must carry a revision date. The engine supplies today\u2019s date but the issuer owns the revision control.',
      source: 'User input', requiredIf: 'always', feeds: ['16']
    }));
    s16.push(field({
      id: 'preparer', label: 'Prepared / approved by', state: 'REQUIRED', type: 'text',
      value: val(S, 'preparer', 'Competent person (name)'),
      reason: 'A named competent person is accountable for the classification and label. The engine is a drafting aid, not the signatory.',
      source: 'User input', requiredIf: 'always', feeds: ['16']
    }));
    s16.push(field({
      id: 'revisionNote', label: 'Revision note / changes', state: 'CONFIRM', type: 'textarea',
      value: (String(v(S, 'revisionNote', '') || '').trim() ? S.fields.revisionNote : (function () {
        var h = (S.revisionHistory || [])[0];
        var rev = h && (h.rev || h.version);
        if (rev && h.change) return 'Rev. ' + rev + ' — ' + h.change;
        return (rev ? 'Rev. ' + rev + ' — ' : '') + 'Initial issue generated by the dynamic mixture engine. Review the composition, measured flash point, OEL edition and regional overlay before release.';
      })()),
      reason: 'A revision note is a competent-person confirmation. The engine cannot know what changed in the plant.',
      source: 'User input', derives: ['revision history'], feeds: ['16'], stale: S.stale
    }));
    s16.push(field({
      id: 'disclaimer', label: 'Disclaimer / limitations', state: 'AUTO', type: 'auto',
      value: 'This SDS was generated from the selected component data, the supplied measured or supplier-declared physical data and the regional overlay indicated above. It is a draft for competent-person review. The engine does not replace a laboratory determination, a DGSA, a poisons-centre opinion or the issuer\u2019s legal responsibility. Tier C component data are unverified.',
      reason: 'Fixed limitation text. It is printed on every clean export.',
      source: 'Fixed notice', derives: [], feeds: ['16']
    }));
    secs.push({ no: 16, title: D.sectionTitle(R, 16), fields: s16, autoNote: 'Full statement text, method and sign-off. The revision note is a confirmation, not an automatic claim.' });

    return secs;
  };

  /* ---------------- assemble ---------------- */
  D.buildSections = function (M) {
    if (!M.transport) M.transport = transport(M);
    var secs = D.part1(M).concat(D.part2(M));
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
    M.sections = secs;
    return secs;
  };

  /* ---------------- DYN validation ---------------- */
  D.validate = function (M) {
    var secs = M.sections || D.buildSections(M);
    var S = M.S, R = M.region;
    function fld(no, id) {
      var s = secs.filter(function (x) { return x.no === no; })[0];
      return s ? s.fields.filter(function (f) { return f.id === id; })[0] : null;
    }
    function fv(no, id) { var f = fld(no, id); return f ? String(f.value == null ? '' : f.value) : ''; }
    function R2(id, status, evidence, remedy, section) {
      var meta = D.DYN.filter(function (x) { return x.id === id; })[0] || { title: id, short: '' };
      return { id: id, title: meta.title, status: status, evidence: evidence, remedy: remedy, section: section };
    }
    var rules = [];

    /* explicit required-field gate: active REQUIRED / CONDITIONAL fields with no value */
    var missingFields = [];
    secs.forEach(function (s) {
      s.fields.forEach(function (f) {
        if (f.missing) missingFields.push({ no: s.no, label: f.label });
      });
    });
    rules.push({
      id: 'REQ', title: 'Required field missing',
      status: missingFields.length ? 'fail' : 'pass',
      evidence: missingFields.length
        ? missingFields.length + ' active required/conditional field' + (missingFields.length === 1 ? '' : 's') + ' empty: ' + missingFields.slice(0, 8).map(function (m) { return '§' + m.no + ' ' + m.label; }).join('; ') + (missingFields.length > 8 ? ' …' : '') + '.'
        : 'Every active required/conditional field has a value.',
      remedy: missingFields.length ? 'Complete the listed fields. Both PDF exports stay blocked until they are filled.' : 'No action.',
      section: missingFields.length ? missingFields[0].no : 1
    });

    var sumBad = M.sum > 100.5 || (Math.abs(M.sum - 100) > 0.5 && !M.balanceKnown);
    rules.push(R2('DYN1', sumBad ? 'fail' : 'pass',
      'Σ = ' + D.fmt(M.sum, 2) + ' %; balance = ' + D.fmt(M.balance, 2) + ' %; nature = ' + S.balance + '.',
      sumBad ? (M.sum > 100.5 ? 'Normalise the composition (total exceeds 100.5 %).' : 'Declare the balance nature or normalise the composition.') : 'Within 100 ± 0.5 or a declared balance closes the gap.', 3));

    rules.push(R2('DYN2', (M.physical.required && M.physical.flash == null) ? 'fail' : 'pass',
      M.physical.required ? 'Flammable components present; measured flash point = ' + (M.physical.flash == null ? 'MISSING' : D.fmt(M.physical.flash, 1) + ' °C') + '.' : 'No flammable-liquid mixture requiring a measured flash point.',
      'Enter the measured mixture flash point and method in the control rail before export.', 9));

    var override = fv(1, 'classificationOverride') || (S.fields.classificationOverride || '');
    var ovReason = fv(2, 'overrideReason') || (S.fields.overrideReason || '');
    rules.push(R2('DYN3', (override && !ovReason) ? 'fail' : 'pass',
      override ? (ovReason ? 'Classification override recorded with a reason.' : 'Classification override present without a reason.') : 'Engine output is used without an override.',
      'Add an override reason or clear the override text.', 2));

    rules.push(R2('DYN4', 'pass', 'All AUTO boxes are rendered read-only; no silent edit is possible in this interface.', 'Do not introduce an editable path for an AUTO box.', 2));

    var stale = [];
    secs.forEach(function (s) { s.fields.forEach(function (f) { if (f.stale) stale.push('§' + s.no + ' ' + f.label); }); });
    rules.push(R2('DYN5', stale.length ? 'warn' : 'pass',
      stale.length ? 'Stale confirmations after an upstream change: ' + stale.slice(0, 4).join(', ') + (stale.length > 4 ? ' …' : '') : 'No stale downstream confirmation.',
      'Re-review the amber CONFIRM fields, or use "Accept all suggestions" after checking.', 2));

    var storageBad = M.storage.conflict || (!M.storage.ambientOK && !fv(7, 'controlledArrangement').trim());
    rules.push(R2('DYN6', storageBad ? 'fail' : 'pass',
      M.storage.conflict ? 'No common storage band: ' + M.storage.sentences[0] : (!M.storage.ambientOK ? 'Site ambient ' + S.ambientMin + '–' + S.ambientMax + ' °C is outside the band ' + D.fmt(M.storage.lo, 0) + '–' + D.fmt(M.storage.hi, 0) + ' °C.' : 'Site ambient is inside the derived band ' + D.fmt(M.storage.lo, 0) + '–' + D.fmt(M.storage.hi, 0) + ' °C.'),
      storageBad ? (M.storage.conflict ? 'Segregate incompatible components or change the composition.' : 'State the controlled storage arrangement in §7.2.') : 'No action.', 7));

    rules.push(R2('DYN7', M.packaging.ok ? 'pass' : 'fail',
      M.packaging.ok ? 'Packaging ' + M.packaging.material + ' has no seeded incompatibility.' : M.packaging.issues.map(function (x) { return x.text; }).join(' '),
      M.packaging.ok ? 'Confirm material compatibility with the packaging supplier.' : 'Select HDPE/glass or a compatible lined container.', 7));

    var pAll = M.pAll;
    var dust = S.form === 'powder' || S.form === 'solid';
    var formBad = dust ? pAll.indexOf('P261') >= 0 : pAll.indexOf('P260') >= 0;
    rules.push(R2('DYN8', formBad ? 'fail' : 'pass',
      formBad ? 'Physical-form P-code mismatch: ' + (dust ? 'P261 vapour wording on a powder.' : 'P260 dust wording on a liquid/paste.') : 'P-code wording matches the ' + S.form + ' form (' + (dust ? 'P260 dust instruction' : 'P261 mist/vapour instruction') + ').',
      'Use P260 for a powder and P261 for a liquid/paste; never mix them.', 2));

    var media = fv(5, 'media').toLowerCase();
    var waterBad = M.flags.waterReactive && /(use water|water spray|water fog|water jet)/.test(media) && !/(do not use water|water\s*[—–-]\s*do not)/.test(media);
    rules.push(R2('DYN9', waterBad ? 'fail' : 'pass',
      waterBad ? '§5.1 permits water while a component is water-reactive.' : (M.flags.waterReactive ? 'Water-reactive flag present; §5.1 says water is unsuitable.' : 'No water-reactive conflict detected.'),
      waterBad ? 'Remove water from the media; state "water — do not use".' : 'No action.', 5));

    var incompat = fv(10, 'incompatText').trim(), mirror = fv(10, 'incompatMirror').trim();
    var mirrorBad = incompat && !mirror;
    rules.push(R2('DYN10', mirrorBad ? 'fail' : 'pass',
      mirrorBad ? '§10.3 is populated but §10.5 is empty.' : '§10.3 and §10.5 mirror each other.',
      'Copy the incompatibility text into §10.5.', 10));

    var targetBad = M.hList.some(function (h) { return (h.code === 'H370' || h.code === 'H371') && !/\(.+\)/.test(h.text); });
    rules.push(R2('DYN11', targetBad ? 'fail' : 'pass',
      targetBad ? 'H370/H371 printed without target organs.' : 'H370/H371 name the target organs, or are not present.',
      'Name the target organ from the component SCL data.', 2));

    var tech = fv(14, 'technicalNames').trim();
    var transBad = (M.transport.nos && !tech) || (M.transport.needConfirm && !S.fields.specificConfirm);
    rules.push(R2('DYN12', transBad ? 'fail' : 'pass',
      M.transport.nos ? ('N.O.S. entry; technical names ' + (tech ? 'present: ' + tech : 'MISSING') + '.') : (M.transport.needConfirm ? 'Specific entry suggested; ' + (S.fields.specificConfirm ? 'confirmed.' : 'not confirmed.') : 'No N.O.S. or unconfirmed specific entry.'),
      transBad ? 'Print the technical names or confirm the specific entry.' : 'Confirm the entry against the current modal regulations.', 14));

    var oel = fv(8, 'oelTable').trim();
    rules.push(R2('DYN13', (M.hazards.length && !oel) ? 'fail' : 'pass',
      oel ? '§8.1 contains component OEL data / non-statutory notation.' : '§8.1 is empty for a hazardous mixture.',
      'Populate the OEL table or state NON-STATUTORY explicitly.', 8));

    var oelAuth = fv(8, 'oelAuthority');
    var authBad = oelAuth && !(/authority|OSHA|ACGIH|EH40|TRGS|INSST|IOELV|IS 17889|provincial|NIOSH/i.test(oelAuth) && /20\d\d/.test(oelAuth));
    rules.push(R2('DYN14', authBad ? 'fail' : 'pass',
      authBad ? 'OEL is presented without a recognisable authority + edition/date.' : 'OEL authority and edition/date are present: ' + oelAuth.slice(0, 120) + '.',
      'Add the authority, edition and access date.', 8));

    var ateBand = ateInBand(M);
    var woe = fv(11, 'woe').trim();
    rules.push(R2('DYN15', (ateBand && !woe) ? 'fail' : 'pass',
      ateBand ? ('A calculated ATE sits inside a category band but the mixture is not classified; weight-of-evidence ' + (woe ? 'recorded.' : 'justification MISSING.')) : 'No calculated ATE sits inside a category band while unclassified.',
      ateBand ? 'Supply the weight-of-evidence justification in §11.2 or classify at the calculated category.' : 'No action.', 11));

    rules.push(R2('DYN16', M.tierC.some(function (c) { return !c.confirmed; }) ? 'fail' : 'pass',
      M.tierC.length ? 'Tier C components: ' + M.tierC.map(function (c) { return c.name + (c.confirmed ? ' (confirmed)' : ' (unconfirmed)'); }).join(', ') : 'No Tier C component selected.',
      'Confirm the user-supplied component data with the button below, on its composition row, or in the Library view; or replace it with a verified record.', 3));

    rules.push(R2('DYN17', (S.productType === 'substance' && M.euh.indexOf('EUH210') >= 0) ? 'warn' : 'pass',
      S.productType === 'substance' && M.euh.indexOf('EUH210') >= 0 ? 'EUH210 (mixture-only statement) is present on a substance.' : 'EUH210 is not applied to a substance.',
      'Remove EUH210 from a substance label; it is a mixture statement.', 2));

    var rationale = fv(2, 'labelRationale').trim();
    rules.push(R2('DYN18', (M.pAll.length > 6 && !rationale) ? 'warn' : 'pass',
      M.pAll.length > 6 ? ('Derived P set has ' + M.pAll.length + ' statements; rationale ' + (rationale ? 'recorded.' : 'MISSING.')) : 'Derived P set is within the six-statement prudence rule.',
      'Record the label-selection rationale or use the default rule.', 2));

    var na = fv(9, 'naProperties');
    rules.push(R2('DYN19', /no data/i.test(na) && /not applicable/i.test(na) && !/not applicable/i.test(na.split(/no data/i)[0]) ? 'warn' : 'pass',
      /not applicable/i.test(na) ? 'Physically impossible properties are labelled "not applicable", not "no data".' : 'Review the "no data" / "not applicable" distinction in §9.',
      'Replace "no data" with "not applicable" for a property the form cannot have.', 9));

    var pairBad = false;
    if (M.pairs.length) {
      pairBad = !incompat || !mirror || M.pairs.some(function (p) { return incompat.indexOf(p.a) < 0 || incompat.indexOf(p.b) < 0; });
    }
    rules.push(R2('DYN20', pairBad ? 'fail' : 'pass',
      M.pairs.length ? (pairBad ? 'A Gate A finding is missing from the §10 text.' : 'Every Gate A finding is written into §10.3 and §10.5.') : 'No Gate A fixed-matrix finding for the selected components.',
      pairBad ? 'Restore the missing Gate A finding(s) to §10.3 and §10.5.' : 'No action.', 10));

    /* Part 5 validity gate: single authoring/export precondition */
    var validity = M.validity || null;
    var vExp = D.validityExportAllowed ? D.validityExportAllowed(M) : { allowed: false, reason: 'Validity gate not available.' };
    var vMissing = validity ? (validity.missing || []).map(function (m) { return (m.label || m.code || 'missing data'); }) : ['validity gate'];
    var vBlocked = validity ? (validity.blocking || []).slice(0, 3).map(function (f) { return f.ruleId + ' ' + f.title; }).join('; ') : '';
    rules.push(R2('DYN21', vExp.allowed ? 'pass' : 'fail',
      validity
        ? 'Validity gate ' + validity.label + '. ' + validity.summary + (vExp.allowed ? ' Authoring/export allowed.' : ' ' + vExp.reason) +
          (vBlocked ? ' Blocking findings: ' + vBlocked + '.' : '') + (vMissing.length ? ' Missing inputs: ' + vMissing.slice(0, 5).join('; ') + '.' : '')
        : 'No validity record was computed; authoring and export are blocked.',
      vExp.allowed ? 'Follow the controls and measurements recorded in the five-gate panel.' : 'Resolve the blocking finding or complete the named mandatory inputs; the gate cannot be bypassed.', 10));

    var bex = (M.blend && M.blend.exception) || S.blendException || {};
    var exAny = !!(String(bex.protocol || '').trim() || String(bex.reason || '').trim() || String(bex.controls || '').trim() || bex.confirmed);
    rules.push(R2('DYN22', (exAny && !vExp.allowed) ? 'fail' : (exAny ? 'warn' : 'pass'),
      exAny
        ? 'An exceptional blend protocol is recorded (' + (bex.protocol || 'no reference') + '), but it cannot override the validity gate. Current verdict: ' + (validity ? validity.label : 'none') + '; export allowed: ' + vExp.allowed + '.'
        : 'No exceptional protocol is claimed. The validity gate is the only route to authoring.',
      (exAny && !vExp.allowed) ? 'Remove the override claim and resolve the validity findings; a protocol cannot convert BLOCKED or UNDETERMINED into authorable.' : ((exAny) ? 'Confirm that the protocol is part of the controls, not a substitute for a valid gate verdict.' : 'No action.'), 10));

    /* Part 5 validation of the gate itself (VG1-VG15). */
    if (typeof D.gateValidate === 'function') {
      D.gateValidate(M).forEach(function (r) { rules.push(r); });
    }

    var fails = rules.filter(function (r) { return r.status === 'fail'; });
    var warns = rules.filter(function (r) { return r.status === 'warn'; });
    var acks = S.acks || {};
    rules.forEach(function (r) { r.ack = r.status === 'warn' ? (acks[r.id] || null) : null; });
    var unacked = warns.filter(function (r) { return !r.ack; });
    var out = {
      rules: rules,
      fails: fails.length,
      warns: warns.length,
      missing: missingFields.length,
      unacked: unacked.length,
      blocking: fails.length + missingFields.length + unacked.length,
      passes: rules.filter(function (r) { return r.status === 'pass'; }).length,
      exportable: fails.length === 0 && missingFields.length === 0 && unacked.length === 0
    };
    M.validation = out;
    return out;
  };

  /* ---------------- acceptance fixtures ---------------- */
  function testState(comps, opts) {
    var st = D.defaultState();
    st.started = true;
    st.components = comps;
    st.region = (opts && opts.region) || 'global';
    st.productType = 'mixture';
    st.form = (opts && opts.form) || 'liquid';
    st.flash = opts && Object.prototype.hasOwnProperty.call(opts, 'flash') ? opts.flash : -18;
    st.flashMethod = 'closed cup (ASTM D56)';
    st.balance = (opts && opts.balance) || 'unknown';
    st.fields = st.fields || {};
    /* Fixtures are complete authoring scenarios with a named signatory, so
       TOKEN-01 sign-off substance rules do not fire on classification tests. */
    if (!st.fields.preparer || /^competent person(\s*\(name\))?$/i.test(String(st.fields.preparer).trim())) st.fields.preparer = 'A. Reviewer';
    if (opts && opts.fields) Object.keys(opts.fields).forEach(function (k) { st.fields[k] = opts.fields[k]; });
    st.flashFor = D.compSignature(st);
    return st;
  }
  function hasAll(arr, list) { return list.every(function (x) { return arr.indexOf(x) >= 0; }); }
  function hasNone(arr, list) { return list.every(function (x) { return arr.indexOf(x) < 0; }); }
  function hasHCode(m, code) {
    return m.hCodes.some(function (x) { return String(x).split('+').indexOf(code) >= 0; });
  }

  D.fixtures = {
    ae: function () { return testState([{ id: 'acetone', pct: 70, mode: 'exact' }, { id: 'ethanol', pct: 30, mode: 'exact' }], { flash: -18 }); },
    aem: function () { return testState([{ id: 'acetone', pct: 60, mode: 'exact' }, { id: 'ethanol', pct: 38, mode: 'exact' }, { id: 'methanol', pct: 2, mode: 'exact' }], { flash: -18 }); },
    h2o2: function (pct) { return testState([{ id: 'h2o2', pct: pct, mode: 'exact' }], { flash: '', balance: 'water', fields: { wasteCode: '16 09 03*' } }); },
    meoh: function (pct) { return testState([{ id: 'acetone', pct: 100 - pct, mode: 'exact' }, { id: 'methanol', pct: pct, mode: 'exact' }], { flash: -18 }); },
    blendPeroxideAcid: function () {
      var hcl = D.makeCustom({ name: 'Hydrochloric acid', formula: 'HCl', cas: '7647-01-0', form: 'liquid', classes: ['skinCorr1'], groups: ['acid'] });
      hcl.confirmed = true;
      var st = testState([{ id: 'h2o2', pct: 30, mode: 'exact' }, { id: hcl.id, pct: 10, mode: 'exact' }], { flash: '', balance: 'water' });
      st.custom = [hcl];
      return st;
    },
    blendPeroxideAcidBelow: function () {
      var hcl = D.makeCustom({ name: 'Hydrochloric acid', formula: 'HCl', cas: '7647-01-0', form: 'liquid', classes: ['skinCorr1'], groups: ['acid'] });
      hcl.confirmed = true;
      var st = testState([{ id: 'h2o2', pct: 2, mode: 'exact' }, { id: hcl.id, pct: 0.5, mode: 'exact' }], { flash: '', balance: 'water' });
      st.custom = [hcl];
      return st;
    },
    blendPeroxideAcetone: function () {
      return testState([{ id: 'h2o2', pct: 30, mode: 'exact' }, { id: 'acetone', pct: 20, mode: 'exact' }], { flash: '', balance: 'water' });
    },
    blendException: function () {
      var st = D.fixtures.blendPeroxideAcid();
      st.blendException = { protocol: 'HAZOP-2026-014', reason: 'Closed process, no alternative chemistry', controls: 'Closed reactor, chlorine detection, scrubbing, emergency plan', confirmed: true };
      return st;
    },
    unlisted: function () {
      var c = D.makeCustom({ name: 'Unlisted test substance', formula: 'Xx', cas: '000-00-0', form: 'liquid' });
      c.confirmed = true;
      var st = testState([{ id: 'acetone', pct: 80, mode: 'exact' }, { id: c.id, pct: 20, mode: 'exact' }], { flash: -18 });
      st.custom = [c];
      return st;
    }
  };

  D.runTests = function () {
    var out = [];
    function push(id, title, pass, detail) { out.push({ id: id, title: title, pass: pass, detail: detail }); }

    var ae = D.compute(D.fixtures.ae());
    var aeOk = hasAll(ae.hCodes, ['H225', 'H319', 'H336', 'EUH066']) && ae.hCodes.length === 4 && ae.signal === 'Danger' && ae.pictos.join(',') === 'GHS02,GHS07' && !ae.acute.any;
    push('ae', 'Acetone 70 / ethanol 30', aeOk, 'H: ' + ae.hCodes.join(', ') + ' · signal ' + ae.signal + ' · ' + ae.pictos.join(' + ') + ' · acute ' + (ae.acute.any ? 'calculated' : 'not classified'));

    var aem = D.compute(D.fixtures.aem());
    var oral = (aem.acute.routes.filter(function (r) { return r.route === 'oral'; })[0] || {}).ate;
    var vap = (aem.acute.routes.filter(function (r) { return r.route === 'vapour'; })[0] || {}).ate;
    var derm = (aem.acute.routes.filter(function (r) { return r.route === 'dermal'; })[0] || {}).ate;
    var aemOk = Math.abs(oral - 5005) < 30 && Math.abs(vap - 155) < 3 && Math.abs(derm - 15005) < 40 && hasNone(aem.hCodes, ['H370', 'H371']) && hasAll(aem.hCodes, ['H225', 'H319', 'H336', 'EUH066']);
    push('aem', 'Acetone 60 / ethanol 38 / methanol 2', aemOk, 'ATE oral ' + D.fmt(oral, 1) + ' · vapour ' + D.fmt(vap, 1) + ' · dermal ' + D.fmt(derm, 1) + ' · H: ' + aem.hCodes.join(', '));

    var h30 = D.compute(D.fixtures.h2o2(30));
    var h35 = D.compute(D.fixtures.h2o2(35));
    var h50 = D.compute(D.fixtures.h2o2(50));
    var h70 = D.compute(D.fixtures.h2o2(70));
    var hOk = hasAll(h30.hCodes, ['H318', 'H400']) && hasNone(h30.hCodes, ['H272', 'H314', 'H335']) &&
      h35.hCodes.indexOf('H335') >= 0 && h50.hCodes.indexOf('H272') >= 0 && h50.hCodes.indexOf('H314') >= 0 &&
      h70.hCodes.indexOf('H271') >= 0 && h70.hCodes.indexOf('H314') >= 0;
    push('h2o2', 'H₂O₂ SCL ladder', hOk,
      '30 %: ' + h30.hCodes.join(', ') + '\n35 %: ' + h35.hCodes.join(', ') + '\n50 %: ' + h50.hCodes.join(', ') + '\n70 %: ' + h70.hCodes.join(', '));

    var m3 = D.compute(D.fixtures.meoh(3)), m10 = D.compute(D.fixtures.meoh(10)), m16 = D.compute(D.fixtures.meoh(16)), m34 = D.compute(D.fixtures.meoh(34));
    var mOk = m3.hCodes.indexOf('H371') >= 0 && m10.hCodes.indexOf('H370') >= 0 && m10.pictos.indexOf('GHS08') >= 0 && hasHCode(m16, 'H332') && hasHCode(m34, 'H301');
    push('meoh', 'Methanol ladder in acetone', mOk,
      '3 %: ' + m3.hCodes.join(', ') + '\n10 %: ' + m10.hCodes.join(', ') + '\n16 %: ' + m16.hCodes.join(', ') + '\n34 %: ' + m34.hCodes.join(', '));

    var bpa = D.compute(D.fixtures.blendPeroxideAcid());
    var bpaRule = bpa.blend.prohibited.filter(function (f) { return f.ruleId === 'R26'; })[0];
    var bpaOk = bpa.validity.verdict === 'blocked' && !!bpaRule && bpaRule.aPct === 30 && bpaRule.bPct === 10 && !D.validityExportAllowed(bpa).allowed;
    push('blend-hcl', 'H₂O₂ 30 % + HCl 10 % is BLOCKED by R26', bpaOk,
      'Verdict ' + bpa.validity.label + ' · ' + bpa.blend.prohibited.map(function (f) { return f.ruleId + ' ' + f.a + ' ' + D.fmt(f.aPct, 2) + ' % / ' + f.b + ' ' + D.fmt(f.bPct, 2) + ' %'; }).join('; '));

    var bpb = D.compute(D.fixtures.blendPeroxideAcidBelow());
    var bpbOk = bpb.validity.verdict === 'blocked' && bpb.blend.prohibited.some(function (f) { return f.ruleId === 'R26'; });
    push('blend-hcl-below', 'H₂O₂ 2 % + HCl 0.5 % is still BLOCKED (no concentration threshold)', bpbOk,
      'Verdict ' + bpb.validity.label + ' · prohibited ' + bpb.blend.prohibited.length + ' · rule ' + (bpb.blend.prohibited[0] ? bpb.blend.prohibited[0].ruleId : 'none'));

    var bacet = D.compute(D.fixtures.blendPeroxideAcetone());
    var bacetOk = bacet.validity.verdict === 'blocked' && bacet.blend.prohibited.some(function (f) { return f.ruleId === 'R15'; });
    push('blend-acetone', 'H₂O₂ 30 % + acetone 20 % is BLOCKED by R15', bacetOk,
      'Verdict ' + bacet.validity.label + ' · ' + bacet.blend.prohibited.map(function (f) { return f.ruleId + ' ' + f.title; }).join('; '));

    var bex = D.compute(D.fixtures.blendException());
    var bexOk = bex.validity.verdict === 'blocked' && !D.validityExportAllowed(bex).allowed && bex.blend.exceptionComplete === false;
    push('blend-exception', 'Exceptional protocol cannot override a BLOCKED verdict', bexOk,
      'Verdict ' + bex.validity.label + ' · export ' + D.validityExportAllowed(bex).allowed + ' · protocol ' + (bex.blend.exception.protocol || '-'));

    var un = D.compute(D.fixtures.unlisted());
    var unV = D.validate(un);
    var un16 = unV.rules.filter(function (r) { return r.id === 'DYN16'; })[0];
    var unOk = unV.rules.length >= 38 && un16 && un16.status === 'pass' && un.validity.verdict === 'undetermined' && !D.validityExportAllowed(un).allowed && un.sections.length === 16;
    push('unlisted', 'An unlisted component without a reactive group stays UNDETERMINED (Tier C)', unOk,
      'Tier C ' + (un.comps[1] ? un.comps[1].c.tier : '?') + ' · DYN16 ' + (un16 ? un16.status : 'missing') + ' · verdict ' + un.validity.label + ' · rules ' + unV.rules.length + ' · sections ' + un.sections.length);

    var idAe = D.fixtures.ae();
    var idAeSug = D.applyIdentity(idAe, D.compute(idAe));
    var idAeOk = idAeSug.tradeName === 'Solvent blend AE-70/30' && idAeSug.productCode === 'AE-7030' &&
      idAeSug.recommendedUse.indexOf('Industrial solvent and degreasing use.') === 0;
    push('identity-ae', 'Section 1 identity follows the acetone / ethanol blend', idAeOk,
      'Name ' + idAeSug.tradeName + ' · code ' + idAeSug.productCode + ' · use ' + idAeSug.recommendedUse.slice(0, 48) + '…');

    var idH = D.fixtures.h2o2(30);
    var idHSug = D.applyIdentity(idH, D.compute(idH));
    var idHOk = idHSug.tradeName === 'Hydrogen peroxide 30 % aqueous solution' && idHSug.productCode === 'H2O2-30';
    push('identity-h2o2', 'Section 1 identity follows the hydrogen peroxide blend', idHOk,
      'Name ' + idHSug.tradeName + ' · code ' + idHSug.productCode);

    var idMove = D.fixtures.ae();
    D.applyIdentity(idMove, D.compute(idMove));
    idMove.components = [{ id: 'h2o2', pct: 30, lo: '', hi: '', mode: 'exact' }];
    idMove.balance = 'water'; idMove.flash = '';
    var idMoveSug = D.applyIdentity(idMove, D.compute(idMove));
    var idMoveOk = idMoveSug.tradeName === 'Hydrogen peroxide 30 % aqueous solution' && idMoveSug.productCode === 'H2O2-30';
    push('identity-follow', 'Section 1 identity updates when the blend changes', idMoveOk,
      'AE → ' + idMoveSug.tradeName + ' · code ' + idMoveSug.productCode);

    var idManual = D.fixtures.ae();
    D.applyIdentity(idManual, D.compute(idManual));
    idManual.identity.nameAuto = false;
    idManual.fields.tradeName = 'My brand solvent';
    idManual.components = [{ id: 'h2o2', pct: 30, lo: '', hi: '', mode: 'exact' }];
    idManual.balance = 'water'; idManual.flash = '';
    var idManualSug = D.applyIdentity(idManual, D.compute(idManual));
    var idManualOk = idManual.fields.tradeName === 'My brand solvent' && idManualSug.tradeName === 'Hydrogen peroxide 30 % aqueous solution';
    push('identity-manual', 'A manual trade name survives a composition change', idManualOk,
      'Name retained: ' + idManual.fields.tradeName + ' · suggestion ignored: ' + idManualSug.tradeName);

    var idEmpty = D.fixtures.ae();
    D.applyIdentity(idEmpty, D.compute(idEmpty));
    idEmpty.components = [];
    var idEmptySug = D.applyIdentity(idEmpty, D.compute(idEmpty));
    var idEmptyOk = idEmptySug.tradeName === 'Untitled mixture' && idEmptySug.productCode === 'NEW-MIX' &&
      idEmptySug.recommendedUse.indexOf('No components selected.') === 0;
    push('identity-empty', 'Clearing the blend resets Section 1 to an untitled identity', idEmptyOk,
      'Name ' + idEmptySug.tradeName + ' · code ' + idEmptySug.productCode);

    /* ACCURACY PATCH A1 acceptance bench (A1 x 8 regions + A2-A5). */
    if (typeof D.a1Acceptance === 'function') {
      D.a1Acceptance().forEach(function (t) { push(t.id, t.label, t.pass, t.detail); });
    }

    /* PART 5 acceptance tests 1-12 (VG-A1 ... VG-A12). */
    if (typeof D.gateAcceptance === 'function') {
      D.gateAcceptance().forEach(function (t) { push(t.id, t.title || t.label, t.pass, t.detail); });
    }

    return out;
  };
})();
