/* Dynamic SDS engine - section automation, part 1 (Sections 1-8). */
(function () {
  'use strict';
  var D = window.SDSD = window.SDSD || {};

  function v(S, id, def) {
    return Object.prototype.hasOwnProperty.call(S.fields, id) ? S.fields[id] : def;
  }
  function val(S, id, def) { var x = v(S, id, def); return x == null ? '' : x; }
  function field(o) {
    var active = o.active !== false;
    var value = o.value == null ? '' : o.value;
    var state = o.state || 'OPTIONAL';
    var missing = active && (state === 'REQUIRED' || state === 'CONDITIONAL') && o.requiresValue !== false && !String(value).trim();
    var stale = active && state === 'CONFIRM' && !!o.stale;
    return {
      id: o.id, label: o.label, state: state, active: active, value: value,
      reason: o.reason || '', source: o.source || '', derives: o.derives || [],
      feeds: o.feeds || [], type: o.type || 'auto', table: o.table || null, options: o.options || null,
      placeholder: o.placeholder || '', missing: missing, stale: stale,
      locked: state === 'AUTO', unit: o.unit || '', rows: o.rows || null,
      requiresValue: o.requiresValue !== false, note: o.note || '', bind: o.bind || null,
      cols: o.cols || null, requiredIf: o.requiredIf || '', autoKey: o.autoKey || '',
      prov: o.prov || null, tier: o.tier || '',
      hint: o.hint || (D.FIELD_HINTS && D.FIELD_HINTS[o.id]) || '',
      suggest: o.suggest || (D.FIELD_SUGGESTIONS && D.FIELD_SUGGESTIONS[o.id]) || null
    };
  }
  function faProvList(fa) {
    var out = [];
    Object.keys(fa.prov || {}).forEach(function (k) {
      (fa.prov[k] || []).forEach(function (p) {
        out.push({ route: k, source: p.source, locator: p.locator, tier: p.tier, date: p.date, kind: p.kind, rule: p.rule, formula: p.formula, ruleId: p.ruleId || '' });
      });
    });
    return out;
  }
  function compNames(M) { return M.comps.map(function (x) { return x.c.name; }); }
  function compList(M) { return M.comps.map(function (x) { return (D.strengthDisplay ? D.strengthDisplay(x.c) : x.c.name) + ' (' + D.pctLabel(x.row, M.region) + ')'; }).join('; ') || 'No components selected'; }
  function compTable(M) {
    if (!M.comps.length) return 'No components selected.';
    var lines = M.comps.map(function (x) {
      var c = x.c;
      return (D.strengthDisplay ? D.strengthDisplay(c) : c.name) + '  |  CAS ' + (c.cas || '—') + '  |  EC ' + (c.ec || '—') + '  |  Index ' + (c.index || '—') +
        '  |  ' + D.pctLabel(x.row, M.region) + '  |  Tier ' + c.tier;
    });
    var notes = (M.effectiveStrength || []).filter(function (e) { return e.note; }).map(function (e) { return e.note; });
    if (notes.length) lines.push('Solution strength: ' + notes.join(' '));
    if (Math.abs(M.balance) > 0.005) lines.push('Balance (' + M.S.balance + '): ' + D.fmt(M.balance, 2) + ' %');
    return lines.join('\n');
  }
  function hazardNames(M) { return M.hazards.map(function (h) { return h.label; }); }
  function hasKey(M, pre) { return M.hazards.some(function (h) { return h.key.indexOf(pre) === 0; }); }
  function firstAid(M) {
    var fa = M.firstAid || D.a1FirstAid(M);
    return fa.text;
  }
  function fireMedia(M) {
    var waterReactive = M.flags.waterReactive;
    var alcohol = M.comps.some(function (x) { return x.c.id === 'ethanol' || x.c.id === 'methanol' || x.c.id === 'ipa'; });
    var oxidiser = M.flags.oxidiser;
    if (waterReactive) return 'Water — do not use. Use alcohol-resistant foam, dry powder, CO₂ or sand only where compatible. Water can generate heat, gas or an explosive atmosphere.';
    if (oxidiser) return 'Water spray or fog in large quantities from a protected position. Do not use dry chemical, CO₂ or foam on an oxidiser fire where it may not cool the material. Prevent run-off from entering drains.';
    if (alcohol) return 'Alcohol-resistant foam, water spray or fog, dry powder, CO₂. Do not use a plain foam that is not alcohol-resistant on a large spill or fire.';
    if (M.flags.dust) return 'Water spray or fog, dry powder, CO₂, sand. Avoid generating dust clouds; do not use a jet of water directly on powder.';
    return 'Use an extinguishing media appropriate to the surrounding fire. Water spray, foam, dry powder or CO₂.';
  }
  function combustion(M) {
    var out = [];
    var organic = M.comps.some(function (x) { return /C\d|C\dH|CH\d/.test(x.c.formula || ''); });
    if (organic) out.push('Carbon oxides (CO, CO₂).');
    if (M.comps.some(function (x) { return /N/.test(x.c.formula || '') || x.c.id === 'melamine'; })) out.push('Nitrogen oxides (NOx).');
    if (M.comps.some(function (x) { return /S/.test(x.c.formula || ''); })) out.push('Sulfur oxides (SOx).');
    if (M.comps.some(function (x) { return x.c.id === 'naoh' || x.c.id === 'koh'; })) out.push('Sodium/potassium oxides; corrosive fumes.');
    if (M.comps.some(function (x) { return x.c.id === 'h2o2'; })) out.push('Oxygen (supports combustion); water vapour; irritating fumes.');
    if (!out.length) out.push('No specific combustion products identified for the selected components.');
    return out.join(' ') + ' Do not breathe smoke or fumes.';
  }
  function spill(M) {
    var solid = M.S.form === 'solid' || M.S.form === 'powder';
    var corr = hasKey(M, 'skinCorr1') || hasKey(M, 'metCorr1');
    return (solid
      ? 'Avoid generating dust. Wear the PPE specified in §8. Sweep or vacuum with a HEPA-equipped unit; do not dry-sweep a hazardous powder. Place in a labelled, closed container. Clean the area with a damp cloth.'
      : 'Stop the leak if safe to do so. Contain with inert absorbent (sand, earth, vermiculite) — not combustible material. Do not allow entry into drains, watercourses or soil.' +
        (corr ? ' Neutralise a small corrosive spill only with a compatible agent and trained personnel; otherwise contain and collect.' : '') +
        ' Collect into a labelled container for disposal under §13. Ventilate the area and use the PPE in §8.');
  }
  function ppeText(M) {
    var items = [];
    if (M.comps.length && M.comps.every(function (x) { return x.c.id === 'water'; })) {
      return 'Water: no special PPE beyond good industrial practice. Safety glasses for splash protection; gloves are not required for water itself. No respiratory protection is expected.';
    }
    var liquidForm = ['liquid', 'paste', 'aerosol'].indexOf(String((M.S && M.S.form) || 'liquid')) >= 0;
    M.comps.forEach(function (x) {
      if (!x.c.ppe) return;
      /* A dissolved dye or solid fragrance in a liquid paint does not create
         a dust exposure. Component records describe the pure substance; the
         mixture-level advice must follow the product form. */
      if (liquidForm && /dust/i.test(x.c.ppe)) return;
      items.push(x.c.name + ': ' + x.c.ppe);
    });
    var filter = M.flags.dust ? 'P2/P3 particulate filter' : (M.comps.some(function (x) { return x.c.form === 'liquid'; }) ? 'A-type organic-vapour / combined filter' : 'as determined by exposure assessment');
    items.push('Respiratory protection: ' + filter + ' when engineering controls are inadequate.');
    items.push('Eye protection: chemical splash goggles; face shield for corrosive or high-volume handling.');
    items.push('Gloves: select a glove with documented breakthrough time for the specific components; nitrile and butyl-rubber are typical candidates, not a guarantee.');
    return items.join('\n');
  }
  function engineering(M) {
    return 'Local exhaust ventilation at the point of use. Eye-wash and emergency shower within 10 seconds of the handling area. ' +
      (M.flags.dust ? 'Dust extraction and housekeeping to prevent accumulation; avoid compressed-air cleaning.' : '') +
      (M.flags.waterReactive ? ' Protect from water and humidity.' : '') +
      (M.flags.peroxideFormer ? ' Control temperature and record peroxide test dates.' : '');
  }
  function oelTable(M) {
    var region = M.region;
    var lines = M.comps.map(function (x) {
      var val = D.oelFor(x.c, region);
      return x.c.name + ' (' + D.pctLabel(x.row, region) + '): ' + val;
    });
    if (!lines.length) return 'No components selected.';
    if (M.comps.length && M.comps.every(function (x) { return x.c.id === 'water'; })) {
      lines.push('No OEL exists for water. This is Not applicable, not "No data available" - no limit exists to be looked up.');
    }
    var tierC = M.comps.filter(function (x) { return x.c.oelTier === 'C'; });
    if (tierC.length) {
      tierC.forEach(function (x) {
        var confirmed = !!(M.S && M.S.tierCConfirmed && M.S.tierCConfirmed[x.c.id]);
        lines.push('Tier C - ' + (confirmed ? 'user-confirmed' : 'quarantined') + ': ' + x.c.name + ' (CAS ' + x.c.cas + '), ' + D.oelFor(x.c, region) + '. ' +
          (confirmed
            ? 'The value remains a user-confirmed Tier C entry; verify it against the national authority source before an authoritative SDS export.'
            : 'Confirm against the national authority source before an authoritative SDS export.'));
      });
    }
    return lines.join('\n');
  }

  D.part1 = function (M) {
    var S = M.S, R = M.region, RM = M.regionMeta;
    var idn = D.suggestIdentity(S, M);
    var secs = [];
    var props = D.REGIONS[R];
    var eu = R === 'fr' || R === 'de' || R === 'es';
    var needsUfi = eu && S.productType === 'mixture';
    var langRequired = eu || R === 'ca';
    var hazardText = M.hazards.map(function (h) { return h.label + ' ' + h.h.join('+'); }).join('; ') || 'Not classified as hazardous under the selected regime.';

    /* ---------------- 1 ---------------- */
    var s1 = [];
    s1.push(field({
      id: 'tradeName', label: 'Trade name / product identifier', state: 'REQUIRED', type: 'text',
      value: val(S, 'tradeName', idn.tradeName), autoKey: 'nameAuto',
      reason: 'Proposed from the current components, percentages and roles. Edit it to set a commercial name; use Auto from blend to resume the derivation.',
      source: 'Blend identity engine', derives: ['§3 composition'], feeds: ['2', '3', '14', '16']
    }));
    s1.push(field({
      id: 'productCode', label: 'Product code / batch identifier', state: 'REQUIRED', type: 'text',
      value: val(S, 'productCode', idn.productCode), autoKey: 'codeAuto',
      reason: 'Proposed from the current component abbreviations and percentages. Edit it to use your own coding scheme; use Auto from blend to resume.',
      source: 'Blend identity engine', derives: ['§3 composition'], feeds: ['3', '16']
    }));
    s1.push(field({
      id: 'supplier', label: 'Supplier / manufacturer (legal entity, address, telephone)', state: 'REQUIRED', type: 'textarea',
      value: val(S, 'supplier', 'Example Formulations Ltd. — replace with your legal entity'),
      reason: 'The SDS must identify the legal entity responsible for placing the product on the market.',
      source: 'User input', feeds: ['16']
    }));
    s1.push(field({
      id: 'emergency', label: '24-hour emergency telephone', state: 'REQUIRED', type: 'text',
      value: val(S, 'emergency', RM.emergency),
      reason: 'Region-specific emergency route. ' + RM.label + ' requires a reachable 24-hour number; the default is a placeholder until confirmed.',
      source: RM.label + ' overlay', feeds: ['4', '6']
    }));
    s1.push(field({
      id: 'recommendedUse', label: 'Identified uses / recommended use', state: 'CONFIRM', type: 'textarea',
      value: v(S, 'recommendedUse', idn.recommendedUse), autoKey: 'useAuto',
      reason: 'Proposed from the current component roles and the REACH descriptors. A competent person must confirm the actual marketed use; edit it to set a manual use.',
      source: 'Blend identity engine + SU/PROC/PC/ERC controls', derives: ['§3 composition', 'use descriptors'], feeds: ['8', '15'], stale: S.stale
    }));
    s1.push(field({
      id: 'ufi', label: 'UFI (unique formula identifier)', state: 'CONDITIONAL', active: needsUfi, type: 'text',
      value: val(S, 'ufi', ''),
      reason: needsUfi ? 'Required for an EU mixture placed on the market. The engine cannot assign a UFI; obtain it from the PCN submission.' : 'Inactive: UFI is an EU mixture requirement. Current product type / region does not trigger it.',
      source: 'EU 2020/878 / PCN', requiredIf: 'Region is FR/DE/ES and product type is mixture', feeds: ['1', '15']
    }));
    s1.push(field({
      id: 'localLanguageRef', label: 'Local-language SDS / label reference', state: 'CONDITIONAL', active: langRequired, type: 'text',
      value: val(S, 'localLanguageRef', ''),
      reason: langRequired ? RM.label + ' requires the SDS and label in the local language. Enter the translation reference or state where it is attached.' : 'Inactive: no local-language obligation triggered.',
      source: RM.label + ' language overlay', requiredIf: 'Region requires a local language (FR/DE/ES/CA)', feeds: ['15', '16']
    }));
    secs.push({ no: 1, title: D.sectionTitle(R, 1), fields: s1, autoNote: 'Trade name, product code and identified use follow the current blend automatically. Edit any of them to switch that field to manual; use Auto from blend to resume.' });

    /* ---------------- 2 ---------------- */
    var s2 = [];
    s2.push(field({
      id: 'classification', label: 'Classification and label elements (engine output)', state: 'AUTO', type: 'auto',
      value: !M.hazards.length
        ? 'Signal word: none\nHazard classes: ' + D.A1_NA + ' - not classified; no hazard class is met\nH statements: ' + D.A1_NA + ' - none assigned\nPictograms: none\nLabel P statements: ' + D.A1_NA + ' - none assigned\nOther hazards (§2.3): PBT/vPvB/PMT/vPvM — no data (see §12.5); ED — out of schema for this region (no ED assessment printed)'
        : 'Signal word: ' + D.signalWord(R, M.signal) + '\nHazard classes: ' + hazardText + '\nH statements: ' + M.hList.map(function (h) { return h.code; }).join(', ') +
          '\nPictograms: ' + (M.pictos.join(', ') || 'none') + '\nLabel P statements: ' + (M.pLabel.join(', ') || 'none') +
          '\nOther hazards (§2.3): PBT/vPvB/PMT/vPvM — no data (see §12.5); ED — ' + (eu ? 'no data (see §12.6)' : 'out of schema for this region (no ED assessment printed)'),
      reason: !M.hazards.length
        ? 'Locked AUTO box. No hazard class is met: this is Not applicable (nothing to classify or label), not "No data available". No H/P code is invented.'
        : 'Locked AUTO box. Derived from composition, SCL bands, ATE and the measured physical data. It cannot be typed over; an override needs a recorded reason.',
      source: 'Classification engine', derives: ['§3 composition', 'SCL / ATE', 'measured flash point'], feeds: ['4', '5', '6', '7', '8', '9', '11', '12', '13', '14', '15', '16'],
      prov: !M.hazards.length
        ? [{ source: 'GHS/CLP criteria', locator: 'no hazard class met; not classified', tier: 'B', date: D.A1_ACCESSED, kind: 'GHS/CLP rule', rule: 'An empty classification set produces an empty label set.', formula: 'classification = empty => no pictogram, signal word, H or P code' }]
        : null
    }));
    s2.push(field({
      id: 'labelComponents', label: 'Label component names', state: 'CONFIRM', type: 'textarea',
      value: v(S, 'labelComponents', compList(M)),
      reason: 'The engine proposes the component names and concentrations. The issuer confirms which names appear on the label (trade-secret rules may limit disclosure).',
      source: 'Composition', derives: ['§3'], feeds: ['2'], stale: S.stale
    }));
    s2.push(field({
      id: 'labelP', label: 'Recommended label P statements', state: 'AUTO', type: 'auto',
      value: M.pLabel.map(function (p) { return p + ' — ' + (D.P_TEXT[p] || 'statement text not loaded'); }).join('\n') || 'None',
      reason: 'GHS prudence rule: prevention → response → storage → disposal. The label carries the safety-critical subset (P301+P310 is always paired with P331 when an aspiration hazard is present); the full derived set is printed below and in §16.',
      source: 'P-code union + priority rule', derives: ['classification'], feeds: ['2', '16']
    }));
    s2.push(field({
      id: 'labelRationale', label: 'Label-selection rationale', state: 'CONFIRM', type: 'textarea',
      value: val(S, 'labelRationale', M.labelRationale),
      reason: 'If more than six P statements are derived, a recorded rationale is needed (DYN18). Edit only if the selection rule is changed.',
      source: 'Prudence rule', derives: ['P-code union'], feeds: ['2'], stale: S.stale
    }));
    s2.push(field({
      id: 'blendFeasibility', label: 'Validity gate / authoring precondition', state: 'AUTO', type: 'auto',
      value: (M.validity ? M.validity.label + ' — ' + M.validity.summary : 'Validity gate not computed.'),
      reason: 'Derived from the five-gate validity check. BLOCKED or UNDETERMINED makes authoring and every PDF unreachable; an exceptional protocol cannot override it.',
      source: 'Validity gate (Part 5)', derives: ['§3 composition', '§7 storage', '§9 measured data'], feeds: ['2', '10', '16']
    }));
    s2.push(field({
      id: 'additionalEuh', label: 'Additional EUH statements (optional)', state: 'OPTIONAL', type: 'text',
      value: val(S, 'additionalEuh', ''),
      reason: 'Use only for a verified supplemental statement. EUH210 on a substance is flagged by DYN17.',
      source: 'User input', feeds: ['2', '16']
    }));
    s2.push(field({
      id: 'classificationOverride', label: 'Classification override text (optional)', state: 'OPTIONAL', type: 'textarea',
      value: val(S, 'classificationOverride', ''),
      reason: 'An override is allowed only with a logged reason. Without a reason it raises DYN3.',
      source: 'User input', feeds: ['2']
    }));
    s2.push(field({
      id: 'overrideReason', label: 'Override reason', state: 'CONDITIONAL', active: !!val(S, 'classificationOverride', ''), type: 'textarea',
      value: val(S, 'overrideReason', ''),
      reason: 'Required when the classification text is overridden. This is the audit trail.',
      source: 'User input', requiredIf: 'classification override is non-empty', feeds: ['2', '16']
    }));
    s2.push(field({
      id: 'reducedLabel', label: 'Reduced labelling variant', state: 'AUTO', type: 'auto',
      value: M.reducedLabel ? 'Reduced labelling applies (≤125 mL, EU). Label P subset limited to four statements; full set in §2.2.' : 'Not applicable: pack size / region does not meet the reduced-labelling condition.',
      reason: 'Computed from pack size and region. No manual switch is exposed.',
      source: 'Pack size + region', derives: ['pack size'], feeds: ['2']
    }));
    secs.push({ no: 2, title: D.sectionTitle(R, 2), fields: s2, autoNote: 'All classification, pictograms, signal word and H/P codes are derived live. Only the label component names and rationale are confirmable.' });

    /* ---------------- 3 ---------------- */
    var s3 = [];
    /* PART 6 STEP 1 — §3.1 substance composition / §3.2 mixture components.
       Exactly one of the two renders per mode; the other says not applicable. */
    var substanceMode = M.mode === 'substance';
    var subComp = substanceMode ? M.comps[0] : null;
    var subPub = subComp && D.PUBLISHED ? D.PUBLISHED[subComp.c.id] : null;
    var strengthOf = {};
    (M.effectiveStrength || []).forEach(function (e) { strengthOf[e.id] = e; });
    s3.push(field({
      id: 'substanceComposition', label: '§3.1 Substance composition', state: 'AUTO', type: 'auto',
      value: !substanceMode
        ? 'Not applicable — this product is a mixture. See §3.2 component list.'
        : (function () {
          var c = subComp.c;
          var st = strengthOf[c.id];
          var rows = [
            (st ? st.displayName : c.name) + ' — single chemical substance, ' + D.pctLabel(subComp.row, M.region) + ' of the product.',
            'CAS ' + (c.cas || '—') + ' · EC ' + (c.ec || '—') + ' · Index ' + (c.index || '—') + ' · Formula ' + (c.formula || '—'),
            'Tier ' + c.tier + ' — ' + (c.source || 'supplier record') + '.'
          ];
          if (subPub) {
            if (subPub.flash) rows.push('Flash point: ' + D.publishedText(subPub.flash) + ' (' + (subPub.flash.tier === 'A' ? 'Published / verified' : 'Public data — check it') + ').');
            if (subPub.bp) rows.push('Boiling behaviour: ' + subPub.bp.value + '.');
            if (subPub.density) rows.push('Density: ' + subPub.density.value + '.');
            if (subPub.bulk) rows.push('Bulk density: ' + subPub.bulk.value + '.');
            if (subPub.un) rows.push('Transport: ' + subPub.un.value + (subPub.pg && subPub.pg !== '—' ? ' · PG ' + subPub.pg : '') + '.');
          }
          if (st && st.note) rows.push(st.note);
          /* Audit P0 — a seeded solution's stabiliser is part of its §3.1
             identity (e.g. ammonium nitrate 0.006 % in hydrogen peroxide);
             it must not live only in the audit trace. */
          (c.stabilisers || []).forEach(function (sz) {
            rows.push('Stabiliser in the supplied solution: ' + sz.name + (sz.cas ? ' (CAS ' + sz.cas + ')' : '') + ' at ' + sz.pct + ' %' + (sz.role ? ' (' + sz.role + ')' : '') + '.');
          });
          return rows.join('\n');
        })(),
      reason: 'The substance identity block for a single-chemical product. Populated from the component record; a mixture renders this section as not applicable.',
      source: 'Component record / supplier SDS', derives: ['component picker'], feeds: ['2', '4', '9', '14']
    }));
    s3.push(field({
      id: 'mixtureComponents', label: '§3.2 Components of the mixture', state: 'AUTO', type: 'auto',
      value: substanceMode
        ? 'Not applicable — single substance.'
        : (M.comps.length
          ? M.comps.map(function (x) {
            var st = strengthOf[x.c.id];
            return (st ? st.displayName : x.c.name) + ' — ' + D.pctLabel(x.row, M.region) + (st && st.note ? ' · ' + st.note : '');
          }).join('\n')
          : 'No components selected.'),
      reason: 'Every component with its concentration and solution strength. A single-substance product renders this section as not applicable.',
      source: 'Composition engine', derives: ['component picker'], feeds: ['2', '8', '11', '12', '15']
    }));
    var compTableRows = M.comps.map(function (x) {
      var c = x.c;
      return [
        c.name,
        c.cas || '—',
        c.ec || '—',
        c.index || '—',
        D.pctLabel(x.row, M.region),
        x.supplierRange || '—',
        'Tier ' + c.tier
      ];
    });
    if (Math.abs(M.balance) > 0.005) {
      compTableRows.push([
        'Balance — ' + S.balance,
        '—', '—', '—',
        D.fmt(M.balance, 2) + ' %',
        'not declared by supplier — VERIFY',
        'user-declared formulation'
      ]);
    }
    var compTableSummary = compTableRows.length ? compTable(M) : 'No components selected.';
    s3.push(field({
      id: 'compositionTable', label: '§3.2 Components of the mixture', state: 'AUTO', type: 'table',
      value: compTableSummary,
      table: {
        headers: ['Component', 'CAS', 'EC', 'Index No.', 'Formulation %', 'Supplier range (SIAM §3.2)', 'Data Tier'],
        rows: compTableRows,
        widths: [38, 24, 22, 22, 26, 34, 18],
        note: (M.comps.length && M.comps.every(function (x) { return x.supplierRange; }))
          ? 'Supplier ranges are printed verbatim from SIAM SDS v3 §3.2 and are retained alongside the user-declared formulation percentages used for classification. The supplier declares no balance — the formulation balance above is user-declared and must be verified. Worst-case range arithmetic is in §16.'
          : 'Supplier §3.2 ranges are not ingested for this blend — formulation percentages only. Obtain the current supplier SDS and ingest its declared ranges (§16 gap register).'
      },
      reason: 'Computed from the selected components, concentration mode and worst-case upper bound. Trade-secret bands are region-gated.',
      source: 'Composition engine', derives: ['component picker'], feeds: ['2', '8', '11', '12', '15']
    }));
    s3.push(field({
      id: 'sumCheck', label: 'Σ composition check', state: 'AUTO', type: 'auto',
      value: 'Σ components = ' + D.fmt(M.sum, 2) + ' %; balance = ' + D.fmt(M.balance, 2) + ' %; balance nature = ' + S.balance + '. ' +
        (Math.abs(M.balance) <= 0.5 ? 'Within the 100 ± 0.5 tolerance.' : (M.balanceKnown ? 'Balance declared; normalise or confirm the balance statement.' : 'Outside tolerance with an unknown balance — DYN1 fails.')) +
        (S.balance === 'organic' && M.balance > 0.5 ? ' If this balance represents an undisclosed resin/binder, replace it with the real component before issue.' : ''),
      reason: 'Live arithmetic. The balance nature must close the gap; "unknown" blocks export while Σ is outside tolerance.',
      source: 'Composition engine', derives: ['organisms'], feeds: ['2', '3', '16']
    }));
    s3.push(field({
      id: 'balanceNature', label: 'Nature of the balance', state: 'REQUIRED', active: M.balance > 0.5, type: 'select',
      options: [['water', 'Water'], ['inert', 'Inert carrier'], ['organic', 'Non-hazardous organic'], ['unknown', 'Unknown — blocks export']],
      value: S.balance,
      reason: 'A gap in the composition must be accounted for. Unknown is not exportable; water is not automatically safe for a water-reactive component.',
      source: 'Composition control', requiredIf: 'balance > 0.5 %', feeds: ['3', '5', '7']
    }));
    s3.push(field({
      id: 'concentrationBasis', label: 'Concentration mode / worst-case basis', state: 'CONFIRM', type: 'textarea',
      value: v(S, 'concentrationBasis', 'Default mode: ' + S.concMode + '. Classification uses the upper bound of any range and the HCS 2024 prescribed band for a US trade secret.'),
      reason: 'Ranges classify at the worst case. Confirm that the printed range and the classification basis agree.',
      source: 'Concentration mode control', derives: ['concentration mode'], feeds: ['2', '3', '11'], stale: S.stale
    }));
    s3.push(field({
      id: 'tierNote', label: 'Provenance / tier note', state: 'AUTO', type: 'auto',
      value: M.tierC.length ? 'Tier C components present: ' + M.tierC.map(function (c) { return c.name; }).join(', ') + '. Derived results inherit Tier C and cannot export as authoritative until confirmed (DYN16).' : 'All selected components are Tier A or B. No unverified component is present.',
      reason: 'Tier C is user-supplied and unverified. The flag propagates to every derived section.',
      source: 'Component library', derives: ['component tier'], feeds: ['2', '16']
    }));
    s3.push(field({
      id: 'nanoNote', label: 'Nanoform characterisation', state: 'CONDITIONAL', active: S.nano === 'yes', type: 'textarea',
      value: val(S, 'nanoNote', ''),
      reason: 'When a nanoform is present, §3 and §9 need particle characterisation and the measurement method. EU nano obligations apply.',
      source: 'Nanoform control', requiredIf: 'nanoform = yes', feeds: ['3', '9', '15']
    }));
    secs.push({ no: 3, title: D.sectionTitle(R, 3), fields: s3, autoNote: 'The component table and Σ check are auto. Only the balance nature and concentration basis need a human.' });

    /* ---------------- 4 ---------------- */
    var s4 = [];
    var fa = M.firstAid || D.a1FirstAid(M);
    s4.push(field({
      id: 'firstAid', label: 'First-aid measures by route', state: 'AUTO', type: 'auto',
      value: fa.text,
      reason: 'Resolution order: supplier SDS §4 > ICSC > CAMEO / NIOSH / ATSDR > rule-derived from the own classification > "No data available". Worst-case precedence per route, never averaged; a lower tier never overwrites a higher tier. Region packs cannot replace clinical content.',
      source: 'Section 4 resolution order + component SDS / ICSC records',
      derives: ['§2 classification', 'substance records'], feeds: ['4', '16'],
      prov: faProvList(fa), tier: fa.a1 ? 'A' : 'A/B'
    }));
    s4.push(field({
      id: 'antidote', label: 'Specific antidote / treatment', state: 'CONDITIONAL', active: M.acute.any && M.acute.routes.some(function (r) { return r.cat && r.cat <= 3; }), type: 'textarea',
      value: val(S, 'antidote', ''),
      reason: 'Required when an Acute Tox. 1–3 classification is present. Only a poisons centre or physician can supply the specific treatment.',
      source: 'User input', requiredIf: 'Acute Tox. 1–3 present', feeds: ['4', '11']
    }));
    s4.push(field({
      id: 'eyeRinse', label: 'Eye rinse duration', state: 'CONDITIONAL', active: hasKey(M, 'skinCorr1') || hasKey(M, 'eyeDam1'), type: 'textarea',
      value: val(S, 'eyeRinse', 'Rinse eyes with water for at least 15 minutes, holding the eyelids open. Remove contact lenses if present and easy to do. Continue rinsing. Get immediate medical attention.'),
      reason: 'Required for Skin Corr. 1 / Eye Dam. 1. The 15-minute minimum is part of the first-aid instruction.',
      source: 'Classification', requiredIf: 'Skin Corr. 1 or Eye Dam. 1 present', feeds: ['4']
    }));
    s4.push(field({
      id: 'physicianNote', label: 'Note to physician', state: 'CONFIRM', type: 'textarea',
      value: v(S, 'physicianNote', 'Treat symptomatically. Show this SDS to the treating physician. ' + (hasKey(M, 'stotSe1') ? 'Methanol exposure may cause metabolic acidosis and visual damage; consider fomepizole/ethanol therapy only under specialist advice.' : 'No specific antidote is established for this blend.')),
      reason: 'The engine proposes a symptom note; a competent person or physician confirms it.',
      source: 'Hazard profile', derives: ['§2', '§11'], feeds: ['4'], stale: S.stale
    }));
    secs.push({ no: 4, title: D.sectionTitle(R, 4), fields: s4, autoNote: 'First aid is merged automatically. Antidote and 15-minute rinse become blocking when the trigger fires.' });

    /* ---------------- 5 ---------------- */
    var s5 = [];
    s5.push(field({
      id: 'media', label: 'Suitable extinguishing media / water suitability', state: 'CONFIRM', type: 'textarea',
      value: v(S, 'media', fireMedia(M)),
      reason: 'Media union from the selected components. Water-reactive components force "water — do not use". Alcohol components force alcohol-resistant foam. DYN9 checks the wording.',
      source: 'Component flags + classification', derives: ['water-reactive', 'alcohols', 'oxidiser'], feeds: ['5', '7', '10'], stale: S.stale
    }));
    s5.push(field({
      id: 'combustion', label: 'Hazardous combustion products', state: 'AUTO', type: 'auto',
      value: combustion(M),
      reason: 'Derived from the component formulae and elements. Do not invent products for an element that is not present.',
      source: 'Composition', derives: ['§3'], feeds: ['5', '11']
    }));
    s5.push(field({
      id: 'fireAdvice', label: 'Fire-fighting advice', state: 'AUTO', type: 'auto',
      value: 'Evacuate and fight the fire from a protected position. Cool containers with water spray. ' + (M.flags.oxidiser ? 'Oxidisers can re-ignite and intensify fire; do not use organic absorbents.' : 'Prevent run-off from entering drains.') + ' Wear self-contained breathing apparatus and full protective clothing.',
      reason: 'Derived from the hazard set and physical form; no user knowledge is required beyond the plant emergency plan.',
      source: 'Hazard engine', derives: ['§2'], feeds: ['5']
    }));
    secs.push({ no: 5, title: D.sectionTitle(R, 5), fields: s5, autoNote: 'Media is suggested from component flags. The water rule is safety-critical and is checked by DYN9.' });

    /* ---------------- 6 ---------------- */
    var s6 = [];
    s6.push(field({
      id: 'ppeSpill', label: 'Personal precautions / PPE for spill', state: 'AUTO', type: 'auto',
      value: ppeText(M),
      reason: 'PPE union from every component, with a physical-form filter class. The most protective glove and eye protection wins.',
      source: 'Component PPE + form', derives: ['§3', '§8'], feeds: ['6', '8']
    }));
    s6.push(field({
      id: 'spill', label: 'Spill and release procedure', state: 'AUTO', type: 'auto',
      value: spill(M),
      reason: 'Derived from physical form, corrosivity and environmental hazards.',
      source: 'Hazard engine', derives: ['form', '§2'], feeds: ['6', '13']
    }));
    s6.push(field({
      id: 'envPrecautions', label: 'Environmental precautions', state: 'CONDITIONAL', active: M.aquatic.triggered, type: 'textarea',
      value: val(S, 'envPrecautions', 'Prevent entry into drains, watercourses and soil. Contain the spill and collect run-off. Notify the environmental authority if a significant quantity reaches water.'),
      reason: 'Required when an Aquatic Acute 1 classification is present. The engine cannot write the site-specific notification route.',
      source: 'Classification', requiredIf: 'Aquatic Acute 1 present', feeds: ['6', '12', '13']
    }));
    s6.push(field({
      id: 'absorbent', label: 'Absorbent / neutralising agent', state: 'CONFIRM', type: 'textarea',
      value: v(S, 'absorbent', hasKey(M, 'skinCorr1') ? 'Inert absorbent (sand, earth, vermiculite). Neutralise only a small residue with a compatible acid and trained personnel; do not mix neutraliser into a large spill.' : 'Inert absorbent (sand, earth, vermiculite) or a compatible universal binder. Do not use combustible absorbent on an oxidiser.'),
      reason: 'A competent person confirms the site material and waste route.',
      source: 'Hazard profile', derives: ['§2', '§13'], feeds: ['6', '13'], stale: S.stale
    }));
    secs.push({ no: 6, title: D.sectionTitle(R, 6), fields: s6, autoNote: 'Spill and PPE merge automatically. Environmental precautions become blocking for Aquatic Acute 1.' });

    /* ---------------- 7 ---------------- */
    var s7 = [];
    s7.push(field({
      id: 'storageBand', label: 'Storage temperature band', state: 'AUTO', type: 'auto',
      value: M.storage.sentences.join('\n'),
      reason: 'Computed from every component\u2019s storeMin/storeMax, freeze point + margin and decomposition point − margin. The band is the intersection, not an average.',
      source: 'Component storage data', derives: ['§3', 'ambient range', 'storage regime'], feeds: ['7', '10', '14']
    }));
    s7.push(field({
      id: 'storageClass', label: 'Storage class / segregation', state: 'AUTO', type: 'auto',
      /* The seeded component storage classes are German TRGS 510 classes. They
         are authoritative only for a German SDS; every other country prints its
         own storage regime (Petroleum Rules/PESO, DSEAR, NFPA 30, NFC, ...).
         Printing TRGS 510 in an India SDS was a country-protocol inconsistency. */
      value: (R === 'de' && M.storage.classes.length ? M.storage.classes.join('; ') + '\n' : '') +
        (RM.storage || 'Store per the national flammable-liquid rules.') +
        (M.incompat.pairs.length ? '\nSegregate: ' + M.incompat.pairs.map(function (p) { return p.a + ' / ' + p.b; }).join('; ') + '.' : ''),
      reason: 'Derived from the selected region\u2019s storage regime and the fixed group × group validity matrix. TRGS 510 is printed for Germany only.',
      source: 'Region overlay + component data + R01-R26 matrix', derives: ['region', '§3', '§10'], feeds: ['7', '10']
    }));
    s7.push(field({
      id: 'incompatStorage', label: 'Incompatibilities / materials to avoid', state: 'AUTO', type: 'auto',
      value: v(S, 'incompatMirror', v(S, 'incompatText', M.incompat.text)) + (M.packaging.issues.length ? '\nPackaging: ' + M.packaging.issues.map(function (x) { return x.text; }).join(' ') : ''),
      reason: 'Mirrors §10.3 and packaging compatibility. An undeclared reactive group reads "no data", never "compatible".',
      source: 'Fixed group × group matrix', derives: ['§3', '§10'], feeds: ['7', '10']
    }));
    s7.push(field({
      id: 'controlledArrangement', label: 'Controlled storage arrangement', state: 'REQUIRED', active: !M.storage.ambientOK && !M.storage.conflict, type: 'textarea',
      value: val(S, 'controlledArrangement', ''),
      reason: 'The site ambient range is outside the derived band (or the band conflicts). State the actual controlled arrangement before export (DYN6).',
      source: 'User input', requiredIf: 'ambient outside band or band conflict', feeds: ['7', '10']
    }));
    s7.push(field({
      id: 'dateMarking', label: 'Peroxide date-marking and testing', state: 'CONDITIONAL', active: M.flags.peroxideFormer, type: 'textarea',
      value: val(S, 'dateMarking', 'Record the date of receipt and the date of opening. Test for peroxides before distillation or evaporation. Do not distil to dryness. Keep away from light and ignition sources.'),
      reason: 'Required when a peroxide-forming component is present (IPA or a user flag).',
      source: 'Component flags', requiredIf: 'peroxide former present', feeds: ['7', '10']
    }));
    s7.push(field({
      id: 'inhibitorControls', label: 'Inhibitor / polymerisation controls', state: 'CONDITIONAL', active: !!M.flags.inhibitor, type: 'textarea',
      value: val(S, 'inhibitorControls', 'Keep the inhibitor at the specified concentration' + (M.flags.inhibitorPpm ? ' (' + M.flags.inhibitorPpm + ' ppm)' : '') + '. Do not blanket with inert gas. Monitor temperature and exclude polymerisation initiators. Observe shelf life.'),
      reason: 'Required when an inhibitor is present or a polymerisable component is selected.',
      source: 'Component flags', requiredIf: 'inhibitor present', feeds: ['7', '10']
    }));
    s7.push(field({
      id: 'dustControls', label: 'Dust control measures', state: 'CONDITIONAL', active: M.flags.dust, type: 'textarea',
      value: val(S, 'dustControls', 'Use local exhaust ventilation and dust extraction. Prevent accumulation and avoid compressed-air cleaning. Bond and earth equipment. Use non-sparking tools in a dust cloud.'),
      reason: 'Required for a powder/solid form. The physical-form gate must never put a dust instruction on a liquid or paste.',
      source: 'Physical form', requiredIf: 'form is solid/powder', feeds: ['7', '8', '9']
    }));
    s7.push(field({
      id: 'specificUses', label: '§7.3 Specific end uses / use descriptors', state: 'REQUIRED', type: 'textarea',
      value: val(S, 'specificUses', ''),
      placeholder: 'Industrial/professional use only — name the process, application method and sector before release.',
      reason: 'The SDS must state the specific uses actually supported. The engine proposes a generic use in §1.2 but cannot know the marketed process; this field is mandatory and blocks the validity gate until completed.',
      source: 'User input / exposure scenario', requiredIf: 'always (Gate D)', feeds: ['1', '7', '8', '15']
    }));
    s7.push(field({
      id: 'packagingNote', label: 'Packaging material compatibility', state: 'AUTO', type: 'auto',
      value: 'Selected packaging: ' + M.packaging.material + '. ' + (M.packaging.ok ? 'No documented incompatibility in the seeded matrix. This is not a compatibility guarantee; verify with the supplier.' : 'INCOMPATIBLE: ' + M.packaging.issues.map(function (x) { return x.text; }).join(' ')),
      reason: 'Checked against component flags (no metal, no aluminium) and the packaging matrix. DYN7 blocks an incompatible choice.',
      source: 'Packaging + component flags', derives: ['packaging material'], feeds: ['7', '10', '13']
    }));
    secs.push({ no: 7, title: D.sectionTitle(R, 7), fields: s7, autoNote: 'The temperature band is arithmetic, not an adjective. A conflict or ambient excursion becomes a blocking required field.' });

    /* ---------------- 8 ---------------- */
    var s8 = [];
    var oelRows = M.comps.map(function (x) {
      var val = D.oelFor(x.c, R);
      var indiaOel = /verify|no Indian|NON-STATUTORY/i.test(val)
        ? val + ' [VERIFY — DGFASLI / State factory inspectorate]'
        : val;
      var euOel = x.supplierOel
        ? (x.supplierOel.value || '') + ' (' + (x.supplierOel.authority || 'supplier') + (x.supplierOel.year ? ' ' + x.supplierOel.year : '') + ')'
        : D.oelFor(x.c, 'eu');
      var dnel = x.supplierDnel && x.supplierDnel.length
        ? x.supplierDnel.map(function (d) { return d.route + ' ' + d.type + ': ' + d.value + ' ' + d.unit; }).join('; ')
        : (x.c.dnel ? String(x.c.dnel) : 'no data — VERIFY (REACH dossier)');
      var pnec = x.supplierPnec && x.supplierPnec.length
        ? x.supplierPnec.map(function (p) { return p.medium + ': ' + p.value + ' ' + p.unit; }).join('; ')
        : (x.c.pnec ? String(x.c.pnec) : 'no data — VERIFY (REACH dossier)');
      var status = x.supplierDnel && x.supplierDnel.length
        ? 'Supplier §8.1'
        : (x.c.oelTier === 'C' ? 'Tier C — confirm' : (/verify/i.test(val) ? 'VERIFY' : 'Loaded'));
      return [
        x.c.name,
        D.pctLabel(x.row, R),
        indiaOel,
        euOel,
        dnel,
        pnec,
        status
      ];
    });
    var oelTableSummary = oelTable(M);
    s8.push(field({
      id: 'oelTable', label: '§8.1 Component OEL table (region overlay)', state: 'AUTO', type: 'table',
      value: oelTableSummary,
      table: {
        headers: ['Component', 'Conc.', 'India OEL', 'EU IOELV / supplier OEL', 'DNEL (worker)', 'PNEC', 'Status'],
        rows: oelRows,
        widths: [28, 13, 36, 34, 30, 24, 15],
        note: 'DNEL/PNEC values are supplier §8.1 values where ingested; otherwise “no data — VERIFY” (REACH dossier) and never estimated. India has no statutory OEL in the seeded set — verify with DGFASLI / State factory inspectorate.'
      },
      reason: 'Per-component values from the selected region. Where the region publishes no statutory value, the text says NON-STATUTORY; it is never rendered as an authority. MEK OELs are Tier C and quarantined; water has no OEL and the table says Not applicable, not "No data".',
      source: RM.oelAuthority, derives: ['region', '§3'], feeds: ['8', '11', '15'],
      prov: M.comps.some(function (x) { return x.c.oelTier === 'C'; })
        ? [{ source: 'National OEL authority - ' + RM.oelAuthority, locator: 'MEK CAS 78-93-3; 200 ppm TWA / 300 ppm STEL', tier: 'C', date: 'not yet fetched', kind: 'national authority', rule: 'Tier C is quarantined until confirmed and cannot be exported as authoritative. MEK limits are never copied from acetone or 2-heptanone.', formula: 'OEL(MEK) != OEL(acetone) != OEL(2-heptanone)' }]
        : null
    }));
    s8.push(field({
      id: 'oelAuthority', label: 'OEL authority, edition and date', state: 'AUTO', type: 'auto',
      value: RM.oelAuthority + ' — ' + RM.oelEdition + ' (accessed ' + D.today() + ').',
      reason: 'DYN14 requires authority + edition + date before an OEL is presented as statutory.',
      source: 'Region overlay', derives: ['region'], feeds: ['8', '16']
    }));
    s8.push(field({
      id: 'engineeringControls', label: 'Engineering controls', state: 'CONFIRM', type: 'textarea',
      value: v(S, 'engineeringControls', engineering(M)),
      reason: 'A competent person confirms the plant controls. The engine proposes the minimum set; it cannot see the site.',
      source: 'Component flags + form', derives: ['§7', '§9'], feeds: ['8'], stale: S.stale
    }));
    s8.push(field({
      id: 'gloves', label: 'Glove / eye / body protection', state: 'AUTO', type: 'auto',
      value: ppeText(M),
      reason: 'Union of component PPE. A glove is only a candidate until breakthrough data for the actual mixture is available.',
      source: 'Component PPE', derives: ['§3', '§6'], feeds: ['8']
    }));
    /* PART 6 STEP 1 — single substance: supplier-published glove data applies.
       Mixture mode is unchanged: REQUIRED, manual, never auto-filled. */
    var subGlove = null;
    if (M.mode === 'substance' && typeof D.gateSubstanceConfirms === 'function') {
      subGlove = D.gateSubstanceConfirms(M).filter(function (cf) { return cf.id === 'gloveBreakthrough'; })[0] || null;
    }
    var allWaterGlove = (M.comps || []).length && (M.comps || []).every(function (x) { return x.c.id === 'water'; });
    s8.push(field({
      id: 'gloveBreakthrough', label: subGlove ? '§8.2 Glove breakthrough time' : '§8.2 Glove breakthrough time for this mixture',
      /* Audit P1 — water itself needs no glove breakthrough datum. */
      active: !allWaterGlove,
      state: subGlove ? 'CONFIRM' : 'REQUIRED', type: 'textarea',
      value: val(S, 'gloveBreakthrough', ''),
      placeholder: subGlove ? 'Adopt the published glove data or enter your own measured/verified record.' : 'Glove material, measured breakthrough time (min) and test standard — for this mixture, not a candidate list.',
      suggest: subGlove ? { label: 'Adopt published glove data', value: subGlove.published, tier: subGlove.tier, source: subGlove.source } : null,
      reason: allWaterGlove
        ? 'Not applicable — water itself requires no glove breakthrough datum. This is "not applicable", not missing data.'
        : subGlove
        ? 'Single substance — supplier-published glove data applies (' + subGlove.published + '; ' + (subGlove.tier === 'A' ? 'Published / verified' : 'Public data — check it') + '). Confirm it matches your glove and use conditions. Nothing exports until you confirm.'
        : 'The component PPE table only lists candidate glove materials. A breakthrough time for the actual mixture must be measured or obtained from the glove supplier; the engine must not auto-fill it. Gate D blocks authoring until this is recorded.',
      source: subGlove ? 'Supplier SDS §8.2 (published glove record)' : 'Measured permeation data / glove supplier',
      requiredIf: subGlove ? 'confirm before export (Gate D)' : 'always (Gate D)', feeds: ['8']
    }));
    var ppeRows = [
      ['Hand protection', 'Butyl-rubber / PVA gloves (candidates only — toluene degrades nitrile rapidly)', 'EN 374-1, EN 374-3, EN 420', 'Gloves'],
      ['Eye / face protection', 'Chemical splash goggles; face shield for corrosive or high-volume handling', 'EN 166, EN 167, EN 168', 'Goggles'],
      ['Body protection', 'Disposable chemical protective clothing', 'EN 13034, EN ISO 13982', 'Apron'],
      ['Respiratory protection', M.flags.dust ? 'P2/P3 particulate filter' : 'A-type organic-vapour / combined filter', 'EN 143 / EN 14387', 'Respirator']
    ];
    s8.push(field({
      id: 'ppeTable', label: '§8.4 Personal protective equipment (PPE) with pictograms', state: 'AUTO', type: 'table',
      value: '4 PPE groups — see table and pictogram strip.',
      table: {
        headers: ['Protection', 'PPE item', 'Standard', 'Pictogram'],
        rows: ppeRows,
        widths: [40, 60, 40, 34],
        note: 'Candidate glove materials from component records — not a validated selection for this mixture. Glove resistance cannot be calculated in advance; breakthrough must be confirmed by the glove supplier (SIAM §8.2). Pictogram strip follows the table in the PDF.'
      },
      reason: 'PPE selection table with relevant EN standards. Glove breakthrough time must be recorded separately in §8.2 — candidate materials are not a substitute for measured data.',
      source: 'Component PPE + EN standards', derives: ['§3', '§6'], feeds: ['8']
    }));
    s8.push(field({
      id: 'filterClass', label: 'Respiratory filter class', state: 'AUTO', type: 'auto',
      value: M.comps.length && M.comps.every(function (x) { return x.c.id === 'water'; })
        ? 'Not applicable - no respiratory protection is expected for water. If a mist is generated, use a mist-appropriate respirator selected by the exposure assessment.'
        : (M.flags.dust ? 'P2/P3 particulate filter for dust;' : 'A-type organic-vapour or combined ABEK filter for vapours;') + ' confirm with the exposure assessment and the manufacturer\u2019s selection guide.',
      reason: 'Derived from physical form and hazard class. A paste or liquid never receives a dust filter class by default. Water is not a vapour hazard.',
      source: 'Form + hazards', derives: ['form', '§2'], feeds: ['8']
    }));
    secs.push({ no: 8, title: D.sectionTitle(R, 8), fields: s8, autoNote: 'OELs and glove/filter suggestions are auto. Engineering controls are confirmed by the site competent person.' });

    return secs;
  };
})();
