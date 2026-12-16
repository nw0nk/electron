/* Dynamic SDS engine — PART 5 THE VALIDITY GATE.
   A composition is not authored until it has passed five independent gates:
   A reactive chemistry, B physical compatibility, C storage/packaging,
   D mandatory data and legal restrictions, E composition/accounting.

   The chemistry check is a fixed reactive-group x reactive-group rule matrix
   (R01-R26). There is no component-pair enumeration table: adding a new
   component can only select groups that are already in this matrix. */
(function () {
  'use strict';
  var D = window.SDSD = window.SDSD || {};

  var VERSION = 'VG-2026.1';

  /* ------------------------------------------------------------------
     Reactive-group taxonomy. Codes are stable and are the only keys the
     rule matrix understands.
     ------------------------------------------------------------------ */
  var GROUPS = [
    { code: 'G-ACID-STRONG', label: 'Strong acid', short: 'SA', desc: 'Mineral acid or a strong organic acid that dissociates fully in water.' },
    { code: 'G-ACID-WEAK', label: 'Weak acid', short: 'WA', desc: 'Partially dissociated acid; still liberates gas from cyanide, sulfide or hypochlorite.' },
    { code: 'G-BASE-STRONG', label: 'Strong base / alkali', short: 'SB', desc: 'Alkali hydroxide or equivalent strong base.' },
    { code: 'G-AMINE', label: 'Amine / nitrogen base', short: 'AM', desc: 'Amine, melamine or other nitrogen base; reacts with isocyanates and hypochlorite.' },
    { code: 'G-OX-STRONG', label: 'Strong oxidiser', short: 'OXS', desc: 'Peroxide, permanganate, chlorate or equivalent strong oxidiser.' },
    { code: 'G-OX-MOD', label: 'Moderate oxidiser', short: 'OXM', desc: 'Nitrate or a moderate oxidiser that can feed a fire.' },
    { code: 'G-PEROXIDE', label: 'Organic peroxide / peroxide former', short: 'PO', desc: 'Peroxide or a component that forms peroxides on storage.' },
    { code: 'G-HYPOCHLORITE', label: 'Hypochlorite / bleach', short: 'HC', desc: 'Hypochlorite salt or bleach solution.' },
    { code: 'G-CYANIDE', label: 'Cyanide', short: 'CN', desc: 'Cyanide salt or HCN source.' },
    { code: 'G-SULFIDE', label: 'Sulfide', short: 'SU', desc: 'Sulfide salt or H2S source.' },
    { code: 'G-WATER-REACTIVE', label: 'Water-reactive', short: 'WR', desc: 'Reacts with water to release heat, gas or an explosive atmosphere.' },
    { code: 'G-KETONE', label: 'Ketone', short: 'KE', desc: 'Acetone, MEK or another ketone.' },
    { code: 'G-ALDEHYDE', label: 'Aldehyde', short: 'AL', desc: 'Aldehyde; readily oxidised.' },
    { code: 'G-ALCOHOL', label: 'Alcohol', short: 'OH', desc: 'Alcohol; fuel for oxidisers and a peroxide former in some cases.' },
    { code: 'G-MONOMER', label: 'Polymerisable monomer', short: 'MO', desc: 'Acrylate, styrene or another unsaturated monomer.' },
    { code: 'G-ORGANIC-FUEL', label: 'Organic fuel / solvent', short: 'OF', desc: 'Combustible organic material not covered by a more specific group.' },
    { code: 'G-REDUCING', label: 'Reducing agent', short: 'RE', desc: 'Reducing agent; reacts with oxidisers.' },
    { code: 'G-ISOCYANATE', label: 'Isocyanate', short: 'ISO', desc: 'Isocyanate; reacts with water, alcohols and amines.' },
    { code: 'G-ANHYDRIDE', label: 'Acid anhydride / acid chloride', short: 'AN', desc: 'Hydrolyses to acid and reacts exothermically with water and bases.' },
    { code: 'G-METAL-POWDER', label: 'Metal powder', short: 'MP', desc: 'Finely divided metal; hydrogen evolution with alkali or acid.' },
    { code: 'G-PHENOL', label: 'Phenol / substituted phenol', short: 'PH', desc: 'Phenolic compound; incompatible with strong oxidisers.' },
    { code: 'G-ETHER', label: 'Ether', short: 'ET', desc: 'Ether; peroxide former and fuel.' },
    { code: 'G-WATER', label: 'Water carrier', short: 'H2O', desc: 'Water present as carrier; reacts with water-reactive and isocyanate groups.' }
  ];
  var GROUP_MAP = {};
  GROUPS.forEach(function (g) { GROUP_MAP[g.code] = g; });
  D.GATE_GROUPS = GROUPS;
  D.GATE_GROUP_MAP = GROUP_MAP;

  /* Legacy short group names used by the earlier blend check and by old
     saved custom components. They are normalised, never fed to the matrix. */
  var LEGACY = {
    acid: 'G-ACID-STRONG',
    base: 'G-BASE-STRONG',
    alkali: 'G-BASE-STRONG',
    oxidiser: 'G-OX-MOD',
    oxidizer: 'G-OX-MOD',
    /* The old taxonomy used "peroxide" for hydrogen peroxide / a strong
       oxidiser. Map it to the strong-oxidiser group so saved custom records
       keep the old acid/organic/base checks instead of becoming unassessed. */
    peroxide: 'G-OX-STRONG',
    hypochlorite: 'G-HYPOCHLORITE',
    bleach: 'G-HYPOCHLORITE',
    cyanide: 'G-CYANIDE',
    sulfide: 'G-SULFIDE',
    sulphide: 'G-SULFIDE',
    waterreactive: 'G-WATER-REACTIVE',
    water: 'G-WATER',
    ketone: 'G-KETONE',
    aldehyde: 'G-ALDEHYDE',
    alcohol: 'G-ALCOHOL',
    monomer: 'G-MONOMER',
    organic: 'G-ORGANIC-FUEL',
    reducing: 'G-REDUCING',
    isocyanate: 'G-ISOCYANATE',
    anhydride: 'G-ANHYDRIDE',
    metal: 'G-METAL-POWDER',
    phenol: 'G-PHENOL',
    ether: 'G-ETHER',
    amine: 'G-AMINE'
  };
  function normalizeCode(code) {
    var raw = String(code == null ? '' : code).trim();
    if (!raw) return '';
    if (GROUP_MAP[raw]) return raw;
    var key = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (LEGACY[key]) return LEGACY[key];
    /* tolerate the exact code in a different case */
    var hit = GROUPS.filter(function (g) { return g.code.toLowerCase() === raw.toLowerCase(); })[0];
    return hit ? hit.code : '';
  }
  D.gateNormalizeGroup = normalizeCode;

  D.gateGroupsFor = function (c) {
    if (!c) return [];
    var source = (c.groups && c.groups.length) ? c.groups : (c.reactive || []);
    var out = [];
    (source || []).forEach(function (g) {
      var code = normalizeCode(g);
      if (code && out.indexOf(code) < 0) out.push(code);
    });
    return out;
  };
  /* A declared group, an explicit inert declaration, or a known group list
     makes the chemistry decidable. An old custom record with an empty group
     list and no groupsKnown flag is still unknown, never inert. */
  D.gateGroupsKnown = function (c) {
    if (!c) return false;
    if (c.inert) return true;
    if (c.groupsKnown === true) return true;
    if (c.groupsKnown === false) return false;
    return D.gateGroupsFor(c).length > 0;
  };

  /* ------------------------------------------------------------------
     The fixed rule matrix. R01-R26 are the complete corpus. b may be an
     array where the same hazard applies to several groups (R25).
     ------------------------------------------------------------------ */
  var RULES = [
    { id: 'R01', a: 'G-ACID-STRONG', b: 'G-BASE-STRONG', verdict: 'conditional', title: 'Strong acid with strong base', effect: 'Neutralisation releases heat. Concentrated streams can boil, splash or pressurise a closed vessel.', protocol: 'Add slowly with cooling and agitation; use a vented vessel; record the neutralisation procedure and temperature limit.', standard: 'Dilute, cooled, slow addition; not a standard blend at concentrated strength.', basis: 'Acid-base neutralisation enthalpy.' },
    { id: 'R02', a: 'G-ACID-STRONG', b: 'G-CYANIDE', verdict: 'blocked', title: 'Strong acid with cyanide', effect: 'Releases hydrogen cyanide (HCN), a highly toxic gas. Fatal at low concentrations.', protocol: 'Never acidify cyanide-bearing streams. Use alkaline handling, closed systems and HCN detection.', standard: 'No acid/cyanide contact at any concentration.', basis: 'Cyanide salt + acid releases HCN.' },
    { id: 'R03', a: 'G-ACID-STRONG', b: 'G-SULFIDE', verdict: 'blocked', title: 'Strong acid with sulfide', effect: 'Releases hydrogen sulfide (H2S), a toxic and flammable gas that deadens the sense of smell.', protocol: 'Never acidify sulfide-bearing streams. Use closed systems, H2S detection and supplied-air respiratory protection.', standard: 'No acid/sulfide contact.', basis: 'Sulfide + acid releases H2S.' },
    { id: 'R04', a: 'G-ACID-STRONG', b: 'G-HYPOCHLORITE', verdict: 'blocked', title: 'Strong acid with hypochlorite', effect: 'Releases chlorine gas immediately. Even a descaler plus bleach can be fatal in a confined space.', protocol: 'Never mix. Use a closed dosing system with chlorine detection and forced ventilation if contact is unavoidable.', standard: 'No acid/hypochlorite contact at any concentration.', basis: 'Hypochlorite + acid releases Cl2.' },
    { id: 'R05', a: 'G-ACID-STRONG', b: 'G-WATER-REACTIVE', verdict: 'blocked', title: 'Strong acid with a water-reactive component', effect: 'The water-reactive component can generate flammable gas or heat, and the acid can accelerate it.', protocol: 'Keep the components segregated. Use a dry, closed process with gas detection and a written HAZOP.', standard: 'No contact between acid and a water-reactive material.', basis: 'Water-reactive material plus acid.' },
    { id: 'R06', a: 'G-ACID-STRONG', b: 'G-ANHYDRIDE', verdict: 'conditional', title: 'Strong acid with an acid anhydride', effect: 'Hydrolysis and a strongly exothermic reaction; corrosive vapour can be released.', protocol: 'Use a closed, vented reactor with scrubbing, slow addition and temperature control; record the procedure.', standard: 'Possible only with engineered addition and scrubbing.', basis: 'Anhydride hydrolysis and exotherm.' },
    { id: 'R07', a: 'G-ACID-STRONG', b: 'G-ISOCYANATE', verdict: 'conditional', title: 'Strong acid with an isocyanate', effect: 'Reaction releases carbon dioxide and heat; a closed container can pressurise.', protocol: 'Use a vented, temperature-controlled reactor with gas detection and a written procedure.', standard: 'Possible only with venting and temperature control.', basis: 'Isocyanate reaction with acid / moisture.' },
    { id: 'R08', a: 'G-ACID-WEAK', b: 'G-CYANIDE', verdict: 'blocked', title: 'Weak acid with cyanide', effect: 'Even a weak acid can liberate hydrogen cyanide from a cyanide salt.', protocol: 'Never acidify cyanide-bearing streams. Use alkaline handling and HCN detection.', standard: 'No acid/cyanide contact.', basis: 'Cyanide salt + acid releases HCN.' },
    { id: 'R09', a: 'G-ACID-WEAK', b: 'G-SULFIDE', verdict: 'blocked', title: 'Weak acid with sulfide', effect: 'Liberates hydrogen sulfide, a toxic and flammable gas.', protocol: 'Never acidify sulfide-bearing streams. Use closed systems and H2S detection.', standard: 'No acid/sulfide contact.', basis: 'Sulfide + acid releases H2S.' },
    { id: 'R10', a: 'G-ACID-WEAK', b: 'G-HYPOCHLORITE', verdict: 'blocked', title: 'Weak acid with hypochlorite', effect: 'Releases chlorine gas; the reaction is fast even with a household acid.', protocol: 'Never mix. Use closed dosing with chlorine detection.', standard: 'No acid/hypochlorite contact at any concentration.', basis: 'Hypochlorite + acid releases Cl2.' },
    { id: 'R11', a: 'G-BASE-STRONG', b: 'G-OX-STRONG', verdict: 'conditional', title: 'Strong base with strong oxidiser', effect: 'Exothermic decomposition of the oxidiser with oxygen evolution; heat can pressurise a closed container.', protocol: 'Use a vented, temperature-controlled reactor; add the oxidiser slowly; monitor temperature and oxygen; keep a written procedure.', standard: 'Possible below the decomposition threshold with cooling and venting.', basis: 'Hydrogen peroxide / oxidiser decomposition is base-catalysed.' },
    { id: 'R12', a: 'G-BASE-STRONG', b: 'G-ACID-WEAK', verdict: 'conditional', title: 'Strong base with weak acid', effect: 'Neutralisation releases heat and can cause splashing or pressurisation.', protocol: 'Add slowly with cooling and agitation; use a vented vessel and record the temperature limit.', standard: 'Dilute, cooled, slow addition.', basis: 'Acid-base neutralisation enthalpy.' },
    { id: 'R13', a: 'G-BASE-STRONG', b: 'G-METAL-POWDER', verdict: 'blocked', title: 'Strong base with metal powder', effect: 'Hydrogen evolution and heat; a flammable gas atmosphere can form in a closed vessel.', protocol: 'Do not blend. Keep metal powder dry and segregated; use inert handling and gas detection if contact is unavoidable.', standard: 'No alkali/metal-powder contact.', basis: 'Metal + alkali releases hydrogen.' },
    { id: 'R14', a: 'G-BASE-STRONG', b: 'G-ISOCYANATE', verdict: 'conditional', title: 'Strong base with an isocyanate', effect: 'Reaction releases carbon dioxide and heat; a closed container can pressurise.', protocol: 'Use a vented, temperature-controlled reactor with gas detection and a written procedure.', standard: 'Possible only with venting and temperature control.', basis: 'Isocyanate reaction with base / moisture.' },
    { id: 'R15', a: 'G-OX-STRONG', b: 'G-KETONE', verdict: 'blocked', title: 'Strong oxidiser with a ketone', effect: 'Explosion risk from organic peroxide formation. Ketones are classic examples.', protocol: 'Do not blend. Use a dedicated reactor with temperature control, peroxide testing and a written HAZOP if the process is unavoidable.', standard: 'No strong oxidiser with a ketone.', basis: 'Organic peroxide formation; oxidiser decomposition.' },
    { id: 'R16', a: 'G-OX-STRONG', b: 'G-ALCOHOL', verdict: 'blocked', title: 'Strong oxidiser with an alcohol', effect: 'Explosion risk from organic peroxide formation and rapid oxidiser decomposition.', protocol: 'Do not blend. If the process is unavoidable, use a dedicated reactor with temperature control, peroxide testing and a written HAZOP.', standard: 'No strong oxidiser with an alcohol.', basis: 'Organic peroxide formation; oxidiser decomposition.' },
    { id: 'R17', a: 'G-OX-STRONG', b: 'G-ALDEHYDE', verdict: 'blocked', title: 'Strong oxidiser with an aldehyde', effect: 'The aldehyde is readily oxidised; the reaction can run away and release heat and gas.', protocol: 'Do not blend. Use a dedicated, cooled reactor with gas detection and a written HAZOP.', standard: 'No strong oxidiser with an aldehyde.', basis: 'Aldehyde oxidation is strongly exothermic.' },
    { id: 'R18', a: 'G-OX-STRONG', b: 'G-ORGANIC-FUEL', verdict: 'blocked', title: 'Strong oxidiser with organic fuel', effect: 'Fire or explosion risk. Oxidisers can intensify a fire and re-ignite after extinction.', protocol: 'Do not blend. Keep oxidisers segregated from fuels; if contact is required, use a dedicated facility with inerting, grounding and explosion protection.', standard: 'No strong oxidiser with organic fuel.', basis: 'Oxidiser + combustible organic.' },
    { id: 'R19', a: 'G-OX-STRONG', b: 'G-MONOMER', verdict: 'blocked', title: 'Strong oxidiser with a polymerisable monomer', effect: 'Oxidation and uncontrolled polymerisation can release heat and gas; a closed vessel can rupture.', protocol: 'Do not blend. Keep the monomer inhibited, temperature-monitored and segregated from oxidisers.', standard: 'No strong oxidiser with a monomer.', basis: 'Oxidation plus polymerisation hazard.' },
    { id: 'R20', a: 'G-OX-STRONG', b: 'G-AMINE', verdict: 'conditional', title: 'Strong oxidiser with an amine', effect: 'Exothermic oxidation; the mixture can heat, vent or decompose.', protocol: 'Use a cooled, vented reactor; add the oxidiser slowly; monitor temperature and gas; record the procedure.', standard: 'Possible only with cooling, venting and monitoring.', basis: 'Amine oxidation is exothermic.' },
    { id: 'R21', a: 'G-OX-MOD', b: 'G-ORGANIC-FUEL', verdict: 'blocked', title: 'Moderate oxidiser with organic fuel', effect: 'Fire or explosion risk. Ammonium nitrate with an organic solvent is a classic example.', protocol: 'Do not blend. Keep oxidisers segregated from fuels; use a dedicated facility with inerting, grounding and explosion protection if contact is required.', standard: 'No moderate oxidiser with organic fuel.', basis: 'Oxidiser + combustible organic.' },
    { id: 'R22', a: 'G-OX-MOD', b: 'G-REDUCING', verdict: 'blocked', title: 'Moderate oxidiser with a reducing agent', effect: 'A fast redox reaction can release heat, gas or an explosive atmosphere.', protocol: 'Do not blend. Segregate the components and use a written HAZOP if contact is unavoidable.', standard: 'No oxidiser/reducing-agent contact.', basis: 'Redox reaction enthalpy.' },
    { id: 'R23', a: 'G-WATER-REACTIVE', b: 'G-WATER', verdict: 'blocked', title: 'Water-reactive component with water', effect: 'Violent reaction, flammable gas release or heat. Water must not be present in the blend or used for spill control.', protocol: 'Keep water out of the process and the spill kit. Use dry media and closed handling; record the water-free procedure.', standard: 'No water contact with a water-reactive component.', basis: 'Water-reactive material + water.' },
    { id: 'R24', a: 'G-HYPOCHLORITE', b: 'G-AMINE', verdict: 'blocked', title: 'Hypochlorite with an amine', effect: 'Can form chloramines, a toxic gas, and the reaction can run away.', protocol: 'Never mix. Use closed dosing with gas detection and forced ventilation if contact is unavoidable.', standard: 'No hypochlorite/amine contact.', basis: 'Chloramine formation.' },
    { id: 'R25', a: 'G-ISOCYANATE', b: ['G-WATER', 'G-ALCOHOL', 'G-AMINE'], verdict: 'blocked', title: 'Isocyanate with water, alcohol or amine', effect: 'Reaction releases carbon dioxide and heat; a closed container can pressurise and rupture.', protocol: 'Do not blend. Keep the isocyanate dry and segregated; use a vented, temperature-controlled process with gas detection.', standard: 'No isocyanate contact with water, alcohol or amine.', basis: 'Isocyanate + active hydrogen releases CO2.' },
    { id: 'R26', a: 'G-OX-STRONG', b: 'G-ACID-STRONG', verdict: 'blocked', title: 'Strong oxidiser with strong acid', effect: 'Acid catalyses oxidiser decomposition. With hydrogen peroxide and hydrochloric acid this can release chlorine; with sulfuric acid it releases oxygen and heat.', protocol: 'Do not blend. Use a dedicated acid-resistant closed reactor, gas scrubbing, chlorine detection and a written HAZOP if the process is unavoidable.', standard: 'No strong oxidiser contact with strong acid.', basis: 'Oxidiser/peroxide decomposition is acid-catalysed; HCl + H2O2 can form chlorine.' }
  ];
  D.GATE_RULES = RULES;

  /* ------------------------------------------------------------------
     PART 6 STEP 1 — self-hazard screening for single-substance products.
     A substance has no pairs, so Gate A screens the single component
     against these rules instead. They are deliberately NOT part of
     GATE_RULES: the pair matrix stays the fixed 26-rule corpus
     (VG4 / VG-A12), and these rules ride along in gateMatrix().selfRules.
     Every finding still carries ruleId, basis and standard like a matrix
     finding, so VG5 passes.
     ------------------------------------------------------------------ */
  var SELF_RULES = [
    { id: 'S01', code: 'A-SELF-PEROXIDE', verdict: 'conditional', title: 'Peroxide former — date-marking and peroxide testing required', effect: 'The substance can form explosive peroxides on storage, especially when old, opened, light-exposed or evaporated to residue.', protocol: 'Date-mark every container on opening; operate a peroxide-testing regime with recorded results; rotate stock; never evaporate to dryness; donate peroxide-tested material only within its test life.', standard: 'Peroxide-former management: date-marking plus a periodic peroxide-test regime.', basis: 'Peroxide-forming group (G-PEROXIDE / G-ETHER) or a component flagged peroxidisable (e.g. isopropyl alcohol).' },
    { id: 'S02', code: 'A-SELF-POLYMER', verdict: 'undetermined', title: 'Polymerisable monomer with no inhibitor declared', effect: 'An uninhibited monomer can polymerise exothermically in storage, particularly if warm, light-exposed or contaminated; a closed container can rupture.', protocol: 'Declare the inhibitor type and concentration, or record why none is present and how runaway polymerisation is prevented (temperature monitoring, stock rotation, inhibitor addition procedure).', standard: 'Undetermined until an inhibitor/stabiliser declaration exists.', basis: 'G-MONOMER without a stabiliser/inhibitor declaration.' },
    { id: 'S03', code: 'A-SELF-POLYMER-OK', verdict: 'conditional', title: 'Inhibited monomer — oxygen availability and temperature control required', effect: 'Many inhibitor systems (e.g. MEHQ) require dissolved oxygen to remain effective and deactivate quickly above their clearance temperature; loss of inhibitor allows uncontrolled polymerisation.', protocol: 'Maintain the specified inhibitor level; do not blanket with inert gas where the inhibitor needs oxygen; monitor storage temperature; observe shelf life.', standard: 'Possible with oxygen availability, temperature monitoring and shelf-life control.', basis: 'G-MONOMER with a declared inhibitor/stabiliser.' },
    { id: 'S04', code: 'A-SELF-DECOMP', verdict: 'conditional', title: 'Thermally unstable — temperature control and venting required', effect: 'The substance decomposes below 150 °C (or is hydrogen peroxide): heat accumulation can trigger self-accelerating decomposition with gas evolution and container pressurisation.', protocol: 'Control storage temperature within the declared band; keep containers vented where decomposition can generate pressure; provide emergency relief and contamination control.', standard: 'Possible with temperature control and venting; SADT limits observed.', basis: 'Component decomposition point below 150 °C, or hydrogen peroxide.' },
    { id: 'S05', code: 'A-SELF-WATERREACT', verdict: 'conditional', title: 'Reacts with moisture — exclusion required', effect: 'Contact with water or atmospheric humidity releases heat and/or gas; a closed container can pressurise and the material can ignite.', protocol: 'Exclude moisture: dry, sealed, inerted storage; desiccated handling; water-free cleaning agents; segregated spill response.', standard: 'Possible only with documented moisture exclusion.', basis: 'G-WATER-REACTIVE, G-ISOCYANATE or G-ANHYDRIDE group.' }
  ];
  D.GATE_SELF_RULES = SELF_RULES;
  var SELF_BY_ID = {};
  SELF_RULES.forEach(function (r) { SELF_BY_ID[r.id] = r; });
  D.gateSelfRule = function (id) { return SELF_BY_ID[id] || null; };

  /* Self-hazard screening for one component row. Mirrors the shape of a
     matrix finding (ruleId / basis / standard) so downstream validation and
     §10 propagation treat it identically. */
  D.gateSelfFindings = function (S, x) {
    var out = [];
    if (!x || !x.c) return out;
    var c = x.c;
    var groups = D.gateGroupsFor(c);
    function has(g) { return groups.indexOf(g) >= 0; }
    function push(rule) {
      out.push({
        gate: 'A', ruleId: rule.id, code: rule.code, verdict: rule.verdict,
        title: rule.title, effect: rule.effect, protocol: rule.protocol,
        standard: rule.standard, basis: rule.basis,
        a: c.name, b: c.name, aId: c.id, bId: c.id, self: true,
        aPct: x.pct, bPct: null,
        groupA: groups[0] || '', groupB: '',
        threshold: 'single substance at ' + D.fmt(x.pct, 2) + ' %',
        severity: rule.verdict === 'blocked' ? 'prohibited' : (rule.verdict === 'undetermined' ? 'unknown' : 'conditional')
      });
    }
    if (has('G-PEROXIDE') || has('G-ETHER') || !!(c.flags && c.flags.peroxideFormer)) push(SELF_BY_ID.S01);
    if (has('G-MONOMER')) {
      var inhibited = (c.stabilisers || []).length > 0 ||
        !!(c.flags && c.flags.inhibitor) ||
        String((S && S.inhibitor) || 'none') !== 'none';
      push(inhibited ? SELF_BY_ID.S03 : SELF_BY_ID.S02);
    }
    if ((c.decomp != null && c.decomp < 150) || c.special === 'h2o2') push(SELF_BY_ID.S04);
    if (has('G-WATER-REACTIVE') || has('G-ISOCYANATE') || has('G-ANHYDRIDE')) push(SELF_BY_ID.S05);
    return out;
  };

  var RULE_BY_ID = {};
  RULES.forEach(function (r) { RULE_BY_ID[r.id] = r; });

  function ruleMatchesDirection(r, a, b) {
    var bs = Array.isArray(r.b) ? r.b : [r.b];
    return a === r.a && bs.indexOf(b) >= 0;
  }
  function rulesForGroups(a, b) {
    if (!a || !b || a === b) return [];
    return RULES.filter(function (r) {
      return ruleMatchesDirection(r, a, b) || ruleMatchesDirection(r, b, a);
    });
  }
  function matrixRule(a, b) {
    var list = rulesForGroups(a, b);
    return list.length ? list[0] : null;
  }
  D.gateRulesForGroups = rulesForGroups;

  D.gateMatrix = function () {
    var cells = {};
    GROUPS.forEach(function (ga) {
      GROUPS.forEach(function (gb) {
        if (ga.code === gb.code) return;
        var r = matrixRule(ga.code, gb.code);
        cells[ga.code + '|' + gb.code] = r ? r.id : null;
      });
    });
    return { version: VERSION, groups: GROUPS.slice(), rules: RULES.slice(), cells: cells, ruleCount: RULES.length, selfRules: SELF_RULES.slice() };
  };

  /* ------------------------------------------------------------------
     Gate A — reactive chemistry. One finding per rule and component pair.
     ------------------------------------------------------------------ */
  function threshold(r) { return r.min == null ? 0.1 : r.min; }
  function finding(rule, a, b, aPct, bPct) {
    var t = threshold(rule);
    return {
      gate: 'A', ruleId: rule.id, verdict: rule.verdict,
      title: rule.title, effect: rule.effect, protocol: rule.protocol,
      standard: rule.standard, basis: rule.basis,
      a: a.c.name, b: b.c.name, aId: a.c.id, bId: b.c.id,
      aPct: aPct, bPct: bPct, groupA: rule.a, groupB: rule.b,
      threshold: 'both groups present at ≥ ' + t + ' %',
      severity: rule.verdict === 'blocked' ? 'prohibited' : 'conditional'
    };
  }

  D.gateGroupFindings = function (comps) {
    var out = [], seen = {};
    comps = comps || [];
    for (var i = 0; i < comps.length; i++) {
      for (var j = i + 1; j < comps.length; j++) {
        var x = comps[i], y = comps[j];
        var gx = D.gateGroupsFor(x.c), gy = D.gateGroupsFor(y.c);
        if (!gx.length || !gy.length) continue;
        for (var a = 0; a < gx.length; a++) {
          for (var b = 0; b < gy.length; b++) {
            rulesForGroups(gx[a], gy[b]).forEach(function (r) {
              var variants = [];
              var xGroups = D.gateGroupsFor(x.c), yGroups = D.gateGroupsFor(y.c);
              if (xGroups.indexOf(r.a) >= 0 && (Array.isArray(r.b) ? r.b : [r.b]).some(function (g) { return yGroups.indexOf(g) >= 0; })) variants.push([x, y]);
              if (yGroups.indexOf(r.a) >= 0 && (Array.isArray(r.b) ? r.b : [r.b]).some(function (g) { return xGroups.indexOf(g) >= 0; })) variants.push([y, x]);
              variants.forEach(function (v) {
                var aa = v[0], bb = v[1];
                var key = r.id + '|' + [aa.c.id, bb.c.id].sort().join('|');
                if (seen[key]) return;
                seen[key] = 1;
                var ap = Number(aa.pct) || 0, bp = Number(bb.pct) || 0;
                if (ap >= threshold(r) && bp >= threshold(r)) out.push(finding(r, aa, bb, ap, bp));
              });
            });
          }
        }
      }
    }
    return out;
  };

  /* ------------------------------------------------------------------
     Component physical metadata. Custom records inherit defaults; a
     missing value is 'unknown', never 'compatible'.
     ------------------------------------------------------------------ */
  function meta(c, key, fallback) {
    if (!c) return fallback;
    var v = c[key];
    return (v == null || v === '') ? fallback : v;
  }
  function phase(c) {
    var f = String(meta(c, 'form', 'liquid')).toLowerCase();
    if (f === 'solid' || f === 'powder') return 'solid';
    if (f === 'gas') return 'gas';
    return 'liquid';
  }
  function density(c) {
    var v = Number(meta(c, 'densityNum', null));
    if (isFinite(v) && v > 0) return v;
    var m = /([0-9]+(?:[.,][0-9]+)?)/.exec(String(meta(c, 'density', '')));
    if (m) { v = Number(String(m[1]).replace(',', '.')); if (isFinite(v) && v > 0) return v; }
    return null;
  }
  function vapourPressure(c) {
    var v = Number(meta(c, 'vp', null));
    return (isFinite(v) && v > 0) ? v : null;
  }
  function miscState(value) {
    var s = String(value == null ? '' : value).toLowerCase().trim();
    if (!s) return 'unknown';
    if (/immiscible|insoluble|two.phase|two phase|not soluble|not miscible/.test(s)) return 'two-phase';
    if (/partial|limited|slightly/.test(s)) return 'partial';
    if (/miscible|soluble/.test(s)) return 'miscible';
    return 'unknown';
  }
  function pairMiscibility(a, b) {
    var ca = a.c, cb = b.c;
    var pa = phase(ca), pb = phase(cb);
    if (pa === 'solid' || pb === 'solid') {
      var solid = pa === 'solid' ? ca : cb;
      var s = meta(solid, 'solubility', meta(solid, 'miscibility', 'unknown'));
      var ms = miscState(s);
      if (ms === 'miscible') return { state: 'soluble', code: 'B-SOLUBLE', text: solid.name + ' is soluble in the liquid phase.' };
      if (ms === 'two-phase' || ms === 'partial') return { state: 'dispersion', code: 'B-DISPERSION', text: solid.name + ' is insoluble or only partly soluble; the product is a dispersion and must be kept agitated and tested for settling.' };
      return { state: 'unknown', code: 'B-SOLID-UNKNOWN', text: 'Solubility of ' + solid.name + ' in the liquid phase is not declared.' };
    }
    var sa = String(meta(ca, 'miscibility', 'unknown')).toLowerCase();
    var sb = String(meta(cb, 'miscibility', 'unknown')).toLowerCase();
    var wa = ca.id === 'water' || /water|aqueous/.test(String(ca.name || '').toLowerCase()) || sa === 'aqueous';
    var wb = cb.id === 'water' || /water|aqueous/.test(String(cb.name || '').toLowerCase()) || sb === 'aqueous';
    if (wa || wb) {
      var other = wa ? cb : ca;
      var ws = meta(other, 'waterMiscibility', meta(other, 'miscibility', 'unknown'));
      var wm = miscState(ws);
      if (wm === 'miscible') return { state: 'miscible', code: 'B-MISCIBLE', text: other.name + ' is miscible with the aqueous phase.' };
      if (wm === 'two-phase') return { state: 'two-phase', code: 'B-TWOPHASE', text: other.name + ' is immiscible with water; the product forms two liquid phases.' };
      if (wm === 'partial') return { state: 'partial', code: 'B-PARTIAL', text: other.name + ' is only partly miscible with water; the product can separate.' };
      return { state: 'unknown', code: 'B-LIQ-UNKNOWN', text: 'Miscibility of ' + other.name + ' with the aqueous phase is not declared.' };
    }
    var ma = miscState(sa), mb = miscState(sb);
    if (ma === 'two-phase' || mb === 'two-phase') return { state: 'two-phase', code: 'B-TWOPHASE', text: 'The two liquid components are not mutually miscible; the product forms two phases.' };
    if (ma === 'partial' || mb === 'partial') return { state: 'partial', code: 'B-PARTIAL', text: 'The liquid components are only partly miscible; the product can separate.' };
    if (ma === 'unknown' || mb === 'unknown') return { state: 'unknown', code: 'B-LIQ-UNKNOWN', text: 'Miscibility of the liquid components is not declared.' };
    return { state: 'miscible', code: 'B-MISCIBLE', text: 'The liquid components are declared mutually miscible.' };
  }

  function gateB(comps) {
    var findings = [], missing = [];
    for (var i = 0; i < comps.length; i++) {
      for (var j = i + 1; j < comps.length; j++) {
        var a = comps[i], b = comps[j];
        if (phase(a.c) === 'gas' || phase(b.c) === 'gas') continue;
        var m = pairMiscibility(a, b);
        if (m.state === 'unknown') {
          missing.push({ gate: 'B', label: m.text, code: m.code, components: a.c.name + ' + ' + b.c.name });
        } else if (m.state === 'dispersion') {
          findings.push({ gate: 'B', ruleId: m.code, verdict: 'conditional', title: 'Solid dispersion', effect: m.text + ' A dispersion is not a solution; dose homogeneity and settling must be controlled.', protocol: 'Record agitation, homogenisation and settling checks; test a sample from the top and bottom of the batch.', standard: 'Possible as a dispersion with a written mixing and sampling procedure.', basis: 'Insoluble solid in a liquid carrier.', a: a.c.name, b: b.c.name, aId: a.c.id, bId: b.c.id, aPct: a.pct, bPct: b.pct });
        } else if (m.state === 'two-phase' || m.state === 'partial') {
          findings.push({ gate: 'B', ruleId: m.code, verdict: 'conditional', title: m.state === 'two-phase' ? 'Two liquid phases' : 'Partial miscibility', effect: m.text + ' Composition drift and dose variation are possible.', protocol: 'Record the mixing regime, temperature window and a phase-separation test. Shake or homogenise before use; state the shelf life after mixing.', standard: 'Possible with a documented mixing and phase-test procedure.', basis: 'Liquid-liquid miscibility.', a: a.c.name, b: b.c.name, aId: a.c.id, bId: b.c.id, aPct: a.pct, bPct: b.pct });
        }
        /* density-driven settling */
        var da = density(a.c), db = density(b.c);
        if (m.state !== 'miscible' && m.state !== 'soluble') {
          if (da == null || db == null) {
            missing.push({ gate: 'B', label: 'Density missing for a multi-phase pair: ' + a.c.name + ' + ' + b.c.name + '.', code: 'B-DENSITY-UNKNOWN', compId: (da == null ? a.c.id : b.c.id) });
          } else if (Math.abs(da - db) >= 0.15) {
            findings.push({ gate: 'B', ruleId: 'B-DENSITY', verdict: 'conditional', title: 'Density-driven settling', effect: 'A density difference of ' + D.fmt(Math.abs(da - db), 2) + ' g/cm³ can separate the phases and change the dose.', protocol: 'State the agitation regime and a settling test. Sample top and bottom before release.', standard: 'Possible with a documented homogeneity check.', basis: 'Density differential.', a: a.c.name, b: b.c.name, aId: a.c.id, bId: b.c.id, aPct: a.pct, bPct: b.pct });
          }
        }
        /* vapour-pressure-driven composition drift */
        var va = vapourPressure(a.c), vb = vapourPressure(b.c);
        if (phase(a.c) === 'liquid' && phase(b.c) === 'liquid' && comps.length > 1) {
          if (va == null || vb == null) {
            missing.push({ gate: 'B', label: 'Vapour pressure missing for ' + a.c.name + ' + ' + b.c.name + '; composition drift cannot be ruled out.', code: 'B-VP-UNKNOWN', compId: (va == null ? a.c.id : b.c.id) });
          } else {
            var ratio = Math.max(va, vb) / Math.min(va, vb);
            if (ratio >= 10) {
              findings.push({ gate: 'B', ruleId: 'B-VP', verdict: 'conditional', title: 'Vapour-pressure composition drift', effect: 'The vapour pressures differ by a factor of ' + D.fmt(ratio, 1) + '. The more volatile component can be lost first, changing the classification and the flash point.', protocol: 'State the container/headspace control and re-test the flash point after an open-container or high-temperature excursion. Do not assume the initial composition after evaporation.', standard: 'Possible with a documented composition-drift check.', basis: 'Vapour-pressure ratio ≥ 10.', a: a.c.name, b: b.c.name, aId: a.c.id, bId: b.c.id, aPct: a.pct, bPct: b.pct });
            }
          }
        }
      }
    }
    var blocked = false;
    var status = findings.some(function (f) { return f.verdict === 'blocked'; }) ? 'blocked'
      : (missing.length ? 'undetermined' : (findings.length ? 'conditional' : 'viable'));
    return { id: 'B', label: 'Physical compatibility', status: status, findings: findings, missing: missing, blocked: blocked };
  }

  /* ------------------------------------------------------------------
     Gate C — storage window, packaging and atmosphere.
     ------------------------------------------------------------------ */
  function gateC(S, M) {
    var findings = [], missing = [];
    var st = M.storage || {};
    if (st.conflict) {
      findings.push({ gate: 'C', ruleId: 'C-BAND', verdict: 'blocked', title: 'No common storage temperature band', effect: 'The component storage minima and maxima do not intersect. The components cannot be co-stored in one container without segregation.', protocol: 'There is no value or arrangement that clears this block. Remove one component (or correct its storage limits via Add storage limits on the composition row) so the bands intersect, or split the product into separate containers. The controlled-arrangement field does not override a band conflict.', standard: 'A common band is mandatory for a single-container product.', basis: 'Intersection of component storeMin / storeMax / freeze / decomposition limits.', a: 'storage band', b: 'storage band', aPct: null, bPct: null });
    } else if (!st.ambientOK && !String((S.fields || {}).controlledArrangement || '').trim()) {
      findings.push({ gate: 'C', ruleId: 'C-AMBIENT', verdict: 'conditional', title: 'Site ambient outside the storage band', effect: 'The site ambient range is outside the component intersection. Storage can exceed a component limit.', protocol: 'State the controlled storage arrangement in §7.2 or change the storage regime.', standard: 'Ambient inside the derived band, or a documented controlled arrangement.', basis: 'Site ambient vs derived band.', a: 'ambient', b: 'storage band', aPct: null, bPct: null });
    }
    (M.comps || []).forEach(function (x) {
      var c = x.c;
      if (c.storeMin == null && c.storeMax == null && c.freeze == null && c.decomp == null) {
        missing.push({
          gate: 'C', label: 'No storage limits are declared for ' + c.name + '.',
          code: 'C-STORAGE-UNKNOWN', compId: c.id, sec: 7,
          hint: 'Click Enter to declare a storage temperature band for this component (min, max, freeze, decomposition).'
        });
      }
    });
    var pack = M.packaging || { ok: true, issues: [], material: '' };
    if (!pack.ok) {
      findings.push({ gate: 'C', ruleId: 'C-PACK', verdict: 'blocked', title: 'Packaging material incompatible', effect: pack.issues.map(function (i) { return i.text; }).join(' '), protocol: 'Select HDPE, glass or a compatible lined container with a vented closure.', standard: 'Packaging must be compatible with every component.', basis: 'Packaging matrix and component material restrictions.', a: pack.material, b: 'component', aPct: null, bPct: null });
    }
    var atmo = {};
    (M.comps || []).forEach(function (x) {
      var a = String(meta(x.c, 'atmosphere', 'air')).toLowerCase();
      if (a !== 'air' && a !== 'inert' && a !== 'unknown') return;
      atmo[a] = atmo[a] || [];
      atmo[a].push(x.c.name);
    });
    if (atmo.inert && atmo.air) {
      findings.push({ gate: 'C', ruleId: 'C-ATMO', verdict: 'blocked', title: 'Atmosphere conflict', effect: 'One component requires an inert atmosphere and another requires air. A single container cannot satisfy both.', protocol: 'Segregate the components or use a process that keeps the incompatible atmosphere separate.', standard: 'One storage atmosphere for the product.', basis: 'Component atmosphere declarations.', a: atmo.inert.join(', '), b: atmo.air.join(', '), aPct: null, bPct: null });
    }
    var vent = String(S.venting || 'vented').toLowerCase();
    var needsVent = (M.comps || []).filter(function (x) { return String(meta(x.c, 'venting', 'closed')).toLowerCase() === 'vented'; });
    if (vent === 'sealed' && needsVent.length) {
      findings.push({ gate: 'C', ruleId: 'C-VENT', verdict: 'blocked', title: 'Venting conflict', effect: needsVent.map(function (x) { return x.c.name; }).join(', ') + ' requires a vented closure but the selected arrangement is sealed.', protocol: 'Select a vented closure or segregate the component.', standard: 'A vented closure is mandatory where a component can generate pressure.', basis: 'Component venting requirement.', a: needsVent.map(function (x) { return x.c.name; }).join(', '), b: 'sealed closure', aPct: null, bPct: null });
    }
    var status = findings.some(function (f) { return f.verdict === 'blocked'; }) ? 'blocked'
      : (missing.length ? 'undetermined' : (findings.length ? 'conditional' : 'viable'));
    return { id: 'C', label: 'Storage and packaging window', status: status, findings: findings, missing: missing };
  }

  /* ------------------------------------------------------------------
     Gate D — mandatory data, legal restrictions and trace checks.
     ------------------------------------------------------------------ */
  var MANDATORY = [
    { id: 'tradeName', sec: 1, label: 'Trade name / product identifier' },
    { id: 'productCode', sec: 1, label: 'Product code / batch identifier' },
    { id: 'supplier', sec: 1, label: 'Supplier / manufacturer legal entity' },
    { id: 'emergency', sec: 1, label: '24-hour emergency telephone' },
    { id: 'ufi', sec: 1, label: 'UFI (EU mixture)', eu: true },
    { id: 'recommendedUse', sec: 1, label: 'Identified uses / recommended use' },
    { id: 'specificUses', sec: 7, label: '§7.3 specific uses' },
    { id: 'wasteCode', sec: 13, label: '§13.1 waste code' },
    { id: 'revisionDate', sec: 16, label: '§16 revision date' },
    { id: 'preparer', sec: 16, label: '§16 preparer / approver' },
    { id: 'flash', sec: 9, label: 'Measured mixture flash point', flash: true },
    { id: 'flashMethod', sec: 9, label: 'Flash-point test method', flash: true },
    { id: 'ph', sec: 9, label: '§9 pH', aqueous: true },
    { id: 'density', sec: 9, label: '§9 relative density' },
    { id: 'boilingBehaviour', sec: 9, label: '§9 boiling behaviour / initial boiling point', liquid: true },
    { id: 'gloveBreakthrough', sec: 8, label: '§8.2 glove breakthrough time for the mixture' }
  ];
  function isEuMixture(S) { return ['fr', 'de', 'es'].indexOf(S.region) >= 0 && S.productType === 'mixture'; }
  function isAqueous(M) {
    var ids = (M.comps || []).map(function (x) { return x.c.id; });
    return ids.indexOf('water') >= 0 || ids.indexOf('h2o2') >= 0 || ids.indexOf('naoh') >= 0 || ids.indexOf('koh') >= 0 || M.S.balance === 'water';
  }
  function isLiquidForm(S) { return ['liquid', 'paste', 'aerosol'].indexOf(String(S.form || 'liquid')) >= 0; }

  /* PART 6 STEP 1 — in substance mode a published physical value turns the
     matching Gate D entry from REQUIRED into CONFIRM: pre-filled proposal,
     provenance chip, one-click adopt. It stays blocking (code D-CONFIRM)
     until the user confirms it, so a pre-filled published value can never
     produce allowed:true on its own. */
  function substanceConfirms(S, M) {
    if (!M || M.mode !== 'substance' || !(M.comps || []).length || M.comps.length > 1) return [];
    var c = M.comps[0].c;
    var pub = D.PUBLISHED ? D.PUBLISHED[c.id] : null;
    if (!pub) return [];
    var liquid = isLiquidForm(S);
    var out = [];
    function add(id, sec, label, cell) {
      if (!cell) return;
      out.push({
        id: id, sec: sec, label: label,
        published: D.publishedText(cell), tier: cell.tier, verify: !!cell.verify, source: cell.source || '', num: cell.num
      });
    }
    var flamFlash = pub.flash && !/not (applicable|combustible)|non-combustible/i.test(String(pub.flash.value));
    if (flamFlash) {
      add('flash', 9, 'Confirm flash point — published ' + pub.flash.value, pub.flash);
      add('flashMethod', 9, 'Confirm flash-point test method', { value: pub.flash.method || 'closed cup', method: '', tier: pub.flash.tier, verify: pub.flash.verify, source: pub.flash.source, num: null });
    }
    add('density', 9, 'Confirm density — published ' + (pub.density ? pub.density.value : ''), pub.density);
    if (liquid) add('boilingBehaviour', 9, 'Confirm boiling behaviour — published ' + (pub.bp ? pub.bp.value : 'n/a'), pub.bp);
    if (isAqueous(M)) add('ph', 9, 'Confirm pH — published ' + (pub.ph ? pub.ph.value : 'n/a'), pub.ph);
    if (pub.glove) add('gloveBreakthrough', 8, 'Confirm glove data — published ' + pub.glove.value, pub.glove);
    return out;
  }
  D.gateSubstanceConfirms = function (M) { return substanceConfirms(M && M.S, M || {}); };

  function fieldValue(S, id) {
    if (id === 'flash') return S.flash;
    if (id === 'flashMethod') return S.flashMethod;
    return (S.fields || {})[id];
  }
  function placeholder(id, v) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return true;
    if (id === 'supplier' && /^example formulations/i.test(s)) return true;
    if (id === 'emergency' && /local emergency|to be completed|verify live|placeholder/i.test(s)) return true;
    if (id === 'preparer' && /^competent person(?: \(name\))?$/i.test(s)) return true;
    if (id === 'tradeName' && /^untitled mixture$/i.test(s)) return true;
    if (id === 'productCode' && /^new-mix$/i.test(s)) return true;
    return false;
  }
  function mandatoryFor(S, M) {
    var confirmIds = {};
    substanceConfirms(S, M).forEach(function (cf) { confirmIds[cf.id] = true; });
    var allWater = (M.comps || []).length > 0 && (M.comps || []).every(function (x) { return x.c.id === 'water'; });
    return MANDATORY.filter(function (m) {
      if (m.eu && !isEuMixture(S)) return false;
      if (m.flash && !(M.physical && M.physical.required)) return false;
      if (m.aqueous && !isAqueous(M)) return false;
      if (m.liquid && !isLiquidForm(S)) return false;
      /* Audit P1 — a water-only product needs no glove breakthrough datum;
         the mandatory glove entry is not applicable to water itself. */
      if (m.id === 'gloveBreakthrough' && allWater) return false;
      /* Substance mode: published-value fields move to the CONFIRM track
         (D-CONFIRM); they are not dropped, only re-labelled. */
      if (confirmIds[m.id]) return false;
      return true;
    });
  }
  D.gateMandatoryFields = function (S, M) {
    return mandatoryFor(S, M).map(function (m) {
      var v = fieldValue(S, m.id);
      return { id: m.id, sec: m.sec, label: m.label, value: v, complete: !placeholder(m.id, v), placeholder: placeholder(m.id, v) };
    });
  };

  function gateD(S, M) {
    var findings = [], missing = [], traces = [];
    var mandatory = D.gateMandatoryFields(S, M);
    mandatory.forEach(function (m) {
      if (!m.complete) missing.push({ gate: 'D', field: m.id, sec: m.sec, label: m.label, code: 'D-MANDATORY', placeholder: m.placeholder });
    });
    /* Substance mode: published-value fields are CONFIRM, never silently
       satisfied. Unconfirmed → D-CONFIRM missing (still hard-blocking). */
    substanceConfirms(S, M).forEach(function (cf) {
      var val = fieldValue(S, cf.id);
      if (!placeholder(cf.id, val)) return;
      missing.push({
        gate: 'D', field: cf.id, sec: cf.sec,
        label: cf.label + ' — or enter your own value.',
        code: 'D-CONFIRM', confirm: true,
        published: cf.published, tier: cf.tier, verify: cf.verify, source: cf.source
      });
    });
    /* A discarded flash value only blocks when the current composition
       actually needs a flash point (flammable mixture / flammable substance
       without a published value). When flash is not applicable the stale
       value is unused, so it is surfaced in §9 as a note but never blocks. */
    if (M.physical && M.physical.staleFlash && M.physical.required) findings.push({ gate: 'D', ruleId: 'D-FLASH-STALE', verdict: 'blocked', title: 'Flash point belongs to a different composition', effect: 'The measured flash point was entered for another composition and was discarded.', protocol: 'Re-enter the measured flash point for the current composition.', standard: 'A measured value is valid only for the composition signature it was recorded against.', basis: 'Measured-value provenance.', a: 'flash point', b: 'composition signature', aPct: null, bPct: null });
    /* Hazard classes a component carries that this engine cannot model:
       never silently ignored - the record stays undetermined. */
    if (M.unmodelled && M.unmodelled.length) {
      missing.push({ gate: 'D', code: 'D-UNMODELLED', step: 1, label: 'Hazard class not modelled by this engine: ' + M.unmodelled.join('; ') + '. The report cannot represent it; extend the engine or remove the component.' });
    }
    /* Tier C data is unverified: conditional, never silently authoritative */
    (M.tierC || []).forEach(function (c) {
      if (!c.confirmed) findings.push({ gate: 'D', ruleId: 'D-TIERC', verdict: 'conditional', title: 'Tier C component unconfirmed', effect: c.name + ' is user-supplied and unverified.', protocol: 'Confirm the component record or replace it with a verified source.', standard: 'Tier C data must be confirmed before authoritative export.', basis: 'Provenance tier.', a: c.name, b: 'Tier C', aPct: null, bPct: null });
    });
    /* legal restrictions: a prohibition blocks; a licensing/authorisation note is conditional */
    (M.comps || []).forEach(function (x) {
      (x.c.restrictions || []).forEach(function (r) {
        var text = typeof r === 'string' ? r : (r.text || '');
        var prohibited = (r && r.prohibited) || /prohibit|forbidden|banned|not permitted/i.test(text);
        findings.push({ gate: 'D', ruleId: prohibited ? 'D-LEGAL-BLOCK' : 'D-LEGAL', verdict: prohibited ? 'blocked' : 'conditional', title: prohibited ? 'Legal prohibition' : 'Legal restriction / authorisation', effect: x.c.name + ': ' + text, protocol: prohibited ? 'Remove the component or obtain a lawful alternative; the product cannot be authored as selected.' : 'Record the licence, authorisation or restriction control in §15 before release.', standard: prohibited ? 'No lawful route for this composition.' : 'A restriction is managed by a documented control.', basis: 'Component regulatory record.', a: x.c.name, b: 'restriction', aPct: x.pct, bPct: null });
      });
    });
    /* trace stabiliser check: H2O2 carries ammonium nitrate at 0.006 %, below 0.1 % */
    (M.comps || []).forEach(function (x) {
      (x.c.stabilisers || []).forEach(function (s) {
        traces.push({ component: x.c.name, substance: s.name, pct: Number(s.pct), cas: s.cas || '', role: s.role || 'stabiliser', belowPointOne: Number(s.pct) < 0.1 });
      });
      if (x.c.special === 'h2o2' && !(x.c.stabilisers || []).length) {
        missing.push({ gate: 'D', label: 'Stabiliser identity and concentration are not declared for ' + x.c.name + '.', code: 'D-STABILISER' });
      }
    });
    if (M.gate && M.gate.closed) {
      findings.push({ gate: 'D', ruleId: 'D-NO-DUTY', verdict: 'conditional', title: 'No SDS duty in the selected region', effect: M.gate.reason, protocol: 'Use the voluntary information sheet only; do not issue an SDS.', standard: 'No statutory SDS is required.', basis: 'A1 legal gate.', a: 'SDS duty', b: 'not triggered', aPct: null, bPct: null });
    }
    var status = findings.some(function (f) { return f.verdict === 'blocked'; }) ? 'blocked'
      : (missing.length ? 'undetermined' : (findings.length ? 'conditional' : 'viable'));
    return { id: 'D', label: 'Mandatory data and legal restrictions', status: status, findings: findings, missing: missing, traces: traces, mandatory: mandatory };
  }

  /* ------------------------------------------------------------------
     Gate E — composition accounting, stabilisers and trade-secret bands.
     ------------------------------------------------------------------ */
  function gateE(S, M) {
    var findings = [], missing = [];
    var sum = Number(M.sum) || 0;
    if (sum > 100.5) {
      findings.push({ gate: 'E', ruleId: 'E-SUM', verdict: 'blocked', title: 'Composition exceeds 100 %', effect: 'Σ = ' + D.fmt(sum, 2) + ' %. A mixture cannot contain more than 100 %.', protocol: 'Normalise or correct the component percentages.', standard: 'Σ ≤ 100.5 %.', basis: 'Mass balance.', a: 'Σ', b: '100 %', aPct: sum, bPct: 100 });
    } else if (Math.abs(sum - 100) > 0.5 && !M.balanceKnown) {
      missing.push({ gate: 'E', label: 'Σ = ' + D.fmt(sum, 2) + ' % with an unknown balance; declare the balance nature.', code: 'E-BALANCE' });
    } else if (Math.abs(sum - 100) > 0.5 && M.balanceKnown) {
      findings.push({ gate: 'E', ruleId: 'E-BALANCE', verdict: 'conditional', title: 'Declared balance', effect: 'Σ = ' + D.fmt(sum, 2) + ' %; the remainder is declared as ' + S.balance + '.', protocol: 'Confirm that the balance is non-hazardous and that the classification used the declared worst case.', standard: 'Declared balance within 100 ± 0.5.', basis: 'Mass balance.', a: 'balance', b: S.balance, aPct: M.balance, bPct: null });
    }
    var loSum = 0, hiSum = 0, rangeRows = 0;
    (M.comps || []).forEach(function (x) {
      if (x.row.mode === 'exact') { loSum += Number(x.pct) || 0; hiSum += Number(x.pct) || 0; return; }
      rangeRows++;
      var lo = Number(x.row.lo), hi = Number(x.row.hi);
      if (!isFinite(lo) || !isFinite(hi)) { missing.push({ gate: 'E', label: 'Range is incomplete for ' + x.c.name + '.', code: 'E-RANGE' }); return; }
      loSum += lo; hiSum += hi;
    });
    if (rangeRows) {
      if (loSum > 100.5) findings.push({ gate: 'E', ruleId: 'E-RANGE', verdict: 'blocked', title: 'Range lower bounds exceed 100 %', effect: 'Σ lower bounds = ' + D.fmt(loSum, 2) + ' %; no concentration inside the ranges can total 100 %.', protocol: 'Correct the ranges so the joint interval contains 100 %.', standard: 'Σ lo ≤ 100 ≤ Σ hi.', basis: 'Interval satisfiability.', a: 'Σ lo', b: '100 %', aPct: loSum, bPct: 100 });
      else if (hiSum < 99.5) findings.push({ gate: 'E', ruleId: 'E-RANGE', verdict: 'blocked', title: 'Range upper bounds cannot reach 100 %', effect: 'Σ upper bounds = ' + D.fmt(hiSum, 2) + ' %; the composition cannot close.', protocol: 'Correct the ranges or declare the balance.', standard: 'Σ lo ≤ 100 ≤ Σ hi.', basis: 'Interval satisfiability.', a: 'Σ hi', b: '100 %', aPct: hiSum, bPct: 100 });
    }
    (M.comps || []).forEach(function (x) {
      var needs = !!(x.c.flags && (x.c.flags.polymerisable || x.c.flags.oxidiser)) || x.c.special === 'h2o2';
      if (needs && !(x.c.stabilisers || []).length) {
        missing.push({ gate: 'E', label: 'Stabiliser identity/concentration missing for ' + x.c.name + '.', code: 'E-STABILISER' });
      }
    });
    /* E-HCS-BAND is a mixture trade-secret check; inactive in substance mode. */
    if (M.mode !== 'substance' && S.region === 'us' && (S.components || []).some(function (r) { return r.mode === 'trade'; })) {
      (S.components || []).forEach(function (r) {
        if (r.mode !== 'trade') return;
        var c = D.compById(r.id, S.custom);
        var hi = Number(r.hi != null ? r.hi : r.pct);
        var allowed = [0.1, 1, 5, 10, 30, 60, 100];
        if (!isFinite(hi) || allowed.indexOf(hi) < 0) {
          findings.push({ gate: 'E', ruleId: 'E-HCS-BAND', verdict: 'conditional', title: 'US trade-secret band not on the HCS 2024 ladder', effect: 'The upper bound for ' + (c ? c.name : r.id) + ' is ' + hi + ' %; HCS 2024 uses the prescribed concentration bands.', protocol: 'Use one of the HCS 2024 band upper bounds (0.1, 1, 5, 10, 30, 60, 100 %) or declare the exact concentration.', standard: 'HCS 2024 trade-secret band.', basis: '29 CFR 1910.1200 Appendix D band table.', a: c ? c.name : r.id, b: 'HCS band', aPct: hi, bPct: null });
        }
      });
    }
    var status = findings.some(function (f) { return f.verdict === 'blocked'; }) ? 'blocked'
      : (missing.length ? 'undetermined' : (findings.length ? 'conditional' : 'viable'));
    return { id: 'E', label: 'Composition and accounting', status: status, findings: findings, missing: missing };
  }

  /* ------------------------------------------------------------------
     Verdict precedence. Exported so the validation bench can prove it.
     ------------------------------------------------------------------ */
  D.gateCombine = function (statuses) {
    var list = (statuses || []).map(function (s) { return String(s || '').toLowerCase(); });
    if (list.indexOf('blocked') >= 0) return 'blocked';
    if (list.indexOf('undetermined') >= 0) return 'undetermined';
    if (list.indexOf('conditional') >= 0) return 'conditional';
    return 'viable';
  };
  var LABEL = { blocked: 'BLOCKED', undetermined: 'UNDETERMINED', conditional: 'CONDITIONAL', viable: 'VIABLE' };
  D.gateLabel = function (v) { return LABEL[String(v || '').toLowerCase()] || 'UNDETERMINED'; };

  function confidenceRecord(S, M, gates, verdict) {
    var tiers = { A: 0, B: 0, C: 0 };
    (M.comps || []).forEach(function (x) { tiers[x.c.tier] = (tiers[x.c.tier] || 0) + 1; });
    var lowest = tiers.C ? 'C' : (tiers.B ? 'B' : 'A');
    var gatesRun = gates.map(function (g) {
      return { id: g.id, label: g.label, status: g.status, findings: g.findings.length, missing: g.missing.length };
    });
    var missingData = [];
    gates.forEach(function (g) {
      (g.missing || []).forEach(function (m) {
        missingData.push({ gate: g.id, field: m.field || '', section: m.sec || null, label: m.label || m.code || 'Missing data', code: m.code || '' });
      });
    });
    var sources = [];
    gates.forEach(function (g) {
      (g.findings || []).forEach(function (f) {
        sources.push({ gate: g.id, ruleId: f.ruleId, title: f.title, basis: f.basis || '', verdict: f.verdict });
      });
      (g.traces || []).forEach(function (t) {
        sources.push({ gate: g.id, ruleId: 'D-TRACE', title: t.substance + ' ' + t.pct + ' % in ' + t.component, basis: t.role, verdict: 'trace' });
      });
    });
    /* PART 6 STEP 9 — "no rule" is a screening result, not a safety claim.
       Pairs of known groups with no matrix rule are carried into the
       confidence record. The verdict is unchanged. */
    var noRulePairs = [];
    var compsList = M.comps || [];
    for (var pi = 0; pi < compsList.length; pi++) {
      for (var pj = pi + 1; pj < compsList.length; pj++) {
        var ca = compsList[pi], cb = compsList[pj];
        if (!D.gateGroupsKnown(ca.c) || !D.gateGroupsKnown(cb.c)) continue;
        if ((Number(ca.pct) || 0) < 0.1 || (Number(cb.pct) || 0) < 0.1) continue;
        if (ca.c.inert || cb.c.inert) continue;
        var ga2 = D.gateGroupsFor(ca.c), gb2 = D.gateGroupsFor(cb.c);
        if (!ga2.length || !gb2.length) continue;
        var hasRule = false;
        ga2.forEach(function (x) { gb2.forEach(function (y) { if (rulesForGroups(x, y).length) hasRule = true; }); });
        if (!hasRule) noRulePairs.push({ a: ca.c.name, b: cb.c.name, groupsA: ga2, groupsB: gb2 });
      }
    }
    return {
      version: VERSION,
      generatedAt: new Date().toISOString(),
      verdict: LABEL[verdict],
      rule: 'BLOCKED > UNDETERMINED > CONDITIONAL > VIABLE',
      mode: M.mode || 'mixture',
      screeningOnly: noRulePairs.length > 0,
      noRulePairs: noRulePairs,
      gatesRun: gatesRun,
      dataTiers: tiers,
      lowestTier: lowest,
      missingData: missingData,
      sources: sources,
      composition: M.compSignature || '',
      region: S.region,
      user: S.user,
      toxicologyFingerprint: (M.hCodes || []).join('|') + '::' + (M.hazards || []).map(function (h) { return h.key; }).join('|')
    };
  }

  D.validityGate = function (S, M) {
    S = S || {};
    M = M || {};
    var comps = M.comps || [];
    var substance = M.mode === 'substance';
    var gateA = (function () {
      var findings, missing = [];
      if (substance && comps.length === 1) {
        /* Single substance — no pairs. Screen the component itself so a
           trivial "viable" can never be returned by absence of pairs. */
        findings = D.gateSelfFindings(S, comps[0]);
      } else {
        findings = D.gateGroupFindings(comps);
      }
      comps.forEach(function (x) {
        if (!D.gateGroupsKnown(x.c)) missing.push({ gate: 'A', label: 'Reactive group not declared for ' + x.c.name + '; the group matrix cannot be applied.', code: 'A-GROUP' });
      });
      var status = findings.some(function (f) { return f.verdict === 'blocked'; }) ? 'blocked'
        : (missing.length || findings.some(function (f) { return f.verdict === 'undetermined'; })) ? 'undetermined'
          : (findings.length ? 'conditional' : 'viable');
      return { id: 'A', label: substance ? 'Reactive chemistry / self-hazard screening' : 'Reactive chemistry / group matrix', status: status, findings: findings, missing: missing };
    })();
    /* Gate B asks whether components mix. A single substance has nothing to
       mix: skipped with an explicit note, never an empty green box. */
    var gateBRes = substance
      ? { id: 'B', label: 'Physical compatibility', status: 'viable', findings: [], missing: [], skipped: 'single substance — nothing to mix' }
      : gateB(comps);
    var gateCRes = gateC(S, M);
    var gateDRes = gateD(S, M);
    var gateERes = gateE(S, M);
    var gates = [gateA, gateBRes, gateCRes, gateDRes, gateERes];
    var verdict = D.gateCombine(gates.map(function (g) { return g.status; }));
    var findings = [];
    gates.forEach(function (g) {
      (g.findings || []).forEach(function (f) { findings.push(f); });
    });
    var reasons = [];
    if (verdict === 'blocked') reasons.push('A hard chemical, physical, storage, legal or accounting conflict is present.');
    else if (verdict === 'undetermined') reasons.push('Data needed to decide one or more gates is missing; an unknown outcome is never treated as viable.');
    else if (verdict === 'conditional') reasons.push('The composition is possible only with the controls and measurements named in the findings.');
    else reasons.push('All five gates completed without a blocking, unresolved or conditional finding.');
    var blocking = findings.filter(function (f) { return f.verdict === 'blocked'; });
    var conditional = findings.filter(function (f) { return f.verdict === 'conditional'; });
    var missingAll = [];
    gates.forEach(function (g) { (g.missing || []).forEach(function (m) { missingAll.push(m); }); });
    var confidence = confidenceRecord(S, M, gates, verdict);
    var out = {
      version: VERSION,
      verdict: verdict,
      label: LABEL[verdict],
      summary: reasons[0],
      gates: { A: gateA, B: gateBRes, C: gateCRes, D: gateDRes, E: gateERes },
      gateList: gates,
      findings: findings,
      blocking: blocking,
      conditional: conditional,
      missing: missingAll,
      confidence: confidence,
      toxicologyFingerprint: confidence.toxicologyFingerprint,
      hardBlocked: verdict === 'blocked' || verdict === 'undetermined',
      started: !!(M && M.started),
      evaluatedFor: { region: S.region, user: S.user, form: S.form }
    };
    return out;
  };

  /* Adapt the Part 5 verdict to the older M.blend / M.incompat shape. */
  D.blendFromGate = function (M) {
    var v = M && M.validity;
    if (!v) return { findings: [], prohibited: [], conditional: [], info: [], verdict: 'undetermined', summary: 'Validity gate not computed.', exception: (M.S && M.S.blendException) || {}, exceptionComplete: false };
    var findings = (v.findings || []).map(function (f) {
      return {
        ruleId: f.ruleId, severity: f.verdict, title: f.title, a: f.a, b: f.b,
        aId: f.aId, bId: f.bId, aPct: f.aPct, bPct: f.bPct,
        aGroup: f.groupA, bGroup: f.groupB, threshold: f.threshold || 'fixed group matrix',
        effect: f.effect, protocol: f.protocol, standard: f.standard, basis: f.basis, gate: f.gate
      };
    });
    var key = v.verdict === 'viable' ? 'standard' : v.verdict;
    return {
      findings: findings,
      prohibited: findings.filter(function (f) { return f.severity === 'blocked'; }),
      conditional: findings.filter(function (f) { return f.severity === 'conditional'; }),
      info: [],
      verdict: key,
      summary: v.label + ' — ' + v.summary + ' ' + (v.confidence ? 'Gates run: ' + v.confidence.gatesRun.map(function (g) { return g.id + ' ' + g.status; }).join(', ') + '.' : ''),
      exception: (M.S && M.S.blendException) || {},
      exceptionComplete: false,
      validity: v
    };
  };

  D.validityExportAllowed = function (M) {
    var v = M && M.validity;
    if (!v) return { allowed: false, verdict: 'undetermined', reason: 'The validity gate has not run.' };
    if (v.verdict === 'blocked') {
      return { allowed: false, verdict: v.verdict, reason: 'Validity gate BLOCKED: ' + v.summary + ' Resolve: ' + (v.blocking[0] ? v.blocking[0].title + ' — ' + v.blocking[0].protocol : 'see the gate panel') };
    }
    if (v.verdict === 'undetermined') {
      return { allowed: false, verdict: v.verdict, reason: 'Validity gate UNDETERMINED: ' + (v.missing[0] ? v.missing[0].label : 'mandatory data is missing') + '. Complete the gate inputs before authoring or exporting.' };
    }
    if (v.verdict === 'conditional') {
      var stillMissing = (v.missing || []).filter(function (m) { return m.gate === 'D' || m.gate === 'E' || m.gate === 'C'; });
      if (stillMissing.length) return { allowed: false, verdict: v.verdict, reason: 'CONDITIONAL but blocking measurement/input fields remain: ' + stillMissing[0].label };
      return { allowed: true, verdict: v.verdict, reason: 'CONDITIONAL: authoring may proceed with the controls and measurements recorded in the findings.' };
    }
    return { allowed: true, verdict: v.verdict, reason: 'VIABLE: all five gates completed.' };
  };

  /* PART 6 STEP 7 — the authoring-lock policy, kept in the engine so the
     acceptance bench can prove it. The authored Sections stay locked while
     export is not allowed; Compare & Explain is always reachable read-only
     (it shows the diff and change reasons, never authorable SDS text and no
     export control). */
  D.authoringLocks = function (M) {
    var exp = D.validityExportAllowed(M);
    var allow = !!exp.allowed;
    return {
      exportAllowed: allow,
      sectionsLocked: !allow,
      explainLocked: false,
      reason: exp.reason
    };
  };

  /* ------------------------------------------------------------------
     VG1-VG15 — validation of the gate itself.
     ------------------------------------------------------------------ */
  function completeFields(st, extra) {
    st.fields = st.fields || {};
    var base = {
      tradeName: 'Gate test product', productCode: 'VG-TEST-01',
      supplier: 'Gate Test Formulations Ltd., 1 Test Way, Testville',
      emergency: '112 (24 h)', recommendedUse: 'Industrial test and validation use.',
      specificUses: 'Industrial validation and test use only.', wasteCode: '07 01 04* (verify)',
      revisionDate: '2026-12-10', preparer: 'A. Competent Person',
      ph: '7.0', density: '0.95 g/cm³', boilingBehaviour: 'Initial BP 64 °C; no decomposition on boiling',
      gloveBreakthrough: 'Butyl rubber, > 480 min (measured for this mixture)'
    };
    Object.keys(base).forEach(function (k) {
      var cur = st.fields[k];
      var empty = !String(cur == null ? '' : cur).trim();
      var placeholder = k === 'supplier' ? /^example formulations/i.test(String(cur || ''))
        : k === 'preparer' ? /^competent person/i.test(String(cur || ''))
          : k === 'tradeName' ? /^untitled mixture$/i.test(String(cur || ''))
            : k === 'productCode' ? /^new-mix$/i.test(String(cur || ''))
              : false;
      if (empty || placeholder) st.fields[k] = base[k];
    });
    if (extra) Object.keys(extra).forEach(function (k) { st.fields[k] = extra[k]; });
    return st;
  }
  function gstate(comps, opts) {
    opts = opts || {};
    var st = D.defaultState();
    st.started = true;
    st.region = opts.region || 'global';
    st.productType = opts.productType || 'mixture';
    st.form = opts.form || 'liquid';
    st.components = comps;
    st.flash = Object.prototype.hasOwnProperty.call(opts, 'flash') ? opts.flash : '';
    st.flashMethod = 'closed cup (ASTM D56)';
    st.balance = opts.balance || 'unknown';
    st.custom = opts.custom || [];
    if (opts.fields) Object.keys(opts.fields).forEach(function (k) { st.fields[k] = opts.fields[k]; });
    if (opts.complete !== false) completeFields(st);
    if ((opts.region === 'fr' || opts.region === 'de' || opts.region === 'es') &&
        !(opts.fields && Object.prototype.hasOwnProperty.call(opts.fields, 'ufi'))) {
      st.fields.ufi = 'UFI-TEST-0001';
    }
    st.flashFor = st.flash === '' ? '' : D.compSignature(st);
    return st;
  }
  function compute(st) { var m = D.compute(st); if (D.buildSections) D.buildSections(m); return m; }
  /* Audit P1 (perf) - gateValidate runs inside every D.validate call, so its
     fixture models (and the A1 acceptance set) are computed once and reused.
     Fixtures are deterministic; the cached models are treated read-only. */
  var FIXTURE_CACHE = {};
  function fixtureCompute(name, factory) {
    if (!FIXTURE_CACHE[name]) FIXTURE_CACHE[name] = compute(factory());
    return FIXTURE_CACHE[name];
  }
  var A1_CACHE = null, A1_DELTA_CACHE = null;
  function a1Cached() {
    if (!A1_CACHE) A1_CACHE = (typeof D.a1Acceptance === 'function') ? D.a1Acceptance() : [];
    return A1_CACHE;
  }
  function customComp(f) {
    var c = D.makeCustom(f);
    c.confirmed = true;
    return c;
  }
  /* PART 6 STEP 1 helpers: single-substance fixtures and a simulated
     "Adopt published value" click for every substance confirm field. */
  function subState(id, opts) {
    opts = opts || {};
    var st = gstate([{ id: id, pct: 100, mode: 'exact' }], {
      productType: 'substance', form: opts.form || 'liquid',
      complete: opts.complete !== false, fields: opts.fields, flash: opts.flash
    });
    if (opts.custom) st.custom = opts.custom;
    return st;
  }
  function adoptPublished(st) {
    var m0 = D.compute(st);
    D.gateSubstanceConfirms(m0).forEach(function (cf) {
      if (cf.id === 'flash') {
        st.flash = cf.num != null ? cf.num : parseFloat(String(cf.published).replace(',', '.'));
        st.flashMethod = (D.PUBLISHED[m0.comps[0].c.id].flash || {}).method || 'closed cup';
        st.flashFor = D.compSignature(st);
      } else if (cf.id === 'flashMethod') {
        st.flashMethod = (D.PUBLISHED[m0.comps[0].c.id].flash || {}).method || 'closed cup';
      } else {
        st.fields[cf.id] = cf.published;
      }
    });
    return st;
  }
  D.gateFixtures = {
    viableAe: function () { return gstate([{ id: 'acetone', pct: 70, mode: 'exact' }, { id: 'ethanol', pct: 30, mode: 'exact' }], { flash: -18, complete: true }); },
    blockedHcl: function () {
      var st = gstate([{ id: 'h2o2', pct: 30, mode: 'exact' }, { id: 'hcl', pct: 10, mode: 'exact' }], { flash: '', balance: 'water', complete: true });
      return st;
    },
    blockedAcetone: function () { return gstate([{ id: 'h2o2', pct: 30, mode: 'exact' }, { id: 'acetone', pct: 20, mode: 'exact' }], { flash: '', balance: 'water', complete: true }); },
    conditionalBase: function () { return gstate([{ id: 'h2o2', pct: 30, mode: 'exact' }, { id: 'naoh', pct: 20, mode: 'exact' }], { flash: '', balance: 'water', complete: true }); },
    undeterminedMissing: function () { return gstate([{ id: 'acetone', pct: 70, mode: 'exact' }, { id: 'ethanol', pct: 30, mode: 'exact' }], { flash: -18, complete: false }); },
    undeterminedGroup: function () {
      var c = customComp({ name: 'Mystery liquid', formula: 'Xx', form: 'liquid', groups: [], inert: false, miscibility: 'miscible', density: '1.00 g/cm³', vp: 1 });
      return gstate([{ id: 'acetone', pct: 80, mode: 'exact' }, { id: c.id, pct: 20, mode: 'exact' }], { flash: -18, custom: [c], complete: true });
    },
    twoPhase: function () {
      return gstate([{ id: 'water', pct: 70, mode: 'exact' }, { id: 'butyl_acrylate', pct: 30, mode: 'exact' }], { flash: 60, balance: 'water', complete: true });
    },
    dispersion: function () { return gstate([{ id: 'tio2', pct: 20, mode: 'exact' }, { id: 'water', pct: 80, mode: 'exact' }], { flash: '', balance: 'water', complete: true }); },
    customInert: function () {
      var c = customComp({ name: 'Inert test oil', formula: 'C10H22', form: 'liquid', inert: true, miscibility: 'immiscible', waterMiscibility: 'immiscible', density: '0.80 g/cm³', vp: 0.2 });
      return gstate([{ id: 'water', pct: 70, mode: 'exact' }, { id: c.id, pct: 30, mode: 'exact' }], { flash: '', balance: 'water', custom: [c], complete: true });
    }
  };

  D.gateAcceptance = function () {
    var out = [];
    function push(id, label, pass, detail) { out.push({ id: id, label: label, pass: pass, detail: detail }); }

    var hcl = compute(D.gateFixtures.blockedHcl());
    var a1 = hcl.validity && hcl.validity.verdict === 'blocked' && hcl.validity.findings.some(function (f) { return f.ruleId === 'R26'; });
    push('VG-A1', 'H₂O₂ 30 % + HCl 10 % — strong oxidiser with strong acid is BLOCKED', a1,
      'Verdict ' + (hcl.validity ? hcl.validity.label : 'none') + ' · ' + hcl.validity.findings.map(function (f) { return f.ruleId; }).join(', '));

    var acet = compute(D.gateFixtures.blockedAcetone());
    var a2 = acet.validity.verdict === 'blocked' && acet.validity.findings.some(function (f) { return f.ruleId === 'R15'; });
    push('VG-A2', 'H₂O₂ 30 % + acetone 20 % — strong oxidiser with ketone is BLOCKED', a2,
      'Verdict ' + acet.validity.label + ' · ' + acet.validity.findings.map(function (f) { return f.ruleId; }).join(', '));

    var base = compute(D.gateFixtures.conditionalBase());
    var a3 = base.validity.verdict === 'conditional' && base.validity.findings.some(function (f) { return f.ruleId === 'R11'; });
    push('VG-A3', 'H₂O₂ 30 % + NaOH 20 % — strong oxidiser with strong base is CONDITIONAL', a3,
      'Verdict ' + base.validity.label + ' · ' + base.validity.findings.map(function (f) { return f.ruleId; }).join(', '));

    var ae = compute(D.gateFixtures.viableAe());
    var a4 = ae.validity.verdict === 'viable' && D.validityExportAllowed(ae).allowed;
    push('VG-A4', 'Acetone 70 / ethanol 30 with complete data is VIABLE and exportable', a4,
      'Verdict ' + ae.validity.label + ' · gates ' + ae.validity.confidence.gatesRun.map(function (g) { return g.id + ':' + g.status; }).join(', '));

    var miss = compute(D.gateFixtures.undeterminedMissing());
    var a5 = miss.validity.verdict === 'undetermined' && miss.validity.missing.some(function (m) { return m.field === 'gloveBreakthrough'; }) && !D.validityExportAllowed(miss).allowed;
    push('VG-A5', 'Missing mandatory fields give UNDETERMINED, not VIABLE, and block export', a5,
      'Verdict ' + miss.validity.label + ' · missing ' + miss.validity.confidence.missingData.length + ' · export ' + D.validityExportAllowed(miss).allowed);

    var grp = compute(D.gateFixtures.undeterminedGroup());
    var a6 = grp.validity.verdict === 'undetermined' && grp.tierC.length > 0 && grp.validity.missing.some(function (m) { return m.code === 'A-GROUP'; });
    push('VG-A6', 'Unlisted component with no reactive group is UNDETERMINED and Tier C', a6,
      'Verdict ' + grp.validity.label + ' · Tier C ' + grp.tierC.length + ' · missing ' + grp.validity.missing.map(function (m) { return m.code; }).join(', '));

    var two = compute(D.gateFixtures.twoPhase());
    var a7 = two.validity.gates.B.findings.some(function (f) { return f.ruleId === 'B-TWOPHASE'; }) && two.validity.verdict !== 'viable';
    push('VG-A7', 'Immiscible liquids are recognised as a two-phase CONDITIONAL product', a7,
      'Gate B ' + two.validity.gates.B.status + ' · ' + two.validity.gates.B.findings.map(function (f) { return f.ruleId; }).join(', '));

    var disp = compute(D.gateFixtures.dispersion());
    var a8 = disp.validity.gates.B.findings.some(function (f) { return f.ruleId === 'B-DISPERSION'; });
    push('VG-A8', 'Insoluble solid in liquid is a dispersion CONDITIONAL, not a solution', a8,
      'Gate B ' + disp.validity.gates.B.status + ' · ' + disp.validity.gates.B.findings.map(function (f) { return f.ruleId; }).join(', '));

    var euMissing = gstate([{ id: 'acetone', pct: 70, mode: 'exact' }, { id: 'ethanol', pct: 30, mode: 'exact' }], { flash: -18, region: 'fr', complete: true, fields: { ufi: '' } });
    var euM = compute(euMissing);
    var a9 = euM.validity.verdict === 'undetermined' && euM.validity.missing.some(function (m) { return m.field === 'ufi'; });
    push('VG-A9', 'Gate D reruns for the region: a missing EU UFI is UNDETERMINED', a9,
      'Verdict ' + euM.validity.label + ' · missing ' + euM.validity.missing.map(function (m) { return m.field; }).join(', '));

    var toxA = compute(gstate([{ id: 'acetone', pct: 70, mode: 'exact' }, { id: 'ethanol', pct: 30, mode: 'exact' }], { flash: -18, region: 'global', complete: true }));
    var toxB = compute(gstate([{ id: 'acetone', pct: 70, mode: 'exact' }, { id: 'ethanol', pct: 30, mode: 'exact' }], { flash: -18, region: 'us', complete: true }));
    var a10 = toxA.hCodes.join('|') === toxB.hCodes.join('|') && toxA.hazards.length === toxB.hazards.length && toxA.validity.toxicologyFingerprint === toxB.validity.toxicologyFingerprint;
    push('VG-A10', 'Gate D region change never alters the toxicology fingerprint', a10,
      'Global ' + toxA.hCodes.join(', ') + ' · US ' + toxB.hCodes.join(', '));

    var mix = D.defaultState();
    mix.components = [{ id: 'acetone', pct: 70, mode: 'exact' }, { id: 'ethanol', pct: 30, mode: 'exact' }];
    mix.flash = -18; mix.flashFor = D.compSignature(mix);
    var mm = compute(mix);
    var a11 = mm.validity.verdict === 'undetermined' && !D.validityExportAllowed(mm).allowed && D.validityExportAllowed(ae).allowed;
    push('VG-A11', 'Hard precondition: BLOCKED/UNDETERMINED cannot reach export; VIABLE can', a11,
      'Default draft ' + mm.validity.label + ' export ' + D.validityExportAllowed(mm).allowed + ' · complete ' + ae.validity.label + ' export ' + D.validityExportAllowed(ae).allowed);

    var mx = D.gateMatrix();
    var a12 = mx.ruleCount === 26 && mx.groups.length >= 20 && mx.rules.every(function (r) {
      var list = [r.a].concat(Array.isArray(r.b) ? r.b : [r.b]);
      return list.every(function (g) { return !!GROUP_MAP[g]; });
    }) && mx.rules.every(function (r) { return !/acetone|h2o2|naoh|ethanol|hcl/i.test(r.title + r.effect); });
    push('VG-A12', 'The reactive check is the fixed 26-rule group matrix, not a component-pair table', a12,
      mx.ruleCount + ' rules · ' + mx.groups.length + ' groups · ' + Object.keys(mx.cells).length + ' directed cells');

    /* ---- PART 6 STEP 1: single-substance path (VG-A13 … VG-A18) ---- */
    function fieldState(m, no, id) {
      var s = (m.sections || []).filter(function (x) { return x.no === no; })[0];
      var f = s ? s.fields.filter(function (x) { return x.id === id; })[0] : null;
      return f ? f.state : 'missing';
    }

    var aceSt = adoptPublished(subState('acetone'));
    var ace = compute(aceSt);
    var a13 = ace.mode === 'substance' &&
      ace.validity.verdict === 'viable' && !!D.validityExportAllowed(ace).allowed &&
      fieldState(ace, 9, 'flashPoint') !== 'REQUIRED' &&
      !ace.validity.missing.some(function (m) { return m.code === 'D-MANDATORY' && m.field === 'density'; });
    push('VG-A13', 'Acetone 100 %: substance mode, VIABLE once published values confirmed; flash CONFIRM not REQUIRED', a13,
      'Mode ' + ace.mode + ' · verdict ' + ace.validity.label + ' · §9 flashPoint state ' + fieldState(ace, 9, 'flashPoint') +
      ' · export ' + D.validityExportAllowed(ace).allowed);

    var tioSt = adoptPublished(subState('tio2'));
    var tio = compute(tioSt);
    var a14 = tio.mode === 'substance' &&
      !tio.validity.missing.some(function (m) { return m.field === 'flash' || m.field === 'flashMethod'; }) &&
      fieldState(tio, 8, 'gloveBreakthrough') === 'CONFIRM' &&
      !tio.validity.hardBlocked;
    push('VG-A14', 'Titanium dioxide 100 %: no flash required; glove data is CONFIRM from the published record', a14,
      'Flash missing entries ' + tio.validity.missing.filter(function (m) { return /flash/i.test(m.field || ''); }).length +
      ' · §8.2 glove state ' + fieldState(tio, 8, 'gloveBreakthrough') + ' · verdict ' + tio.validity.label);

    var ipaSt = adoptPublished(subState('ipa'));
    ipaSt.fields.gloveBreakthrough = 'Butyl rubber, > 480 min (measured for this substance)';
    var ipa = compute(ipaSt);
    var ipaSelf = ipa.validity.findings.filter(function (f) { return f.ruleId === 'S01' && f.code === 'A-SELF-PEROXIDE'; })[0];
    var a15 = !!ipaSelf && ipaSelf.verdict === 'conditional' && ipa.validity.gates.A.status === 'conditional' && ipa.validity.verdict !== 'viable';
    push('VG-A15', 'Isopropyl alcohol 100 %: A-SELF-PEROXIDE CONDITIONAL, never a silent VIABLE', a15,
      'Gate A ' + ipa.validity.gates.A.status + ' · finding ' + (ipaSelf ? ipaSelf.ruleId + ' ' + ipaSelf.verdict : 'none') + ' · verdict ' + ipa.validity.label);

    var hpSt = adoptPublished(subState('h2o2'));
    var hp = compute(hpSt);
    var hpTrace = hp.validity.gates.D.traces.filter(function (t) { return /ammonium nitrate/i.test(t.substance) && t.pct === 0.006; })[0];
    var a16 = !hp.validity.missing.some(function (m) { return m.code === 'E-STABILISER'; }) &&
      hp.validity.gates.E.status !== 'undetermined' && !!hpTrace;
    push('VG-A16', 'Hydrogen peroxide 100 %: the seeded stabiliser satisfies E-STABILISER and the trace check', a16,
      'Gate E ' + hp.validity.gates.E.status + ' · E-STABILISER missing ' + hp.validity.missing.filter(function (m) { return m.code === 'E-STABILISER'; }).length +
      ' · trace ' + (hpTrace ? hpTrace.substance + ' ' + hpTrace.pct + ' %' : 'none'));

    var waterSt = adoptPublished(subState('water'));
    waterSt.fields.gloveBreakthrough = 'Not applicable — water; gloves optional for hygiene.';
    var water = compute(waterSt);
    var a17 = !!(water.gate && water.gate.closed === true && water.gate.status === 'closed' &&
      !water.validity.hardBlocked && water.comps.length === 1);
    push('VG-A17', 'Water 100 %: A1 legal duty closed — voluntary information sheet only', a17,
      'A1 gate ' + (water.gate ? water.gate.status : 'missing') + ' · validity ' + water.validity.label + ' · reason: ' + (water.gate ? water.gate.reason : '-'));

    var baRaw = D.clone(D.compById('butyl_acrylate'));
    baRaw.id = 'ba_uninhibited_test';
    baRaw.stabilisers = [];
    if (baRaw.flags) delete baRaw.flags.inhibitor;
    var baSt = subState('butyl_acrylate', { custom: [baRaw] });
    baSt.components = [{ id: 'ba_uninhibited_test', pct: 100, mode: 'exact' }];
    var baM = compute(baSt);
    var baPoly = baM.validity.findings.filter(function (f) { return f.ruleId === 'S02' && f.code === 'A-SELF-POLYMER'; })[0];
    var a18 = !!baPoly && baM.validity.gates.A.status === 'undetermined' && baM.validity.verdict === 'undetermined';
    push('VG-A18', 'Uninhibited butyl acrylate 100 %: A-SELF-POLYMER is UNDETERMINED, not viable', a18,
      'Gate A ' + baM.validity.gates.A.status + ' · finding ' + (baPoly ? baPoly.ruleId + ' ' + baPoly.verdict : 'none') + ' · verdict ' + baM.validity.label);

    /* PART 6 STEP 7 — the explain view is reachable while blocked/undetermined. */
    var locksBlocked = D.authoringLocks(hcl), locksUnd = D.authoringLocks(miss), locksOk = D.authoringLocks(ae);
    var a19 = locksBlocked.sectionsLocked === true && locksBlocked.explainLocked === false &&
      locksUnd.sectionsLocked === true && locksUnd.explainLocked === false &&
      locksOk.sectionsLocked === false && locksOk.explainLocked === false &&
      !D.validityExportAllowed(hcl).allowed && !D.validityExportAllowed(miss).allowed;
    push('VG-A19', 'Compare & Explain stays reachable read-only while the authored Sections are locked', a19,
      'BLOCKED: sections locked ' + locksBlocked.sectionsLocked + ', explain locked ' + locksBlocked.explainLocked +
      ' · UNDETERMINED: sections locked ' + locksUnd.sectionsLocked + ', explain locked ' + locksUnd.explainLocked +
      ' · VIABLE: sections locked ' + locksOk.sectionsLocked + '.');

    /* ---- Audit fixes (P0/P1) ---- */
    var custFlam = customComp({ name: 'AuditSolv', formula: 'C7H16', form: 'liquid', flam: true, groups: ['G-KETONE'], storeMin: 0, storeMax: 30, density: '0.80 g/cm³', vp: 2, miscibility: 'miscible' });
    var cfSt = subState('acetone', { custom: [custFlam] });
    cfSt.components = [{ id: custFlam.id, pct: 100, mode: 'exact' }];
    var cfM = compute(cfSt);
    var a20 = cfM.mode === 'substance' && cfM.physical.required === true &&
      cfM.validity.missing.some(function (m) { return m.field === 'flash' && m.code === 'D-MANDATORY'; }) &&
      cfM.validity.verdict === 'undetermined';
    push('VG-A20', 'Custom single flammable substance with no flash value: flash is REQUIRED, never silently not-applicable', a20,
      'Mode ' + cfM.mode + ' · physical.required ' + cfM.physical.required + ' · verdict ' + cfM.validity.label +
      ' · missing ' + cfM.validity.missing.map(function (m) { return m.field || m.code; }).join(', '));

    var rangeSt = subState('acetone');
    rangeSt.components = [{ id: 'acetone', pct: 100, lo: 60, hi: 100, mode: 'range' }];
    var rangeM = compute(rangeSt);
    var a21 = rangeM.mode === 'mixture';
    push('VG-A21', 'A single range-mode row is not a substance (exact 100 % only)', a21,
      'Mode ' + rangeM.mode + ' for one range row lo 60 / hi 100 at productType substance.');

    var water2St = adoptPublished(subState('water'));
    var water2 = compute(water2St);
    var a22 = !water2.validity.missing.some(function (m) { return m.field === 'gloveBreakthrough'; });
    push('VG-A22', 'Water 100 %: no glove breakthrough datum is demanded', a22,
      'Glove missing entries: ' + water2.validity.missing.filter(function (m) { return m.field === 'gloveBreakthrough'; }).length +
      ' · verdict ' + water2.validity.label + ' · A1 gate ' + (water2.gate ? water2.gate.status : 'missing') + '.');

    var s31 = (hp.sections || []).filter(function (x) { return x.no === 3; })[0];
    var s31f = s31 ? s31.fields.filter(function (f) { return f.id === 'substanceComposition'; })[0] : null;
    var a23 = !!s31f && /Ammonium nitrate/.test(s31f.value) && /0\.006/.test(s31f.value);
    push('VG-A23', 'Hydrogen peroxide §3.1 names its seeded stabiliser', a23,
      s31f ? s31f.value.replace(/\n/g, ' · ').slice(0, 220) : '§3.1 field missing.');

    var byCas1 = D.compByCas('67-64-1'), byCas2 = D.compByCas('67641'), byCasNone = D.compByCas('99999-99-9');
    var a24 = !!(byCas1 && byCas1.id === 'acetone' && byCas2 && byCas2.id === 'acetone' && byCasNone === null);
    push('VG-A24', 'CAS lookup finds the seeded record with or without hyphens (name is optional in the dialog)', a24,
      '67-64-1 → ' + (byCas1 ? byCas1.name : 'none') + ' · 67641 → ' + (byCas2 ? byCas2.name : 'none') + ' · 99999-99-9 → ' + (byCasNone || 'none') + '.');

    var pick1 = D.pickCommonName(['1,3,5-trimethylbenzene', 'Mesitylene', 'mesitylene']);
    var prettyOk = D.prettyChemicalName('toluene') === 'Toluene' && D.prettyChemicalName('acetic acid') === 'Acetic acid' &&
      D.prettyChemicalName('HCl') === 'HCl' && D.prettyChemicalName('TNT') === 'TNT';
    var a25 = D.prettyChemicalName(pick1) === 'Mesitylene' && prettyOk;
    push('VG-A25', 'Fetched chemical names are picked as proper common names and display-cased', a25,
      'Picked "' + pick1 + '" over the systematic synonym · pretty: toluene→' + D.prettyChemicalName('toluene') +
      ', acetic acid→' + D.prettyChemicalName('acetic acid') + ', HCl→' + D.prettyChemicalName('HCl') + '.');

    var aceVal = D.validate(ace);
    var vg12r = aceVal.rules.filter(function (r) { return r.id === 'VG12'; })[0];
    var a26 = !!vg12r && vg12r.status === 'pass';
    push('VG-A26', 'VG12 is mode-aware: substance glove CONFIRM (adoptable, never seeded) passes', a26,
      'Acetone substance VG12 status ' + (vg12r ? vg12r.status : 'missing') + ' · ' + (vg12r ? vg12r.evidence : ''));

    /* A band conflict is a hard block: no text input can override it. */
    var cb1 = customComp({ name: 'CoolStore', form: 'liquid', storeMin: 0, storeMax: 10, density: '1.0 g/cm³', vp: 1, miscibility: 'miscible', groups: ['G-ACID-WEAK'] });
    var cb2 = customComp({ name: 'WarmStore', form: 'liquid', storeMin: 20, storeMax: 30, density: '1.0 g/cm³', vp: 1, miscibility: 'miscible', groups: ['G-KETONE'] });
    var cbSt = gstate([{ id: cb1.id, pct: 50, mode: 'exact' }, { id: cb2.id, pct: 50, mode: 'exact' }], { custom: [cb1, cb2], flash: 30, complete: true, fields: { controlledArrangement: 'Separate climate-controlled rooms for each component.' } });
    var cbM = compute(cbSt);
    var a27 = cbM.storage.conflict === true && cbM.validity.verdict === 'blocked' &&
      cbM.validity.findings.some(function (f) { return f.ruleId === 'C-BAND' && f.verdict === 'blocked'; }) &&
      !D.validityExportAllowed(cbM).allowed;
    push('VG-A27', 'Storage-band conflict is a hard block that no controlled-arrangement text can override', a27,
      'Conflict ' + cbM.storage.conflict + ' · verdict ' + cbM.validity.label + ' · C-BAND present ' +
      cbM.validity.findings.some(function (f) { return f.ruleId === 'C-BAND'; }) + ' · export ' + D.validityExportAllowed(cbM).allowed);

    /* A discarded flash value only blocks while a flash point is actually
       required; on a non-flammable product it is a note, never a block. */
    var sfSt = gstate([{ id: 'water', pct: 100, mode: 'exact' }], { flash: -18, balance: 'water', complete: true });
    sfSt.flashFor = 'acetone:70|ethanol:30';
    var sfM = compute(sfSt);
    var sfNotReq = sfM.physical.required === false && sfM.physical.staleFlash === true &&
      !sfM.validity.findings.some(function (f) { return f.ruleId === 'D-FLASH-STALE'; });
    var sfFlSt = gstate([{ id: 'acetone', pct: 70, mode: 'exact' }, { id: 'ethanol', pct: 30, mode: 'exact' }], { flash: -18, complete: true });
    sfFlSt.flashFor = 'methanol:100';
    var sfFlM = compute(sfFlSt);
    var sfFlReq = sfFlM.physical.required === true && sfFlM.physical.staleFlash === true &&
      sfFlM.validity.findings.some(function (f) { return f.ruleId === 'D-FLASH-STALE'; });
    push('VG-A28', 'A discarded flash point blocks only when a flash point is actually required', sfNotReq && sfFlReq,
      'Water 100 % with stale flash: required ' + sfM.physical.required + ', D-FLASH-STALE ' +
      sfM.validity.findings.some(function (f) { return f.ruleId === 'D-FLASH-STALE'; }) +
      ' · flammable mixture with stale flash: required ' + sfFlM.physical.required + ', D-FLASH-STALE ' +
      sfFlM.validity.findings.some(function (f) { return f.ruleId === 'D-FLASH-STALE'; }) + '.');

    /* A hazard class the engine cannot model must block, never be ignored. */
    var umC = customComp({ name: 'UnmodelledTox', form: 'liquid', groups: ['G-ORGANIC-FUEL'], density: '1 g/cm³', vp: 1, miscibility: 'miscible' });
    umC.unmodelled = ['Carc. 2 (H351)'];
    var umM = compute(gstate([{ id: umC.id, pct: 50, mode: 'exact' }, { id: 'acetone', pct: 50, mode: 'exact' }], { custom: [umC], flash: -18, complete: true }));
    var a29 = umM.validity.verdict === 'undetermined' && umM.validity.missing.some(function (m) { return m.code === 'D-UNMODELLED'; });
    push('VG-A29', 'A hazard class the engine cannot model stays UNDETERMINED (never silently ignored)', a29,
      'Verdict ' + umM.validity.label + ' · unmodelled ' + (umM.unmodelled || []).join('; ') +
      ' · missing ' + umM.validity.missing.filter(function (m) { return m.code === 'D-UNMODELLED'; }).length);

    return out;
  };

  D.gateValidate = function (M) {
    var out = [];
    function vg(id, title, pass, evidence, remedy, section) {
      out.push({ id: id, title: title, status: pass ? 'pass' : 'fail', evidence: evidence, remedy: pass ? 'No action.' : remedy, section: section || 10 });
    }
    var v = M && M.validity;
    var states = ['blocked', 'undetermined', 'conditional', 'viable'];
    vg('VG1', 'Four-state verdict only (BLOCKED / CONDITIONAL / VIABLE / UNDETERMINED)',
      !!v && states.indexOf(v.verdict) >= 0 && (v.gateList || []).length === 5,
      v ? 'Verdict ' + v.label + '; five gate records present.' : 'No validity record.',
      'Run D.validityGate and keep the four-state vocabulary.', 10);

    var combine = [D.gateCombine(['viable', 'blocked']), D.gateCombine(['viable', 'undetermined']), D.gateCombine(['viable', 'conditional']), D.gateCombine(['viable', 'viable'])];
    vg('VG2', 'Precedence is BLOCKED > UNDETERMINED > CONDITIONAL > VIABLE',
      combine.join(',') === 'blocked,undetermined,conditional,viable',
      'Combine test: ' + combine.join(' > ') + '.',
      'Fix the precedence ladder in D.gateCombine.', 10);

    var unknown = fixtureCompute('undeterminedGroup', D.gateFixtures.undeterminedGroup);
    vg('VG3', 'UNDETERMINED never collapses into VIABLE',
      unknown.validity.verdict === 'undetermined' && !D.validityExportAllowed(unknown).allowed,
      'Undeclared reactive group: verdict ' + unknown.validity.label + ', export allowed ' + D.validityExportAllowed(unknown).allowed + '.',
      'Treat missing group data as undetermined and block authoring.', 10);

    var noPairTable = !D.PAIR_TEXT && !D.BLEND_RULES && !D.SEED_REACT && typeof D.reactiveGroups === 'function' && D.GATE_RULES.length === 26;
    vg('VG4', 'No pair-enumeration lookup; fixed group x group matrix only',
      noPairTable,
      'PAIR_TEXT=' + !!D.PAIR_TEXT + '; BLEND_RULES=' + !!D.BLEND_RULES + '; SEED_REACT=' + !!D.SEED_REACT + '; GATE_RULES=' + D.GATE_RULES.length + '; matrix groups=' + D.GATE_GROUPS.length + '.',
      'Remove any component-pair table and route all chemistry through R01-R26.', 10);

    var blocked = fixtureCompute('blockedHcl', D.gateFixtures.blockedHcl);
    var chemicalFindings = blocked.validity.findings.filter(function (f) { return f.gate === 'A'; });
    var traced = chemicalFindings.every(function (f) {
      return ((/^R\d\d$/.test(f.ruleId) && RULE_BY_ID[f.ruleId]) || (/^S0\d$/.test(f.ruleId) && SELF_BY_ID[f.ruleId])) &&
        f.title && f.effect && f.basis && f.standard;
    }) && chemicalFindings.length > 0;
    vg('VG5', 'Every chemical finding names a documented R01-R26 (or S01-S05 self-hazard) rule and its basis',
      traced,
      'H₂O₂/HCl Gate A findings: ' + chemicalFindings.map(function (f) { return f.ruleId + ' ' + f.title; }).join('; ') + '.',
      'Attach a rule ID, title, effect and basis to every Gate A finding.', 10);

    var conf = blocked.validity.confidence;
    vg('VG6', 'Every verdict carries a confidence record: gates run, data tiers, missing data',
      !!(conf && conf.gatesRun.length === 5 && conf.dataTiers && Array.isArray(conf.missingData) && Array.isArray(conf.sources)),
      'Gates ' + conf.gatesRun.map(function (g) { return g.id + ':' + g.status; }).join(', ') + '; tiers A' + conf.dataTiers.A + '/B' + conf.dataTiers.B + '/C' + conf.dataTiers.C + '; missing ' + conf.missingData.length + '.',
      'Populate the confidence record from the five gate records.', 16);

    var fakeA = { c: { name: 'Fuel A', id: 'fake-a', groups: ['G-KETONE'], classes: ['stotSe3'], form: 'liquid', densityNum: 0.8, vp: 2, miscibility: 'miscible', storeMin: 0, storeMax: 30 } };
    var fakeB = { c: { name: 'Fuel B', id: 'fake-b', groups: ['G-KETONE'], classes: [], form: 'liquid', densityNum: 0.81, vp: 2, miscibility: 'miscible', storeMin: 0, storeMax: 30 } };
    var toxA = D.gateGroupFindings([{ c: fakeA.c, pct: 50 }, { c: fakeB.c, pct: 50 }]);
    fakeA.c.classes = []; fakeB.c.classes = ['carc1B'];
    var toxB = D.gateGroupFindings([{ c: fakeA.c, pct: 50 }, { c: fakeB.c, pct: 50 }]);
    vg('VG7', 'Gate A chemistry depends on reactive groups, never on toxicology fields',
      toxA.length === toxB.length && toxA.map(function (f) { return f.ruleId; }).join() === toxB.map(function (f) { return f.ruleId; }).join(),
      'Same groups, different health classes: ' + toxA.length + ' vs ' + toxB.length + ' findings.',
      'Remove any health-class input from Gate A.', 10);

    var unknownMisc = D.makeCustom({ name: 'Unknown miscibility liquid', form: 'liquid', inert: true, inertGroup: true, density: '0.9 g/cm³', vp: 3, miscibility: 'unknown', waterMiscibility: 'unknown' });
    var um = gstate([{ id: 'water', pct: 70, mode: 'exact' }, { id: unknownMisc.id, pct: 30, mode: 'exact' }], { flash: '', balance: 'water', custom: [unknownMisc], complete: true });
    var umM = compute(um);
    vg('VG8', 'Unknown miscibility forces Gate B to UNDETERMINED',
      umM.validity.gates.B.missing.length > 0 && umM.validity.verdict === 'undetermined',
      'Gate B ' + umM.validity.gates.B.status + '; missing ' + umM.validity.gates.B.missing.map(function (m) { return m.code; }).join(', ') + '.',
      'Ask for miscibility or keep the verdict undetermined.', 10);

    var h2o2 = fixtureCompute('conditionalBase', D.gateFixtures.conditionalBase);
    var trace = h2o2.validity.gates.D.traces.filter(function (t) { return /ammonium nitrate/i.test(t.substance) && t.pct === 0.006; })[0];
    vg('VG9', 'Gate D trace check keeps the H₂O₂ stabiliser at 0.006 %, below 0.1 %',
      !!trace && trace.belowPointOne,
      trace ? trace.substance + ' at ' + trace.pct + ' % in ' + trace.component + '; below 0.1 % = ' + trace.belowPointOne + '.' : 'Trace not reported.',
      'Report stabiliser traces even below the 0.1 % display threshold.', 3);

    var regA = fixtureCompute('viableAe', D.gateFixtures.viableAe);
    var usSt = D.gateFixtures.viableAe(); usSt.region = 'us'; usSt.fields.productCode = 'US-VG'; usSt.fields.ufi = '';
    var regB = compute(usSt);
    vg('VG10', 'Gate D reruns on a region/use change but never alters toxicology',
      regA.validity.toxicologyFingerprint === regB.validity.toxicologyFingerprint && regA.hCodes.join() === regB.hCodes.join() && regA.validity.evaluatedFor.region !== regB.validity.evaluatedFor.region,
      'Global ' + regA.hCodes.join(', ') + ' vs US ' + regB.hCodes.join(', ') + '; Gate D region ' + regA.validity.evaluatedFor.region + ' → ' + regB.validity.evaluatedFor.region + '.',
      'Keep Gate D inputs out of the classification and hazard records.', 15);

    var usTrade = gstate([{ id: 'acetone', pct: 70, mode: 'exact' }, { id: 'ethanol', pct: 30, mode: 'trade' }], { flash: -18, region: 'us', complete: true });
    usTrade.components[1].hi = 30;
    usTrade.components[1].lo = 10;
    var tradeM = compute(usTrade);
    var bandBad = tradeM.validity.gates.E.findings.filter(function (f) { return f.ruleId === 'E-HCS-BAND'; });
    vg('VG11', 'Gate E validates US HCS 2024 trade-secret bands',
      bandBad.length === 0,
      'US trade-secret row hi=30 % is on the HCS band ladder; Gate E ' + tradeM.validity.gates.E.status + '.',
      'Require an HCS 2024 band upper bound for a US trade-secret row.', 3);

    var glove = (M.sections || []).reduce(function (a, s) { return a.concat(s.fields); }, []).filter(function (f) { return f.id === 'gloveBreakthrough'; })[0];
    var pristine = typeof D.defaultState === 'function' ? D.defaultState() : { fields: {} };
    /* Mode-aware (Part 6): in mixture mode glove breakthrough is a mandatory
       manual REQUIRED field, never seeded. In substance mode with a
       published glove record it is CONFIRM — a proposal the user adopts or
       replaces, still never seeded into state (pristine default stays ''). */
    var gloveSub = (M.mode === 'substance' && typeof D.gateSubstanceConfirms === 'function')
      ? D.gateSubstanceConfirms(M).filter(function (cf) { return cf.id === 'gloveBreakthrough'; })[0]
      : null;
    var gloveOk = !!glove && String(pristine.fields.gloveBreakthrough || '') === '' &&
      (gloveSub ? glove.state === 'CONFIRM' : (glove.state === 'REQUIRED' || glove.active === false));
    vg('VG12', 'Glove breakthrough is never seeded: manual REQUIRED in mixtures, published CONFIRM in substances',
      gloveOk,
      glove ? 'Mode ' + (M.mode || 'mixture') + ' · §8.2 gloveBreakthrough state ' + glove.state + (gloveSub ? ' (published: ' + gloveSub.published + ')' : '') + '; default value "' + String(pristine.fields.gloveBreakthrough || '') + '".' : 'Field missing.',
      'Do not seed a glove value: require manual entry for a mixture, or offer the published substance value for adoption.', 8);

    var viable = fixtureCompute('viableAe', D.gateFixtures.viableAe);
    var blockExp = D.validityExportAllowed(blocked), undExp = D.validityExportAllowed(unknown), okExp = D.validityExportAllowed(viable);
    vg('VG13', 'Hard precondition: BLOCKED/UNDETERMINED blocks every PDF export',
      !blockExp.allowed && !undExp.allowed && okExp.allowed,
      'Blocked export ' + blockExp.allowed + '; undetermined export ' + undExp.allowed + '; viable export ' + okExp.allowed + '.',
      'Check the validity verdict before every export path, including voluntary and audit.', 16);

    var custom = D.makeCustom({ name: 'No group test', formula: 'Zz', form: 'liquid' });
    vg('VG14', 'A custom component without a reactive group is Tier C and forces UNDETERMINED',
      custom.tier === 'C' && custom.groupsKnown === false && !D.gateGroupsKnown(custom),
      'Tier ' + custom.tier + '; groupsKnown ' + custom.groupsKnown + '; decidable ' + D.gateGroupsKnown(custom) + '; inferred ' + (custom.reactive || []).join(', ') + '.',
      'Never default an undeclared custom group to inert; ask for it.', 3);

    var a1 = a1Cached();
    var a1ok = a1.length >= 5 && a1.every(function (t) { return t.pass; });
    var delta = null;
    try { if (!A1_DELTA_CACHE) A1_DELTA_CACHE = D.a1Delta(viable); delta = A1_DELTA_CACHE; } catch (e) { delta = null; }
    vg('VG15', 'A1 behaviours preserved: legal gate, first aid, measured FP, Tier C, compare view',
      a1ok && delta && delta.rows.length === 16 && !!M.gate && typeof D.a1FirstAid === 'function',
      'A1 acceptance ' + a1.filter(function (t) { return t.pass; }).length + '/' + a1.length + '; compare rows ' + (delta ? delta.rows.length : 0) + '; A1 legal gate ' + (M.gate ? M.gate.status : 'missing') + '.',
      'Restore the A1 acceptance set and Compare & Explain before release.', 16);

    return out;
  };
})();
