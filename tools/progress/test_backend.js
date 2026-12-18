#!/usr/bin/env node
/* Checks on Code.gs, run with Node against a stand-in for the Google services (gas_mock.js):

       node tools/progress/test_backend.js

   It walks the script through what happens in the real sheet: a teacher's old Students
   sheet, personal links, trainers reporting a full score, a student handing in a task,
   a teacher writing a row by hand, and the "Completed" table that comes out of it. */
const { load } = require('./gas_mock');

let fails = 0, n = 0;
function check(cond, msg) { n++; if (!cond) { fails++; console.log('FAIL: ' + msg); } else console.log('  ok: ' + msg); }
const col = (rows, name) => rows[0].indexOf(name);
const isDate = v => Object.prototype.toString.call(v) === '[object Date]';   /* the script runs in its own realm */
const byName = (rows, who) => rows.find(r => r[0] === who);

/* ---------- 1. the sheet as it is today: Name | Code only ---------- */
let g = load({ fetch: 'ok' });
g.make('Students', [['Name', 'Code'], ['Ada', '7342'], ['Boris', '0815'], ['Chen', '5501'], ['Kid Eleven', '2222']]);

check(JSON.stringify(g.get({ mode: 'ping' })) === '{"ok":true,"v":2}', 'ping answers with version 2');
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
check(jp.text === 'cb1alert1({"ok":true,"v":2})' && jp.mime === 'js', 'JSONP callback name is cleaned');

/* ---------- 2. personal links ---------- */
g.run('makeLinks');
let st = g.rows('Students');
check(['Name', 'Code', 'Key', 'Group', 'Link'].every(h => st[0].includes(h)), 'makeLinks adds the Key, Group and Link columns to the old sheet');
check(st.slice(1).every(row => row[col(st, 'Key')] === ''), 'no key is made for a student without a Group');
check(/4 student\(s\) have no Group/.test(g.log.toasts.join(' ')), 'the teacher is told to fill in Group');
check(String(byName(st, 'Ada')[1]) === '7342', 'existing codes are left alone');

['Ada', 'Boris', 'Chen'].forEach(who => { g.sheet('Students')._set(st.findIndex(row => row[0] === who) + 1, col(st, 'Group') + 1, '15–18'); });
g.sheet('Students')._set(st.findIndex(row => row[0] === 'Kid Eleven') + 1, col(st, 'Group') + 1, '11-14');
g.sheet('Students').appendRow(['Dana', '', '', '15-18', '']);
g.run('makeLinks');
st = g.rows('Students');
const keyOf = who => String(byName(st, who)[col(st, 'Key')]);
const keys = ['Ada', 'Boris', 'Chen', 'Dana'].map(keyOf);
check(keys.every(k => /^[A-HJ-NP-TV-Z2-9]{12}$/.test(k)), 'each 15-18 student gets a 12-character key without look-alike letters: ' + keys[0]);
check(new Set(keys).size === 4, 'the keys are all different');
check(byName(st, 'Ada')[col(st, 'Link')] === 'https://meridian-one-jet.vercel.app/goals-map-15-18.html#me=' + keyOf('Ada'), 'the link opens the 15-18 map with the key');
check(keyOf('Kid Eleven') === '', 'a student of another map gets no 15-18 key (a group written with a long dash counts as 15-18)');
check(/^\d{4}$/.test(String(byName(st, 'Dana')[1])), 'a new student without a code gets a four-digit one for the trainers');
const before = keyOf('Ada');
g.run('makeLinks');
check(keyOf('Ada') === String(byName(g.rows('Students'), 'Ada')[col(st, 'Key')]) && before === keyOf('Ada'), 'running makeLinks again does not change an existing key');
check(g.sheet('Checks') && g.rows('Checks')[0].join('|') === 'When|Student|Map|Goal|Way|Task|Status|Score|Link|Handed in|Note|By|Task id', 'the Checks sheet exists with its columns');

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
check(g.rows('Checks').length === ck.length, 'a student of another map gets the achievement but no row on the 15-18 map');
r = g.get({ name: 'Ada', code: '7342', action: 'mark', type: 'quiz', id: 'buildtheprotein:5/6:2' });
check(r.ok && r.quiz && g.rows('Quiz log').length === 2, 'quiz attempts are still logged');
r = g.post({ name: 'Boris', code: '815', type: 'trainer', id: 'index' });
check(r.ok && g.rows('Checks').length === ck.length, 'a trainer that hangs on no 15-18 goal adds no row');

r = g.get({ key: ADA, map: '15-18' });
check(r.checks.length === 2 && r.checks.every(x => x.status === 'done' && x.task === 't:buildtheprotein' && /^\d{4}-\d\d-\d\d$/.test(x.when)) && r.keys.includes('trainer:buildtheprotein'), 'the student sees both on the map');

let done = g.rows('Completed 15–18');
check(done && done[0].join('|') === 'Goal|Unit|Strand|Name|Mastery row|Done by|Ada|Boris|Chen|Dana', '"Completed 15–18": goals down, the 15-18 students across');
check(done.length === 69, 'one row per goal: 68');
const rowOf = (t, goal) => t.find(x => x[0] === goal);
check(/^✓ trainer: Build the Protein · \d{1,2} [A-Z][a-z]{2}$/.test(rowOf(done, 'U3.K1')[6]), 'the cell says what was done and when: "' + rowOf(done, 'U3.K1')[6] + '"');
check(rowOf(done, 'U3.K1')[5] === '1 of 4' && rowOf(done, 'U1.K1')[5] === '0 of 4', '"Done by" counts students');
check(rowOf(done, 'U1.K1')[4] === 10 && rowOf(done, 'U2.K1')[4] === 38, 'the mastery sheet row of each goal is there');
check(g.sheet('Tasks 15–18') && g.rows('Tasks 15–18').length === 88, 'a copy of the task list (87 tasks) is kept in the sheet');

/* ---------- 4. a student hands in a task on the map ---------- */
r = g.get({ key: ADA, map: '15-18', action: 'done', goal: 'U6.A2', task: 'a:family-genealogical-chart', link: 'https://docs.google.com/document/d/abc123/edit' });
check(r.ok && r.checks.some(x => x.goal === 'U6.A2' && x.status === 'done' && x.by === 'student' && x.way === 'artefact' && x.work === 'https://docs.google.com/document/d/abc123/edit'), 'an assignment handed in with a link is recorded as done by the student');
ck = g.rows('Checks');
let row = ck.find(x => x[c('Goal')] === 'U6.A2');
check(row[c('Handed in')] === 'https://docs.google.com/document/d/abc123/edit' && /family-genealogical-chart\.pdf$/.test(row[c('Link')]) && /^Family genealogical chart/.test(row[c('Task')]), 'the row keeps the task, its file and the handed-in link in separate columns');
check(/✓ artefact: Family genealogical chart · /.test(rowOf(g.rows('Completed 15–18'), 'U6.A2')[6]), 'and shows in "Completed"');
r = g.get({ key: ADA, map: '15-18', action: 'undo', goal: 'U6.A2', task: 'a:family-genealogical-chart' });
check(r.ok && !r.checks.some(x => x.goal === 'U6.A2') && !g.rows('Checks').some(x => x[c('Goal')] === 'U6.A2'), 'the student can take the mark back');
check(rowOf(g.rows('Completed 15–18'), 'U6.A2')[6] === '', 'and it leaves "Completed"');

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
check(/^✓✓ test · \d{1,2} [A-Z][a-z]{2} · 7\/10$/.test(rowOf(g.rows('Completed 15–18'), 'U3.K1')[7]), 'checked by the teacher, with a score: "' + rowOf(g.rows('Completed 15–18'), 'U3.K1')[7] + '"');
r = g.get({ key: BORIS, map: '15-18' });
check(r.checks.length === 1 && r.checks[0].status === 'checked' && r.checks[0].score === 7 && r.checks[0].note === 'Order right; name the enzymes.', 'the student sees the check, the score and the note');

g.sheet('Checks').appendRow(['', 'Boris', '', 'U2.A2', 'artefact', 'Home version: photo of the set-up and your graph', '', '', 'https://classroom.google.com/c/xyz', '', '', '', '']);
g.sheet('Checks').appendRow(['', 'Boris', '', 'U6.K2', 'oral', 'Explain the two maps on Thursday’s call', '', '', '', '', '', '', '']);
g.edit('Checks');
ck = g.rows('Checks');
const custom = ck.find(x => x[c('Goal')] === 'U2.A2'), oral = ck.find(x => x[c('Goal')] === 'U6.K2');
check(/^c[0-9a-f]{8}$/.test(custom[c('Task id')]) && custom[c('Status')] === 'planned' && custom[c('By')] === 'teacher', 'a task written for one student gets its own id and starts as planned');
check(rowOf(g.rows('Completed 15–18'), 'U2.A2')[7] === '○ artefact: Home version: photo of the set-up and your… (planned)', 'planned shows as planned in "Completed"');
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
const at = g.rows('Checks').findIndex(x => x[c('Goal')] === 'U2.A2') + 1;
g.sheet('Checks')._set(at, c('Status') + 1, 'checked');
g.edit('Checks');
g.get({ key: BORIS, map: '15-18', action: 'undo', goal: 'U2.A2', task: custom[c('Task id')] });
g.get({ key: BORIS, map: '15-18', action: 'done', goal: 'U2.A2', task: custom[c('Task id')] });
check(g.rows('Checks')[at - 1][c('Status')] === 'checked', 'once checked by the teacher, the student cannot undo or re-mark it');

/* a planned trainer becomes done when the trainer reports */
g.sheet('Checks').appendRow(['', 'Chen', '', 'U6.A2', 'trainer', 'Trace the Trait', 'planned', '', '', '', '', '', 't:tracethetrait']);
g.edit('Checks');
g.get({ name: 'Chen', code: '5501', action: 'mark', type: 'trainer', id: 'tracethetrait' });
row = g.rows('Checks').find(x => x[c('Student')] === 'Chen' && x[c('Goal')] === 'U6.A2');
check(row[c('Status')] === 'done' && row[c('By')] === 'trainer' && g.rows('Checks').filter(x => x[c('Student')] === 'Chen').length === 1, 'a trainer the teacher had planned turns to done in its own row');

/* ---------- 6. the class view, without names ---------- */
r = g.get({ action: 'class', map: '15-18' });
check(r.ok && r.students === 4 && r.goals['U3.K1'] === 2 && r.goals['U6.A2'] === 1 && r.open['U6.K2'] === 1 && !JSON.stringify(r).includes('Ada'), 'the class view counts students per goal and names nobody');

/* ---------- 7. the site is not reachable ---------- */
g.fetchMode = 'down'; g.clearCache();
r = g.get({ key: ADA, map: '15-18', action: 'done', goal: 'U10.A3', task: 'a:medical-detective-workbook' });
check(r.ok && r.checks.some(x => x.goal === 'U10.A3' && x.way === 'case'), 'with the site down, the copy of the task list kept in the sheet is used');
g.clearCache();
g.get({ name: 'Dana', code: String(byName(g.rows('Students'), 'Dana')[1]), action: 'mark', type: 'trainer', id: 'makebreak' });
check(g.rows('Checks').filter(x => x[c('Student')] === 'Dana').map(x => x[c('Goal')]).sort().join() === 'U1.K2,U5.K1', 'and trainers still land on their goals');

/* earlier trainer results are carried over */
const g2 = load({ fetch: 'ok' });
g2.make('Students', [['Name', 'Code', 'Key', 'Group', 'Link'], ['Eli', '1111', '', '15-18', '']]);
g2.make('State', [['Name', 'trainer:copycode', 'open:U1.K1', 'trainer:eatsun'], ['Eli', new Date(2026, 10, 20), new Date(2026, 10, 21), new Date(2026, 10, 22)]]);
g2.run('rebuildAll');
const ck2 = g2.rows('Checks');
check(ck2.length === 3 && ck2.slice(1).map(x => x[3]).sort().join() === 'U3.K1,U3.K2', 'Rebuild carries trainers passed before this version into Checks (Copy the Code -> U3.K1, U3.K2)');
check(/1 trainer result|2 trainer result/.test(g2.log.toasts.join(' ')), 'and says so');

/* nothing to fall back on: no crash, the achievement is still kept */
const g3 = load({ fetch: 'down' });
g3.make('Students', [['Name', 'Code', 'Key', 'Group', 'Link'], ['Fay', '3333', 'ABCDEFGHJKMN', '15-18', '']]);
r = g3.get({ name: 'Fay', code: '3333', action: 'mark', type: 'trainer', id: 'copycode' });
check(r.ok && r.keys.includes('trainer:copycode'), 'no task list at all: the trainer achievement is still recorded');
r = g3.get({ key: 'ABCDEFGHJKMN', map: '15-18', action: 'done', goal: 'U6.A2', task: 'a:family-genealogical-chart' });
check(!r.ok && r.error === 'unknown task', 'and a hand-in is refused cleanly rather than half-saved');
r = g3.get({ key: 'ABCDEFGHJKMN', map: 'nonsense' });
check(r.ok && r.map === '15-18', 'an unknown map name falls back to the 15-18 map');

/* the menu */
const g4 = load();
g4.run('onOpen');
check(g4.log.menus.length === 1 && g4.log.menus[0].name === 'Science Map' && g4.log.menus[0].items.map(i => i.functionName).join() === 'makeLinks,rebuildAll,refreshTasks', 'the sheet gets a "Science Map" menu with three actions');

console.log('\n' + n + ' checks, failures: ' + fails);
process.exit(fails ? 1 : 0);
