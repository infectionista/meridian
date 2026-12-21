/**
 * Meridian Science Map — progress backend (Google Apps Script), version 2.
 *
 * @OnlyCurrentDoc
 *
 * Привязан к Google-таблице (Extensions → Apps Script). У каждой группы своя таблица, файл
 * скрипта у всех один: какой карте служит таблица, он узнаёт по колонке Group в Students
 * (15-18 или 11-14) и заводит листы Completed и Tasks только для этой карты.
 * Листы создаёт сам:
 *   Students       — Name | Code | Key | Group | Link   (Name и Group заполняет учитель,
 *                    остальное — пункт меню «Science Map → Make personal links»)
 *   Checks         — журнал заданий по узлам карты: строка = одно задание одного ученика
 *                    на одной цели. Пишут три стороны: тренажёры (сами), ученик (кнопка
 *                    на узле карты), учитель (строка руками: Student, Goal, Status).
 *   Completed 15–18 (или 11–14) — таблица по образцу mastery sheet: строки = цели, столбцы = ученики,
 *                    в ячейке — что выполнено и когда. Собирается из Checks сама.
 *                    Учитель пишет в ней только в колонку Taught? (yes / now / no):
 *                    это слово сильнее подсчёта и решает, что карта покажет классу
 *                    как пройденное и как текущее. Остальные колонки руками не править.
 *   Tasks 15–18 (или 11–14) — копия списка заданий карты (каталог), для справки и на случай,
 *                    когда сайт недоступен.
 *   Events, State, Quiz log, Quiz stats — как в версии 1 (ачивки и квизы тренажёров).
 *
 * API (Web app, Execute as: Me, Access: Anyone). Всё поддерживает &callback=fn (JSONP).
 *   GET ?mode=ping                                   → {ok, v:2, rev:'2026-12-21b'}
 *   Личная ссылка (ключ ученика):
 *   GET ?key=K&map=15-18                             → {ok, name, code, keys, checks:[…]}
 *   GET ?key=K&map=15-18&action=done&goal=U3.K1&task=T[&link=https://…]
 *   GET ?key=K&map=15-18&action=undo&goal=U3.K1&task=T
 *   Имя + код (тренажёры, как раньше):
 *   GET ?name=Ira&code=7342                          → {ok, name, keys}
 *   GET ?name=..&code=..&action=mark&type=trainer&id=copycode
 *   POST text/plain JSON {name, code, type, id}
 *   Без входа; в ответе только коды целей — ни имён, ни чисел:
 *   GET ?action=class&map=15-18                      → {ok, covered:['U1.K1', …], now:['U3.K1', …]}
 *
 * Статусы задания: planned (назначено) → done (выполнено: тренажёр или ученик)
 *                  → checked (проверено учителем) | redo (переделать).
 *
 * Где класс (слой «пройдено / сейчас / впереди» на карте), по каждой цели:
 *   covered — задание по цели выполнено не меньше чем у половины группы;
 *   now     — задание назначено или выполнено меньше чем у половины;
 *   иначе цель впереди. Слово учителя в колонке Taught? сильнее этого подсчёта.
 */

const V = 2;
/* Какая редакция этого файла установлена: её называет ?mode=ping. */
const REV = '2026-12-21b';
const TYPES = ['trainer', 'trail', 'step', 'open', 'quiz'];

const SITE = 'https://meridian-one-jet.vercel.app/';
const RAW = 'https://raw.githubusercontent.com/infectionista/meridian/main/';
/* Карты, у которых есть личный слой. file — каталог заданий, который собирается вместе с картой.
   Ключ — он же Group ученика в листе Students. */
const MAPS = {
  '15-18': { file: 'tasks-15-18.json', page: 'goals-map-15-18.html' },
  '11-14': { file: 'tasks-11-14.json', page: 'goals-map-11-14.html' }
};

const WAYS = ['test', 'artefact', 'oral', 'practical', 'problems', 'case', 'project', 'trainer'];
/* Что ученик может отметить сам; остальное записывает учитель (или тренажёр). */
const STUDENT_WAYS = ['artefact', 'problems', 'case', 'project'];
const STATUSES = ['planned', 'done', 'checked', 'redo'];

const STUDENT_HEAD = ['Name', 'Code', 'Key', 'Group', 'Link'];
/* Link — where the task is (teacher's); Handed in — the link the student attached to their work. */
const CHECK_HEAD = ['When', 'Student', 'Map', 'Goal', 'Way', 'Task', 'Status', 'Score', 'Link', 'Handed in', 'Note', 'By', 'Task id'];
const C = { when: 0, student: 1, map: 2, goal: 3, way: 4, task: 5, status: 6, score: 7, link: 8, work: 9, note: 10, by: 11, id: 12 };
const TASK_HEAD = ['Goal', 'Unit', 'Unit name', 'Strand', 'Name', 'Formal', 'Way', 'Who records', 'Task id', 'Task', 'Link', 'Mastery row'];
/* “Completed”: the columns before the students. Taught? is the only one the teacher writes in. */
const DONE_HEAD = ['Goal', 'Unit', 'Strand', 'Name', 'Mastery row', 'Done by', 'Taught?', 'On the map'];
const TAUGHT = 6;
const TAUGHT_LIST = ['yes', 'now', 'no'];
/* What the teacher may write there, in English or in Russian. Anything else is ignored. */
const TAUGHT_WORDS = {
  'yes': 'covered', 'y': 'covered', 'да': 'covered', 'covered': 'covered', 'taught': 'covered', 'done': 'covered',
  'пройдено': 'covered', 'true': 'covered', '+': 'covered', '✓': 'covered',
  'now': 'now', 'сейчас': 'now',
  'no': 'ahead', 'n': 'ahead', 'нет': 'ahead', 'ahead': 'ahead', 'впереди': 'ahead'
};

const GOAL_RE = /^U\d{1,2}\.[KAC]\d{1,2}$/;
const TASK_RE = /^[A-Za-z0-9_:.\-]{1,48}$/;
const LINK_RE = /^https?:\/\/[^\s"'<>]{4,480}$/;

/* ---------- entry points ---------- */

function doGet(e) {
  const p = (e && e.parameter) || {};
  const cb = sanitizeCb_(p.callback);
  try {
    if (p.mode === 'ping') return out_({ ok: true, v: V, rev: REV }, cb);
    if (p.action === 'class') return out_(classView_(mapId_(p.map)), cb);
    if (p.key) {
      const who = authKey_(p.key);
      if (!who.ok) return out_(who, cb);
      /* Goal codes repeat from map to map (U1.K1 is on both), so a key works on its own map only. */
      const asked = normGroup_(p.map);
      if (MAPS[asked] && MAPS[who.group] && asked !== who.group) return out_({ ok: false, error: 'auth', v: V }, cb);
      const map = MAPS[who.group] ? who.group : mapId_(asked);
      if (p.action === 'done') return out_(done_(who, map, p.goal, p.task, p.link), cb);
      if (p.action === 'undo') return out_(undo_(who, map, p.goal, p.task), cb);
      return out_(me_(who, map), cb);
    }
    const auth = auth_(p.name, p.code);
    if (!auth.ok) return out_(auth, cb);
    if (p.action === 'mark') return out_(mark_(auth.name, p.type, p.id), cb);
    return out_({ ok: true, name: auth.name, keys: stateKeys_(auth.name) }, cb);
  } catch (err) {
    return out_({ ok: false, error: String(err) }, cb);
  }
}

function doPost(e) {
  let b = {};
  try { b = JSON.parse(e.postData.contents); } catch (err) {
    return out_({ ok: false, error: 'bad json' }, null);
  }
  try {
    const auth = auth_(b.name, b.code);
    if (!auth.ok) return out_(auth, null);
    return out_(mark_(auth.name, b.type, b.id), null);
  } catch (err) {
    return out_({ ok: false, error: String(err) }, null);
  }
}

/* Меню в таблице. Появляется после перезагрузки таблицы. */
function onOpen() {
  SpreadsheetApp.getActive().addMenu('Science Map', [
    { name: 'Make personal links', functionName: 'makeLinks' },
    { name: 'Rebuild “Completed” table', functionName: 'rebuildAll' },
    { name: 'Refresh task list', functionName: 'refreshTasks' }
  ]);
}

/* Учитель вписал или поправил строку в Checks: дозаполнить её и пересобрать таблицу.
   Учитель поставил слово в Taught? (лист Completed): пересчитать, что карта покажет классу. */
function onEdit(e) {
  try {
    const sh = e && e.range ? e.range.getSheet() : null;
    if (!sh) return;
    const name = sh.getName();
    if (name === 'Checks') {
      const maps = fillChecks_(), all = !Object.keys(maps).length;
      activeMaps_().forEach(function (m) { if (maps[m] || all) rebuildCompleted_(m); });
      return;
    }
    Object.keys(MAPS).forEach(function (m) { if (name === completedName_(m)) rebuildCompleted_(m); });
  } catch (err) { /* таблица остаётся как есть; пункт меню Rebuild соберёт заново */ }
}

/* ---------- menu actions ---------- */

function makeLinks() {
  const sh = studentsSheet_();
  const vals = sh.getDataRange().getValues();
  const col = headIndex_(vals[0]);
  let made = 0, noGroup = 0;
  try {                                  // as text: a key like 2345E6789ABC must not be read as a number, 0815 must keep its zero,
    const below = Math.max(sh.getMaxRows() - 1, 1);                                   // and 11-14 must not become 14 November
    sh.getRange(2, col.key + 1, below, 1).setNumberFormat('@');
    sh.getRange(2, col.code + 1, below, 1).setNumberFormat('@');
    sh.getRange(2, col.group + 1, below, 1).setNumberFormat('@')
      .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(Object.keys(MAPS), true).setAllowInvalid(true).build());
  } catch (err) {}
  const taken = {};
  for (let i = 1; i < vals.length; i++) taken[String(vals[i][col.key] || '')] = true;
  for (let i = 1; i < vals.length; i++) {
    const name = String(vals[i][col.name] || '').trim();
    if (!name) continue;
    const group = normGroup_(vals[i][col.group]);
    if (isDate_(vals[i][col.group])) sh.getRange(i + 1, col.group + 1).setValue(group);     // typed before the column was text: put the group back
    if (String(vals[i][col.code] || '').trim() === '') {
      sh.getRange(i + 1, col.code + 1).setValue(String(1000 + Math.floor(Math.random() * 9000)));
    }
    if (!MAPS[group]) { noGroup++; continue; }
    let key = normKey_(vals[i][col.key]);
    if (!key) {
      do { key = newKey_(); } while (taken[key]);
      taken[key] = true;
      sh.getRange(i + 1, col.key + 1).setValue(key);
      made++;
    }
    const link = SITE + MAPS[group].page + '#me=' + key;
    if (String(vals[i][col.link] || '') !== link) sh.getRange(i + 1, col.link + 1).setValue(link);
  }
  textColumns_(checksSheet_());
  activeMaps_().forEach(safeRebuild_);              // “Completed” gets a column for every student of the group at once
  SpreadsheetApp.getActive().toast(
    made + ' new link(s).' + (noGroup ? ' ' + noGroup + ' student(s) have no Group: write ' + Object.keys(MAPS).join(' or ') +
      ' in the Group column for the students of that map, then run this again.' : ''),
    'Science Map', 12);
}

function rebuildAll() {
  studentsSheet_(); textColumns_(checksSheet_());
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let n = 0;
  const maps = activeMaps_();
  try {
    maps.forEach(function (m) { catalog_(m, true); });
    fillChecks_();
    n = syncTrainers_();
    maps.forEach(function (m) { rebuildCompleted_(m); });
  } finally { lock.releaseLock(); }
  SpreadsheetApp.getActive().toast(!maps.length ? noGroupYet_()
    : '“Completed” rebuilt.' + (n ? ' ' + n + ' trainer result(s) added from earlier sessions.' : ''), 'Science Map', 8);
}

function refreshTasks() {
  const got = [];
  activeMaps_().forEach(function (m) {
    const cat = catalog_(m, true);
    got.push(m + ': ' + (cat ? cat.goals.length + ' goals' + (cat._from ? ' (' + cat._from + ')' : '') : 'not available'));
  });
  SpreadsheetApp.getActive().toast(got.length ? got.join(' · ') : noGroupYet_(), 'Task list', 8);
}

/* ---------- personal link: read ---------- */

function me_(who, map) {
  return {
    ok: true, v: V, name: who.name, code: who.code, group: who.group, map: map,
    keys: stateKeys_(who.name), checks: checksFor_(who.name, map)
  };
}

/* Последняя строка по каждому заданию ученика на этой карте. */
function checksFor_(name, map) {
  const rows = readChecks_();
  const last = {}, order = [], tries = {};
  rows.forEach(function (r) {
    if (r.map !== map || r.student.toLowerCase() !== name.toLowerCase() || !r.goal || !r.id) return;
    const k = r.goal + '|' + r.id;
    if (!(k in last)) order.push(k);
    last[k] = r;
    tries[k] = (tries[k] || 0) + 1;
  });
  return order.map(function (k) {
    const r = last[k];
    return {
      goal: r.goal, task: r.id, way: r.way, title: r.task, status: r.status,
      score: r.score === '' ? null : r.score, link: r.link, work: r.work, note: r.note,
      when: isoDate_(r.when), by: r.by, tries: tries[k]
    };
  });
}

/* ---------- personal link: write ---------- */

function done_(who, map, goal, task, link) {
  goal = String(goal || '').trim().toUpperCase();
  task = String(task || '').trim();
  link = String(link || '').trim();
  if (!GOAL_RE.test(goal) || !TASK_RE.test(task)) return { ok: false, error: 'bad request' };
  if (link && !LINK_RE.test(link)) return { ok: false, error: 'bad link' };

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = checksSheet_();
    const row = findCheck_(who.name, map, goal, task);
    if (row) {
      if (STUDENT_WAYS.indexOf(row.way) < 0) return { ok: false, error: 'teacher' };
      if (row.status !== 'checked') {
        const r = sh.getRange(row._row, 1, 1, CHECK_HEAD.length);
        const v = r.getValues()[0];
        v[C.when] = new Date(); v[C.status] = 'done'; v[C.by] = 'student';
        if (link) v[C.work] = link;
        r.setValues([v]);
      }
    } else {
      let t = catalogTask_(map, goal, task, false) || catalogTask_(map, goal, task, true);
      if (!t) return { ok: false, error: 'unknown task' };
      if (t.who !== 'student') return { ok: false, error: 'teacher' };
      sh.appendRow([new Date(), who.name, map, goal, t.way, t.title, 'done', '', t.url || '', link, '', 'student', task]);
    }
    logEvent_(who.name, 'check', map + ':' + goal + ':' + task);
    safeRebuild_(map);
    return { ok: true, checks: checksFor_(who.name, map) };
  } finally {
    lock.releaseLock();
  }
}

/* Ученик передумал: снять свою отметку, пока учитель её не проверил. */
function undo_(who, map, goal, task) {
  goal = String(goal || '').trim().toUpperCase();
  task = String(task || '').trim();
  if (!GOAL_RE.test(goal) || !TASK_RE.test(task)) return { ok: false, error: 'bad request' };
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = checksSheet_();
    const row = findCheck_(who.name, map, goal, task);
    if (row && row.status === 'done' && row.by === 'student') {
      if (/^c/.test(task)) {                       // задание назначил учитель: вернуть в planned
        sh.getRange(row._row, C.status + 1).setValue('planned');
        sh.getRange(row._row, C.work + 1).setValue('');
        sh.getRange(row._row, C.by + 1).setValue('teacher');
      } else {
        sh.deleteRow(row._row);
      }
      logEvent_(who.name, 'uncheck', map + ':' + goal + ':' + task);
      safeRebuild_(map);
    }
    return { ok: true, checks: checksFor_(who.name, map) };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- trainers and achievements (as in version 1) ---------- */

function mark_(name, type, id) {
  type = String(type || '').trim().toLowerCase();
  id = String(id || '').trim().replace(/[^\w:.,\/ \-]/g, '').slice(0, 64);
  if (TYPES.indexOf(type) < 0 || !id) return { ok: false, error: 'bad request' };
  const key = type + ':' + id;

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (type === 'quiz') {           // every attempt is logged, no achievement
      logQuiz_(name, id);
      return { ok: true, quiz: true };
    }
    logEvent_(name, type, id);
    const isNew = setState_(name, key);
    if (type === 'trainer') {
      try {
        const st = studentByName_(name);
        if (trainerChecks_(name, id) && st) safeRebuild_(st.group);
      } catch (err) {}
    }
    return { ok: true, key: key, new: isNew, keys: stateKeys_(name) };
  } finally {
    lock.releaseLock();
  }
}

/* Полный балл в тренажёре → «done» на каждой цели карты ученика, где этот тренажёр висит.
   when — когда это было, если известно (перенос прежних результатов из State); иначе сейчас. */
function trainerChecks_(name, slug, when) {
  const st = studentByName_(name);
  if (!st || !MAPS[st.group]) return 0;
  const map = st.group, cat = catalog_(map, false);
  if (!cat) return 0;
  const sh = checksSheet_();
  const at = isDate_(when) ? when : new Date();
  let n = 0;
  cat.goals.forEach(function (g) {
    g.tasks.forEach(function (t) {
      if (t.id !== 't:' + slug) return;
      const row = findCheck_(st.name, map, g.id, t.id);
      if (!row) {
        sh.appendRow([at, st.name, map, g.id, 'trainer', t.title, 'done', '', t.url || '', '', '', 'trainer', t.id]);
        n++;
      } else if (row.status === 'planned' || row.status === 'redo') {
        const r = sh.getRange(row._row, 1, 1, CHECK_HEAD.length);
        const v = r.getValues()[0];
        v[C.when] = at; v[C.status] = 'done'; v[C.by] = 'trainer';
        r.setValues([v]);
        n++;
      }
    });
  });
  return n;
}

/* Перенести в Checks тренажёры, пройденные до этой версии (они лежат в State). */
function syncTrainers_() {
  const sh = sheet_('State', ['Name']);
  const lastCol = sh.getLastColumn(), lastRow = sh.getLastRow();
  if (lastCol < 2 || lastRow < 2) return 0;
  const vals = sh.getRange(1, 1, lastRow, lastCol).getValues();
  let n = 0;
  for (let r = 1; r < vals.length; r++) {
    const name = String(vals[r][0] || '').trim();
    if (!name) continue;
    for (let c = 1; c < lastCol; c++) {
      const key = String(vals[0][c] || '');
      if (key.indexOf('trainer:') === 0 && String(vals[r][c]) !== '') n += trainerChecks_(name, key.slice(8), vals[r][c]);
    }
  }
  return n;
}

/* Quiz attempts: raw rows in 'Quiz log' (one per attempt; Wrong questions reads “Q3, Q4, Q6”),
   aggregates in 'Quiz stats' (per trainer: Attempts | Perfect | Q<n> errors columns). */
function logQuiz_(name, id) {
  const sh = sheet_('Quiz log', ['When', 'Name', 'Trainer', 'Score', 'Total', 'Wrong questions']);
  const m = String(id).match(/^([\w-]+):(\d+)\/(\d+):(.*)$/);
  if (!m) { sh.appendRow([new Date(), name, id, '', '', '']); return; }
  const slug = m[1], score = Number(m[2]), total = Number(m[3]);
  const wrong = m[4] === 'ok' ? [] :
    m[4].split(',').map(function (x) { return Number(x); })
        .filter(function (x) { return x >= 1 && x <= 40; });
  /* “Q3, Q4, Q6”, not “3, 4, 6”: a sheet reads bare numbers with commas as a date (3, 4, 6 came out as 4 March 2006). */
  sh.appendRow([new Date(), name, slug, score, total, wrong.map(function (q) { return 'Q' + q; }).join(', ')]);

  const st = sheet_('Quiz stats', ['Trainer', 'Attempts', 'Perfect']);
  let row = findRow_(st, slug);
  if (row === 0) { row = st.getLastRow() + 1; st.getRange(row, 1).setValue(slug); }
  bump_(st, row, 2);
  if (score === total) bump_(st, row, 3);
  const header = st.getRange(1, 1, 1, Math.max(st.getLastColumn(), 3)).getValues()[0];
  wrong.forEach(function (q) {
    const key = 'Q' + q + ' errors';
    let col = header.indexOf(key) + 1;
    if (col === 0) { col = header.length + 1; header.push(key); st.getRange(1, col).setValue(key).setFontWeight('bold'); }
    bump_(st, row, col);
  });
}
function bump_(sh, row, col) {
  const c = sh.getRange(row, col);
  c.setValue((Number(c.getValue()) || 0) + 1);
}

/* ---------- students ---------- */

function auth_(name, code) {
  name = String(name || '').trim();
  code = String(code || '').trim();
  if (!name || !code) return { ok: false, error: 'auth' };
  const rec = studentByName_(name);
  if (!rec || !rec.code || rec.code !== code) return { ok: false, error: 'auth' };
  return { ok: true, name: rec.name };
}

function authKey_(key) {
  key = normKey_(key);
  if (key.length < 10) return { ok: false, error: 'auth' };
  const all = students_();
  for (let i = 0; i < all.length; i++) {
    if (all[i].key && all[i].key === key) {
      return { ok: true, name: all[i].name, code: all[i].code, group: all[i].group };
    }
  }
  return { ok: false, error: 'auth' };
}

function studentsSheet_() {
  const sh = sheet_('Students', STUDENT_HEAD);
  const width = Math.max(sh.getLastColumn(), 1);
  const head = sh.getRange(1, 1, 1, width).getValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
  let next = width + 1;
  if (head.join('') === '') next = 1;
  STUDENT_HEAD.forEach(function (h) {
    if (head.indexOf(h.toLowerCase()) < 0) { sh.getRange(1, next).setValue(h).setFontWeight('bold'); next++; }
  });
  return sh;
}

function headIndex_(headRow) {
  const head = headRow.map(function (h) { return String(h).trim().toLowerCase(); });
  const col = {};
  STUDENT_HEAD.forEach(function (h) { col[h.toLowerCase()] = head.indexOf(h.toLowerCase()); });
  return col;
}

function students_() {
  const sh = sheet_('Students', STUDENT_HEAD);
  const vals = sh.getDataRange().getValues();
  if (!vals.length) return [];
  const col = headIndex_(vals[0]);
  const get = function (row, c) { return c < 0 ? '' : String(row[c] === null || row[c] === undefined ? '' : row[c]).trim(); };
  const out = [];
  for (let i = 1; i < vals.length; i++) {
    const name = get(vals[i], col.name);
    if (!name) continue;
    out.push({ name: name, code: get(vals[i], col.code), key: normKey_(get(vals[i], col.key)), group: normGroup_(col.group < 0 ? '' : vals[i][col.group]) });
  }
  return out;
}

function studentByName_(name) {
  const all = students_(), low = String(name).trim().toLowerCase();
  for (let i = 0; i < all.length; i++) if (all[i].name.toLowerCase() === low) return all[i];
  return null;
}

function normKey_(k) { return String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
/* The group as the script knows it: 15-18 or 11-14, whatever dash it was typed with. A sheet reads a
   typed 11-14 as a date (14 November, or the 11th of a 14th month nowhere): the group is read back out of it. */
function normGroup_(g) {
  if (isDate_(g)) {
    const md = Utilities.formatDate(g, tz_(), 'M-d'), dm = Utilities.formatDate(g, tz_(), 'd-M');
    return MAPS[md] ? md : MAPS[dm] ? dm : md;
  }
  return String(g === null || g === undefined ? '' : g).trim().replace(/[–—]/g, '-').replace(/\s+/g, '');
}
function isDate_(v) { return Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v); }
/* A date typed into a cell is midnight in the spreadsheet's own time zone. */
function tz_() {
  try { return ss_().getSpreadsheetTimeZone() || Session.getScriptTimeZone(); } catch (err) { return Session.getScriptTimeZone(); }
}
/* The maps this sheet serves: those with a student of their group in Students. Every group's sheet
   runs this same file, and a sheet gets its Completed and Tasks tabs only for its own map. */
function activeMaps_() {
  const seen = {};
  students_().forEach(function (s) { if (MAPS[s.group]) seen[s.group] = true; });
  return Object.keys(MAPS).filter(function (m) { return seen[m]; });
}
function isActive_(map) { return activeMaps_().indexOf(map) >= 0; }
/* The map meant when a request or a row names none: this sheet's own. */
function mapId_(m) {
  m = normGroup_(m);
  if (MAPS[m]) return m;
  const mine = activeMaps_();
  return mine.length ? mine[0] : Object.keys(MAPS)[0];
}
function noGroupYet_() {
  return 'No student has a Group yet: write ' + Object.keys(MAPS).join(' or ') + ' in the Group column of Students, then run this again.';
}

/* 12 знаков из 30: без O, I, L, U, 0 и 1, чтобы не путать при чтении вслух. */
function newKey_() {
  const abc = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
  const hex = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  let key = '';
  for (let i = 0; i < 12; i++) {
    const n = parseInt(hex.substr(i * 4, 4), 16);
    key += i === 0 ? abc.charAt(n % 22) : abc.charAt(n % abc.length);      // the first sign is always a letter
  }
  return key;
}

/* ---------- the Checks sheet ---------- */

function checksSheet_() {
  const ss = ss_();
  let sh = ss.getSheetByName('Checks');
  if (sh) return sh;
  sh = sheet_('Checks', CHECK_HEAD);
  try {
    const rule = function (list) { return SpreadsheetApp.newDataValidation().requireValueInList(list, true).setAllowInvalid(true).build(); };
    sh.getRange(2, C.way + 1, 999, 1).setDataValidation(rule(WAYS));
    sh.getRange(2, C.status + 1, 999, 1).setDataValidation(rule(STATUSES));
    sh.getRange(2, C.map + 1, 999, 1).setDataValidation(rule(Object.keys(MAPS)));
    const names = ss.getSheetByName('Students');
    if (names) {
      sh.getRange(2, C.student + 1, 999, 1).setDataValidation(
        SpreadsheetApp.newDataValidation().requireValueInRange(names.getRange('A2:A500'), true).setAllowInvalid(true).build());
    }
    textColumns_(sh);
    sh.getRange(1, 1).setNote('One row = one task of one student on one goal.\n' +
      'To record a check yourself: fill Student, Goal (e.g. U3.K1) and Status. Leave Task empty for the goal’s standard check, ' +
      'or write your own task for this student. The rest fills in by itself.\n' +
      'Status: planned → done (trainer or student) → checked (by you) | redo.');
    sh.setColumnWidth(C.task + 1, 320); sh.setColumnWidth(C.link + 1, 200); sh.setColumnWidth(C.work + 1, 200); sh.setColumnWidth(C.note + 1, 260);
  } catch (err) { /* оформление не обязательно */ }
  return sh;
}

/* Task id and Map are kept as text: an id like 1e5 is not a number, and the map 11-14 is not 14 November.
   (Where a row was written before this, the map is still read back out of the date.) */
function textColumns_(sh) {
  try {
    const below = Math.max(sh.getMaxRows() - 1, 1);
    sh.getRange(2, C.id + 1, below, 1).setNumberFormat('@');
    sh.getRange(2, C.map + 1, below, 1).setNumberFormat('@');
  } catch (err) {}
  return sh;
}

function readChecks_() {
  const sh = checksSheet_();
  const last = sh.getLastRow();
  if (last < 2) return [];
  const vals = sh.getRange(2, 1, last - 1, CHECK_HEAD.length).getValues();
  const s = function (v) { return String(v === null || v === undefined ? '' : v).trim(); };
  return vals.map(function (v, i) {
    return {
      _row: i + 2, when: v[C.when], student: s(v[C.student]), map: normGroup_(v[C.map]),
      goal: s(v[C.goal]).toUpperCase(), way: s(v[C.way]).toLowerCase(), task: s(v[C.task]),
      status: s(v[C.status]).toLowerCase(), score: v[C.score] === '' || v[C.score] === null ? '' : v[C.score],
      link: s(v[C.link]), work: s(v[C.work]), note: s(v[C.note]), by: s(v[C.by]).toLowerCase(), id: s(v[C.id])
    };
  });
}

function findCheck_(name, map, goal, task) {
  const rows = readChecks_(), low = name.toLowerCase();
  let hit = null;
  rows.forEach(function (r) {
    if (r.map === map && r.goal === goal && r.id === task && r.student.toLowerCase() === low) hit = r;
  });
  return hit;
}

/* Дозаполнить строки, которые учитель вписал руками. Возвращает карты, где что-то изменилось. */
function fillChecks_() {
  const sh = checksSheet_();
  const last = sh.getLastRow();
  const touched = {};
  if (last < 2) return touched;
  const range = sh.getRange(2, 1, last - 1, CHECK_HEAD.length);
  const vals = range.getValues();
  let dirty = false;
  vals.forEach(function (v) {
    const student = String(v[C.student] || '').trim();
    let goal = String(v[C.goal] || '').trim().toUpperCase();
    if (!student || !goal) return;
    if (!GOAL_RE.test(goal)) return;
    const st = studentByName_(student);
    let map = normGroup_(v[C.map]);
    if (!MAPS[map]) map = st && MAPS[st.group] ? st.group : mapId_('');
    const before = JSON.stringify(v);
    v[C.map] = map; v[C.goal] = goal;
    let id = String(v[C.id] || '').trim();
    const title = String(v[C.task] || '').trim();
    if (!id) {
      if (!title) {
        id = 'e';
        const t = catalogTask_(map, goal, 'e', false);
        if (t) { v[C.task] = t.title; if (!String(v[C.way] || '').trim()) v[C.way] = t.way; }
      } else {
        id = 'c' + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
      }
      v[C.id] = id;
    }
    if (!String(v[C.status] || '').trim()) v[C.status] = 'planned';
    if (v[C.when] === '' || v[C.when] === null) v[C.when] = new Date();
    if (!String(v[C.by] || '').trim()) v[C.by] = 'teacher';
    if (JSON.stringify(v) !== before) dirty = true;
    touched[map] = true;
  });
  if (dirty) range.setValues(vals);
  return touched;
}

/* ---------- the catalogue of tasks (built together with the map) ---------- */

/* The script cache; where it cannot be used, a stand-in that remembers nothing, so the script goes on without it. */
function cache_() {
  const none = { get: function () { return null; }, put: function () {}, remove: function () {} };
  try {
    const c = CacheService.getScriptCache();
    if (!c) return none;
    return {
      get: function (k) { try { return c.get(k); } catch (err) { return null; } },
      put: function (k, v, ttl) { try { c.put(k, v, ttl); } catch (err) {} },
      remove: function (k) { try { c.remove(k); } catch (err) {} }
    };
  } catch (err) { return none; }
}

function catalog_(map, fresh) {
  if (!MAPS[map]) return null;
  const cache = cache_();
  const ck = 'cat2:' + map;
  if (!fresh) {
    const hit = cache.get(ck);
    if (hit) { try { return JSON.parse(hit); } catch (err) {} }
  }
  let cat = fetchCatalog_(map);
  if (cat) {
    cache.put(ck, JSON.stringify(cat), 600);
    try { if (isActive_(map) || ss_().getSheetByName(tasksName_(map))) mirrorCatalog_(map, cat); } catch (err) {}
    return cat;
  }
  cat = readMirror_(map);
  if (cat) cache.put(ck, JSON.stringify(cat), 120);
  return cat;
}

function fetchCatalog_(map) {
  const urls = [RAW + MAPS[map].file, SITE + MAPS[map].file];
  for (let i = 0; i < urls.length; i++) {
    try {
      const res = UrlFetchApp.fetch(urls[i], { muteHttpExceptions: true, followRedirects: true });
      if (res.getResponseCode() !== 200) continue;
      const cat = JSON.parse(res.getContentText());
      if (cat && cat.goals && cat.goals.length) { cat._from = i === 0 ? 'GitHub' : 'site'; return cat; }
    } catch (err) { /* в простом триггере UrlFetchApp недоступен: возьмём копию из листа */ }
  }
  return null;
}

function tasksName_(map) { return 'Tasks ' + map.replace('-', '–'); }
function completedName_(map) { return 'Completed ' + map.replace('-', '–'); }

function mirrorCatalog_(map, cat) {
  const sh = sheet_(tasksName_(map), TASK_HEAD);
  const stamp = 'catalogue ' + cat.v;
  if (String(sh.getRange(1, 1).getNote() || '').indexOf(stamp) === 0) return;
  const rows = [];
  cat.goals.forEach(function (g) {
    g.tasks.forEach(function (t) {
      rows.push([g.id, g.unit, g.unitName, g.strand, g.label, g.formal, t.way, t.who, t.id, t.title, t.url || '', g.row || '']);
    });
  });
  sh.clearContents();
  sh.getRange(1, 1, 1, TASK_HEAD.length).setValues([TASK_HEAD]).setFontWeight('bold');
  if (rows.length) sh.getRange(2, 1, rows.length, TASK_HEAD.length).setValues(rows);
  sh.getRange(1, 1).setNote(stamp + '\nA copy of the map’s task list. It is refreshed by the script: do not edit it here.');
}

function readMirror_(map) {
  const sh = ss_().getSheetByName(tasksName_(map));
  if (!sh || sh.getLastRow() < 2) return null;
  const vals = sh.getRange(2, 1, sh.getLastRow() - 1, TASK_HEAD.length).getValues();
  const goals = [], byId = {};
  vals.forEach(function (v) {
    const id = String(v[0] || '').trim();
    if (!id) return;
    if (!byId[id]) {
      byId[id] = { id: id, unit: v[1], unitName: String(v[2]), strand: String(v[3]), label: String(v[4]), formal: String(v[5]), row: v[11], tasks: [] };
      goals.push(byId[id]);
    }
    byId[id].tasks.push({ way: String(v[6]), who: String(v[7]), id: String(v[8]), title: String(v[9]), url: String(v[10] || '') });
  });
  const note = String(sh.getRange(1, 1).getNote() || '');
  return { map: map, v: (note.match(/^catalogue (\S+)/) || [])[1] || 'sheet', goals: goals, _from: 'sheet copy' };
}

function catalogTask_(map, goal, task, fresh) {
  const cat = catalog_(map, fresh);
  if (!cat) return null;
  for (let i = 0; i < cat.goals.length; i++) {
    if (cat.goals[i].id !== goal) continue;
    const ts = cat.goals[i].tasks;
    for (let j = 0; j < ts.length; j++) if (ts[j].id === task) return ts[j];
  }
  return null;
}

/* ---------- “Completed”: goals down, students across ---------- */

function safeRebuild_(map) { try { rebuildCompleted_(map); } catch (err) {} }

function studentsOf_(map) {
  return students_().filter(function (s) { return s.group === map; });
}

function shortTask_(r) {
  if (r.id === 'e') return '';
  const t = String(r.task || '').split(' - ')[0].split(' — ')[0].trim();
  return t.length > 44 ? t.slice(0, 42) + '…' : t;
}

function cellLine_(r, tz) {
  const mark = r.status === 'checked' ? '✓✓' : r.status === 'done' ? '✓' : r.status === 'redo' ? '↻' : '○';
  const what = shortTask_(r);
  let s = mark + ' ' + (r.way || 'task') + (what ? ': ' + what : '');
  if (r.status === 'planned') return s + ' (planned)';
  if (r.status === 'redo') return s + ' (redo)';
  if (isDate_(r.when)) s += ' · ' + Utilities.formatDate(r.when, tz, 'd MMM');
  if (r.score !== '') s += ' · ' + r.score + '/10';
  return s;
}

/* Checks этой карты: последняя строка каждого задания — по цели и ученику (cell),
   и по цели — сколько учеников группы что-то выполнили и ждёт ли кого-то задание (goal). */
function tally_(map, studs) {
  const inGroup = {};
  studs.forEach(function (s) { inGroup[s.name.toLowerCase()] = true; });
  const cell = {}, goal = {};
  readChecks_().forEach(function (r) {
    if (r.map !== map || !r.goal || !r.id) return;
    const who = r.student.toLowerCase(), k = r.goal + '|' + who;
    if (!cell[k]) cell[k] = { goal: r.goal, who: who, order: [], last: {} };
    if (!(r.id in cell[k].last)) cell[k].order.push(r.id);
    cell[k].last[r.id] = r;
  });
  Object.keys(cell).forEach(function (k) {
    const c = cell[k];
    if (!inGroup[c.who]) return;
    const g = goal[c.goal] || (goal[c.goal] = { done: 0, open: false });
    const has = function (a, b) { return c.order.some(function (id) { const st = c.last[id].status; return st === a || st === b; }); };
    if (has('done', 'checked')) g.done++;
    else if (has('planned', 'redo')) g.open = true;
  });
  return { cell: cell, goal: goal };
}

/* Колонка Taught? как она есть в листе: где стоит, в каком порядке идут цели, что вписал учитель. */
function readTaught_(sh) {
  const out = { col: -1, heading: true, order: [], raw: {}, marks: {} };
  const lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
  if (lastRow < 1 || lastCol < 1) return out;
  const head = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
  out.col = head.indexOf('taught?');
  /* the heading was wiped or renamed, but the column is where it belongs (its neighbour says so): it is still hers */
  if (out.col < 0 && head[TAUGHT + 1] === DONE_HEAD[TAUGHT + 1].toLowerCase()) { out.col = TAUGHT; out.heading = false; }
  if (lastRow < 2) return out;
  const ids = sh.getRange(2, 1, lastRow - 1, 1).getValues();
  const vals = out.col < 0 ? null : sh.getRange(2, out.col + 1, lastRow - 1, 1).getValues();
  ids.forEach(function (row, i) {
    const id = String(row[0] === null || row[0] === undefined ? '' : row[0]).trim();
    out.order.push(id);
    if (!id || !vals) return;
    const v = vals[i][0];
    if (v === '' || v === null || v === undefined) return;
    out.raw[id] = v;
    const word = TAUGHT_WORDS[String(v).trim().toLowerCase()];
    if (word) out.marks[id] = word;
  });
  return out;
}

/* Где класс: 'covered' | 'now' | '' по каждой цели каталога. Слово учителя сильнее подсчёта. */
function classStates_(cat, n, goalTally, marks) {
  const half = Math.ceil(n / 2), out = {};
  cat.goals.forEach(function (g) {
    const t = goalTally[g.id] || { done: 0, open: false };
    let s = (t.done > 0 && t.done >= half) ? 'covered' : (t.done > 0 || t.open) ? 'now' : '';
    const m = marks[g.id];
    if (m) s = m === 'ahead' ? '' : m;
    out[g.id] = s;
  });
  return out;
}

/* То, что получает карта: только коды целей. */
function classPublic_(map, states) {
  const covered = [], now = [];
  Object.keys(states).forEach(function (g) {
    if (states[g] === 'covered') covered.push(g); else if (states[g] === 'now') now.push(g);
  });
  return { ok: true, v: V, map: map, covered: covered, now: now };
}
function classKey_(map) { return 'class2:' + map; }

function rebuildCompleted_(map) {
  const cat = catalog_(map, false);
  if (!cat) return;
  const studs = studentsOf_(map);
  const tz = Session.getScriptTimeZone();
  const t = tally_(map, studs);
  const sh = sheet_(completedName_(map), DONE_HEAD);
  const old = readTaught_(sh);
  const states = classStates_(cat, studs.length, t.goal, old.marks);
  const head = DONE_HEAD.concat(studs.map(function (s) { return s.name; }));
  const rows = [head];
  cat.goals.forEach(function (g) {
    const cells = studs.map(function (s) {
      const c = t.cell[g.id + '|' + s.name.toLowerCase()];
      return c ? c.order.map(function (id) { return cellLine_(c.last[id], tz); }).join('\n') : '';
    });
    const doneBy = t.goal[g.id] ? t.goal[g.id].done : 0;
    rows.push([g.id, 'U' + g.unit + ' · ' + g.unitName, g.strand, g.label + ' — ' + g.formal, g.row || '',
               studs.length ? doneBy + ' of ' + studs.length : '',
               old.raw[g.id] === undefined ? '' : old.raw[g.id], states[g.id]].concat(cells));
  });
  const width = head.length, had = sh.getLastColumn();
  if (sh.getMaxColumns() < width) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
  /* The usual case: the sheet already has these goals in this order. Then everything is written
     around the Taught? column and that column is never touched, so a word the teacher is typing
     while a student hands something in cannot be lost. Otherwise (the first build, a changed list
     of goals, a sorted sheet) the table is written whole and her words go back by goal code. */
  const inPlace = old.col === TAUGHT && old.order.length === cat.goals.length &&
    cat.goals.every(function (g, i) { return old.order[i] === g.id; });
  if (inPlace) {
    if (!old.heading) sh.getRange(1, TAUGHT + 1).setValue(DONE_HEAD[TAUGHT]);
    sh.getRange(1, 1, rows.length, TAUGHT).setValues(rows.map(function (r) { return r.slice(0, TAUGHT); }));
    sh.getRange(1, TAUGHT + 2, rows.length, width - TAUGHT - 1).setValues(rows.map(function (r) { return r.slice(TAUGHT + 1); }));
    const lastCol = sh.getLastColumn();                       // a student who left the group leaves no column behind
    if (lastCol > width) sh.getRange(1, width + 1, Math.max(sh.getLastRow(), 1), lastCol - width).clearContent();
  } else {
    sh.clearContents();
    sh.getRange(1, 1, rows.length, width).setValues(rows);
  }
  cache_().put(classKey_(map), JSON.stringify(classPublic_(map, states)), 600);
  try {
    sh.getRange(1, 1, 1, width).setFontWeight('bold');
    sh.getRange(1, 1).setNote('Built from the Checks sheet after every change: edit Checks, not this table.\n' +
      'The one column that is yours here is Taught?.\n' +
      '✓ done (trainer or student) · ✓✓ checked by the teacher · ○ planned · ↻ redo.\n' +
      'Only students whose Group is ' + map + ' are shown.');
    sh.getRange(1, TAUGHT + 1).setNote('The only column of this table you fill in. It decides what the map shows the class.\n' +
      'Empty: the script decides. A goal is covered when at least half of the group has done a task on it; ' +
      'it is “now” when a task is planned, or fewer than half have done one.\n' +
      'yes: the class has covered this goal (use it for everything taught before this table existed).\n' +
      'now: the class is working on it.\n' +
      'no: keep it as “ahead”, whatever the count says.\n' +
      'The next column shows the result. Do not rename or move this column.');
    sh.getRange(1, TAUGHT + 2).setNote('What the map shows the class for this goal: covered, now, or nothing (still ahead).');
    if (!inPlace) {
      sh.setFrozenRows(1); sh.setFrozenColumns(1);
      sh.setColumnWidth(2, 190); sh.setColumnWidth(4, 260);
      sh.setColumnWidth(TAUGHT + 1, 80); sh.setColumnWidth(TAUGHT + 2, 90);
      sh.getRange(2, TAUGHT + 1, Math.max(rows.length - 1, 1), 1)
        .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(TAUGHT_LIST, true).setAllowInvalid(true).build())
        .setBackground('#FFF8DC');
    }
    /* a column that was not there before belongs to a new student: wide enough for a line of text.
       Widths the teacher has set herself are left alone. */
    for (let c = Math.max(had, DONE_HEAD.length) + 1; c <= width; c++) sh.setColumnWidth(c, 230);
    sh.getRange(2, 1, rows.length - 1, width).setWrap(true).setVerticalAlignment('top');
  } catch (err) { /* оформление не обязательно */ }
}

/* Для слоя «пройдено / сейчас / впереди» на карте. Открыт всем, поэтому в ответе только коды целей. */
function classView_(map) {
  const cache = cache_();
  const hit = cache.get(classKey_(map));
  if (hit) { try { return JSON.parse(hit); } catch (err) {} }
  const none = { ok: true, v: V, map: map, covered: [], now: [] };
  if (!isActive_(map) && !ss_().getSheetByName(completedName_(map))) return none;     // another group's map: nothing here to tell
  const cat = catalog_(map, false);
  if (!cat) return none;
  const studs = studentsOf_(map);
  const sh = ss_().getSheetByName(completedName_(map));
  const view = classPublic_(map, classStates_(cat, studs.length, tally_(map, studs).goal, sh ? readTaught_(sh).marks : {}));
  cache.put(classKey_(map), JSON.stringify(view), 600);
  return view;
}

/* ---------- sheets ---------- */

function ss_() { return SpreadsheetApp.getActive(); }

function sheet_(title, headers) {
  const ss = ss_();
  let sh = ss.getSheetByName(title);
  if (!sh) {
    sh = ss.insertSheet(title);
    sh.getRange(1, 1, 1, headers.length).setValues([headers])
      .setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function logEvent_(name, type, id) {
  sheet_('Events', ['When', 'Name', 'Type', 'Id'])
    .appendRow([new Date(), name, type, id]);
}

/* State: row per student (col A), column per achievement key (row 1). */
function setState_(name, key) {
  const sh = sheet_('State', ['Name']);
  const header = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0];
  let col = header.indexOf(key) + 1;
  if (col === 0) {
    col = header.length + 1;
    sh.getRange(1, col).setValue(key).setFontWeight('bold');
  }
  let row = findRow_(sh, name);
  if (row === 0) {
    row = sh.getLastRow() + 1;
    sh.getRange(row, 1).setValue(name);
  }
  const cell = sh.getRange(row, col);
  if (String(cell.getValue()) !== '') return false; // already earned
  cell.setValue(new Date());
  return true;
}

function stateKeys_(name) {
  const sh = sheet_('State', ['Name']);
  const lastCol = sh.getLastColumn();
  if (lastCol < 2) return [];
  const header = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  const row = findRow_(sh, name);
  if (row === 0) return [];
  const vals = sh.getRange(row, 1, 1, lastCol).getValues()[0];
  const keys = [];
  for (let c = 1; c < lastCol; c++) {
    if (String(vals[c]) !== '') keys.push(String(header[c]));
  }
  return keys;
}

function findRow_(sh, name) {
  const last = sh.getLastRow();
  if (last < 2) return 0;
  const names = sh.getRange(2, 1, last - 1, 1).getValues();
  for (let i = 0; i < names.length; i++) {
    if (String(names[i][0]).trim().toLowerCase() === name.toLowerCase()) return i + 2;
  }
  return 0;
}

function isoDate_(v) {
  if (isDate_(v)) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(v || '');
}

/* ---------- output ---------- */

function sanitizeCb_(cb) {
  cb = String(cb || '').replace(/[^\w.$]/g, '');
  return cb || null;
}

function out_(obj, cb) {
  if (obj && typeof obj === 'object' && !('v' in obj)) obj.v = V;   // the map tells version 1 from 2 by this
  const s = JSON.stringify(obj);
  if (cb) {
    return ContentService.createTextOutput(cb + '(' + s + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(s)
    .setMimeType(ContentService.MimeType.JSON);
}
