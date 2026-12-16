/* Headless verification harness for the SDS Dynamic engine.
   Usage: node scripts/verify.js
   Loads the engine modules (same order as SDS_Sections1-16_Dynamic.html,
   minus the DOM modules) into a vm sandbox and asserts the gate invariants.
   Exits non-zero on any failure. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const JS = path.join(ROOT, 'assets', 'js');
const ORDER = [
  'sds-dynamic-data.js',
  'sds-dynamic-components.js',
  'sds-dynamic-engine.js',
  'sds-dynamic-a1.js',
  'sds-dynamic-gate.js',
  'sds-dynamic-sections1.js',
  'sds-dynamic-sections2.js',
  'sds-dynamic-supplier.js',
  'sds-dynamic-upgrades.js'
];

const store = {};
const sandbox = {
  console,
  window: {},
  localStorage: {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: k => { delete store[k]; }
  },
  document: {
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: () => ({ style: {}, classList: { add() {}, remove() {} }, addEventListener() {} }),
    body: {},
    addEventListener() {}
  },
  navigator: { userAgent: 'node' },
  alert: () => {},
  setTimeout, clearTimeout
};
sandbox.window.localStorage = sandbox.localStorage;
sandbox.window.document = sandbox.document;
sandbox.self = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

for (const f of ORDER) {
  vm.runInContext(fs.readFileSync(path.join(JS, f), 'utf8'), sandbox, { filename: f });
}

const SDSD = sandbox.window.SDSD;
let failures = 0;
function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${JSON.stringify(actual)}${ok ? '' : ` (expected ${JSON.stringify(expected)})`}`);
}

try {
  const tests = SDSD.runTests();
  const passed = tests.filter(t => t.pass).length;
  check('runTests', `${passed}/${tests.length}`, `${tests.length}/${tests.length}`);
  tests.filter(t => !t.pass).forEach(t => console.log('  FAILED TEST: ' + (t.name || t.id || t.title || JSON.stringify(t))));

  const ga = SDSD.gateAcceptance();
  check('gateAcceptance', `${ga.filter(t => t.pass).length}/${ga.length}`, `${ga.length}/${ga.length}`);
  ga.filter(t => !t.pass).forEach(t => console.log('  FAILED VG TEST: ' + (t.name || t.label || t.id || JSON.stringify(t))));

  const a1 = SDSD.a1Acceptance();
  check('a1Acceptance', `${a1.filter(t => t.pass).length}/${a1.length}`, `${a1.length}/${a1.length}`);
  a1.filter(t => !t.pass).forEach(t => console.log('  FAILED A1 TEST: ' + (t.name || t.label || t.id || JSON.stringify(t))));

  const up = SDSD.upgrades.acceptance();
  check('upgradesAcceptance', `${up.filter(t => t.pass).length}/${up.length}`, `${up.length}/${up.length}`);
  up.filter(t => !t.pass).forEach(t => console.log('  FAILED UP TEST: ' + (t.label || t.id || JSON.stringify(t)) + ' :: ' + (t.detail || '')));

  const v = SDSD.validate(SDSD.compute(SDSD.gateFixtures.viableAe()));
  check('validate(viableAe).passes', v.passes, 38);

  check('gateMatrix().ruleCount', SDSD.gateMatrix().ruleCount, 26);
  check('GATE_RULES.length', SDSD.GATE_RULES.length, 26);
  check('GATE_GROUPS.length', SDSD.GATE_GROUPS.length, 23);
  check('selfRules (S01-S05, not in GATE_RULES)', SDSD.gateMatrix().selfRules.map(r => r.id).join(','), 'S01,S02,S03,S04,S05');

  const def = SDSD.compute(SDSD.defaultState());
  console.log(`INFO default verdict: ${def.validity.verdict} (started=${def.validity.started})`);
  console.log(`INFO viable fixture verdict: ${SDSD.compute(SDSD.gateFixtures.viableAe()).validity.verdict}`);
} catch (e) {
  failures++;
  console.log('ERROR ' + e.stack);
}

process.exit(failures ? 1 : 0);
