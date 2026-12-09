/* Dynamic SDS engine - user interface controller.
   Plain script. Depends on window.SDSD (data, components, engine, sections). */
(function () {
  'use strict';
  var D = window.SDSD;
  if (!D) return;

  var S, M, V, TESTS = null;
  var picker = null, pickerBusy = false, toastTimer = null;
  var STORE = 'sdsd_dynamic_state_v2';
  var esc = D.util.esc, fmt = D.util.fmt, clone = D.util.clone;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function num(v) { if (v === '' || v == null) return null; var n = Number(v); return isFinite(n) ? n : null; }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function trunc(v, n) {
    var s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    return s.length > (n || 160) ? s.slice(0, (n || 160) - 1) + '…' : s;
  }

  /* ---------------- audit + toast ---------------- */
  function logAudit(action, data) {
    data = data || {};
    S.audit = S.audit || [];
    S.audit.unshift({
      at: new Date().toISOString(), action: action, section: data.section || null,
      field: data.field || null, before: trunc(data.before), after: trunc(data.after),
      note: data.note || ''
    });
    if (S.audit.length > 400) S.audit.length = 400;
  }
  function toast(msg, kind) {
    var el = $('#toast'); if (!el) return;
    el.textContent = msg;
    el.className = 'toast show' + (kind ? ' ' + kind : '');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast' + (kind ? ' ' + kind : ''); }, 3400);
  }

  /* ---------------- theme ---------------- */
  function syncThemeButton() {
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    var btn = $('#btnTheme');
    if (btn) {
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      btn.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    }
    var label = $('#btnThemeLabel');
    if (label) label.textContent = dark ? 'Light mode' : 'Dark mode';
  }
  function applyTheme(theme, opts) {
    opts = opts || {};
    var dark = theme === 'dark';
    if (dark) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    if (opts.persist !== false) {
      try { localStorage.setItem('sdsd_theme', dark ? 'dark' : 'light'); } catch (e) { /* private mode */ }
    }
    syncThemeButton();
    if (opts.announce) toast(dark ? 'Dark mode on' : 'Light mode on');
  }
  function toggleTheme() {
    applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', { announce: true });
  }

  /* ---------------- state ---------------- */
  function loadState() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return D.defaultState();
      var st = JSON.parse(raw);
      if (!st || !Array.isArray(st.components)) return D.defaultState();
      var legacyNoFlashFor = !Object.prototype.hasOwnProperty.call(st, 'flashFor');
      var base = D.defaultState();
      if (!st.fields || typeof st.fields !== 'object') st.fields = base.fields;
      if (!Array.isArray(st.custom)) st.custom = [];
      if (!st.identity || typeof st.identity !== 'object') st.identity = D.migrateIdentity(st);
      if (typeof st.identity.nameAuto !== 'boolean') st.identity.nameAuto = true;
      if (typeof st.identity.codeAuto !== 'boolean') st.identity.codeAuto = true;
      if (typeof st.identity.useAuto !== 'boolean') st.identity.useAuto = true;
      Object.keys(base).forEach(function (k) { if (!(k in st)) st[k] = base[k]; });
      if (!Array.isArray(st.audit)) st.audit = [];
      if (!st.acks || typeof st.acks !== 'object') st.acks = {};
      if (!st.tierCConfirmed || typeof st.tierCConfirmed !== 'object') st.tierCConfirmed = {};
      st.components.forEach(function (r) {
        if (!r.mode) r.mode = 'exact';
        if (r.pct == null) r.pct = 0;
      });
      /* A state saved before A1 has no composition signature. Adopt the
         current composition so the existing measured value stays valid;
         only a later composition change can make it stale. */
      if (legacyNoFlashFor || st.flashFor == null) st.flashFor = D.compSignature(st);
      return st;
    } catch (e) { return D.defaultState(); }
  }
  function saveState() {
    try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* private mode */ }
  }

  function applyConfirmState(m) {
    (m.sections || []).forEach(function (s) {
      s.fields.forEach(function (f) {
        if (f.state === 'CONFIRM') f.stale = !!S.stale && !S.confirmed[f.id];
        f.reviewed = f.state === 'CONFIRM' && !!S.confirmed[f.id] && !f.stale;
      });
      s.stale = s.fields.filter(function (f) { return f.stale; }).length;
      s.blocked = s.fields.some(function (f) { return f.missing; });
      s.status = s.blocked ? 'blocked' : (s.stale > 0 ? 'review' : 'ok');
    });
  }

  function recompute(opts) {
    opts = opts || {};
    if (opts.upstream) {
      S.stale = true;
      S.confirmed = {};
      S.acks = {};
      if (opts.control === 'components') {
        var bex = S.blendException;
        if (bex && (bex.protocol || bex.reason || bex.controls || bex.confirmed)) {
          S.blendException = { protocol: '', reason: '', controls: '', confirmed: false };
          logAudit('blend-exception', { field: 'exception', before: 'recorded', after: 'cleared — composition changed', note: 'Exceptional protocol invalidated by a composition change' });
        }
      }
      S.cascade = (S.cascade || 0) + (opts.impact || 1);
      S.impact = S.impact || {};
      if (opts.control) S.impact[opts.control] = (S.impact[opts.control] || 0) + 1;
      logAudit('upstream', { field: opts.control || 'composition', note: opts.note || 'Upstream change re-derived downstream fields' });
    }
    M = D.compute(S);
    D.applyIdentity(S, M);
    S.regionMeta = M.regionMeta;
    D.buildSections(M);
    applyConfirmState(M);
    V = D.validate(M);
    saveState();
    if (!opts.noRender) renderAll();
  }
  function bump(key, note) {
    S.lastChanged = key;
    recompute({ upstream: true, control: key, impact: D.IMPACT[key] || 1, note: note || ('Control changed: ' + key) });
  }

  /* ---------------- small render helpers ---------------- */
  function opts(list, val) {
    return list.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
    }).join('');
  }
  function chip(state, extra) {
    var cls = String(state).toLowerCase();
    var label = state === 'CONDITIONAL' ? 'REQUIRED IF…' : state;
    return '<span class="chip-state ' + cls + (extra ? ' ' + extra : '') + '">' + esc(label) + '</span>';
  }
  function impactBadge(key) {
    var n = D.IMPACT[key] || 1;
    return '<span class="impact' + (S.lastChanged === key ? ' hot' : '') + '" title="' + n + ' downstream fields re-derive when this control changes">+' + n + '</span>';
  }

  /* ---------------- control rail ---------------- */
  function ctrlSelect(key, label, list, sub) {
    return '<div class="ctrl"><label for="ctrl-' + key + '">' + esc(label) + ' ' + impactBadge(key) + '</label>' +
      '<select id="ctrl-' + key + '" data-ctrl="' + key + '">' + opts(list, S[key]) + '</select>' +
      (sub ? '<span class="sub">' + esc(sub) + '</span>' : '') + '</div>';
  }
  function ctrlNum(key, label, min, max, step, sub) {
    return '<div class="ctrl"><label for="ctrl-' + key + '">' + esc(label) + ' ' + impactBadge(key) + '</label>' +
      '<input id="ctrl-' + key + '" data-ctrl="' + key + '" type="number" min="' + min + '" max="' + max + '" step="' + step + '" value="' + esc(S[key] == null ? '' : S[key]) + '">' +
      (sub ? '<span class="sub">' + esc(sub) + '</span>' : '') + '</div>';
  }
  function renderRail() {
    var wrap = $('#railGroups'); if (!wrap) return;
    var regionList = D.REGION_ORDER.map(function (k) { return [k, D.REGIONS[k].label + ' — ' + D.REGIONS[k].lang]; });
    var html = '';

    html += '<div class="rail-group"><h4>Market and product</h4>';
    html += ctrlSelect('region', 'Region / regulatory regime', regionList, 'Swaps schema, language, legal basis, OEL authority, waste system and transport regime.');
    html += ctrlSelect('productType', 'Product type', [['mixture', 'Mixture'], ['substance', 'Substance']], 'Substance uses component physical data when exactly one component is present.');
    html += ctrlSelect('form', 'Physical form', [['liquid', 'Liquid'], ['paste', 'Paste'], ['powder', 'Powder'], ['solid', 'Solid'], ['gas', 'Gas'], ['aerosol', 'Aerosol']], 'Form gates the flash-point fields, P-code wording and dust controls.');
    html += '</div>';

    html += '<div class="rail-group"><h4>Composition basis</h4>';
    html += ctrlSelect('concMode', 'Concentration mode', [['exact', 'Exact %'], ['range', 'Range %'], ['trade', 'Trade secret']], 'Ranges classify at the upper bound. US trade secrets use the HCS 2024 prescribed bands.');
    html += ctrlSelect('balance', 'Nature of the balance', [['unknown', 'Unknown — blocks export'], ['water', 'Water'], ['inert', 'Inert carrier'], ['organic', 'Non-hazardous organic']], 'A gap in the percentage total must be declared.');
    html += '</div>';

    html += '<div class="rail-group"><h4>Use and packaging</h4>';
    html += ctrlSelect('user', 'Intended user', [['industrial', 'Industrial'], ['professional', 'Professional'], ['consumer', 'Consumer']], 'Consumer use adds EUH210 and P102 where applicable.');
    html += '<div class="ctrl"><label for="ctrl-packSize">Pack size ' + impactBadge('packSize') + '</label><div class="ctrl-row">' +
      '<input id="ctrl-packSize" data-ctrl="packSize" type="number" min="0" step="0.01" value="' + esc(S.packSize) + '">' +
      '<select data-ctrl="packUnit" aria-label="Pack unit">' + opts([['L', 'L'], ['kg', 'kg']], S.packUnit) + '</select></div>' +
      '<span class="sub">≤ 125 mL triggers the reduced-labelling path in FR/DE/ES.</span></div>';
    html += ctrlSelect('packaging', 'Packaging material', Object.keys(D.PACKAGING).map(function (k) { return [k, D.PACKAGING[k].label]; }), 'Checked against no-metal, no-aluminium and oxidiser constraints.');
    html += '</div>';

    html += '<div class="rail-group"><h4>Storage and environment</h4>';
    html += ctrlSelect('storageRegime', 'Storage regime', [['ambient', 'Ambient warehouse'], ['controlled', 'Controlled 15–25 °C'], ['cold', 'Cold room 2–8 °C'], ['warehouse', 'Unheated warehouse 5–30 °C']], 'Sets the site ambient range; the derived band is the component intersection.');
    html += '<div class="ctrl"><label>Site ambient range ' + impactBadge('ambient') + '</label><div class="two">' +
      '<input data-ctrl="ambientMin" type="number" step="0.1" aria-label="Ambient minimum °C" value="' + esc(S.ambientMin) + '">' +
      '<input data-ctrl="ambientMax" type="number" step="0.1" aria-label="Ambient maximum °C" value="' + esc(S.ambientMax) + '"></div>' +
      '<span class="sub">Minimum and maximum °C. An excursion becomes a required arrangement.</span></div>';
    html += '</div>';

    html += '<div class="rail-group"><h4>REACH descriptors</h4>';
    html += '<div class="ctrl"><label>Use / process / article / release ' + impactBadge('descriptors') + '</label><div class="two">' +
      '<select data-ctrl="su" aria-label="SU descriptor">' + opts([['SU3', 'SU3 Industrial'], ['SU22', 'SU22 Professional'], ['SU21', 'SU21 Consumer'], ['SU0', 'SU0 Other']], S.su) + '</select>' +
      '<select data-ctrl="proc" aria-label="PROC descriptor">' + opts([['PROC7', 'PROC7 Spray'], ['PROC8a', 'PROC8a Transfer'], ['PROC13', 'PROC13 Dipping'], ['PROC2', 'PROC2 Chemical production']], S.proc) + '</select>' +
      '<select data-ctrl="pc" aria-label="PC descriptor">' + opts([['PC35', 'PC35 Cleaning'], ['PC24', 'PC24 Lubricant'], ['PC20', 'PC20 Processing aid'], ['PC18', 'PC18 Ink']], S.pc) + '</select>' +
      '<select data-ctrl="erc" aria-label="ERC descriptor">' + opts([['ERC7', 'ERC7 Industrial use'], ['ERC8a', 'ERC8a Professional'], ['ERC4', 'ERC4 Consumer'], ['ERC2', 'ERC2 Formulation']], S.erc) + '</select>' +
      '</div><span class="sub">These seed §1 identified use and the §15 exposure-scenario screen.</span></div>';
    html += '</div>';

    html += '<div class="rail-group"><h4>Reactive flags</h4>';
    html += ctrlSelect('waterReactive', 'Water-reactive', [['unknown', 'Unknown'], ['no', 'No'], ['yes', 'Yes — water unsuitable']], 'Yes forces “water — do not use” in §5 and is checked by DYN9.');
    html += ctrlSelect('peroxide', 'Peroxide former', [['unknown', 'Unknown'], ['no', 'No'], ['yes', 'Yes']], 'Yes adds date-marking and testing controls in §7.');
    html += '<div class="ctrl"><label for="ctrl-inhibitor">Inhibitor ' + impactBadge('inhibitor') + '</label><div class="ctrl-row">' +
      '<select id="ctrl-inhibitor" data-ctrl="inhibitor">' + opts([['none', 'None'], ['MEHQ', 'MEHQ'], ['hydroquinone', 'Hydroquinone'], ['other', 'Other']], S.inhibitor) + '</select>' +
      '<input data-ctrl="inhibitorPpm" type="number" min="0" step="1" placeholder="ppm" aria-label="Inhibitor ppm" value="' + esc(S.inhibitorPpm) + '"></div>' +
      '<span class="sub">Polymerisable components need inhibitor and temperature controls.</span></div>';
    html += ctrlSelect('nano', 'Nanoform present', [['no', 'No'], ['yes', 'Yes']], 'Yes activates nanoform characterisation in §3, §9 and §15.');
    html += '</div>';

    html += '<div class="rail-group"><h4>Waste and transport</h4>';
    html += ctrlSelect('wasteRoute', 'Waste route', [['reclaim', 'Recover / regenerate'], ['incinerate', 'Incinerate with energy recovery'], ['landfill', 'Licensed contractor / landfill']], 'The route wording in §13 follows this choice.');
    html += ctrlSelect('transportMode', 'Transport mode', Object.keys(D.TRANSPORT).map(function (k) { return [k, D.TRANSPORT[k].label]; }), 'Swaps the §14 modal columns and packing instructions.');
    html += '</div>';

    html += '<div class="rail-group"><h4>Physical data</h4>';
    html += '<div class="ctrl"><label for="ctrl-flash">Measured flash point and initial boiling point ' + impactBadge('flash') + '</label><div class="two">' +
      '<input id="ctrl-flash" data-ctrl="flash" type="number" step="0.1" placeholder="Flash point °C" aria-label="Measured mixture flash point °C" value="' + esc(S.flash == null ? '' : S.flash) + '">' +
      '<select data-ctrl="flashMethod" aria-label="Flash-point method">' + opts([['closed cup (ASTM D56)', 'Closed cup D56'], ['closed cup (ASTM D93)', 'Closed cup D93'], ['open cup (ASTM D1310)', 'Open cup D1310'], ['other — state in §9', 'Other']], S.flashMethod) + '</select></div>' +
      '<div class="ctrl-row" style="margin-top:4px"><input id="ctrl-mixtureBp" data-ctrl="mixtureBp" type="number" step="0.1" placeholder="Initial boiling point °C (optional)" aria-label="Measured initial boiling point °C" value="' + esc(S.mixtureBp == null ? '' : S.mixtureBp) + '"></div>' +
      '<span class="sub">Measured product data only. Component flash points are not averaged. Blank flash point blocks export while a flammable component is present; the boiling point separates Category 1 from Category 2.</span></div>';
    html += '</div>';

    html += '<div class="rail-group"><h4>Data confidence</h4>';
    html += ctrlSelect('dataConfidence', 'Overall data confidence', [['A', 'A — supplier SDS / harmonised'], ['B', 'B — established public data'], ['C', 'C — user-supplied, unverified']], 'Tier C components always downgrade the derived record until confirmed.');
    html += '</div>';

    wrap.innerHTML = html;
    var tier = $('#railTier');
    if (tier) tier.textContent = 'A ' + M.tierCounts.A + ' · B ' + M.tierCounts.B + ' · C ' + M.tierCounts.C;
  }

  /* ---------------- composer ---------------- */
  function rowHtml(x, i) {
    var c = x.c, row = x.row, mode = row.mode || 'exact';
    var pct = mode === 'exact' ? (num(row.pct) || 0) : (num(row.hi) != null ? num(row.hi) : (num(row.pct) || 0));
    var extra = '';
    if (mode !== 'exact') {
      var band = D.tsBand(pct);
      extra = '<div class="range-extra"><span>Range:</span>' +
        '<input type="number" min="0" max="100" step="0.01" data-row="' + i + '" data-part="lo" value="' + esc(row.lo == null ? '' : row.lo) + '" aria-label="Lower % for ' + esc(c.name) + '">' +
        '<span>–</span>' +
        '<input type="number" min="0" max="100" step="0.01" data-row="' + i + '" data-part="hi" value="' + esc(row.hi == null ? '' : row.hi) + '" aria-label="Upper % for ' + esc(c.name) + '">' +
        '<span>% upper bound classifies</span>' +
        (S.region === 'us' && mode === 'trade' ? '<span class="pill">HCS 2024 band ' + fmt(band[0], 1) + '–' + fmt(band[1], 0) + ' %</span>' : '') +
        '</div>';
    }
    return '<div class="comp-row" data-comp="' + i + '">' +
      '<div class="comp-id"><b title="' + esc(c.name) + '">' + esc(c.name) + (c.tier === 'C' ? ' <span class="tier-c">[C]</span>' : '') + '</b>' +
      '<span>' + (c.cas ? 'CAS ' + esc(c.cas) : 'no CAS') + ' · ' + esc(c.form) + ' · Tier ' + esc(c.tier) + '</span>' +
      (c.custom && !c.confirmed ? '<button class="btn-ghost btn-xs confirm-inline" type="button" data-confirmcomp="' + esc(c.id) + '">Confirm Tier C</button>' : '') +
      (c.custom && c.confirmed ? '<span class="pill ok confirm-inline">confirmed</span>' : '') +
      '</div>' +
      '<div class="pct-box"><input type="number" min="0" max="100" step="0.01" data-row="' + i + '" data-part="pct" value="' + esc(pct) + '" aria-label="Percentage for ' + esc(c.name) + '"><span>%</span></div>' +
      '<div class="range-cell"><input type="range" min="0" max="100" step="0.1" data-row="' + i + '" data-part="slider" value="' + esc(pct) + '" aria-label="Slider for ' + esc(c.name) + '"></div>' +
      '<select class="comp-mode" data-row="' + i + '" data-part="mode" aria-label="Concentration mode for ' + esc(c.name) + '">' +
      opts([['exact', 'Exact %'], ['range', 'Range %'], ['trade', 'Trade secret']], mode) + '</select>' +
      '<button class="icon-btn rm-cell" data-remove="' + i + '" type="button" title="Remove ' + esc(c.name) + '" aria-label="Remove ' + esc(c.name) + '">×</button>' +
      extra + '</div>';
  }
  function sumMarkup() {
    var sum = M.sum, bal = M.balance;
    var cls = sum > 100.5 ? 'bad' : (Math.abs(sum - 100) > 0.5 ? 'warn' : 'ok');
    var width = clamp(sum, 0, 100);
    var side = 'Balance ' + fmt(bal, 2) + ' % · ' + (S.balance === 'unknown' ? 'unknown (blocks export while outside tolerance)' : S.balance);
    return { cls: cls, width: width, side: side };
  }
  function paintSum() {
    var box = $('#sumValue'); if (!box) return;
    var sm = sumMarkup();
    box.textContent = fmt(M.sum, 2) + ' %';
    box.className = 'sum-num ' + sm.cls;
    var fill = $('#sumFill'); if (fill) { fill.style.width = sm.width + '%'; fill.className = 'sum-fill' + (M.sum > 100.5 ? ' over' : ''); }
    var side = $('#sumSide'); if (side) side.textContent = sm.side;
  }
  /* ---------------- blend feasibility panel ---------------- */
  function blendMeta() {
    var b = M.blend || { verdict: 'standard', prohibited: [], conditional: [], info: [], summary: '' };
    if (b.verdict === 'prohibited') return { kind: 'prohibited', cls: 'bad', label: 'NOT POSSIBLE', text: b.summary };
    if (b.verdict === 'exceptional') return { kind: 'exceptional', cls: 'warn', label: 'EXCEPTIONAL BLEND', text: b.summary };
    if (b.verdict === 'conditional') return { kind: 'conditional', cls: 'warn', label: 'EXPERT PROTOCOL', text: b.summary };
    return { kind: 'standard', cls: 'ok', label: 'STANDARD BLEND', text: b.summary };
  }
  function blendExplain(kind) {
    if (kind === 'prohibited') return 'A standard formulation cannot contain this pair at these percentages. Remove one component, dilute below the stated limit, or record an exceptional protocol. Export stays blocked until one of those is done.';
    if (kind === 'exceptional') return 'The prohibited pair is authorised only by the recorded protocol. The clean SDS is labelled as an exceptional blend, not a standard formulation.';
    if (kind === 'conditional') return 'This pair is possible only with documented controls. Acknowledge the expert-protocol warning in validation before export.';
    return 'No prohibited or conditional pair is above its standard threshold. This check is not a substitute for a full chemical-safety assessment.';
  }
  function blendFindingHtml(f) {
    var cls = f.severity === 'prohibited' ? 'bad' : (f.severity === 'conditional' ? 'warn' : 'info');
    var label = f.severity === 'prohibited' ? 'NOT POSSIBLE' : (f.severity === 'conditional' ? 'EXPERT PROTOCOL' : 'BELOW THRESHOLD');
    return '<div class="blend-finding ' + cls + '">' +
      '<div class="blend-finding-head"><b>' + esc(f.a) + ' ' + fmt(f.aPct, 2) + ' % + ' + esc(f.b) + ' ' + fmt(f.bPct, 2) + ' %</b>' +
      '<span class="pill ' + cls + '">' + esc(label) + '</span><span class="tiny muted">Rule ' + esc(f.ruleId) + '</span></div>' +
      '<p class="blend-effect"><b>' + esc(f.title) + '.</b> ' + esc(f.effect) + '</p>' +
      '<div class="blend-limit"><b>Standard limit:</b> ' + esc(f.standard) + ' <span class="muted">The rule fires at ' + esc(f.threshold) + '.</span></div>' +
      '<div class="blend-protocol"><b>Protocol required:</b> ' + esc(f.protocol) + '</div>' +
      '</div>';
  }
  function blendExceptionHtml(b) {
    if (!b.prohibited || !b.prohibited.length) return '';
    var ex = b.exception || {};
    return '<div class="blend-exception">' +
      '<div class="blend-exception-head"><h4>Exceptional blend protocol</h4>' +
      (b.exceptionComplete ? '<span class="pill ok">protocol recorded</span>' : '<span class="pill bad">protocol incomplete</span>') +
      '<span class="spacer"></span><button class="btn-ghost btn-xs" type="button" data-blendclear="1">Clear protocol</button></div>' +
      '<p class="small muted">A prohibited combination is not a standard blend. It can be issued only after the protocol, reason, engineering controls and authorisation are recorded. The clean SDS will carry an exceptional-blend statement.</p>' +
      '<div class="blend-form">' +
        '<label>Protocol / permit reference<input type="text" data-blend="protocol" value="' + esc(ex.protocol || '') + '" placeholder="e.g. HAZOP-2026-014 / permit 1234"></label>' +
        '<label>Why is this blend necessary?<textarea data-blend="reason" rows="2" placeholder="Process reason, alternative assessment, customer requirement">' + esc(ex.reason || '') + '</textarea></label>' +
        '<label>Engineering controls and emergency arrangements<textarea data-blend="controls" rows="2" placeholder="Closed reactor, scrubbing, gas detection, emergency plan">' + esc(ex.controls || '') + '</textarea></label>' +
        '<label class="inline-check"><input type="checkbox" data-blend="confirmed"' + (ex.confirmed ? ' checked' : '') + '> I have read the protocol and confirm this exceptional blend is authorised.</label>' +
      '</div>' +
      (b.exceptionComplete
        ? '<div class="note-box warn" style="margin-top:8px"><b>Protocol recorded.</b> ' + esc(ex.protocol) + ' — the clean SDS will be labelled as an exceptional blend, not a standard formulation.</div>'
        : '<div class="note-box fail" style="margin-top:8px"><b>Protocol incomplete.</b> Export stays blocked until every field is filled and the authorisation is ticked.</div>') +
      '</div>';
  }
  function blendPanelHtml() {
    var b = M.blend || { findings: [], prohibited: [], conditional: [], info: [], exception: {} };
    var meta = blendMeta();
    var findings = (b.findings || []).map(blendFindingHtml).join('');
    var ack = (b.conditional && b.conditional.length && !(S.acks || {}).DYN21)
      ? '<button class="btn btn-sm" type="button" data-ack="DYN21">Acknowledge expert protocol</button>' : '';
    return '<div class="blend-banner ' + meta.cls + '">' +
        '<span class="blend-verdict ' + meta.cls + '">' + esc(meta.label) + '</span>' +
        '<div class="blend-banner-body"><b>' + esc(meta.text) + '</b>' +
        '<div class="small muted" style="margin-top:3px">' + esc(blendExplain(meta.kind)) + '</div></div>' +
        '<div class="blend-banner-actions">' + ack + '<button class="btn-ghost btn-sm" type="button" data-goview="validation">Open validation</button></div>' +
      '</div>' +
      (findings ? '<div class="blend-findings">' + findings + '</div>'
        : '<div class="note-box"><b>No rule fired.</b> Every pair was checked against its reactive groups and the standard percentage thresholds. Undetermined pairs are still not a compatibility guarantee.</div>') +
      '<div class="blend-legend"><span><b>NOT POSSIBLE</b> — not a standard blend; export blocked.</span><span><b>EXPERT PROTOCOL</b> — possible only with documented controls; warning must be acknowledged.</span><span><b>BELOW THRESHOLD</b> — outside the rule threshold but still review.</span></div>' +
      blendExceptionHtml(b);
  }
  function renderBlend() {
    var html = blendPanelHtml();
    ['blendPanel', 'blendWrap'].forEach(function (id) {
      var el = document.getElementById(id); if (el) el.innerHTML = html;
    });
    var pill = $('#blendPill');
    if (pill) { var meta = blendMeta(); pill.textContent = meta.label; pill.className = 'pill ' + meta.cls; }
  }

  function renderComposer() {
    var list = $('#compList');
    if (list) {
      list.innerHTML = M.comps.length ? M.comps.map(rowHtml).join('') : '<div class="comp-empty">No components selected. Add one from the picker, or load a demo blend below.</div>';
    }
    var count = $('#componentCount');
    if (count) count.textContent = M.comps.length + ' component' + (M.comps.length === 1 ? '' : 's');
    paintSum();
    var bal = $('#balanceSel');
    if (bal) bal.value = S.balance;
    var hint = $('#balanceHint');
    if (hint) {
      if (Math.abs(M.sum - 100) <= 0.5) hint.textContent = 'Σ is within 100 ± 0.5. The balance is still printed.';
      else if (S.balance === 'unknown') hint.textContent = 'Gap of ' + fmt(M.balance, 2) + ' % with an unknown balance — DYN1 blocks export.';
      else hint.textContent = 'Gap of ' + fmt(M.balance, 2) + ' % declared as ' + S.balance + '.';
    }
    var sub = $('#composerSub');
    if (sub) sub.textContent = M.comps.length
      ? 'Σ ' + fmt(M.sum, 2) + ' % · ' + M.tierCounts.A + ' verified · ' + M.tierCounts.B + ' public · ' + M.tierCounts.C + ' unverified'
      : 'Pick components, set percentages, close the balance.';
  }
  function initPicker() {
    var el = $('#addComp'); if (!el) return;
    var all = D.COMPONENTS.concat(S.custom || []);
    var current = el.value;
    if (picker) { try { picker.destroy(); } catch (e) { picker = null; } picker = null; }
    el.innerHTML = '<option value="">Add a component…</option>' + all.map(function (c) {
      return '<option value="' + esc(c.id) + '">' + esc(c.name) + (c.cas ? ' · ' + esc(c.cas) : '') + ' · Tier ' + esc(c.tier) + '</option>';
    }).join('');
    if (current) el.value = current;
    if (window.TomSelect) {
      pickerBusy = true;
      picker = new window.TomSelect(el, {
        placeholder: 'Search name, synonym, CAS or EC…',
        allowEmptyOption: true,
        maxOptions: 400,
        onChange: function (v) {
          if (pickerBusy || !v) return;
          addComponent(v);
          pickerBusy = true;
          if (picker) picker.clear(true);
          pickerBusy = false;
        }
      });
      pickerBusy = false;
    } else {
      el.onchange = function () { var v = el.value; if (v) { addComponent(v); el.value = ''; } };
    }
  }
  function addComponent(id) {
    if (!id) return;
    if (!D.compById(id, S.custom)) { toast('Unknown component', 'bad'); return; }
    if (S.components.some(function (r) { return r.id === id; })) { toast('That component is already in the blend', 'bad'); return; }
    var remaining = Math.max(0, 100 - M.sum);
    var pct = remaining > 0 ? Math.min(10, Math.round(remaining * 100) / 100) : 10;
    S.components.push({ id: id, pct: pct, lo: '', hi: '', mode: 'exact' });
    var c = D.compById(id, S.custom);
    logAudit('component-add', { field: 'components', after: (c ? c.name : id) + ' at ' + pct + ' %' });
    recompute({ upstream: true, control: 'components', impact: 14, note: 'Component added' });
    toast((c ? c.name : id) + ' added at ' + fmt(pct, 2) + ' %', 'ok');
  }
  function liveSlider(index, value) {
    var row = S.components[index]; if (!row) return;
    var v = clamp(num(value) || 0, 0, 100);
    if (row.mode === 'exact') row.pct = v; else { row.hi = v; row.pct = v; }
    var rowEl = $('.comp-row[data-comp="' + index + '"]');
    if (rowEl) { var pctInput = $('[data-part="pct"]', rowEl); if (pctInput) pctInput.value = v; }
    var sum = S.components.reduce(function (a, r) { return a + D.effPct(r); }, 0);
    var box = $('#sumValue'); if (box) { box.textContent = fmt(sum, 2) + ' %'; box.className = 'sum-num ' + (sum > 100.5 ? 'bad' : (Math.abs(sum - 100) > 0.5 ? 'warn' : 'ok')); }
    var fill = $('#sumFill'); if (fill) { fill.style.width = clamp(sum, 0, 100) + '%'; fill.className = 'sum-fill' + (sum > 100.5 ? ' over' : ''); }
  }
  function rowChanged(index, part, value) {
    var row = S.components[index]; if (!row) return;
    var before = clone(row);
    if (part === 'mode') {
      row.mode = value;
      if (value !== 'exact') {
        if (row.lo === '' || row.lo == null) row.lo = num(row.pct) || 0;
        if (row.hi === '' || row.hi == null) row.hi = num(row.pct) || 0;
      }
    } else if (part === 'pct' || part === 'slider') {
      var v = num(value);
      if (v == null) v = '';
      if (row.mode === 'exact') row.pct = v; else { row.hi = v; row.pct = v; }
    } else if (part === 'lo') {
      row.lo = num(value) == null ? '' : num(value);
    } else if (part === 'hi') {
      var h = num(value);
      row.hi = h == null ? '' : h;
      if (h != null) row.pct = h;
    }
    logAudit('composition-edit', { field: 'component:' + row.id, before: JSON.stringify(before), after: JSON.stringify(row) });
    recompute({ upstream: true, control: 'components', impact: part === 'mode' ? 6 : 10, note: 'Component percentage changed' });
  }
  function normaliseBlend() {
    var total = S.components.reduce(function (a, r) { return a + D.effPct(r); }, 0);
    if (!S.components.length) { toast('Nothing to normalise', 'bad'); return; }
    if (total <= 0) { toast('Total is zero — enter a percentage first', 'bad'); return; }
    var factor = 100 / total;
    S.components.forEach(function (row) {
      if (row.mode === 'exact') row.pct = Math.round((num(row.pct) || 0) * factor * 100) / 100;
      else {
        row.lo = Math.round((num(row.lo) || 0) * factor * 100) / 100;
        row.hi = Math.round((num(row.hi) || 0) * factor * 100) / 100;
        row.pct = row.hi;
      }
    });
    logAudit('normalise', { field: 'components', before: fmt(total, 2) + ' %', after: '100 %' });
    recompute({ upstream: true, control: 'components', impact: 12, note: 'Composition normalised to 100 %' });
    toast('Composition normalised to 100 %', 'ok');
  }
  function clearBlend() {
    if (!S.components.length) return;
    logAudit('clear', { field: 'components', before: M.comps.length + ' components', after: 'empty' });
    S.components = [];
    S.identity = { nameAuto: true, codeAuto: true, useAuto: true };
    delete S.fields.tradeName;
    delete S.fields.productCode;
    delete S.fields.recommendedUse;
    delete S.confirmed.tradeName;
    delete S.confirmed.productCode;
    delete S.confirmed.recommendedUse;
    recompute({ upstream: true, control: 'components', impact: 16, note: 'Blend cleared' });
    toast('Blend cleared');
  }

  /* ---------------- pictograms (inline SVG from D.PICTO_SHAPES) ---------------- */
  function pictoSvg(code) {
    var head = '<svg viewBox="0 0 64 64" role="img" aria-label="' + esc(D.PICTO_LABEL[code] || code) + '">' +
      '<path d="M32 3 L61 32 L32 61 L3 32 Z" fill="#fff" stroke="#C8102E" stroke-width="4.4" stroke-linejoin="miter"/>';
    var sym = (D.PICTO_SHAPES && D.PICTO_SHAPES[code] || []).map(function (sh) {
      if (sh.kind === 'circle') {
        return '<circle cx="' + sh.cx + '" cy="' + sh.cy + '" r="' + sh.r + '" fill="' + (sh.fill === 'white' ? '#fff' : '#111') + '"/>';
      }
      if (sh.stroke) {
        return '<path d="' + sh.d + '" fill="none" stroke="' + (sh.stroke === 'white' ? '#fff' : '#111') + '" stroke-width="' + (sh.width || 2) + '" stroke-linecap="round" stroke-linejoin="round"/>';
      }
      return '<path d="' + sh.d + '" fill="' + (sh.fill === 'white' ? '#fff' : '#111') + '"/>';
    }).join('');
    return head + sym + '</svg>';
  }
  function pictoHtml(code) {
    return '<div class="picto" title="' + esc(D.PICTO_LABEL[code] || code) + '">' + pictoSvg(code) +
      '<small>' + esc(code) + '</small></div>';
  }

  /* ---------------- classification panel ---------------- */
  function hazardDerivHtml(h, i) {
    var codes = (h.h || []).join(' + ');
    return '<div class="deriv" data-deriv="' + i + '" style="cursor:pointer" title="Open the derivation">' +
      '<div class="deriv-head"><b>' + esc(h.label) + '</b><span class="code">' + esc(codes) + '</span>' +
      '<span class="pill">' + esc(h.signal) + '</span></div>' +
      '<p>' + esc(h.basis || 'engine rule') + '</p>' +
      (h.arithmetic ? '<span class="arith">' + esc(h.arithmetic) + '</span>' : '') +
      ((h.targets && h.targets.length) ? '<div class="xref" style="margin-top:4px">' + h.targets.map(function (t) { return '<span>target: ' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
      '</div>';
  }
  function acuteHtml() {
    if (!M.acute.any) {
      return '<div class="note-box"><b>Acute toxicity:</b> no component has an ATE in the verified set. The criteria are not met and no ATE_mix number is invented. Supplier reference LD/LC values stay in §11.3.</div>';
    }
    return '<div class="derivation-list">' + M.acute.routes.map(function (r) {
      return '<div class="deriv"><div class="deriv-head"><b>' + esc(r.label) + '</b><span class="code">' + esc(r.h || 'not classified') + '</span>' +
        '<span class="pill ' + (r.cat ? (r.cat <= 3 ? 'bad' : 'warn') : 'ok') + '">' + (r.cat ? 'Acute Tox. ' + r.cat : 'above Cat 4') + '</span></div>' +
        '<p>100 / Σ(C/ATE) = <b>' + fmt(r.ate, r.ate < 10 ? 2 : 1) + ' ' + esc(r.unit) + '</b> · ' +
        r.parts.map(function (p) { return esc(p.name) + ' ' + fmt(p.pct, 2) + ' % / ' + fmt(p.ate, 1); }).join(' + ') + '</p>' +
        '</div>';
    }).join('') + '</div>';
  }
  function renderClassification() {
    var box = $('#classificationPanel'); if (!box) return;
    var sigClass = M.signal === 'Danger' ? 'danger' : (M.signal === 'Warning' ? 'warning' : 'none');
    var signal = D.signalWord(S.region, M.signal === 'none' ? 'Not classified' : M.signal);
    var pList = M.pLabel.map(function (p) {
      return '<div class="pcode label" title="' + esc(D.P_TEXT[p] || '') + '">' + esc(p) + '</div>';
    }).join('');
    var hChips = M.hList.map(function (h) {
      return '<span class="hcode ' + (h.kind === 'EUH' ? 'euh' : 'h') + '" title="' + esc(h.text) + '">' + esc(h.code) + '</span>';
    }).join('');
    var physical = '<div class="kv">' +
      '<div>Physical form</div><div>' + esc(S.form) + ' · ' + esc(S.productType) + '</div>' +
      '<div>Measured flash point</div><div>' + (M.physical.applicable ? (M.physical.flash == null ? 'PENDING — no measured value' : fmt(M.physical.flash, 1) + ' °C · ' + esc(S.flashMethod)) : 'not applicable to this form') + '</div>' +
      '<div>Flammable-liquid category</div><div>' + (M.physical.cat ? 'Category ' + M.physical.cat : (M.physical.applicable ? 'not classified / pending' : 'not applicable')) + '</div>' +
      '<div>Σ composition</div><div>' + fmt(M.sum, 2) + ' % · balance ' + fmt(M.balance, 2) + ' % (' + esc(S.balance) + ')</div>' +
      '<div>Schema</div><div>' + esc(M.schemaCount) + ' leaf fields · ' + esc(M.schemaCount ? M.regionMeta.schema : '') + '</div>' +
      '</div>';
    var pending = M.physical.pending ? '<div class="pending"><b>Pending:</b> a measured mixture flash point and test method are required for a flammable-liquid mixture. Enter the value in the control rail; component flash points are not averaged.</div>' : '';
    var acute = acuteHtml();
    var derivations = M.hazards.length
      ? '<div class="derivation-list">' + M.hazards.map(hazardDerivHtml).join('') + '</div>'
      : '<div class="note-box">Not classified as hazardous under the selected regime. No H statement is derived.</div>';
    var labelNames = M.comps.map(function (x) { return x.c.name + ' (' + D.pctLabel(x.row, S.region) + ')'; }).join('; ') || '—';
    box.innerHTML =
      '<div class="result-grid">' +
        '<div class="stack">' +
          pending +
          '<div class="signal-card ' + sigClass + '">' +
            '<div class="pictos">' + (M.pictos.length ? M.pictos.map(pictoHtml).join('') : '<div class="picto"><small>no pictogram</small></div>') + '</div>' +
            '<div class="signal-body">' +
              '<div class="signal-word">Signal word · ' + esc(M.regionMeta.lang) + '</div>' +
              '<div class="signal-value">' + esc(signal) + '</div>' +
              '<div class="hcode-strip">' + (hChips || '<span class="hcode">no H statements</span>') + '</div>' +
              '<p class="small muted" style="margin:7px 0 0">' + esc(M.hazards.map(function (h) { return h.label; }).join(' · ') || 'No hazard class derived.') + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="pcode-block"><div class="pcode-label">Label P statements · ' + M.pLabel.length + ' of ' + M.pAll.length + ' derived</div>' +
            '<div class="pcode-list">' + (pList || '<span class="pcode">none</span>') + '</div>' +
            '<div class="pcode-note">' + esc(M.labelRationale) + '</div></div>' +
          physical +
          '<div class="kv"><div>Label component names</div><div class="wide"><pre>' + esc(labelNames) + '</pre></div></div>' +
        '</div>' +
        '<div class="stack">' +
          '<div class="section-kicker">Hazard derivation</div>' + derivations +
          '<div class="section-kicker" style="margin-top:6px">Acute toxicity arithmetic</div>' + acute +
        '</div>' +
      '</div>';
  }

  /* ---------------- sections ---------------- */
  function hasOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function fieldInputHtml(secNo, f) {
    var id = 'fld-' + secNo + '-' + f.id;
    if (!f.active) {
      return '<div class="auto-value" style="opacity:.7">Inactive — the trigger for this field has not fired.</div>';
    }
    if (f.locked || f.type === 'auto') {
      var locked = '<div class="auto-value locked"><span class="lock">AUTO</span>' + esc(f.value === '' ? '—' : f.value) + '</div>';
      if (f.bind === 'flash') locked += '<div class="field-tools"><button class="btn btn-sm" type="button" data-goto-flash="1">Set measured flash point</button><span class="hint">Opens the measured-data control.</span></div>';
      return locked;
    }
    if (f.type === 'textarea') {
      return '<textarea id="' + id + '" data-field="' + f.id + '" data-sec="' + secNo + '" data-state="' + f.state + '" placeholder="' + esc(f.placeholder) + '">' + esc(f.value) + '</textarea>';
    }
    if (f.type === 'select') {
      return '<select id="' + id + '" data-field="' + f.id + '" data-sec="' + secNo + '" data-state="' + f.state + '">' +
        (f.options || []).map(function (o) {
          return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(f.value) ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
        }).join('') + '</select>';
    }
    if (f.type === 'checkbox') {
      return '<label class="inline-check"><input id="' + id + '" data-field="' + f.id + '" data-sec="' + secNo + '" data-state="' + f.state + '" type="checkbox"' + (f.value ? ' checked' : '') + '> ' + esc(f.note || 'Check to confirm') + '</label>';
    }
    return '<input id="' + id + '" data-field="' + f.id + '" data-sec="' + secNo + '" data-state="' + f.state + '" type="' + (f.type === 'number' ? 'number' : 'text') + '" value="' + esc(f.value) + '" placeholder="' + esc(f.placeholder) + '"' + (f.type === 'number' ? ' step="0.01"' : '') + '>';
  }
  function provTier(f) {
    if (f.tier) return String(f.tier).charAt(0);
    if (f.prov && f.prov.length) return String(f.prov[0].tier || 'B').charAt(0);
    return 'B';
  }
  function provDetails(sec, f) {
    var list = (f.prov && f.prov.length) ? f.prov : [{
      source: f.source || 'Engine derivation',
      locator: '§' + sec.no + ' field ' + f.id,
      tier: provTier(f),
      date: D.A1_ACCESSED || D.today(),
      kind: (f.state === 'CONFIRM' || f.source === 'User input') ? 'user input' : 'engine rule',
      rule: f.reason || 'Field derived from the current composition and region overlay.',
      formula: (f.derives && f.derives.length) ? 'depends on: ' + f.derives.join(', ') : ''
    }];
    if (!list.length) return '';
    var tier = provTier(f);
    var summary = '<summary><span class="prov-chip tier-' + esc(tier) + '">' + esc(tier) + '</span> provenance ' +
      '<span class="prov-kind">' + esc(list[0].kind || 'record') + '</span></summary>';
    var body = list.map(function (p) {
      return '<div class="prov-body">' +
        '<div class="prov-row"><b>Source</b><span>' + esc(p.source || '—') + '</span></div>' +
        '<div class="prov-row"><b>Locator</b><span>' + esc(p.locator || '—') + '</span></div>' +
        '<div class="prov-row"><b>Tier</b><span>' + esc(p.tier || 'B') + ' · ' + esc(p.kind || 'record') + ' · accessed/revision ' + esc(p.date || D.A1_ACCESSED || D.today()) + '</span></div>' +
        (p.ruleId ? '<div class="prov-row"><b>Rule ID</b><span><code>' + esc(p.ruleId) + '</code></span></div>' : '') +
        (p.rule ? '<div class="prov-rule"><div class="prov-row"><b>Rule</b><span>' + esc(p.rule) + '</span></div>' : '') +
        (p.formula ? '<div class="prov-row"><b>Formula</b><span><code>' + esc(p.formula) + '</code></span></div>' : '') +
        (p.rule ? '</div>' : '') +
        '</div>';
    }).join('');
    return '<details class="prov">' + summary + body + '</details>';
  }
  function fieldHtml(sec, f) {
    var cls = 'field-block' + (f.missing ? ' field-missing' : '') + (!f.active ? ' field-inactive' : '');
    var autoOn = f.autoKey ? (!S.identity || S.identity[f.autoKey] !== false) : null;
    var chips = chip(f.state);
    if (f.autoKey) chips += '<span class="chip-state ' + (autoOn ? 'auto' : 'optional') + '">' + (autoOn ? 'AUTO FROM BLEND' : 'MANUAL') + '</span>';
    if (f.stale) chips += chip('STALE');
    if (f.missing) chips += '<span class="chip-state missing">MISSING</span>';
    if (!f.active) chips += '<span class="pill">inactive</span>';
    if (f.reviewed) chips += '<span class="pill ok">reviewed</span>';
    var tools = '';
    if (f.active && f.state === 'CONFIRM') {
      if (f.stale) tools += '<button class="btn btn-sm" type="button" data-accept="' + sec.no + ':' + f.id + '">Accept suggestion</button>';
      else if (!f.reviewed) tools += '<button class="btn btn-sm" type="button" data-accept="' + sec.no + ':' + f.id + '">Mark reviewed</button>';
    }
    if (f.active && f.autoKey) {
      if (!autoOn) tools += '<button class="btn-ghost btn-xs" type="button" data-auto="' + sec.no + ':' + f.id + '">Auto from blend</button>';
    } else if (f.active && hasOwn(S.fields, f.id)) {
      tools += '<button class="btn-ghost btn-xs" type="button" data-revert="' + sec.no + ':' + f.id + '">Revert to suggestion</button>';
    }
    var xref = '';
    if (f.derives && f.derives.length) xref += f.derives.map(function (x) { return '<span>derives: ' + esc(x) + '</span>'; }).join('');
    if (f.feeds && f.feeds.length) xref += f.feeds.map(function (x) { return '<span>feeds §' + esc(x) + '</span>'; }).join('');
    var hint = f.hint ? '<div class="field-hint"><b>Hint:</b> ' + esc(f.hint) + '</div>' : '';
    var suggest = '';
    if (f.active && f.suggest && f.suggest.length) {
      suggest = '<div class="field-suggest"><span>Standard text:</span>' +
        f.suggest.map(function (s, i) {
          return '<button class="btn-ghost btn-xs" type="button" data-suggest="' + sec.no + ':' + f.id + ':' + i + '">' + esc(s) + '</button>';
        }).join('') + '</div>';
    }
    return '<div class="field-block' + (f.missing ? ' field-missing' : '') + (!f.active ? ' field-inactive' : '') + '" id="fldwrap-' + sec.no + '-' + f.id + '">' +
      '<div class="field-head"><label for="fld-' + sec.no + '-' + f.id + '">' + esc(f.label) + '</label>' + chips +
      '<span class="why"><button class="btn-ghost btn-xs" type="button" data-inspect="' + sec.no + ':' + f.id + '">Why this field</button></span></div>' +
      '<div class="field-meta">' + provDetails(sec, f) + '</div>' +
      (f.reason ? '<div class="field-reason">' + esc(f.reason) + (f.requiredIf ? ' <b>Required if:</b> ' + esc(f.requiredIf) + '.' : '') + '</div>' : '') +
      hint +
      '<div class="field-input">' + suggest + fieldInputHtml(sec.no, f) + '</div>' +
      (tools || xref ? '<div class="field-tools">' + tools + (xref ? '<span class="xref">' + xref + '</span>' : '') + '</div>' : '') +
      '</div>';
  }
  function renderSections() {
    var nav = $('#secNav'), wrap = $('#sectionsWrap');
    if (!nav || !wrap) return;
    nav.innerHTML = M.sections.map(function (s) {
      return '<a href="#sec-' + s.no + '" data-jump="' + s.no + '">§' + s.no + '</a>';
    }).join('');
    wrap.innerHTML = M.sections.map(function (s) {
      var n = D.sectionSchemaCount(S.region, s.no);
      var chips = ['AUTO', 'CONFIRM', 'REQUIRED', 'CONDITIONAL', 'OPTIONAL'].map(function (k) {
        var c = s.counts[k] || 0;
        if (!c) return '';
        var cls = k.toLowerCase();
        return '<span class="mini-count ' + cls + '" title="' + k + '">' + (k === 'CONDITIONAL' ? 'IF' : k.slice(0, 4)) + ' ' + c + '</span>';
      }).join('');
      var status = s.blocked ? '<span class="val-state fail">blocked</span>' : (s.stale ? '<span class="val-state warn">re-review</span>' : '<span class="val-state pass">ready</span>');
      return '<section class="sec-card" id="sec-' + s.no + '">' +
        '<div class="sec-head-dyn"><span class="n">§' + s.no + '</span><h3>' + esc(s.title) + '</h3>' +
        '<span class="schema-count">' + n + ' schema leaves</span>' + chips + status + '</div>' +
        '<div class="sec-body">' + s.fields.map(function (f) { return fieldHtml(s, f); }).join('') +
        (s.autoNote ? '<div class="hint" style="margin-top:8px">' + esc(s.autoNote) + '</div>' : '') +
        '</div></section>';
    }).join('');
    var totalMissing = M.sections.reduce(function (a, s) { return a + s.missing; }, 0);
    var totalStale = M.sections.reduce(function (a, s) { return a + s.stale; }, 0);
    var sub = $('#sectionsSub');
    if (sub) sub.textContent = M.schemaCount + ' schema leaves · ' + totalMissing + ' missing · ' + totalStale + ' stale confirmations · ' + S.regionMeta.label;
  }

  /* ---------------- context, ledger ---------------- */
  function renderContext() {
    var box = $('#contextPanel'); if (!box) return;
    var st = M.storage;
    var band = st.conflict ? '<div class="note-box fail"><b>Band conflict.</b> No common storage temperature exists for this set. Segregate the components or change the composition.</div>'
      : '<div class="kv"><div>Derived band</div><div>' + (st.lo == null ? '—' : fmt(st.lo, 0) + ' °C') + ' to ' + (st.hi == null ? '—' : fmt(st.hi, 0) + ' °C') + '</div>' +
        '<div>Site ambient</div><div>' + fmt(S.ambientMin, 0) + ' to ' + fmt(S.ambientMax, 0) + ' °C ' + (st.ambientOK ? '<span class="pill ok">inside</span>' : '<span class="pill bad">outside</span>') + '</div>' +
        '<div>Regime</div><div>' + esc(S.storageRegime) + '</div></div>' +
        (st.sentences.length ? '<p class="small muted" style="margin:6px 0 0">' + esc(st.sentences.join(' ')) + '</p>' : '');
    var pairs = M.incompat.pairs.length
      ? '<div class="derivation-list">' + M.incompat.pairs.map(function (p) {
        return '<div class="deriv"><div class="deriv-head"><b>' + esc(p.a) + ' + ' + esc(p.b) + '</b><span class="pill ' + (p.risk === 'high' ? 'bad' : 'warn') + '">' + (p.risk === 'high' ? 'HIGH' : 'EXO') + '</span></div><p>' + esc(p.hazard) + '</p></div>';
      }).join('') + '</div>'
      : '<div class="note-box"><b>No documented pair.</b> ' + esc(M.incompat.text) + '</div>';
    var pack = M.packaging.ok
      ? '<div class="note-box"><b>' + esc(M.packaging.material) + ':</b> no seeded incompatibility. This is not a compatibility guarantee; confirm with the packaging supplier.</div>'
      : '<div class="note-box fail"><b>' + esc(M.packaging.material) + ' is incompatible.</b> ' + esc(M.packaging.issues.map(function (x) { return x.text; }).join(' ')) + '</div>';
    box.innerHTML =
      '<div class="three-col">' +
        '<div><div class="section-kicker">Storage band · §7</div>' + band + '</div>' +
        '<div><div class="section-kicker">Documented incompatibilities · §10</div>' + pairs + '</div>' +
        '<div><div class="section-kicker">Packaging · §7.7</div>' + pack +
          '<div class="export-gate" style="margin-top:10px"><span class="state ' + (V.exportable ? 'ok' : 'blocked') + '">' + (V.exportable ? 'export allowed' : 'export blocked') + '</span>' +
          '<div class="grow small">' + V.blocking + ' blocking · ' + V.warns + ' warning' + (V.warns === 1 ? '' : 's') + (V.unacked ? ' (' + V.unacked + ' unacknowledged)' : '') + '. ' + (V.exportable ? 'The clean PDF keeps the derived record.' : 'Resolve the blocking items before export.') + '</div>' +
          '<button class="btn btn-sm" type="button" data-goview="validation">Open validation</button></div>' +
        '</div>' +
      '</div>';
  }
  function renderLedger() {
    var box = $('#ledgerPanel'); if (!box) return;
    box.innerHTML = '<div class="ledger">' + M.sections.map(function (s) {
      var counts = ['AUTO', 'CONFIRM', 'REQUIRED', 'CONDITIONAL', 'OPTIONAL'].map(function (k) {
        var c = s.counts[k] || 0;
        if (!c) return '';
        return '<span class="mini-count ' + k.toLowerCase() + '">' + (k === 'CONDITIONAL' ? 'IF' : k.slice(0, 4)) + ' ' + c + '</span>';
      }).join('');
      var status = s.status === 'blocked' ? 'blocked' : (s.status === 'review' ? 'review' : 'ok');
      return '<div class="ledger-row" data-jump="' + s.no + '" role="button" tabindex="0">' +
        '<span class="no">§' + s.no + '</span><span class="t">' + esc(s.title) + '</span>' +
        '<span class="counts">' + counts + '</span>' +
        '<span class="status ' + status + '">' + (status === 'ok' ? 'ready' : (status === 'review' ? 'review ' + s.stale : 'block ' + s.missing)) + '</span>' +
        '<span class="hint">' + D.sectionSchemaCount(S.region, s.no) + ' leaves</span></div>';
    }).join('') + '</div>';
  }

  /* ---------------- ACCURACY PATCH A1 panels ---------------- */
  var A1_CACHE = null;
  function renderA1Panels() {
    if (!D.a1FixRules) return;
    if (!A1_CACHE) {
      try {
        A1_CACHE = { fix: D.a1FixRules(), acc: D.a1Acceptance ? D.a1Acceptance() : [] };
      } catch (err) {
        A1_CACHE = { error: err.message, fix: [], acc: [] };
      }
    }
    var fix = $('#a1FixPanel');
    if (fix) {
      fix.innerHTML = A1_CACHE.error
        ? '<div class="note-box fail">A1 rule engine error: ' + esc(A1_CACHE.error) + '</div>'
        : A1_CACHE.fix.map(function (r) {
          var st = r.status === 'FAIL' ? 'fail' : (r.status === 'BLOCKED' ? 'warn' : 'pass');
          return '<div class="val-item"><span class="val-id">' + esc(r.id) + '</span>' +
            '<div class="val-main"><b>' + esc(r.title) + '</b><span class="fix-evidence">' + esc(r.evidence) + '</span></div>' +
            '<span class="val-state ' + st + '">' + esc(String(r.status).toLowerCase()) + '</span></div>';
        }).join('');
    }
    var acc = $('#a1AcceptPanel');
    if (acc) {
      acc.innerHTML = A1_CACHE.acc.map(function (t) {
        return '<div class="val-item"><span class="val-id">' + esc(t.id) + '</span>' +
          '<div class="val-main"><b>' + esc(t.label) + '</b><span class="fix-evidence">' + esc(t.detail) + '</span></div>' +
          '<span class="val-state ' + (t.pass ? 'pass' : 'fail') + '">' + (t.pass ? 'pass' : 'fail') + '</span></div>';
      }).join('');
    }
  }

  /* ---------------- legal gate and measured FP ---------------- */
  function renderGate() {
    var host = $('#gateBanner'); if (!host) return;
    if (!M.gate) { host.className = 'gate-banner'; host.innerHTML = ''; return; }
    var g = M.gate;
    var cite = g.instrument + ' - ' + g.article;
    var html = '', head;
    if (g.closed) {
      head = 'No SDS legally required';
      html = '<b>' + esc(head) + '</b> for ' + esc(g.regionLabel) +
        '<span class="gate-cite">' + esc(cite) + '</span>' +
        '<div style="margin-top:5px">' + esc(g.reason) + '</div>' +
        '<div style="margin-top:5px"><b>Voluntary product information sheet</b> only - it is not an SDS and must not carry a hazard classification, H/P codes or first-aid measures that were not established for this product.</div>' +
        '<div class="gate-actions">' +
        '<button class="btn btn-sm" type="button" data-export="voluntary">Generate voluntary information sheet</button>' +
        '<button class="btn btn-sm" type="button" disabled title="Blocked: no SDS is legally required">Generate compliant SDS (blocked - not required)</button>' +
        '</div>';
    } else if (g.status === 'pending') {
      head = 'Authoritative SDS blocked - input pending';
      html = '<b>' + esc(head) + '</b> for ' + esc(g.regionLabel) +
        '<span class="gate-cite">' + esc(cite) + '</span>' +
        '<div style="margin-top:5px">' + (g.blocks || []).map(function (b) { return '&bull; ' + esc(b); }).join('<br>') + '</div>' +
        '<div style="margin-top:5px">The voluntary information sheet is available, but it is not an SDS. It does not assert a classification, H/P code or first-aid measure.</div>' +
        '<div class="gate-actions">' +
        '<button class="btn btn-sm" type="button" data-export="voluntary">Generate voluntary information sheet</button>' +
        '<button class="btn btn-sm" type="button" disabled title="Blocked: ' + esc((g.blocks || []).join(' · ')) + '">Generate compliant SDS (blocked)</button>' +
        ((g.tierCReasons || []).length ? '<button class="btn btn-sm" type="button" data-confirm-tierc="mek">Confirm MEK OELs (Tier C)</button>' : '') +
        '</div>';
    } else {
      head = 'SDS required';
      html = '<b>' + esc(head) + '</b> for ' + esc(g.regionLabel) +
        '<span class="gate-cite">' + esc(cite) + '</span>' +
        '<div style="margin-top:5px">' + esc(g.reason) + '</div>' +
        '<div style="margin-top:3px" class="small">Basis: ' + esc(g.basis) + '</div>' +
        '<div class="gate-actions">' +
        '<button class="btn btn-primary btn-sm" type="button" data-export="clean">Generate compliant SDS</button>' +
        '<button class="btn btn-sm" type="button" data-export="voluntary">Voluntary information sheet</button>' +
        '</div>';
    }
    host.className = 'gate-banner ' + g.status;
    host.innerHTML = html;
  }
  function renderFpBox() {
    var host = $('#fpBox'); if (!host) return;
    if (!M.physical || !M.physical.applicable || !M.physical.required || S.productType !== 'mixture') {
      host.style.display = 'none'; host.innerHTML = ''; return;
    }
    host.style.display = '';
    var pending = M.physical.flash == null;
    var stale = !!M.physical.staleFlash;
    var bounds = M.comps.map(function (x) { return x.c.flash; }).filter(function (v) { return v != null; });
    var bound = bounds.length ? Math.min.apply(null, bounds) : null;
    var cls = pending ? 'fp-box pending' : 'fp-box ok';
    var note = pending
      ? 'Flammable classification and transport stay blocked until a measured value is entered.' +
        (bound == null ? '' : ' The lowest component flash point (' + fmt(bound, 1) + ' °C) is an indicative bound only and is never used to classify the blend.')
      : 'Measured value for this composition · category ' + (M.physical.cat ? 'Category ' + M.physical.cat : 'not classified') + '.';
    if (stale) note = 'The previous measured value belonged to a different composition and was discarded. ' + note;
    host.className = cls;
    host.innerHTML = '<b>Measured mixture flash point' + (pending ? ' · required' : '') + '</b> ' +
      '<input id="fpBoxInput" data-ctrl="flash" type="number" step="0.1" aria-label="Measured mixture flash point °C" value="' + esc(S.flash == null ? '' : S.flash) + '"> °C ' +
      '<span class="fp-note">' + esc(note) + '</span>';
  }

  /* ---------------- Compare & Explain ---------------- */
  function sectionSummary(mm, no) {
    if (!mm || !mm.sections) return '';
    var sec = mm.sections.filter(function (s) { return String(s.no) === String(no); })[0];
    if (!sec) return '';
    return sec.fields.filter(function (f) { return f.active !== false; }).map(function (f) {
      return String(f.value == null ? '' : f.value);
    }).join(' ').replace(/\s+/g, ' ').trim();
  }
  function markerClass(m) { return m === 'PENDING INPUT' ? 'pending' : String(m).toLowerCase(); }
  function ladderCard(sev, name, sub) {
    var steps = ['Not classified', 'Warning', 'Danger', 'Danger + GHS06/GHS08'];
    return '<div class="delta-ladder-card"><h4>' + esc(name) + '</h4><div class="ladder">' +
      steps.map(function (s, i) {
        return '<span class="ladder-step' + (i === sev.level ? ' active sev-' + i : '') + '">' + esc(s) + '</span>';
      }).join('') + '</div><div class="small muted" style="margin-top:5px">' + esc(sub) + '</div></div>';
  }
  function renderExplain() {
    var names = $('#deltaNames'), pct = $('#deltaPct'), host = $('#deltaLadders'), tb = $('#deltaTable');
    if (!host || !tb) return;
    if (!M.comps.length) {
      if (names) names.textContent = 'Select two components to compare.';
      if (pct) pct.textContent = '—';
      host.innerHTML = '<div class="note-box">No components selected.</div>';
      tb.innerHTML = '';
      return;
    }
    var d = D.a1Delta(M), a = d.a, b = d.b, mix = d.mix;
    var na = M.comps[0] ? M.comps[0].c.name : 'Component A';
    var nb = M.comps[1] ? M.comps[1].c.name : 'Component B';
    var x = M.comps[0] ? M.comps[0].pct : 100;
    if (names) names.textContent = na + ' alone vs ' + nb + ' alone vs the resulting mixture';
    if (pct) pct.textContent = fmt(x, 1) + ' / ' + fmt(100 - x, 1) + ' %';
    var slider = $('#deltaSlider');
    if (slider && document.activeElement !== slider) slider.value = String(x);
    var sa = D.a1Severity(a), sb = D.a1Severity(b), sm = D.a1Severity(mix);
    host.innerHTML =
      ladderCard(sa, na + ' alone', 'Single component, 100 %') +
      ladderCard(sb, nb + ' alone', 'Single component, 100 %') +
      ladderCard(sm, 'Resulting mixture', fmt(x, 1) + ' / ' + fmt(100 - x, 1) + ' %');
    tb.innerHTML = '<thead><tr><th>Sec</th><th>' + esc(na) + ' alone</th><th>' + esc(nb) + ' alone</th><th>Resulting mixture</th><th>Marker</th><th>Reason</th></tr></thead><tbody>' +
      d.rows.map(function (r) {
        return '<tr><td class="dsec">§' + esc(r.no) + '<div class="small muted">' + esc(r.title) + '</div></td>' +
          '<td class="dval">' + esc(trunc(sectionSummary(a, r.no), 180)) + '</td>' +
          '<td class="dval">' + esc(trunc(sectionSummary(b, r.no), 180)) + '</td>' +
          '<td class="dval">' + esc(trunc(sectionSummary(mix, r.no), 180)) + '</td>' +
          '<td><span class="marker ' + markerClass(r.marker) + '">' + esc(r.marker) + '</span></td>' +
          '<td class="dwhy"><div class="delta-reason">' + esc(r.reason) + '</div><span class="delta-rule">' + esc(r.rule) + '</span></td></tr>';
      }).join('') + '</tbody>';
  }

  /* ---------------- validation + tests ---------------- */
  function renderValidation() {
    var gate = $('#exportGate');
    if (gate) {
      var why = [];
      if (V.fails) why.push(V.fails + ' DYN failure' + (V.fails === 1 ? '' : 's'));
      if (V.missing) why.push(V.missing + ' missing field' + (V.missing === 1 ? '' : 's'));
      if (V.unacked) why.push(V.unacked + ' unacknowledged warning' + (V.unacked === 1 ? '' : 's'));
      var legal = M.gate || { status: 'open', blocks: [], closed: false };
      var legalBlocks = (legal.blocks || []).map(function (b) { return String(b).replace(/[.]+$/, ''); });
      if (legal.closed) why.push('no SDS is legally required in ' + legal.regionLabel);
      else if (legal.status === 'pending') why.push(legalBlocks.join(' · ') || 'A1 input pending');
      var sdsBlocked = !V.exportable || legal.closed || legal.status === 'pending';
      var reasonText = legal.closed
        ? 'No SDS is legally required for this product in ' + legal.regionLabel + '. Only the voluntary information sheet is available.'
        : (legal.status === 'pending'
          ? 'The authoritative SDS is blocked: ' + legalBlocks.join(' · ') + '. The voluntary information sheet is still available.'
          : (V.exportable ? 'The draft passes every blocking rule and every warning has a recorded decision.' : 'Resolve ' + why.join(' · ') + ' before export.'));
      gate.innerHTML = '<span class="state ' + (sdsBlocked ? 'blocked' : 'ok') + '">' + (sdsBlocked ? 'SDS export blocked' : 'SDS export allowed') + '</span>' +
        '<div class="grow"><b>' + esc(reasonText) + '</b>' +
        '<div class="small muted">' + V.passes + ' pass · ' + V.warns + ' warning' + (V.warns === 1 ? '' : 's') + ' (' + V.unacked + ' unacknowledged) · ' + V.fails + ' fail · ' + V.missing + ' missing field' + (V.missing === 1 ? '' : 's') + '.</div></div>' +
        '<button class="btn btn-primary btn-sm" type="button" data-export="clean"' + (sdsBlocked ? ' disabled title="Blocked: ' + esc(why.join(' · ')) + '"' : '') + '>Clean SDS PDF</button>' +
        '<button class="btn btn-sm" type="button" data-export="voluntary">Voluntary information sheet</button>' +
        '<button class="btn btn-sm" type="button" data-export="audit"' + (sdsBlocked ? ' disabled title="Blocked: ' + esc(why.join(' · ')) + '"' : '') + '>Audit PDF</button>';
    }
    var sum = $('#valSummary');
    if (sum) {
      sum.innerHTML = '<div class="val-stat pass"><b>' + V.passes + '</b><span>pass</span></div>' +
        '<div class="val-stat warn" title="' + V.unacked + ' unacknowledged"><b>' + V.warns + '</b><span>warning</span></div>' +
        '<div class="val-stat fail" title="' + V.fails + ' DYN failures · ' + V.missing + ' missing fields · ' + V.unacked + ' unacknowledged warnings"><b>' + V.blocking + '</b><span>blocking</span></div>' +
        '<div class="val-stat ' + (V.exportable ? 'pass' : 'fail') + '"><b>' + (V.exportable ? 'YES' : 'NO') + '</b><span>exportable</span></div>';
    }
    var list = $('#valList');
    if (list) {
      list.innerHTML = V.rules.map(function (r) {
        var st = r.status === 'fail' ? 'fail' : (r.status === 'warn' ? 'warn' : 'pass');
        var ack = '';
        if (r.status === 'warn') {
          ack = r.ack
            ? '<span class="pill ok" title="Acknowledged ' + esc(r.ack) + '">acknowledged</span>'
            : '<button class="btn-ghost btn-xs" type="button" data-ack="' + esc(r.id) + '">Acknowledge warning</button>';
        }
        var fix = '';
        if (r.id === 'DYN16' && r.status === 'fail') {
          var unconf = (S.custom || []).filter(function (x) { return !x.confirmed; });
          if (unconf.length) {
            fix = '<div class="val-fix">' + unconf.map(function (x) {
              return '<button class="btn btn-sm" type="button" data-confirmcomp="' + esc(x.id) + '">Confirm ' + esc(x.name) + '</button>';
            }).join('') + '</div>';
          }
        }
        if (r.id === 'DYN21' && (r.status === 'fail' || r.status === 'warn')) {
          fix = '<div class="val-fix"><button class="btn btn-sm" type="button" data-blendgoto="1">Open blend check</button></div>';
        }
        return '<div class="val-item"><span class="val-id">' + esc(r.id) + '</span>' +
          '<div class="val-main"><b>' + esc(r.title) + '</b><span>' + esc(r.evidence) + '</span><span class="remedy">' + esc(r.remedy) + '</span>' + ack + fix + '</div>' +
          '<span class="val-state ' + st + '">' + st + '</span>' +
          '<button class="btn-ghost btn-xs jump" type="button" data-jump="' + r.section + '">Open §' + r.section + '</button></div>';
      }).join('');
    }
    renderA1Panels();
    renderTests();
  }
  function testCard(t) {
    return '<div class="test-card"><h4>' + esc(t.title) + '<span class="test-verdict ' + (t.pass ? 'pass' : 'fail') + '">' + (t.pass ? 'pass' : 'fail') + '</span></h4>' +
      '<p>' + esc(t.detail.split('\n')[0].slice(0, 140)) + '</p>' +
      '<div class="test-detail">' + esc(t.detail) + '</div></div>';
  }
  function renderTests() {
    if (!TESTS) TESTS = D.runTests();
    ['testGrid', 'guideTests'].forEach(function (id) {
      var el = $('#' + id);
      if (el) el.innerHTML = TESTS.map(testCard).join('');
    });
  }
  function runTests() {
    TESTS = D.runTests();
    renderTests();
    var ok = TESTS.filter(function (t) { return t.pass; }).length;
    toast(ok + ' of ' + TESTS.length + ' acceptance fixtures pass', ok === TESTS.length ? 'ok' : 'bad');
  }

  /* ---------------- library ---------------- */
  function componentTags(c) {
    var tags = [];
    if (c.flags && c.flags.flam) tags.push('flammable');
    if (c.flags && c.flags.oxidiser) tags.push('oxidiser');
    if (c.flags && c.flags.caustic) tags.push('caustic');
    if (c.flags && c.flags.waterReactive) tags.push('water-reactive');
    if (c.flags && c.flags.peroxideFormer) tags.push('peroxide former');
    if (c.flags && c.flags.noMetal) tags.push('no metal');
    if (c.flags && c.flags.noAluminium) tags.push('no aluminium');
    if (c.flags && c.flags.dust) tags.push('dust');
    if (c.flags && c.flags.inhibitor) tags.push('inhibitor ' + c.flags.inhibitor);
    if (c.flags && c.flags.nanoRelevant) tags.push('nano-relevant');
    if (c.iarc) tags.push('IARC');
    if (c.prop65) tags.push('Prop 65');
    if (c.seveso) tags.push('Seveso');
    return tags;
  }
  function renderLibrary() {
    var box = $('#libList'); if (!box) return;
    var q = String(($('#libSearch') || {}).value || '').toLowerCase().trim();
    var tier = String(($('#libFilter') || {}).value || '');
    var all = D.COMPONENTS.concat(S.custom || []);
    var list = all.filter(function (c) {
      if (tier && c.tier !== tier) return false;
      if (!q) return true;
      return [c.name, c.cas, c.ec, c.index, (c.synonyms || []).join(' '), c.formula || ''].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    var count = $('#libCount'); if (count) count.textContent = list.length + ' of ' + all.length + ' components';
    box.innerHTML = list.length ? list.map(function (c) {
      var inBlend = S.components.some(function (r) { return r.id === c.id; });
      var tags = componentTags(c);
      var classes = (c.classes || []).map(function (k) { return (D.HAZ[k] || {}).label || k; }).join(' · ');
      var custom = !!c.custom;
      return '<div class="lib-card' + (c.tier === 'C' ? ' tier-c' : '') + '">' +
        '<div class="lib-card-head"><b>' + esc(c.name) + '</b><span class="pill">Tier ' + esc(c.tier) + '</span>' +
        (c.seveso ? '<span class="pill warn">Seveso</span>' : '') +
        '<span class="spacer"></span>' +
        (inBlend ? '<span class="pill ok">in blend</span>' : '<button class="btn btn-sm" type="button" data-addcomp="' + esc(c.id) + '">Add</button>') +
        (custom && !c.confirmed ? '<button class="btn btn-sm" type="button" data-confirmcomp="' + esc(c.id) + '">Confirm Tier C</button>' : '') +
        (custom && c.confirmed ? '<span class="pill ok">confirmed</span>' : '') +
        '</div>' +
        '<div class="lib-meta">CAS ' + esc(c.cas || '—') + ' · EC ' + esc(c.ec || '—') + ' · ' + esc(c.formula || '—') + ' · ' + esc(c.form) + '</div>' +
        '<div class="small" style="margin-top:4px">' + esc(classes || 'No GHS class in the verified set') + '</div>' +
        '<div class="lib-tags">' + tags.map(function (t) { return '<span' + (t === 'Prop 65' || t === 'Seveso' || t === 'IARC' ? ' class="warn"' : '') + '>' + esc(t) + '</span>'; }).join('') +
        (c.specialStore ? '<span class="warn">special storage</span>' : '') + '</div>' +
        '<div class="tiny muted" style="margin-top:5px">' + esc(c.source) + ' · ' + esc(c.ateRef || '') + '</div>' +
        '</div>';
    }).join('') : '<div class="comp-empty">No component matches that search.</div>';
    var storage = $('#libStorage');
    if (storage) {
      if (!M.storage.rows.length) {
        storage.innerHTML = '<thead><tr><th>Component</th><th>Store min</th><th>Store max</th><th>Freeze</th><th>Decomp.</th><th>Derived band</th></tr></thead><tbody><tr><td colspan="6">No components selected.</td></tr></tbody>';
      } else {
        storage.innerHTML = '<thead><tr><th>Component</th><th>%</th><th>Store min</th><th>Store max</th><th>Freeze</th><th>Decomp.</th><th>Derived band</th></tr></thead><tbody>' +
          M.storage.rows.map(function (r) {
            return '<tr><td>' + esc(r.name) + '</td><td class="mono">' + fmt(r.pct, 2) + '</td>' +
              '<td class="mono">' + (r.storeMin == null ? '—' : fmt(r.storeMin, 0) + ' °C') + '</td>' +
              '<td class="mono">' + (r.storeMax == null ? '—' : fmt(r.storeMax, 0) + ' °C') + '</td>' +
              '<td class="mono">' + (r.freeze == null ? '—' : fmt(r.freeze, 0) + ' °C') + '</td>' +
              '<td class="mono">' + (r.decomp == null ? '—' : fmt(r.decomp, 0) + ' °C') + '</td>' +
              '<td class="mono">' + (r.lo == null ? '—' : fmt(r.lo, 0)) + ' to ' + (r.hi == null ? '—' : fmt(r.hi, 0)) + ' °C</td></tr>';
          }).join('') + '</tbody>';
      }
    }
  }

  /* ---------------- matrix + regions ---------------- */
  function renderMatrix() {
    var wrap = $('#matrixWrap'); if (!wrap) return;
    if (!M.comps.length) {
      wrap.innerHTML = '<div class="comp-empty">Select components to build the matrix.</div>';
    } else {
      var head = '<tr><th>Component</th>' + M.comps.map(function (x) { return '<th title="' + esc(x.c.name) + '">' + esc(x.c.name.length > 18 ? x.c.name.slice(0, 17) + '…' : x.c.name) + '</th>'; }).join('') + '</tr>';
      var body = M.incompat.matrix.map(function (row, i) {
        return '<tr><th title="' + esc(M.comps[i].c.name) + '">' + esc(M.comps[i].c.name) + '</th>' + row.map(function (cell) {
          var cls = cell.risk === 'high' ? 'hot' : (cell.risk === 'med' ? 'warm' : 'none');
          return '<td class="matrix-cell ' + cls + '" title="' + esc(cell.text + (cell.source ? ' — ' + cell.source : '')) + '">' + esc(cell.code) + '</td>';
        }).join('') + '</tr>';
      }).join('');
      wrap.innerHTML = '<div class="tbl-wrap"><table class="dtbl"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
        '<div class="legend-row"><span><i class="hot"></i>HIGH — fire / explosion</span><span><i class="warm"></i>EXO — exothermic</span><span><i></i>? — no data, never compatible</span></div>';
    }
    var pairs = $('#pairsWrap');
    if (pairs) {
      pairs.innerHTML = M.incompat.pairs.length
        ? '<div class="tbl-wrap"><table class="dtbl"><thead><tr><th>Pair</th><th>Documented effect</th><th>Risk</th><th>Source</th></tr></thead><tbody>' +
          M.incompat.pairs.map(function (p) {
            return '<tr><td><b>' + esc(p.a) + '</b> + <b>' + esc(p.b) + '</b></td><td>' + esc(p.hazard) + '</td><td class="' + (p.risk === 'high' ? 'risk-high' : 'risk-med') + '">' + (p.risk === 'high' ? 'HIGH' : 'EXO') + '</td><td class="tiny">' + esc(p.source) + '</td></tr>';
          }).join('') + '</tbody></table></div>'
        : '<div class="note-box">' + esc(M.incompat.text) + '</div>';
    }
    var storage = $('#storageWrap');
    if (storage) {
      var st = M.storage;
      storage.innerHTML = '<div class="kv"><div>Derived band</div><div>' + (st.conflict ? '<span class="pill bad">conflict</span>' : (st.lo == null ? '—' : fmt(st.lo, 0) + ' °C') + ' to ' + (st.hi == null ? '—' : fmt(st.hi, 0) + ' °C')) + '</div>' +
        '<div>Site ambient</div><div>' + fmt(S.ambientMin, 0) + ' to ' + fmt(S.ambientMax, 0) + ' °C ' + (st.ambientOK ? '<span class="pill ok">inside</span>' : '<span class="pill bad">outside</span>') + '</div>' +
        '<div>Storage classes</div><div class="small">' + esc(st.classes.join('; ') || 'none assigned') + '</div></div>' +
        (st.sentences.length ? '<div class="note-box' + (st.conflict ? ' fail' : '') + '" style="margin-top:8px">' + esc(st.sentences.join(' ')) + '</div>' : '');
    }
    var pack = $('#packWrap');
    if (pack) {
      pack.innerHTML = '<div class="kv"><div>Selected material</div><div>' + esc(M.packaging.material) + '</div><div>Seeded check</div><div>' + (M.packaging.ok ? '<span class="pill ok">no documented issue</span>' : '<span class="pill bad">incompatible</span>') + '</div></div>' +
        (M.packaging.issues.length ? '<div class="note-box fail" style="margin-top:8px"><b>DYN7:</b> ' + esc(M.packaging.issues.map(function (x) { return x.text; }).join(' ')) + '</div>' : '<div class="note-box" style="margin-top:8px">No seeded incompatibility. This is not a compatibility guarantee; verify with the packaging supplier.</div>');
    }
  }
  function renderRegions() {
    var cards = $('#regionCards');
    if (cards) {
      cards.innerHTML = D.REGION_ORDER.map(function (k) {
        var r = D.REGIONS[k], count = D.schemaCount(k), active = k === S.region;
        return '<div class="region-card' + (active ? ' active' : '') + '" data-region="' + k + '" role="button" tabindex="0">' +
          (active ? '<span class="flag">ACTIVE</span>' : '') +
          '<h4>' + esc(r.label) + '</h4>' +
          '<div class="schema">' + count + ' leaf fields · ' + esc(r.schema) + '</div>' +
          '<p>' + esc(r.legal) + '</p>' +
          '<div class="facts-mini"><span>' + esc(r.lang) + '</span><span>' + esc(r.oelAuthority) + '</span><span>' + esc(r.waste.split(';')[0]) + '</span></div>' +
          '</div>';
      }).join('');
    }
    var table = $('#regionTable');
    if (table) {
      table.innerHTML = '<thead><tr><th>Region</th><th>Schema</th><th>Leaves</th><th>Language</th><th>OEL authority</th><th>Waste system</th><th>Transport</th><th>Emergency</th></tr></thead><tbody>' +
        D.REGION_ORDER.map(function (k) {
          var r = D.REGIONS[k];
          return '<tr' + (k === S.region ? ' style="background:var(--accent-subtle)"' : '') + '><td><b>' + esc(r.label) + '</b></td><td class="tiny">' + esc(r.schema) + '</td><td class="mono">' + D.schemaCount(k) + '</td><td class="tiny">' + esc(r.lang) + '</td><td class="tiny">' + esc(r.oelAuthority) + '</td><td class="tiny">' + esc(r.waste) + '</td><td class="tiny">' + esc(r.transport) + '</td><td class="tiny">' + esc(r.emergency) + '</td></tr>';
        }).join('') + '</tbody>';
    }
  }

  /* ---------------- inspector ---------------- */
  function openDialog(id) {
    var d = document.getElementById(id); if (!d) return;
    if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); }
    else d.setAttribute('open', '');
  }
  function closeDialog(id) {
    var d = document.getElementById(id); if (!d) return;
    if (typeof d.close === 'function') { if (d.open) d.close(); }
    else d.removeAttribute('open');
  }
  function auditRows(fieldId) {
    var rows = (S.audit || []).filter(function (a) { return a.field === fieldId; }).slice(0, 10);
    if (!rows.length) return '<p class="small muted">No edits recorded for this field. The derived value is the engine output.</p>';
    return '<div class="derivation-list">' + rows.map(function (a) {
      return '<div class="deriv"><div class="deriv-head"><b>' + esc(a.action) + '</b><span class="code">' + esc(a.at.slice(0, 19).replace('T', ' ')) + '</span></div>' +
        (a.before || a.after ? '<p class="tiny">' + esc(a.before || '—') + ' → ' + esc(a.after || '—') + '</p>' : '') +
        (a.note ? '<p class="tiny">' + esc(a.note) + '</p>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function openInspector(secNo, fieldId) {
    var sec = M.sections.filter(function (s) { return s.no === Number(secNo); })[0];
    if (!sec) return;
    var f = sec.fields.filter(function (x) { return x.id === fieldId; })[0];
    if (!f) return;
    $('#inspectorTitle').textContent = '§' + sec.no + ' · ' + f.label;
    var autoOn = f.autoKey ? (!S.identity || S.identity[f.autoKey] !== false) : null;
    var tools = '';
    if (f.state === 'CONFIRM') tools += '<button class="btn btn-sm" type="button" data-accept="' + sec.no + ':' + f.id + '">Accept suggestion</button>';
    if (f.autoKey) {
      if (!autoOn) tools += '<button class="btn" type="button" data-auto="' + sec.no + ':' + f.id + '">Auto from blend</button>';
    } else if (hasOwn(S.fields, f.id)) {
      tools += '<button class="btn" type="button" data-revert="' + sec.no + ':' + f.id + '">Revert to suggestion</button>';
    }
    tools += '<button class="btn btn-sm" type="button" data-jump="' + sec.no + '">Open §' + sec.no + '</button>';
    $('#inspectorBody').innerHTML =
      '<div class="state-legend" style="margin-bottom:8px">' + chip(f.state) + (f.autoKey ? '<span class="chip-state ' + (autoOn ? 'auto' : 'optional') + '">' + (autoOn ? 'AUTO FROM BLEND' : 'MANUAL') + '</span>' : '') + (f.stale ? chip('STALE') : '') + (f.missing ? '<span class="chip-state missing">MISSING</span>' : '') + (f.reviewed ? '<span class="pill ok">reviewed</span>' : '') + '</div>' +
      '<p class="small"><b>Why this state:</b> ' + esc(f.reason || 'No reason recorded.') + '</p>' +
      '<div class="kv"><div>Source</div><div>' + esc(f.source || '—') + '</div>' +
      '<div>Required if</div><div>' + esc(f.requiredIf || 'always active') + '</div>' +
      '<div>Current value</div><div class="wide"><pre>' + esc(typeof f.value === 'boolean' ? (f.value ? 'yes' : 'no') : (f.value || '—')) + '</pre></div>' +
      '<div>Derives from</div><div class="small">' + esc((f.derives || []).join('; ') || '—') + '</div>' +
      '<div>Feeds</div><div class="small">' + esc((f.feeds || []).map(function (x) { return '§' + x; }).join(', ') || '—') + '</div></div>' +
      '<h4 style="font-size:12px;margin:12px 0 5px">Audit trail</h4>' + auditRows(f.id) +
      '<div class="actions" style="display:flex;gap:7px;flex-wrap:wrap;margin-top:12px">' + tools + '</div>';
    openDialog('inspector');
  }
  function openDerivation(i) {
    var h = M.hazards[i]; if (!h) return;
    $('#inspectorTitle').textContent = 'Derivation · ' + h.label;
    $('#inspectorBody').innerHTML =
      '<div class="state-legend" style="margin-bottom:8px">' + chip('AUTO') + '<span class="pill">' + esc(h.signal) + '</span>' +
      (h.pictos || []).map(function (p) { return '<span class="pill">' + esc(p) + '</span>'; }).join('') + '</div>' +
      '<div class="kv"><div>H code(s)</div><div class="wide">' + esc((h.h || []).join(' + ')) + '</div>' +
      '<div>Basis</div><div class="wide small">' + esc(h.basis || '—') + '</div>' +
      '<div>Arithmetic</div><div class="wide"><pre>' + esc(h.arithmetic || 'No arithmetic — rule applied directly.') + '</pre></div>' +
      '<div>Target organs</div><div>' + esc((h.targets || []).join(', ') || '—') + '</div>' +
      '<div>Feeds</div><div class="small">' + esc((h.feeds || []).map(function (x) { return '§' + x; }).join(', ')) + '</div></div>' +
      '<p class="small muted" style="margin-top:8px">This is the audit trail for the class. The clean PDF prints the conclusion; the audit PDF prints this arithmetic.</p>';
    openDialog('inspector');
  }

  /* ---------------- custom component ---------------- */
  function updateCustomPreview() {
    var box = $('#customHPreview');
    var casEl = $('#cfCas'), casHint = $('#cfCasHint');
    if (casEl && casHint) {
      var cs = D.casStatus(casEl.value);
      casHint.textContent = !String(casEl.value || '').trim()
        ? 'Format 67-64-1; the check digit is validated when you save.'
        : (cs.ok ? 'CAS valid: ' + cs.normalized + '.' : 'Invalid CAS: ' + cs.reason);
      casHint.className = 'sub' + (String(casEl.value || '').trim() && !cs.ok ? ' bad' : '');
    }
    if (!box) return;
    var vals = $$('#cfClasses input:checked').map(function (i) { return i.value; });
    var map = { skinCorr1: 'H314', eyeDam1: 'H318', eyeIrrit2: 'H319', skinIrrit2: 'H315', skinSens1: 'H317', stotSe1: 'H370', stotSe2: 'H371', stotSe3: 'H336', carc1B: 'H350' };
    var codes = vals.map(function (v) { return (D.HAZ[v] && D.HAZ[v].h) || map[v] || ''; }).filter(Boolean);
    var scl = $('#cfSclClass');
    var extra = '';
    if (scl && scl.value) {
      var min = ($('#cfSclMin') || {}).value || '?';
      var max = ($('#cfSclMax') || {}).value || '';
      extra = ' · SCL ' + scl.value + ' ' + min + (max ? '–<' + max : '+') + ' %';
    }
    box.textContent = 'Auto H codes: ' + (codes.length ? D.util.uniq(codes).join(', ') : 'none selected') + extra + '. Custom data stays Tier C until confirmed.';
    var gh = $('#cfGroupHint');
    if (gh) {
      var picked = $$('#cfGroups input:checked').map(function (i) { return i.value; });
      var inferred = D.inferReactive({
        name: ($('#cfName') || {}).value || '',
        formula: ($('#cfFormula') || {}).value || '',
        synonyms: ($('#cfSyn') || {}).value || ''
      });
      gh.textContent = picked.length
        ? 'Selected groups override detection: ' + picked.join(', ') + '.'
        : (inferred.length ? 'Detected groups: ' + inferred.join(', ') + '. Tick a box to override.' : 'No reactive group detected. Tick the group that applies if this substance is acidic, basic, oxidising, etc.');
    }
  }
  function onCustomSubmit(e) {
    e.preventDefault();
    var form = e.currentTarget, fd = new FormData(form);
    var g = function (k) { var v = fd.get(k); return v == null ? '' : String(v); };
    if (!g('name').trim()) { toast('A component name is required', 'bad'); return; }
    var casInfo = D.casStatus(g('cas'));
    if (g('cas').trim() && !casInfo.ok) { toast('CAS ' + g('cas').trim() + ' is not valid: ' + casInfo.reason, 'bad'); return; }
    var f = {
      name: g('name'), cas: casInfo.ok ? casInfo.normalized : '', ec: g('ec'), index: g('index'), synonyms: g('synonyms'),
      formula: g('formula'), mw: g('mw'), form: g('form'), role: g('role'),
      flash: g('flash'), bp: g('bp'), storeMin: g('storeMin'), storeMax: g('storeMax'),
      freeze: g('freeze'), decomp: g('decomp'),
      classes: fd.getAll('classes'), sclClass: g('sclClass'), sclH: g('sclH'),
      sclMin: g('sclMin'), sclMax: g('sclMax'), targets: g('targets'),
      ate_oral: g('ate_oral'), ate_dermal: g('ate_dermal'), ate_vapour: g('ate_vapour'), ate_dust: g('ate_dust'),
      inhibitor: g('inhibitor'), waste: g('waste'), sourceNote: g('sourceNote'),
      flam: !!fd.get('flam'), oxidiser: !!fd.get('oxidiser'), waterReactive: !!fd.get('waterReactive'),
      peroxideFormer: !!fd.get('peroxideFormer'), noMetal: !!fd.get('noMetal'), noAluminium: !!fd.get('noAluminium'),
      groups: fd.getAll('groups')
    };
    var comp = D.makeCustom(f);
    comp.confirmed = !!fd.get('confirmData');
    S.custom = S.custom || [];
    S.custom.push(comp);
    logAudit('component-library', { field: 'custom', after: comp.name + ' (' + comp.id + ')', note: comp.confirmed ? 'Tier C user-supplied component created and confirmed' : 'Tier C user-supplied component created' });
    if (comp.confirmed) logAudit('component-confirm', { field: 'custom:' + comp.id, after: 'Tier C confirmed at creation', note: 'User confirmed the unverified record while adding it' });
    if (fd.get('addToBlend')) {
      var remaining = Math.max(0, 100 - M.sum);
      var pct = remaining > 0 ? Math.min(10, Math.round(remaining * 100) / 100) : 10;
      S.components.push({ id: comp.id, pct: pct, lo: '', hi: '', mode: 'exact' });
    }
    form.reset();
    updateCustomPreview();
    closeDialog('customDialog');
    initPicker();
    recompute({ upstream: true, control: 'components', impact: 16, note: 'Tier C component added' });
    toast(comp.confirmed ? 'Unlisted component saved and confirmed. Reactive groups: ' + (comp.reactive.join(', ') || 'none detected') + '.' : 'Unlisted component saved. Confirm it before export. Reactive groups: ' + (comp.reactive.join(', ') || 'none detected') + '.', comp.confirmed ? 'ok' : '');
  }

  /* ---------------- actions ---------------- */
  function identityFlag(id) {
    if (id === 'tradeName') return 'nameAuto';
    if (id === 'productCode') return 'codeAuto';
    if (id === 'recommendedUse') return 'useAuto';
    return '';
  }
  function setView(name, skipHash) {
    var ids = ['builder', 'sections', 'explain', 'validation', 'library', 'matrix', 'regions', 'guide'];
    if (ids.indexOf(name) < 0) name = 'builder';
    ids.forEach(function (id) {
      var v = document.getElementById('view-' + id);
      if (v) v.classList.toggle('hidden', id !== name);
    });
    $$('.nav-btn').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-view') === name); });
    if (!skipHash) {
      try { history.replaceState(null, '', '#' + name); } catch (e) { /* file mode */ }
    }
    if (name === 'validation') renderValidation();
    if (name === 'library') renderLibrary();
    if (name === 'matrix') renderMatrix();
    if (name === 'regions') renderRegions();
    if (name === 'sections') renderSections();
    if (name === 'explain') renderExplain();
  }
  function jumpToSection(no) {
    setView('sections', true);
    var el = document.getElementById('sec-' + no);
    if (el) setTimeout(function () { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 40);
  }
  function acceptField(key) {
    var parts = String(key).split(':'), sec = Number(parts[0]), id = parts[1];
    var flag = identityFlag(id);
    if (flag) {
      S.identity = S.identity || { nameAuto: true, codeAuto: true, useAuto: true };
      S.identity[flag] = true;
      delete S.fields[id];
    }
    S.confirmed[id] = true;
    S.acks = {};
    logAudit('accept', { section: sec, field: id, after: flag ? 'suggestion accepted (auto from blend)' : 'suggestion accepted' });
    recompute({});
    closeDialog('inspector');
    toast('Suggestion accepted', 'ok');
  }
  function revertField(key) {
    var parts = String(key).split(':'), sec = Number(parts[0]), id = parts[1];
    if (!hasOwn(S.fields, id)) return;
    var before = S.fields[id];
    var flag = identityFlag(id);
    if (flag) {
      S.identity = S.identity || { nameAuto: true, codeAuto: true, useAuto: true };
      S.identity[flag] = true;
    }
    delete S.fields[id];
    delete S.confirmed[id];
    S.acks = {};
    logAudit('revert', { section: sec, field: id, before: before, after: flag ? 'auto from blend' : 'engine suggestion' });
    recompute({});
    closeDialog('inspector');
    toast(flag ? 'Field back on Auto from blend' : 'Field reverted to the engine suggestion');
  }
  function setIdentityAuto(key) {
    var parts = String(key).split(':'), sec = Number(parts[0]), id = parts[1];
    var flag = identityFlag(id);
    if (!flag) return;
    S.identity = S.identity || { nameAuto: true, codeAuto: true, useAuto: true };
    S.identity[flag] = true;
    delete S.fields[id];
    delete S.confirmed[id];
    S.acks = {};
    logAudit('identity-auto', { section: sec, field: id, after: 'auto from blend' });
    recompute({});
    toast('Field back on Auto from blend', 'ok');
  }
  function acceptAll() {
    var n = 0;
    M.sections.forEach(function (s) {
      s.fields.forEach(function (f) { if (f.state === 'CONFIRM' && f.active) { S.confirmed[f.id] = true; n++; } });
    });
    S.stale = false;
    S.acks = {};
    logAudit('accept-all', { field: 'confirmations', after: n + ' suggestions accepted' });
    recompute({});
    toast(n + ' suggestions accepted', 'ok');
  }
  function ackWarning(id) {
    if (!id) return;
    S.acks = S.acks || {};
    S.acks[id] = new Date().toISOString();
    logAudit('warning-ack', { field: id, after: 'warning acknowledged' });
    recompute({});
    toast('Warning ' + id + ' acknowledged', 'ok');
  }
  function blendExceptionChanged(el) {
    var key = el.getAttribute('data-blend');
    if (!key) return;
    var val = el.type === 'checkbox' ? el.checked : el.value;
    S.blendException = S.blendException || { protocol: '', reason: '', controls: '', confirmed: false };
    var before = S.blendException[key];
    S.blendException[key] = val;
    logAudit('blend-exception', { field: key, before: before, after: val });
    var active = document.activeElement;
    var activeKey = active && active.getAttribute ? active.getAttribute('data-blend') : null;
    var selStart = active && active.selectionStart != null ? active.selectionStart : null;
    var selEnd = active && active.selectionEnd != null ? active.selectionEnd : null;
    recompute({});
    if (activeKey) {
      var next = document.querySelector('[data-blend="' + activeKey + '"]');
      if (next && next.focus) {
        next.focus();
        if (selStart != null && next.setSelectionRange) {
          try { next.setSelectionRange(selStart, selEnd); } catch (e) { /* not a text field */ }
        }
      }
    }
    if (key === 'confirmed' && val) toast('Exceptional blend protocol recorded', 'ok');
  }
  function setBlendPct(value) {
    if (S.components.length < 2) return;
    var a = clamp(Number(value), 0, 100);
    a = Math.round(a * 10) / 10;
    S.components[0].pct = a;
    S.components[1].pct = Math.round((100 - a) * 10) / 10;
    S.lastChanged = 'components';
    M = D.compute(S);
    D.applyIdentity(S, M);
    S.regionMeta = M.regionMeta;
    D.buildSections(M);
    applyConfirmState(M);
    V = D.validate(M);
    saveState();
    updateChrome();
    renderClassification();
    renderGate();
    renderFpBox();
    renderExplain();
  }
  function controlChanged(el) {
    var key = el.getAttribute('data-ctrl'); if (!key) return;
    var raw = el.type === 'checkbox' ? el.checked : el.value;
    var val = raw;
    if (['packSize', 'ambientMin', 'ambientMax', 'flash', 'mixtureBp', 'inhibitorPpm'].indexOf(key) >= 0) {
      val = raw === '' ? '' : Number(raw);
    }
    var before = S[key];
    if (key === 'region') {
      if (val === S.region) return;
      S.region = val;
      delete S.fields.emergency;
      delete S.fields.wasteCode;
      delete S.fields.localLanguageRef;
      toast('Region switched to ' + D.REGIONS[val].label, 'ok');
    } else if (key === 'storageRegime') {
      S.storageRegime = val;
      var bands = { ambient: [15, 25], controlled: [15, 25], cold: [2, 8], warehouse: [5, 30] };
      if (bands[val]) { S.ambientMin = bands[val][0]; S.ambientMax = bands[val][1]; }
    } else if (key === 'flash') {
      S.flash = val;
      /* A measured flash point belongs to the composition that was on screen
         when it was entered. The signature makes it stale after any change. */
      S.flashFor = val === '' ? '' : D.compSignature(S);
    } else {
      S[key] = val;
    }
    S.lastChanged = key;
    logAudit('control', { field: key, before: before, after: val });
    recompute({ upstream: true, control: key, impact: D.IMPACT[key] || 1, note: 'Control changed: ' + key });
  }
  function fieldChanged(el) {
    var id = el.getAttribute('data-field'), sec = Number(el.getAttribute('data-sec'));
    if (!id) return;
    var val = el.type === 'checkbox' ? el.checked : el.value;
    var flag = identityFlag(id);
    if (flag) {
      S.identity = S.identity || { nameAuto: true, codeAuto: true, useAuto: true };
      S.identity[flag] = false;
    }
    if (id === 'balanceNature') {
      S.balance = val;
      S.lastChanged = 'balance';
      logAudit('field-edit', { section: sec, field: id, before: M.balance, after: val });
      recompute({ upstream: true, control: 'balance', impact: D.IMPACT.balance || 2, note: 'Balance nature set in §3' });
      return;
    }
    var before = S.fields[id];
    S.fields[id] = val;
    S.acks = {};
    if (el.getAttribute('data-state') === 'CONFIRM') S.confirmed[id] = true;
    S.lastChanged = 'field:' + id;
    logAudit('field-edit', { section: sec, field: id, before: before, after: val });
    recompute({});
  }
  function applyFieldSuggestion(token) {
    var parts = String(token || '').split(':');
    var sec = Number(parts[0]), id = parts[1], idx = Number(parts[2]);
    var section = (M.sections || []).filter(function (s) { return s.no === sec; })[0];
    var f = section && section.fields.filter(function (x) { return x.id === id; })[0];
    if (!f || !f.suggest || !f.suggest[idx]) return;
    var before = S.fields[id];
    S.fields[id] = f.suggest[idx];
    S.acks = {};
    if (f.state === 'CONFIRM') S.confirmed[id] = true;
    S.lastChanged = 'field:' + id;
    logAudit('field-fill', { section: sec, field: id, before: before, after: S.fields[id] });
    recompute({});
  }
  function doExport(kind) {
    if (!V) recompute({});
    if (kind === 'voluntary') {
      if (typeof D.exportPdf !== 'function') { toast('The PDF module is not loaded.', 'bad'); return; }
      try {
        var vres = D.exportPdf('voluntary', S, M);
        if (vres && vres.ok === false) { toast(vres.message || 'PDF generation failed', 'bad'); return; }
        toast('Voluntary product information sheet generated' + (vres && vres.pages ? ' · ' + vres.pages + ' pages' : '') + ' — not an SDS', 'ok');
      } catch (verr) {
        console.error(verr);
        toast('PDF generation failed: ' + verr.message, 'bad');
      }
      return;
    }
    if (kind === 'clean' && M.gate && (M.gate.closed || M.gate.status === 'pending')) {
      var legalWhy = M.gate.closed
        ? 'no SDS is legally required for this product in ' + M.gate.regionLabel
        : (M.gate.blocks || []).join(' · ');
      setView('builder');
      toast('Compliant SDS blocked: ' + legalWhy + '. Use the voluntary information sheet.', 'bad');
      return;
    }
    if (!V.exportable) {
      var why = [];
      if (V.fails) why.push(V.fails + ' DYN failure' + (V.fails === 1 ? '' : 's'));
      if (V.missing) why.push(V.missing + ' missing field' + (V.missing === 1 ? '' : 's'));
      if (V.unacked) why.push(V.unacked + ' unacknowledged warning' + (V.unacked === 1 ? '' : 's'));
      setView('validation');
      toast('Export blocked: ' + why.join(' · ') + '. Resolve them first.', 'bad');
      return;
    }
    if (typeof D.exportPdf !== 'function') { toast('The PDF module is not loaded.', 'bad'); return; }
    try {
      var res = D.exportPdf(kind, S, M);
      if (res && res.ok === false) { toast(res.message || 'PDF generation failed', 'bad'); return; }
      toast((kind === 'audit' ? 'Audit report' : 'Clean SDS') + ' PDF generated' + (res && res.pages ? ' · ' + res.pages + ' pages' : ''), 'ok');
    } catch (err) {
      console.error(err);
      toast('PDF generation failed: ' + err.message, 'bad');
    }
  }
  function demoBase() {
    var st = D.defaultState();
    st.region = S.region;
    st.user = S.user;
    st.packSize = S.packSize;
    st.packUnit = S.packUnit;
    st.packaging = S.packaging;
    st.storageRegime = S.storageRegime;
    st.ambientMin = S.ambientMin;
    st.ambientMax = S.ambientMax;
    st.transportMode = S.transportMode;
    st.wasteRoute = S.wasteRoute;
    st.dataConfidence = S.dataConfidence;
    st.su = S.su; st.proc = S.proc; st.pc = S.pc; st.erc = S.erc;
    st.custom = clone(S.custom || []);
    st.audit = S.audit || [];
    st.cascade = S.cascade || 0;
    st.identity = clone(S.identity || { nameAuto: true, codeAuto: true, useAuto: true });
    if (st.identity.nameAuto === false) st.fields.tradeName = S.fields.tradeName;
    if (st.identity.codeAuto === false) st.fields.productCode = S.fields.productCode;
    if (st.identity.useAuto === false) st.fields.recommendedUse = S.fields.recommendedUse;
    st.productType = 'mixture';
    st.form = 'liquid';
    st.confirmed = {};
    st.stale = true;
    return st;
  }
  function loadDemo(id) {
    var st = demoBase();
    if (id === 'ae') {
      st.components = [{ id: 'acetone', pct: 70, lo: '', hi: '', mode: 'exact' }, { id: 'ethanol', pct: 30, lo: '', hi: '', mode: 'exact' }];
      st.flash = -18; st.balance = 'unknown';
    } else if (id === 'aem') {
      st.components = [{ id: 'acetone', pct: 60, lo: '', hi: '', mode: 'exact' }, { id: 'ethanol', pct: 38, lo: '', hi: '', mode: 'exact' }, { id: 'methanol', pct: 2, lo: '', hi: '', mode: 'exact' }];
      st.flash = -18; st.balance = 'unknown';
    } else if (id.indexOf('h2o2-') === 0) {
      var pct = Number(id.split('-')[1]);
      st.components = [{ id: 'h2o2', pct: pct, lo: '', hi: '', mode: 'exact' }];
      st.balance = 'water'; st.flash = '';
      st.fields.wasteCode = '16 09 03*';
    } else if (id === 'caustic') {
      st.components = [{ id: 'acetone', pct: 70, lo: '', hi: '', mode: 'exact' }, { id: 'naoh', pct: 30, lo: '', hi: '', mode: 'exact' }];
      st.flash = -18; st.balance = 'unknown';
    } else if (id === 'caustic-h2o2') {
      st.components = [{ id: 'h2o2', pct: 30, lo: '', hi: '', mode: 'exact' }, { id: 'naoh', pct: 20, lo: '', hi: '', mode: 'exact' }];
      st.flash = ''; st.balance = 'water';
      st.fields.wasteCode = '06 02 04*';
    } else if (id === 'water') {
      st.components = [{ id: 'water', pct: 100, lo: '', hi: '', mode: 'exact' }];
      st.productType = 'substance'; st.form = 'liquid'; st.flash = ''; st.balance = 'water';
    } else if (id === 'mek') {
      st.components = [{ id: 'mek', pct: 100, lo: '', hi: '', mode: 'exact' }];
      st.productType = 'substance'; st.form = 'liquid'; st.flash = ''; st.balance = 'organic';
      st.tierCConfirmed = {};
    } else if (id === 'mek-water') {
      st.components = [{ id: 'mek', pct: 70, lo: '', hi: '', mode: 'exact' }, { id: 'water', pct: 30, lo: '', hi: '', mode: 'exact' }];
      st.flash = ''; st.balance = 'water';
    }
    st.flashFor = st.flash === '' ? '' : D.compSignature(st);
    S = st;
    logAudit('demo', { field: 'state', after: id, note: 'Demonstration blend loaded' });
    recompute({ upstream: true, control: 'demo', impact: 16, note: 'Demo loaded: ' + id });
    toast('Demo loaded: ' + id, 'ok');
  }
  function resetState() {
    if (!window.confirm('Reset the working draft to the default acetone 70 / ethanol 30 demonstration? The audit trail will be cleared.')) return;
    S = D.defaultState();
    S.audit = [];
    logAudit('reset', { field: 'state', after: 'default', note: 'Working draft reset' });
    recompute({ upstream: true, control: 'reset', impact: 0, note: 'Draft reset' });
    initPicker();
    toast('Draft reset to the default demonstration', 'ok');
  }

  /* ---------------- render all ---------------- */
  function updateChrome() {
    var r = S.regionMeta;
    var rp = $('#regionPill'); if (rp) rp.textContent = r.label;
    var sp = $('#schemaPill'); if (sp) sp.textContent = M.schemaCount + ' leaf fields · ' + r.schema.split('(')[0].trim();
    var cp = $('#cascadePill'); if (cp) cp.textContent = 'Cascade: ' + (S.cascade || 0) + ' updates';
    var fc = $('#factComponents'); if (fc) fc.textContent = 'Components: ' + M.comps.length + ' · Σ ' + fmt(M.sum, 2) + ' %';
    var fs = $('#factSchema'); if (fs) fs.textContent = 'Schema: ' + M.schemaCount + ' leaves · ' + r.short;
    var fh = $('#factHazards'); if (fh) fh.textContent = 'H / EUH: ' + M.hList.length + ' · ' + (M.pictos.length || 0) + ' pictogram' + (M.pictos.length === 1 ? '' : 's');
    var fd = $('#factStatus'); if (fd) fd.textContent = 'Draft: ' + (V.exportable ? 'exportable' : V.blocking + ' blocking');
    var ts = $('#toolStatus'), tt = $('#toolStatusText');
    if (ts && tt) {
      ts.classList.toggle('blocked', !V.exportable);
      tt.textContent = V.exportable ? ('Draft exportable · ' + V.warns + ' warning' + (V.warns === 1 ? '' : 's')) : (V.blocking + ' blocking item' + (V.blocking === 1 ? '' : 's'));
    }
  }
  function renderAll() {
    updateChrome();
    renderRail();
    renderComposer();
    renderBlend();
    renderClassification();
    renderContext();
    renderGate();
    renderFpBox();
    renderLedger();
    renderSections();
    renderExplain();
    renderValidation();
    renderLibrary();
    renderMatrix();
    renderRegions();
  }

  /* ---------------- events ---------------- */
  function bindStatic() {
    [['btnExportClean', 'clean'], ['btnExportClean2', 'clean'], ['btnExportAudit', 'audit'], ['btnExportAudit2', 'audit']].forEach(function (p) {
      var el = document.getElementById(p[0]);
      if (el) el.addEventListener('click', function () { doExport(p[1]); });
    });
    var reset = $('#btnReset'); if (reset) reset.addEventListener('click', resetState);
    var theme = $('#btnTheme'); if (theme) theme.addEventListener('click', toggleTheme);
    var norm = $('#normaliseBtn'); if (norm) norm.addEventListener('click', normaliseBlend);
    var clear = $('#btnClearBlend'); if (clear) clear.addEventListener('click', clearBlend);
    ['btnAddCustom', 'btnAddCustom2'].forEach(function (id) {
      var el = $('#' + id);
      if (el) el.addEventListener('click', function () { updateCustomPreview(); openDialog('customDialog'); });
    });
    var accept = $('#btnAcceptAll'); if (accept) accept.addEventListener('click', acceptAll);
    var back = $('#btnBackBuilder'); if (back) back.addEventListener('click', function () { setView('builder'); });
    var open = $('#btnOpenVal'); if (open) open.addEventListener('click', function () { setView('validation'); });
    var tests = $('#btnRunTests'); if (tests) tests.addEventListener('click', runTests);
    var search = $('#libSearch'); if (search) search.addEventListener('input', renderLibrary);
    var filter = $('#libFilter'); if (filter) filter.addEventListener('change', renderLibrary);
    var form = $('#customForm'); if (form) form.addEventListener('submit', onCustomSubmit);
    var classes = $('#cfClasses'); if (classes) classes.addEventListener('change', updateCustomPreview);
    var groups = $('#cfGroups'); if (groups) groups.addEventListener('change', updateCustomPreview);
    ['cfName', 'cfFormula', 'cfSyn', 'cfCas'].forEach(function (id) {
      var el = $('#' + id);
      if (el) el.addEventListener('input', updateCustomPreview);
      if (el) el.addEventListener('change', updateCustomPreview);
    });
    ['cfSclClass', 'cfSclMin', 'cfSclMax'].forEach(function (id) {
      var el = $('#' + id);
      if (el) el.addEventListener('input', updateCustomPreview);
      if (el) el.addEventListener('change', updateCustomPreview);
    });
  }
  function onClick(e) {
    var t = e.target;
    var sug = t.closest ? t.closest('[data-suggest]') : null;
    if (sug) { applyFieldSuggestion(sug.getAttribute('data-suggest')); return; }
    var view = t.closest ? t.closest('[data-view]') : null;
    if (view) { setView(view.getAttribute('data-view')); return; }
    var demo = t.closest ? t.closest('[data-demo]') : null;
    if (demo) { loadDemo(demo.getAttribute('data-demo')); return; }
    var go = t.closest ? t.closest('[data-goview]') : null;
    if (go) { setView(go.getAttribute('data-goview')); return; }
    var bg = t.closest ? t.closest('[data-blendgoto]') : null;
    if (bg) {
      setView('builder');
      var card = document.getElementById('blendCard');
      if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    var bc = t.closest ? t.closest('[data-blendclear]') : null;
    if (bc) {
      S.blendException = { protocol: '', reason: '', controls: '', confirmed: false };
      logAudit('blend-exception', { field: 'exception', before: 'recorded', after: 'cleared' });
      recompute({});
      toast('Exceptional blend protocol cleared');
      return;
    }
    var insp = t.closest ? t.closest('[data-inspect]') : null;
    if (insp) { var p = insp.getAttribute('data-inspect').split(':'); openInspector(p[0], p[1]); return; }
    var deriv = t.closest ? t.closest('[data-deriv]') : null;
    if (deriv) { openDerivation(Number(deriv.getAttribute('data-deriv'))); return; }
    var jump = t.closest ? t.closest('[data-jump]') : null;
    if (jump) { e.preventDefault(); jumpToSection(Number(jump.getAttribute('data-jump'))); return; }
    var exp = t.closest ? t.closest('[data-export]') : null;
    if (exp) { doExport(exp.getAttribute('data-export')); return; }
    var rm = t.closest ? t.closest('[data-remove]') : null;
    if (rm) {
      var ix = Number(rm.getAttribute('data-remove'));
      var row = S.components[ix];
      if (row) {
        var c = D.compById(row.id, S.custom);
        S.components.splice(ix, 1);
        logAudit('component-remove', { field: 'components', before: c ? c.name : row.id, after: 'removed' });
        recompute({ upstream: true, control: 'components', impact: 12, note: 'Component removed' });
      }
      return;
    }
    var acc = t.closest ? t.closest('[data-accept]') : null;
    if (acc) { acceptField(acc.getAttribute('data-accept')); return; }
    var ack = t.closest ? t.closest('[data-ack]') : null;
    if (ack) { ackWarning(ack.getAttribute('data-ack')); return; }
    var rev = t.closest ? t.closest('[data-revert]') : null;
    if (rev) { revertField(rev.getAttribute('data-revert')); return; }
    var auto = t.closest ? t.closest('[data-auto]') : null;
    if (auto) { setIdentityAuto(auto.getAttribute('data-auto')); return; }
    var add = t.closest ? t.closest('[data-addcomp]') : null;
    if (add) { addComponent(add.getAttribute('data-addcomp')); return; }
    var tc = t.closest ? t.closest('[data-confirm-tierc]') : null;
    if (tc) {
      var tcid = tc.getAttribute('data-confirm-tierc');
      if (typeof D.a1ConfirmTierC === 'function') D.a1ConfirmTierC(S, tcid);
      logAudit('tier-c-confirm', { field: 'tierC:' + tcid, after: 'confirmed', note: 'Tier C OEL values confirmed by the user' });
      recompute({});
      toast('Tier C OELs confirmed for ' + tcid + '. The OELs remain user-confirmed values.', 'ok');
      return;
    }
    var conf = t.closest ? t.closest('[data-confirmcomp]') : null;
    if (conf) {
      var id = conf.getAttribute('data-confirmcomp');
      var comp = (S.custom || []).filter(function (x) { return x.id === id; })[0];
      if (comp) {
        comp.confirmed = true;
        logAudit('component-confirm', { field: 'custom:' + id, after: 'Tier C confirmed', note: 'User confirmed the unverified record' });
        recompute({});
        toast(comp.name + ' marked as confirmed (still user-supplied)', 'ok');
      }
      return;
    }
    var reg = t.closest ? t.closest('[data-region]') : null;
    if (reg) {
      var key = reg.getAttribute('data-region');
      if (key !== S.region) {
        S.region = key;
        delete S.fields.emergency;
        delete S.fields.wasteCode;
        delete S.fields.localLanguageRef;
        S.lastChanged = 'region';
        logAudit('control', { field: 'region', after: key });
        recompute({ upstream: true, control: 'region', impact: D.IMPACT.region, note: 'Region selected from card' });
        setView('builder');
        toast('Region switched to ' + D.REGIONS[key].label, 'ok');
      }
      return;
    }
    var flash = t.closest ? t.closest('[data-goto-flash]') : null;
    if (flash) {
      setView('builder', true);
      setTimeout(function () {
        var el = $('#ctrl-flash');
        if (el) { el.focus(); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      }, 50);
      return;
    }
    var cl = t.closest ? t.closest('[data-close]') : null;
    if (cl) { closeDialog(cl.getAttribute('data-close')); return; }
  }
  function onKeydown(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var row = e.target.closest ? e.target.closest('.ledger-row[data-jump], .region-card[data-region]') : null;
    if (!row) return;
    e.preventDefault();
    if (row.hasAttribute('data-jump')) jumpToSection(Number(row.getAttribute('data-jump')));
    else {
      var key = row.getAttribute('data-region');
      if (key && key !== S.region) {
        S.region = key;
        delete S.fields.emergency; delete S.fields.wasteCode; delete S.fields.localLanguageRef;
        logAudit('control', { field: 'region', after: key });
        recompute({ upstream: true, control: 'region', impact: D.IMPACT.region, note: 'Region selected from card' });
        toast('Region switched to ' + D.REGIONS[key].label, 'ok');
      }
    }
  }
  function onChange(e) {
    if (e.target && e.target.id === 'deltaSlider') {
      logAudit('compare-slider', { field: 'components', after: (S.components[0] || {}).pct + ' / ' + (S.components[1] || {}).pct, note: 'Compare & Explain slider moved' });
      renderAll();
      return;
    }
    var ctl = e.target.closest ? e.target.closest('[data-ctrl]') : null;
    if (ctl) { controlChanged(ctl); return; }
    var blend = e.target.closest ? e.target.closest('[data-blend]') : null;
    if (blend) { blendExceptionChanged(blend); return; }
    var fld = e.target.closest ? e.target.closest('[data-field]') : null;
    if (fld) { fieldChanged(fld); return; }
    var row = e.target.closest ? e.target.closest('[data-row]') : null;
    if (row) {
      rowChanged(Number(row.getAttribute('data-row')), row.getAttribute('data-part'), row.value);
      return;
    }
  }
  function onInput(e) {
    if (e.target && e.target.id === 'deltaSlider') { setBlendPct(e.target.value); return; }
    var slider = e.target.closest ? e.target.closest('[data-part="slider"]') : null;
    if (slider) { liveSlider(Number(slider.getAttribute('data-row')), slider.value); }
  }
  function bindEvents() {
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('input', onInput);
    document.addEventListener('keydown', onKeydown);
    window.addEventListener('hashchange', function () {
      var h = location.hash.replace('#', '');
      if (['builder', 'sections', 'explain', 'validation', 'library', 'matrix', 'regions', 'guide'].indexOf(h) >= 0) setView(h, true);
    });
    bindStatic();
  }

  /* ---------------- boot ---------------- */
  function boot() {
    S = loadState();
    S.audit = S.audit || [];
    S.regionMeta = D.REGIONS[S.region] || D.REGIONS.global;
    if (!S.regionMeta) { S.region = 'global'; S.regionMeta = D.REGIONS.global; }
    syncThemeButton();
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onScheme = function (e) {
        var saved = null;
        try { saved = localStorage.getItem('sdsd_theme'); } catch (err) { /* private mode */ }
        if (!saved) applyTheme(e.matches ? 'dark' : 'light', { persist: false });
      };
      if (mq.addEventListener) mq.addEventListener('change', onScheme);
      else if (mq.addListener) mq.addListener(onScheme);
    }
    bindEvents();
    initPicker();
    recompute({ noRender: true });
    renderAll();
    var h = location.hash.replace('#', '');
    setView(['builder', 'sections', 'explain', 'validation', 'library', 'matrix', 'regions', 'guide'].indexOf(h) >= 0 ? h : 'builder', true);
    if (!h) { try { history.replaceState(null, '', '#builder'); } catch (e) { /* file mode */ } }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
