#!/usr/bin/env node
/* Beyond the Formula: check the chemistry the page carries, without a browser.

   The page's script is run here against a stand-in for the browser, and then asked for its own
   data. Every formula is recounted from the atoms that are actually drawn, compared with the
   formula PubChem gives for that compound, and every reaction on the page is balanced again.

       node tools/beyondtheformula/check_page.js
*/
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = path.resolve(__dirname, '../..');
const html = fs.readFileSync(path.join(REPO, 'beyondtheformula.html'), 'utf8');

let fails = 0;
function check(cond, msg) { console.log((cond ? '  ok: ' : 'FAIL: ') + msg); if (!cond) fails++; }

/* ---- the file itself ---- */
check(html.startsWith('<!DOCTYPE html>'), 'the page starts with its doctype');
check((html.match(/<script>/g) || []).length === 1 && (html.match(/<\/script>/g) || []).length === 1, 'one script block');
check((html.match(/<style>/g) || []).length === 1 && (html.match(/<\/style>/g) || []).length === 1, 'one style block');
check(!/[\u2080-\u208e]/.test(html), 'no Unicode subscripts: every formula is set with real subscripts');
for (const m of html.matchAll(/https:\/\/meridian-one-jet\.vercel\.app\/([\w-]+\.html)/g)) {
  if (!fs.existsSync(path.join(REPO, m[1]))) check(false, 'link to a page that is not in the repository: ' + m[1]);
}
check(true, 'every link to the site points at a page in the repository');

/* ---- run the script against a stand-in browser ---- */
const js = html.slice(html.indexOf('<script>') + 8, html.indexOf('</script>'));
const stub = () => new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? undefined : k === 'nodeType' ? 1 : k === 'length' ? 0 : stub()),
  apply: () => stub(), construct: () => stub(), set: () => true, has: () => true,
});
const sent = [];
const store = {};
const ctx = vm.createContext({
  document: stub(), console, Math, JSON, Object, Array, Number, String, Set, Map, Symbol, Date, RegExp,
  location: { hash: '' }, window: {}, setTimeout: () => 0, requestAnimationFrame: () => 0,
  localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
  fetch: url => { sent.push(String(url)); return { catch: () => {} }; }, encodeURIComponent,
});
vm.runInContext(js, ctx, { filename: 'beyondtheformula.html <script>' });
const get = expr => vm.runInContext(expr, ctx);
const { MOL, ELS, QUIZ, QUIZ_DEEP, PATH, CHAINS, HIDDEN, BENCH, TUGS, LOG, SLUG, EQS, BRIDGE, STAGE_META } =
  get('({ MOL, ELS, QUIZ, QUIZ_DEEP, PATH, CHAINS, HIDDEN, BENCH, TUGS, LOG, SLUG, EQS, BRIDGE, STAGE_META })');
const parseF = get('parseF'), writeF = get('writeF'), sugarFormula = get('sugarFormula');
check(SLUG === 'beyondtheformula', 'the page reports progress under its own name');

/* ---- every molecule: recount it from its atoms ---- */
const VAL = { H: 1, C: 4, N: 3, O: 2 };
/* Molecular formulas as PubChem gives them (looked up 18 Dec 2026), with the compound's CID. */
const PUBCHEM = {
  water:   ['H2O', 962],          co2:     ['CO2', 280],
  ethanol: ['C2H6O', 702],        ethanolZ: ['C2H6O', 702],      dme: ['C2H6O', 8254],
  glucose: ['C6H12O6', 79025],    ethene:  ['C2H4', 6325],
  trp:     ['C11H12N2O2', 6305],  htp:     ['C11H12N2O3', 439280], ser: ['C10H12N2O', 5202],
};
function parts(mol) {            // the separate molecules in a picture, each as a count of atoms
  const n = mol.a.length, seen = new Array(n).fill(-1), out = [];
  for (let s = 0; s < n; s++) {
    if (seen[s] >= 0) continue;
    const q = [s], c = {}; seen[s] = out.length;
    while (q.length) {
      const i = q.pop(); c[mol.a[i][0]] = (c[mol.a[i][0]] || 0) + 1;
      for (const b of mol.b) if (b[0] === i || b[1] === i) { const j = b[0] === i ? b[1] : b[0]; if (seen[j] < 0) { seen[j] = out.length; q.push(j); } }
    }
    out.push(writeF(c));
  }
  return out;
}
for (const [key, mol] of Object.entries(MOL)) {
  const sum = mol.a.map(() => 0);
  for (const b of mol.b) { sum[b[0]] += b[2]; sum[b[1]] += b[2]; }
  const bad = mol.a.findIndex((a, i) => sum[i] !== VAL[a[0]]);
  check(bad < 0, `${key}: every atom makes exactly its number of bonds (H 1, O 2, N 3, C 4)` + (bad < 0 ? '' : ` — atom ${bad} ${mol.a[bad][0]} has ${sum[bad]}`));
  const ps = parts(mol);
  if (key === 'ethwater') { check(ps.join(' + ') === 'C2H6O + H2O', 'ethwater: an ethanol molecule and a water molecule, drawn side by side'); continue; }
  check(ps.length === 1 && ps[0] === mol.f, `${key}: the atoms drawn add up to ${mol.f}` + (ps[0] === mol.f ? '' : ` — drawn: ${ps.join(' + ')}`));
  check(PUBCHEM[key] && PUBCHEM[key][0] === mol.f && PUBCHEM[key][1] === mol.cid, `${key}: ${mol.f} is PubChem's formula for CID ${mol.cid}`);
}

/* ---- the reactions on the page balance ---- */
const add = (...fs_) => { const c = {}; for (const [k, f] of fs_) for (const [e, n] of Object.entries(parseF(f))) c[e] = (c[e] || 0) + k * n; return writeF(c); };
check(add([1, MOL.glucose.f]) === add([2, MOL.ethanol.f], [2, MOL.co2.f]), 'fermentation: C6H12O6 = 2 C2H6O + 2 CO2');
check(add([1, 'CH4'], [2, 'O2']) === add([1, MOL.co2.f], [2, MOL.water.f]), 'burning methane: CH4 + 2 O2 = CO2 + 2 H2O');
/* stage 1 asks for one number in each of two equations: only the right number balances, and each wrong one gets a true reply */
const eqSide = get('eqSide'), sideF = (side, k) => add(...side.map(([n, f]) => [n === '?' ? k : n, f]));
check(EQS.length === 2 && EQS.map(e => e.id).join() === 'burn,yeast', 'stage 1: two equations, methane burning and fermentation');
for (const t of EQS) {
  check([1, 2, 3].filter(k => sideF(t.left, k) === sideF(t.right, k)).join() === String(t.ans), `stage 1 "${t.id}": of 1, 2 and 3 only ${t.ans} balances the equation`);
  check(JSON.stringify(eqSide(t.left, t.ans)) === JSON.stringify(parseF(sideF(t.left, t.ans))) || writeF(eqSide(t.left, t.ans)) === sideF(t.left, t.ans), `stage 1 "${t.id}": the page counts the atoms of a side as this check does`);
  for (const k of [1, 3]) {
    get(`S = freshState(); S.s1.step = ${EQS.indexOf(t) + 1}; s1Pick(${k});`);
    const msg = get('S.s1.msg'), a = eqSide(t.left, k), b = eqSide(t.right, k);
    const said = msg.match(/^(\w+): (\d+) went in and (?:only )?(\d+) came out/);
    const el = said && Object.keys(ELS).find(e => ELS[e].name === said[1].toLowerCase());
    check(!!said && (a[el] || 0) === Number(said[2]) && (b[el] || 0) === Number(said[3]) && a[el] !== b[el] && !get('S.s1.ok.' + t.id),
      `stage 1 "${t.id}" with ${k}: the reply names an atom that really does not balance — ${msg}`);
  }
  get(`S = freshState(); S.s1.step = ${EQS.indexOf(t) + 1}; s1Pick(${t.ans});`);
  check(get('!!S.s1.ok.' + t.id) && get('S.s1.msg') === '', `stage 1 "${t.id}": ${t.ans} is accepted`);
}
check(get('S.done[1]') === true && get('S.logged.has("parts")'), 'stage 1 is done once the second equation balances');
get('S = freshState(); s1Big(0);'); const big0 = get('S.s1.msg'); get('s1Big(1);'); const big1 = get('S.s1.msg'); get('s1Big(2);');
check(big0.length > 20 && big1.length > 20 && big0 !== big1 && get('!!S.s1.ok.big') && 2 * parseF(MOL.ethanol.f).H === 12, 'stage 1: 2 C2H6O holds 12 hydrogen atoms; 6 and 8 each get their own reply');
check([1, 2, 3, 4, 5].every(n => BRIDGE[n] && BRIDGE[n].length === 3 && BRIDGE[n].slice(0, 2).every(t => t.length > 30)) && STAGE_META[0].label === 'Balance',
  'every stage before the quiz says what it takes from Meet the Molecule and what it adds');
check(add([1, MOL.trp.f], [1, 'O']) === MOL.htp.f, 'step 1: tryptophan + O = 5-HTP');
check(add([1, MOL.htp.f], [-1, 'CO2']) === MOL.ser.f, 'step 2: 5-HTP − CO2 = serotonin');
check(PATH.a.opts[PATH.a.ans] === MOL.htp.f && PATH.b.opts[PATH.b.ans] === MOL.ser.f, 'the answers of the two pathway questions are those formulas');
for (let n = 1; n <= 4; n++) check(sugarFormula(n) === add([n, MOL.glucose.f], [-(n - 1), 'H2O']), `a chain of ${n} glucose is ${sugarFormula(n)}: ${n} glucose minus ${n - 1} water`);
check(sugarFormula(2) === 'C12H22O11' && CHAINS.sugar.opts[CHAINS.sugar.ans] === 'C12H22O11', 'two glucose joined are C12H22O11 (maltose, PubChem CID 439186), and that is the answer asked for');
check(add([2, MOL.ethanol.f], [-1, 'H2O']) === 'C4H10O', 'deeper: 2 C2H6O − H2O = C4H10O (diethyl ether, PubChem CID 3283)');
check(add([1, MOL.ethanol.f], [-1, 'H2O']) === MOL.ethene.f, 'deeper: C2H6O − H2O = C2H4 (ethene)');

/* ---- masses quoted on the page ---- */
const mass = f => Object.entries(parseF(f)).reduce((s, [e, n]) => s + n * ELS[e].m, 0);
check(mass(MOL.glucose.f) === 180 && mass(MOL.ethanol.f) === 46 && mass('C12H22O11') === 342, 'with H 1, C 12, O 16: glucose 180, ethanol 46, the pair of glucoses 342');
check(js.includes('6×12 + 12×1 + 6×16 = 180') && js.includes('2×12 + 6×1 + 16 = 46'), 'the two sums in the deeper layer are written out as computed');

/* ---- the rule the page teaches, against the page's own table ---- */
for (const e of ['H', 'O', 'N', 'C']) check(ELS[e].val === ELS[e].shell - ELS[e].own, `${ELS[e].name}: ${ELS[e].own} outer electrons, full at ${ELS[e].shell}, so ${ELS[e].val} bond${ELS[e].val > 1 ? 's' : ''}`);
const EN = { H: 2.20, C: 2.55, N: 3.04, O: 3.44, Na: 0.93, Cl: 3.16 };       // Pauling
for (const [e, v] of Object.entries(EN)) check(Number(ELS[e].en) === v && Math.abs(Number(ELS[e].pull) - v) <= 0.051, `${e}: electronegativity ${ELS[e].en}, shown rounded as ${ELS[e].pull}`);
for (const [pair, gap] of [['C–H', 0.35], ['N–H', 0.84], ['C–O', 0.89], ['O–H', 1.24], ['Na · Cl', 2.23]]) {
  const [a, b] = pair.split(/–| · /), d = Math.abs(EN[a] - EN[b]);
  check(Math.abs(d - gap) < 0.005 && js.includes(`'${gap.toFixed(2)}'`), `${pair}: the gap in the table, ${gap.toFixed(2)}, is the difference of the two values`);
}

/* ---- hidden hydrogens: the answers are counted from the drawing ---- */
for (const q of HIDDEN) {
  const i = MOL.trp.tags[q.tag];
  const nH = MOL.trp.b.filter(b => (b[0] === i || b[1] === i) && MOL.trp.a[b[0] === i ? b[1] : b[0]][0] === 'H').length;
  check(MOL.trp.a[i][0] === 'C' && nH === q.ans, `tryptophan, carbon "${q.tag}": ${nH} hydrogen${nH === 1 ? '' : 's'} on it, and the answer is ${q.ans}`);
}
const shown = MOL.trp.a.filter((a, i) => a[0] === 'H' && MOL.trp.a[a[3]][0] !== 'C').length;
check(shown === 4 && parseF(MOL.trp.f).H === 12 && MOL.trp.a.length === 27, 'tryptophan: 27 atoms, 12 hydrogens, 4 of them on N or O and so written in the skeleton');
const ohs = MOL.glucose.a.filter((a, i) => a[0] === 'H' && MOL.glucose.a[a[3]][0] === 'O').length;
check(ohs === 5 && MOL.glucose.a.length === 24, 'glucose: 24 atoms and five O–H groups');

/* ---- the bench: both ways of joining C2H6O, and the ways that cannot use six hydrogens ---- */
function bench(bonds, gives) {
  get('S = freshState(); S.stage = 2; S.s2.task = 4; bReset();');
  for (const [a, b] of bonds) get(`bTap(${a}); bTap(${b});`);
  get('bToFill();');
  for (const i of gives) get(`bTap(${i});`);
  return get('({ built: S.s2.built, ok: !!S.s2.ok.c2h6o, msg: S.s2.msg, hs: S.s2.hs.length, phase: S.s2.phase, logged: [...S.logged], done: S.done[2] })');
}
let r = bench([[0, 2], [2, 1]], [0, 0, 0, 2, 2, 1]);
check(r.ok && r.built === 'ethanol' && r.hs === 6 && r.logged.includes('isomer'), 'bench: C–C–O with six hydrogens is recognised as ethanol');
r = bench([[0, 1], [1, 2]], [0, 0, 0, 2, 2, 2]);
check(r.ok && r.built === 'ether' && r.hs === 6, 'bench: C–O–C with six hydrogens is recognised as dimethyl ether');
r = bench([[0, 2], [0, 2], [2, 1]], [0, 0, 2, 1]);
check(!r.ok && r.hs === 4 && /still waiting/.test(r.msg), 'bench: with a double bond only four hydrogens fit, and the page says why');
r = bench([[0, 2], [2, 1], [1, 0]], [0, 0, 2, 2]);
check(!r.ok && r.hs === 4 && /still waiting/.test(r.msg), 'bench: with a ring only four hydrogens fit');
r = bench([[0, 2]], []);
check(r.phase === 'join' && /Not one piece/.test(r.msg), 'bench: hydrogens are not handed out before the three big atoms are one piece');
get('S = freshState(); S.stage = 2; S.s2.task = 1; bReset(); bTap(1); bTap(2); bTap(1); bTap(0);');
check(get('S.s2.msg').includes('Hydrogen is full') && get('Object.keys(S.s2.bonds).length') === 1 && !get('S.s2.ok.h2o'),
  'bench: if the two hydrogens of water are joined to each other, oxygen is refused and the page says why');
get('bCut("1-2"); bTap(0); bTap(1); bTap(0); bTap(2);');
check(get('!!S.s2.ok.h2o'), 'bench: undo that bond, and water can be finished');
get('S = freshState(); S.stage = 2; S.s2.task = 3; bReset(); bTap(1); bTap(0); bTap(1); bTap(2);');
check(!get('S.s2.ok.co2'), 'bench: O–C–O with single bonds is not finished');
get('bTap(1); bTap(0); bTap(1); bTap(2);');
check(get('S.s2.ok.co2') && get('S.logged.has("share")'), 'bench: O=C=O is finished, and the idea is logged');

/* ---- questions ---- */
for (const [name, list] of [['core', QUIZ], ['deeper', QUIZ_DEEP]]) {
  const okShape = list.every(q => q.opts.length === 4 && new Set(q.opts).size === 4 && q.a >= 0 && q.a < 4 && q.why.length > 20);
  check(okShape, `${name} quiz: ${list.length} questions, four different options each, an answer and an explanation`);
}
check(QUIZ.length === 6 && QUIZ_DEEP.length === 5, 'six core questions and five deeper ones');
check(new Set(QUIZ.concat(QUIZ_DEEP).map(q => q.a)).size >= 3, 'the right answer is not always in the same place');
check(/3 CO2/.test(QUIZ[0].q) && QUIZ[0].opts[QUIZ[0].a] === String(3 * parseF('CO2').O), 'quiz 1: 3 CO2 holds 6 oxygen atoms');
check(QUIZ_DEEP[0].opts[QUIZ_DEEP[0].a] === mass(MOL.glucose.f) + ' g/mol', 'deeper 1: the molar mass asked for is the computed one');
for (const [k, c] of Object.entries(CHAINS)) check(c.opts.length === 4 && c.no.length === 4 && c.no[c.ans] === '' && c.no.every((t, i) => i === c.ans || t.length > 10), `chain "${k}": every wrong answer has its own reply`);
for (const t of TUGS) check(t.opts.length === 3 && t.no[t.ans] === '' && t.no.every((x, i) => i === t.ans || x.length > 10), `tug "${t.id}": every wrong answer has its own reply`);
check(LOG.length === 7 && BENCH.length === 5, 'seven ideas to collect, five molecules to build');

/* ---- what is sent to the Science Map ---- */
store['meridian-kid'] = JSON.stringify({ name: 'Test', code: '0000' });
get('S = freshState(); DEEP = false; S.stage = 6; QUIZ.forEach((q, i) => { S.s6.ans[i] = i === 0 ? (q.a + 1) % 4 : q.a; }); check6();');
check(sent.length === 1 && /type=quiz/.test(sent[0]) && decodeURIComponent(sent[0]).includes('id=beyondtheformula:5/6:1'), 'a failed attempt is logged as beyondtheformula:5/6:1, and no award is sent');
get('S.s6 = { ans: {}, checked: false }; QUIZ.forEach((q, i) => { S.s6.ans[i] = q.a; }); check6();');
check(sent.length === 3 && decodeURIComponent(sent[1]).includes('id=beyondtheformula:6/6:ok') && /type=trainer&id=beyondtheformula&/.test(sent[2]), 'a full score is logged and the trainer is awarded as "beyondtheformula"');
get('DEEP = true; S.s6 = { ans: {}, checked: false }; quizList().forEach((q, i) => { S.s6.ans[i] = q.a; }); check6();');
check(sent.length === 4 && decodeURIComponent(sent[3]).includes('id=beyondtheformula-deep:11/11:ok'), 'the deeper round is logged under beyondtheformula-deep, and the award is not sent twice');

console.log(fails ? `\n${fails} check(s) FAILED` : '\nall checks passed');
process.exit(fails ? 1 : 0);
