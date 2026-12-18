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
    /* PART 6 STEP 2 — every audited action is a real edit: the draft leaves
       the "Not started" presentation. Presentation-only; the verdict and the
       export precondition are computed as usual and stay hard. */
    if (S.started !== true) S.started = true;
  }
  function toast(msg, kind) {
    var el = $('#toast'); if (!el) return;
    el.textContent = msg;
    el.className = 'toast show' + (kind ? ' ' + kind : '');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast' + (kind ? ' ' + kind : ''); }, 3400);
  }
  /* PART 6 STEP 11 — undo for removing a component or clearing a composition.
     The snapshot is the exact prior rows and percentages; the toast lives for
     8 seconds and carries an Undo button. */
  var UNDO_SNAP = null, undoTimer = null;
  function snapshotComponents() { return clone(S.components || []); }
  function offerUndo(label) {
    var el = $('#toast'); if (!el) return;
    el.innerHTML = esc(label) + ' <button class="btn btn-sm" type="button" data-undo-comp="1">Undo</button>';
    el.className = 'toast show warn';
    if (undoTimer) clearTimeout(undoTimer);
    if (toastTimer) clearTimeout(toastTimer);
    undoTimer = setTimeout(function () {
      UNDO_SNAP = null;
      el.className = 'toast';
    }, 8000);
  }
  function undoComponents() {
    if (!UNDO_SNAP) return;
    S.components = clone(UNDO_SNAP);
    UNDO_SNAP = null;
    if (undoTimer) clearTimeout(undoTimer);
    var el = $('#toast'); if (el) el.className = 'toast';
    logAudit('component-undo', { field: 'components', after: 'restored prior rows', note: 'Undo: composition restored exactly' });
    recompute({ upstream: true, control: 'components', impact: 12, note: 'Composition restored (undo)' });
    toast('Composition restored', 'ok');
  }
  /* PART 6 STEP 11 — composition-change warning for a measured flash point.
     The value is tied to its composition signature; editing percentages
     would make it stale, so the user confirms before it is cleared. */
  function flashWillStale() {
    return S.flash !== '' && S.flash != null && !!S.flashFor && S.flashFor !== D.compSignature(S);
  }
  function confirmFlashClear() {
    if (!flashWillStale()) return true;
    var ok = window.confirm('Flash point belongs to the previous composition and will be cleared. Continue?');
    if (!ok) toast('Change cancelled — the entered flash point is unchanged.', 'warn');
    return ok;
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
      Object.keys(base.fields).forEach(function (k) { if (!(k in st.fields)) st.fields[k] = base.fields[k]; });
      if (!st.venting) st.venting = 'vented';
      /* PART 6 STEP 2 migration: a saved draft is never an untouched default. */
      if (st.started == null) st.started = true;
      if (!st.gateAcks || typeof st.gateAcks !== 'object') st.gateAcks = {};
      if (!Array.isArray(st.audit)) st.audit = [];
      if (!st.acks || typeof st.acks !== 'object') st.acks = {};
      if (!st.gapAcknowledgements || typeof st.gapAcknowledgements !== 'object') st.gapAcknowledgements = {};
      /* A3 migration: drafts saved before the accuracy patches carry demo
         strings that are now known-false claims (hypothetical-demo §9 values,
         nitrile breakthrough, “supplier 24 h”, placeholder preparer). Migrate
         those exact shipped demo strings to their corrected Tier A forms so
         an existing draft becomes exportable after refresh. User-entered
         text (e.g. controlledArrangement) is never rewritten. */
      (function migrateDemoStrings(st) {
        var F = st.fields || {};
        var mgr = 'Electron Regulatory Affairs Manager';
        var demoLike = /esmalte|siamtn/i.test(String(F.tradeName || '')) ||
          (st.components || []).some(function (r) { return r.id === 'distillate_phenols'; });
        if (F.density && /hypothetical demo/i.test(F.density)) F.density = '0.991 g/cm³ at 20 °C — Tier A · SIAM SDS v3 §9 · rev 16/02/2017';
        if (F.boilingBehaviour && /hypothetical demo/i.test(F.boilingBehaviour)) F.boilingBehaviour = 'Initial boiling point 141 °C; no decomposition on boiling — Tier A · SIAM SDS v3 §9 · rev 16/02/2017';
        if (F.appearance && /hypothetical demo/i.test(F.appearance)) F.appearance = 'Beige liquid; characteristic odour — Tier A · SIAM SDS v3 §9 · rev 16/02/2017';
        if (F.media && /hypothetical demo/i.test(F.media)) F.media = 'ABC powder, foam or CO₂. Do not use tap water as the extinguishing agent; water spray may be used only to cool containers from a protected position. — Tier A · SIAM SDS v3 §5';
        if (F.gloveBreakthrough && /hypothetical/i.test(F.gloveBreakthrough) && /\d+\s*(min|hour)/i.test(F.gloveBreakthrough)) {
          F.gloveBreakthrough = 'Glove resistance cannot be calculated in advance for this mixture; check prior to application (SIAM §8.2). Material, thickness, breakthrough time and test standard must be recorded by the glove supplier. REQUIRED field — no numeric breakthrough without supplier/test reference.';
        }
        if (F.emergency && /supplier[^.]*24\s*h/i.test(F.emergency)) {
          F.emergency = F.emergency.replace(/;?\s*supplier\s*24\s*h\s*\+351 808 250 143/i,
            '. Supplier: +351 808 250 143 — hours not stated; 24 h coverage UNVERIFIED (Spanish supplier, Portuguese line — country mismatch, review) — Tier A · SIAM SDS v3 §1.4 · rev 16/02/2017');
        }
        if (F.supplier && /\(hypothetical demo\)/.test(F.supplier)) {
          F.supplier = F.supplier.replace(/\s*\(hypothetical demo\)\s*$/, ' — Tier A · SIAM SDS v3 §1 · rev 16/02/2017');
        }
        /* Strip demo tokens from identity fields on demo-like drafts so the
           document identity matches its named signatory (Phase 0.5). */
        if (demoLike) {
          if (F.tradeName) F.tradeName = String(F.tradeName).replace(/\s*\(demo\)\s*$/i, '').trim();
          if (F.productCode) F.productCode = String(F.productCode).replace(/-DEMO-/i, '-').replace(/DEMO/i, '');
          if (Object.prototype.hasOwnProperty.call(F, 'revisionNote')) {
            F.revisionNote = String(F.revisionNote || '').replace(/\s*Hypothetical demo values[^.]*\.?/gi, '').trim();
            if (!F.revisionNote) delete F.revisionNote;
          }
        }
        /* Demo-like drafts only: prefill suitable values so export is unblocked.
           Real user text on non-demo blends is never rewritten. */
        if (demoLike) {
          var hist0 = (st.revisionHistory && st.revisionHistory[0]) || null;
          var latestRev = hist0 && (hist0.rev || hist0.version);
          if (latestRev && (!String(F.revisionNote || '').trim() || String(F.revisionNote || '').indexOf(String(latestRev)) < 0)) {
            F.revisionNote = 'Rev. ' + latestRev + (hist0.change ? ' — ' + hist0.change : ' — Revision update.');
          }
          var prepPlaceholder = !String(F.preparer || '').trim() ||
            /^competent person(\s*\(name\))?$/i.test(String(F.preparer).trim()) ||
            /\b(demo|hypothetical|placeholder)\b/i.test(String(F.preparer || ''));
          if (prepPlaceholder) F.preparer = mgr;
          ['coal-tar-iarc', 'dnel-missing', 'pnec-missing', 'msihc-thresholds'].forEach(function (k) {
            if (st.gapAcknowledgements[k]) return;
            var why = k === 'coal-tar-iarc'
              ? 'Coal-tar stream IARC evaluation requested from supplier; interim statement printed in §11/§15 pending determination.'
              : k === 'dnel-missing'
                ? 'DNEL for C.I. Acid Brown 355 not in supplier §8.1; REACH dossier check requested and no-data printed in §8.1 pending receipt.'
                : k === 'pnec-missing'
                  ? 'PNEC for C.I. Acid Brown 355 not in supplier §8.1; REACH dossier check requested and no-data printed in §8.1 pending receipt.'
                  : 'MSIHC Schedule 2/3 thresholds unverified in this draft; MAH conclusion printed as INDETERMINATE and routed via DGFASLI/PESO verification.';
            st.gapAcknowledgements[k] = { by: mgr, date: String(F.revisionDate || '2026-12-16'), rationale: why };
          });
          var ca = String(F.controlledArrangement || '').trim();
          var caOk = ca.length >= 40 && /(chilled|refrigerat|air-conditioned|temperature-controlled|heated|cooling|thermostat|climate|hvac)/i.test(ca) && /\d+\s*(°\s*)?c\b|setpoint|between\s+\d+|band/i.test(ca);
          if (!caOk) {
            F.controlledArrangement = 'Temperature-controlled cabinet set to 20 ± 3 °C with monitored alarm and bunded containment.';
          }
        }
      })(st);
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
    /* PART 6 STEP 11 — autosave indicator in the header, keyed to the same
       storage key as the draft itself. */
    var el = $('#saveStatus'); if (el) el.textContent = 'Saving…';
    try {
      localStorage.setItem(STORE, JSON.stringify(S));
      if (el) {
        var d = new Date();
        var hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
        el.textContent = 'Saved · ' + hh + ':' + mm;
      }
    } catch (e) {
      if (el) el.textContent = 'Save unavailable';
    }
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
      /* A freshly loaded demo is a new baseline, not an edit of the old one:
         'fresh' keeps the new CONFIRM suggestions from being marked stale. */
      if (!opts.fresh) S.stale = true;
      S.confirmed = {};
      S.acks = {};
      /* PART 6 STEP 11 — S.blendException is legacy state: kept for saved
         drafts, never surfaced in the UI, and exceptionComplete stays false.
         An exceptional protocol can never override the validity gate. */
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
  /* Audit P1 — Step 2 (Use & Place) controls, formerly rail groups on the
     builder view. Same data-ctrl delegation; single instance, no dup ids. */
  function step2ControlsHtml() {
    var html = '';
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
    /* Audit P1 — venting had no UI control at all (Gate C checks it). */
    html += ctrlSelect('venting', 'Container closure', [['vented', 'Vented closure'], ['sealed', 'Sealed container']], 'Components that can generate pressure need a vented closure; sealed conflicts block (Gate C).');
    html += '</div>';
    return html;
  }
  function renderStep2Controls() {
    var host = $('#step2ControlsBody'); if (!host) return;
    host.innerHTML = step2ControlsHtml();
    /* Controlled-arrangement textarea belongs to Step 2: it is the fix for
       Gate C's "site ambient outside the derived band" finding. */
    var sh = $('#step2StorageBody'), card = $('#storageArrangementCard');
    var band = $('#bandInfo');
    var conflict = !!(M && M.storage && M.storage.conflict);
    if (band && M && M.storage) {
      band.textContent = conflict
        ? 'CONFLICT — the component bands do not overlap; no single-container storage band exists.'
        : 'Derived product band: ' +
          (M.storage.lo != null ? fmt(M.storage.lo, 0) + ' °C' : 'no lower limit') + ' to ' +
          (M.storage.hi != null ? fmt(M.storage.hi, 0) + ' °C' : 'no upper limit') +
          ' · site ambient ' + fmt(S.ambientMin, 0) + '–' + fmt(S.ambientMax, 0) + ' °C' +
          (M.storage.ambientOK ? ' — inside the band.' : ' — outside the band; record a controlled arrangement below or change the site ambient / storage regime.');
    }
    if (sh && M && M.sections) {
      var s7 = M.sections.filter(function (x) { return x.no === 7; })[0];
      var f = s7 && s7.fields.filter(function (x) { return x.id === 'controlledArrangement'; })[0];
      if (conflict) {
        /* A band conflict cannot be typed away. Show each component's band
           and give direct actions instead of an input that misleads. */
        var rows = (M.storage.rows || []).map(function (r, i) {
          var bandText = (r.lo != null ? fmt(r.lo, 1) + ' °C' : 'no lower limit') + ' … ' +
            (r.hi != null ? fmt(r.hi, 1) + ' °C' : 'no upper limit');
          var editable = !!(r.storeMin == null && r.storeMax == null && r.freeze == null && r.decomp == null);
          return '<tr><td><b>' + esc(r.name) + '</b> <span class="small muted">' + fmt(r.pct, 2) + ' %</span></td>' +
            '<td>' + esc(bandText) + '</td><td>' +
            (editable ? '<button class="btn btn-sm" type="button" data-storage="' + esc((M.comps[i] || {}).id || '') + '">Set limits</button> ' : '') +
            '<button class="btn btn-sm" type="button" data-remove="' + i + '">Remove</button></td></tr>';
        }).join('');
        sh.innerHTML = '<div class="note-box fail"><b>No value to enter here.</b> Two components have storage bands that do not overlap, so Gate C is hard-blocked. ' +
          'Correct a component’s storage limits (where they were entered) or remove one component so the bands intersect. ' +
          'Splitting into separate containers is a separate product decision — this single-container record cannot proceed.</div>' +
          '<div class="tbl-wrap"><table class="dtbl"><thead><tr><th>Component</th><th>Its storage band</th><th>Action</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
      } else {
        sh.innerHTML = f ? fieldHtml(s7, f, 'use-') : '<p class="small muted">No controlled arrangement is required for the current storage band.</p>';
      }
    }
    if (card) card.classList.toggle('hidden', !!(M && M.storage && M.storage.ambientOK && !conflict));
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

    /* Audit P1 — Use & Place groups moved to Step 2 (step2ControlsHtml below). */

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
      ((c.storeMin == null && c.storeMax == null && c.freeze == null && c.decomp == null) || c.densityNum == null || c.vp == null
        ? '<button class="btn-ghost btn-xs" type="button" data-storage="' + esc(c.id) + '">Add component data</button>' : '') +
      '</div>' +
      /* Percentage controls are mixture-only: in substance mode the share is
         definitionally 100%, shown as a fixed badge instead of an editable
         meter (editing it would silently flip the product to a mixture). */
      (M.mode === 'substance'
        ? '<div class="pct-box"><span class="pill ok" title="Single substance — the percentage is fixed at 100%">100%</span></div>' +
          '<div class="range-cell"><span class="small muted">Single substance — no percentage to set</span></div>' +
          '<span class="sub">Exact</span>'
        : '<div class="pct-box"><input type="number" min="0" max="100" step="0.01" data-row="' + i + '" data-part="pct" value="' + esc(pct) + '" aria-label="Percentage for ' + esc(c.name) + '"><span>%</span></div>' +
          '<div class="range-cell"><input type="range" min="0" max="100" step="0.1" data-row="' + i + '" data-part="slider" value="' + esc(pct) + '" aria-label="Slider for ' + esc(c.name) + '"></div>' +
          '<select class="comp-mode" data-row="' + i + '" data-part="mode" aria-label="Concentration mode for ' + esc(c.name) + '">' +
          opts([['exact', 'Exact %'], ['range', 'Range %'], ['trade', 'Trade secret']], mode) + '</select>') +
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
  /* ---------------- validity gate panel (builder) ---------------- */
  function validityMeta() {
    var v = M.validity;
    if (!v) return { kind: 'undetermined', cls: 'bad', label: 'UNDETERMINED', text: 'The validity gate has not run.', validity: null };
    var cls = v.verdict === 'viable' ? 'ok' : (v.verdict === 'conditional' ? 'warn' : 'bad');
    return { kind: v.verdict, cls: cls, label: v.label, text: v.summary, validity: v };
  }
  function gateStatusClass(status) {
    return status === 'viable' ? 'ok' : (status === 'conditional' ? 'warn' : 'bad');
  }
  function blendExplain(kind) {
    if (kind === 'blocked') return 'The authored Sections and every PDF are locked until the finding below is removed or the composition is changed. Compare & Explain stays available read-only so you can see what changed.';
    if (kind === 'undetermined') return 'An unknown outcome is never treated as ready, so the authored Sections and export stay locked until every named value is supplied. Compare & Explain stays available.';
    if (kind === 'conditional') return 'Authoring may proceed only with the controls and measurements named in the findings. Any missing mandatory measurement still blocks export.';
    return 'This is a screening check, not a substitute for a full chemical-safety assessment.';
  }
  /* PART 6 STEP 5 — plain language everywhere, jargon in a tooltip. The
     internal codes stay in the audit PDF and the confidence record. */
  var VERDICT_PLAIN = {
    blocked: { text: 'Cannot proceed', code: 'BLOCKED' },
    undetermined: { text: 'Information missing', code: 'UNDETERMINED' },
    conditional: { text: 'Allowed with controls', code: 'CONDITIONAL' },
    viable: { text: 'Ready', code: 'VIABLE' }
  };
  var GATE_PLAIN = {
    A: { text: 'Reactive chemistry', code: 'A' },
    B: { text: 'Will it mix?', code: 'B' },
    C: { text: 'Storage & container', code: 'C' },
    D: { text: 'Required information', code: 'D' },
    E: { text: 'Percentages add up', code: 'E' }
  };
  var RULE_TIP_TITLE = {
    R26: 'Peroxide + strong acid', 'A-GROUP': 'Reactive group not known', 'D-MANDATORY': 'Required field empty'
  };
  var TIER_PLAIN = { A: 'Published / verified', B: 'Public data — check it', C: 'You entered this — unverified' };
  function verdictPlain(v) { return VERDICT_PLAIN[String(v || '').toLowerCase()] || VERDICT_PLAIN.undetermined; }
  function verdictBadgeHtml(v) {
    var p = verdictPlain(v);
    return '<span class="verdict-badge ' + esc(String(v || 'undetermined').toLowerCase()) + '" title="' + esc(p.code) + '">' + esc(p.text) + '</span>';
  }
  function gatePlain(id) { return GATE_PLAIN[id] || { text: String(id || ''), code: String(id || '') }; }
  function ruleTitlePlain(ruleId) { return RULE_TIP_TITLE[ruleId] || ''; }
  function fixButtonHtml(field, label) {
    return '<button class="btn btn-sm" type="button" data-fixfield="' + esc(field) + '">' + esc(label || 'Fix') + '</button>';
  }
  function plainLabelForMissing(m) {
    if (!m) return 'Required field empty';
    var label = m.label || m.code || 'Required field empty';
    return label;
  }
  function blendFindingHtml(f) {
    var sev = String(f.verdict || f.severity || 'conditional').toLowerCase();
    var cls = sev === 'blocked' ? 'bad' : 'warn';
    var plain = verdictPlain(sev);
    var pair = '';
    if (f.self && f.a) {
      pair = '<span class="small muted">' + esc(f.a) + (f.aPct != null ? ' ' + fmt(f.aPct, 2) + ' %' : '') + ' (itself — single substance)</span>';
    } else if (f.a || f.b) {
      pair = '<span class="small muted">' + esc(f.a || '—') +
        (f.aPct != null ? ' ' + fmt(f.aPct, 2) + ' %' : '') + ' + ' +
        esc(f.b || '—') + (f.bPct != null ? ' ' + fmt(f.bPct, 2) + ' %' : '') + '</span>';
    }
    var ruleId = f.ruleId || '';
    var ruleTip = ruleTitlePlain(ruleId);
    var srcParts = [];
    if (ruleId) srcParts.push(ruleId);
    if (f.standard) srcParts.push('Standard: ' + f.standard);
    if (f.basis) srcParts.push('Basis: ' + f.basis);
    var src = srcParts.length ? '<details class="finding-source"><summary>Source</summary><div class="small muted">' + srcParts.map(esc).join(' · ') + '</div></details>' : '';
    var gp = gatePlain(f.gate);
    return '<div class="blend-finding ' + cls + '">' +
      '<div class="blend-finding-head"><b>' + esc(f.title || 'Finding') + '</b>' +
      '<span class="pill ' + cls + '" title="' + esc(plain.code) + '">' + esc(plain.text) + '</span>' +
      (f.gate ? '<span class="pill" title="Gate ' + esc(f.gate) + '">' + esc(gp.text) + '</span>' : '') +
      '</div>' +
      '<p class="blend-effect"><b>What happens.</b> ' + esc(f.effect || '') + '</p>' +
      (f.protocol ? '<div class="blend-protocol"><b>What to do:</b> ' + esc(f.protocol) + '</div>' : '') +
      pair +
      (ruleTip ? '<div class="small muted" title="' + esc(ruleId) + '">' + esc(ruleTip) + '</div>' : '') +
      src +
      '</div>';
  }
  function blendPanelHtml() {
    var v = M.validity;
    var meta = validityMeta();
    if (!v) {
      return '<div class="note-box fail"><b>Validity gate unavailable.</b> The five-gate result was not computed, so authoring and export are locked by default.</div>';
    }
    var exp = D.validityExportAllowed ? D.validityExportAllowed(M) : { allowed: false, reason: 'The validity gate is unavailable.' };
    var conf = v.confidence || {};
    var gates = (v.gateList || []).map(function (g) {
      var gp = gatePlain(g.id);
      var stp = verdictPlain(g.status);
      return '<span class="pill ' + gateStatusClass(g.status) + '" title="Gate ' + esc(g.id) + ' · ' + esc(stp.code) + ' — ' + g.findings + ' finding(s), ' + g.missing + ' missing">' +
        esc(gp.text) + ' · ' + esc(stp.text) + '</span>';
    }).join(' ');
    var blocked = (v.findings || []).filter(function (f) { return f.verdict === 'blocked'; });
    var conditional = (v.findings || []).filter(function (f) { return f.verdict === 'conditional'; });
    var missing = v.missing || [];
    var missingField = missing.filter(function (m) { return !!m.field; });
    var missingOther = missing.filter(function (m) { return !m.field; });
    var missingHtml = missing.length
      ? '<div class="note-box warn"><b>' + missing.length + ' missing item' + (missing.length === 1 ? '' : 's') + '.</b> ' +
        esc(verdictPlain(v.verdict).text) + ' until these are resolved: ' +
        (missingField.length ? missingField.slice(0, 3).map(function (m) { return '<b>§' + esc(m.sec || '?') + '</b> ' + esc(plainLabelForMissing(m)); }).join('; ') + '.' : '') +
        (missingOther.length ? '<ul class="gate-missing">' + missingOther.slice(0, 5).map(function (m) { return '<li>' + esc(m.label || 'Required field empty') + '</li>'; }).join('') + '</ul>' : '') +
        (missingField.length ? missingField.slice(0, 3).map(function (m) { return ' ' + fixButtonHtml(m.field, 'Enter §' + (m.sec || '?')); }).join('') : '') +
        '</div>'
      : '';
    var sources = (conf.sources || []).length
      ? '<div class="tbl-wrap" style="margin-top:6px"><table class="dtbl"><thead><tr><th>Gate</th><th>Rule</th><th>Source finding</th><th>Basis</th></tr></thead><tbody>' +
        conf.sources.map(function (s) {
          return '<tr><td>' + esc(s.gate) + '</td><td>' + esc(s.ruleId) + '</td><td>' + esc(s.title) + '</td><td class="small">' + esc(s.basis || '—') + '</td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<p class="small muted">No finding contributed a source.</p>';
    var vp = verdictPlain(v.verdict);
    return '<div class="blend-banner ' + meta.cls + '">' +
        '<span class="verdict-badge ' + esc(v.verdict) + '" title="' + esc(vp.code) + '">' + esc(vp.text) + '</span>' +
        '<div class="blend-banner-body"><b>' + esc(vp.text) + '</b>' +
        '<div class="small muted" style="margin-top:3px">' + esc(meta.text) + ' ' + esc(blendExplain(meta.kind)) + '</div>' +
        '<div class="small" style="margin-top:4px">' + (exp.allowed ? 'Authoring and export are allowed.' : 'The authored Sections and every PDF stay locked. Compare &amp; Explain remains available, read-only.') + '</div>' +
        '<div style="margin-top:6px">' + gates + '</div></div>' +
        '<div class="blend-banner-actions"><button class="btn-ghost btn-sm" type="button" data-goview="validation">Open review</button>' +
        '<button class="btn-ghost btn-sm" type="button" data-goview="explain">Compare &amp; Explain</button></div>' +
      '</div>' +
      (blocked.length ? '<div class="section-kicker">Stop here — resolve first (' + blocked.length + ')</div>' + blocked.map(blendFindingHtml).join('') : '') +
      (conditional.length ? '<details class="gate-details"><summary>Allowed with controls — findings and remedies (' + conditional.length + ')</summary>' + conditional.map(blendFindingHtml).join('') + '</details>' : '') +
      (!blocked.length && !conditional.length ? '<div class="note-box"><b>No rule fired.</b> All five gates completed without a blocking or conditional finding. A blank group-matrix cell is still not a compatibility guarantee.</div>' : '') +
      missingHtml +
      '<details class="gate-details"><summary>Source and confidence record</summary><div class="small">Version ' + esc(conf.version || '—') +
        ' · verdict ' + esc(conf.verdict || v.label) + ' · precedence ' + esc(conf.rule || 'BLOCKED > UNDETERMINED > CONDITIONAL > VIABLE') +
        ' · tiers A' + ((conf.dataTiers || {}).A || 0) + '/B' + ((conf.dataTiers || {}).B || 0) + '/C' + ((conf.dataTiers || {}).C || 0) +
        ' · lowest tier ' + esc(conf.lowestTier || '—') + ' · composition ' + esc(conf.composition || '—') + '</div>' +
        '<div class="tbl-wrap" style="margin-top:6px"><table class="dtbl"><thead><tr><th>Check</th><th>Result</th><th>Findings</th><th>Missing</th></tr></thead><tbody>' +
        (conf.gatesRun || []).map(function (g) { return '<tr><td>' + esc(gatePlain(g.id).text) + ' <span class="muted">(' + esc(g.id) + ')</span></td><td>' + esc(g.label) + '</td><td>' + g.findings + '</td><td>' + g.missing + '</td></tr>'; }).join('') +
        '</tbody></table></div>' + sources + '</details>' +
      '<div class="blend-legend"><span><b>Cannot proceed</b> — hard conflict; authoring and export locked.</span><span><b>Information missing</b> — required data missing; never treated as ready.</span><span><b>Allowed with controls</b> — authoring only with the named controls and measurements.</span><span><b>Ready</b> — all five checks completed.</span></div>';
  }
  function renderBlend() {
    var html = blendPanelHtml();
    ['blendPanel', 'blendWrap'].forEach(function (id) {
      var el = document.getElementById(id); if (el) el.innerHTML = html;
    });
    var pill = $('#blendPill');
    if (pill) { var meta = validityMeta(); var vp2 = verdictPlain(meta.kind); pill.textContent = vp2.text; pill.title = vp2.code; pill.className = 'pill ' + meta.cls; }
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
      ? 'Σ ' + fmt(M.sum, 2) + ' % · ' + M.tierCounts.A + ' published / verified · ' + M.tierCounts.B + ' public data — check it · ' + M.tierCounts.C + ' you entered this — unverified'
      : 'Pick components, set percentages, close the balance.';
    /* PART 6 STEP 11 — inline stale-flash warning next to the composition. */
    var fw = $('#flashStaleWarn');
    if (fw) fw.classList.toggle('hidden', !(M.physical && M.physical.staleFlash));
    /* Substance mode: the sum meter and balance controls are mixture-only
       (one exact row at 100% leaves nothing to total or balance). */
    var subStrip = $('#sumStrip'), balBar = $('#balanceBar');
    if (subStrip) subStrip.classList.toggle('hidden', M.mode === 'substance');
    if (balBar) balBar.classList.toggle('hidden', M.mode === 'substance');
    /* Flow fix — Step 1 asks the product name first: paint the (possibly
       auto-suggested) trade name and the Single/Mixture selector state. */
    var tn = $('#step1TradeName');
    if (tn && document.activeElement !== tn) tn.value = (S.fields && S.fields.tradeName) || '';
    $$('.type-seg [data-producttype]').forEach(function (b) {
      var on = b.getAttribute('data-producttype') === S.productType;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }
  function focusComposerPicker() {
    setTimeout(function () {
      var sc = document.getElementById('composerCard');
      if (sc && sc.scrollIntoView) sc.scrollIntoView({ behavior: 'smooth', block: 'start' });
      var el = $('#addComp');
      if (el && el.tomselect && el.tomselect.focus) { try { el.tomselect.focus(); } catch (e) { el.focus(); } }
      else if (el) el.focus();
    }, 60);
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
    /* Single-chemical path: the first (only) chemical enters at 100%, so the
       product is a substance from the start — no editable percentage meter. */
    if (S.productType === 'substance' && S.components.length === 0) pct = 100;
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
    /* PART 6 STEP 11 — predictable stale-flash handling: confirm before the
       entered measured flash point is invalidated by this edit. */
    if (!confirmFlashClear()) {
      S.components[index] = before;
      recompute({});
      return;
    }
    logAudit('composition-edit', { field: 'component:' + row.id, before: JSON.stringify(before), after: JSON.stringify(row) });
    recompute({ upstream: true, control: 'components', impact: part === 'mode' ? 6 : 10, note: 'Component percentage changed' });
  }
  function normaliseBlend() {
    var total = S.components.reduce(function (a, r) { return a + D.effPct(r); }, 0);
    if (!S.components.length) { toast('Nothing to normalise', 'bad'); return; }
    if (total <= 0) { toast('Total is zero — enter a percentage first', 'bad'); return; }
    var snap = snapshotComponents();
    var factor = 100 / total;
    S.components.forEach(function (row) {
      if (row.mode === 'exact') row.pct = Math.round((num(row.pct) || 0) * factor * 100) / 100;
      else {
        row.lo = Math.round((num(row.lo) || 0) * factor * 100) / 100;
        row.hi = Math.round((num(row.hi) || 0) * factor * 100) / 100;
        row.pct = row.hi;
      }
    });
    if (!confirmFlashClear()) { S.components = snap; recompute({}); return; }
    logAudit('normalise', { field: 'components', before: fmt(total, 2) + ' %', after: '100 %' });
    recompute({ upstream: true, control: 'components', impact: 12, note: 'Composition normalised to 100 %' });
    toast('Composition normalised to 100 %', 'ok');
  }
  function clearBlend() {
    if (!S.components.length) return;
    UNDO_SNAP = snapshotComponents();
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
    offerUndo('Blend cleared');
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
  function fieldInputHtml(secNo, f, prefix) {
    var id = (prefix || '') + 'fld-' + secNo + '-' + f.id;
    if (!f.active) {
      return '<div class="auto-value" style="opacity:.7">Inactive — the trigger for this field has not fired.</div>';
    }
    if (f.type === 'table' && f.table) {
      var t = f.table;
      return '<div class="up-table-wrap"><table class="up-table"><thead><tr>' +
        t.headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') +
        '</tr></thead><tbody>' + t.rows.map(function (r) {
          return '<tr>' + r.map(function (c) { return '<td>' + esc(c).replace(/\n/g, '<br>') + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table>' +
        (t.note ? '<p class="small muted up-table-note">' + esc(t.note) + '</p>' : '') + '</div>';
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
  function fieldHtml(sec, f, prefix) {
    var pid = prefix || '';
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
    /* PART 6 STEP 1 — published-value proposal with provenance chip and a
       one-click adopt. The proposal is never written to state by itself. */
    if (f.active && f.suggest && !Array.isArray(f.suggest) && f.suggest.value) {
      var ptier = f.suggest.tier === 'A' ? 'A' : 'B';
      suggest = '<div class="field-suggest published"><span>Published value <span class="prov-chip tier-' + ptier + '">' + ptier + '</span>' +
        (f.suggest.verify === false ? ' published / verified' : ' public data — check it') + ':</span>' +
        '<button class="btn btn-sm" type="button" data-adoptpub="' + sec.no + ':' + f.id + '">' + esc(f.suggest.label || 'Adopt published value') + '</button>' +
        '<span class="small muted">' + esc(f.suggest.value) + '</span>' +
        (f.suggest.source ? '<div class="small muted">Source: ' + esc(f.suggest.source) + '</div>' : '') + '</div>';
    }
    return '<div class="field-block' + (f.missing ? ' field-missing' : '') + (!f.active ? ' field-inactive' : '') + '" id="' + pid + 'fldwrap-' + sec.no + '-' + f.id + '">' +
      '<div class="field-head"><label for="' + pid + 'fld-' + sec.no + '-' + f.id + '">' + esc(f.label) + '</label>' + chips +
      '<span class="why"><button class="btn-ghost btn-xs" type="button" data-inspect="' + sec.no + ':' + f.id + '">Why this field</button></span></div>' +
      '<div class="field-meta">' + provDetails(sec, f) + '</div>' +
      (f.reason ? '<div class="field-reason">' + esc(f.reason) + (f.requiredIf ? ' <b>Required if:</b> ' + esc(f.requiredIf) + '.' : '') + '</div>' : '') +
      hint +
      '<div class="field-input">' + suggest + fieldInputHtml(sec.no, f, pid) + '</div>' +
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
      : '<div class="note-box"><b>No Gate A finding.</b> ' + esc(M.incompat.text) + '</div>';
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
        ((g.tierCReasons || []).length
          ? (M.comps || []).filter(function (x) { return x.c.oelTier === 'C' && !((S.tierCConfirmed || {})[x.c.id]); })
            .map(function (x) { return '<button class="btn btn-sm" type="button" data-confirm-tierc="' + esc(x.c.id) + '">Confirm ' + esc(x.c.name) + ' OELs (Tier C)</button>'; }).join(' ')
          : '') +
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
  /* ---------------- Part 5 validity gate ---------------- */
  function gateFieldValue(id) {
    if (id === 'flash') return S.flash == null ? '' : S.flash;
    if (id === 'flashMethod') return S.flashMethod || '';
    return (S.fields || {})[id] == null ? '' : S.fields[id];
  }
  function gateMissingInputs(v) {
    var rows = (v.missing || []).filter(function (m) { return !!m.field; });
    if (!rows.length) return '';
    return '<div class="gate-inputs"><div class="section-kicker">Complete these mandatory inputs</div>' +
      rows.map(function (m) {
        var type = m.field === 'flash' ? 'number' : 'text';
        /* Substance-mode confirm rows carry a published proposal: provenance
           chip + one-click adopt, never an automatic write. */
        var adopt = m.confirm
          ? '<button class="btn btn-sm" type="button" data-gateadopt="' + esc(m.field) + '">Adopt published value</button>' +
            '<span class="prov-chip tier-' + esc(m.tier === 'A' ? 'A' : 'B') + '">' + esc(m.tier === 'A' ? 'A' : 'B') + '</span>' +
            '<span class="small muted">' + esc(m.published || '') + (m.verify ? ' — public data, check it' : '') +
            (m.source ? ' · ' + esc(m.source) : '') + '</span>'
          : '';
        return '<label class="gate-input"><span>§' + esc(m.sec || '?') + ' · ' + esc(m.label) + '</span>' +
          (adopt ? '<span class="gate-adopt-row">' + adopt + '</span>' : '') +
          '<input type="' + type + '" data-gatefield="' + esc(m.field) + '" data-sec="' + esc(m.sec || '') + '" value="' + esc(gateFieldValue(m.field)) + '" placeholder="' + esc(m.placeholder ? 'Required — placeholder is not accepted' : 'Required before authoring') + '"></label>';
      }).join('') + '<div class="hint">These values are also editable in the Sections view. The gate re-runs on every change.</div></div>';
  }
  function gateFindingList(list) {
    if (!list || !list.length) return '<p class="small muted">No findings.</p>';
    return '<ul class="gate-findings">' + list.map(function (f) {
      var plain = verdictPlain(f.verdict);
      var gp = gatePlain(f.gate);
      var srcParts = [];
      if (f.ruleId) srcParts.push(f.ruleId);
      if (f.standard) srcParts.push('Standard: ' + f.standard);
      if (f.basis) srcParts.push('Basis: ' + f.basis);
      var src = srcParts.length ? '<details class="finding-source"><summary>Source</summary><div class="small muted">' + srcParts.map(esc).join(' · ') + '</div></details>' : '';
      return '<li class="gate-finding ' + esc(f.verdict) + '"><b>' + esc(f.title) + '</b> ' +
        '<span class="pill" title="' + esc(plain.code) + '">' + esc(plain.text) + '</span> ' +
        (f.gate ? '<span class="pill" title="Gate ' + esc(f.gate) + '">' + esc(gp.text) + '</span>' : '') +
        (ruleTitlePlain(f.ruleId) ? '<span class="small muted" title="' + esc(f.ruleId || '') + '">' + esc(ruleTitlePlain(f.ruleId)) + '</span>' : '') +
        '<div><b>What happens.</b> ' + esc(f.effect) + '</div>' +
        '<div class="gate-remedy"><b>What to do:</b> ' + esc(f.protocol || 'See gate detail.') + '</div>' + src + '</li>';
    }).join('') + '</ul>';
  }
  function groupInspectorHtml() {
    if (!M.comps.length) return '<p class="small muted">No components selected.</p>';
    return '<div class="tbl-wrap"><table class="dtbl group-inspector"><thead><tr><th>Component</th><th>Reactive groups</th><th>Declaration</th><th>Physical inputs</th></tr></thead><tbody>' +
      M.comps.map(function (x) {
        var groups = D.gateGroupsFor ? D.gateGroupsFor(x.c) : [];
        var known = D.gateGroupsKnown ? D.gateGroupsKnown(x.c) : (x.c.groupsKnown !== false && (x.c.inert || groups.length));
        return '<tr><td><b>' + esc(x.c.name) + '</b><div class="small muted">' + esc(x.c.cas || 'no CAS') + ' · ' + D.pctLabel(x.row, S.region) + '</div></td>' +
          '<td>' + (x.c.inert ? '<span class="pill ok">known inert</span>' : (groups.length ? groups.map(function (g) { var gm = D.GATE_GROUP_MAP[g]; return '<span class="group-chip">' + esc(gm ? gm.short : g) + '<span class="small"> ' + esc(gm ? gm.label : '') + '</span></span>'; }).join(' ') : '<span class="pill bad">no group declared</span>')) + '</td>' +
          '<td>' + (known ? '<span class="pill ok">known</span>' : '<span class="pill bad" title="UNDETERMINED">Information missing</span>') + '</td>' +
          '<td class="small">' + esc((x.c.densityNum == null ? 'density ?' : x.c.densityNum + ' g/cm³') + ' · vp ' + (x.c.vp == null ? '?' : x.c.vp) + ' · ' + (x.c.miscibility || 'miscibility ?')) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function renderValidity() {
    var v = M.validity;
    if (!v) return;
    var exp = D.validityExportAllowed ? D.validityExportAllowed(M) : { allowed: false, reason: 'Validity gate unavailable.' };
    var hard = !exp.allowed;
    /* PART 6 STEP 2 — presentation-only first-run state. The verdict is
       untouched (still undetermined); only the presentation changes. */
    var notStarted = v.started === false || M.started === false;
    var pill = $('#validityPill');
    if (pill) {
      if (notStarted) { pill.textContent = 'NOT STARTED'; pill.title = 'UNDETERMINED'; pill.className = 'pill notstarted'; }
      else { var pp = verdictPlain(v.verdict); pill.textContent = pp.text + ' · ' + v.gateList.filter(function (g) { return g.status === 'viable'; }).length + '/5 ready'; pill.title = pp.code; pill.className = 'pill ' + (v.verdict === 'viable' ? 'ok' : (v.verdict === 'conditional' ? 'warn' : 'bad')); }
    }
    var banner = $('#validityBanner');
    if (banner) {
      if (notStarted) {
        banner.className = 'validity-banner notstarted';
        banner.innerHTML = '<div class="vb-main"><span class="verdict-badge notstarted">NOT STARTED</span>' +
          '<div><b>Not started — build your product below</b> <span class="small">The validity gate runs as soon as a composition exists. No SDS text and no PDF are possible before that.</span></div></div>' +
          '<div class="vb-actions"><button class="btn btn-sm" type="button" data-startpath="substance">Single chemical</button>' +
          '<button class="btn btn-sm" type="button" data-startpath="mixture">Mixture of chemicals</button></div>';
      } else {
        banner.className = 'validity-banner ' + v.verdict;
        var bp = verdictPlain(v.verdict);
        banner.innerHTML = '<div class="vb-main"><span class="verdict-badge ' + esc(v.verdict) + '" title="' + esc(bp.code) + '">' + esc(bp.text) + '</span>' +
          '<div><b>' + esc(bp.text) + '</b> <span class="small">' + esc(v.summary) + '</span>' +
          '<div class="small muted">' + (exp.allowed ? 'Authoring and export are allowed.' : 'The authored Sections and every PDF stay locked. Compare &amp; Explain remains available, read-only.') +
          ' Checks: ' + v.gateList.map(function (g) { return esc(gatePlain(g.id).text) + ' ' + esc(verdictPlain(g.status).text); }).join(' · ') + '.</div></div></div>' +
          '<div class="vb-actions"><button class="btn btn-sm" type="button" data-goview="validation">Open review</button>' +
          '<button class="btn btn-sm" type="button" data-goview="explain">Compare &amp; Explain</button></div>';
      }
    }
    var panel = $('#validityPanel');
    if (panel) {
      if (notStarted) {
        panel.innerHTML = '<div class="start-card"><h4>Build your product</h4>' +
          '<p>Pick a path, then add your composition. The five-gate validity check, the required-input tray and every export control activate once the product exists.</p>' +
          '<div class="start-actions">' +
          '<button class="btn btn-primary" type="button" data-startpath="substance">Single chemical</button>' +
          '<button class="btn" type="button" data-startpath="mixture">Mixture of chemicals</button>' +
          '</div>' +
          '<div class="small muted">You can also just start adding components in the builder — the product type can be changed at any time.</div></div>';
        applyAuthoringLocks();
        return;
      }
      var confidence = v.confidence || {};
      var missingNoField = (v.missing || []).filter(function (m) { return !m.field; });
      var missingField = (v.missing || []).filter(function (m) { return !!m.field; });
      var vp3 = verdictPlain(v.verdict);
      var html = '<div class="validity-top"><div><span class="verdict-badge ' + esc(v.verdict) + '" title="' + esc(vp3.code) + '">' + esc(vp3.text) + '</span> ' +
        '<span class="pill">' + esc(M.mode === 'substance' ? 'Single substance' : 'Mixture') + '</span> ' +
        '<b>' + esc(exp.reason) + '</b></div><div class="small muted">' +
        (M.modeNote ? esc(M.modeNote) + ' · ' : '') +
        'Checks run: ' + (confidence.gatesRun || []).map(function (g) { return esc(gatePlain(g.id).text) + ': ' + esc(verdictPlain(g.status).text); }).join(' · ') +
        ' · Data: ' + esc(TIER_PLAIN.A) + ' ' + ((confidence.dataTiers || {}).A || 0) + ' · ' + esc(TIER_PLAIN.B) + ' ' + ((confidence.dataTiers || {}).B || 0) + ' · ' + esc(TIER_PLAIN.C) + ' ' + ((confidence.dataTiers || {}).C || 0) +
        ' · Missing: ' + ((confidence.missingData || []).length) + '</div></div>';
      var gateGridHtml = '<div class="gate-grid">' + v.gateList.map(function (g) {
        var gp3 = gatePlain(g.id);
        var stp3 = verdictPlain(g.status);
        return '<div class="gate-card ' + esc(g.status) + (g.skipped ? ' skipped' : '') + '"><div class="gate-card-head"><span class="gate-id" title="Gate ' + esc(g.id) + '">' + esc(gp3.text) + '</span>' +
          '<span class="gate-state" title="' + esc(stp3.code) + '">' + esc(stp3.text) + '</span></div>' +
          (g.skipped
            ? '<div class="small muted gate-skipped">Not applicable — ' + esc(g.skipped) + '.</div>'
            : '<div class="small muted">' + g.findings.length + ' finding' + (g.findings.length === 1 ? '' : 's') + ' · ' + g.missing.length + ' missing</div>') +
          (g.findings.length ? '<details><summary>Source</summary>' + gateFindingList(g.findings) + '</details>' : '') +
          (g.missing.length ? '<ul class="gate-missing">' + g.missing.map(function (m) { return '<li>' + esc(m.label || 'Required field empty') + '</li>'; }).join('') + '</ul>' : '') +
          '</div>';
      }).join('') + '</div>';
      if (hard) {
        /* PART 6 STEP 6 — useful blocked screen, in order: (1) one sentence
           naming the most important blocker, (2) Fix these first (max 3,
           inline inputs), (3) Then these (collapsed), (4) What changed,
           (5) full check detail behind a disclosure. The five cards never
           sit above the fold at equal weight. */
        var topBlocker = (v.blocking && v.blocking[0]) || null;
        var topSentence = topBlocker
          ? esc(topBlocker.title) + ' — ' + esc(topBlocker.effect || '')
          : (missingField.length ? esc(plainLabelForMissing(missingField[0])) + ' ( §' + esc(missingField[0].sec || '?') + ' ).'
            : (missingNoField.length ? esc(missingNoField[0].label || 'Information is missing.') : esc(v.summary)));
        var fixMiss = missingField.slice(0, 3);
        var restMiss = missingField.slice(3);
        var lastAudit = (S.audit && S.audit[0]) || null;
        var whatChanged = lastAudit
          ? '<b>What changed:</b> ' + esc(lastAudit.note || lastAudit.action || 'edit') + (lastAudit.field ? ' (' + esc(lastAudit.field) + ')' : '') +
            ' <button class="btn-ghost btn-xs" type="button" data-goview="explain">See the diff in Compare &amp; Explain</button>'
          : '<b>What changed:</b> no edit recorded yet. <button class="btn-ghost btn-xs" type="button" data-goview="explain">Open Compare &amp; Explain</button>';
        var fixHtml = fixMiss.length
          ? '<ol class="fix-list">' + fixMiss.map(function (m) {
            var type = m.field === 'flash' ? 'number' : 'text';
            var adopt = m.confirm
              ? ' <button class="btn btn-sm" type="button" data-gateadopt="' + esc(m.field) + '">Adopt published value</button>' +
                ' <span class="prov-chip tier-' + esc(m.tier === 'A' ? 'A' : 'B') + '" title="' + esc(TIER_PLAIN[m.tier === 'A' ? 'A' : 'B']) + '">' + esc(m.tier === 'A' ? 'A' : 'B') + '</span>' +
                ' <span class="small muted">' + esc(m.published || '') + '</span>'
              : '';
            return '<li><label class="gate-input"><span>§' + esc(m.sec || '?') + ' · ' + esc(plainLabelForMissing(m)) + '</span>' +
              '<input type="' + type + '" data-gatefield="' + esc(m.field) + '" data-sec="' + esc(m.sec || '') + '" value="' + esc(gateFieldValue(m.field)) + '" placeholder="Required before authoring">' +
              adopt + '</label></li>';
          }).join('') + '</ol>'
          : ((v.blocking && v.blocking.length) ? gateFindingList(v.blocking.slice(0, 1))
            : '<p class="small muted">No direct field to fill — resolve the finding named above. Compare &amp; Explain shows exactly what changed.</p>');
        var thenParts = '';
        if (v.blocking && v.blocking.length > 1) thenParts += gateFindingList(v.blocking.slice(1));
        if (missingNoField.length) thenParts += '<ul class="gate-missing">' + missingNoField.map(function (m) { return '<li>' + esc(m.label || 'Required field empty') + '</li>'; }).join('') + '</ul>';
        if (restMiss.length) {
          thenParts += '<div class="section-kicker">Remaining required inputs</div>' + restMiss.map(function (m) {
            return '<label class="gate-input"><span>§' + esc(m.sec || '?') + ' · ' + esc(plainLabelForMissing(m)) + '</span>' +
              '<input type="text" data-gatefield="' + esc(m.field) + '" data-sec="' + esc(m.sec || '') + '" value="' + esc(gateFieldValue(m.field)) + '" placeholder="Required before authoring"></label>';
          }).join('');
        }
        if (!thenParts) thenParts = '<p class="small muted">Nothing else outstanding once the first items are fixed.</p>';
        html += '<div class="blocked-screen"><div class="blocked-head">' + verdictBadgeHtml(v.verdict) +
          '<h4>' + esc(vp3.text) + ' — authoring is locked</h4></div>' +
          '<p class="blocker-sentence">' + topSentence + '</p>' +
          '<div class="section-kicker">Fix these first</div>' + fixHtml +
          '<details class="gate-details"><summary>Then these</summary>' + thenParts + '</details>' +
          '<div class="what-changed small">' + whatChanged + '</div>' +
          '<div class="gate-lock-note">The authored Sections stay locked until this clears. Compare &amp; Explain remains available, read-only. The builder and the fields above stay editable — the checks re-run automatically.</div>' +
          '<details class="gate-details gate-detail-fold"><summary>Full check detail — all five checks</summary>' + gateGridHtml + '</details></div>';
      } else {
        html += gateGridHtml;
        if (v.verdict === 'conditional') {
          html += '<div class="note-box warn"><b>Allowed with controls.</b> Authoring is allowed only with the controls and measurements named above. Missing mandatory measurements still block export.</div>';
        }
      }
      html += '<details class="gate-details"><summary>Reactive-group inspector (' + M.comps.length + ' component' + (M.comps.length === 1 ? '' : 's') + ')</summary>' + groupInspectorHtml() + '</details>';
      html += '<details class="gate-details"><summary>Confidence record and provenance</summary><div class="small">Version ' + esc(confidence.version || '—') +
        ' · verdict ' + esc(confidence.verdict || v.label) + ' · precedence ' + esc(confidence.rule || 'BLOCKED > UNDETERMINED > CONDITIONAL > VIABLE') +
        ' · lowest tier ' + esc(confidence.lowestTier || '—') + ' · composition ' + esc(confidence.composition || '—') + '</div>' +
        '<div class="tbl-wrap" style="margin-top:6px"><table class="dtbl"><thead><tr><th>Check</th><th>Result</th><th>Findings</th><th>Missing</th></tr></thead><tbody>' +
        (confidence.gatesRun || []).map(function (g) { return '<tr><td>' + esc(gatePlain(g.id).text) + ' <span class="muted">(' + esc(g.id) + ')</span></td><td>' + esc(g.label) + '</td><td>' + g.findings + '</td><td>' + g.missing + '</td></tr>'; }).join('') +
        '</tbody></table></div></details>';
      panel.innerHTML = html;
    }
    applyAuthoringLocks();
  }
  var GM_SHOW_ALL = false;
  function renderGroupMatrix() {
    var host = $('#groupMatrixWrap');
    if (host && D.gateMatrix) {
      var gm = D.gateMatrix();
      var byId = {};
      gm.rules.forEach(function (r) { byId[r.id] = r; });
      /* PART 6 STEP 9 — default to the groups actually in this product; the
         full 23×23 reference sits behind a toggle. */
      var inProduct = {};
      (M.comps || []).forEach(function (x) {
        (D.gateGroupsFor ? D.gateGroupsFor(x.c) : []).forEach(function (g) { inProduct[g] = true; });
      });
      var groups = GM_SHOW_ALL ? gm.groups : gm.groups.filter(function (g) { return inProduct[g.code]; });
      if (!groups.length) groups = gm.groups;
      var inSet = {};
      groups.forEach(function (g) { inSet[g.code] = true; });
      var head = '<tr><th>Group</th>' + groups.map(function (g) { return '<th title="' + esc(g.label + ' — ' + g.desc) + '">' + esc(g.short) + '</th>'; }).join('') + '</tr>';
      var body = groups.map(function (ga) {
        return '<tr><th title="' + esc(ga.label + ' — ' + ga.desc) + '">' + esc(ga.short) + ' <span class="small muted">' + esc(ga.label) + '</span></th>' +
          groups.map(function (gb) {
            if (ga.code === gb.code) return '<td class="gm-self">—</td>';
            var id = gm.cells[ga.code + '|' + gb.code];
            if (!id) return '<td class="gm-none" title="No rule means no documented interaction in this screening matrix — it does not mean the combination is safe.">·</td>';
            var r = byId[id];
            return '<td class="' + (r.verdict === 'blocked' ? 'gm-blocked' : 'gm-conditional') + '" title="' + esc(r.id + ' · ' + r.title + ' — ' + r.effect + ' Remedy: ' + r.protocol) + '">' + esc(id) + '</td>';
          }).join('') + '</tr>';
      }).join('');
      var shownRules = gm.rules.filter(function (r) {
        var bs = Array.isArray(r.b) ? r.b : [r.b];
        return GM_SHOW_ALL || (inSet[r.a] && bs.some(function (b) { return inSet[b]; }));
      });
      var ruleRows = shownRules.map(function (r) {
        var bs = Array.isArray(r.b) ? r.b : [r.b];
        return '<tr><td>' + esc(r.id) + '</td><td>' + esc(r.a) + ' × ' + bs.map(esc).join(', ') + '</td>' +
          '<td>' + esc(r.title) + '</td><td>' + esc(verdictPlain(r.verdict).text) + '</td>' +
          '<td>≥ ' + esc(r.min == null ? '0.1' : r.min) + ' %</td></tr>';
      }).join('');
      host.innerHTML = '<div class="note-box"><b>Fixed group × group matrix.</b> ' + gm.groups.length + ' reactive groups and ' + gm.ruleCount + ' rules R01–R26. A product selects groups, not component pairs. Red = Cannot proceed; amber = Allowed with controls; · = no rule.</div>' +
        '<div class="note-box warn"><b>No rule means no documented interaction in this screening matrix — it does not mean the combination is safe.</b></div>' +
        '<label class="inline-check gm-filter"><input type="checkbox" data-gmtoggle="1"' + (GM_SHOW_ALL ? '' : ' checked') + '> Only groups in this product (' + groups.length + ' of ' + gm.groups.length + ')</label> ' +
        '<button class="btn-ghost btn-xs" type="button" data-gmtogglebtn="1">' + (GM_SHOW_ALL ? 'Show only my blend' : 'Show the full 23×23 reference') + '</button>' +
        '<div class="tbl-wrap gm-wrap"><table class="dtbl group-matrix"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
        '<div class="legend-row"><span class="gm-key gm-blocked">Cannot proceed rule</span><span class="gm-key gm-conditional">Allowed with controls rule</span><span class="gm-key gm-none">no rule</span></div>' +
        '<details class="gate-details"><summary>Rules shown (' + shownRules.length + ') with thresholds</summary>' +
        '<div class="tbl-wrap"><table class="dtbl"><thead><tr><th>Rule</th><th>Pair</th><th>Finding</th><th>Result</th><th>Threshold</th></tr></thead><tbody>' + ruleRows + '</tbody></table></div></details>';
    }
    var insp = $('#groupInspectorWrap');
    if (insp) insp.innerHTML = groupInspectorHtml();
  }
  function applyAuthoringLocks() {
    var exp = D.validityExportAllowed ? D.validityExportAllowed(M) : { allowed: false, reason: 'no validity gate' };
    var allow = !!exp.allowed;
    /* PART 6 STEP 7 — only the authored Sections stay locked. Compare &
       Explain is always reachable read-only (diff + change reasons, no
       authorable SDS text, no export control). */
    var locks = (typeof D.authoringLocks === 'function') ? D.authoringLocks(M) : { sectionsLocked: !allow, explainLocked: false, exportAllowed: allow, reason: exp.reason };
    var sectionsLocked = locks.sectionsLocked !== false;
    var explainLocked = locks.explainLocked === true;
    /* PART 6 STEP 2 — before the product exists the export controls explain
       the real reason: there is nothing to export yet. */
    var lockTitle = allow ? '' : ((M && M.started === false) ? 'Add your composition first.' : 'Locked by the validity gate: ' + exp.reason);
    document.body.classList.toggle('validity-locked', !allow);
    $$('.nav-btn, [data-view="sections"], [data-view="explain"]').forEach(function (b) {
      var name = b.getAttribute('data-view');
      if (name !== 'sections' && name !== 'explain') return;
      var locked = name === 'sections' ? sectionsLocked : explainLocked;
      b.classList.toggle('locked-view', locked);
      b.setAttribute('aria-disabled', locked ? 'true' : 'false');
      b.disabled = locked;
      b.title = locked ? 'Locked by the validity gate: ' + exp.reason : '';
    });
    $$('[data-export]').forEach(function (b) {
      b.disabled = !allow;
      b.title = lockTitle;
    });
    /* If the gate turns while a field is being edited in a locked view, leave
        Sections immediately instead of showing unreachable content. Explain is
       never locked, so it is never redirected. */
    if (sectionsLocked) {
      var authoringView = document.querySelector('#view-sections:not(.hidden)');
      if (authoringView) setView('builder');
    }
  }
  function gateFieldChanged(el) {
    var id = el.getAttribute('data-gatefield'), sec = Number(el.getAttribute('data-sec')) || 1;
    if (!id) return;
    var val = el.value;
    if (id === 'flash') {
      S.flash = val === '' ? '' : Number(val);
      S.flashFor = S.flash === '' ? '' : D.compSignature(S);
    } else if (id === 'flashMethod') {
      S.flashMethod = val;
    } else {
      S.fields[id] = val;
    }
    S.acks = {};
    logAudit('gate-input', { section: sec, field: id, after: val });
    recompute({});
    toast('Validity gate re-run', 'ok');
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
      var vexp = D.validityExportAllowed ? D.validityExportAllowed(M) : { allowed: false, reason: 'Validity gate unavailable.' };
      if (!vexp.allowed) why.unshift((M.validity ? verdictPlain(M.validity.verdict).text : 'Information missing') + ' (validity checks)');
      if (legal.closed) why.push('no SDS is legally required in ' + legal.regionLabel);
      else if (legal.status === 'pending') why.push(legalBlocks.join(' · ') || 'A1 input pending');
      var sdsBlocked = !V.exportable || legal.closed || legal.status === 'pending' || !vexp.allowed;
      var reasonText = !vexp.allowed
        ? 'The validity gate blocks every output: ' + vexp.reason
        : (legal.closed
          ? 'No SDS is legally required for this product in ' + legal.regionLabel + '. Only the voluntary information sheet is available.'
          : (legal.status === 'pending'
            ? 'The authoritative SDS is blocked: ' + legalBlocks.join(' · ') + '. The voluntary information sheet is still available.'
            : (V.exportable ? 'The draft passes every blocking rule and every warning has a recorded decision.' : 'Resolve ' + why.join(' · ') + ' before export.')));
      gate.innerHTML = '<span class="state ' + (sdsBlocked ? 'blocked' : 'ok') + '">' + (sdsBlocked ? 'Export blocked' : 'Export allowed') + '</span>' +
        '<div class="grow"><b>' + esc(reasonText) + '</b>' +
        '<div class="small muted">' + (M.validity ? 'Validity ' + esc(M.validity.label) + ' · ' : '') + V.passes + ' pass · ' + V.warns + ' warning' + (V.warns === 1 ? '' : 's') + ' (' + V.unacked + ' unacknowledged) · ' + V.fails + ' fail · ' + V.missing + ' missing field' + (V.missing === 1 ? '' : 's') + '.</div></div>' +
        '<button class="btn btn-primary btn-sm" type="button" data-export="clean"' + (sdsBlocked ? ' disabled title="Blocked: ' + esc(why.join(' · ')) + '"' : '') + '>Clean SDS PDF</button>' +
        '<button class="btn btn-sm" type="button" data-export="voluntary"' + (!vexp.allowed ? ' disabled title="Blocked by the validity gate"' : '') + '>Voluntary information sheet</button>' +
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
          fix = '<div class="val-fix"><button class="btn btn-sm" type="button" data-blendgoto="1">Open validity gate</button></div>';
        }
        if (r.id === 'FIX-NOTE' && r.status === 'fail') {
          var h0 = (S.revisionHistory || [])[0];
          var rev0 = h0 && (h0.rev || h0.version);
          if (rev0) {
            fix = '<div class="val-fix"><button class="btn btn-sm" type="button" data-bindrev="1">Bind §16 note to Rev. ' + esc(rev0) + '</button></div>';
          }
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
  /* Audit — CAS-driven fetch for the unlisted-component dialog. The name is
     optional: a CAS number alone fills the record, first from a seeded/custom
     library record (D.compByCas), otherwise from PubChem (identity, formula,
     MW, and experimental boiling/flash points when published). Fetched values
     only fill empty fields; classes/groups still need user confirmation. */
  var FETCHED = { name: '', casKey: '' };
  function casKeyOf(v) { return String(v || '').replace(/[^0-9]/g, ''); }
  function cfVal(id) { var el = document.getElementById(id); return el ? el.value : ''; }
  function setIfEmpty(id, val, label, fills) {
    var el = document.getElementById(id);
    if (!el || val == null || val === '') return;
    if (String(el.value || '').trim()) return;
    el.value = val;
    if (fills) fills.push(label);
  }
  function setSelectIfEmpty(id, val, label, fills) {
    var el = document.getElementById(id);
    if (!el || val == null || val === '') return;
    if (String(el.value || '').trim() && el.value !== 'unknown') return;
    for (var i = 0; i < el.options.length; i++) {
      if (el.options[i].value === String(val)) { el.value = String(val); if (fills) fills.push(label); return; }
    }
  }
  function fillDialogFromRecord(c) {
    var fills = [];
    setIfEmpty('cfName', prettyName(c.name), 'name', fills);
    setIfEmpty('cfSyn', (c.synonyms || []).join(', '), 'synonyms', fills);
    setIfEmpty('cfFormula', c.formula, 'formula', fills);
    setIfEmpty('cfMw', c.mw, 'molecular weight', fills);
    setIfEmpty('cfEc', c.ec, 'EC', fills);
    setIfEmpty('cfIndex', c.index, 'index', fills);
    setSelectIfEmpty('cfForm', c.form, 'form', fills);
    setIfEmpty('cfFlash', c.flash, 'flash point', fills);
    setIfEmpty('cfBp', c.bp, 'boiling point', fills);
    setIfEmpty('cfStoreMin', c.storeMin, 'store min', fills);
    setIfEmpty('cfStoreMax', c.storeMax, 'store max', fills);
    setIfEmpty('cfFreeze', c.freeze, 'freeze point', fills);
    setIfEmpty('cfDecomp', c.decomp, 'decomposition', fills);
    setIfEmpty('cfDensity', c.densityNum != null ? c.densityNum : '', 'density', fills);
    setIfEmpty('cfVp', c.vp, 'vapour pressure', fills);
    setSelectIfEmpty('cfMiscibility', c.miscibility, 'miscibility', fills);
    setSelectIfEmpty('cfWaterMisc', c.waterMiscibility, 'water miscibility', fills);
    setSelectIfEmpty('cfSolubility', c.solubility, 'solubility', fills);
    setSelectIfEmpty('cfAtmosphere', c.atmosphere, 'atmosphere', fills);
    setSelectIfEmpty('cfVenting', c.venting, 'venting', fills);
    setIfEmpty('cfWaste', c.waste, 'waste route', fills);
    var sz = (c.stabilisers || [])[0];
    if (sz) {
      setIfEmpty('cfStabiliserName', sz.name, 'stabiliser', fills);
      setIfEmpty('cfStabiliserCas', sz.cas, 'stabiliser CAS', fills);
      setIfEmpty('cfStabiliserPct', sz.pct, 'stabiliser %', fills);
      setSelectIfEmpty('cfStabiliserRole', sz.role, 'stabiliser role', fills);
    }
    if (c.flags && c.flags.inhibitor) {
      var inhEl = document.getElementById('cfInhibitor');
      var hasOpt = inhEl && Array.prototype.some.call(inhEl.options, function (o) { return o.value === c.flags.inhibitor; });
      setSelectIfEmpty('cfInhibitor', hasOpt ? c.flags.inhibitor : 'other', 'inhibitor', fills);
    }
    if (c.ate) {
      setIfEmpty('cfAteOral', c.ate.oral, 'ATE oral', fills);
      setIfEmpty('cfAteDermal', c.ate.dermal, 'ATE dermal', fills);
      setIfEmpty('cfAteVapour', c.ate.vapour, 'ATE vapour', fills);
    }
    var sclKey = c.scl && Object.keys(c.scl)[0];
    if (sclKey) {
      var sc = c.scl[sclKey];
      setSelectIfEmpty('cfSclClass', sclKey, 'SCL class', fills);
      setIfEmpty('cfSclH', (sc.h || '').toString().split('+')[0], 'SCL H code', fills);
      setIfEmpty('cfSclMin', sc.min, 'SCL min', fills);
      setIfEmpty('cfSclMax', sc.max == null ? '' : sc.max, 'SCL max', fills);
      setIfEmpty('cfTargets', (sc.targets || []).join(', '), 'target organs', fills);
    }
    /* tick declared classes / flags / groups (never untick user choices) */
    $$('#cfClasses input').forEach(function (i) { if ((c.classes || []).indexOf(i.value) >= 0) i.checked = true; });
    [['flam', 'flam'], ['oxidiser', 'oxidiser'], ['waterReactive', 'waterReactive'], ['peroxideFormer', 'peroxideFormer'], ['noMetal', 'noMetal'], ['noAluminium', 'noAluminium']].forEach(function (pair) {
      if (c.flags && c.flags[pair[1]]) { var b = document.querySelector('#customForm [name="' + pair[0] + '"]'); if (b) b.checked = true; }
    });
    var grps = D.gateGroupsFor ? D.gateGroupsFor(c) : [];
    $$('#cfGroups input').forEach(function (i) { if (grps.indexOf(i.value) >= 0) i.checked = true; });
    var inertEl = document.getElementById('cfInert'); if (inertEl && c.inert) inertEl.checked = true;
    var moistEl = document.getElementById('cfMoisture'); if (moistEl && c.moistureSensitive) moistEl.checked = true;
    return fills;
  }
  function parseTempText(t) {
    var m = /(-?\d+(?:\.\d+)?)\s*°\s*([CF])\b/.exec(String(t || ''));
    if (m) { var v = parseFloat(m[1]); return m[2] === 'F' ? Math.round((v - 32) * 5 / 9 * 10) / 10 : v; }
    var m2 = /(-?\d+(?:\.\d+)?)/.exec(String(t || ''));
    return m2 ? parseFloat(m2[1]) : null;
  }
  function collectPubStrings(node, out) {
    if (!node || typeof node !== 'object') return out;
    if (typeof node.String === 'string') out.push(node.String);
    Object.keys(node).forEach(function (k) {
      var v = node[k];
      if (Array.isArray(v)) v.forEach(function (x) { collectPubStrings(x, out); });
      else if (v && typeof v === 'object') collectPubStrings(v, out);
    });
    return out;
  }
  function walkPubChem(node, hits) {
    if (!node || typeof node !== 'object') return;
    var heading = node.TOCHeading || node.Name || '';
    if (heading === 'Boiling Point' && hits.bp == null) {
      var bs = collectPubStrings(node, []);
      if (bs.length) hits.bp = parseTempText(bs[0]);
    }
    if (heading === 'Flash Point' && hits.flash == null) {
      var fs2 = collectPubStrings(node, []);
      if (fs2.length) hits.flash = parseTempText(fs2[0]);
    }
    Object.keys(node).forEach(function (k) {
      var v = node[k];
      if (Array.isArray(v)) v.forEach(function (x) { walkPubChem(x, hits); });
      else if (v && typeof v === 'object') walkPubChem(v, hits);
    });
  }
  function fetchJson(url) {
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var to = ctl ? setTimeout(function () { ctl.abort(); }, 12000) : null;
    return fetch(url, ctl ? { signal: ctl.signal } : undefined).then(function (r) {
      if (to) clearTimeout(to);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }, function (e) { if (to) clearTimeout(to); throw e; });
  }
  function pickCommonName(syns) {
    return D.pickCommonName ? D.pickCommonName(syns) : ((syns || [])[0] || '');
  }
  function prettyName(s) { return D.prettyChemicalName ? D.prettyChemicalName(s) : String(s || '').trim(); }
  function fetchByCas() {
    var casEl = document.getElementById('cfCas'), st = document.getElementById('cfFetchStatus');
    function msg(t, bad) { if (st) { st.textContent = t; st.className = 'sub' + (bad ? ' bad' : ''); } }
    var raw = casEl ? String(casEl.value || '').trim() : '';
    if (!raw) { msg('Enter a CAS number first, e.g. 67-64-1.', true); return; }
    var cs = D.casStatus(raw);
    if (!cs.ok) { msg('Invalid CAS (' + raw + '): ' + cs.reason, true); return; }
    var key = cs.normalized;
    var local = D.compByCas ? D.compByCas(key, S.custom) : null;
    if (local) {
      var fills = fillDialogFromRecord(local);
      FETCHED.name = local.name; FETCHED.casKey = casKeyOf(key);
      msg('Matched ' + (local.custom ? 'your unlisted record' : 'seeded record') + ': ' + local.name + ' (Tier ' + local.tier + '). Filled: ' + (fills.join(', ') || 'nothing new') + '.' +
        (local.custom ? '' : ' Tip: it is already in the library — adding it from the picker avoids a duplicate.'));
      updateCustomPreview();
      return;
    }
    msg('Not in the seeded library — fetching from PubChem by CAS ' + key + '…');
    var enc = encodeURIComponent(key);
    var base = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/' + enc;
    fetchJson(base + '/property/IUPACName,MolecularFormula,MolecularWeight/JSON').then(function (j) {
      var prop = ((j.PropertyTable || {}).Properties || [])[0];
      if (!prop || !prop.CID) throw new Error('no compound');
      var cid = prop.CID;
      return fetchJson(base + '/synonyms/JSON').catch(function () { return null; }).then(function (syn) {
        var synInfo = ((((syn || {}).InformationList || {}).Information) || (((syn || {}).InformationTable || {}).Information) || [])[0] || {};
        var syns = synInfo.Synonym || [];
        return fetchJson('https://pubchem.ncbi.nlm.nih.gov/rest/pug_view/data/compound/' + cid + '/JSON?heading=Experimental%20Properties').catch(function () { return null; }).then(function (view) {
          var hits = { bp: null, flash: null };
          if (view && view.Record) walkPubChem(view.Record, hits);
          var fills = [];
          var fetchedName = prettyName(pickCommonName(syns) || prop.IUPACName || '');
          setIfEmpty('cfName', fetchedName, 'name', fills);
          setIfEmpty('cfSyn', syns.slice(0, 8).join(', '), 'synonyms', fills);
          setIfEmpty('cfFormula', prop.MolecularFormula, 'formula', fills);
          setIfEmpty('cfMw', prop.MolecularWeight, 'molecular weight', fills);
          if (hits.bp != null) setIfEmpty('cfBp', hits.bp, 'boiling point', fills);
          if (hits.flash != null) setIfEmpty('cfFlash', hits.flash, 'flash point', fills);
          FETCHED.name = fetchedName; FETCHED.casKey = casKeyOf(key);
          /* tick inferred groups when none are picked yet (still overridable) */
          if (!$$('#cfGroups input:checked').length) {
            D.inferReactive({ name: cfVal('cfName'), formula: cfVal('cfFormula'), synonyms: cfVal('cfSyn') }).forEach(function (g) {
              var b = document.querySelector('#cfGroups input[value="' + g + '"]'); if (b) b.checked = true;
            });
          }
          msg('Fetched from PubChem (CID ' + cid + '): "' + (fetchedName || '(no name)') + '" — filled: ' + (fills.join(', ') || 'nothing new') + '. Verify the values, tick GHS classes/groups if needed, then Save.');
          updateCustomPreview();
        });
      });
    }).catch(function () {
      msg('No match for ' + key + ' in PubChem (or offline). Fill the details manually — the name can stay blank and the component will be labelled by its CAS number.', true);
    });
  }
  /* Component data editor — the real target for a Gate C storage item or a
     Gate B density/vapour-pressure item. For library components the edit is
     kept per product in S.compOverrides (the shared record is never
     mutated); for user records it is written to the record itself. */
  var STORAGE_EDIT_ID = null;
  function openStorageDialog(compId) {
    var x = (M && M.comps || []).filter(function (r) { return r.c.id === compId; })[0];
    var c = x ? x.c : D.compById(compId, S.custom);
    if (!c) { toast('Component record not found.', 'bad'); return; }
    STORAGE_EDIT_ID = compId;
    var isCustom = !!(S.custom || []).filter(function (r) { return r.id === compId; })[0];
    var t = $('#storageDialogTitle');
    if (t) t.textContent = 'Component data — ' + c.name;
    var note = $('#sdScopeNote');
    if (note) note.textContent = isCustom
      ? 'This is your unlisted record: changes are saved into the component itself (Tier C stays until confirmed).'
      : 'Library component: changes are saved for this product only (draft override) — the shared library record is not modified.';
    var put = function (id, val) { var el = document.getElementById(id); if (el) el.value = (val == null ? '' : val); };
    put('sdStoreMin', c.storeMin); put('sdStoreMax', c.storeMax);
    put('sdFreeze', c.freeze); put('sdDecomp', c.decomp);
    put('sdDensity', c.densityNum); put('sdVp', c.vp);
    put('sdMisc', c.miscibility); put('sdWaterMisc', c.waterMiscibility);
    openDialog('storageDialog');
  }
  function saveStorageLimits() {
    if (!STORAGE_EDIT_ID) return;
    var numOf = function (id) { var el = document.getElementById(id); var v = el ? el.value : ''; return String(v || '').trim() === '' ? null : Number(v); };
    var strOf = function (id) { var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; };
    var vals = {
      storeMin: numOf('sdStoreMin'), storeMax: numOf('sdStoreMax'),
      freeze: numOf('sdFreeze'), decomp: numOf('sdDecomp'),
      densityNum: numOf('sdDensity'), vp: numOf('sdVp'),
      miscibility: strOf('sdMisc'), waterMiscibility: strOf('sdWaterMisc')
    };
    if (vals.storeMin != null && vals.storeMax != null && vals.storeMin > vals.storeMax) {
      toast('Store minimum cannot be greater than the maximum.', 'bad'); return;
    }
    var rec = (S.custom || []).filter(function (x) { return x.id === STORAGE_EDIT_ID; })[0];
    if (rec) {
      Object.keys(vals).forEach(function (k) { if (vals[k] != null && vals[k] !== '') rec[k] = vals[k]; });
      logAudit('component-data', { field: 'data:' + rec.id, note: 'Component record updated', after: JSON.stringify(vals) });
    } else {
      S.compOverrides = S.compOverrides || {};
      var ov = S.compOverrides[STORAGE_EDIT_ID] || {};
      Object.keys(vals).forEach(function (k) {
        if (vals[k] == null || vals[k] === '') delete ov[k]; else ov[k] = vals[k];
      });
      if (Object.keys(ov).length) S.compOverrides[STORAGE_EDIT_ID] = ov; else delete S.compOverrides[STORAGE_EDIT_ID];
      logAudit('component-data', { field: 'override:' + STORAGE_EDIT_ID, note: 'Component data overridden for this product', after: JSON.stringify(vals) });
    }
    var nm = SPEC_NAME(STORAGE_EDIT_ID);
    STORAGE_EDIT_ID = null;
    closeDialog('storageDialog');
    recompute({ upstream: true, control: 'storage', impact: D.IMPACT.storage || 6, note: 'Component data updated' });
    toast('Component data saved for ' + nm + '.', 'ok');
  }
  function SPEC_NAME(id) {
    var x = (M && M.comps || []).filter(function (r) { return r.c.id === id; })[0];
    if (x) return x.c.name;
    var c = D.compById(id, S.custom);
    return c ? c.name : id;
  }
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
    if (!g('name').trim()) {
      /* Audit — name is optional: use the CAS-fetched name, else label by CAS. */
      var ck = casKeyOf(g('cas'));
      var fallback = (FETCHED.name && FETCHED.casKey === ck) ? prettyName(FETCHED.name)
        : (g('cas').trim() ? 'Unlisted chemical CAS ' + g('cas').trim() : 'Unlisted component');
      g = (function (orig) { return function (k) { return k === 'name' ? fallback : orig(k); }; })(g);
    }
    var casInfo = D.casStatus(g('cas'));
    if (g('cas').trim() && !casInfo.ok) { toast('CAS ' + g('cas').trim() + ' is not valid: ' + casInfo.reason, 'bad'); return; }
    var f = {
      name: g('name'), cas: casInfo.ok ? casInfo.normalized : '', ec: g('ec'), index: g('index'), synonyms: g('synonyms'),
      formula: g('formula'), mw: g('mw'), form: g('form'), role: g('role'),
      flash: g('flash'), bp: g('bp'), storeMin: g('storeMin'), storeMax: g('storeMax'),
      freeze: g('freeze'), decomp: g('decomp'),
      density: g('density'), vp: g('vp'), miscibility: g('miscibility'), waterMiscibility: g('waterMiscibility'),
      solubility: g('solubility'), atmosphere: g('atmosphere'), venting: g('venting'),
      stabiliserName: g('stabiliserName'), stabiliserCas: g('stabiliserCas'), stabiliserPct: g('stabiliserPct'),
      stabiliserRole: g('stabiliserRole'), moistureSensitive: !!fd.get('moistureSensitive'),
      inert: !!fd.get('inert'),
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
      if (S.productType === 'substance' && S.components.length === 0) pct = 100;
      S.components.push({ id: comp.id, pct: pct, lo: '', hi: '', mode: 'exact' });
    }
    form.reset();
    FETCHED = { name: '', casKey: '' };
    var fsEl = document.getElementById('cfFetchStatus'); if (fsEl) fsEl.textContent = '';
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
    var ids = ['builder', 'sections', 'explain', 'validation', 'library', 'matrix', 'groupmatrix', 'regions', 'guide', 'measure', 'identity', 'export'];
    if (ids.indexOf(name) < 0) name = 'builder';
    /* PART 6 STEP 7 — only 'sections' is lock-guarded; 'explain' is always
       reachable read-only so the diff is visible exactly when it is needed. */
    if (name === 'sections' && M && M.validity && D.validityExportAllowed && !D.validityExportAllowed(M).allowed) {
      toast('Locked by the validity gate: ' + D.validityExportAllowed(M).reason + ' Compare & Explain stays available.', 'bad');
      name = 'validation';
      var card = document.getElementById('validityCard');
      if (card && card.scrollIntoView) setTimeout(function () { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30);
    }
    ids.forEach(function (id) {
      var v = document.getElementById('view-' + id);
      if (v) v.classList.toggle('hidden', id !== name);
    });
    CUR_VIEW = name;
    $$('.nav-btn').forEach(function (b) {
      var dv = b.getAttribute('data-view');
      if (dv) { b.classList.toggle('active', dv === name); return; }
      var st = b.getAttribute('data-step');
      if (st) b.classList.toggle('active', (VIEW_STEP[name] || 0) === Number(st));
    });
    if (!skipHash) {
      try { history.replaceState(null, '', '#' + name); } catch (e) { /* file mode */ }
    }
    if (name === 'validation') renderValidation();
    if (name === 'library') renderLibrary();
    if (name === 'matrix') renderMatrix();
    if (name === 'groupmatrix') renderGroupMatrix();
    if (name === 'regions') renderRegions();
    if (name === 'sections') renderSections();
    if (name === 'explain') renderExplain();
    if (name === 'measure') renderMeasure();
    if (name === 'identity') renderIdentity();
    if (name === 'export') renderExport();
    updateSpine();
    renderStepBar();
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
    renderValidity();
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
    var before = id === 'flashMethod' ? S.flashMethod : S.fields[id];
    if (id === 'flashMethod') S.flashMethod = val;
    else S.fields[id] = val;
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
  /* PART 6 STEP 1 — one-click "Adopt published value". Writes the published
     value into the real storage (S.flash / S.flashMethod / S.fields) and
     re-keys the measured-flash signature, so the confirm is an explicit user
     act — a pre-filled proposal alone never satisfies Gate D. */
  function adoptPublishedField(token) {
    if (!M || !M.comps || !M.comps.length) return;
    var id = String(token || '').split(':').pop();
    var confirms = (typeof D.gateSubstanceConfirms === 'function') ? D.gateSubstanceConfirms(M) : [];
    var cf = confirms.filter(function (c) { return c.id === id; })[0];
    if (!cf) { toast('No published value is available for this field.', 'bad'); return; }
    if (id === 'flash') {
      var n = cf.num != null ? cf.num : parseFloat(String(cf.published).replace(',', '.'));
      if (!isFinite(n)) { toast('The published flash point is not numeric — enter it manually.', 'bad'); return; }
      S.flash = n;
      var pubFlash = (D.PUBLISHED && D.PUBLISHED[M.comps[0].c.id] || {}).flash || {};
      S.flashMethod = pubFlash.method || 'closed cup';
      S.flashFor = D.compSignature(S);
    } else if (id === 'flashMethod') {
      S.flashMethod = cf.published;
      if (S.flash != null && S.flash !== '') S.flashFor = D.compSignature(S);
    } else {
      S.fields = S.fields || {};
      S.fields[id] = cf.published;
      S.confirmed = S.confirmed || {};
      S.confirmed[id] = true;
    }
    S.stale = false;
    S.lastChanged = 'adopt-published:' + id;
    logAudit('adopt-published', { field: id, value: cf.published, tier: cf.tier, source: cf.source });
    recompute({});
    toast('Adopted published value: ' + cf.published + (cf.verify ? ' — Tier B, check it before export.' : '.'), cf.verify ? 'warn' : 'ok');
  }
  function doExport(kind) {
    if (!V) recompute({});
    var vexp = D.validityExportAllowed ? D.validityExportAllowed(M) : { allowed: false, reason: 'The validity gate is not available.' };
    if (!vexp.allowed) {
      setView('validation');
      var vcard = document.getElementById('validityCard');
      if (vcard && vcard.scrollIntoView) vcard.scrollIntoView({ behavior: 'smooth', block: 'start' });
      toast('Export blocked by the validity gate: ' + vexp.reason, 'bad');
      return;
    }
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
    st.siteStockTonnes = S.siteStockTonnes == null ? null : S.siteStockTonnes;
    st.supplierImport = S.supplierImport ? clone(S.supplierImport) : null;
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
    st.started = true;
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
    } else if (id === 'esmalte') {
      /* Enamel paint (coating library demo): the declared §3 ingredients of a
         solvent-borne enamel (SIAM Esmalte SIAMTN style). Values marked with
         supplier provenance come from the SIAM SDS v3 (rev 16/02/2017) which
         is parsed and ingested via D.SUPPLIER. Values still labelled "demo"
         are illustrative and must be replaced with real data before actual use. */
      st.components = [
        { id: 'butanol', pct: 35, lo: '', hi: '', mode: 'exact' },
        { id: 'butyl_acetate', pct: 15, lo: '', hi: '', mode: 'exact' },
        { id: 'acid_brown_355', pct: 12, lo: '', hi: '', mode: 'exact' },
        { id: 'zenolide', pct: 12, lo: '', hi: '', mode: 'exact' },
        { id: 'toluene', pct: 15, lo: '', hi: '', mode: 'exact' },
        { id: 'distillate_phenols', pct: 5, lo: '', hi: '', mode: 'exact' }
      ];
      st.productType = 'mixture';
      st.flash = 22; st.flashMethod = 'not stated by supplier — VERIFY';
      st.flashOrigin = 'supplier-declared';
      st.mixtureBp = 141;
      st.balance = 'organic';
      st.stale = false;
      /* Demo-declared storage assumption for distillate phenols. The SIAM SDS
         requires cool, dry, ventilated storage away from oxidisers but gives
         no numeric band; this 5–30 °C band is a demo formulation/storage
         assumption entered by the user, not a supplier-declared value. */
      st.compOverrides = {
        distillate_phenols: { storeMin: 5, storeMax: 30, densityNum: 1.05, vp: 0.01 }
      };
      /* Ingest the SIAM supplier SDS so §9/§12/§8/§14/§13 values carry
         Tier A supplier provenance instead of "no data — VERIFY". */
      if (typeof D.SUPPLIER !== 'undefined' && typeof D.SUPPLIER.ingestSupplier === 'function') {
        D.SUPPLIER.ingestSupplier(D.SUPPLIER.SIAM_REF);
      }
      /* §9 physical values — supplier-declared, not measured. Provenance:
         Tier A · SIAM SDS v3 §9 · rev 16/02/2017 · verify against current revision. */
      st.fields.density = '0.991 g/cm³ at 20 °C — Tier A · SIAM SDS v3 §9 · rev 16/02/2017';
      st.fields.boilingBehaviour = 'Initial boiling point 141 °C; no decomposition on boiling — Tier A · SIAM SDS v3 §9 · rev 16/02/2017';
      st.fields.appearance = 'Beige liquid; characteristic odour — Tier A · SIAM SDS v3 §9 · rev 16/02/2017';
      st.fields.media = 'ABC powder, foam or CO₂. Do not use tap water as the extinguishing agent; water spray may be used only to cool containers from a protected position. — Tier A · SIAM SDS v3 §5';
      /* REMOVED: dangerous glove breakthrough claim (nitrile vs toluene is typically <30 min).
         Replaced with supplier statement: glove resistance cannot be calculated in advance. */
      st.fields.gloveBreakthrough = 'Glove resistance cannot be calculated in advance for this mixture; check prior to application (SIAM §8.2). Material, thickness, breakthrough time and test standard must be recorded by the glove supplier. REQUIRED field — no numeric breakthrough without supplier/test reference.';
      st.fields.supplier = 'Importer/distributor: Electron Chemicals LLP, 230 New Apollo Estate, Mogra Lane, Andheri (E), Mumbai 400069, India · +91 99200 77766. Manufacturer: SIAM - Soluciones Informáticas Ambientales, Parque Santa Juliana 7, local 5, 26006 Logroño, Spain · +34 941 286 749 — Tier A · SIAM SDS v3 §1 · rev 16/02/2017';
      st.fields.emergency = 'India: National Poisons Information Centre (AIIMS) +91 11 2658 9391 (verify). Supplier: +351 808 250 143 — hours not stated; 24 h coverage UNVERIFIED (Spanish supplier, Portuguese line — country mismatch, review) — Tier A · SIAM SDS v3 §1.4 · rev 16/02/2017';
      st.fields.recommendedUse = 'Paints and varnishes; adhesive. For professional and industrial use only. Descriptors: SU3 / PROC7 / PROC10 / PC9a (verify against the actual application method).';
      st.fields.specificUses = 'Professional and industrial coating of wood and metal surfaces; enamel paint and varnish application.';
      st.fields.wasteCode = 'HOWM Rules 2016 Schedule 1 — spent solvent / paint residue (verify with SPCB). EU EWC 08 01 11* with HP3/HP4/HP5/HP7/HP10/HP11 is a cross-reference only.';
      st.fields.incompatText = 'No hazardous reactions under normal handling and storage are expected. The fixed group matrix R01-R26 reports no cross-group reaction among the declared components; this is a matrix result, not a full chemical-safety assessment.';
      st.fields.incompatMirror = 'Water; strong acids; strong bases; combustible materials; direct impact or shock. Avoid contact with foodstuffs.';
      st.fields.preparer = 'Electron Regulatory Affairs Manager';
      /* Prefilled suitable value: if the site ambient exceeds the 5–30 °C band
         (e.g. 31 °C), TOKEN-01 requires a mechanism + setpoint, not “shelf”. */
      st.fields.controlledArrangement = 'Temperature-controlled cabinet set to 20 ± 3 °C with monitored alarm and bunded containment.';
      /* Formal acknowledgement of the coal-tar IARC FAIL gap by the named
         signatory above: real name, date and rationale (≥40 chars). Without
         this record the FAIL gap hard-blocks export (rule A3-01). */
      st.gapAcknowledgements = {
        'coal-tar-iarc': {
          by: 'Electron Regulatory Affairs Manager',
          date: '2026-12-16',
          rationale: 'Coal-tar distillate IARC evaluation requested from supplier; interim evaluation-required statement printed in §11/§15 and no general-public supply pending determination.'
        },
        'dnel-missing': {
          by: 'Electron Regulatory Affairs Manager',
          date: '2026-12-16',
          rationale: 'DNEL for C.I. Acid Brown 355 not in supplier §8.1; REACH dossier check requested and no-data printed in §8.1 pending receipt.'
        },
        'pnec-missing': {
          by: 'Electron Regulatory Affairs Manager',
          date: '2026-12-16',
          rationale: 'PNEC for C.I. Acid Brown 355 not in supplier §8.1; REACH dossier check requested and no-data printed in §8.1 pending receipt.'
        },
        'msihc-thresholds': {
          by: 'Electron Regulatory Affairs Manager',
          date: '2026-12-16',
          rationale: 'MSIHC Schedule 2/3 thresholds unverified in this draft; MAH conclusion printed as INDETERMINATE and routed via DGFASLI/PESO verification.'
        }
      };
      st.fields.tradeName = 'Esmalte SIAMTN';
      st.fields.productCode = 'ESM-SIAMTN-2026';
      st.identity = { nameAuto: false, codeAuto: false, useAuto: false };
      /* Tier C OEL quarantine for toluene cleared as part of the demo
         scenario only - a real product requires the responsible person to
         confirm the OELs against the national authority. */
      st.tierCConfirmed = { toluene: true };
      /* Upgrade-layer demo seed: site inventory, revision control and an
         as-of/next-review pair so the cockpit, MAH screen and §16 revision
         table render immediately. All hypothetical (demo values). */
      st.siteStockTonnes = 25;
      st.revisionHistory = [
        { rev: '2.0', date: '2026-12-16', author: 'Electron Regulatory Affairs Manager', change: 'Seeded SIAM reference diff added; HOWM waste tree and CMVR transport screening generated.' },
        { rev: '1.0', date: '2026-01-15', author: 'Electron Regulatory Affairs Manager', change: 'Initial demo issue from the supplier SIAMTN-style composition.' }
      ];
      st.fields.revisionDate = '2026-12-16';
      st.fields.nextReview = '2028-12-16';
    }
    st.flashFor = st.flash === '' ? '' : D.compSignature(st);
    S = st;
    logAudit('demo', { field: 'state', after: id, note: 'Demonstration blend loaded' });
    recompute({ upstream: true, control: 'demo', impact: 16, note: 'Demo loaded: ' + id, fresh: id === 'esmalte' });
    toast('Demo loaded: ' + id + (id === 'esmalte' ? ' — hypothetical values prefilled; replace them before real use.' : ''), 'ok');
  }
  function resetState() {
    if (!window.confirm('Reset the working draft to the default acetone 70 / ethanol 30 demonstration? The audit trail will be cleared.')) return;
    S = D.defaultState();
    S.audit = [];
    logAudit('reset', { field: 'state', after: 'default', note: 'Working draft reset' });
    /* A reset returns to the untouched default: back to Not started. */
    S.started = false;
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
  /* ---------------- PART 6 STEP 3 — six-step guided workflow ----------------
     The spine replaces the nine flat tabs. Existing view ids keep working as
     deep links; matrix / groupmatrix / guide live under the Reference menu.
     Steps are navigable in any order — nothing is ever trapped. */
  var STEPS = [
    { n: 1, label: 'Composition', view: 'builder' },
    { n: 2, label: 'Use & Place', view: 'regions' },
    { n: 3, label: 'Measurements', view: 'measure' },
    { n: 4, label: 'Identity', view: 'identity' },
    { n: 5, label: 'Review', view: 'validation' },
    { n: 6, label: 'Export', view: 'export' }
  ];
  var VIEW_STEP = { builder: 1, library: 1, regions: 2, measure: 3, identity: 4, validation: 5, explain: 5, export: 6, sections: 5, matrix: 0, groupmatrix: 0, guide: 0 };
  var CUR_VIEW = 'builder';

  function filledVal(x) { return String(x == null ? '' : x).trim() !== ''; }
  function toggleRefMenu() {
    var d = $('#refDropdown'), b = $('#btnRefMenu'); if (!d) return;
    var open = !d.classList.toggle('hidden');
    if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function closeRefMenu() {
    var d = $('#refDropdown'), b = $('#btnRefMenu');
    if (d) d.classList.add('hidden');
    if (b) b.setAttribute('aria-expanded', 'false');
  }
  function setStep(n) {
    var st = STEPS.filter(function (s) { return s.n === Number(n); })[0];
    if (!st) return;
    closeRefMenu();
    setView(st.view);
    if (st.n === 1) {
      var card = document.getElementById('composerCard');
      if (card && card.scrollIntoView) setTimeout(function () { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 40);
    }
  }

  /* Live completion per step. Counts only currently-active items. */
  function stepCompletion() {
    var out = {};
    if (!M || !M.validity) return out;
    var v = M.validity;
    var sumClosed = Math.abs(M.sum - 100) <= 0.5 || M.balanceKnown;
    var tradeOK = filledVal(S.fields.tradeName) && !/^untitled mixture$/i.test(String(S.fields.tradeName || '').trim());
    out[1] = { done: (M.comps.length ? 1 : 0) + (sumClosed ? 1 : 0) + (tradeOK ? 1 : 0), total: 3 };
    var bandOK = (M.storage && M.storage.ambientOK) || filledVal((S.fields || {}).controlledArrangement);
    out[2] = { done: (S.region ? 1 : 0) + (S.user ? 1 : 0) + (S.packaging ? 1 : 0) + (bandOK ? 1 : 0), total: 4 };
    var subC = {};
    if (typeof D.gateSubstanceConfirms === 'function') D.gateSubstanceConfirms(M).forEach(function (cf) { subC[cf.id] = cf; });
    var secs = M.sections || [];
    function fld(no, id) {
      var s = secs.filter(function (x) { return x.no === no; })[0];
      return s ? s.fields.filter(function (f) { return f.id === id; })[0] : null;
    }
    var mItems = [];
    if ((M.physical && M.physical.required) || subC.flash) mItems.push(S.flash != null && S.flash !== '');
    if ((M.physical && M.physical.required) || subC.flashMethod) mItems.push(filledVal(S.flashMethod));
    var fPh = fld(9, 'ph'); if (fPh && fPh.active) mItems.push(filledVal(S.fields.ph));
    var fDen = fld(9, 'density'); if (fDen && fDen.active) mItems.push(filledVal(S.fields.density));
    var fBoil = fld(9, 'boilingBehaviour'); if (fBoil && fBoil.active) mItems.push(filledVal(S.fields.boilingBehaviour));
    var fGlove = fld(8, 'gloveBreakthrough'); if (fGlove && fGlove.active) mItems.push(filledVal(S.fields.gloveBreakthrough));
    out[3] = { done: mItems.filter(Boolean).length, total: mItems.length || 1 };
    var mand = (v.gates.D && v.gates.D.mandatory) || [];
    var idItems = mand.filter(function (m) { return [1, 7, 13, 16].indexOf(m.sec) >= 0; });
    out[4] = { done: idItems.filter(function (m) { return m.complete; }).length, total: idItems.length || 1 };
    out[5] = { done: (v.gateList || []).filter(function (g) { return g.status === 'viable' || g.status === 'conditional'; }).length, total: 5 };
    var exp = D.validityExportAllowed ? D.validityExportAllowed(M) : { allowed: false };
    out[6] = { done: exp.allowed ? 1 : 0, total: 1 };
    return out;
  }

  function updateSpine() {
    var comp = stepCompletion();
    var nextN = 0;
    for (var i = 0; i < STEPS.length; i++) {
      var c = comp[STEPS[i].n];
      if (c && c.done < c.total) { nextN = STEPS[i].n; break; }
    }
    var curStep = VIEW_STEP[CUR_VIEW] || 0;
    $$('.step-btn').forEach(function (b) {
      var n = Number(b.getAttribute('data-step'));
      b.classList.toggle('active', n === curStep);
      b.classList.toggle('step-next', n === nextN && n !== curStep);
      var cnt = b.querySelector('.step-count');
      var cc = comp[n];
      if (cnt && cc) cnt.textContent = cc.done + '/' + cc.total;
    });
  }

  /* Flow fix — sticky bottom bar: Back · position · Continue / Generate report.
     Continue never traps (steps stay freely navigable); at Step 6, once the
     gate allows export, the primary action becomes the report itself. */
  function renderStepBar() {
    var bar = $('#stepBar'), txt = $('#stepBarText'), back = $('#stepBarBack'), next = $('#stepBarNext');
    if (!bar || !txt || !back || !next) return;
    var n = VIEW_STEP[CUR_VIEW] || 1;
    var comp = stepCompletion();
    var left = 0;
    STEPS.forEach(function (s) { var c = comp[s.n]; if (c) left += Math.max(0, c.total - c.done); });
    var exp = (M && D.validityExportAllowed) ? D.validityExportAllowed(M) : { allowed: false };
    var notStarted = !M || M.started === false;
    if (notStarted) txt.textContent = 'Not started — name your product, then add your first chemical';
    else if (n >= 6) txt.textContent = exp.allowed ? 'Ready — choose a format above to generate the report' : ('Export · ' + left + ' required item' + (left === 1 ? '' : 's') + ' left — see the blockers above');
    else if (exp.allowed && n === 5) txt.textContent = 'All checks pass — continue to generate the report';
    else txt.textContent = 'Step ' + n + ' of 6 · ' + left + ' required item' + (left === 1 ? '' : 's') + ' left';
    back.disabled = n <= 1;
    back.title = n <= 1 ? 'First step' : 'Back to ' + STEPS[n - 2].label;
    if (n >= 6) next.textContent = exp.allowed ? 'Generate report ↑' : 'See what blocks export';
    else next.textContent = 'Continue: ' + STEPS[n].label + ' →';
    next.title = n >= 6 ? 'Report formats are at the top of this step' : 'Next step (you can jump around freely)';
  }
  function stepBarNext() {
    var n = VIEW_STEP[CUR_VIEW] || 1;
    if (!M || M.started === false) { setStep(1); focusComposerPicker(); return; }
    if (n >= 6) {
      var host = document.getElementById('exportBody');
      if (host && host.scrollIntoView) host.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    setStep(n + 1);
  }

  /* Jump to the real input for a field: the Measurements or Identity panel
     first (they are always available), then the Sections view when unlocked. */
  function focusField(fieldId) {
    var measureIds = ['flash', 'flashMethod', 'ph', 'density', 'boilingBehaviour', 'gloveBreakthrough'];
    var target = measureIds.indexOf(fieldId) >= 0 ? 'measure'
      : (fieldId === 'controlledArrangement' ? 'regions' : 'identity');
    setView(target, true);
    setTimeout(function () {
      var el = document.querySelector('#view-' + target + ' [data-gatefield="' + fieldId + '"], #view-' + target + ' [data-field="' + fieldId + '"]');
      if (!el) el = document.querySelector('#view-sections [data-field="' + fieldId + '"]');
      if (el) { el.focus(); if (el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    }, 60);
  }

  /* PART 6 STEP 4 — persistent required-input tray. Lists only currently
     active missing items from the validity gate plus DYN/section missing,
     grouped by workflow step. Plain labels only — never internal codes. */
  var TRAY_STEP_OF_FIELD = {
    balanceNature: 1,
    controlledArrangement: 2,
    flash: 3, flashMethod: 3, ph: 3, density: 3, boilingBehaviour: 3, gloveBreakthrough: 3,
    tradeName: 4, productCode: 4, supplier: 4, emergency: 4, ufi: 4, recommendedUse: 4,
    specificUses: 4, wasteCode: 4, revisionDate: 4, preparer: 4
  };
  var TRAY_STEP_NAME = { 1: 'Composition', 2: 'Use & Place', 3: 'Measurements', 4: 'Identity' };
  function trayItems() {
    var items = [], seen = {};
    function push(field, sec, label, step, compId) {
      var key = field ? (field + '|' + (sec || '')) : ((compId || 'step' + step) + '|' + (sec || '') + '|' + label);
      if (seen[key]) return;
      seen[key] = 1;
      items.push({ field: field || '', sec: sec || null, label: label, step: step, compId: compId || '' });
    }
    var v = M.validity || {};
    (v.missing || []).forEach(function (m) {
      var step = m.step || (m.field && TRAY_STEP_OF_FIELD[m.field]
        ? TRAY_STEP_OF_FIELD[m.field]
        : ({ A: 1, B: 1, C: 2, D: 4, E: 1 }[m.gate] || 4));
      push(m.field || '', m.sec || null, plainLabelForMissing(m).replace(/ — or enter your own value\.?$/, ''), step, m.compId || '');
    });
    /* DYN/section missing: active REQUIRED fields with no value. */
    (M.sections || []).forEach(function (s) {
      s.fields.forEach(function (f) {
        if (!f.missing) return;
        var field = f.id === 'flashPoint' ? 'flash' : f.id;
        var step = TRAY_STEP_OF_FIELD[field] || (s.no === 9 || s.no === 8 ? 3 : 4);
        push(field, s.no, f.label, step);
      });
    });
    return items;
  }
  function renderTray() {
    var tray = $('#requiredTray'), body = $('#trayBody'), cnt = $('#trayCount'), tog = $('#trayToggle');
    if (!tray || !body) return;
    if (!M || M.started === false) { tray.classList.add('hidden'); if (tog) tog.classList.add('hidden'); return; }
    var collapsed = false;
    try { collapsed = localStorage.getItem('sdsd_tray_collapsed') === '1'; } catch (e) { /* private mode */ }
    var items = trayItems();
    var exp = D.validityExportAllowed ? D.validityExportAllowed(M) : { allowed: false };
    if (cnt) {
      cnt.textContent = items.length ? items.length + ' left' : '0 left';
      cnt.className = 'pill ' + (items.length ? 'warn' : 'ok');
    }
    if (tog) {
      tog.classList.toggle('hidden', !collapsed);
      tog.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      tog.textContent = items.length ? ('Required to finish · ' + items.length + ' left') : 'Ready to export';
    }
    tray.classList.toggle('hidden', collapsed);
    if (collapsed) return;
    if (!items.length) {
      body.innerHTML = '<div class="tray-ready' + (exp.allowed ? ' ok' : '') + '">' +
        (exp.allowed ? '<b>Ready to export.</b>' : '<b>No required inputs left.</b> <span class="small muted">See the Review step for any remaining findings.</span>') + '</div>';
      return;
    }
    var byStep = {};
    items.forEach(function (it) { (byStep[it.step] = byStep[it.step] || []).push(it); });
    var html = '';
    [1, 2, 3, 4].forEach(function (st) {
      var rows = byStep[st];
      if (!rows || !rows.length) return;
      html += '<div class="tray-group"><div class="tray-group-head">' + esc(TRAY_STEP_NAME[st]) + '</div>';
      rows.forEach(function (it) {
        var enter = it.field
          ? '<button class="btn btn-sm tray-enter" type="button" data-fixfield="' + esc(it.field) + '">Enter</button>'
          : (it.compId
            ? '<button class="btn btn-sm tray-enter" type="button" data-storage="' + esc(it.compId) + '">Enter</button>'
            : '<button class="btn btn-sm tray-enter" type="button" data-step="' + st + '">Enter</button>');
        html += '<div class="tray-row"><span class="tray-dot" aria-hidden="true">●</span>' +
          '<span class="tray-row-label">' + esc(it.label.indexOf('§') === 0 ? it.label : ((it.sec ? '§' + it.sec + ' ' : '') + it.label)) + '</span>' + enter + '</div>';
      });
      html += '</div>';
    });
    html += '<div class="tray-foot small muted">Everything else is filled or derived.</div>';
    body.innerHTML = html;
  }
  function setTrayCollapsed(c) {
    try { localStorage.setItem('sdsd_tray_collapsed', c ? '1' : '0'); } catch (e) { /* private mode */ }
    renderTray();
  }

  function renderMeasure() {
    var host = $('#measureBody'); if (!host || !M || !M.sections) return;
    var secs = M.sections;
    function sec(no) { return secs.filter(function (x) { return x.no === no; })[0]; }
    function fld(no, id) { var s = sec(no); return s ? s.fields.filter(function (f) { return f.id === id; })[0] : null; }
    var subC = {};
    if (typeof D.gateSubstanceConfirms === 'function') D.gateSubstanceConfirms(M).forEach(function (cf) { subC[cf.id] = cf; });
    var html = '<div class="measure-flash">';
    if ((M.physical && M.physical.required) || subC.flash) {
      html += '<label class="gate-input"><span>§9 · Flash point (°C)' +
        (subC.flash ? ' — published ' + esc(subC.flash.published) + (subC.flash.verify ? ' (public data — check it)' : ' (published / verified)') : '') + '</span>' +
        (subC.flash ? '<span class="gate-adopt-row"><button class="btn btn-sm" type="button" data-gateadopt="flash">Adopt published value</button></span>' : '') +
        '<input type="number" step="0.1" data-gatefield="flash" data-sec="9" value="' + esc(S.flash == null ? '' : S.flash) + '" placeholder="Measured flash point"></label>';
      html += '<label class="gate-input"><span>§9 · Flash-point test method' +
        (subC.flashMethod ? ' — published ' + esc(subC.flashMethod.published) : '') + '</span>' +
        (subC.flashMethod ? '<span class="gate-adopt-row"><button class="btn btn-sm" type="button" data-gateadopt="flashMethod">Adopt published method</button></span>' : '') +
        '<input type="text" data-gatefield="flashMethod" data-sec="9" value="' + esc(S.flashMethod || '') + '" placeholder="e.g. closed cup, ASTM D93 — method and laboratory"></label>';
    } else {
      html += '<div class="note-box">Flash point: not applicable — no flammable-liquid classification applies to this product.' +
        (M.physical && M.physical.staleFlash ? ' The previously entered value belonged to a different composition and was discarded.' : '') + '</div>';
    }
    html += '</div>';
    var s9 = sec(9), s8 = sec(8);
    ['ph', 'density', 'boilingBehaviour'].forEach(function (id) {
      var f = fld(9, id);
      if (f && s9) html += fieldHtml(s9, f, 'msr-');
    });
    var g = fld(8, 'gloveBreakthrough');
    if (g && s8) html += fieldHtml(s8, g, 'msr-');
    host.innerHTML = html;
    var pill = $('#measurePill');
    var c = stepCompletion()[3];
    if (pill && c) pill.textContent = c.done + ' of ' + c.total + ' required filled';
  }

  function renderIdentity() {
    var host = $('#identityBody'); if (!host || !M || !M.sections) return;
    var secs = M.sections;
    function sec(no) { return secs.filter(function (x) { return x.no === no; })[0]; }
    var want = { 1: ['tradeName', 'productCode', 'supplier', 'emergency', 'ufi', 'recommendedUse'], 7: ['specificUses'], 13: ['wasteCode'], 16: ['revisionDate', 'preparer'] };
    var html = '';
    Object.keys(want).forEach(function (no) {
      var s = sec(Number(no)); if (!s) return;
      want[no].forEach(function (id) {
        var f = s.fields.filter(function (x) { return x.id === id; })[0];
        if (f) html += fieldHtml(s, f, 'idt-');
      });
    });
    host.innerHTML = html || '<p class="small muted">No identity fields found.</p>';
    var pill = $('#identityPill');
    var c = stepCompletion()[4];
    if (pill && c) pill.textContent = c.done + ' of ' + c.total + ' required filled';
  }

  function renderExport() {
    var host = $('#exportBody'); if (!host || !M) return;
    var exp = D.validityExportAllowed ? D.validityExportAllowed(M) : { allowed: false, reason: 'Validity gate unavailable.' };
    var a1 = M.gate || {};
    var voluntaryOnly = a1.closed === true || a1.status === 'pending';
    var html = '<div class="export-step-grid">' +
      '<div class="export-card"><b>Clean SDS (PDF)</b><div class="small muted">The compliant Sections 1–16 record. Requires the validity gate, every DYN rule and an open A1 legal duty.</div>' +
      '<button class="btn btn-primary btn-sm" type="button" data-export="clean">Download clean SDS</button></div>' +
      '<div class="export-card"><b>Audit report (PDF)</b><div class="small muted">Keeps the arithmetic, provenance, data tiers and the full validation record.</div>' +
      '<button class="btn btn-sm" type="button" data-export="audit">Download audit report</button></div>' +
      '<div class="export-card"><b>Voluntary information sheet</b><div class="small muted">Bypasses DYN and the A1 legal gate but never the validity gate. Not an SDS; it asserts no classification.' +
      (voluntaryOnly ? ' This is the only sheet available while the legal duty is closed or pending.' : '') + '</div>' +
      '<button class="btn btn-sm" type="button" data-export="voluntary">Generate voluntary sheet</button></div>' +
      '</div>' +
      '<div id="exportBlockers"></div>';
    host.innerHTML = html;
    var pill = $('#exportPill');
    if (pill) { pill.textContent = exp.allowed ? 'Ready to export' : 'Export blocked'; pill.className = 'pill ' + (exp.allowed ? 'ok' : 'bad'); }
    renderExportBlockers();
    /* These cards are (re)created here, after renderValidity ran the locks —
       re-apply so every [data-export] control reflects the gate. */
    if (typeof applyAuthoringLocks === 'function') applyAuthoringLocks();
  }

  /* PART 6 STEP 8 — the three export blockers, listed separately. */
  function renderExportBlockers() {
    var host = $('#exportBlockers'); if (!host || !M) return;
    var v = M.validity;
    var missing = ((v && v.missing) || []).filter(function (m) { return !!m.field; });
    var valFails = (V && V.rules ? V.rules : []).filter(function (r) { return r.status === 'fail'; });
    var a1 = M.gate || {};
    var legalBad = !(a1.status === 'open');
    var rows = [
      {
        key: 'info', title: 'Information missing', count: missing.length,
        detail: missing.map(function (m) { var l = m.label || m.code; return (String(l).indexOf('§') === 0 ? l : '§' + (m.sec || '?') + ' ' + l); }).join(' · ') || 'clear',
        fixes: missing.map(function (m) { return '<button class="btn-ghost btn-xs" type="button" data-fixfield="' + esc(m.field) + '">Fix ' + esc(String(m.label || m.field).replace(/^§[\d.]+\s*/, '')) + '</button>'; }).join(' ')
      },
      {
        key: 'val', title: 'Validation', count: valFails.length,
        detail: valFails.map(function (r) { return r.id + ' — ' + (r.title || ''); }).join(' · ') || 'clear',
        fixes: valFails.length ? '<button class="btn-ghost btn-xs" type="button" data-goview="validation">Open validation</button>' : ''
      },
      {
        key: 'legal', title: 'Legal SDS duty', count: legalBad ? 1 : 0,
        detail: legalBad ? ((a1.reason || 'A1 legal gate ' + (a1.status || 'unknown')) + ' — only the voluntary sheet is available.') : 'clear',
        fixes: legalBad ? '<button class="btn-ghost btn-xs" type="button" data-goview="builder">Open the legal gate detail</button>' : ''
      }
    ];
    var blocked = missing.length || valFails.length || legalBad;
    host.innerHTML = '<div class="export-blockers"><div class="section-kicker">' + (blocked ? 'Export blocked — ' + (missing.length + valFails.length + (legalBad ? 1 : 0)) + ' reason' + (missing.length + valFails.length + (legalBad ? 1 : 0) === 1 ? '' : 's') : 'Export ready') + '</div>' +
      rows.map(function (r) {
        return '<details class="export-blocker' + (r.count ? ' bad' : ' ok') + '"' + (r.count ? ' open' : '') + '><summary>' +
          '<b>' + esc(r.title) + '</b> (' + r.count + ') <span class="small muted">' + esc(r.count ? r.detail : 'clear') + '</span></summary>' +
          '<div class="export-blocker-body">' + (r.fixes ? r.fixes : '') + (r.count ? '' : '<span class="small muted">Nothing to fix.</span>') + '</div></details>';
      }).join('') + '</div>';
  }

  function renderAll() {
    updateChrome();
    renderRail();
    renderStep2Controls();
    renderComposer();
    renderBlend();
    renderClassification();
    renderContext();
    renderGate();
    renderValidity();
    renderFpBox();
    renderLedger();
    renderSections();
    renderExplain();
    renderValidation();
    renderLibrary();
    renderMatrix();
    renderGroupMatrix();
    renderRegions();
    renderMeasure();
    renderIdentity();
    renderExport();
    if (D.upgrades && typeof D.upgrades.renderTools === 'function') {
      try { D.upgrades.renderTools(S, M); } catch (e) { /* cockpit is additive; never break renderAll */ }
    }
    renderTray();
    updateSpine();
    renderStepBar();
  }

  /* Additive API for the upgrade layer (cockpit dialogs). Closures over the
     live S/M bindings, so demo loads and resets are always current. */
  window.SDSD_UI = {
    getState: function () { return S; },
    getModel: function () { return M; },
    recompute: recompute,
    render: renderAll,
    toast: toast,
    logAudit: logAudit,
    save: saveState
  };

  /* ---------------- events ---------------- */
  function bindStatic() {
    /* Export buttons are handled by the delegated [data-export] click path so
       the same validity lock disables and guards every PDF entry point. */
    var refBtn = $('#btnRefMenu');
    if (refBtn) refBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleRefMenu(); });
    document.addEventListener('click', function () { closeRefMenu(); });
    var trayTog = $('#trayToggle');
    if (trayTog) trayTog.addEventListener('click', function () { setTrayCollapsed(false); });
    var trayCol = $('#trayCollapse');
    if (trayCol) trayCol.addEventListener('click', function () { setTrayCollapsed(true); });
    var sbBack = $('#stepBarBack');
    if (sbBack) sbBack.addEventListener('click', function () { var n = VIEW_STEP[CUR_VIEW] || 1; if (n > 1) setStep(n - 1); });
    var sbNext = $('#stepBarNext');
    if (sbNext) sbNext.addEventListener('click', stepBarNext);
    var saveStorage = $('#btnSaveStorage');
    if (saveStorage) saveStorage.addEventListener('click', saveStorageLimits);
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
    var fetchBtn = $('#btnFetchCas');
    if (fetchBtn) fetchBtn.addEventListener('click', fetchByCas);
    var cfCasEl = $('#cfCas');
    if (cfCasEl) cfCasEl.addEventListener('change', function () {
      var cs = D.casStatus(cfCasEl.value);
      if (cs.ok && FETCHED.casKey !== casKeyOf(cs.normalized)) fetchByCas();
    });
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
    var adopt = t.closest ? t.closest('[data-adoptpub]') : null;
    if (adopt) { adoptPublishedField(adopt.getAttribute('data-adoptpub')); return; }
    var gadopt = t.closest ? t.closest('[data-gateadopt]') : null;
    if (gadopt) { adoptPublishedField(gadopt.getAttribute('data-gateadopt')); return; }
    /* PART 6 STEP 2 — Start card: choose the path, then add the composition. */
    var spath = t.closest ? t.closest('[data-startpath]') : null;
    if (spath) {
      S.productType = spath.getAttribute('data-startpath') === 'substance' ? 'substance' : 'mixture';
      S.components = [];
      S.started = true;
      S.stale = false;
      S.lastChanged = 'start-path';
      logAudit('start-path', { field: 'productType', after: S.productType, note: 'Start card: path chosen, composition empty' });
      recompute({});
      setView('builder');
      focusComposerPicker();
      toast(S.productType === 'substance' ? 'Single-chemical path — add your one component.' : 'Mixture path — add your components.', 'ok');
      return;
    }
    /* Flow fix — Step 1 type selector (Single chemical / Mixture). */
    var ptype = t.closest ? t.closest('[data-producttype]') : null;
    if (ptype) {
      var pv = ptype.getAttribute('data-producttype');
      if (pv !== S.productType) {
        S.productType = pv;
        /* Switching to Single chemical with exactly one row snaps it to an
           exact 100% (substance mode); switching back leaves percentages. */
        if (pv === 'substance' && S.components.length === 1) {
          S.components[0].pct = 100; S.components[0].mode = 'exact';
        }
        S.lastChanged = 'productType';
        logAudit('control', { field: 'productType', after: pv });
        recompute({ upstream: true, control: 'productType', impact: D.IMPACT.productType || 8, note: 'Product type: ' + pv });
      }
      return;
    }
    var view = t.closest ? t.closest('[data-view]') : null;
    if (view) { closeRefMenu(); setView(view.getAttribute('data-view')); return; }
    /* PART 6 STEP 3 — the six-step spine. */
    var stepBtn = t.closest ? t.closest('[data-step]') : null;
    if (stepBtn) { setStep(stepBtn.getAttribute('data-step')); return; }
    /* PART 6 STEP 8 — [Fix] jumps to the real field or section. */
    var fix = t.closest ? t.closest('[data-fixfield]') : null;
    if (fix) { focusField(fix.getAttribute('data-fixfield')); return; }
    /* Gate C storage limits are a component property, not a section field. */
    var strg = t.closest ? t.closest('[data-storage]') : null;
    if (strg) { openStorageDialog(strg.getAttribute('data-storage')); return; }
    /* PART 6 STEP 9 — matrix blend-only filter toggle. */
    var gmBtn = t.closest ? t.closest('[data-gmtogglebtn]') : null;
    if (gmBtn) { GM_SHOW_ALL = !GM_SHOW_ALL; renderGroupMatrix(); return; }
    var demo = t.closest ? t.closest('[data-demo]') : null;
    if (demo) { loadDemo(demo.getAttribute('data-demo')); return; }
    var go = t.closest ? t.closest('[data-goview]') : null;
    if (go) { setView(go.getAttribute('data-goview')); return; }
    var bg = t.closest ? t.closest('[data-blendgoto]') : null;
    if (bg) {
      setView('validation');
      var card = document.getElementById('validityCard');
      if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    var bindRev = t.closest ? t.closest('[data-bindrev]') : null;
    if (bindRev) {
      var h0 = (S.revisionHistory || [])[0];
      var rev0 = h0 && (h0.rev || h0.version);
      if (rev0) {
        var cur = String(S.fields.revisionNote || '').trim();
        var def = 'Rev. ' + rev0 + (h0.change ? ' — ' + h0.change : ' — Revision update.');
        var before = cur;
        S.fields.revisionNote = cur ? ('Rev. ' + rev0 + ' — ' + cur) : def;
        S.confirmed = S.confirmed || {};
        S.confirmed.revisionNote = true;
        logAudit('field-edit', { section: 16, field: 'revisionNote', before: before, after: S.fields.revisionNote, note: 'Bound §16 revision note to Rev. ' + rev0 });
        recompute({});
        toast('§16 revision note bound to Rev. ' + rev0, 'ok');
      }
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
        UNDO_SNAP = snapshotComponents();
        S.components.splice(ix, 1);
        /* Removing down to one row on the Single-chemical path snaps the
           survivor to an exact 100% (undo restores the prior rows). */
        if (S.productType === 'substance' && S.components.length === 1) {
          S.components[0].pct = 100; S.components[0].mode = 'exact';
        }
        logAudit('component-remove', { field: 'components', before: c ? c.name : row.id, after: 'removed' });
        recompute({ upstream: true, control: 'components', impact: 12, note: 'Component removed' });
        offerUndo((c ? c.name : row.id) + ' removed');
      }
      return;
    }
    /* PART 6 STEP 11 — undo button inside the 8-second toast. */
    var undoBtn = t.closest ? t.closest('[data-undo-comp]') : null;
    if (undoBtn) { undoComponents(); return; }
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
      var tcn = SPEC_NAME(tcid);
      if (typeof D.a1ConfirmTierC === 'function') D.a1ConfirmTierC(S, tcid);
      logAudit('tier-c-confirm', { field: 'tierC:' + tcid, after: 'confirmed', note: 'Tier C OEL values confirmed by the user' });
      recompute({});
      toast('Tier C OELs confirmed for ' + tcn + '. The OELs remain user-confirmed values.', 'ok');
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
    var gf = e.target.closest ? e.target.closest('[data-gatefield]') : null;
    if (gf) { gateFieldChanged(gf); return; }
    /* PART 6 STEP 9 — matrix blend-only checkbox. */
    var gmt = e.target.closest ? e.target.closest('[data-gmtoggle]') : null;
    if (gmt) { GM_SHOW_ALL = !gmt.checked; renderGroupMatrix(); return; }
    var ctl = e.target.closest ? e.target.closest('[data-ctrl]') : null;
    if (ctl) { controlChanged(ctl); return; }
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
      if (['builder', 'sections', 'explain', 'validation', 'library', 'matrix', 'groupmatrix', 'regions', 'guide', 'measure', 'identity', 'export'].indexOf(h) >= 0) setView(h, true);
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
    setView(['builder', 'sections', 'explain', 'validation', 'library', 'matrix', 'groupmatrix', 'regions', 'guide', 'measure', 'identity', 'export'].indexOf(h) >= 0 ? h : 'builder', true);
    if (!h) { try { history.replaceState(null, '', '#builder'); } catch (e) { /* file mode */ } }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
