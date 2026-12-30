#!/usr/bin/env node
/* Checks on Code.gs, run with Node against a stand-in for the Google services (gas_mock.js):

       node tools/progress/test_backend.js

   It walks the script through what happens in the real sheet: a teacher's old Students
   sheet, personal links, trainers reporting a full score, a student handing in a task,
   a teacher writing a row by hand, and the "Completed" table that comes out of it. */
const fs = require('fs'), path = require('path');
const { load, Sheet } = require('./gas_mock');
/* The list of tasks is built with the map. Counts are read from it, so a new trainer on the map does not break these checks. */
const CAT = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'tasks-15-18.json'), 'utf8'));
const N_TASKS = CAT.goals.reduce((a, x) => a + x.tasks.length, 0);

let fails = 0, n = 0;
function check(cond, msg) { n++; if (!cond) { fails++; console.log('FAIL: ' + msg); } else console.log('  ok: ' + msg); }
const col = (rows, name) => rows[0].indexOf(name);
const isDate = v => Object.prototype.toString.call(v) === '[object Date]';   /* the script runs in its own realm */
const byName = (rows, who) => rows.find(r => r[0] === who);

/* ---------- 1. the sheet as it is today: Name | Code only ---------- */
let g = load({ fetch: 'ok' });
g.make('Students', [['Name', 'Code'], ['Ada', '7342'], ['Boris', '0815'], ['Chen', '5501'], ['Kid Eleven', '2222']]);

check(JSON.stringify(g.get({ mode: 'ping' })) === '{"ok":true,"v":2,"rev":"2026-12-29a"}', 'ping answers with version 2 and the edition of the file');
let r = g.get({ name: 'ada', code: '7342' });
check(r.ok && r.name === 'Ada' && Array.isArray(r.keys) && r.keys.length === 0, 'name + code still sign in, as the trainers do');
r = g.get({ name: 'Ada', code: '0000' });
check(!r.ok && r.error === 'auth' && r.v === 2, 'a wrong code is refused, and the answer carries the version');
r = g.get({ name: 'Boris', code: '815' });
check(r.ok, 'a code the sheet turned into a number (0815 -> 815) signs in as before');
r = g.get({ key: 'AAAABBBBCCCC', map: '15-18' });
check(!r.ok && r.error === 'auth', 'an unknown key is refused');
r = g.get({ key: 'short' });
check(!r.ok && r.error === 'auth', 'a key that is too short is refused');
const jp = g.raw({ mode: 'ping', callback: 'cb1;alert(1)' });
check(jp.text === 'cb1alert1({"ok":true,"v":2,"rev":"2026-12-29a"})' && jp.mime === 'js', 'JSONP callback name is cleaned');

/* ---------- 2. personal links ---------- */
g.run('makeLinks');
let st = g.rows('Students');
check(['Name', 'Code', 'Key', 'Group', 'Link'].every(h => st[0].includes(h)), 'makeLinks adds the Key, Group and Link columns to the old sheet');
check(st.slice(1).every(row => row[col(st, 'Key')] === ''), 'no key is made for a student without a Group');
check(/4 student\(s\) have no Group/.test(g.log.toasts.join(' ')), 'the teacher is told to fill in Group');
check(String(byName(st, 'Ada')[1]) === '7342', 'existing codes are left alone');

['Ada', 'Boris', 'Chen'].forEach(who => { g.sheet('Students')._set(st.findIndex(row => row[0] === who) + 1, col(st, 'Group') + 1, '15–18'); });
g.sheet('Students')._set(st.findIndex(row => row[0] === 'Kid Eleven') + 1, col(st, 'Group') + 1, 'STEM club');
g.sheet('Students').appendRow(['Dana', '', '', '15-18', '']);
g.run('makeLinks');
st = g.rows('Students');
const keyOf = who => String(byName(st, who)[col(st, 'Key')]);
const keys = ['Ada', 'Boris', 'Chen', 'Dana'].map(keyOf);
check(keys.every(k => /^[A-HJ-NP-TV-Z2-9]{12}$/.test(k)), 'each 15-18 student gets a 12-character key without look-alike letters: ' + keys[0]);
check(new Set(keys).size === 4, 'the keys are all different');
check(byName(st, 'Ada')[col(st, 'Link')] === 'https://meridian-one-jet.vercel.app/goals-map-15-18.html#me=' + keyOf('Ada'), 'the link opens the 15-18 map with the key');
check(keyOf('Kid Eleven') === '', 'a student whose group is no map of the site gets no key (a group written with a long dash counts as 15-18)');
check(!g.sheet('Completed 11–14') && !g.sheet('Tasks 11–14'), 'a sheet whose students are all 15-18 gets no tabs for the 11-14 map');
check(/^\d{4}$/.test(String(byName(st, 'Dana')[1])), 'a new student without a code gets a four-digit one for the trainers');
const before = keyOf('Ada');
g.run('makeLinks');
check(keyOf('Ada') === String(byName(g.rows('Students'), 'Ada')[col(st, 'Key')]) && before === keyOf('Ada'), 'running makeLinks again does not change an existing key');
check(g.sheet('Checks') && g.rows('Checks')[0].join('|') === 'When|Student|Map|Goal|Way|Task|Status|Score|Link|Handed in|Note|By|Task id', 'the Checks sheet exists with its columns');
check(g.rows('Completed 15–18') && g.rows('Completed 15–18')[0].join('|') === 'Goal|Unit|Strand|Name|Mastery row|Done by|Taught?|On the map|Ada|Boris|Chen|Dana', 'makeLinks also builds "Completed" with a column for every student of the group');

const ADA = keyOf('Ada'), BORIS = keyOf('Boris');
r = g.get({ key: ADA.toLowerCase().replace(/(.{4})/g, '$1-'), map: '15-18' });
check(r.ok && r.name === 'Ada' && String(r.code) === '7342' && r.checks.length === 0 && r.v === 2, 'a key signs in (typed in any case, with dashes) and returns name, code and checks');

/* ---------- 3. a trainer reports a full score ---------- */
r = g.get({ name: 'Ada', code: '7342', action: 'mark', type: 'trainer', id: 'buildtheprotein' });
check(r.ok && r.key === 'trainer:buildtheprotein' && r.new === true, 'the trainer achievement is recorded as before');
let ck = g.rows('Checks');
const c = name => col(ck, name);
let mine = ck.slice(1).filter(row => row[c('Student')] === 'Ada');
check(mine.length === 2 && mine.map(x => x[c('Goal')]).sort().join() === 'U3.A1,U3.K1', 'and it becomes "done" on both goals the trainer hangs on (U3.K1, U3.A1)');
check(mine.every(x => x[c('Status')] === 'done' && x[c('By')] === 'trainer' && x[c('Way')] === 'trainer' && x[c('Task id')] === 't:buildtheprotein' && x[c('Map')] === '15-18' && isDate(x[c('When')])), 'each row says: done, by the trainer, with a date');
g.get({ name: 'Ada', code: '7342', action: 'mark', type: 'trainer', id: 'buildtheprotein' });
check(g.rows('Checks').length === ck.length, 'the same trainer reported twice adds nothing');
g.get({ name: 'Kid Eleven', code: '2222', action: 'mark', type: 'trainer', id: 'buildtheprotein' });
check(g.rows('Checks').length === ck.length, 'a student of no map gets the achievement but no row in Checks');
r = g.get({ name: 'Ada', code: '7342', action: 'mark', type: 'quiz', id: 'buildtheprotein:5/6:2' });
check(r.ok && r.quiz && g.rows('Quiz log').length === 2, 'quiz attempts are still logged');
/* Three wrong answers out of six. Written as “3, 4, 6” the list was read by the real sheet as a date
   and shown as “3, 4, 2006” (seen on 21 Dec 2026): each number carries a Q, which no sheet takes for a date. */
r = g.get({ name: 'Ada', code: '7342', action: 'mark', type: 'quiz', id: 'readthemirror:3/6:3,4,6' });
let ql = g.rows('Quiz log'), qrow = ql[ql.length - 1];
check(r.ok && qrow[col(ql, 'Wrong questions')] === 'Q3, Q4, Q6' && qrow[col(ql, 'Score')] === 3 && qrow[col(ql, 'Total')] === 6 && qrow[col(ql, 'Trainer')] === 'readthemirror',
  'an attempt with three wrong answers is logged as 3 of 6 with “Q3, Q4, Q6”, as text: ' + JSON.stringify(qrow[col(ql, 'Wrong questions')]));
check(ql[1][col(ql, 'Wrong questions')] === 'Q2', 'one wrong answer reads “Q2”');
g.get({ name: 'Boris', code: '815', action: 'mark', type: 'quiz', id: 'readthemirror:4/6:1,2' });
g.get({ name: 'Boris', code: '815', action: 'mark', type: 'quiz', id: 'readthemirror:6/6:ok' });
ql = g.rows('Quiz log');
check(ql[ql.length - 2][col(ql, 'Wrong questions')] === 'Q1, Q2' && ql[ql.length - 1][col(ql, 'Wrong questions')] === '' && ql[ql.length - 1][col(ql, 'Score')] === 6,
  'two wrong answers read “Q1, Q2”; a full score leaves the cell empty');
let qs = g.rows('Quiz stats'), qsr = byName(qs, 'readthemirror');
const qv = h => (col(qs, h) < 0 ? undefined : qsr[col(qs, h)]);
check(qsr && qv('Attempts') === 3 && qv('Perfect') === 1 && qv('Q1 errors') === 1 && qv('Q2 errors') === 1 && qv('Q3 errors') === 1 && qv('Q4 errors') === 1 && qv('Q6 errors') === 1 && qv('Q5 errors') === undefined,
  'Quiz stats counts for the trainer: 3 attempts, 1 perfect, one error each on Q1, Q2, Q3, Q4 and Q6, no column for Q5');
check(g.rows('Checks').length === ck.length, 'a quiz attempt alone, even a perfect one, adds no row to Checks: that is the trainer’s report');
r = g.post({ name: 'Boris', code: '815', type: 'trainer', id: 'index' });
check(r.ok && g.rows('Checks').length === ck.length, 'a trainer that hangs on no 15-18 goal adds no row');

r = g.get({ key: ADA, map: '15-18' });
check(r.checks.length === 2 && r.checks.every(x => x.status === 'done' && x.task === 't:buildtheprotein' && /^\d{4}-\d\d-\d\d$/.test(x.when)) && r.keys.includes('trainer:buildtheprotein'), 'the student sees both on the map');

let done = g.rows('Completed 15–18');
check(done && done[0].join('|') === 'Goal|Unit|Strand|Name|Mastery row|Done by|Taught?|On the map|Ada|Boris|Chen|Dana', '"Completed 15–18": goals down, the 15-18 students across');
check(done.length === 69 && CAT.goals.length === 68, 'one row per goal: 68');
const rowOf = (t, goal) => t.find(x => x[0] === goal);
const at = (t, goal, column) => rowOf(t, goal)[t[0].indexOf(column)];          /* a cell of "Completed", by goal and column name */
check(/^✓ trainer: Build the Protein · \d{1,2} [A-Z][a-z]{2}$/.test(at(done, 'U3.K1', 'Ada')), 'the cell says what was done and when: "' + at(done, 'U3.K1', 'Ada') + '"');
check(rowOf(done, 'U3.K1')[5] === '1 of 4' && rowOf(done, 'U1.K1')[5] === '0 of 4', '"Done by" counts students');
check(rowOf(done, 'U1.K1')[4] === 10 && rowOf(done, 'U2.K1')[4] === 38, 'the mastery sheet row of each goal is there');
check(g.sheet('Tasks 15–18') && g.rows('Tasks 15–18').length === N_TASKS + 1, 'a copy of the task list (' + N_TASKS + ' tasks) is kept in the sheet');

/* ---------- 4. a student hands in a task on the map ---------- */
r = g.get({ key: ADA, map: '15-18', action: 'done', goal: 'U6.A2', task: 'a:family-genealogical-chart', link: 'https://docs.google.com/document/d/abc123/edit' });
check(r.ok && r.checks.some(x => x.goal === 'U6.A2' && x.status === 'done' && x.by === 'student' && x.way === 'artefact' && x.work === 'https://docs.google.com/document/d/abc123/edit'), 'an assignment handed in with a link is recorded as done by the student');
ck = g.rows('Checks');
let row = ck.find(x => x[c('Goal')] === 'U6.A2');
check(row[c('Handed in')] === 'https://docs.google.com/document/d/abc123/edit' && /family-genealogical-chart\.pdf$/.test(row[c('Link')]) && /^Family genealogical chart/.test(row[c('Task')]), 'the row keeps the task, its file and the handed-in link in separate columns');
check(/✓ artefact: Family genealogical chart · /.test(at(g.rows('Completed 15–18'), 'U6.A2', 'Ada')), 'and shows in "Completed"');
r = g.get({ key: ADA, map: '15-18', action: 'undo', goal: 'U6.A2', task: 'a:family-genealogical-chart' });
check(r.ok && !r.checks.some(x => x.goal === 'U6.A2') && !g.rows('Checks').some(x => x[c('Goal')] === 'U6.A2'), 'the student can take the mark back');
check(at(g.rows('Completed 15–18'), 'U6.A2', 'Ada') === '', 'and it leaves "Completed"');

r = g.get({ key: ADA, map: '15-18', action: 'done', goal: 'U3.K1', task: 'e' });
check(!r.ok && r.error === 'teacher', 'a goal’s standard check cannot be self-marked');
r = g.get({ key: ADA, map: '15-18', action: 'done', goal: 'U3.K1', task: 't:copycode' });
check(!r.ok && r.error === 'teacher', 'a trainer cannot be self-marked');
r = g.get({ key: ADA, map: '15-18', action: 'done', goal: 'U3.K1', task: 'a:nothing' });
check(!r.ok && r.error === 'unknown task', 'a task the map does not have is refused');
r = g.get({ key: ADA, map: '15-18', action: 'done', goal: 'U6.A2', task: 'a:family-genealogical-chart', link: '=IMPORTRANGE("x")' });
check(!r.ok && r.error === 'bad link', 'a "link" that is not a link is refused (nothing that starts with = reaches the sheet)');
r = g.get({ key: ADA, map: '15-18', action: 'done', goal: 'U6.A2; DROP', task: 'e' });
check(!r.ok && r.error === 'bad request', 'a malformed goal code is refused');
r = g.get({ key: 'ZZZZZZZZZZZZ', map: '15-18', action: 'done', goal: 'U6.A2', task: 'a:family-genealogical-chart' });
check(!r.ok && r.error === 'auth', 'no write without a valid key');

/* ---------- 5. the teacher writes rows by hand ---------- */
g.sheet('Checks').appendRow(['', 'Boris', '', 'u3.k1', '', '', 'checked', 7, '', '', 'Order right; name the enzymes.', '', '']);
g.edit('Checks');
ck = g.rows('Checks');
row = ck[ck.length - 1];
check(row[c('Map')] === '15-18' && row[c('Goal')] === 'U3.K1' && row[c('Way')] === 'test' && row[c('Task id')] === 'e' && row[c('By')] === 'teacher' && isDate(row[c('When')]), 'three cells (Student, Goal, Status) are enough: the rest fills in');
check(row[c('Task')] === 'Quiz + oral walk-through of DNA → RNA → protein with cards.', 'the task is the goal’s Evidence line, word for word');
check(/^✓✓ test · \d{1,2} [A-Z][a-z]{2} · 7\/10$/.test(at(g.rows('Completed 15–18'), 'U3.K1', 'Boris')), 'checked by the teacher, with a score: "' + at(g.rows('Completed 15–18'), 'U3.K1', 'Boris') + '"');
r = g.get({ key: BORIS, map: '15-18' });
check(r.checks.length === 1 && r.checks[0].status === 'checked' && r.checks[0].score === 7 && r.checks[0].note === 'Order right; name the enzymes.', 'the student sees the check, the score and the note');

g.sheet('Checks').appendRow(['', 'Boris', '', 'U2.A2', 'artefact', 'Home version: photo of the set-up and your graph', '', '', 'https://classroom.google.com/c/xyz', '', '', '', '']);
g.sheet('Checks').appendRow(['', 'Boris', '', 'U6.K2', 'oral', 'Explain the two maps on Thursday’s call', '', '', '', '', '', '', '']);
g.edit('Checks');
ck = g.rows('Checks');
const custom = ck.find(x => x[c('Goal')] === 'U2.A2'), oral = ck.find(x => x[c('Goal')] === 'U6.K2');
check(/^c[0-9a-f]{8}$/.test(custom[c('Task id')]) && custom[c('Status')] === 'planned' && custom[c('By')] === 'teacher', 'a task written for one student gets its own id and starts as planned');
check(at(g.rows('Completed 15–18'), 'U2.A2', 'Boris') === '○ artefact: Home version: photo of the set-up and your… (planned)', 'planned shows as planned in "Completed"');
r = g.get({ key: BORIS, map: '15-18' });
check(r.checks.some(x => x.goal === 'U2.A2' && x.status === 'planned' && x.link === 'https://classroom.google.com/c/xyz' && x.title.startsWith('Home version')), 'the student sees the individual task with its link');
r = g.get({ key: BORIS, map: '15-18', action: 'done', goal: 'U2.A2', task: custom[c('Task id')], link: 'https://photos.app.goo.gl/q1w2e3' });
ck = g.rows('Checks');
row = ck.find(x => x[c('Goal')] === 'U2.A2');
check(r.ok && row[c('Status')] === 'done' && row[c('By')] === 'student' && row[c('Handed in')] === 'https://photos.app.goo.gl/q1w2e3' && row[c('Link')] === 'https://classroom.google.com/c/xyz', 'handing it in keeps the teacher’s link and adds the student’s');
check(ck.filter(x => x[c('Goal')] === 'U2.A2').length === 1, 'in the same row, not a new one');
r = g.get({ key: BORIS, map: '15-18', action: 'undo', goal: 'U2.A2', task: custom[c('Task id')] });
row = g.rows('Checks').find(x => x[c('Goal')] === 'U2.A2');
check(r.ok && row[c('Status')] === 'planned' && row[c('Handed in')] === '', 'undo puts a teacher’s task back to planned instead of deleting it');
r = g.get({ key: BORIS, map: '15-18', action: 'done', goal: 'U6.K2', task: oral[c('Task id')] });
check(!r.ok && r.error === 'teacher', 'an oral check written for a student is recorded by the teacher, not by the student');

/* the teacher marks it checked: the student can no longer change it */
g.get({ key: BORIS, map: '15-18', action: 'done', goal: 'U2.A2', task: custom[c('Task id')] });
const rowNo = g.rows('Checks').findIndex(x => x[c('Goal')] === 'U2.A2') + 1;
g.sheet('Checks')._set(rowNo, c('Status') + 1, 'checked');
g.edit('Checks');
g.get({ key: BORIS, map: '15-18', action: 'undo', goal: 'U2.A2', task: custom[c('Task id')] });
g.get({ key: BORIS, map: '15-18', action: 'done', goal: 'U2.A2', task: custom[c('Task id')] });
check(g.rows('Checks')[rowNo - 1][c('Status')] === 'checked', 'once checked by the teacher, the student cannot undo or re-mark it');

/* a planned trainer becomes done when the trainer reports */
g.sheet('Checks').appendRow(['', 'Chen', '', 'U6.A2', 'trainer', 'Trace the Trait', 'planned', '', '', '', '', '', 't:tracethetrait']);
g.edit('Checks');
g.get({ name: 'Chen', code: '5501', action: 'mark', type: 'trainer', id: 'tracethetrait' });
row = g.rows('Checks').find(x => x[c('Student')] === 'Chen' && x[c('Goal')] === 'U6.A2');
check(row[c('Status')] === 'done' && row[c('By')] === 'trainer' && g.rows('Checks').filter(x => x[c('Student')] === 'Chen').length === 1, 'a trainer the teacher had planned turns to done in its own row');

/* ---------- 6. where the class is: covered / now / ahead ---------- */
const DONE = 'Completed 15–18';
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const tcol = () => g.rows(DONE)[0].indexOf('Taught?') + 1;            /* 1-based, as the sheet counts */
const rowNoOf = goal => g.rows(DONE).findIndex(x => x[0] === goal) + 1;
const teach = (goal, word) => g.sheet(DONE)._set(rowNoOf(goal), tcol(), word);

r = g.get({ action: 'class', map: '15-18' });
check(r.ok && same(r.covered, ['U3.K1']) && same(r.now, ['U3.A1', 'U2.A2', 'U6.K2', 'U6.A2']),
  'by the count alone: a goal done by half of the group (2 of 4) is covered; one that is planned, or done by fewer, is "now" (' + r.covered + ' / ' + r.now + ')');
check(same(Object.keys(r), ['ok', 'v', 'map', 'covered', 'now']) && r.covered.concat(r.now).every(x => /^U\d{1,2}\.[KAC]\d{1,2}$/.test(x)) && !/Ada|Boris|Chen|Dana|\d of \d/.test(JSON.stringify(r)),
  'the answer for the map holds goal codes only: no names, no counts');
let dn = g.rows(DONE);
check(at(dn, 'U3.K1', 'On the map') === 'covered' && at(dn, 'U3.A1', 'On the map') === 'now' && at(dn, 'U1.K1', 'On the map') === '' && at(dn, 'U3.K1', 'Done by') === '2 of 4',
  '"Completed" shows the same in its "On the map" column, next to "Done by"');

/* the teacher's word in Taught? is stronger than the count */
teach('U1.K1', 'yes'); teach('U1.K2', 'now'); teach('U1.K3', 'maybe'); teach('U1.A1', 'Да'); teach('U1.A2', true); teach('U3.K1', 'no'); teach('U6.K2', 'YES ');
g.edit(DONE);
r = g.get({ action: 'class', map: '15-18' });
check(same(r.covered, ['U1.K1', 'U1.A1', 'U1.A2', 'U6.K2']) && same(r.now, ['U1.K2', 'U3.A1', 'U2.A2', 'U6.A2']),
  'yes = covered (also in Russian, in any case, or a ticked box), now = now, no = ahead whatever the count says, an unknown word changes nothing (' + r.covered + ' / ' + r.now + ')');
dn = g.rows(DONE);
check(at(dn, 'U1.K1', 'On the map') === 'covered' && at(dn, 'U1.K2', 'On the map') === 'now' && at(dn, 'U3.K1', 'On the map') === '' && at(dn, 'U1.K3', 'On the map') === '',
  'an edit in Taught? updates "On the map" at once');
check(at(dn, 'U1.K1', 'Taught?') === 'yes' && at(dn, 'U1.K3', 'Taught?') === 'maybe' && at(dn, 'U1.A1', 'Taught?') === 'Да' && at(dn, 'U3.K1', 'Taught?') === 'no',
  'and what she wrote stays as she wrote it');

/* the script never writes into her column while the table keeps its goals */
const shDone = g.sheet(DONE), setCell = shDone._set.bind(shDone);
let touched = 0;
shDone._set = (rr, cc, v) => { if (cc === tcol() && rr > 1) touched++; return setCell(rr, cc, v); };
g.get({ key: ADA, map: '15-18', action: 'done', goal: 'U6.A2', task: 'a:family-genealogical-chart' });
g.sheet('Checks').appendRow(['', 'Dana', '', 'U3.A1', '', '', 'checked', 9, '', '', '', '', '']);
g.edit('Checks');
shDone._set = setCell;
dn = g.rows(DONE);
check(touched === 0 && at(dn, 'U1.K1', 'Taught?') === 'yes' && at(dn, 'U6.A2', 'Ada').startsWith('✓ artefact') && at(dn, 'U3.A1', 'Dana').startsWith('✓✓ problems'),
  'two more rebuilds (a hand-in, a teacher row) write around Taught?: not one cell of it is touched (' + touched + ')');
r = g.get({ action: 'class', map: '15-18' });
check(r.covered.includes('U3.A1') && r.covered.includes('U6.A2') && !r.now.includes('U3.A1'),
  'and the class view follows: U3.A1 and U6.A2 are now done by 2 of 4, so covered');

/* a sorted sheet, or a changed list of goals: the table is written whole and her words follow their goals */
const a1 = rowNoOf('U1.K1'), a2 = rowNoOf('U1.K2'), swap = shDone.rows[a1 - 1];
shDone.rows[a1 - 1] = shDone.rows[a2 - 1]; shDone.rows[a2 - 1] = swap;
g.edit(DONE);
dn = g.rows(DONE);
check(dn.slice(1).map(x => x[0]).join() === CAT.goals.map(x => x.id).join() && at(dn, 'U1.K1', 'Taught?') === 'yes' && at(dn, 'U1.K2', 'Taught?') === 'now' && at(dn, 'U1.K1', 'On the map') === 'covered' && at(dn, 'U1.K2', 'On the map') === 'now',
  'rows put out of order come back in the order of the goals, each with its own word');

/* the heading of her column is wiped or renamed by accident: her words are not lost with it */
shDone._set(1, tcol(), 'Пройдено?');
g.edit(DONE);
dn = g.rows(DONE);
check(dn[0][6] === 'Taught?' && at(dn, 'U1.K1', 'Taught?') === 'yes' && at(dn, 'U1.K2', 'Taught?') === 'now' && at(dn, 'U3.K1', 'Taught?') === 'no' && at(dn, 'U1.K1', 'On the map') === 'covered',
  'a renamed heading is put back and every word under it is kept');
shDone._set(1, 7, '');
g.get({ key: ADA, map: '15-18', action: 'undo', goal: 'U6.A2', task: 'a:family-genealogical-chart' });
dn = g.rows(DONE);
check(dn[0][6] === 'Taught?' && at(dn, 'U1.K1', 'Taught?') === 'yes' && at(dn, 'U6.K2', 'Taught?') === 'YES ' && !g.get({ action: 'class', map: '15-18' }).covered.includes('U6.A2'),
  'so is a wiped heading, on the next rebuild of any kind');
g.get({ key: ADA, map: '15-18', action: 'done', goal: 'U6.A2', task: 'a:family-genealogical-chart' });

/* a student leaves the group: no column of theirs is left, and half of the group is counted anew */
st = g.rows('Students');
const danaRow = st.findIndex(x => x[0] === 'Dana') + 1;
g.sheet('Students')._set(danaRow, col(st, 'Group') + 1, '');
g.run('rebuildAll');
dn = g.rows(DONE);
check(dn[0].join('|') === 'Goal|Unit|Strand|Name|Mastery row|Done by|Taught?|On the map|Ada|Boris|Chen' && at(dn, 'U3.A1', 'Done by') === '1 of 3',
  'a student taken out of the group leaves no column behind: ' + dn[0].slice(8).join(', '));
r = g.get({ action: 'class', map: '15-18' });
check(r.now.includes('U3.A1') && !r.covered.includes('U3.A1') && !r.covered.includes('U3.K1') && r.covered.includes('U1.K1'),
  'the count is taken again for three students (1 of 3 is not half), and her words still hold');
g.sheet('Students')._set(danaRow, col(st, 'Group') + 1, '15-18');
g.run('rebuildAll');
dn = g.rows(DONE);
check(dn[0].slice(8).join() === 'Ada,Boris,Chen,Dana' && at(dn, 'U3.A1', 'Dana').startsWith('✓✓ problems') && at(dn, 'U1.K1', 'Taught?') === 'yes',
  'and comes back with their column when the Group is written again');
const wd = g.sheet(DONE).widths;
check(wd[9] === 230 && wd[12] === 230 && wd[7] === 80 && wd[8] === 90 && wd[13] === undefined, 'every student column, also one added later, is wide enough to read; Taught? and "On the map" are narrow');
g.sheet(DONE).widths[9] = 400;
g.edit('Checks');
check(g.sheet(DONE).widths[9] === 400, 'a width the teacher set herself is not put back by a rebuild');

/* the answer is kept for ten minutes and replaced by every rebuild; with nothing kept it is worked out from the sheets */
const kept = JSON.stringify(g.get({ action: 'class', map: '15-18' }));
g.clearCache();
check(JSON.stringify(g.get({ action: 'class', map: '15-18' })) === kept && JSON.parse(kept).covered.length >= 5,
  'worked out afresh from the sheets, the class view is the same as the one kept by the last rebuild');

/* ---------- 7. the site is not reachable ---------- */
g.fetchMode = 'down'; g.clearCache();
r = g.get({ key: ADA, map: '15-18', action: 'done', goal: 'U10.A3', task: 'a:medical-detective-workbook' });
check(r.ok && r.checks.some(x => x.goal === 'U10.A3' && x.way === 'case'), 'with the site down, the copy of the task list kept in the sheet is used');
g.clearCache();
g.get({ name: 'Dana', code: String(byName(g.rows('Students'), 'Dana')[1]), action: 'mark', type: 'trainer', id: 'makebreak' });
check(g.rows('Checks').filter(x => x[c('Student')] === 'Dana' && x[c('By')] === 'trainer').map(x => x[c('Goal')]).sort().join() === 'U1.K2,U5.K1', 'and trainers still land on their goals');

/* earlier trainer results are carried over */
const g2 = load({ fetch: 'ok' });
g2.make('Students', [['Name', 'Code', 'Key', 'Group', 'Link'], ['Eli', '1111', '', '15-18', '']]);
g2.make('State', [['Name', 'trainer:copycode', 'open:U1.K1', 'trainer:eatsun'], ['Eli', new Date(2026, 10, 20), new Date(2026, 10, 21), new Date(2026, 10, 22)]]);
g2.run('rebuildAll');
const ck2 = g2.rows('Checks');
check(ck2.length === 3 && ck2.slice(1).map(x => x[3]).sort().join() === 'U3.K1,U3.K2', 'Rebuild carries trainers passed before this version into Checks (Copy the Code -> U3.K1, U3.K2)');
check(/1 trainer result|2 trainer result/.test(g2.log.toasts.join(' ')), 'and says so');
check(ck2.slice(1).every(x => isDate(x[0]) && x[0].getFullYear() === 2026 && x[0].getMonth() === 10 && x[0].getDate() === 20),
  'each carried-over row is dated the day the trainer was passed (20 Nov), not the day of the Rebuild');

/* nothing to fall back on: no crash, the achievement is still kept */
const g3 = load({ fetch: 'down' });
g3.make('Students', [['Name', 'Code', 'Key', 'Group', 'Link'], ['Fay', '3333', 'ABCDEFGHJKMN', '15-18', '']]);
r = g3.get({ name: 'Fay', code: '3333', action: 'mark', type: 'trainer', id: 'copycode' });
check(r.ok && r.keys.includes('trainer:copycode'), 'no task list at all: the trainer achievement is still recorded');
r = g3.get({ key: 'ABCDEFGHJKMN', map: '15-18', action: 'done', goal: 'U6.A2', task: 'a:family-genealogical-chart' });
check(!r.ok && r.error === 'unknown task', 'and a hand-in is refused cleanly rather than half-saved');
r = g3.get({ key: 'ABCDEFGHJKMN', map: 'nonsense' });
check(r.ok && r.map === '15-18', 'an unknown map name falls back to the 15-18 map');

/* the class view before anything was built, and with no task list at all */
const g5 = load({ fetch: 'ok' });
g5.make('Students', [['Name', 'Code', 'Key', 'Group', 'Link'], ['Gil', '4444', 'GKEYGKEYGKEY', '15-18', ''], ['Hana', '5555', 'HKEYHKEYHKEY', '15-18', ''], ['Ivo', '6666', 'JKEYJKEYJKEY', '15-18', '']]);
g5.get({ name: 'Gil', code: '4444', action: 'mark', type: 'trainer', id: 'copycode' });
g5.sheet('Completed 15–18') && delete g5.sheets['Completed 15–18'];
g5.clearCache();
r = g5.get({ action: 'class', map: '15-18' });
check(r.ok && r.covered.length === 0 && same(r.now, ['U3.K1', 'U3.K2']) && !g5.sheet('Completed 15–18'),
  'without a "Completed" sheet the class view is worked out from Checks alone (1 of 3: "now"), and reading it builds nothing');
g5.get({ name: 'Hana', code: '5555', action: 'mark', type: 'trainer', id: 'copycode' });
r = g5.get({ action: 'class', map: '15-18' });
check(same(r.covered, ['U3.K1', 'U3.K2']) && r.now.length === 0, 'a second student of three passes the trainer: its goals are covered (2 of 3)');
r = g3.get({ action: 'class', map: '15-18' });
check(r.ok && r.covered.length === 0 && r.now.length === 0, 'no task list at all: the class view is empty, not an error');

/* a sheet left by the first edition of this script (no Taught? column) is brought to the new layout */
const g6 = load({ fetch: 'ok' });
g6.make('Students', [['Name', 'Code', 'Key', 'Group', 'Link'], ['Kai', '7777', 'KKEYKKEYKKEY', '15-18', '']]);
g6.make('Completed 15–18', [['Goal', 'Unit', 'Strand', 'Name', 'Mastery row', 'Done by', 'Kai', 'Someone who left'], ['U1.K1', 'U1 · x', 'K', 'x', 10, '1 of 2', '✓ test', '✓ trainer: Old']]);
g6.run('rebuildAll');
const d6 = g6.rows('Completed 15–18');
check(d6[0].join('|') === 'Goal|Unit|Strand|Name|Mastery row|Done by|Taught?|On the map|Kai' && d6.length === 69 && d6[1][6] === '' && d6[1][8] === '' && !JSON.stringify(d6).includes('Old'),
  'the older table is rebuilt in the new layout, with nothing of the old columns left');

/* where the cache cannot be used at all, the script works without it */
const g7 = load({ fetch: 'ok' });
g7.make('Students', [['Name', 'Code', 'Key', 'Group', 'Link'], ['Lea', '8888', 'LKEYLKEYLKEY', '15-18', '']]);
g7.ctx.CacheService.getScriptCache = () => { throw new Error('You do not have permission to call CacheService.getScriptCache'); };
r = g7.get({ name: 'Lea', code: '8888', action: 'mark', type: 'trainer', id: 'copycode' });
const d7 = g7.rows('Completed 15–18');
check(r.ok && d7 && d7.length === 69 && same(g7.get({ action: 'class', map: '15-18' }).covered, ['U3.K1', 'U3.K2']),
  'with no cache at all a trainer still lands on its goals, "Completed" is built and the class view is right');
g7.sheet('Completed 15–18')._set(d7.findIndex(row => row[0] === 'U1.K1') + 1, 7, 'now');
g7.fetchMode = 'down';
g7.edit('Completed 15–18');
check(same(g7.get({ action: 'class', map: '15-18' }).now, ['U1.K1']),
  'and a word in Taught? is taken up by the sheet’s own trigger, which can reach neither the cache nor the site');

/* the menu */
const g4 = load();
g4.run('onOpen');
check(g4.log.menus.length === 1 && g4.log.menus[0].name === 'Science Map' && g4.log.menus[0].items.map(i => i.functionName).join() === 'makeLinks,rebuildAll,refreshTasks,rebuildTracks', 'the sheet gets a "Science Map" menu with four actions');

/* ---------- 8. the 11-14 group: its own sheet, the same script file ----------
   The sheet as it stands before the script is replaced: Students with Name | Code only, and the
   achievements of version 1 in State. Nothing of it may be lost, and the old requests must go on working. */
const CAT11 = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'tasks-11-14.json'), 'utf8'));
const goals11 = slug => CAT11.goals.filter(x => x.tasks.some(k => k.id === 't:' + slug)).map(x => x.id).sort();
const g8 = load({ fetch: 'ok' });
g8.make('Students', [['Name', 'Code'], ['Mila', '4821'], ['Noam', '0907'], ['Tess Teacher', '1111']]);
g8.make('State', [['Name', 'trainer:eatsun', 'open:U1.K1', 'trail:water'],
                  ['Mila', new Date(2026, 10, 12), new Date(2026, 10, 12), ''], ['Noam', '', '', new Date(2026, 10, 30)]]);
g8.make('Events', [['When', 'Name', 'Type', 'Id'], [new Date(2026, 10, 12), 'Mila', 'trainer', 'eatsun']]);
r = g8.get({ name: 'Mila', code: '4821' });
check(r.ok && r.keys.slice().sort().join() === 'open:U1.K1,trainer:eatsun', 'the old sheet: name + code sign in and the achievements of version 1 are all there');
r = g8.get({ name: 'Noam', code: '907', action: 'mark', type: 'open', id: 'U2.K1' });
check(r.ok && r.keys.includes('open:U2.K1') && r.keys.includes('trail:water'), 'the old maps go on marking what a student opened');
r = g8.get({ action: 'class', map: '11-14' });
check(r.ok && r.covered.length === 0 && r.now.length === 0 && g8.order.join() === 'Students,State,Events',
  'asked where the class is before any student has a group, the script answers "nowhere yet" and adds no tab: ' + g8.order.join());

g8.run('makeLinks');
st = g8.rows('Students');
check(['Key', 'Group', 'Link'].every(h => st[0].includes(h)) && /3 student\(s\) have no Group: write 15-18 or 11-14 /.test(g8.log.toasts.join(' ')),
  'Make personal links adds the columns and names both groups the teacher can write');
check(!g8.sheet('Completed 11–14') && !g8.sheet('Completed 15–18') && !g8.sheet('Tasks 11–14'), 'until a group is written, no Completed or Tasks tab is made');
/* the teacher types 11-14 for the two students; herself she leaves without a group */
['Mila', 'Noam'].forEach(who => g8.sheet('Students')._set(st.findIndex(row => row[0] === who) + 1, col(st, 'Group') + 1, '11-14'));
check(g8.rows('Students')[1][col(st, 'Group')] === '11-14', 'the Group column was made text by the first run, so a typed 11-14 stays 11-14');
g8.run('makeLinks');
st = g8.rows('Students');
const key8 = who => String(byName(st, who)[col(st, 'Key')]);
check(/^[A-HJ-NP-TV-Z2-9]{12}$/.test(key8('Mila')) && byName(st, 'Mila')[col(st, 'Link')] === 'https://meridian-one-jet.vercel.app/goals-map-11-14.html#me=' + key8('Mila'),
  'an 11-14 student gets a key and a link that opens the 11-14 map');
check(key8('Tess Teacher') === '', 'the teacher, who has no group, gets no key');
check(String(byName(st, 'Mila')[1]) === '4821' && String(byName(st, 'Noam')[1]).replace(/^0/, '') === '907', 'the codes the students already use are left alone');
check(g8.sheet('Completed 11–14') && g8.sheet('Tasks 11–14') && !g8.sheet('Completed 15–18') && !g8.sheet('Tasks 15–18'),
  'the sheet gets the tabs of its own map, 11-14, and none for 15-18');
let done11 = g8.rows('Completed 11–14');
check(done11[0].join('|') === 'Goal|Unit|Strand|Name|Mastery row|Done by|Taught?|On the map|Mila|Noam' && done11.length === CAT11.goals.length + 1,
  '"Completed 11–14" has the ' + CAT11.goals.length + ' goals of the 11-14 map and a column for each of its students');
check(g8.rows('Tasks 11–14').length === CAT11.goals.reduce((a, x) => a + x.tasks.length, 0) + 1, 'and "Tasks 11–14" lists every task of that map');

/* the trainer Mila passed in November is on her goals, with its own date */
g8.run('rebuildAll');
let ck8 = g8.rows('Checks');
const c8 = h => col(ck8, h);
let mila = ck8.slice(1).filter(x => x[c8('Student')] === 'Mila');
check(mila.map(x => x[c8('Goal')]).sort().join() === goals11('eatsun').join() && goals11('eatsun').length === 3,
  'Rebuild puts Eat the Sun, passed under version 1, on the three 11-14 goals it belongs to: ' + goals11('eatsun').join());
check(mila.every(x => x[c8('Map')] === '11-14' && x[c8('Status')] === 'done' && x[c8('By')] === 'trainer' && isDate(x[c8('When')]) && x[c8('When')].getMonth() === 10 && x[c8('When')].getDate() === 12),
  'each row says map 11-14 (as text), done, by the trainer, on 12 November when it was passed');
check(/3 trainer result/.test(g8.log.toasts.join(' ')), 'and the teacher is told that 3 results came from earlier sessions');

/* a key works on its own map only: goal codes repeat from map to map */
r = g8.get({ key: key8('Mila'), map: '11-14' });
check(r.ok && r.name === 'Mila' && r.map === '11-14' && r.group === '11-14' && r.checks.length === 3 && r.checks.every(x => x.when === '2026-11-12'),
  'the personal link signs in on the 11-14 map and shows the three checks with their date');
r = g8.get({ key: key8('Mila'), map: '15-18' });
check(!r.ok && r.error === 'auth' && r.v === 2, 'the same key is refused on the 15-18 map (U1.K1 there is another goal)');
r = g8.get({ key: key8('Mila') });
check(r.ok && r.map === '11-14', 'a request that names no map is about the student’s own');

/* a trainer reports for an 11-14 student: no map in the request, the script knows the group */
r = g8.get({ name: 'Noam', code: '907', action: 'mark', type: 'trainer', id: 'fourjars' });
ck8 = g8.rows('Checks');
let noam = ck8.slice(1).filter(x => x[c8('Student')] === 'Noam');
check(r.ok && noam.map(x => x[c8('Goal')]).sort().join() === goals11('fourjars').join() && noam.every(x => x[c8('Map')] === '11-14' && x[c8('Task id')] === 't:fourjars'),
  'a trainer finished by an 11-14 student is written on the 11-14 goals it belongs to: ' + goals11('fourjars').join());
r = g8.get({ name: 'Noam', code: '907', action: 'mark', type: 'trainer', id: 'copycode' });
check(r.ok && g8.rows('Checks').length === ck8.length, 'a trainer that hangs only on the 15-18 map adds no row for an 11-14 student');
done11 = g8.rows('Completed 11–14');
const row11 = id => done11.find(x => x[0] === id);
check(/✓ trainer: Eat the Sun · 12 Nov/.test(row11('U5.K1')[col(done11, 'Mila')]) && /✓ trainer: What DNA remembers/.test(row11('U2.K1')[col(done11, 'Noam')]) && row11('U2.K1')[col(done11, 'Done by')] === '1 of 2',
  '"Completed 11–14" shows both, each in its student’s column');
r = g8.get({ action: 'class', map: '11-14' });
check(same(r.covered, goals11('eatsun').concat(goals11('fourjars'))) && r.now.length === 0,
  'the class view of the 11-14 map: with two students, one is half of the group, so these goals are covered');
r = g8.get({ action: 'class', map: '15-18' });
check(r.ok && r.covered.length === 0 && r.now.length === 0 && !g8.sheet('Completed 15–18') && !g8.sheet('Tasks 15–18'), 'asked about the other map, this sheet has nothing to tell and makes no tab for it');

/* the student hands in the one file-task of the 11-14 map; the teacher writes a check by hand */
r = g8.get({ key: key8('Noam'), map: '11-14', action: 'done', goal: 'U9.A3', task: 'a:medical-detective-workbook', link: 'https://docs.example.org/workbook' });
check(r.ok && r.checks.some(x => x.goal === 'U9.A3' && x.status === 'done' && x.by === 'student' && x.work === 'https://docs.example.org/workbook'), 'a hand-in on the 11-14 map is recorded with its link');
g8.sheet('Checks').appendRow(['', 'Mila', '', 'u2.k1', '', '', 'checked', 8]);
g8.edit('Checks');
ck8 = g8.rows('Checks');
const hand = ck8[ck8.length - 1], ev11 = CAT11.goals.find(x => x.id === 'U2.K1').tasks.find(k => k.id === 'e');
check(hand[c8('Map')] === '11-14' && hand[c8('Goal')] === 'U2.K1' && hand[c8('Task')] === ev11.title && hand[c8('Way')] === ev11.way && hand[c8('Task id')] === 'e' && hand[c8('By')] === 'teacher',
  'a row the teacher writes with three cells is completed for the 11-14 map: its Evidence line, word for word');
check(g8.turned.length === 0, 'in the whole of this run the sheet read nothing the script wrote as a date: the map 11-14 stays text');

/* The trap, taken on purpose. The teacher added the Group heading herself and typed 11-14 before the script
   ever ran: to a sheet that is 14 November. And a Checks tab made by an earlier edition has no text column for Map. */
const g9 = load({ fetch: 'ok' });
g9.make('Students', [['Name', 'Code', 'Group'], ['Oren', '2468', '11-14'], ['Pia', '1357', '11–14']]);
check(isDate(g9.rows('Students')[1][2]) && g9.rows('Students')[2][2] === '11–14', 'typed into an ordinary cell, 11-14 becomes a date (with a long dash it does not)');
g9.make('Checks', [['When', 'Student', 'Map', 'Goal', 'Way', 'Task', 'Status', 'Score', 'Link', 'Handed in', 'Note', 'By', 'Task id']]);
r = g9.get({ name: 'Oren', code: '2468', action: 'mark', type: 'trainer', id: 'passthesun' });
let ck9 = g9.rows('Checks');
check(r.ok && ck9.length === 2 && ck9[1][3] === 'U6.K1' && isDate(ck9[1][2]), 'the group is read back out of the date: the trainer lands on the 11-14 goal (and here the sheet turned the written map into a date too)');
r = g9.get({ action: 'class', map: '11-14' });
check(same(r.covered, ['U6.K1']), 'and that row is still understood as a row of the 11-14 map');
check(g9.turned.length === 1 && g9.turned[0].sheet === 'Checks' && g9.turned[0].text === '11-14', 'the stand-in noticed exactly that one cell');
g9.turned.length = 0;                       /* expected here; the check over all runs below is about everything else */
g9.run('makeLinks');
const st9 = g9.rows('Students');
check(st9[1][col(st9, 'Group')] === '11-14' && /goals-map-11-14\.html#me=/.test(st9[1][col(st9, 'Link')]) && /goals-map-11-14\.html#me=/.test(st9[2][col(st9, 'Link')]),
  'Make personal links writes the group back as text and gives both students their 11-14 links');
r = g9.get({ name: 'Pia', code: '1357', action: 'mark', type: 'trainer', id: 'passthesun' });
ck9 = g9.rows('Checks');
check(r.ok && ck9.length === 3 && ck9[2][2] === '11-14' && g9.turned.length === 0, 'after that menu run the Map column is text, and the next row keeps 11-14 as written');

/* one sheet for both groups, should a teacher ever want it: each map gets its own tabs and its own students */
const g10 = load({ fetch: 'ok' });
g10.make('Students', [['Name', 'Code', 'Key', 'Group', 'Link'], ['Rita', '1212', '', '15–18', ''], ['Sami', '3434', '', '11–14', '']]);
g10.run('makeLinks');
check(g10.rows('Completed 15–18')[0].slice(8).join() === 'Rita' && g10.rows('Completed 11–14')[0].slice(8).join() === 'Sami', 'two groups in one sheet: each Completed table has the students of its own group');
r = g10.get({ name: 'Sami', code: '3434', action: 'mark', type: 'trainer', id: 'readthetree' });
const ck10 = g10.rows('Checks');
check(r.ok && ck10.length === 2 && ck10[1][2] === '11-14' && ck10[1][3] === 'U6.K2', 'Read the Tree hangs on both maps; for an 11-14 student it is written on the 11-14 goal only');

/* ---------- 12. individual tracks: what a student opens on the map, and the modules a student puts together ---------- */
const STATION = CAT.others.find(o => o.kind === 'station'), PRIZE = CAT.others.find(o => o.kind === 'prize');
check(CAT.others.length > 100 && STATION && PRIZE && CAT.goals.every(x => !CAT.others.some(o => o.id === x.id)),
  'the catalogue names the nodes that are no goals too (student stations, Nobel Prizes): ' + CAT.others.length);
const g11 = load({ fetch: 'ok' });
g11.make('Students', [['Name', 'Code', 'Key', 'Group', 'Link'], ['Ada', '7342', 'ADAKEYADAKEY', '15-18', ''], ['Boris', '5501', 'BRSKEYBRSKEY', '15-18', ''], ['Chen', '4410', 'CHNKEYCHNKEY', '15-18', '']]);
const ada = extra => g11.get(Object.assign({ key: 'ADAKEYADAKEY', map: '15-18' }, extra || {}));
const boris = extra => g11.get(Object.assign({ key: 'BRSKEYBRSKEY', map: '15-18' }, extra || {}));
const visitsOf = who => (g11.rows('Visits') || []).slice(1).filter(row => row[0] === who);
const vcol = name => g11.rows('Visits')[0].indexOf(name);
r = ada();
check(r.ok && r.track && r.track.on === false && r.track.seen === false && same(r.visits, []) && same(r.modules, []),
  'a signed-in student starts with recording off, not yet asked, nothing recorded and no modules');
r = ada({ action: 'seen', ev: 'U3.K1~o;U3.K1~m~trainer~Build the Protein' });
check(!r.ok && r.error === 'off' && !g11.sheet('Visits'), 'before the student switches recording on, what the map reports is refused and nothing is written');
r = ada({ action: 'track', on: '0' });
check(r.ok && r.track.on === false && r.track.seen === true && !g11.sheet('Visits'), '“Not now” is remembered as an answer, and still nothing is recorded');
r = ada({ action: 'track', on: '1' });
check(r.ok && r.track.on === true && /^\d{4}-\d\d-\d\d$/.test(r.track.since), 'the student switches recording on: the answer says so, with the day');
check(ada().keys.every(k => !/^track/.test(k)) && g11.rows('State')[0].includes('track'), 'the switch is kept in State and is no achievement: the list of keys does not carry it');

r = ada({ action: 'seen', ev: ['U3.K1~o', 'U3.K1~m~trainer~Build the Protein', STATION.id + '~o', PRIZE.id + '~o', 'U99.K1~o', 'XX~o', 'U3.K1~x',
  'U3.K1~m~Trainer!~=HYPERLINK("http://x.example","y")', 'u3.k2~o'].join(';') });
let vs = visitsOf('Ada');
const vrow = id => vs.find(row => row[vcol('Node')] === id);
check(r.ok && vs.length === 4 && same(vs.map(row => row[vcol('Node')]), ['U3.K1', 'U3.K2', STATION.id, PRIZE.id]),
  'cards opened are written one row per station: goals, a student station and a Nobel Prize; what is no node of the map is dropped');
check(vrow('U3.K1')[vcol('Opens')] === 1 && vrow('U3.K1')[vcol('Materials')] === 2 && vrow('U3.K1')[vcol('Days')] === 1 && isDate(vrow('U3.K1')[vcol('First')]) && isDate(vrow('U3.K1')[vcol('Last')]),
  'one open, two materials, one day, with the dates');
check(vrow('U3.K1')[vcol('Materials opened')] === 'Build the Protein (trainer); HYPERLINK("http://x.example","y") (trainer)' &&
  g11.rows('Visits').every(row => row.every(v => typeof v !== 'string' || !/^[=+@]/.test(v))),
  'the materials are listed by title and kind, and a title that starts like a formula is written without its start');
check(vrow(STATION.id)[vcol('Kind')] === 'station' && vrow(STATION.id)[vcol('Name')] === STATION.label && vrow(PRIZE.id)[vcol('Kind')] === 'prize' && vrow(PRIZE.id)[vcol('Name')] === PRIZE.label &&
  vrow('U3.K1')[vcol('Name')] === CAT.goals.find(x => x.id === 'U3.K1').label, 'each row carries the name of its station, from the catalogue');
const mineNow = r.visits.find(v => v.node === 'U3.K1');
check(r.visits.length === 4 && mineNow.opens === 1 && mineNow.mats === 2 && mineNow.days === 1, 'and the student gets the same record back');

g11.sheet('Visits')._set(g11.rows('Visits').findIndex(row => row[0] === 'Ada' && row[vcol('Node')] === 'U3.K1') + 1, vcol('Last') + 1, new Date(Date.now() - 2 * 864e5));
r = ada({ action: 'seen', ev: 'U3.K1~o;U3.K1~m~trainer~Build the Protein' });
vs = visitsOf('Ada');
check(vs.length === 4 && vrow('U3.K1')[vcol('Opens')] === 2 && vrow('U3.K1')[vcol('Days')] === 2 && vrow('U3.K1')[vcol('Materials')] === 3 &&
  vrow('U3.K1')[vcol('Materials opened')] === 'Build the Protein (trainer) ×2; HYPERLINK("http://x.example","y") (trainer)',
  'coming back on another day adds a day; the same material opened again is counted on its line');
ada({ action: 'seen', ev: 'U3.K1~o' });
vs = visitsOf('Ada');
check(vrow('U3.K1')[vcol('Opens')] === 3 && vrow('U3.K1')[vcol('Days')] === 2, 'a second open on the same day adds an open, not a day');
r = boris({ action: 'seen', ev: 'U3.K1~o' });
check(!r.ok && r.error === 'off' && visitsOf('Boris').length === 0 && same(boris().visits, []), 'another student, who has not switched it on, is not recorded and sees nothing of Ada’s record');
r = g11.get({ action: 'class', map: '15-18' });
check(same(Object.keys(r), ['covered', 'map', 'now', 'ok', 'v']), 'what every visitor of the map gets is unchanged: goal codes only');

r = ada({ action: 'modules', mods: 'Genes and medicine~U3.K1,U3.K3,' + STATION.id + ',U3.K1;11-14~' + PRIZE.id });
let mo = g11.rows('Modules');
check(r.ok && r.modules.length === 2 && r.modules[0].name === 'Genes and medicine' && r.modules[0].nodes.join() === 'U3.K1,U3.K3,' + STATION.id && r.modules[1].name === '11-14' && r.modules[1].nodes.join() === PRIZE.id,
  'a student saves two modules: each is a name and a list of stations, a station named twice is kept once');
check(mo.length === 3 && mo[0].join('|') === 'Student|Map|Module|Stations|Names|Updated' && mo[1][3] === 'U3.K1, U3.K3, ' + STATION.id && mo[2][2] === '11-14' && !isDate(mo[2][2]) &&
  mo[1][4] === [CAT.goals.find(x => x.id === 'U3.K1').label, CAT.goals.find(x => x.id === 'U3.K3').label, STATION.label].join(' · '),
  'the Modules tab holds them with the names of the stations; a module the student called 11-14 stays a text');
r = boris({ action: 'modules', mods: 'DNA~U3.K1' });
check(r.ok && r.modules.length === 1 && ada().modules.length === 2, 'a module needs no recording: Boris saves one, and Ada’s are untouched');
const bad = ['A~U3.K1;B~U3.K1;C~U3.K1;D~U3.K1;E~U3.K1;F~U3.K1', 'A~U99.K1', '~U3.K1', 'A~U3.K1;a~U3.K2', 'A~', 'A~U3.K1~U3.K2',
  'A~' + CAT.goals.slice(0, 13).map(x => x.id).join(',')];
check(bad.every(m => { const x = ada({ action: 'modules', mods: m }); return !x.ok && x.error === 'bad request'; }) && ada().modules.length === 2,
  'refused whole, with nothing changed: more than five modules, a station that is not on the map, no name, one name twice, no station, more than twelve stations');
r = ada({ action: 'modules', mods: '=SUM(1)~U3.K1' });
check(r.ok && r.modules.length === 1 && r.modules[0].name === 'SUM(1)' && g11.rows('Modules').filter(row => row[0] === 'Ada').length === 1 && g11.rows('Modules').filter(row => row[0] === 'Boris').length === 1,
  'saving replaces the student’s own modules only, and a name that starts like a formula loses its start');
ada({ action: 'modules', mods: 'Genes and medicine~U3.K1,U3.K3' });

let tr = g11.rows('Tracks 15–18');
const trow = who => tr.find(row => row[0] === who);
check(tr[0].join('|') === 'Student|Trail recording|Last visit|Interest trail (most returned-to first)|Materials opened most|Modules' && tr.length === 4,
  'the teacher’s table by student has one row for every student of the group');
check(/^on \(since \d{4}-\d\d-\d\d\)$/.test(trow('Ada')[1]) && isDate(trow('Ada')[2]) && trow('Boris')[1] === 'not answered yet' && trow('Chen')[1] === 'not answered yet' && trow('Chen').slice(2).join('') === '',
  'it says whose recording is on and since when, and who has not answered yet');
check(trow('Ada')[3].split('\n')[0] === '1. ' + CAT.goals.find(x => x.id === 'U3.K1').label + ' [U3.K1] · 2 days · 3 opens · 3 materials' && trow('Ada')[3].split('\n').length === 1,
  'the interest trail lists the stations the student came back to, strongest first; a station opened once is not on it: ' + trow('Ada')[3].split('\n')[0]);
check(trow('Ada')[4].split('\n')[0] === 'Build the Protein (trainer) ×2' && trow('Ada')[5] === '★ Genes and medicine: ' + CAT.goals.find(x => x.id === 'U3.K1').label + ' [U3.K1]; ' + CAT.goals.find(x => x.id === 'U3.K3').label + ' [U3.K3]' &&
  /^★ DNA: /.test(trow('Boris')[5]), 'next to it stand the materials opened most and the student’s modules');
let it = g11.rows('Interest 15–18');
check(it[0].join('|') === 'Node|Unit|Kind|Name|Returned to by|In modules of|Ada|Boris|Chen' && it[1][0] === 'U3.K1' && it[1][4] === 1 && it[1][5] === 2 &&
  it[1][6] === '2 days · 3 opens · 3 materials\n★ Genes and medicine' && it[1][7] === '★ DNA' && it[1][8] === '',
  'the table by station puts first the station most students have in a module, with each student’s cell: ' + JSON.stringify(it[1].slice(4)));
check(it.length === 6 && it[2][0] === 'U3.K3' && it[2][5] === 1 && it.slice(1).every(row => row.length === 9), 'and it lists every station a student opened or put into a module, once');

r = ada({ action: 'track', on: '0' });
check(r.ok && r.track.on === false && r.visits.length === 4 && !ada({ action: 'seen', ev: 'U3.K2~o' }).ok && visitsOf('Ada').length === 4,
  'a pause keeps what is recorded, shows it to the student, and records nothing new');
tr = g11.rows('Tracks 15–18');
check(trow('Ada')[1] === 'paused', 'the teacher’s table says the recording is paused');
r = ada({ action: 'track', on: '0', erase: '1' });
check(r.ok && same(r.visits, []) && visitsOf('Ada').length === 0 && ada().modules.length === 1, 'the student erases the record: the rows are gone, the modules stay');
check(g11.rows('Events').some(row => row[1] === 'Ada' && row[2] === 'track' && /^15-18:off:erased 4$/.test(row[3])), 'and the Events tab keeps a line that it was switched off and erased');
tr = g11.rows('Tracks 15–18');
check(trow('Ada')[1] === 'off (said “not now”)' && trow('Ada')[3] === '' && /^★ Genes and medicine/.test(trow('Ada')[5]), 'the table follows: no trail, the modules still there');
g11.run('onOpen'); g11.run('rebuildTracks');
check(/Rebuilt: “Tracks 15–18” and “Interest 15–18”/.test(g11.log.toasts.join(' ')), 'the menu item rebuilds both tables on demand');
check(!g11.sheet('Tracks 11–14') && !g11.sheet('Interest 11–14'), 'and a sheet without students of the other map gets no tables for it');

/* the catalogue cannot be read at all: the report is taken by the shape of the code; with only the copy in the sheet (goals), stations and prizes are taken by shape */
const g12 = load({ fetch: 'down' });
g12.make('Students', [['Name', 'Code', 'Key', 'Group', 'Link'], ['Ada', '7342', 'ADAKEYADAKEY', '15-18', '']]);
g12.get({ key: 'ADAKEYADAKEY', map: '15-18', action: 'track', on: '1' });
r = g12.get({ key: 'ADAKEYADAKEY', map: '15-18', action: 'seen', ev: 'U3.K1~o;nonsense~o' });
check(r.ok && r.visits.length === 1 && r.visits[0].node === 'U3.K1' && g12.rows('Visits')[1][4] === '', 'with no task list to be had, a visit is still recorded, without the name of the station');
const g13 = load({ fetch: 'ok' });
g13.make('Students', [['Name', 'Code', 'Key', 'Group', 'Link'], ['Ada', '7342', 'ADAKEYADAKEY', '15-18', '']]);
g13.run('refreshTasks');
g13.fetchMode = 'down'; g13.clearCache();
g13.get({ key: 'ADAKEYADAKEY', map: '15-18', action: 'track', on: '1' });
r = g13.get({ key: 'ADAKEYADAKEY', map: '15-18', action: 'seen', ev: STATION.id + '~o;U3.K1~o;U99.K1~o' });
check(r.ok && same(r.visits.map(v => v.node), ['U3.K1', STATION.id]), 'with only the copy of the task list in the sheet: goals are known by it, a station by the shape of its code, an unknown goal is dropped');

/* ---------- over everything above: the sheet must keep the script's texts as texts ---------- */
const turned = load.all.reduce((a, e) => a.concat(e.turned), []);
check(turned.length === 0, 'nothing the script wrote in any of these runs is a text that a sheet reads as a date' +
  (turned.length ? ': ' + JSON.stringify(turned.slice(0, 5)) : ''));
const probe = new Sheet('probe', { inScript: true, turned: [] });
probe.appendRow(['3, 4, 6', '15-18', 'Q3, Q4, Q6', '0815']);
probe.getRange(2, 1, 5, 2).setNumberFormat('@');
probe.appendRow(['3, 4, 6', '0815']);
const pv = probe.getDataRange().getValues();
check(isDate(pv[0][0]) && pv[0][1] === '15-18' && pv[0][2] === 'Q3, Q4, Q6' && pv[0][3] === 815 && pv[1][0] === '3, 4, 6' && pv[1][1] === '0815' && probe.env.turned.length === 1,
  'the stand-in sheet behaves like the real one here: “3, 4, 6” becomes a date and 0815 a number, unless the cell is plain text; 15-18 and “Q3, Q4, Q6” stay texts');

console.log('\n' + n + ' checks, failures: ' + fails);
process.exit(fails ? 1 : 0);
