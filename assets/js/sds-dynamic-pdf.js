/* Dynamic SDS engine - PDF export.
   Two outputs: a clean Sections 1-16 SDS and a separate audit report.
   Both are gated by the DYN validation result. jsPDF 2.5.x UMD. */
(function () {
  'use strict';
  var D = window.SDSD;
  if (!D) return;

  var C = {
    navy: [15, 92, 140], ink: [22, 25, 29], grey: [90, 98, 107],
    body: [43, 54, 66], line: [214, 219, 224], soft: [244, 246, 248],
    red: [200, 16, 46], green: [6, 118, 71], amber: [181, 71, 8]
  };

  function getJ() { return (window.jspdf && window.jspdf.jsPDF) || window.jsPDF || null; }
  function pdfSafe(value) {
    var s = String(value == null ? '' : value);
    var map = {
      '–': '-', '—': '-', '−': '-', '≥': '>=', '≤': '<=', '×': 'x', '≈': '~', '≠': '!=',
      '→': '->', '←': '<-', '·': '-', '•': '-', '●': '-', '○': 'o', '…': '...',
      '’': "'", '‘': "'", '“': '"', '”': '"',
      'µ': 'u', 'Σ': 'Sum', '∑': 'Sum', 'Δ': 'd', '€': 'EUR', '™': '(TM)', '®': '(R)', '©': '(C)',
      '✓': '[OK]', '✔': '[OK]', '✗': '[X]', '✘': '[X]',
      '½': '1/2', '¼': '1/4', '¾': '3/4', '\u00A0': ' '
    };
    s = s.replace(/[\u2080-\u2089]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x2080 + 48); });
    s = s.replace(/[₁₂₃₄₅₆₇₈₉₀⁰¹²³⁴⁵⁶₇₈₉–—−≥≤×≈≠→←·•●○…’‘“”µΣ∑Δ€™®©✓✔✗✘½¼¾\u00A0]/g, function (c) { return map[c] || c; });
    /* Helvetica carries no Devanagari glyphs: Devanagari is rendered to canvas
       images on the label page; body text stays Latin-1 to avoid mojibake. */
    return s.replace(/[^\u0000-\u00FF\n]/g, '?');
  }
  function slug(s) {
    return String(s || 'SDS').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 64) || 'SDS';
  }
  function today() { return D.today(); }

  /* Short regulation citation printed in the header of every page, mirroring the
     supplier SDS style ("According to 1907/2006/EC (REACH), 2015/830/EU").
     Kept short so it fits on one line; the full register is in Section 15. */
  function regulationCitation(region) {
    var r = String(region || 'global').toLowerCase();
    if (r === 'india') return 'According to BIS IS 17889:2022; MSIHC Rules, 1989; Petroleum Rules, 2002 (PESO); HOWM Rules, 2016; CMVR, 1989; OSH and WC Code, 2020';
    if (r === 'fr' || r === 'de' || r === 'es') return 'According to Regulation (EC) No 1272/2008 (CLP); Regulation (EC) No 1907/2006 (REACH) as amended by (EU) 2020/878';
    if (r === 'uk') return 'According to GB CLP Regulation (as retained); UK REACH';
    if (r === 'us') return 'According to OSHA Hazard Communication Standard 29 CFR 1910.1200';
    if (r === 'ca') return 'According to Hazardous Products Act; Hazardous Products Regulations (SOR/2015-17)';
    return 'According to GHS (10th revised edition); UN Model Regulations';
  }

  function Doc(S, M, kind) {
    var J = getJ();
    if (!J) return null;
    this.S = S; this.M = M; this.kind = kind;
    this.d = new J({ unit: 'mm', format: 'a4', compress: true });
    this.W = 210; this.H = 297; this.ML = 15; this.MR = 15; this.TOP = 23.5; this.BOT = 18;
    this.CW = this.W - this.ML - this.MR;
    this.y = this.TOP;
    this.product = this.productName();
    this.d.setProperties({
      title: (kind === 'audit' ? 'SDS audit report - ' : (kind === 'voluntary' ? 'Product information sheet (not an SDS) - ' : 'Safety data sheet - ')) + this.product,
      subject: 'Sections 1-16 - ' + (M.regionMeta.label || 'Global'),
      author: 'Dynamic Mixture SDS Engine',
      creator: 'Dynamic Mixture SDS Engine - Sections 1-16'
    });
    /* 14-upgrade layer: PDF language metadata, document fingerprint and
       section-page recording for bookmarks / TOC. All guarded: a PDF
       feature must never break the export. */
    this.sectionPages = {};
    this.labelPageNo = 0;
    this.frontOffset = 0;
    try {
      var langMap = { india: 'en', fr: 'fr', de: 'de', es: 'es', uk: 'en-GB', us: 'en-US', ca: 'en-CA', global: 'en' };
      if (typeof this.d.setLanguage === 'function') this.d.setLanguage(langMap[M.region] || 'en');
    } catch (e) { /* language metadata is additive */ }
    try {
      this.fingerprint = (D.upgrades && D.upgrades.fingerprint) ? D.upgrades.fingerprint(M) : '';
    } catch (e) { this.fingerprint = ''; }
    this.pageHeader();
  }

  /* ---------- low-level helpers ---------- */
  Doc.prototype.fieldVal = function (no, id) {
    var sec = (this.M.sections || []).filter(function (s) { return s.no === no; })[0];
    if (!sec) return '';
    var f = sec.fields.filter(function (x) { return x.id === id; })[0];
    return f ? f.value : '';
  };
  Doc.prototype.productName = function () {
    return this.fieldVal(1, 'tradeName') || 'Untitled product';
  };

  Doc.prototype.pageHeader = function () {
    var d = this.d, M = this.M;
    var textX = this.ML;
    if (D.LOGO && D.LOGO.dataUri) {
      try {
        var lw = 22, lh = lw / (D.LOGO.aspect || (D.LOGO.width / D.LOGO.height) || 2.45);
        d.addImage(D.LOGO.dataUri, 'JPEG', this.ML, 3.4, lw, lh, undefined, 'FAST');
        textX = this.ML + lw + 4;
      } catch (e) { textX = this.ML; }
    }
    d.setFont('helvetica', 'bold'); d.setFontSize(this.kind === 'voluntary' ? 6.7 : 7.2);
    if (this.kind === 'voluntary') {
      d.setTextColor(C.red[0], C.red[1], C.red[2]);
      d.text(pdfSafe('PRODUCT INFORMATION SHEET  |  VOLUNTARY  |  NOT AN SDS  |  ' + String(M.regionMeta.label || 'Global').toUpperCase()), textX, 8);
    } else {
      d.setTextColor(C.navy[0], C.navy[1], C.navy[2]);
      d.text(pdfSafe('SAFETY DATA SHEET  |  SECTIONS 1-16  |  ' + String(M.regionMeta.label || 'Global').toUpperCase()), textX, 8);
    }
    d.setFont('helvetica', 'normal'); d.setFontSize(6.2); d.setTextColor(C.grey[0], C.grey[1], C.grey[2]);
    d.text(pdfSafe(regulationCitation(M.region)), textX, 11.5);
    d.text(pdfSafe('Input values and derived record  |  ' + (M.regionMeta.lang || 'English')), this.W - this.MR, 8, { align: 'right' });
    d.setDrawColor(C.line[0], C.line[1], C.line[2]); d.setLineWidth(0.2);
    d.line(this.ML, 14, this.W - this.MR, 14);
    this.companyBlock();
    this.y = this.TOP;
  };

  /* Electron Chemicals LLP company contact block printed on every page header, below the rule.
     Two clean lines: line 1 baseline 17.2 (clear of the rule at 14), line 2 at
     20.4 (3.2 mm leading, clear of line 1 and of the content top at 23.5). */
  Doc.prototype.companyBlock = function () {
    var d = this.d;
    d.setTextColor(C.body[0], C.body[1], C.body[2]);
    d.setFont('helvetica', 'bold'); d.setFontSize(7);
    d.text(pdfSafe('Electron Chemicals LLP'), this.ML, 17.2);
    var w = d.getTextWidth('Electron Chemicals LLP');
    d.setFont('helvetica', 'normal');
    d.text(pdfSafe('  ·  230, New Apollo Estate, Mogra Lane, Andheri (E), Mumbai – 400069, India'), this.ML + w + 1.5, 17.2);
    d.setFontSize(6.8);
    d.text(pdfSafe('Ph: +91 99200 77766   |   Email: info@electrongroup.com   |   Web: www.electrongroup.com'), this.ML, 20.4);
    d.setFont('helvetica', 'bold'); d.setFontSize(6.5);
    d.setTextColor(C.navy[0], C.navy[1], C.navy[2]);
    d.text(pdfSafe('MADE IN INDIA'), this.W - this.MR, 17.2, { align: 'right' });
  };
  Doc.prototype.newPage = function () {
    this.d.addPage();
    this.pageHeader();
  };
  Doc.prototype.ensure = function (h) {
    if (this.y + h > this.H - this.BOT) this.newPage();
  };
  Doc.prototype.para = function (text, o) {
    o = o || {};
    var d = this.d, size = o.size || 8.4, lh = o.lh || Math.max(3.6, size * 0.45);
    d.setFont('helvetica', o.bold ? 'bold' : 'normal');
    d.setFontSize(size);
    var col = o.color || C.body;
    d.setTextColor(col[0], col[1], col[2]);
    var raw = pdfSafe(text == null ? '' : text).split(/\r?\n/);
    for (var i = 0; i < raw.length; i++) {
      var lines = d.splitTextToSize(raw[i] === '' ? ' ' : raw[i], o.width || this.CW);
      for (var j = 0; j < lines.length; j++) {
        this.ensure(lh);
        d.text(lines[j], o.x == null ? this.ML : o.x, this.y);
        this.y += lh;
      }
    }
    return this.y;
  };
  Doc.prototype.rule = function () {
    this.ensure(2.5);
    this.d.setDrawColor(C.line[0], C.line[1], C.line[2]); this.d.setLineWidth(0.2);
    this.d.line(this.ML, this.y, this.W - this.MR, this.y);
    this.y += 3;
  };
  Doc.prototype.sectionTitle = function (no, title) {
    /* Ensure room for section title + at least one field line so a title
       never gets orphaned at the bottom of a page (visual overlap/glitch). */
    this.ensure(20);
    try {
      var pn = this.d.getCurrentPageInfo ? this.d.getCurrentPageInfo().pageNumber : this.d.getNumberOfPages();
      if (pn && !this.sectionPages[no]) this.sectionPages[no] = pn;
    } catch (e) { /* page recording is additive */ }
    var d = this.d, top = this.y;
    d.setFont('helvetica', 'bold'); d.setFontSize(9.5); d.setTextColor(C.navy[0], C.navy[1], C.navy[2]);
    d.text('SECTION ' + no + ': ' + pdfSafe(String(title).toUpperCase()), this.ML, top + 4.5);
    d.setDrawColor(C.navy[0], C.navy[1], C.navy[2]); d.setLineWidth(0.4);
    d.line(this.ML, top + 6.5, this.W - this.MR, top + 6.5);
    this.y = top + 12.5;
  };
  Doc.prototype.noteBox = function (lines, tone) {
    var d = this.d, flat = [], fill = tone === 'warn' ? [255, 250, 235] : C.soft;
    lines.forEach(function (line) {
      d.splitTextToSize(pdfSafe(line), this.CW - 6).forEach(function (l) { flat.push(l); });
    }, this);
    var h = 5 + flat.length * 3.9;
    this.ensure(h + 2);
    var top = this.y;
    d.setFillColor(fill[0], fill[1], fill[2]);
    d.setDrawColor(C.line[0], C.line[1], C.line[2]); d.setLineWidth(0.2);
    d.rect(this.ML, top, this.CW, h, 'FD');
    d.setFont('helvetica', 'normal'); d.setFontSize(7.2);
    d.setTextColor(C.body[0], C.body[1], C.body[2]);
    flat.forEach(function (l, i) { d.text(l, this.ML + 3, top + 4.6 + i * 3.9); }, this);
    this.y = top + h + 3;
  };
  function svgPathToOps(dStr, ox, oy, scale) {
    var tokens = String(dStr || '').match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g) || [];
    var ops = [], i = 0, cmd = '', cx = 0, cy = 0, sx = 0, sy = 0, px = 0, py = 0, prevCmd = '';
    function n() { return parseFloat(tokens[i++]); }
    function hasNum() { return i < tokens.length && !/^[a-zA-Z]$/.test(tokens[i]); }
    function tx(x) { return ox + x * scale; }
    function ty(y) { return oy + y * scale; }
    while (i < tokens.length) {
      if (/^[a-zA-Z]$/.test(tokens[i])) cmd = tokens[i++];
      switch (cmd) {
        case 'M': case 'm': {
          var rel = cmd === 'm', first = true;
          while (hasNum()) {
            var nx = n() + (rel ? cx : 0), ny = n() + (rel ? cy : 0);
            if (first) { ops.push({ op: 'm', c: [tx(nx), ty(ny)] }); sx = nx; sy = ny; first = false; }
            else { ops.push({ op: 'l', c: [tx(nx), ty(ny)] }); }
            cx = nx; cy = ny; prevCmd = cmd;
          }
          cmd = rel ? 'l' : 'L';
          break;
        }
        case 'L': case 'l': {
          var rel = cmd === 'l';
          while (hasNum()) {
            var nx = n() + (rel ? cx : 0), ny = n() + (rel ? cy : 0);
            ops.push({ op: 'l', c: [tx(nx), ty(ny)] });
            cx = nx; cy = ny; prevCmd = cmd;
          }
          break;
        }
        case 'H': case 'h': {
          var rel = cmd === 'h';
          while (hasNum()) {
            var nx = n() + (rel ? cx : 0);
            ops.push({ op: 'l', c: [tx(nx), ty(cy)] });
            cx = nx; prevCmd = cmd;
          }
          break;
        }
        case 'V': case 'v': {
          var rel = cmd === 'v';
          while (hasNum()) {
            var ny = n() + (rel ? cy : 0);
            ops.push({ op: 'l', c: [tx(cx), ty(ny)] });
            cy = ny; prevCmd = cmd;
          }
          break;
        }
        case 'C': case 'c': {
          var rel = cmd === 'c';
          while (hasNum()) {
            var x1 = n() + (rel ? cx : 0), y1 = n() + (rel ? cy : 0);
            var x2 = n() + (rel ? cx : 0), y2 = n() + (rel ? cy : 0);
            var nx = n() + (rel ? cx : 0), ny = n() + (rel ? cy : 0);
            ops.push({ op: 'c', c: [tx(x1), ty(y1), tx(x2), ty(y2), tx(nx), ty(ny)] });
            px = x2; py = y2; cx = nx; cy = ny; prevCmd = cmd;
          }
          break;
        }
        case 'S': case 's': {
          var rel = cmd === 's';
          while (hasNum()) {
            var x1 = (/[CcSs]/.test(prevCmd)) ? 2 * cx - px : cx;
            var y1 = (/[CcSs]/.test(prevCmd)) ? 2 * cy - py : cy;
            var x2 = n() + (rel ? cx : 0), y2 = n() + (rel ? cy : 0);
            var nx = n() + (rel ? cx : 0), ny = n() + (rel ? cy : 0);
            ops.push({ op: 'c', c: [tx(x1), ty(y1), tx(x2), ty(y2), tx(nx), ty(ny)] });
            px = x2; py = y2; cx = nx; cy = ny; prevCmd = cmd;
          }
          break;
        }
        case 'Q': case 'q': {
          var rel = cmd === 'q';
          while (hasNum()) {
            var qx = n() + (rel ? cx : 0), qy = n() + (rel ? cy : 0);
            var nx = n() + (rel ? cx : 0), ny = n() + (rel ? cy : 0);
            var x1 = cx + 2 / 3 * (qx - cx), y1 = cy + 2 / 3 * (qy - cy);
            var x2 = nx + 2 / 3 * (qx - nx), y2 = ny + 2 / 3 * (qy - ny);
            ops.push({ op: 'c', c: [tx(x1), ty(y1), tx(x2), ty(y2), tx(nx), ty(ny)] });
            px = qx; py = qy; cx = nx; cy = ny; prevCmd = cmd;
          }
          break;
        }
        case 'T': case 't': {
          var rel = cmd === 't';
          while (hasNum()) {
            var qx = (/[QqTt]/.test(prevCmd)) ? 2 * cx - px : cx;
            var qy = (/[QqTt]/.test(prevCmd)) ? 2 * cy - py : cy;
            var nx = n() + (rel ? cx : 0), ny = n() + (rel ? cy : 0);
            var x1 = cx + 2 / 3 * (qx - cx), y1 = cy + 2 / 3 * (qy - cy);
            var x2 = nx + 2 / 3 * (qx - nx), y2 = ny + 2 / 3 * (qy - ny);
            ops.push({ op: 'c', c: [tx(x1), ty(y1), tx(x2), ty(y2), tx(nx), ty(ny)] });
            px = qx; py = qy; cx = nx; cy = ny; prevCmd = cmd;
          }
          break;
        }
        case 'Z': case 'z': {
          ops.push({ op: 'h' });
          cx = sx; cy = sy; prevCmd = cmd;
          break;
        }
        default: {
          if (hasNum()) n(); else i++;
        }
      }
    }
    return ops;
  }

  Doc.prototype.pictogram = function (x, top, code, sz) {
    var d = this.d;
    sz = sz || 18;
    var s = sz / 64, cx = x + sz / 2, cy = top + sz / 2, r = sz * 0.455;
    /* Outer white-filled GHS red diamond with sharp mitered corners */
    d.setLineJoin(0);
    d.setLineCap(0);
    d.setFillColor(255, 255, 255);
    d.setDrawColor(C.red[0], C.red[1], C.red[2]);
    d.setLineWidth(sz * 0.072);
    d.path([
      { op: 'm', c: [cx, cy - r] },
      { op: 'l', c: [cx + r, cy] },
      { op: 'l', c: [cx, cy + r] },
      { op: 'l', c: [cx - r, cy] },
      { op: 'h' }
    ]);
    d.fillStroke();
    /* Vector symbol icon from D.PICTO_SHAPES */
    var shapes = (D.PICTO_SHAPES && D.PICTO_SHAPES[code]) || [];
    if (shapes.length) {
      shapes.forEach(function (sh) {
        var col = (sh.fill === 'white' || sh.stroke === 'white') ? [255, 255, 255] : [17, 17, 17];
        if (sh.kind === 'circle') {
          d.setFillColor(col[0], col[1], col[2]);
          d.circle(x + sh.cx * s, top + sh.cy * s, sh.r * s, 'F');
        } else if (sh.kind === 'path') {
          var ops = svgPathToOps(sh.d, x, top, s);
          if (!ops.length) return;
          d.path(ops);
          if (sh.stroke) {
            d.setDrawColor(col[0], col[1], col[2]);
            d.setLineWidth((sh.width || 2) * s);
            d.setLineCap(1);
            d.setLineJoin(1);
            d.stroke();
          } else {
            d.setFillColor(col[0], col[1], col[2]);
            d.fill();
          }
        }
      });
    } else {
      d.setFont('helvetica', 'bold'); d.setFontSize(6.4); d.setTextColor(C.ink[0], C.ink[1], C.ink[2]);
      d.text(code, cx, cy + 1.8, { align: 'center' });
    }
    /* Restore line join/cap for layout borders */
    d.setLineJoin(0);
    d.setLineCap(0);
    d.setFont('helvetica', 'bold'); d.setFontSize(5.4); d.setTextColor(C.ink[0], C.ink[1], C.ink[2]);
    d.text(code, cx, top + sz + 1.8, { align: 'center' });
    d.setFont('helvetica', 'normal'); d.setFontSize(4.4); d.setTextColor(C.grey[0], C.grey[1], C.grey[2]);
    d.text(pdfSafe((D.PICTO_LABEL[code] || '').slice(0, 18)), cx, top + sz + 4.3, { align: 'center' });
  };

  /* ---------- clean SDS ---------- */
  var CLEAN_SKIP = {
    sumCheck: 1, tierNote: 1, labelRationale: 1, reducedLabel: 1, concentrationBasis: 1,
    balanceNature: 1, classificationOverride: 1, overrideReason: 1,
    /* De-duplicate: the systematic table for the subsection is printed once. */
    mixtureComponents: 1, upExposureTable: 1, upToxTable: 1, upEcotoxTable: 1
  };
  Doc.prototype.cleanValue = function (f) {
    if (typeof f.value === 'boolean') return f.value ? 'Yes' : 'No';
    if (f.type === 'select' && f.options) {
      var hit = f.options.filter(function (o) { return String(o[0]) === String(f.value); })[0];
      if (hit) return hit[1];
    }
    if (f.value === '' || f.value == null) return f.missing ? 'MISSING - DO NOT ISSUE' : '-';
    return f.value;
  };
  Doc.prototype.fieldRow = function (label, value, warnMissing) {
    var d = this.d;
    var padX = 3, labelW = 46, gap = 3;
    var valueX = this.ML + padX + labelW + gap;
    var valueW = this.ML + this.CW - padX - valueX;
    var lhL = 3.1, lhV = 3.5, padTop = 3.1;

    d.setFont('helvetica', 'bold'); d.setFontSize(6.9);
    var labelLines = d.splitTextToSize(pdfSafe(label), labelW);
    d.setFont('helvetica', 'normal'); d.setFontSize(8.2);
    var valLines = d.splitTextToSize(pdfSafe(value == null || value === '' ? '-' : value), valueW);

    var lh = Math.max(labelLines.length * lhL, valLines.length * lhV);
    var h = lh + padTop + 2.2;
    this.ensure(h + 1.8);
    var top = this.y;
    /* Light bottom separator only - no saturated fill */
    d.setDrawColor(C.line[0], C.line[1], C.line[2]); d.setLineWidth(0.12);
    d.line(this.ML, top + h, this.W - this.MR, top + h);

    d.setFont('helvetica', 'bold'); d.setFontSize(6.9); d.setTextColor(C.navy[0], C.navy[1], C.navy[2]);
    labelLines.forEach(function (l, i) { d.text(l, this.ML + padX, top + padTop + i * lhL); }, this);

    d.setFont('helvetica', 'normal'); d.setFontSize(8.2);
    if (warnMissing) d.setTextColor(C.red[0], C.red[1], C.red[2]);
    else d.setTextColor(C.body[0], C.body[1], C.body[2]);
    valLines.forEach(function (l, i) { d.text(l, valueX, top + padTop + i * lhV); }, this);

    this.y = top + h + 2.2;
  };
  Doc.prototype.pictoRow = function () {
    var d = this.d, M = this.M;
    var codes = M.pictos || [];
    var sz = 18, stepX = 20.5, rowH = sz + 7;
    var perRow = Math.min(4, Math.max(1, codes.length));
    var rows = codes.length ? Math.ceil(codes.length / perRow) : 0;
    var pictoBlockH = rows ? rows * rowH : 0;

    var sx = codes.length ? (this.ML + perRow * stepX + 5) : this.ML;
    var textW = Math.max(50, this.W - this.MR - sx);
    var hazText = pdfSafe((M.hazards || []).map(function (h) { return h.label; }).join(' · ') || 'No hazard class derived.');
    var hText = pdfSafe(M.hCodes.join(', ') || 'none');
    d.setFont('helvetica', 'normal'); d.setFontSize(6.6);
    var hazLines = d.splitTextToSize(hazText, textW);
    d.setFont('helvetica', 'normal'); d.setFontSize(7.4);
    var hLines = d.splitTextToSize(hText, textW);
    var textBlockH = 14 + hazLines.length * 3.1 + 4.5 + hLines.length * 3.4;

    this.ensure(Math.max(pictoBlockH, textBlockH) + 3);
    var top = this.y;
    codes.forEach(function (code, i) {
      var col = i % perRow, row = Math.floor(i / perRow);
      this.pictogram(this.ML + col * stepX, top + row * rowH, code, sz);
    }, this);

    var ty = top + 3.5;
    d.setFont('helvetica', 'bold'); d.setFontSize(6.2); d.setTextColor(C.grey[0], C.grey[1], C.grey[2]);
    d.text('SIGNAL WORD', sx, ty);
    ty += 5.5;
    d.setFont('helvetica', 'bold'); d.setFontSize(13); d.setTextColor(C.ink[0], C.ink[1], C.ink[2]);
    d.text(pdfSafe(D.signalWord(this.S.region, M.signal === 'none' ? 'Not classified' : M.signal)), sx, ty);
    ty += 4.5;
    d.setFont('helvetica', 'normal'); d.setFontSize(6.6); d.setTextColor(C.grey[0], C.grey[1], C.grey[2]);
    hazLines.forEach(function (l) { d.text(l, sx, ty); ty += 3.1; });
    ty += 1.6;
    d.setFont('helvetica', 'bold'); d.setFontSize(6.2); d.setTextColor(C.grey[0], C.grey[1], C.grey[2]);
    d.text('H / EUH CODES', sx, ty);
    ty += 3.6;
    d.setFont('helvetica', 'normal'); d.setFontSize(7.4); d.setTextColor(C.body[0], C.body[1], C.body[2]);
    hLines.forEach(function (l) { d.text(l, sx, ty); ty += 3.4; });

    this.y = top + Math.max(pictoBlockH, ty - top) + 2.5;
  };
  Doc.prototype.clean = function () {
    var d = this.d, M = this.M, S = this.S;
    var product = this.product;
    /* ---------- page 1 starts directly with Section 1 (SIAM style) ---------- */
    /* The page header already carries: SAFETY DATA SHEET | SECTIONS 1-16 | REGION,
       regulation citation, and company block. Content begins immediately below. */

    /* ---------- sections 1-16 ---------- */
    M.sections.forEach(function (sec) {
      /* Ensure room for section title + at least one field line so a title
         never gets orphaned at the bottom of a page (visual overlap/glitch). */
      this.ensure(22);
      this.sectionTitle(sec.no, sec.title);
      if (sec.no === 2) this.pictoRow();
      var hasUpPhys = sec.fields.some(function (x) { return x.id === 'upPhysicalTable'; });
      var hasClassProc = sec.fields.some(function (x) { return x.id === 'classProcTable' && x.table && x.table.rows && x.table.rows.length; });
      var printed = 0;
      sec.fields.forEach(function (f) {
        if (!f.active) return;
        if (CLEAN_SKIP[f.id]) return;
        /* §9: the full property table already prints every input row. */
        if (sec.no === 9 && hasUpPhys && ['flashPoint', 'flashMethod', 'formFields', 'appearance', 'ph', 'density', 'boilingBehaviour', 'naProperties'].indexOf(f.id) >= 0) return;
        /* §16: the procedure table already prints per-class arithmetic. */
        if (sec.no === 16 && hasClassProc && f.id === 'classificationMethod') return;
        /* Region-inactive listing blocks add saturation, not information. */
        if (typeof f.value === 'string' && /block inactive for the selected region/i.test(f.value)) return;
        /* Tables render even when their summary value is empty. */
        if (f.type === 'table' && f.table) {
          this.renderTableField(f);
          if (f.id === 'ppeTable') this.ppePictograms();
          printed++;
          return;
        }
        if (f.type === 'checkbox' && !f.value) return;
        if ((f.value === '' || f.value == null) && f.state === 'OPTIONAL') return;
        if ((f.value === '' || f.value == null) && f.type !== 'auto' && f.state !== 'REQUIRED' && f.state !== 'CONDITIONAL') return;
        var missing = f.missing && (f.state === 'REQUIRED' || f.state === 'CONDITIONAL') && !String(f.value).trim();
        if (missing) {
          this.subsectionRow(f.label, 'MISSING - DO NOT ISSUE', true);
        } else {
          this.subsectionRow(f.label, this.cleanValue(f), missing);
        }
        printed++;
      }, this);
      if (!printed) this.para('No data required for this section in the selected regime.', { size: 8, color: C.grey });
      this.y += 3;
    }, this);

    /* ---------- signature block ---------- */
    this.ensure(24);
    this.rule();
    this.para('Prepared / approved by: ' + (S.fields.preparer || 'Competent person (name)'), { bold: true, size: 8.6, color: C.ink });
    this.para('Revision date: ' + (S.fields.revisionDate || today()) + '  ·  Document status: draft for competent-person review. The engine is a drafting aid, not the signatory.', { size: 7.6, color: C.grey });
    this.para('This SDS was generated from the selected composition, the supplied measured or supplier-declared physical data and seeded component records. Unverified values are printed as “no data — VERIFY” and are registered in Section 16 with their verification route.', { size: 7.2, color: C.grey, lh: 3.6 });

    /* ---------- label preview page (before the closing page) ---------- */
    try { this.labelPage(); } catch (e) { /* label page is additive */ }

    /* ---------- closing page ---------- */
    this.newPage();
    d.setFont('helvetica', 'bold'); d.setFontSize(9.5); d.setTextColor(C.navy[0], C.navy[1], C.navy[2]);
    d.text(pdfSafe(this.product), this.ML, this.y + 4);
    d.setFont('helvetica', 'normal'); d.setFontSize(7.4); d.setTextColor(C.grey[0], C.grey[1], C.grey[2]);
    d.text('Revision ' + (S.fields.revisionDate || today()) + '  ·  ' + (S.fields.productCode || 'no product code'), this.ML, this.y + 10);
    this.y += 18;
    d.setDrawColor(C.line[0], C.line[1], C.line[2]); d.setLineWidth(0.2);
    d.line(this.ML, this.y, this.W - this.MR, this.y);
    this.y += 6;
    this.para('The information contained in this safety data sheet is based on sources, technical knowledge and current legislation at the date of revision, without being able to guarantee its accuracy. This information cannot be considered a guarantee of the properties of the product, it is simply a description of the safety requirements. The occupational methodology and conditions of use are not within our awareness or control, and it is ultimately the responsibility of the user to take the necessary measures to obtain the legal requirements concerning the manipulation, storage, use and disposal of chemical products. The information on this safety data sheet only refers to this product, which should not be used for needs other than those specified.', { size: 7.2, color: C.body, lh: 3.8 });
    this.y += 8;
    var latestRev = (S.revisionHistory && S.revisionHistory[0] && (S.revisionHistory[0].rev || S.revisionHistory[0].version)) || 'Draft';
    d.setFont('helvetica', 'normal'); d.setFontSize(7); d.setTextColor(C.grey[0], C.grey[1], C.grey[2]);
    d.text('Date of compilation: ' + (S.fields.revisionDate || today()), this.ML, this.y);
    d.text('Revised: ' + (S.fields.revisionDate || today()), this.ML + 55, this.y);
    d.text('Version: ' + latestRev, this.ML + 110, this.y);
    this.y += 7;
    d.setFont('helvetica', 'bold'); d.setFontSize(7.5); d.setTextColor(C.ink[0], C.ink[1], C.ink[2]);
    d.text('- END OF SAFETY DATA SHEET -', this.ML, this.y + 4);

    /* ---------- insert front-matter page (page 1): TOC + emergency quick card ---------- */
    var inserted = false;
    try {
      if (typeof d.insertPage === 'function') {
        d.insertPage(1);
        inserted = true;
        this.frontOffset = 1;
        this.pageHeader();
        this.frontMatter();
      }
    } catch (e) { inserted = false; }
    this.addBookmarks(inserted ? 1 : 0);
    this.footer();
  };

  /* ---------- voluntary product information sheet ---------- */
  Doc.prototype.voluntary = function () {
    var d = this.d, M = this.M, S = this.S, g = M.gate || {};
    var pack = (D.A1_REGION_PACK || {})[g.region || S.region] || (D.A1_REGION_PACK || {}).global || {};
    var product = this.product || 'Untitled product';

    this.ensure(48);
    d.setFillColor(C.red[0], C.red[1], C.red[2]);
    d.rect(this.ML, this.y, this.CW, 17, 'F');
    d.setFont('helvetica', 'bold'); d.setFontSize(15); d.setTextColor(255, 255, 255);
    d.text('PRODUCT INFORMATION SHEET', this.ML + 4, this.y + 7);
    d.setFont('helvetica', 'bold'); d.setFontSize(8.2);
    d.text('VOLUNTARY  -  NOT A SAFETY DATA SHEET', this.ML + 4, this.y + 13);
    this.y += 21;

    d.setFont('helvetica', 'bold'); d.setFontSize(12); d.setTextColor(C.ink[0], C.ink[1], C.ink[2]);
    d.text(pdfSafe(product), this.ML, this.y + 2);
    d.setFont('helvetica', 'normal'); d.setFontSize(7.4); d.setTextColor(C.grey[0], C.grey[1], C.grey[2]);
    d.text(pdfSafe((M.regionMeta.label || g.regionLabel || 'Global') + '  ·  revision ' + (S.fields.revisionDate || today()) + '  ·  ' + (S.fields.productCode || 'no product code')), this.ML, this.y + 8);
    this.y += 13;

    var statusLine = g.closed
      ? 'No SDS is legally required for this product in ' + (g.regionLabel || M.regionMeta.label) + '. This sheet is voluntary and does not replace an SDS.'
      : (g.status === 'pending'
        ? 'An SDS is required, but the export gate is not cleared (' + ((g.blocks || []).join('; ') || 'input pending') + '). This sheet is a preview only - it is not an SDS and must not be used as one.'
        : 'This product is subject to an SDS duty. This voluntary sheet is an additional plain-language summary and does not replace the SDS.');
    this.noteBox([
      'LEGAL BASIS: ' + (g.instrument || pack.instrument || '') + ' - ' + (g.article || pack.article || ''),
      statusLine,
      'This sheet does not assert a hazard classification, H/P statements or first-aid measures. None are fabricated or inherited from another product.'
    ], 'warn');
    this.rule();

    this.para('1. Product and company identification', { bold: true, size: 9.4, color: C.navy, lh: 4.8 });
    this.fieldRow('Trade name / identifier', this.fieldVal(1, 'tradeName') || product, false);
    this.fieldRow('Product code / batch', this.fieldVal(1, 'productCode') || '-', false);
    this.fieldRow('Supplier / manufacturer', this.fieldVal(1, 'supplier') || '-', false);
    this.fieldRow('Identified use', this.fieldVal(1, 'recommendedUse') || '-', false);
    this.y += 2;

    this.para('2. Composition for identification', { bold: true, size: 9.4, color: C.navy, lh: 4.8 });
    if (!M.comps.length) {
      this.fieldRow('Components', 'No components selected.', false);
    } else {
      M.comps.forEach(function (x) {
        this.fieldRow(x.c.name + ' (CAS ' + (x.c.cas || '-') + ')', D.pctLabel(x.row, S.region) + '  ·  EC ' + (x.c.ec || '-'), false);
      }, this);
    }
    this.fieldRow('Composition statement', 'Listed for identification only. No hazard classification is asserted in this voluntary sheet.', false);
    this.y += 2;

    this.para('3. Physical description', { bold: true, size: 9.4, color: C.navy, lh: 4.8 });
    this.fieldRow('Physical form', S.form || '-', false);
    this.fieldRow('Appearance / odour', this.fieldVal(9, 'appearance') || 'Not stated', false);
    this.fieldRow('pH / density', [this.fieldVal(9, 'ph'), this.fieldVal(9, 'density')].filter(function (v) { return v; }).join('  ·  ') || 'Not stated', false);
    this.fieldRow('Flash point', M.physical && M.physical.applicable
      ? (M.physical.flash == null
        ? (M.physical.required ? 'Not determined for this composition' : 'Not applicable - not combustible; no flammable component is present')
        : D.fmt(M.physical.flash, 1) + ' °C (' + (S.flashMethod || 'method not stated') + ')')
      : 'Not applicable - not a combustible product', false);
    this.y += 2;

    this.para('4. Handling, storage and disposal', { bold: true, size: 9.4, color: C.navy, lh: 4.8 });
    this.fieldRow('Handling and storage', M.a1 === 'water'
      ? 'Ambient, closed container. No special storage hazard.'
      : 'Handle in accordance with good industrial hygiene and safety practice. Keep the container closed when not in use and store in a cool, dry, well-ventilated place.', false);
    this.fieldRow('Disposal', M.a1 === 'water'
      ? 'Not a hazardous waste. Discharge to drain only under a trade-effluent permit.'
      : 'Dispose of in accordance with ' + (pack.waste || 'local waste regulations') + '.', false);
    this.y += 2;

    this.para('5. Regulatory and emergency information', { bold: true, size: 9.4, color: C.navy, lh: 4.8 });
    this.fieldRow('Regulatory block', pack.sec15 || '-', false);
    this.fieldRow('Emergency route', pack.emergency || M.regionMeta.emergency || '-', false);
    this.fieldRow('Region', (g.regionLabel || M.regionMeta.label) + '  ·  ' + (pack.basis || M.regionMeta.legal || '-'), false);
    this.y += 2;

    this.rule();
    this.para('Important notice', { bold: true, size: 9.2, color: C.red, lh: 4.6 });
    this.para('This is a voluntary product information sheet. It is not a safety data sheet and must not be used as one. It contains no hazard classification, no H or P statements, no transport classification and no first-aid measures. Where an SDS is required, obtain the supplier SDS. The issuer remains responsible for the accuracy of the product identity and composition shown here.', { size: 7.6, color: C.body });
    this.ensure(16);
    this.rule();
    this.para('Issued by: ' + (S.fields.preparer || 'Competent person (name)'), { bold: true, size: 8.2, color: C.ink });
    this.para('Revision date: ' + (S.fields.revisionDate || today()) + ' · Voluntary sheet - no SDS duty is discharged by this document.', { size: 7.2, color: C.grey });
    this.footer();
  };

  /* ---------- audit report ---------- */
  Doc.prototype.subTitle = function (text) {
    this.ensure(9);
    this.para(text, { bold: true, size: 9.2, color: C.navy, lh: 4.6 });
    this.y += 0.8;
  };
  Doc.prototype.kvTable = function (rows) {
    var d = this.d;
    rows.forEach(function (r) {
      var label = pdfSafe(r[0]), value = pdfSafe(r[1] == null ? '' : r[1]);
      var valueLines = d.splitTextToSize(value || '-', this.CW - 54);
      var labelLines = d.splitTextToSize(label, 48);
      var h = Math.max(labelLines.length * 3.3, valueLines.length * 3.45) + 2.2;
      this.ensure(h);
      var top = this.y;
      d.setFillColor(C.soft[0], C.soft[1], C.soft[2]);
      d.rect(this.ML, top, 50, h, 'F');
      d.setDrawColor(C.line[0], C.line[1], C.line[2]); d.setLineWidth(0.15);
      d.line(this.ML, top + h, this.ML + this.CW, top + h);
      d.setFont('helvetica', 'bold'); d.setFontSize(6.8); d.setTextColor(C.ink[0], C.ink[1], C.ink[2]);
      labelLines.forEach(function (l, i) { d.text(l, this.ML + 2, top + 3.4 + i * 3.3); }, this);
      d.setFont('helvetica', 'normal'); d.setFontSize(7.2); d.setTextColor(C.body[0], C.body[1], C.body[2]);
      valueLines.forEach(function (l, i) { d.text(l, this.ML + 52, top + 3.4 + i * 3.45); }, this);
      this.y = top + h;
    }, this);
    this.y += 3;
  };
  Doc.prototype.table = function (headers, rows, widths) {
    var d = this.d, self = this;
    var total = widths.reduce(function (a, b) { return a + b; }, 0);
    function head() {
      self.ensure(10);
      var top = self.y;
      d.setFont('helvetica', 'bold'); d.setFontSize(6.2);
      var headLines = headers.map(function (h, i) {
        return d.splitTextToSize(pdfSafe(h), Math.max(6, widths[i] - 2.4));
      });
      var headMax = 1;
      headLines.forEach(function (l) { if (l.length > headMax) headMax = l.length; });
      var headH = Math.max(6, headMax * 3.1 + 2.6);
      d.setFillColor(C.navy[0], C.navy[1], C.navy[2]);
      d.rect(self.ML, top, total, headH, 'F');
      d.setTextColor(255, 255, 255);
      var x = self.ML;
      headLines.forEach(function (lines, i) {
        lines.forEach(function (line, j) { d.text(line, x + 1.2, top + 3.6 + j * 3.1); });
        x += widths[i];
      });
      d.setDrawColor(C.line[0], C.line[1], C.line[2]); d.setLineWidth(0.2);
      d.line(self.ML, top + headH, self.ML + total, top + headH);
      self.y = top + headH;
    }
    head();
    rows.forEach(function (row, ri) {
      var cellLines = row.map(function (cell, i) {
        var out = [];
        String(cell == null ? '' : cell).split(/\r?\n/).forEach(function (seg) {
          if (seg === '') { out.push(''); return; }
          d.splitTextToSize(pdfSafe(seg), Math.max(6, widths[i] - 2.4)).forEach(function (l) { out.push(l); });
        });
        return out.length ? out : [''];
      });
      var maxLines = 1;
      cellLines.forEach(function (l) { if (l.length > maxLines) maxLines = l.length; });
      var h = Math.max(4.4, maxLines * 3.25 + 1.8);
      if (self.y + h > self.H - self.BOT) { self.newPage(); head(); }
      var top = self.y, x = self.ML;
      if (ri % 2 === 0) {
        d.setFillColor(C.soft[0], C.soft[1], C.soft[2]);
        d.rect(self.ML, top, total, h, 'F');
      }
      d.setFont('helvetica', 'normal'); d.setFontSize(6.4); d.setTextColor(C.body[0], C.body[1], C.body[2]);
      cellLines.forEach(function (lines, i) {
        lines.forEach(function (line, j) { d.text(line, x + 1.2, top + 3.2 + j * 3.25); });
        x += widths[i];
      });
      d.setDrawColor(C.line[0], C.line[1], C.line[2]); d.setLineWidth(0.15);
      d.line(self.ML, top + h, self.ML + total, top + h);
      self.y = top + h;
    });
    this.y += 3;
  };
  /* ---------- 14-upgrade helpers: tables, QR, front matter, label page ---------- */
  Doc.prototype.scaledWidths = function (widths) {
    var total = (widths || []).reduce(function (a, b) { return a + Number(b || 0); }, 0) || this.CW;
    var f = this.CW / total;
    return (widths || []).map(function (w) { return Math.max(10, Number(w || 0) * f); });
  };
  /* SIAM-style subsection: bold heading on its own line, value as full-width
     paragraphs beneath. Avoids the cramped two-column rows that caused the
     overlapping/truncated appearance in §4 and §10 screenshots. */
  Doc.prototype.subsectionRow = function (label, value, warnMissing) {
    this.ensure(30);
    this.para(label, { bold: true, size: 8.6, color: C.navy, lh: 4.2 });
    var txt = String(value == null || value === '' ? '—' : value);
    this.para(txt, { size: 8.2, color: warnMissing ? C.red : C.body, lh: 4.0 });
    this.y += 1.8;
  };
  Doc.prototype.ppePictograms = function () {
    this.ensure(34);
    var d = this.d;
    var items = ['HAND', 'EYE', 'BODY', 'RESPIRATOR'];
    var bw = (this.CW - 9) / 4, bh = 27, top = this.y;
    items.forEach(function (label, idx) {
      var x = this.ML + idx * (bw + 3), cx = x + bw / 2;
      d.setDrawColor(C.navy[0], C.navy[1], C.navy[2]); d.setLineWidth(0.3);
      d.roundedRect(x, top, bw, bh, 1, 1, 'S');
      d.setLineWidth(0.45);
      if (idx === 0) { /* glove: cuff + palm + fingers */
        d.rect(cx - 5, top + 14, 10, 4, 'S');
        d.roundedRect(cx - 4.5, top + 4, 9, 10, 2, 2, 'S');
        d.line(cx - 2, top + 4, cx - 2, top + 8); d.line(cx, top + 4, cx, top + 8); d.line(cx + 2, top + 4, cx + 2, top + 8);
      } else if (idx === 1) { /* goggles: two lenses + bridge + strap */
        d.roundedRect(cx - 10, top + 7, 8, 6, 1.5, 1.5, 'S');
        d.roundedRect(cx + 2, top + 7, 8, 6, 1.5, 1.5, 'S');
        d.line(cx - 2, top + 9, cx + 2, top + 9);
        d.line(x + 3, top + 8, cx - 10, top + 9); d.line(cx + 10, top + 9, x + bw - 3, top + 8);
      } else if (idx === 2) { /* apron/body: neck strap + trapezoid */
        var pts = [
          { op: 'm', c: [cx - 6, top + 5] }, { op: 'l', c: [cx - 8, top + 18] },
          { op: 'l', c: [cx + 8, top + 18] }, { op: 'l', c: [cx + 6, top + 5] }
        ];
        d.path(pts); d.stroke();
        d.line(cx - 6, top + 5, cx - 2, top + 2); d.line(cx + 6, top + 5, cx + 2, top + 2);
      } else { /* respirator: mask body + straps + two round filters */
        var mx = cx - 9, my = top + 5, mw = 18, mh = 10;
        d.roundedRect(mx, my, mw, mh, 3, 3, 'S');
        d.line(mx + 3, my + 2, mx + 8, my + 2); d.line(mx + 10, my + 2, mx + 15, my + 2);
        d.circle(cx - 4.5, top + 12.5, 2.4, 'S');
        d.circle(cx + 4.5, top + 12.5, 2.4, 'S');
        d.line(mx, my + 4, x + 4, top + 3); d.line(mx + mw, my + 4, x + bw - 4, top + 3);
        d.line(mx, my + mh - 2, x + 5, top + 16); d.line(mx + mw, my + mh - 2, x + bw - 5, top + 16);
      }
      d.setFont('helvetica', 'bold'); d.setFontSize(6.8); d.setTextColor(C.navy[0], C.navy[1], C.navy[2]);
      d.text(label, cx, top + bh - 2.2, { align: 'center' });
    }, this);
    this.y = top + bh + 3;
  };
  Doc.prototype.renderTableField = function (f) {
    var t = f.table;
    if (!t) { this.subsectionRow(f.label, this.cleanValue(f), false); return; }
    /* Ensure label + table header + first row fit together; otherwise push to
       a new page so a table never starts orphaned at a page bottom. */
    this.ensure(30);
    this.para(f.label, { bold: true, size: 8.8, color: C.navy, lh: 4.2 });
    this.table(t.headers || [], t.rows || [], this.scaledWidths(t.widths));
    if (t.note) this.para(t.note, { size: 6.7, color: C.grey, lh: 3.2 });
    this.y += 1.2;
  };
  Doc.prototype.upgradesData = function () {
    try {
      if (D.upgrades && typeof D.upgrades.computeAll === 'function') return D.upgrades.computeAll(this.M);
    } catch (e) { /* additive */ }
    return null;
  };
  Doc.prototype.drawQr = function (x, y, size, payload) {
    try {
      var qrFn = (typeof window !== 'undefined' && window.qrcode) || null;
      if (!qrFn || !payload) return false;
      var qr = qrFn(0, 'M');
      qr.addData(String(payload).slice(0, 220));
      qr.make();
      var count = qr.getModuleCount();
      if (!count) return false;
      var d = this.d, cell = size / count;
      d.setFillColor(255, 255, 255);
      d.rect(x - 1.5, y - 1.5, size + 3, size + 3, 'F');
      d.setFillColor(17, 17, 17);
      for (var r = 0; r < count; r++) {
        for (var c = 0; c < count; c++) {
          if (qr.isDark(r, c)) d.rect(x + c * cell, y + r * cell, Math.max(0.4, cell), Math.max(0.4, cell), 'F');
        }
      }
      return true;
    } catch (e) { return false; }
  };
  Doc.prototype.addBookmarks = function (offset) {
    try {
      var d = this.d;
      if (!d.outline || typeof d.outline.add !== 'function') return;
      if (this.kind === 'clean') d.outline.add(null, 'Contents and emergency quick card', { pageNumber: 1 });
      (this.M.sections || []).forEach(function (sec) {
        var pg = this.sectionPages[sec.no];
        if (pg) d.outline.add(null, 'Section ' + sec.no + ' - ' + sec.title, { pageNumber: pg + (offset || 0) });
      }, this);
      if (this.labelPageNo) d.outline.add(null, 'Label preview', { pageNumber: this.labelPageNo + (offset || 0) });
    } catch (e) { /* bookmarks are additive */ }
  };
  Doc.prototype.frontMatter = function () {
    var d = this.d, M = this.M, S = this.S;
    var self = this;
    this.ensure(60);
    this.y += 6; /* clear the company header block (large title glyphs rise above baseline) */
    this.para('Contents, document control and emergency quick card', { bold: true, size: 12.5, color: C.ink, lh: 5.4 });
    this.para(this.product + '  ·  ' + (M.regionMeta.label || '') + '  ·  Revision ' + (S.fields.revisionDate || today()) +
      (this.fingerprint ? '  ·  Document fingerprint ' + this.fingerprint : ''), { size: 8.2, color: C.body, lh: 4 });
    var up = this.upgradesData();
    var confLine = up && up.assessment
      ? 'Confidence ' + up.assessment.score + '/100 (grade ' + up.assessment.grade + ') · ' + (up.assessment.blockingGaps != null ? up.assessment.blockingGaps : up.assessment.gaps.length) + ' blocking gap(s), ' + up.assessment.gaps.length + ' findings total - full register in Section 16.'
      : 'Confidence/gap register: see Section 16.';
    this.para(confLine, { size: 7.8, color: C.grey, lh: 3.8 });
    this.rule();
    this.para('Contents', { bold: true, size: 9.5, color: C.navy, lh: 4.4 });
    (M.sections || []).forEach(function (sec) {
      var pg = self.sectionPages[sec.no];
      this.para('Section ' + sec.no + ' - ' + sec.title + '  ....  p. ' + (pg ? pg + 1 : '-'), { size: 8.2, color: C.body, lh: 4.1 });
    }, this);
    if (this.labelPageNo) this.para('Label preview  ....  p. ' + (this.labelPageNo + 1), { size: 8.2, color: C.body, lh: 4.1 });
    this.y += 2;
    var faRaw = M.firstAid && M.firstAid.text ? String(M.firstAid.text).replace(/\s+/g, ' ') : '';
    var fa = faRaw.length > 420 ? (faRaw.slice(0, 420).replace(/\s+\S*$/, '') + ' … (full text in Section 4)') : (faRaw || 'See Section 4 for route-by-route first aid.');
    this.noteBox([
      'EMERGENCY QUICK CARD - ' + this.product,
      'Signal word: ' + D.signalWord(S.region, M.signal === 'none' ? 'Not classified' : M.signal) + '  ·  H/EUH: ' + (M.hCodes.join(', ') || 'none') + '  ·  Pictograms: ' + (M.pictos.join(', ') || 'none'),
      'Emergency telephone: ' + (this.fieldVal(1, 'emergency') || M.regionMeta.emergency || '-'),
      'Emergency route: ' + (M.regionMeta.emergency || '-'),
      'First aid (summary - read Section 4): ' + fa,
      'Flash point: ' + (M.physical && M.physical.flash != null ? D.fmt(M.physical.flash, 1) + ' C (' + (S.flashMethod || 'method not stated') + ')' : 'not applicable / no measured value') + '  ·  UN entry: ' + (M.transport && M.transport.un && M.transport.un.no ? ('UN ' + M.transport.un.no + ' ' + M.transport.un.name) : 'not regulated for transport (derived)')
    ], 'warn');
    this.ensure(8);
    this.para('Document fingerprint: ' + (this.fingerprint || 'not computed') + '  ·  Verify this copy against the issuing system record (product, region, revision, composition signature).', { size: 7.2, color: C.grey, lh: 3.5 });
  };
  Doc.prototype.hindiLabelImage = function (lines) {
    try {
      if (typeof document === 'undefined' || !document.createElement) return null;
      var cv = document.createElement('canvas');
      var lh = 46;
      cv.width = 1100;
      var ctx = cv.getContext && cv.getContext('2d');
      if (!ctx) return null;
      /* Word-wrap long lines to the canvas width (no horizontal truncation). */
      ctx.font = '400 31px "Noto Sans Devanagari", sans-serif';
      var maxW = cv.width - 72, display = [];
      lines.slice(1).forEach(function (raw) {
        var words = String(raw || '').split(/\s+/).filter(Boolean), cur = '';
        if (!words.length) { display.push(''); return; }
        words.forEach(function (wd) {
          var trial = cur ? cur + ' ' + wd : wd;
          if (ctx.measureText(trial).width > maxW && cur) { display.push(cur); cur = wd; } else cur = trial;
        });
        if (cur) display.push(cur);
      });
      cv.height = 120 + Math.max(1, display.length) * lh + 48;
      ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = '#111'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, cv.width - 20, cv.height - 20);
      ctx.fillStyle = '#111';
      ctx.font = '700 42px "Noto Sans Devanagari", sans-serif';
      ctx.fillText(lines[0] || '', 36, 70);
      ctx.font = '400 31px "Noto Sans Devanagari", sans-serif';
      display.forEach(function (l, i) { ctx.fillText(l, 36, 128 + i * lh); });
      return { src: cv.toDataURL('image/png'), width: cv.width, height: cv.height };
    } catch (e) { return null; }
  };
  Doc.prototype.labelPage = function () {
    var M = this.M, S = this.S;
    this.newPage();
    this.labelPageNo = this.d.getNumberOfPages();
    this.y += 5; /* clear the company header block */
    this.para('Label preview (not the label artwork)', { bold: true, size: 12, color: C.ink, lh: 5.2 });
    this.para('Rendered from the current classification for competent-person proofing. It is not a print-ready label: pack size, precautionary-statement selection and language proof must be confirmed on the physical label artwork.', { size: 7.8, color: C.grey, lh: 3.9 });
    this.rule();
    var langs = (D.upgrades && D.upgrades.requiredLangs) ? D.upgrades.requiredLangs(M.region) : ['en'];
    var L = (D.upgrades && D.upgrades.LANGS) || {};
    var signal = M.signal && M.signal !== 'none' ? M.signal : '';
    var product = this.product;
    var hText = (M.hCodes || []).map(function (h) { return h + ' - ' + ((M.hList.filter(function (x) { return x.code === h; })[0] || {}).text || (D.H_TEXT && D.H_TEXT[h]) || ''); });
    var pText = (M.pLabel || []).join(', ');
    var self = this;
    langs.forEach(function (code) {
      var lang = L[code] || { label: code, signal: {}, verify: false };
      var sigText = signal ? (lang.signal[signal] || signal) : '-';
      if (code === 'hi') {
        self.para('Hindi label draft (Devanagari) - VERIFY proof by a competent Hindi reviewer before print.', { bold: true, size: 8.6, color: C.red, lh: 4 });
        var lines = [product, sigText + (signal ? ' (' + signal + ')' : ''), 'Pictograms: ' + ((M.pictos || []).join(', ') || 'none')];
        hText.forEach(function (h) { lines.push(h); });
        lines.push('P: ' + pText);
        lines.push(String(self.fieldVal(1, 'supplier') || ''));
        lines.push(String(self.fieldVal(1, 'emergency') || ''));
        var imgObj = self.hindiLabelImage(lines);
        if (imgObj && imgObj.src) {
          var w = self.CW - 16, h = w * imgObj.height / imgObj.width;
          self.ensure(h + 6);
          try { self.d.addImage(imgObj.src, 'PNG', self.ML + 8, self.y, w, h); } catch (e) { imgObj = null; }
          if (imgObj) { self.y += h + 4; return; }
        }
        self.para(latinLabelLines(product, sigText, signal, M, hText, pText, self), { size: 8.2, color: C.body, lh: 4 });
        return;
      }
      self.para((lang.label || code) + (lang.verify ? ' - VERIFY translation proof' : ''), { bold: true, size: 8.6, color: C.navy, lh: 4 });
      self.para(latinLabelLines(product, sigText, signal, M, hText, pText, self), { size: 8.2, color: C.body, lh: 4 });
      self.y += 1.5;
    });
    function latinLabelLines(product, sigText, signal, M, hText, pText, doc) {
      var lines = [
        product,
        'Signal word: ' + sigText + (signal ? ' (' + signal + ')' : ''),
        'Pictograms: ' + ((M.pictos || []).join(', ') || 'none')
      ];
      hText.forEach(function (h) { lines.push(h); });
      lines.push('P statements: ' + (pText || 'none'));
      lines.push(String(doc.fieldVal(1, 'supplier') || ''));
      lines.push(String(doc.fieldVal(1, 'emergency') || ''));
      return lines.join('\n');
    }
  };
  function clip(s, n) {
    var v = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    return v.length > n ? v.slice(0, n - 1) + '…' : v;
  }

  Doc.prototype.audit = function () {
    var d = this.d, M = this.M, S = this.S;
    /* ---------- title block ---------- */
    this.ensure(46);
    d.setFont('helvetica', 'bold'); d.setFontSize(15); d.setTextColor(C.ink[0], C.ink[1], C.ink[2]);
    d.text('SDS AUTHORING AUDIT REPORT', this.ML, this.y + 4);
    d.setFont('helvetica', 'bold'); d.setFontSize(10.5); d.setTextColor(C.navy[0], C.navy[1], C.navy[2]);
    d.text(pdfSafe(this.product), this.ML, this.y + 11);
    d.setFont('helvetica', 'normal'); d.setFontSize(7.3); d.setTextColor(C.grey[0], C.grey[1], C.grey[2]);
    d.text(pdfSafe(M.regionMeta.label + ' · ' + M.regionMeta.schema + ' · ' + M.schemaCount + ' leaf fields'), this.ML, this.y + 17);
    d.text(pdfSafe('Generated ' + new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC'), this.W - this.MR, this.y + 17, { align: 'right' });
    this.y += 22;
    this.noteBox([
      'This report is the audit companion to the clean SDS. It prints the composition, every derived classification with its arithmetic, the state and reason for every field, the full DYN validation record and the edit trail.',
      'Validation: ' + M.validation.passes + ' pass · ' + M.validation.warns + ' warning(s) (' + (M.validation.unacked || 0) + ' unacknowledged) · ' + M.validation.fails + ' DYN failure(s) · ' + (M.validation.missing || 0) + ' missing field(s). Export status: ' + (M.validation.exportable ? 'allowed' : 'blocked') + '.',
      'Validity gate: ' + (M.validity ? (M.validity.label + ' · ' + M.validity.summary) : 'not computed') + '.',
      'Tier C components are user-supplied and unverified; their confirmation state is shown in the composition table and section audit.'
    ]);
    this.rule();

    this.subTitle('A · Draft summary');
    this.kvTable([
      ['Product / code', this.product + ' · ' + (S.fields.productCode || 'no product code')],
      ['Region / language', M.regionMeta.label + ' · ' + M.regionMeta.lang + ' · ' + M.regionMeta.schema],
      ['Legal basis', M.regionMeta.legal],
      ['OEL authority', M.regionMeta.oelAuthority + ' · ' + M.regionMeta.oelEdition],
      ['Waste system', M.regionMeta.waste],
      ['Transport regime', M.regionMeta.transport],
      ['Emergency route', M.regionMeta.emergency],
      ['Product setup', S.productType + ' · ' + S.form + ' · concentration ' + S.concMode + ' · user ' + S.user],
      ['Pack / packaging', S.packSize + ' ' + S.packUnit + ' · ' + (D.PACKAGING[S.packaging] || {}).label + ' · storage ' + S.storageRegime],
      ['Ambient range', S.ambientMin + ' to ' + S.ambientMax + ' °C'],
      ['Components', M.comps.map(function (x) { return x.c.name + ' (' + D.pctLabel(x.row, S.region) + ')'; }).join('; ') || 'none'],
      ['Σ / balance', 'Σ ' + D.fmt(M.sum, 2) + ' % · balance ' + D.fmt(M.balance, 2) + ' % · nature ' + S.balance],
      ['Classification', (M.hazards || []).map(function (h) { return h.label + ' ' + h.h.join('+'); }).join('; ') || 'not classified'],
      ['Signal word / pictograms', D.signalWord(S.region, M.signal) + ' · ' + (M.pictos.join(', ') || 'none')],
      ['H / EUH codes', M.hCodes.join(', ') || 'none'],
      ['Acute toxicity', M.acuteSummary],
      ['Component tiers', 'A ' + M.tierCounts.A + ' · B ' + M.tierCounts.B + ' · C ' + M.tierCounts.C + (M.tierC.length ? ' · ' + M.tierC.map(function (c) { return c.name + (c.confirmed ? ' confirmed' : ' unconfirmed'); }).join(', ') : '')],
      ['DYN validation', M.validation.passes + ' pass · ' + M.validation.warns + ' warning(s) (' + (M.validation.unacked || 0) + ' unacknowledged) · ' + M.validation.fails + ' DYN failure(s) · ' + (M.validation.missing || 0) + ' missing field(s) · export ' + (M.validation.exportable ? 'allowed' : 'blocked')],
      ['First-aid rule set', D.A1_FA_RULE_SET ? (D.A1_FA_RULE_SET.id + ' · effective ' + D.A1_FA_RULE_SET.effective + ' · ' + D.A1_FA_RULE_SET.authority) : 'not loaded'],
      ['Data confidence', S.dataConfidence + ' · cascade ' + (S.cascade || 0) + ' updates · revision ' + (S.fields.revisionDate || today())]
    ]);

    this.subTitle('B · Composition and provenance');
    if (M.comps.length) {
      this.table(['Component', 'CAS', 'Concentration', 'Mode', 'Tier', 'Role', 'Provenance'],
        M.comps.map(function (x) {
          return [x.c.name, x.c.cas || '-', D.pctLabel(x.row, S.region), x.row.mode, x.c.tier, x.c.role || '-', clip(x.c.source, 90)];
        }),
        [38, 22, 27, 22, 12, 20, 39]);
    } else {
      this.para('No components selected.', { size: 8, color: C.grey });
    }

    this.subTitle('C · Classification derivation');
    if (!M.hazards.length) this.para('No hazard class was derived for this composition.', { size: 8, color: C.grey });
    M.hazards.forEach(function (h) {
      this.ensure(14);
      this.para(h.label + '  ·  ' + h.h.join(' + ') + '  ·  ' + h.signal, { bold: true, size: 8.3, color: C.ink, lh: 4.1 });
      this.para('Basis: ' + (h.basis || 'engine rule'), { size: 7.5, color: C.body, lh: 3.7 });
      this.para('Arithmetic: ' + (h.arithmetic || 'rule applied directly'), { size: 7.4, color: C.ink, lh: 3.7 });
      if (h.targets && h.targets.length) this.para('Target organs: ' + h.targets.join(', '), { size: 7.4, color: C.grey, lh: 3.6 });
      this.y += 1.5;
    }, this);

    this.subTitle('C.1 · Acute toxicity arithmetic');
    if (!M.acute.any) {
      this.para('No component has an acute toxicity estimate (ATE) in the verified set. No ATE_mix number is invented; supplier reference LD/LC values remain in §11.3.', { size: 7.6, color: C.grey });
    } else {
      M.acute.routes.forEach(function (r) {
        this.ensure(11);
        this.para(r.label + ': ATE_mix = 100 / Σ(C/ATE) = ' + D.fmt(r.ate, r.ate < 10 ? 2 : 1) + ' ' + r.unit + ' → ' + (r.cat ? 'Acute Tox. ' + r.cat + ' ' + r.h : 'not classified'), { bold: true, size: 7.6, color: C.ink, lh: 3.7 });
        this.para(r.parts.map(function (p) { return p.name + ' ' + D.fmt(p.pct, 2) + ' % / ' + p.ate; }).join(' + '), { size: 7.2, color: C.grey, lh: 3.5 });
        this.y += 1;
      }, this);
    }

    this.subTitle('C.2 · Validity gate');
    var b = M.blend || { findings: [], prohibited: [], conditional: [], info: [], verdict: 'not computed', summary: '' };
    var v = M.validity || null;
    var conf = v && v.confidence ? v.confidence : { gatesRun: [], dataTiers: {}, missingData: [], source: [] };
    this.kvTable([
      ['Verdict', (v ? v.label + ' — ' + v.summary : 'not computed')],
      ['Mode', (M.mode === 'substance' ? 'Single substance — Gate A runs self-hazard screening (S01-S05); Gate B skipped (nothing to mix).' : 'Mixture — fixed group x group matrix; all pairs screened.') + (M.modeNote ? ' ' + M.modeNote : '')],
      ['Rule engine', (D.GATE_RULES ? D.GATE_RULES.length : 0) + ' fixed group x group rules R01-R26 · ' + (D.GATE_GROUPS ? D.GATE_GROUPS.length : 0) + ' reactive groups · ' + (D.GATE_SELF_RULES ? D.GATE_SELF_RULES.length : 0) + ' self-hazard rules S01-S05 · no pair enumeration'],
      ['Gates run', conf.gatesRun.map(function (g) { return g.id + ' ' + g.status + ' (' + g.findings + ' findings, ' + g.missing + ' missing)'; }).join(' · ')],
      ['Data confidence', 'lowest tier ' + (conf.lowestTier || '—') + ' · tiers A' + ((conf.dataTiers || {}).A || 0) + '/B' + ((conf.dataTiers || {}).B || 0) + '/C' + ((conf.dataTiers || {}).C || 0) + ' · missing data ' + (conf.missingData || []).length],
      ['Exceptional protocol', 'Not accepted as an override — a protocol cannot convert BLOCKED or UNDETERMINED into authorable.']
    ]);
    this.table(['Component', 'Reactive groups', 'Concentration', 'Declaration'],
      M.comps.map(function (x) { return [x.c.name, (D.gateGroupsFor ? D.gateGroupsFor(x.c).join(', ') : '' ) || (x.c.inert ? 'known inert' : 'none declared'), D.pctLabel(x.row, S.region), (D.gateGroupsKnown ? !D.gateGroupsKnown(x.c) : x.c.groupsKnown === false) ? 'UNDETERMINED' : 'known']; }),
      [70, 55, 35, 30]);
    if (b.findings && b.findings.length) {
      this.table(['Subject', 'Values', 'Verdict', 'Rule', 'Effect', 'Remedy'],
        b.findings.map(function (f) {
          var verdict = f.severity === 'blocked' ? 'BLOCKED' : (f.severity === 'conditional' ? 'CONDITIONAL' : String(f.severity || '').toUpperCase());
          var values = (f.aPct != null || f.bPct != null)
            ? D.fmt(f.aPct, 2) + ' % / ' + D.fmt(f.bPct, 2) + ' %'
            : (f.a && f.b ? f.a + ' / ' + f.b : (f.gate ? 'Gate ' + f.gate : '—'));
          return [f.a + ' + ' + f.b, values, verdict, f.ruleId, f.effect, f.protocol];
        }),
        [30, 20, 20, 10, 55, 45]);
    } else {
      this.para('No fixed-matrix rule fired for the declared groups. This is a matrix result, not a full chemical-safety assessment; an undeclared group is undetermined, never compatible.', { size: 7.6, color: C.grey });
    }

    this.subTitle('D · Section-by-section field audit');
    M.sections.forEach(function (sec) {
      this.sectionTitle(sec.no, sec.title);
      sec.fields.forEach(function (f) {
        var flags = f.state + (f.stale ? ', STALE' : '') + (f.missing ? ', MISSING' : '') + (!f.active ? ', INACTIVE' : '') + (f.reviewed ? ', REVIEWED' : '');
        this.ensure(10);
        this.para('[' + flags + '] ' + f.label + '  (' + f.id + ')', { bold: true, size: 7.1, color: C.ink, lh: 3.5 });
        if (!f.active) {
          this.para('Inactive — trigger not met. ' + (f.reason || ''), { size: 6.7, color: C.grey, lh: 3.2 });
        } else {
          this.para('Value: ' + clip(typeof f.value === 'boolean' ? (f.value ? 'Yes' : 'No') : (f.value || '-'), 700), { size: 6.9, color: C.body, lh: 3.3 });
          if (f.type === 'table' && f.table) this.renderTableField(f);
          this.para('Why: ' + (f.reason || '-'), { size: 6.7, color: C.grey, lh: 3.2 });
          this.para('Source: ' + (f.source || '-') + ' · derives: ' + ((f.derives || []).join('; ') || '-') + ' · feeds: ' + ((f.feeds || []).map(function (x) { return '§' + x; }).join(', ') || '-'), { size: 6.4, color: C.grey, lh: 3.1 });
        }
        this.y += 1.1;
      }, this);
      this.y += 1;
    }, this);

    this.subTitle('D.1 · First-aid rule decision log');
    var faLog = typeof D.a1DecisionLog === 'function' ? D.a1DecisionLog(M) : null;
    if (!faLog || !faLog.rows.length) {
      this.para('No first-aid decision is available for this composition.', { size: 7.6, color: C.grey });
    } else {
      this.para('Rule set ' + faLog.ruleSet.id + ' · effective ' + faLog.ruleSet.effective + ' · composition ' + (faLog.composition || '-') + '. Each route records the winner, the condition, the actual percentage and the source tier.', { size: 7.2, color: C.grey, lh: 3.4 });
      this.table(['Route', 'Component / CAS', 'Rule ID', 'Condition', 'Actual', 'Result', 'Source / tier'],
        faLog.rows.map(function (r) {
          return [r.route, (r.component || '-') + (r.cas && r.cas !== '—' ? ' / ' + r.cas : ''), r.ruleId, r.condition, r.actual, r.result, (r.source || '-') + ' · ' + (r.tier || '-')];
        }),
        [16, 30, 26, 44, 14, 16, 34]);
      if (faLog.addOns && faLog.addOns.length) {
        this.para('Add-on clauses applied: ' + faLog.addOns.map(function (a) { return a.ruleId + ' (' + a.condition + '; ' + a.actual + ')'; }).join(' · ') + '.', { size: 6.9, color: C.grey, lh: 3.3 });
      }
    }

    this.subTitle('E · DYN validation record');
    this.kvTable([
      ['Export gate', (M.validation.exportable ? 'ALLOWED' : 'BLOCKED') + ' · ' + M.validation.passes + ' pass · ' + M.validation.warns + ' warning(s) (' + (M.validation.unacked || 0) + ' unacknowledged) · ' + M.validation.fails + ' DYN fail · ' + (M.validation.missing || 0) + ' missing field(s)'],
      ['Rule catalogue', D.DYN.length + ' DYN rules DYN1-DYN' + D.DYN.length + ' plus the required-field gate']
    ]);
    this.table(['ID', 'Rule', 'Status', 'Ack', 'Evidence', 'Remedy'],
      M.validation.rules.map(function (r) {
        return [r.id, r.title, String(r.status).toUpperCase(), r.ack ? 'ACK ' + String(r.ack).slice(0, 10) : (r.status === 'warn' ? 'pending' : '-'), r.evidence, r.remedy];
      }),
      [11, 33, 12, 20, 54, 50]);

    this.subTitle('F · Edit and confirmation trail');
    if (!S.audit || !S.audit.length) {
      this.para('No edit entries recorded. The draft is the engine output plus the supplied setup values.', { size: 7.6, color: C.grey });
    } else {
      this.table(['Time', 'Action', '§', 'Field', 'Before', 'After', 'Note'],
        S.audit.slice(0, 140).map(function (a) {
          return [String(a.at || '').slice(0, 19).replace('T', ' '), a.action, a.section == null ? '' : a.section, a.field || '', clip(a.before, 120), clip(a.after, 120), clip(a.note, 120)];
        }),
        [24, 20, 8, 28, 34, 34, 32]);
    }

    this.subTitle('G · Acceptance fixtures');
    var tests = D.runTests();
    this.table(['Fixture', 'Result', 'Detail'],
      tests.map(function (t) { return [t.title, t.pass ? 'PASS' : 'FAIL', String(t.detail).replace(/\n/g, ' · ')]; }),
      [42, 14, 124]);

    this.rule();
    this.para('Audit report generated by the dynamic mixture engine. The clean SDS is a separate document. Neither document replaces a laboratory determination, a DGSA, a poisons-centre opinion or the issuer’s legal responsibility.', { size: 7.1, color: C.grey });
    this.addBookmarks(0);
    this.footer();
  };

  Doc.prototype.footer = function () {
    var d = this.d, M = this.M, S = this.S;
    var n = d.getNumberOfPages();
    var legal = pdfSafe(M.regionMeta.legal || '').slice(0, 118);
    for (var i = 1; i <= n; i++) {
      d.setPage(i);
      d.setDrawColor(C.line[0], C.line[1], C.line[2]); d.setLineWidth(0.2);
      d.line(this.ML, this.H - 13, this.W - this.MR, this.H - 13);
      d.setFont('helvetica', 'normal'); d.setFontSize(6.1); d.setTextColor(C.grey[0], C.grey[1], C.grey[2]);
      d.text(legal, this.ML, this.H - 9.4);
      if (this.kind === 'voluntary') {
        d.text(pdfSafe('Voluntary product information sheet - NOT AN SDS - ' + (S.fields.revisionDate || today()) + ' - ' + M.regionMeta.label), this.ML, this.H - 6.2);
      } else {
        d.text(pdfSafe('Draft for competent-person review · ' + (S.fields.revisionDate || today()) + ' · ' + M.regionMeta.label), this.ML, this.H - 6.2);
      }
      d.setFont('helvetica', 'bold'); d.setFontSize(6.4);
      d.text('Page ' + i + ' of ' + n, this.W - this.MR, this.H - 6.2, { align: 'right' });
    }
  };

  /* ---------------- export entry point ---------------- */
  D.exportPdf = function (kind, S, M) {
    if (!getJ()) return { ok: false, message: 'jsPDF library is not loaded (vendor/jspdf.umd.min.js). Reload the page; if the problem persists, check that the vendor file is present next to the HTML.' };
    if (!M || !M.sections) return { ok: false, message: 'No computed record is available to export.' };
    var vexp = typeof D.validityExportAllowed === 'function' ? D.validityExportAllowed(M) : { allowed: false, reason: 'The validity gate is not loaded.' };
    if (!vexp.allowed) {
      return { ok: false, message: 'Export blocked by the validity gate: ' + vexp.reason };
    }
    var voluntary = kind === 'voluntary';
    if (!voluntary) {
      var val = D.validate(M);
      if (!val.exportable) {
        var parts = [];
        if (val.fails) parts.push(val.fails + ' DYN failure(s)');
        if (val.missing) parts.push(val.missing + ' missing field(s)');
        if (val.unacked) parts.push(val.unacked + ' unacknowledged warning(s)');
        return { ok: false, message: 'Export blocked: ' + parts.join(', ') + '.' };
      }
      if (M.gate && (M.gate.closed || M.gate.status === 'pending')) {
        var gateBlocks = (M.gate.blocks || []).map(function (b) { return String(b).replace(/[.]+$/, ''); });
        var gateWhy = M.gate.closed
          ? 'No SDS is legally required for this product in ' + M.gate.regionLabel + '.'
          : 'The authoritative SDS is blocked: ' + gateBlocks.join(', ') + '.';
        var auditNote = kind === 'audit'
          ? 'The audit report is also blocked while the legal gate is ' + (M.gate.closed ? 'closed' : 'pending') + '. '
          : '';
        return { ok: false, message: auditNote + gateWhy + ' Use the voluntary information sheet.' };
      }
    }
    kind = voluntary ? 'voluntary' : (kind === 'audit' ? 'audit' : 'clean');
    var doc = new Doc(S, M, kind);
    if (!doc) return { ok: false, message: 'The PDF document could not be created.' };
    if (kind === 'audit') doc.audit();
    else if (kind === 'voluntary') doc.voluntary();
    else doc.clean();
    var pages = doc.d.getNumberOfPages();
    if (!pages || pages < 1) return { ok: false, message: 'The PDF has no pages.' };
    var prefix = kind === 'audit' ? 'SDS_Audit_' : (kind === 'voluntary' ? 'ProductInfo_Not_SDS_' : 'SDS_');
    var filename = prefix + slug(doc.product) + '_' + slug(S.region) + '_' + slug(S.fields.revisionDate || today()) + '.pdf';
    doc.d.save(filename);
    return { ok: true, pages: pages, filename: filename };
  };
})();
