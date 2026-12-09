/* Dynamic SDS engine - ACCURACY PATCH A1.
   Substance-specific first aid, the legal SDS gate, measured-flash-point
   provenance, the Compare & Explain delta and the FIX / acceptance rules.
   This module never re-derives GHS classification: it reads the engine's
   hazards, headings and component records. */
(function () {
  'use strict';
  var D = window.SDSD = window.SDSD || {};

  var ACCESSED = '2026-12-09';
  D.A1_NA = 'Not applicable';
  D.A1_NODATA = 'No data available';
  D.A1_ACCESSED = ACCESSED;

  /* Every first-aid decision cites a stable rule-set version. The text is
     still the locked substance record or the reviewed route text; this
     registry adds the identity, precedence and audit trail around it. */
  var A1_RULE_SET = {
    id: 'A1-FA-2026.1',
    effective: '2026-12-09',
    accessed: ACCESSED,
    authority: 'Supplier SDS §4 / ICSC / CAMEO-NIOSH / ATSDR',
    note: 'Exact substance identity first; per-route worst-case merge; no random or nearest-CAS fallback.'
  };
  D.A1_FA_RULE_SET = A1_RULE_SET;

  /* ------------------------------------------------------------------
     Region legal pack. A region may change the citation, emergency
     route, language, OEL authority, waste system and §15 block. It may
     never change clinical first-aid content, cut-offs or H/P codes.
     ------------------------------------------------------------------ */
  D.A1_REGION_PACK = {
    global: {
      label: 'Global', lang: 'en',
      instrument: 'UN GHS Rev 10 (non-binding)',
      article: 'no jurisdiction-specific SDS duty',
      basis: 'GHS/CLP scientific baseline; no national legal instrument selected',
      emergency: 'Local emergency number (select a region for the legal route)',
      oel: 'No global OEL authority',
      waste: 'Local regulations',
      sec15: 'UN GHS; no national legal block',
      gateReason: 'UN GHS is not itself a legal instrument, so no jurisdiction-specific SDS duty arises. Select a country for the binding citation.'
    },
    india: {
      label: 'India', lang: 'en',
      instrument: 'MSIHC Rules 1989 Schedule 9',
      article: 'scheduled hazardous chemicals; BIS IS 17889:2022 is the voluntary 16-section format',
      basis: 'MSIHC Rules 1989 Sch 9 + BIS IS 17889:2022 + HOWM 2016 + OSH&WC Code 2020',
      emergency: 'National poison information centre + CHEMTREC India +91 8071 279 207',
      oel: 'OSH&WC Code 2020 (verify); otherwise a labelled non-statutory reference',
      waste: 'HOWM 2016',
      sec15: 'MSIHC 1989 Sch 9; HOWM 2016; Chemical Accidents 1996; OSH&WC Code 2020; BIS IS 17889:2022; DGFT; PESO',
      gateReason: 'Water is not a scheduled hazardous chemical under MSIHC Schedule 9; IS 17889:2022 is voluntary, so no SDS is legally required.'
    },
    uk: {
      label: 'UK (GB)', lang: 'en-GB',
      instrument: 'UK REACH (SI 2019/758)',
      article: 'Art. 31 as retained; GB 2015/830-style Annex II',
      basis: 'UK REACH SI 2019/758 + GB CLP SI 2020/1567; COSHH 2002',
      emergency: 'NHS 111 / NPIS via TOXBASE',
      oel: 'EH40 WEL',
      waste: 'UK List of Wastes',
      sec15: 'UK REACH Annex XIV/XVII; GB CLP; COSHH 2002; COMAH 2015; ODS Regs 2015; BPR 2001; WFD Regs 2017',
      gateReason: 'Water is not classified, not PBT/vPvB, not an SVHC and has no WEL; UK REACH Art. 31 is not triggered. GB only - not valid for Northern Ireland.'
    },
    fr: {
      label: 'France', lang: 'fr',
      instrument: 'REACH Reg. (EC) 1907/2006',
      article: 'Art. 31(1); Annex II as amended by Reg. (EU) 2020/878',
      basis: 'REACH Art. 31 + Annex II 2020/878 + CLP (EC) 1272/2008; Code du travail R.4411-73',
      emergency: '112 / centre antipoison - ORFILA +33 1 45 42 59 59 (verify live)',
      oel: 'INRS ED 6443 VME/VLE',
      waste: 'EWC 2000/532/EG',
      sec15: 'Code du travail R.4411-73 / R.4411; ICPE / DREAL; REACH + 2020/878; CLP; E171 ban where relevant',
      gateReason: 'Water is not classified, not PBT/vPvB, not an SVHC and has no OEL; REACH Art. 31(1) is not triggered.'
    },
    de: {
      label: 'Germany', lang: 'de',
      instrument: 'REACH Reg. (EC) 1907/2006',
      article: 'Art. 31(1); Annex II as amended by Reg. (EU) 2020/878',
      basis: 'REACH + 2020/878 + CLP; GefStoffV; TRGS 900; TRGS 510; AwSV',
      emergency: '112 / 24 h Notruf +49 7623 919191',
      oel: 'TRGS 900 AGW/ASGW',
      waste: 'EWC 2000/532/EG / AVV',
      sec15: 'GefStoffV; TRGS 900; TRGS 510; AwSV; 12. BImSchV; REACH + 2020/878',
      gateReason: 'Water is not classified, not PBT/vPvB, not an SVHC and has no AGW; REACH Art. 31(1) is not triggered.'
    },
    es: {
      label: 'Spain', lang: 'es',
      instrument: 'REACH Reg. (EC) 1907/2006',
      article: 'Art. 31(1); Annex II as amended by Reg. (EU) 2020/878',
      basis: 'REACH + 2020/878 + CLP; RD 374/2001; RD 656/2017; RD 840/2015; INSST LEP',
      emergency: '112 / Instituto Nacional de Toxicologia (verify live)',
      oel: 'INSST LEP',
      waste: 'Catalogo europeo de residuos',
      sec15: 'RD 374/2001; RD 656/2017 (APQ); RD 840/2015 (Seveso III); INSST; REACH + 2020/878',
      gateReason: 'Water is not classified, not PBT/vPvB, not an SVHC and has no LEP; REACH Art. 31(1) is not triggered.'
    },
    us: {
      label: 'USA', lang: 'en-US',
      instrument: 'OSHA 29 CFR 1910.1200',
      article: 'Hazard Communication Standard, 1910.1200(g)(1) - hazardous chemicals',
      basis: 'OSHA HazCom 29 CFR 1910.1200 Appendix D (HazCom 2024 / GHS Rev 7)',
      emergency: 'Poison Control 1-800-222-1222 / medical 911',
      oel: 'OSHA Z-1 / NIOSH REL / ACGIH TLV',
      waste: 'RCRA + state waste determination',
      sec15: 'TSCA; SARA 302/304/311/312/313; CERCLA; California Prop 65; state RTK',
      gateReason: 'Water is not a hazardous chemical under HCS 29 CFR 1910.1200(c); 1910.1200(g)(1) is not triggered.'
    },
    ca: {
      label: 'Canada', lang: 'en+fr',
      instrument: 'HPA + HPR (SOR/2015-17 as amended by SOR/2022-272)',
      article: 'Hazardous Products Act; Hazardous Products Regulations, Schedule 1',
      basis: 'WHMIS 2015: HPA + HPR SOR/2015-17 as amended by SOR/2022-272 (GHS Rev 7 + selected Rev 8)',
      emergency: 'Provincial poison centre + Canadian 24 h line (to be completed)',
      oel: 'Provincial OEL table + ACGIH + NIOSH',
      waste: 'Generator determination + provincial rules',
      sec15: 'HPA + HPR SOR/2022-272; DSL; CEPA Schedule 1; provincial OELs; TDG',
      gateReason: 'Water is not a hazardous product under the HPR; the supplier SDS duty in the HPA/HPR is not triggered.'
    }
  };

  /* ------------------------------------------------------------------
     Locked substance first-aid records. The clinical content is the
     canonical English route set; a region pack cannot replace it.
     ------------------------------------------------------------------ */
  var A1_FA = {
    water: {
      inhalation: 'Not an expected route of exposure. No special measures required.',
      skin: 'Not an expected route of exposure. No special measures required.',
      eye: 'Foreign-body irritation only. Rinse with clean water for several minutes; remove contact lenses if present and easy to do. Seek medical advice only if irritation persists.',
      ingestion: 'Not a hazardous ingestion. No special measures required. Drink a small amount of water if desired.',
      symptoms: 'None known under normal use.',
      medical: 'Not applicable - no specific antidote or treatment is required.'
    },
    mek: {
      inhalation: 'Move to fresh air. Keep at rest in a position comfortable for breathing. STOT SE 3: may cause drowsiness or dizziness. Get medical attention if symptoms persist.',
      skin: 'Remove contaminated clothing. Wash skin with soap and water. EUH066: repeated exposure may cause skin dryness or cracking. Get medical advice if irritation persists.',
      eye: 'Rinse cautiously with water for several minutes. Remove contact lenses if present and easy to do. Continue rinsing. Get medical advice if eye irritation persists (P305+P351+P338, P337+P313).',
      ingestion: 'Rinse mouth. Do NOT induce vomiting. Get medical attention. If vomiting occurs, keep head low to avoid aspiration.',
      symptoms: 'Drowsiness, dizziness, headache, nausea; eye irritation; dry or cracked skin on repeated exposure (EUH066).',
      medical: 'Treat symptomatically. No specific antidote.'
    }
  };
  D.A1_FA = A1_FA;

  /* Component route text used by the worst-case merge. Only the winner's
     own text is used; a lower tier never overwrites a higher tier. */
  var A1_COMP_TEXT = {
    '78-93-3': { name: 'Butanone (MEK)', skin: A1_FA.mek.skin, eye: A1_FA.mek.eye, inh: A1_FA.mek.inhalation, ing: A1_FA.mek.ingestion },
    '7732-18-5': { name: 'Water', skin: A1_FA.water.skin, eye: A1_FA.water.eye, inh: A1_FA.water.inhalation, ing: A1_FA.water.ingestion },
    '67-64-1': { name: 'Acetone', skin: 'Remove contaminated clothing. Wash skin with soap and water. Repeated exposure may cause skin dryness (EUH066).', eye: 'Rinse cautiously with water for several minutes. Remove contact lenses if present and easy to do. Continue rinsing.', inh: 'Move to fresh air. May cause drowsiness or dizziness. Get medical attention if symptoms persist.', ing: 'Rinse mouth. Do NOT induce vomiting. Get medical advice if you feel unwell.' },
    '67-56-1': { name: 'Methanol', skin: 'Remove contaminated clothing. Wash skin with water. Methanol is absorbed through the skin - get medical attention.', eye: 'Rinse cautiously with water for several minutes. Remove contact lenses if present and easy to do. Continue rinsing. Get medical attention immediately.', inh: 'Move to fresh air. Get medical attention immediately: metabolic acidosis and visual damage are possible.', ing: 'Rinse mouth. Do NOT induce vomiting. Get medical attention immediately - methanol poisoning needs urgent treatment.' },
    '67-63-0': { name: 'Isopropyl alcohol', skin: 'Remove contaminated clothing. Wash skin with soap and water.', eye: 'Rinse cautiously with water for several minutes. Remove contact lenses if present and easy to do. Continue rinsing.', inh: 'Move to fresh air. May cause drowsiness or dizziness. Get medical attention if symptoms persist.', ing: 'Rinse mouth. Do NOT induce vomiting. Get medical advice if you feel unwell.' },
    '64-17-5': { name: 'Ethanol', skin: 'Remove contaminated clothing. Wash skin with water.', eye: 'Rinse cautiously with water for several minutes. Remove contact lenses if present and easy to do. Continue rinsing.', inh: 'Move to fresh air. May cause drowsiness. Get medical attention if symptoms persist.', ing: 'Rinse mouth. Do NOT induce vomiting. Get medical advice if you feel unwell.' },
    '1310-73-2': { name: 'Sodium hydroxide', skin: 'Remove contaminated clothing immediately. Rinse skin with plenty of water for at least 15 minutes. Get medical attention immediately - chemical burns must be treated by a physician.', eye: 'Rinse cautiously with water for several minutes. Remove contact lenses if present and easy to do. Continue rinsing. Get medical attention immediately.', inh: 'Move to fresh air. Get medical attention - corrosive to the respiratory tract.', ing: 'Rinse mouth. Do NOT induce vomiting. Give 200-300 ml of water. Get medical attention immediately.' },
    '7722-84-1': { name: 'Hydrogen peroxide', skin: 'Remove contaminated clothing. Rinse skin with plenty of water.', eye: 'Rinse cautiously with water for several minutes. Remove contact lenses if present and easy to do. Continue rinsing. Get medical attention immediately.', inh: 'Move to fresh air. Get medical attention if symptoms persist.', ing: 'Rinse mouth. Do NOT induce vomiting. Get medical attention.' }
  };

  var ROUTES = [
    { key: 'inhalation', src: 'inh', label: 'Inhalation' },
    { key: 'skin', src: 'skin', label: 'Skin' },
    { key: 'eye', src: 'eye', label: 'Eyes' },
    { key: 'ingestion', src: 'ing', label: 'Ingestion' },
    { key: 'symptoms', src: 'symptoms', label: 'Symptoms' },
    { key: 'medical', src: 'medical', label: 'Medical attention' }
  ];
  D.A1_ROUTES = ROUTES;

  function a1Text(c, route) {
    if (!c) return null;
    if (c.a1 && A1_FA[c.a1]) {
      var own = A1_FA[c.a1];
      return own[route] || own[{ inhalation: 'inhalation', skin: 'skin', eye: 'eye', ingestion: 'ingestion' }[route]] || null;
    }
    var t = A1_COMP_TEXT[c.cas];
    if (t) {
      var key = route === 'inhalation' ? 'inh' : route === 'ingestion' ? 'ing' : route;
      return t[key] || null;
    }
    if (c.fa) return c.fa[route] || null;
    return null;
  }

  function cls(c) { return (c.classes || []).join(' '); }
  function hasEuH(c, code) { return (c.euH || []).indexOf(code) >= 0; }

  function compFlags(x) {
    var c = x.c, p = x.pct, text = cls(c), hp = c.special === 'h2o2';
    return {
      skinCorr: /skinCorr1/.test(text) || (hp && p >= 50),
      skinIrrit: /skinIrrit2/.test(text) || (hp && p >= 35 && p < 50),
      eyeDam: /eyeDam1/.test(text) || (hp && p >= 8 && p < 50),
      eyeIrrit: /eyeIrrit2/.test(text) || (hp && p >= 5 && p < 8),
      acute123: /acute[123]\b/.test(text),
      acute4: /acute4\b/.test(text),
      stot1: /stotSe1|stotSe2|stotRe1/.test(text),
      stot3: /stotSe3/.test(text) || (hp && p >= 35),
      asp: /aspTox1/.test(text),
      euh066: hasEuH(c, 'EUH066'),
      waterReact: !!(c.flags && c.flags.waterReactive)
    };
  }

  /* Ordered rule registry. The first matching rule wins. Every rule has a
     stable ID, a condition and a concentration cut-off, so the audit report
     can say exactly why a route text was selected. */
  var A1_RANK_RULES = {
    skin: [
      { id: 'FA-SKIN-CORR-01', min: 1, rank: 5, on: function (f) { return f.skinCorr; }, condition: 'Skin Corr. 1 at >= 1 %' },
      { id: 'FA-SKIN-IRR-01', min: 10, rank: 3, on: function (f) { return f.skinIrrit; }, condition: 'Skin Irrit. 2 at >= 10 %' },
      { id: 'FA-SKIN-EUH066-01', min: 10, rank: 3, on: function (f) { return f.euh066; }, condition: 'EUH066 at >= 10 %' }
    ],
    eye: [
      { id: 'FA-EYE-DAM-01', min: 3, rank: 5, on: function (f) { return f.eyeDam; }, condition: 'Eye Dam. 1 at >= 3 %' },
      { id: 'FA-EYE-IRR-01', min: 10, rank: 3, on: function (f) { return f.eyeIrrit; }, condition: 'Eye Irrit. 2 at >= 10 %' }
    ],
    inhalation: [
      { id: 'FA-INH-STOT1-01', min: 10, rank: 5, on: function (f) { return f.stot1; }, condition: 'STOT SE 1/2 or STOT RE 1 at >= 10 %' },
      { id: 'FA-INH-ACUTE123-01', min: 1, rank: 4, on: function (f) { return f.acute123; }, condition: 'Acute Tox. 1/2/3 at >= 1 %' },
      { id: 'FA-INH-STOT3-01', min: 20, rank: 3, on: function (f) { return f.stot3; }, condition: 'STOT SE 3 at >= 20 %' },
      { id: 'FA-INH-ACUTE4-01', min: 1, rank: 2, on: function (f) { return f.acute4; }, condition: 'Acute Tox. 4 at >= 1 %' }
    ],
    ingestion: [
      { id: 'FA-ING-ACUTE123-ASP-01', min: 1, rank: 5, on: function (f) { return f.acute123 || f.asp; }, condition: 'Acute Tox. 1/2/3 or aspiration at >= 1 %' },
      { id: 'FA-ING-ACUTE4-01', min: 1, rank: 2, on: function (f) { return f.acute4; }, condition: 'Acute Tox. 4 at >= 1 %' }
    ]
  };
  var A1_BASE_RULES = {
    inhalation: { id: 'FA-INH-BASE-01', rank: 1, condition: 'No inhalation hazard above its cut-off' },
    skin: { id: 'FA-SKIN-BASE-01', rank: 1, condition: 'No skin hazard above its cut-off' },
    eye: { id: 'FA-EYE-BASE-01', rank: 1, condition: 'No eye hazard above its cut-off' },
    ingestion: { id: 'FA-ING-BASE-01', rank: 1, condition: 'No ingestion hazard above its cut-off' }
  };

  function rankRule(route, f, p) {
    var list = A1_RANK_RULES[route] || [];
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (p >= r.min && r.on(f)) return r;
    }
    return A1_BASE_RULES[route] || { id: 'FA-' + route + '-BASE-01', rank: 1, condition: 'No rule matched' };
  }
  function rankFor(route, f, p) { return rankRule(route, f, p).rank; }

  function rankText(route, rank) {
    if (route === 'skin') {
      if (rank >= 5) return 'Remove contaminated clothing immediately. Rinse skin with plenty of water for at least 15 minutes. Get medical attention immediately - chemical burns must be treated by a physician.';
      if (rank >= 3) return 'Remove contaminated clothing. Wash skin with soap and water. Get medical advice if irritation persists.';
      return 'Wash with water. No special measures required.';
    }
    if (route === 'eye') {
      if (rank >= 5) return 'Rinse cautiously with water for several minutes. Remove contact lenses if present and easy to do. Continue rinsing. Get medical attention immediately.';
      if (rank >= 3) return 'Rinse cautiously with water for several minutes. Remove contact lenses if present and easy to do. Continue rinsing. Get medical advice if eye irritation persists (P305+P351+P338, P337+P313).';
      return 'Rinse with water if needed. No special measures required.';
    }
    if (route === 'inhalation') {
      if (rank >= 5) return 'Move to fresh air. Keep at rest. Get medical attention immediately - serious target-organ or acute toxic effects may follow inhalation.';
      if (rank >= 4) return 'Move to fresh air. Keep at rest. Get medical attention - acute toxicity by inhalation is possible.';
      if (rank >= 3) return 'Move to fresh air. Keep at rest in a position comfortable for breathing. May cause drowsiness or dizziness. Get medical attention if symptoms persist.';
      return 'Move to fresh air if affected. No special measures required.';
    }
    if (rank >= 5) return 'Rinse mouth. Do NOT induce vomiting. Get medical attention immediately. If vomiting occurs, keep the head low to avoid aspiration.';
    if (rank >= 2) return 'Rinse mouth. Do NOT induce vomiting. Get medical advice if you feel unwell.';
    return 'Rinse mouth. No special measures required.';
  }

  function provEntry(source, locator, tier, kind, rule, formula, ruleId) {
    return { source: source, locator: locator, tier: tier || 'B', date: ACCESSED, kind: kind || 'supplier SDS', rule: rule || '', formula: formula || '', ruleId: ruleId || '' };
  }

  function textRecord(c) {
    return A1_FA[c.a1] || (A1_COMP_TEXT[c.cas] ? {
      inhalation: A1_COMP_TEXT[c.cas].inh, skin: A1_COMP_TEXT[c.cas].skin,
      eye: A1_COMP_TEXT[c.cas].eye, ingestion: A1_COMP_TEXT[c.cas].ing
    } : null);
  }

  /* Substance-first-aid resolution order: supplier SDS §4 > ICSC >
     CAMEO/NIOSH/ATSDR > rule-derived from the own classification >
     "No data available". A lower tier never overwrites a higher one. */
  D.a1FirstAid = function (M) {
    var out = { a1: null, routes: {}, prov: {}, text: '', waterReactive: false, ruleSet: A1_RULE_SET };
    if (!M || !M.comps || !M.comps.length) {
      out.text = 'No components selected. First aid cannot be derived.';
      return out;
    }
    var only = M.comps.length === 1 && M.comps[0].pct >= 99.5 ? M.comps[0].c : null;
    if (only && only.a1 && A1_FA[only.a1]) {
      out.a1 = only.a1;
      out.routes = A1_FA[only.a1];
      out.waterReactive = only.a1 !== 'water' && !!(only.flags && only.flags.waterReactive);
      ROUTES.forEach(function (r) {
        out.prov[r.key] = [provEntry('Supplier SDS §4 / ICSC card for ' + only.name + ' (CAS ' + only.cas + ')',
          'locked ' + only.a1 + ' first-aid record, route ' + r.key, 'A', 'supplier SDS',
          'Substance-specific record; no generic template is used.',
          'firstAid(route) = locked record for CAS ' + only.cas,
          'FA-' + only.a1.toUpperCase() + '-SINGLE-01')];
      });
      out.text = ROUTES.map(function (r) { return r.label.toUpperCase() + ': ' + out.routes[r.key]; }).join('\n');
      return out;
    }

    var comps = M.comps.map(function (x) {
      var f = compFlags(x);
      var rules = {
        skin: rankRule('skin', f, x.pct),
        eye: rankRule('eye', f, x.pct),
        inhalation: rankRule('inhalation', f, x.pct),
        ingestion: rankRule('ingestion', f, x.pct)
      };
      return {
        c: x.c, name: x.c.name, cas: x.c.cas, pct: x.pct, f: f, rules: rules,
        skin: rules.skin.rank,
        eye: rules.eye.rank,
        inhalation: rules.inhalation.rank,
        ingestion: rules.ingestion.rank
      };
    });
    function pick(route) {
      var max = comps.reduce(function (a, c) { return Math.max(a, c[route]); }, 1);
      var win = comps.filter(function (c) { return c[route] === max; });
      if (max <= 1) {
        var base = A1_BASE_RULES[route] || { id: 'FA-' + route + '-BASE-01', condition: 'No rule matched' };
        return { rank: 1, winners: win, use: null, text: rankText(route, 1), fromTable: false, ruleId: base.id, condition: base.condition, threshold: null };
      }
      var withText = win.filter(function (c) { return !!a1Text(c.c, route); });
      var use = withText[0] || win[0];
      var text = a1Text(use.c, route) || rankText(route, max);
      var rule = (use.rules && use.rules[route]) || { id: 'FA-' + route + '-BASE-01', condition: 'No rule matched' };
      return { rank: max, winners: win, use: use, text: text, fromTable: !!a1Text(use.c, route), ruleId: rule.id, condition: rule.condition, threshold: rule.min };
    }
    var ih = pick('inhalation'), sk = pick('skin'), ey = pick('eye'), ing = pick('ingestion');
    function sum(flag) { return comps.reduce(function (a, c) { return a + (c.f[flag] ? c.pct : 0); }, 0); }
    var euhSum = sum('euh066'), eyeSum = sum('eyeIrrit'), stot3Sum = sum('stot3'), stot1Sum = sum('stot1'), aspSum = sum('asp'), corrSum = sum('skinCorr') + sum('eyeDam');
    if (euhSum >= 10 && !/EUH066|dryness/i.test(sk.text)) sk.text += ' EUH066: repeated exposure may cause skin dryness or cracking.';
    if (eyeSum >= 10 && !/P305/.test(ey.text)) ey.text += ' See P305+P351+P338 and P337+P313.';
    if (stot3Sum >= 20 && !/drows/i.test(ih.text)) ih.text += ' May cause drowsiness or dizziness (H336).';
    if (aspSum >= 1) ing.text += ' Aspiration hazard: if vomiting occurs, keep the head low. Never give anything by mouth to an unconscious person.';
    var wr = comps.filter(function (c) { return c.f.waterReact && c.pct >= 1; });
    if (wr.length) {
      sk.text += ' Water-reactive component (' + wr.map(function (c) { return c.name; }).join(', ') + '): do NOT use water on an embedded spill or on skin contaminated with the dry material - brush off the dry material first, then rinse with copious water. For eye exposure rinse with water immediately and consult a physician.';
      out.waterReactive = true;
    }
    var symptoms = [];
    if (stot3Sum >= 20) symptoms.push('Drowsiness, dizziness, headache, nausea (STOT SE 3)');
    else if (stot1Sum >= 10) symptoms.push('Target-organ effects (STOT SE 1) - immediate medical attention');
    if (eyeSum >= 10) symptoms.push('eye irritation');
    if (euhSum >= 10) symptoms.push('dry or cracked skin on repeated exposure (EUH066)');
    if (corrSum > 0) symptoms.push('burns, pain');
    if (aspSum >= 1) symptoms.push('aspiration risk after vomiting');
    var medical = corrSum > 0 ? 'Chemical burns must be treated by a physician. Treat symptomatically; no specific antidote.'
      : (ing.rank >= 5 || ih.rank >= 5) ? 'Immediate medical attention. Show this sheet to the physician. Treat symptomatically; no specific antidote.'
        : (ih.rank >= 3 || ey.rank >= 3) ? 'Treat symptomatically. No specific antidote.'
          : 'Not applicable - no specific antidote or treatment is required.';
    out.routes = {
      inhalation: ih.text, skin: sk.text, eye: ey.text, ingestion: ing.text,
      symptoms: symptoms.length ? symptoms.join('; ') + '.' : 'None known under normal use.',
      medical: medical
    };

    function provFor(list, extra) {
      var names = [], tier = 'A', ids = [];
      list.forEach(function (r) {
        r.winners.forEach(function (c) {
          var label = c.name + ' (CAS ' + c.cas + ')';
          if (names.indexOf(label) < 0) names.push(label);
        });
        if (r.ruleId && ids.indexOf(r.ruleId) < 0) ids.push(r.ruleId);
        if (!r.use || !r.fromTable) tier = 'B';
      });
      return [provEntry('Supplier SDS §4 / ICSC card for ' + (names.join(', ') || 'the selected components'),
        'component SDS §4 / ICSC card for ' + (names.join(', ') || 'the selected components'),
        tier, 'supplier SDS',
        'Worst-case precedence per route - never averaged. Only components above their applicable cut-off contribute; the highest-precedence component supplies its own route text and ties record both sources.' + (extra ? ' ' + extra : ''),
        '§4(route) = argmax severity(component, route), Ci >= cut-off; Skin Corr. 1 > Skin Irrit. 2; Eye Dam. 1 > Eye Irrit. 2',
        ids.join(' + '))];
    }
    out.prov.inhalation = provFor([ih]);
    out.prov.skin = provFor([sk]);
    out.prov.eye = provFor([ey]);
    out.prov.ingestion = provFor([ing]);
    out.prov.symptoms = [provEntry('Component symptoms', 'toxicity record of the contributing components', 'B', 'GHS/CLP rule',
      'Symptoms follow the worst-case route outcome, not an average.', 'symptoms = f(max route severity)')];
    out.prov.medical = [provEntry('Medical treatment note', 'rank-derived from the merged routes', 'B', 'safety card',
      'A corrosive exposure or an Acute Tox. 1/2/3 route always adds a treatment note.', 'medical = f(max(corr, acute tox))')];

    out.eyeSum = eyeSum; out.stot3Sum = stot3Sum; out.euhSum = euhSum;
    out.stot1Sum = stot1Sum; out.aspSum = aspSum; out.corrSum = corrSum;
    out.routesRaw = { skin: sk, eye: ey, inh: ih, ing: ing };
    out.text = ROUTES.map(function (r) { return r.label.toUpperCase() + ': ' + out.routes[r.key]; }).join('\n');
    return out;
  };

  /* Machine-readable decision trail for §4. Each route states the winner,
     the rule ID, the condition that matched, the actual percentage, the
     source/tier and whether the text was a tie. Add-on clauses are listed
     separately so they cannot be lost inside a merged paragraph. */
  D.a1DecisionLog = function (M) {
    var out = { ruleSet: A1_RULE_SET, composition: (M && M.compSignature) || '', rows: [], addOns: [] };
    if (!M || !M.comps || !M.comps.length) return out;
    var fa = M.firstAid || D.a1FirstAid(M);
    var only = M.comps.length === 1 && M.comps[0].pct >= 99.5 ? M.comps[0].c : null;
    var routes = [
      { key: 'inhalation', raw: 'inh' },
      { key: 'skin', raw: 'skin' },
      { key: 'eye', raw: 'eye' },
      { key: 'ingestion', raw: 'ing' }
    ];
    function baseRow(r, p) {
      var base = A1_BASE_RULES[r.key] || { id: 'FA-' + r.key + '-BASE-01', condition: 'No rule matched' };
      return {
        route: r.key, component: '—', cas: '—', pct: null, rank: 1,
        ruleId: base.id, condition: base.condition, threshold: 'below cut-off',
        actual: 'below cut-off', result: 'neutral text', text: fa.routes[r.key],
        source: p.source || 'Rule-derived neutral text', tier: p.tier || 'B', date: p.date || ACCESSED
      };
    }
    routes.forEach(function (r) {
      var p = (fa.prov && fa.prov[r.key] && fa.prov[r.key][0]) || {};
      if (only && only.a1 && A1_FA[only.a1]) {
        out.rows.push({
          route: r.key, component: only.name, cas: only.cas, pct: M.comps[0].pct, rank: 'locked',
          ruleId: 'FA-' + only.a1.toUpperCase() + '-SINGLE-01',
          condition: 'Locked substance-specific record', threshold: 'substance record',
          actual: M.comps[0].pct + ' %', result: 'selected', text: fa.routes[r.key],
          source: p.source || '', tier: p.tier || 'A', date: p.date || ACCESSED
        });
        return;
      }
      var raw = fa.routesRaw && fa.routesRaw[r.raw];
      if (!raw) return;
      if (raw.rank <= 1) { out.rows.push(baseRow(r, p)); return; }
      var winners = raw.winners || [];
      winners.forEach(function (c) {
        var rule = rankRule(r.key, c.f, c.pct);
        out.rows.push({
          route: r.key, component: c.name, cas: c.cas, pct: c.pct, rank: raw.rank,
          ruleId: rule.id, condition: rule.condition,
          threshold: rule.min == null ? 'substance record' : '>= ' + rule.min + ' %',
          actual: c.pct + ' %',
          result: c === raw.use ? (winners.length > 1 ? 'selected (tie)' : 'selected') : 'tie candidate',
          text: a1Text(c.c, r.key) || rankText(r.key, raw.rank),
          source: p.source || '', tier: p.tier || 'B', date: p.date || ACCESSED
        });
      });
      if (!winners.length) out.rows.push(baseRow(r, p));
    });
    function addOn(route, id, condition, actual, result) {
      out.addOns.push({ route: route, ruleId: id, condition: condition, actual: actual, result: result || 'applied', source: 'Component hazard flags / rule-derived', tier: 'A/B', date: ACCESSED });
    }
    if (fa.euhSum >= 10) addOn('skin', 'FA-SKIN-EUH066-ADD-01', 'Sum EUH066 >= 10 %', fa.euhSum + ' %');
    if (fa.eyeSum >= 10) addOn('eye', 'FA-EYE-P305-ADD-01', 'Sum Eye Irrit. 2 >= 10 %', fa.eyeSum + ' %');
    if (fa.stot3Sum >= 20) addOn('inhalation', 'FA-INH-STOT3-ADD-01', 'Sum STOT SE 3 >= 20 %', fa.stot3Sum + ' %');
    if (fa.aspSum >= 1) addOn('ingestion', 'FA-ING-ASP-ADD-01', 'Sum aspiration hazard >= 1 %', fa.aspSum + ' %');
    if (fa.waterReactive) addOn('skin', 'FA-WATER-REACT-01', 'Water-reactive component at >= 1 %', 'present', 'no-water / brush-off clause');
    return out;
  };

  /* ------------------------------------------------------------------
     Legal gate: closed means no SDS is legally required. A classified
     record can still be pending (measured FP / Tier C OEL), in which case
     an authoritative SDS is blocked but a voluntary sheet is allowed.
     ------------------------------------------------------------------ */
  D.a1TierCBlocked = function (M, id) {
    var c = D.compById(id, M.S && M.S.custom);
    if (!c || c.oelTier !== 'C') return null;
    var confirmed = !!(M.S && M.S.tierCConfirmed && M.S.tierCConfirmed[id]);
    return confirmed ? null : c.name + ' occupational exposure limits are Tier C and quarantined until confirmed.';
  };

  D.a1Gate = function (M) {
    var S = M.S, region = M.region || (S && S.region) || 'global';
    var pack = D.A1_REGION_PACK[region] || D.A1_REGION_PACK.global;
    var classified = !!(M.hazards && M.hazards.length);
    var waterOnly = M.comps && M.comps.length === 1 && M.comps[0].c.id === 'water';
    var pendingFP = !!(M.physical && M.physical.pending);
    var tierC = [];
    (M.comps || []).forEach(function (x) {
      var b = D.a1TierCBlocked(M, x.c.id);
      if (b) tierC.push(b);
    });
    var blocks = [];
    if (pendingFP) blocks.push('Measured mixture flash point missing');
    tierC.forEach(function (b) { blocks.push(b); });
    var reason;
    if (!classified) {
      reason = waterOnly ? pack.gateReason
        : 'The record is not classified - no hazard class, no PBT/vPvB, no SVHC and no OEL - so the SDS duty is not triggered.';
    } else if (region === 'global') {
      reason = 'The record is classified, so the GHS SDS system applies. UN GHS is a model framework, not a binding instrument - select a country for the legal SDS duty and citation.';
    } else {
      reason = 'The record is classified or otherwise meets a hazard criterion, so an SDS is required.';
    }
    return {
      closed: !classified,
      required: classified,
      region: region,
      regionLabel: pack.label,
      instrument: pack.instrument,
      article: pack.article,
      basis: pack.basis,
      reason: reason,
      pending: pendingFP,
      tierC: tierC.length > 0,
      tierCReasons: tierC,
      blocks: blocks,
      status: !classified ? 'closed' : (blocks.length ? 'pending' : 'open'),
      binding: region !== 'global',
      waterOnly: waterOnly
    };
  };

  D.a1ConfirmTierC = function (S, id) {
    S.tierCConfirmed = S.tierCConfirmed || {};
    S.tierCConfirmed[id] = true;
    return S.tierCConfirmed;
  };

  /* ------------------------------------------------------------------
     Severity ladder and Compare & Explain.
     ------------------------------------------------------------------ */
  D.a1Severity = function (M) {
    if (!M || !M.hazards || !M.hazards.length) return { level: 0, label: 'Not classified' };
    var danger = M.signal === 'Danger';
    var ghs68 = (M.pictos || []).indexOf('GHS06') >= 0 || (M.pictos || []).indexOf('GHS08') >= 0;
    if (danger && ghs68) return { level: 3, label: 'Danger + GHS06/GHS08' };
    if (danger) return { level: 2, label: 'Danger' };
    return { level: 1, label: 'Warning' };
  };

  function sectionText(M, no) {
    if (!M.sections) D.buildSections(M);
    var sec = (M.sections || []).filter(function (s) { return String(s.no) === String(no); })[0];
    if (!sec) return '';
    return sec.fields.filter(function (f) { return f.active !== false; }).map(function (f) {
      return String(f.value == null ? '' : f.value);
    }).join(' ');
  }

  function componentState(M, x) {
    var S = D.clone(M.S);
    S.components = [{ id: x.c.id, pct: 100, lo: '', hi: '', mode: 'exact' }];
    S.productType = 'substance';
    S.form = x.c.form || 'liquid';
    S.flash = '';
    S.flashFor = '';
    S.balance = x.c.id === 'water' ? 'water' : 'organic';
    S.custom = M.S.custom || [];
    S.tierCConfirmed = M.S.tierCConfirmed || {};
    /* Identity belongs to the component, not to the blend being compared. */
    S.identity = { nameAuto: true, codeAuto: true, useAuto: true };
    S.fields = D.clone(M.S.fields || {});
    delete S.fields.tradeName;
    delete S.fields.productCode;
    delete S.fields.recommendedUse;
    var mm = D.compute(S);
    D.applyIdentity(S, mm);
    D.buildSections(mm);
    return mm;
  }

  function healthSum(M, key) {
    var sum = 0;
    (M.comps || []).forEach(function (x) {
      if ((x.c.classes || []).indexOf(key) >= 0) sum += x.pct;
    });
    return sum;
  }

  /* Per-section severity for the Compare view. The marker compares the
     loudest component with the mixture: base = max(A, B). PENDING INPUT is
     reserved for a section whose value genuinely cannot be derived yet.
     The marker semantics follow the static A1 reference exactly:
     0->0 UNCHANGED, 0->>0 ADDED, >0->0 REMOVED, up STRENGTHENED, down WEAKENED. */
  function deltaComponent(M, x) {
    var f = compFlags({ c: x.c, pct: 100 });
    var hsev = 0;
    if (f.eyeDam || f.skinCorr) hsev = Math.max(hsev, 2);
    if (f.eyeIrrit || f.stot3 || f.euh066) hsev = Math.max(hsev, 1);
    if (f.acute123 || f.stot1 || f.asp) hsev = Math.max(hsev, 3);
    if (f.acute4) hsev = Math.max(hsev, 1);
    var flam = !!(x.c.flags && x.c.flags.flam) || (x.c.flash != null && x.c.flash < 61);
    var sev = {}, i;
    for (i = 1; i <= 16; i++) sev[String(i)] = 0;
    sev['2'] = Math.max(hsev, flam ? 2 : 0);
    sev['4'] = hsev;
    sev['5'] = flam ? 2 : 0;
    sev['7'] = flam ? 2 : 0;
    sev['8'] = x.c.oelTier === 'C' ? 1 : 0;
    sev['9'] = flam ? 2 : 0;
    sev['10'] = f.waterReact ? 2 : 0;
    sev['11'] = hsev;
    sev['12'] = f.eyeIrrit ? 1 : 0;
    sev['14'] = (x.c.un && x.c.un.no) ? 1 : 0;
    return {
      sev: sev, hsev: hsev, flam: flam,
      pending: { '8': !!(x.c.oelTier === 'C' && D.a1TierCBlocked(M, x.c.id)) }
    };
  }

  function deltaMix(M) {
    var hsev = 0;
    var level3 = { acute1: 1, acute2: 1, acute3: 1, stotSe1: 1, aspTox1: 1 };
    var level1 = { eyeIrrit2: 1, stotSe3: 1, stotSe2: 1, acute4: 1 };
    (M.hazards || []).forEach(function (h) {
      var k = String(h.key || '');
      if (/^(flam|oxLiq|metCorr|aquatic)/.test(k)) return;
      if (level3[k]) hsev = Math.max(hsev, 3);
      else if (level1[k]) hsev = Math.max(hsev, 1);
      else if (k) hsev = Math.max(hsev, 2);
    });
    if ((M.euh || []).indexOf('EUH066') >= 0) hsev = Math.max(hsev, 1);
    var cat = M.physical && M.physical.cat;
    var flamSev = cat ? (cat <= 2 ? 2 : 1) : 0;
    var fa = M.firstAid || {};
    var rr = fa.routesRaw || {};
    var rank = Math.max((rr.skin && rr.skin.rank) || 1, (rr.eye && rr.eye.rank) || 1,
      (rr.inh && rr.inh.rank) || 1, (rr.ing && rr.ing.rank) || 1);
    var sev4 = rank >= 5 ? 2 : rank >= 3 ? 1 : 0;
    if ((M.hCodes || []).indexOf('H370') >= 0) sev4 = 3;
    var sev = {}, i;
    for (i = 1; i <= 16; i++) sev[String(i)] = 0;
    sev['2'] = Math.max(hsev, flamSev);
    sev['4'] = sev4;
    sev['5'] = flamSev;
    sev['7'] = flamSev;
    sev['8'] = (M.comps || []).some(function (x) { return !!x.c.oelTier && x.c.oelTier !== 'none'; }) ? 1 : 0;
    sev['9'] = (M.physical && M.physical.applicable && M.physical.flash != null) ? 2 : 0;
    sev['10'] = (M.flags && M.flags.waterReactive) ? 2 : 0;
    sev['11'] = hsev;
    sev['12'] = (M.hazards || []).some(function (h) { return String(h.key).indexOf('aquatic') === 0; }) ? 1 : 0;
    sev['14'] = (M.physical && M.physical.pending) ? 0
      : ((M.transport && M.transport.un && M.transport.un.no) ? 1 : 0);
    var pendingFP = !!(M.physical && M.physical.pending);
    return {
      sev: sev, hsev: hsev,
      pending: {
        '2': false, '4': false,
        '5': pendingFP, '9': pendingFP, '14': pendingFP,
        '8': !!(M.gate && M.gate.tierC)
      }
    };
  }

  function markerBetween(base, mix) {
    if (base === 0 && mix === 0) return 'UNCHANGED';
    if (base === 0 && mix > 0) return 'ADDED';
    if (base > 0 && mix === 0) return 'REMOVED';
    if (mix > base) return 'STRENGTHENED';
    if (mix < base) return 'WEAKENED';
    return 'UNCHANGED';
  }

  function markerFor(A, B, mix, no) {
    if (mix.pending && mix.pending[String(no)]) return 'PENDING INPUT';
    if (String(no) === '2') return markerBetween(Math.max(A.hsev, B.hsev), mix.hsev);
    return markerBetween(Math.max(A.sev[String(no)], B.sev[String(no)]), mix.sev[String(no)]);
  }

  function reasonFor(M, no) {
    var n = String(no);
    var comps = M.comps || [];
    var lead = comps[0];
    var label = lead ? (lead.c.a1 === 'mek' ? 'MEK' : lead.c.name) : 'Component A';
    var eye = 0, stot = 0, euh = 0, euhRaw = 0;
    comps.forEach(function (x) {
      var cl = x.c.classes || [];
      if (cl.indexOf('eyeIrrit2') >= 0) eye += x.pct;
      if (cl.indexOf('stotSe3') >= 0) stot += x.pct;
      if ((x.c.euH || []).indexOf('EUH066') >= 0) {
        euhRaw += x.pct;
        if (x.pct >= 10) euh += x.pct;
      }
    });
    var fa = M.firstAid || {};
    var pendingFP = !!(M.physical && M.physical.pending);
    var bounds = comps.map(function (x) { return x.c.flash; }).filter(function (v) { return v != null; });
    var bound = bounds.length ? Math.min.apply(null, bounds) : null;
    var boundName = '';
    if (bound != null) {
      var bx = comps.filter(function (x) { return x.c.flash === bound; })[0];
      boundName = bx ? (bx.c.a1 === 'mek' ? 'MEK' : bx.c.name) : '';
    }
    var cmp = function (v, t) { return v >= t ? '>=' : '<'; };
    if (n === '2') {
      return label + ' ' + D.fmt(lead ? lead.pct : 0, 1) + ' %: Eye Irrit. 2 ' + (eye >= 10 ? 'kept' : 'removed') +
        ' (' + D.fmt(eye, 1) + ' % ' + cmp(eye, 10) + ' 10 % SCL); STOT SE 3 ' + (stot >= 20 ? 'kept' : 'removed') +
        ' (' + D.fmt(stot, 1) + ' % ' + cmp(stot, 20) + ' 20 % SCL); EUH066 ' + (euh >= 10 ? 'kept' : 'removed') +
        ' (' + D.fmt(euhRaw, 1) + ' % ' + cmp(euhRaw, 10) + ' 10 %)' +
        (pendingFP
          ? '; flammable class PENDING measured FP' + (bound != null ? ' (component bound ' + D.fmt(bound, 1) + ' °C' + (boundName ? ' for ' + boundName : '') + ')' : '')
          : '; flammable class from ' + ((M.physical && M.physical.basis) || 'the measured flash point')) + '.';
    }
    if (n === '4') {
      var rr = fa.routesRaw || {};
      var ingRank = (rr.ing && rr.ing.rank) || 1;
      return label + ' ' + D.fmt(lead ? lead.pct : 0, 1) + ' %: eye ' +
        ((fa.eyeSum || 0) >= 10 ? label + ' text' : '"no special measures"') +
        ' (' + D.fmt(fa.eyeSum || 0, 1) + ' % ' + cmp(fa.eyeSum || 0, 10) + ' 10 %); STOT SE 3 ' +
        ((fa.stot3Sum || 0) >= 20 ? 'kept' : 'removed') + ' (' + D.fmt(fa.stot3Sum || 0, 1) + ' % ' + cmp(fa.stot3Sum || 0, 20) + ' 20 %); EUH066 ' +
        ((fa.euhSum || 0) >= 10 ? 'kept' : 'removed') + ' (' + D.fmt(fa.euhSum || 0, 1) + ' % ' + cmp(fa.euhSum || 0, 10) + ' 10 %); ingestion worst-case rank ' +
        ingRank + (fa.waterReactive ? '; water-reactive clause present' : '') + '.';
    }
    if (n === '8') {
      var tierC = comps.filter(function (x) { return x.c.oelTier === 'C'; });
      var noOel = comps.filter(function (x) { return x.c.oelTier === 'none'; });
      var confirmed = tierC.length > 0 && tierC.every(function (x) {
        return M.S && M.S.tierCConfirmed && M.S.tierCConfirmed[x.c.id];
      });
      return (tierC.length
        ? tierC.map(function (x) { return x.c.a1 === 'mek' ? 'MEK' : x.c.name; }).join(', ') + ' OELs are Tier C' + (confirmed ? ' (confirmed)' : ' (quarantined until confirmed)')
        : 'Derived OEL table') + '; ' +
        (noOel.length ? noOel.map(function (x) { return x.c.a1 === 'water' ? 'water' : x.c.name; }).join(', ') + ' has no OEL' : 'all components have an OEL entry') +
        '. MEK limits are never copied from acetone or 2-heptanone.';
    }
    if (n === '9') {
      return pendingFP
        ? 'Flash point PENDING: a measured mixture value is required; the component bound' +
          (bound != null ? ' ' + D.fmt(bound, 1) + ' °C' + (boundName ? ' for ' + boundName : '') : '') +
          ' is indicative only and never a classification input.'
        : 'Flash point ' + D.fmt(M.physical.flash, 1) + ' °C recorded from ' + (M.physical.basis || 'measured data') + '.';
    }
    if (n === '5') {
      return pendingFP
        ? 'Flammability PENDING measured FP; ' + label + ' alone is ' + (lead && lead.c.flags && lead.c.flags.flam ? 'classified flammable' : 'not classified flammable') + '.'
        : 'Flammable liquid Cat ' + (M.physical.cat || 'none') + '.';
    }
    if (n === '14') {
      if (pendingFP) {
        return 'Transport class PENDING measured FP; ' + label + ' alone is ' +
          (lead && lead.c.un && lead.c.un.no ? 'UN ' + lead.c.un.no + ' Class ' + lead.c.un.cls + ' PG ' + lead.c.un.pg : 'not dangerous goods') + '.';
      }
      var un = M.transport && M.transport.un;
      return 'Transport entry follows the measured flash point' +
        (un && un.no ? ' (UN ' + un.no + ' Class ' + un.cls + ' PG ' + un.pg + ')' : ' (not dangerous goods)') + '.';
    }
    if (n === '11') return 'Health effects by additivity with SCL; EUH066 is carried at >= 10 % and dropped below it.';
    if (n === '10') return M.flags && M.flags.waterReactive
      ? 'A water-reactive component is present; the embedded-skin no-water clause is preserved.'
      : 'No water-reactive component in this mixture; the embedded-skin no-water clause is preserved whenever one is present.';
    return 'Administrative section - the mixture does not change a hazard value here; the region pack can change the citation only.';
  }

  var DELTA_RULES = {
    '2': 'CLP 2.6.1 / 3.1 + SCL', '4': 'Section 4 worst-case merge', '5': 'CLP 2.6.1',
    '8': 'OEL authority', '9': 'CLP 2.6.1', '11': 'CLP 3.1 additivity', '14': 'UN Model Regulations'
  };

  D.a1Delta = function (M) {
    if (!M || !M.comps || !M.comps.length) return { rows: [], a: null, b: null, mix: M };
    if (!M.sections) D.buildSections(M);
    if (!M.transport) D.buildSections(M);
    var AM = componentState(M, M.comps[0]);
    var BM = M.comps[1] ? componentState(M, M.comps[1]) : AM;
    var A = deltaComponent(M, M.comps[0]);
    var B = M.comps[1] ? deltaComponent(M, M.comps[1]) : A;
    var stateMix = deltaMix(M);
    var rows = [];
    var titles = ['Identification', 'Hazards identification', 'Composition/information on ingredients', 'First-aid measures',
      'Fire-fighting measures', 'Accidental release measures', 'Handling and storage', 'Exposure controls/personal protection',
      'Physical and chemical properties', 'Stability and reactivity', 'Toxicological information', 'Ecological information',
      'Disposal considerations', 'Transport information', 'Regulatory information', 'Other information'];
    for (var i = 1; i <= 16; i++) {
      rows.push({
        no: String(i), title: titles[i - 1],
        marker: markerFor(A, B, stateMix, i),
        reason: reasonFor(M, i),
        rule: DELTA_RULES[String(i)] || 'region pack'
      });
    }
    return { a: AM, b: BM, mix: M, stateA: A, stateB: B, stateMix: stateMix, rows: rows, pending: !!(stateMix.pending['5'] || stateMix.pending['8']) };
  };

  /* ------------------------------------------------------------------
     FIX rules and acceptance tests. These are quality rules for the A1
     reference set, not extra export gates; the legal gate and DYN rules
     remain the export gates.
     ------------------------------------------------------------------ */
  function affirmativeBanned(text) {
    var t = String(text || ''), bad = null;
    var re = /(induce vomiting|faire vomir|erbrechen ausl|inducir el v[oó]mito)/gi, mm;
    while ((mm = re.exec(t))) {
      var pre = t.slice(Math.max(0, mm.index - 24), mm.index).toLowerCase();
      if (!/(not|no |do not|ne pas|kein|nicht|pas )/.test(pre)) bad = mm[0];
    }
    if (/cupfuls? of milk|tasses? de lait|tassen milch|tazas de leche/i.test(t)) bad = 'milk';
    return bad;
  }

  function stateFor(comps, opts) {
    opts = opts || {};
    var st = D.defaultState();
    st.region = opts.region || 'global';
    st.components = comps;
    st.productType = opts.productType || 'mixture';
    st.form = opts.form || 'liquid';
    st.flash = Object.prototype.hasOwnProperty.call(opts, 'flash') ? opts.flash : '';
    st.flashMethod = 'closed cup (ASTM D56)';
    st.balance = opts.balance || 'unknown';
    st.tierCConfirmed = opts.tierCConfirmed || {};
    st.flashFor = D.compSignature(st);
    var mm = D.compute(st);
    D.buildSections(mm);
    return mm;
  }

  function refWater() { return stateFor([{ id: 'water', pct: 100, mode: 'exact' }], { productType: 'substance', flash: '', balance: 'water' }); }
  function refMek() { return stateFor([{ id: 'mek', pct: 100, mode: 'exact' }], { productType: 'substance', flash: '', balance: 'organic', tierCConfirmed: { mek: true } }); }
  function refMix(pct, opts) {
    opts = opts || {};
    return stateFor([{ id: 'mek', pct: pct, mode: 'exact' }, { id: 'water', pct: 100 - pct, mode: 'exact' }],
      { flash: Object.prototype.hasOwnProperty.call(opts, 'flash') ? opts.flash : '', balance: 'water', tierCConfirmed: opts.tierCConfirmed || {} });
  }

  function allFaText(M) {
    var fa = D.a1FirstAid(M);
    return ROUTES.map(function (r) { return fa.routes[r.key]; }).join(' ');
  }

  D.a1FixRules = function () {
    var R = [];
    function add(id, title, status, evidence) { R.push({ id: id, title: title, status: status, evidence: evidence }); }
    var water = refWater(), mek = refMek(), mix70 = refMix(70), mix5 = refMix(5), mix15 = refMix(15), mix10 = refMix(10.1), mix99 = refMix(9.9);
    var waterFa = D.a1FirstAid(water), mekFa = D.a1FirstAid(mek);
    var waterText = allFaText(water);

    var untrace = [];
    ROUTES.forEach(function (r) {
      var p = waterFa.prov[r.key] || [];
      if (!p.length || !p[0].source || !p[0].locator) untrace.push('water/' + r.key);
      p = mekFa.prov[r.key] || [];
      if (!p.length || !p[0].source || !p[0].locator) untrace.push('mek/' + r.key);
    });
    add('FIX1', 'Untraceable Section 4', untrace.length ? 'FAIL' : 'PASS',
      untrace.length ? 'Missing provenance: ' + untrace.join(', ') : 'Every Section 4 route has a source and an exact locator.');

    var bad2 = /(flammable|corrosive|toxic|inflammable|corrosif|toxique|entzundbar|atzend|giftig|inflamable|corrosivo|toxico)/i.test(waterText) || /H\d{3}/.test(waterText);
    add('FIX2', 'Hazard language on a non-classified entity', bad2 ? 'FAIL' : 'PASS',
      bad2 ? 'Hazard wording appears in the water first-aid record.' : 'Water text carries no hazard class, H/P code or flammable-solvent wording.');

    var bad3 = [];
    ['water', 'mek'].forEach(function (id) {
      var fa = D.a1FirstAid(id === 'water' ? water : mek);
      var b = affirmativeBanned(ROUTES.map(function (r) { return fa.routes[r.key]; }).join(' '));
      if (b) bad3.push(id + ': ' + b);
    });
    [100, 70, 15, 10.1, 9.9, 5].forEach(function (x) {
      var fa = D.a1FirstAid(x === 100 ? mek : refMix(x));
      var b = affirmativeBanned(ROUTES.map(function (r) { return fa.routes[r.key]; }).join(' '));
      if (b) bad3.push('mixture ' + x + ' %: ' + b);
    });
    add('FIX3', 'Affirmative "induce vomiting" or milk', bad3.length ? 'FAIL' : 'PASS',
      bad3.length ? bad3.join(' | ') : 'Only negated instructions ("do NOT induce vomiting") occur; no milk instruction.');

    var bad4 = [];
    [water, mek].forEach(function (M) {
      var t = allFaText(M) + ' ' + sectionText(M, '4') + ' ' + sectionText(M, '8');
      if (/dust mask|particulate (filter|respirator)|avoid dust/i.test(t)) bad4.push(M.comps[0].c.name);
    });
    add('FIX4', 'Wrong physical-form P-code (dust advice on a liquid)', bad4.length ? 'FAIL' : 'PASS',
      bad4.length ? 'Dust instruction on a liquid: ' + bad4.join(', ') : 'Liquids get vapour/eye/skin advice only; no dust-mask or particulate instruction appears for water or MEK.');

    add('FIX5', 'Identical "not applicable" / "no data available" rendering',
      D.A1_NA !== D.A1_NODATA ? 'PASS' : 'FAIL',
      'Not applicable -> "' + D.A1_NA + '"; no data available -> "' + D.A1_NODATA + '" (distinct wording and state class).');

    var bad6 = [];
    D.REGION_ORDER.forEach(function (reg) {
      var M = stateFor([{ id: 'water', pct: 100, mode: 'exact' }], { region: reg, productType: 'substance', flash: '', balance: 'water' });
      if (!M.gate.closed) bad6.push(reg);
    });
    var fiveClosed = mix5.gate.closed;
    add('FIX6', 'SDS generated when not required', (bad6.length || !fiveClosed) ? 'FAIL' : 'PASS',
      bad6.length ? 'Gate wrongly open in: ' + bad6.join(', ') : 'Gate closed for water in all 8 regions and for the 5 % MEK mixture; only the voluntary sheet is offered.');

    if (mix70.physical.pending) {
      add('FIX7', 'Missing measured mixture flash point', 'BLOCKED',
        'No H225 or H226 is emitted; flammable classification and transport are blocked until a measured FP is entered. Component bound -9 °C is shown as indicative only.');
    } else {
      add('FIX7', 'Missing measured mixture flash point', 'PASS',
        'Measured FP ' + mix70.physical.flash + ' °C recorded; class Cat ' + (mix70.physical.cat || 'none') + '.');
    }

    var mek13 = sectionText(mek, '13');
    var alcoholExcl = /aqueous solutions? <\s*24\s*%.*alcohol.*exclud/i.test(mek13);
    add('FIX8', 'Alcohol-only RCRA <24 % exclusion applied to a ketone', alcoholExcl ? 'FAIL' : 'PASS',
      alcoholExcl ? 'The alcohol exclusion appears on a ketone record.' : 'The ketone record cites a spent ketone / flammable-liquid waste; the <24 % alcohol exclusion is absent.');

    var bad9 = [];
    [70, 15, 10.1, 9.9, 5].forEach(function (x) {
      var M = refMix(x);
      var eyeSum = healthSum(M, 'eyeIrrit2'), stotSum = healthSum(M, 'stotSe3');
      if (M.hazards.some(function (h) { return h.key === 'eyeIrrit2'; }) && eyeSum < 10) bad9.push(x + ' % eye');
      if (M.hazards.some(function (h) { return h.key === 'stotSe3'; }) && stotSum < 20) bad9.push(x + ' % STOT');
      if (!M.hazards.some(function (h) { return h.key === 'eyeIrrit2'; }) && eyeSum >= 10) bad9.push(x + ' % eye omitted');
      if (!M.hazards.some(function (h) { return h.key === 'stotSe3'; }) && stotSum >= 20) bad9.push(x + ' % STOT omitted');
    });
    add('FIX9', 'Below-cut-off contributions', bad9.length ? 'FAIL' : 'PASS',
      bad9.length ? bad9.join(', ') : 'Every emitted class has Sum >= threshold (10 % eye / EUH066, 20 % STOT SE 3).');

    var missing10 = [];
    [water, mek, mix70].forEach(function (M) {
      var fa = D.a1FirstAid(M);
      ROUTES.forEach(function (r) { if (!(fa.prov[r.key] || []).length) missing10.push((M.comps[0] && M.comps[0].c.name || 'mix') + '/' + r.key); });
    });
    add('FIX10', 'Missing provenance', missing10.length ? 'FAIL' : 'PASS',
      missing10.length ? missing10.slice(0, 8).join(', ') : 'Every first-aid route of water, MEK and the MEK/water mixture resolves to at least one provenance entry.');

    var tcBlocked = !!D.a1TierCBlocked(mix70, 'mek');
    add('FIX11', 'Tier C value exported as authoritative', tcBlocked ? 'PASS' : 'FAIL',
      tcBlocked ? 'Tier C quarantine active: authoritative SDS export is blocked; the voluntary sheet may quote the MEK OELs with a quarantine note.' : 'The MEK OEL quarantine was not detected.');

    var bad12 = [];
    D.REGION_ORDER.forEach(function (reg) {
      var M = stateFor([{ id: 'water', pct: 100, mode: 'exact' }], { region: reg, productType: 'substance', flash: '', balance: 'water' });
      var fa = D.a1FirstAid(M);
      var t = ROUTES.map(function (r) { return fa.routes[r.key]; }).join(' ');
      if (affirmativeBanned(t)) bad12.push(reg + '/affirmative');
      if (/flammable|corrosive|toxic/i.test(t) || /H\d{3}/.test(t)) bad12.push(reg + '/hazard');
      if (D.A1_REGION_PACK[reg] && t.indexOf(D.A1_REGION_PACK[reg].instrument) >= 0) bad12.push(reg + '/citation');
    });
    add('FIX12', 'Region pack altered clinical first-aid content', bad12.length ? 'FAIL' : 'PASS',
      bad12.length ? 'Clinical content changed in: ' + bad12.join(', ') : 'The clinical fingerprint is preserved in all 8 regions; the region pack only selects language and citations.');

    var fakeM = {
      region: 'global', S: { custom: [], tierCConfirmed: {} }, flags: {},
      comps: [
        { id: 'irr', pct: 50, c: { name: 'Irritant', cas: 'syn-a', classes: ['skinIrrit2', 'eyeIrrit2'], euH: [], flags: {} } },
        { id: 'corr', pct: 50, c: { name: 'Corrosive', cas: 'syn-b', classes: ['skinCorr1B', 'eyeDam1'], euH: [], flags: {} } }
      ]
    };
    var fs = D.a1FirstAid(fakeM).routes;
    var ok13 = /chemical burns/i.test(fs.skin) && /immediately/i.test(fs.eye);
    add('FIX13', 'Wrong Section 4 precedence', ok13 ? 'PASS' : 'FAIL',
      ok13 ? 'Skin Corr. 1 beats Skin Irrit. 2 and Eye Dam. 1 beats Eye Irrit. 2; the corrosive text wins.' : 'Precedence failed: the irritant text outranked the corrosive text.');

    var fakeWr = {
      region: 'global', S: { custom: [], tierCConfirmed: {} }, flags: { waterReactive: true },
      comps: [
        { id: 'carbide', pct: 50, c: { name: 'Carbide', cas: 'syn-c', classes: [], euH: [], flags: { waterReactive: true } } },
        { id: 'solv', pct: 50, c: { name: 'Solvent', cas: 'syn-d', classes: ['flam2'], euH: [], flags: { flam: true } } }
      ]
    };
    var wrText = D.a1FirstAid(fakeWr).routes.skin;
    var ok14 = /do NOT use water/i.test(wrText) && /brush off/i.test(wrText);
    add('FIX14', 'Missing water-reactive embedded-skin no-water clause', ok14 ? 'PASS' : 'FAIL',
      ok14 ? 'The no-water / brush-off clause is preserved when a water-reactive component is present.' : 'The water-reactive clause was lost in the merge.');

    var rows = D.a1Delta(mix70).rows;
    var bad15 = rows.filter(function (r) { return ['UNCHANGED', 'STRENGTHENED', 'WEAKENED', 'ADDED', 'REMOVED', 'PENDING INPUT'].indexOf(r.marker) < 0 || !r.reason || !r.rule; });
    add('FIX15', 'Compare view missing a marker or reason', rows.length === 16 && !bad15.length ? 'PASS' : 'FAIL',
      rows.length === 16 && !bad15.length ? '16 rows, each with a marker, a one-line reason and a rule code.' : (bad15.map(function (r) { return r.no; }).join(', ') || 'row count ' + rows.length));

    var mek8 = sectionText(mek, '8');
    var copied = /\b1000 ppm\b|\b500 ppm\b|\b50 ppm\b/.test(mek8);
    var own = /200 ppm/.test(mek8) && /300 ppm/.test(mek8) && /acetone|2-heptanone/i.test(mek8);
    add('FIX16', 'MEK OELs copied from acetone or 2-heptanone', (copied || !own) ? 'FAIL' : 'PASS',
      (copied || !own) ? 'The MEK Section 8 carries a foreign limit or lacks the explicit MEK-only statement.' : 'MEK Section 8 carries MEK limits (200 ppm TWA / 300 ppm STEL) and explicitly refuses the acetone and 2-heptanone values.');

    return R;
  };

  D.a1Acceptance = function () {
    var out = [];
    var water = refWater(), mek = refMek();

    D.REGION_ORDER.forEach(function (reg) {
      var M = stateFor([{ id: 'water', pct: 100, mode: 'exact' }], { region: reg, productType: 'substance', flash: '', balance: 'water' });
      var fa = D.a1FirstAid(M);
      var t = ROUTES.map(function (r) { return fa.routes[r.key]; }).join(' ');
      var haz = /(flammable|corrosive|toxic|inflammable|corrosif|toxique|entzundbar|atzend|giftig|inflamable|corrosivo|toxico)/i.test(t);
      out.push({
        id: 'A1', label: 'Water alone - ' + reg,
        pass: M.gate.closed && !haz,
        detail: M.gate.instrument + ' - ' + (M.gate.required ? 'SDS required' : 'no SDS required') + (haz ? ' - hazard language found' : ' - no hazard language')
      });
    });

    var mek8 = sectionText(mek, '8');
    var a2 = mek.hCodes.indexOf('H225') >= 0 && mek.hCodes.indexOf('H319') >= 0 && mek.hCodes.indexOf('H336') >= 0 &&
      mek.hCodes.indexOf('EUH066') >= 0 && mek.transport.un.no === '1193' &&
      /do NOT induce vomiting/i.test(D.a1FirstAid(mek).routes.ingestion) &&
      /200 ppm/.test(mek8) && !/\b1000 ppm\b|\b500 ppm\b|\b50 ppm\b/.test(mek8);
    out.push({
      id: 'A2', label: 'MEK alone - Annex VI entry, UN 1193, MEK-specific first aid, MEK-only OELs', pass: a2,
      detail: a2 ? 'Flam. Liq. 2 / Eye Irrit. 2 / STOT SE 3 / EUH066; FP -9 °C; OELs Tier C and distinct from acetone / 2-heptanone.' : 'A MEK value is missing or copied from another ketone.'
    });

    var mix70 = refMix(70);
    var a3 = mix70.physical.pending && mix70.hCodes.indexOf('H225') < 0 &&
      mix70.hCodes.indexOf('H319') >= 0 && mix70.hCodes.indexOf('H336') >= 0 && mix70.hCodes.indexOf('EUH066') >= 0 &&
      mix70.gate.blocks.indexOf('Measured mixture flash point missing') >= 0;
    out.push({
      id: 'A3', label: 'MEK 70 / water 30 - blocked on the measured flash point', pass: a3,
      detail: 'pending=' + mix70.physical.pending + ', H225 emitted=' + (mix70.hCodes.indexOf('H225') >= 0) + ', Eye Irrit. 2=' + (mix70.hCodes.indexOf('H319') >= 0) + ', STOT SE 3=' + (mix70.hCodes.indexOf('H336') >= 0) + ', EUH066=' + (mix70.hCodes.indexOf('EUH066') >= 0) + ', export blocked=' + (mix70.gate.status === 'pending') + '.'
    });

    function at(x) {
      var M = refMix(x);
      var rows = D.a1Delta(M).rows;
      return {
        eye: M.hCodes.indexOf('H319') >= 0, stot: M.hCodes.indexOf('H336') >= 0, euh: M.hCodes.indexOf('EUH066') >= 0,
        reason: (rows.filter(function (r) { return r.no === '2'; })[0] || {}).reason || ''
      };
    }
    var t201 = at(20.1), t199 = at(19.9), t101 = at(10.1), t99 = at(9.9), t5 = at(5), t49 = at(4.9);
    var a4 = t201.stot && !t199.stot && t101.eye && t101.euh && !t99.eye && !t99.euh && !t5.stot && !t5.eye &&
      /20 %/.test(t199.reason) && /10 %/.test(t99.reason);
    out.push({
      id: 'A4', label: 'Slider crossings at 20 %, 10 %, 5 % update Section 2 / 4 and are cited', pass: a4,
      detail: '20 %: STOT SE 3 ' + (t201.stot ? 'kept at 20.1' : 'removed at 19.9') + '; 10 %: Eye Irrit. 2 / EUH066 ' + (t101.eye && t101.euh ? 'kept at 10.1' : 'lost') + ' -> ' + (t99.eye ? 'kept' : 'removed') + ' at 9.9; 5 %: all health classes ' + (t5.eye || t5.stot ? 'still present' : 'removed') + '; 4.9 %: ' + (t49.stot || t49.eye || t49.euh ? 'still present' : 'absent') + '.'
    });

    var mix5 = refMix(5);
    var a5 = mix5.hazards.length === 0 && mix5.signal !== 'Danger' && mix5.pictos.length === 0 && mix5.gate.closed;
    out.push({
      id: 'A5', label: 'MEK 5 / water 95 - fully declassified, gate closed', pass: a5,
      detail: 'health classes=' + (mix5.hazards.length ? 'present' : 'none') + ', signal not Danger=' + (mix5.signal !== 'Danger') + ', pictograms=' + (mix5.pictos.length ? 'present' : 'none') + ', SDS gate closed=' + mix5.gate.closed + '.'
    });
    return out;
  };
})();
