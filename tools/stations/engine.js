/* ==========================================================================
   Student-station trainers: shared runtime.

   A trainer here is built from one sheet handed in from Build a Station, and
   it is built from that sheet EXACTLY AS WRITTEN. Nothing a student wrote is
   corrected, completed or reworded. Where the sheet does not fit together,
   the page does not paper over the join: it shows an amber "seam" card at the
   spot, quoting the lines involved and asking the author to change them or to
   defend them.

   Rules this file keeps:
   - Every word shown as coming from the sheet is taken from SHEET itself, by
     sq() / iq() / cut(). Nothing is retyped, so a typo cannot be "fixed" by
     accident. The test suite checks every .vt element against the sheet.
   - Anything the builder had to invent because the sheet was silent is
     marked with guess(), so it is never mistaken for the student's idea.
   - No names. The author recognises the station by its title.

   A sheet can have a second version. When the author has played the trainer
   and answered its cards, the answers are stored beside the sheet word for
   word (SHEET.moves, by card id) and the station file is gone through again.
   A card whose cause the answer removes becomes a green "settled" card: it
   shows the answer at the place it changed. A line of the sheet that the
   answer overtook stays on the page, greyed, as the first version.
   The sheet itself is never rewritten, and an answer is not a new line of the
   sheet: only the author can rewrite a line. Where the sheet still says what
   an answer has taken back, that is a new amber card.

   A card may come with a typed start (`clue`): the first words of the answer
   the builder expects, put into the answer field so that the author does not
   face an empty box. They are the builder's words, not the author's. A field
   that still holds only the typed start has NOT been answered, and the hand-in
   file names the typed start on a line of its own, so that nobody takes it for
   the author's wording later.

   A third kind of sheet (SHEET.kind === 'answers') has no template behind it at
   all: the teacher set numbered questions and the student wrote an answer under
   each. The answers are built into a trainer as if they were its instruction,
   a stage per answer. Such a sheet has no sentence to earn, so the stage that
   checks the sentence part by part checks something else by the same moves
   (DEF.check says what — the numbers of the sheet against the counts, say),
   and a station file may put that stage where it belongs among its own.

   A page can be light (DEF.light): the same rules with less text on the screen.
   The sheet is not printed on the first stage; it is kept whole in a drop-down
   at the foot of the page. The builder's notes are folded away under their
   heading, which stays in sight, and the report folds what is not a to-do.
   The quotes are as exact as anywhere else.

   A trainer can also be built again from the same sheet after the teacher has
   read it (SHEET.edition, a builder's edition; not a second version, which
   only the author's answers make). Each edition keeps its own saved state,
   and the page links to the first one (SHEET.first), which stays as it was.

   SHEET, STATION_ID, SLUG, NAMES are injected by build.py. A station file calls
   boot({...}) with its stages, seams, sentence parts and report notes.
   ========================================================================== */
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------------- words from the sheet ---------------- */

/* a block quote: one whole field, or a stretch cut out of one */
function sq(text, src) {
  return `<blockquote class="sq"><span class="src">${esc(src)}</span><span class="vt">${esc(text)}</span></blockquote>`;
}
/* a few words quoted inside a sentence */
function iq(text) { return `<q class="vt iq">${esc(text)}</q>`; }
/* the stretch of a sheet field from one marker to another, cut out of the sheet
   itself. Throws if the markers are not there, so a misquote cannot ship. */
function cut(full, from, to) {
  const a = full.indexOf(from);
  if (a < 0) throw new Error('not on the sheet: ' + from);
  if (!to) return full.slice(a);
  const b = full.indexOf(to, a);
  if (b < 0) throw new Error('not on the sheet: ' + to);
  return full.slice(a, b + to.length);
}
/* a few words that must stand on the sheet exactly like this */
function exact(full, s) {
  if (!full.includes(s)) throw new Error('not on the sheet: ' + s);
  return s;
}
const PIECE = i => SHEET.pieces[i].text;
const TICKED = () => SHEET.pieces.find(p => p.chosen).text;
/* An Invention Trail sheet (SHEET.kind === 'trail') is laid out differently: a
   trail, a table of stations, and the trainer spec. Its words are quoted by
   reference just the same. ST(n) takes the station's own number, as the author
   numbered the rows; TR and TC are table A and table C. */
const ST = n => SHEET.stations.find(s => s.n === n);
const STC = (n, key) => ST(n)[key];
const TR = key => SHEET.A[key];
const TC = key => SHEET.C[key];
/* A sheet of answered questions: QA(n) is one question with its answer, as the
   teacher numbered them; ASK(n) the question, ANS(n) the answer. */
const QA = n => SHEET.qa.find(x => x.n === n);
const ASK = n => QA(n).q;
const ANS = n => QA(n).a;
const ITEMS = () => SHEET.kind === 'trail' ? SHEET.stations : SHEET.kind === 'answers' ? SHEET.qa : SHEET.pieces;
/* the name a page goes by: the station's name, the trail's, or the title of a sheet of answers */
const TITLE = () => SHEET.kind === 'answers' ? SHEET.title : SHEET.A.name;
/* the author's answer to a card of the version before this one, word for word */
const MOVE = id => {
  const m = (SHEET.moves || {})[id];
  if (typeof m !== 'string') throw new Error('no answer on file for card ' + id);
  return m;
};
/* a line of the first version that the author has since replaced or corrected */
function sqOld(text, src) {
  return `<blockquote class="sq old"><span class="src">${esc(src)}</span><span class="vt">${esc(text)}</span></blockquote>`;
}

/* ---------------- the builder's own voice ---------------- */

/* A page may sort its cards into named groups. When it does, the cards stop
   being "stuck points" and become questions: a student meeting nine identical
   amber "THE BUILDER GOT STUCK" headings reads nine failures, which is not what
   they are. The groups say which is which, and the key at the top of the sheet
   stage gives the shape of the page before the first card is met. */
const GROUP = id => (DEF.groups || []).find(g => g.cards.includes(id));
const WORDS = () => DEF.groups
  ? { head: '❓ A question about your sheet', title: 'The questions about your sheet',
      one: 'question', many: 'questions', file: 'THE QUESTIONS ABOUT YOUR SHEET',
      counted: 'Questions answered' }
  : { head: '🧩 The builder got stuck', title: 'Where the builder got stuck',
      one: 'stuck point', many: 'stuck points', file: 'WHERE THE BUILDER GOT STUCK',
      counted: 'Stuck points answered' };

const KIND = {
  disagree: 'Two lines disagree',
  hole: 'The sheet does not say',
  nobuild: 'Could not be built',
  fact: 'Check this fact',
};

function guess(html) {
  return DEF && DEF.light
    ? `<details class="guess fold"><summary>🔧 Builder&rsquo;s guess</summary><p>${html}</p></details>`
    : `<p class="guess"><b>🔧 Builder&rsquo;s guess.</b> ${html}</p>`;
}

/* ---------------- state ---------------- */

/* each version of a sheet keeps its own saved state: marks and answers made on
   the first version must not be laid over the cards and sentence of the second */
const SAVE_KEY = 'meridian-station-' + STATION_ID + (SHEET.version > 1 ? '-v' + SHEET.version : '') +
  (SHEET.edition > 1 ? '-e' + SHEET.edition : '');
let DEF = null, STAGES = [], S = null, FX = null;

function freshState() {
  return { stage: 0, seen: {}, notes: {}, cover: {}, compared: false, visited: { 0: true }, x: DEF.fresh() };
}
function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (raw && typeof raw === 'object' && raw.x) {
      const f = freshState();
      return Object.assign(f, raw, { x: Object.assign(f.x, raw.x) });
    }
  } catch (e) { /* a broken or blocked store just means a fresh start */ }
  return freshState();
}
function saveState() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* private mode: keep going unsaved */ }
}

/* ---------------- seams ---------------- */

function seam(id) {
  const m = DEF.seams[id];
  if (!m) throw new Error('unknown seam ' + id);
  S.seen[id] = true;
  /* an untouched field shows the typed start; a field the player has emptied stays empty */
  const clue = clueOf(id);
  const value = S.notes[id] !== undefined ? S.notes[id] : clue;
  return `<section class="seam" data-seam="${id}">
    <div class="seamhead"><span class="seamtag">${WORDS().head}</span>${(g =>
      g ? `<span class="chip grp g-${g.key}">${g.key} · ${g.name}</span>`
        : `<span class="chip k-${m.kind}">${KIND[m.kind]}</span>`)(GROUP(id))}</div>
    <h3>${m.title}</h3>
    <div class="seambody">${m.body()}</div>
    <p class="seamask">${m.ask}</p>
    <label class="seamlab" for="note-${id}">${DEF.light
      ? (clue ? 'Your answer. The first words are typed for you:' : 'Your answer:')
      : clue
      ? 'Your move — the first words are typed to start you off. Finish them, or delete them and write your own:'
      : 'Your move — change it, or say why it is right as it is:'}</label>
    <textarea class="fld${clue && value && !answered(id) ? ' isclue' : ''}" id="note-${id}" data-note="${id}" rows="${Math.max(2, value.split('\n').length + (clue ? 1 : 0))}" placeholder="I would change … / It is right, because …">${esc(value)}</textarea>
  </section>`;
}
const seamIds = () => Object.keys(DEF.seams);
/* the typed start of a card's answer, if the station gives one */
const clueOf = id => (DEF.seams[id] && DEF.seams[id].clue) || '';
const flat = s => String(s || '').replace(/\s+/g, ' ').trim();
/* A card is answered once the player has written something of their own.
   A field that holds nothing, or only the typed start, is not an answer. */
const answered = id => { const v = flat(S.notes[id]); return v.length > 0 && v !== flat(clueOf(id)); };

/* a card of the earlier version that the author's answer has settled */
const settledIds = () => Object.keys(DEF.settled || {});
function settled(id) {
  const m = (DEF.settled || {})[id];
  if (!m) throw new Error('unknown settled card ' + id);
  return `<section class="seam done" data-settled="${id}">
    <div class="seamhead"><span class="seamtag">✅ Settled by the author</span><span class="chip k-${m.kind}">first version: ${KIND[m.kind].toLowerCase()}</span></div>
    <h3>${m.title}</h3>
    <div class="seambody">${m.was()}</div>
    ${sq(MOVE(id), 'The author’s answer · ' + SHEET.revised)}
    <p class="seamreply"><b>The builder:</b> ${m.reply}</p>
  </section>`;
}
/* the same card in the report, with the answer */
function settledBrief(id) {
  const m = DEF.settled[id];
  const at = STAGES.findIndex(s => s.key === m.stage);
  return `<li><span class="chip v-yes">settled</span> <b>${m.title}</b>
    ${sq(MOVE(id), 'The author’s answer · ' + SHEET.revised)}
    <p class="lwhy">${m.now} <button type="button" class="ghost sm" data-act="go" data-n="${at}">See it in stage ${at}</button></p></li>`;
}
/* and on the sheet stage, without it: an answer is shown where it is built in,
   so that a guess the trainer asks for on the way is still a guess */
function settledLine(id) {
  const m = DEF.settled[id];
  const at = STAGES.findIndex(s => s.key === m.stage);
  return `<li><span class="chip v-yes">settled</span> <b>${m.title}</b>
    <p class="lwhy">${m.now} <button type="button" class="ghost sm" data-act="go" data-n="${at}">See it in stage ${at}</button></p></li>`;
}
/* the sentence the trainer is held to. DEF.sentence is set when an answer of the
   author has overtaken the sentence on the sheet; it must come from MOVE(). */
const SENTENCE = () => DEF.sentence || SHEET.B.sentence;

/* ---------------- the three stages every station has ---------------- */

function sheetStage() {
  return {
    key: 'sheet', label: DEF.light ? 'Start' : 'The sheet',
    title: DEF.light ? (DEF.startTitle || 'Before you start') : 'The sheet this trainer was built from',
    note: DEF.light
      ? (DEF.startNote || 'The sheet this trainer was built from is at the foot of the page, <b>exactly as it was handed in</b>.')
      : SHEET.version > 1
      ? 'Read it first: the sheet <b>exactly as it was handed in</b>, and under it the cards the author has answered since. Everything after this stage was built from the sheet and from those answers, and from nothing else.'
      : 'Read it first. It is shown <b>exactly as it was handed in</b> — spelling, grammar and all. Everything after this stage was built from these lines and from nothing else.',
    done: () => true,
    html() {
      if (SHEET.kind === 'trail') return trailSheet();
      if (SHEET.kind === 'answers') return answersSheet();
      const tags = DEF.pieceTags || {};
      const rep = DEF.replaced || {};
      const line = (key, text, src) => rep[key]
        ? sqOld(text, src + ' · first version') + `<p class="oldnote">${rep[key]}</p>`
        : sq(text, src);
      const pieces = SHEET.pieces.map((p, i) =>
        `<li class="${p.chosen ? 'chosen' : ''}"><span class="vt">${esc(p.text)}</span>` +
        (p.chosen ? ' <b class="tick">★ chosen as the station</b>' : '') +
        (tags[i] ? ` <span class="ptag">${tags[i]}</span>` : '') + '</li>').join('');
      return `<div class="sheetgrid">
        <div>
          <h3 class="sub">The invention</h3>
          ${sq(SHEET.invention, 'Invention')}
          ${sq(SHEET.purpose, 'What it is for')}
          <h3 class="sub">Pieces found</h3>
          <ol class="pcs">${pieces}</ol>
        </div>
        <div>
          <h3 class="sub">Table A — the station</h3>
          ${sq(SHEET.A.name, 'Station name')}
          ${sq(SHEET.A.what, 'What it is')}
          ${sq(SHEET.A.borrowed, 'Borrowed from')}
          ${sq(SHEET.A.know, 'Did they know?')}
          ${sq(SHEET.A.away, 'Take it away')}
          <h3 class="sub">Table B — the trainer instruction</h3>
          ${sq(SHEET.B.actions, 'What the player does, in order')}
          ${line('wrong', SHEET.B.wrong, 'What they should get wrong')}
          ${line('sentence', SHEET.B.sentence, 'The one sentence afterwards')}
        </div>
      </div>
      ${(DEF.sheetSeams || []).map(seam).join('')}
      ${settledIds().length ? `<h3 class="sub ok">The second version · ${SHEET.revised}</h3>
        <p class="lead">The author played the first version of this trainer and answered every card the builder had left in it.
        The answers are built into the stages that follow, and each one is shown word for word at the place it changed.
        The lines of the sheet that an answer overtook stay above, in grey.</p>
        <ul class="settledlist">${settledIds().map(settledLine).join('')}</ul>` : ''}`;
    },
    on() {},
  };
}

/* the sheet of an Invention Trail: the trail, its stations, and the trainer spec */
function trailSheet() {
  const tags = DEF.stationTags || {};
  const row = (k, v) => `<tr><th>${k}</th><td class="vt">${esc(v)}</td></tr>`;
  const cards = SHEET.stations.map(s =>
    `<li class="${s.chosen ? 'chosen' : ''}">
      <h4 class="stn"><span class="vt">${s.n}. ${esc(s.name)}</span>${s.chosen ? ' <b class="tick">★ goes into the trainer</b>' : ''}</h4>
      <table class="sheet">
        ${row('What it is', s.what)}${row('Borrowed from', s.borrowed)}${row('Module', s.module)}
        ${row('Take it out — what breaks?', s.away)}${row('Load-bearing, or just usable?', s.verdict)}
      </table>${tags[s.n] ? `<p class="ptag">${tags[s.n]}</p>` : ''}</li>`).join('');
  return groupKey() + `<div class="sheetgrid">
    <div>
      <h3 class="sub">A · the trail</h3>
      ${sq(TR('invention'), 'The invention')}
      ${sq(TR('name'), 'Your name for the trail')}
      ${sq(TR('sentence'), 'What a visitor can say after walking it')}
      ${sq(TR('module'), 'Which module it mainly belongs to')}
      <h3 class="sub">C · the station that becomes a trainer</h3>
      ${sq(TC('which'), 'Which station')}
      ${sq(TC('wrong'), 'What they should get wrong')}
      ${sq(TC('sentence'), 'The one sentence afterwards')}
    </div>
    <div>
      <h3 class="sub">B · the stations</h3>
      <ol class="stations">${cards}</ol>
    </div>
  </div>
  <h3 class="sub">C · what the learner does there, in order</h3>
  ${sq(TC('actions'), 'The whole instruction, as handed in')}
  ${(DEF.sheetSeams || []).map(seam).join('')}`;
}

/* An answer that came with formatting (x.blocks: its paragraphs, each with its kind and with the places
   where bold, italic and links stood) is shown as its author laid it out. The words are the sheet's;
   a link is marked and its address shown on hover, but it is not a link here. */
function runs(b) {
  let out = '', at = 0;
  (b.r || []).slice().sort((x, y) => x[0] - y[0]).forEach(([a, z, kind, href]) => {
    const inner = esc(b.t.slice(a, z));
    out += esc(b.t.slice(at, a)) + (kind === 'b' ? `<b>${inner}</b>` : kind === 'i' ? `<i>${inner}</i>`
      : `<span class="lk" title="${esc(href)}">${inner}</span>`);
    at = z;
  });
  return out + esc(b.t.slice(at));
}
function answerHtml(n) {
  let out = '', list = null;
  const close = () => { if (list) { out += `</${list}>`; list = null; } };
  QA(n).blocks.forEach(b => {
    const kind = b.k === 'li' ? 'ul' : b.k === 'oli' ? 'ol' : null;
    if (kind !== list) { close(); if (kind) { out += `<${kind} class="ansl">`; list = kind; } }
    if (b.k === 'h') out += `<h5 class="ansh vt">${runs(b)}</h5>`;
    else if (kind) out += `<li${b.k === 'oli' ? ` value="${b.n}"` : ''}><span class="vt">${runs(b)}</span></li>`;
    else out += `<p class="vt">${runs(b)}</p>`;
  });
  close();
  return out;
}
/* The same, folded under a line that says what it is: such answers run to hundreds of words, and a stage
   needs its answer at hand without being pushed down the page by it. An opened answer stays open. */
function answerBox(n, label) {
  const words = ANS(n).split(/\s+/).filter(Boolean).length;
  return `<details class="ans" data-n="${n}"${S.open && S.open[n] ? ' open' : ''}>
    <summary><span class="ansn">${n}</span><span class="anst">${label || 'Answer ' + n}</span><span class="answ">exactly as handed in &middot; ${words} words</span></summary>
    <div class="ansbody">${answerHtml(n)}</div></details>`;
}

/* a sheet of answered questions, whole: how it begins, then each question with its answer */
function answersSheetHtml() {
  return (SHEET.intro ? `<h3 class="sub">How the sheet begins</h3>${sq(SHEET.intro, 'Before the first question')}` : '') +
    `<h3 class="sub">The ${SHEET.qa.length} questions, and the answers as handed in</h3>
    <ol class="qas">${SHEET.qa.map(x => `<li>
      <h4 class="qhead"><span class="vt">${x.n}. ${esc(x.q)}</span></h4>
      ${x.blocks ? answerBox(x.n) : sq(x.a, 'Answer ' + x.n)}</li>`).join('')}</ol>`;
}
/* the first stage of such a page. A light page does not print the sheet here: it is at the foot (sheetFoot) */
function answersSheet() {
  return (DEF.light && DEF.startHtml ? DEF.startHtml() : '') +
    groupKey() +
    (DEF.sheetNote ? guess(DEF.sheetNote) : '') +
    (DEF.light ? '' : answersSheetHtml()) +
    (DEF.sheetSeams || []).map(seam).join('');
}
/* the foot of a light page, in small print: the way to the first edition of the trainer, and the sheet in a
   drop-down, whole. It is written once, when the page starts, and no stage redraws it. */
function sheetFoot() {
  const foot = $('#sheetFoot');
  if (!foot || !DEF.light || SHEET.kind !== 'answers') return;
  foot.hidden = false;
  foot.innerHTML =
    (SHEET.first ? `<p class="firstv"><a href="${esc(SHEET.first.href)}">The first version of this trainer</a> &middot; ${esc(SHEET.first.date)}, kept as it was.</p>` : '') +
    `<details class="fold sheetfold" id="sheetFold"><summary>The student&rsquo;s sheet content</summary>
      <p class="foldnote">Exactly as it was handed in: spelling, grammar and all.</p>
      ${answersSheetHtml()}</details>`;
}

/* the shape of the page's questions, shown at the top of the sheet stage */
function groupKey() {
  if (!DEF.groups) return '';
  return `<div class="gkey">
    <h3 class="sub">The ${seamIds().length} questions on this page</h3>
    <p class="lead">${DEF.groupsLede}</p>
    <ol class="glist">${DEF.groups.map(g => `<li class="g-${g.key}">
      <b>${g.key} · ${g.name}</b> <span class="gn">${g.cards.length} ${g.cards.length === 1 ? 'question' : 'questions'}</span>
      <span class="gnote">${g.note}</span></li>`).join('')}</ol>
  </div>`;
}

const VERDICT = { yes: ['shown', 'v-yes'], half: ['half shown', 'v-half'], no: ['not shown', 'v-no'] };
/* What the part-by-part stage checks. By default the one sentence of the sheet: did the trainer show
   each part of it? A station file can check something else by the same moves (DEF.check): then each
   part is a stretch of the sheet with the place it stands in (p.src), and the words below are its own. */
const CHECK = () => Object.assign({
  key: 'sentence', label: 'The sentence', title: 'Did the trainer earn its sentence?',
  note: 'A trainer is finished when the player can say its one sentence <b>because of what they did</b>, not because they were told. Check this one, part by part.',
  yes: 'I saw it', no: 'I did not', mineYes: 'I saw it', mineNo: 'I did not see it',
  compare: 'Compare with the builder', again: 'Mark them again',
  verdict: VERDICT, file: 'THE SENTENCE, PART BY PART',
}, DEF.check || {});
const verdictOf = p => p.verdict || CHECK().verdict[p.shown];

function sentenceStage() {
  const C = CHECK();
  return {
    key: C.key, label: C.label, title: C.title,
    note: C.note,
    done: () => S.compared,
    html() {
      const parts = DEF.cover;
      const all = parts.every((p, i) => S.cover[i]);
      const rows = parts.map((p, i) => {
        const mine = S.cover[i];
        const v = verdictOf(p);
        const clash = S.compared && ((mine === 'y') !== (p.shown === 'yes'));
        return `<tr class="${clash ? 'clash' : ''}">
          <td class="cpart">${iq(p.t)}${p.src ? `<span class="csrc">${esc(p.src)}</span>` : ''}</td>
          <td class="cbtn">
            <button type="button" class="opt ${mine === 'y' ? 'on' : ''}" data-act="cov" data-i="${i}" data-v="y" ${S.compared ? 'disabled' : ''}>${C.yes}</button>
            <button type="button" class="opt ${mine === 'n' ? 'on' : ''}" data-act="cov" data-i="${i}" data-v="n" ${S.compared ? 'disabled' : ''}>${C.no}</button>
          </td>
          <td class="cver">${S.compared ? `<span class="chip ${v[1]}">${v[0]}</span> <span class="cwhy">${p.why}</span>` : ''}</td>
        </tr>`;
      }).join('');
      const nYes = parts.filter(p => p.shown === 'yes').length;
      const after = !S.compared ? '' : `
        <div class="${nYes === parts.length ? 'donebar' : 'scoreband'}">${
          C.score ? C.score(nYes, parts.length)
          : nYes === parts.length
            ? `The trainer showed every part of the sentence: ${nYes} of ${parts.length}.`
            : `The trainer showed ${nYes} of the ${parts.length} parts of its own sentence.`}</div>
        ${DEF.coverNote ? `<p class="lead">${DEF.coverNote}</p>` : ''}
        ${(DEF.coverSeams || []).map(seam).join('')}`;
      if (DEF.check) {
        return `<p class="lead">${C.lead}</p>
          <table class="covtable">${rows}</table>
          <div class="scenebtns">
            <button type="button" class="act" data-act="compare" ${all && !S.compared ? '' : 'disabled'}>${C.compare}</button>
            ${S.compared ? `<button type="button" class="ghost" data-act="uncompare">${C.again}</button>` : ''}
          </div>
          ${after}`;
      }
      return `<p class="lead">${DEF.sentence
          ? 'The first version could not show the whole sentence on the sheet, and the author has since answered otherwise. So after this trainer you should be able to say:'
          : 'The sheet says that after this trainer you should be able to say:'}</p>
        ${DEF.sentence
          ? sq(SENTENCE(), 'The author’s answer · ' + SHEET.revised) +
            sqOld(SHEET.B.sentence, 'Table B · the one sentence afterwards · first version') +
            (DEF.sentenceNote ? guess(DEF.sentenceNote) : '')
          : sq(SHEET.B.sentence, 'Table B · the one sentence afterwards')}
        <p class="lead">Here it is in parts. For each part: did the trainer <b>show</b> it to you? Mark every part, then compare with the builder&rsquo;s notes.</p>
        <table class="covtable">${rows}</table>
        <div class="scenebtns">
          <button type="button" class="act" data-act="compare" ${all && !S.compared ? '' : 'disabled'}>Compare with the builder</button>
          ${S.compared ? '<button type="button" class="ghost" data-act="uncompare">Mark them again</button>' : ''}
        </div>
        ${after}`;
    },
    on(act, el) {
      if (act === 'cov') S.cover[el.dataset.i] = el.dataset.v;
      if (act === 'compare') S.compared = true;
      if (act === 'uncompare') { S.compared = false; S.cover = {}; }
    },
  };
}

function exportText() {
  const L = [];
  const trail = SHEET.kind === 'trail', answers = SHEET.kind === 'answers';
  L.push(`${trail ? 'TRAIL' : answers ? 'ANSWERS' : 'STATION'} CHECK — ${TITLE()} (${STATION_ID})`);
  L.push((trail
    ? `The trainer was built from the Invention Trail sheet exactly as written. The station in it: ${SHEET.C.which}.`
    : answers
    ? `The trainer was built from the answers to ${SHEET.qa.length} questions, exactly as written.`
    : 'The trainer was built from the Build a Station sheet exactly as written.') +
    (SHEET.version > 1 ? ` Version ${SHEET.version}: the author’s answers of ${SHEET.revised} are built in.` : '') +
    (SHEET.edition > 1 ? ` Edition ${SHEET.edition} of the trainer.` : ''));
  const ids = seamIds(), found = ids.filter(id => S.seen[id]).length;
  L.push(ids.length
    ? `${WORDS().counted}: ${ids.filter(id => S.seen[id] && answered(id)).length} of ${ids.length}` + (found < ids.length ? ` (found so far: ${found})` : '')
    : `No ${WORDS().many} in this version.`);
  L.push('');
  L.push(WORDS().file);
  if (!ids.length) L.push('(nowhere in this version)');
  seamIds().forEach((id, i) => {
    const m = DEF.seams[id];
    L.push(`${i + 1}. [${KIND[m.kind]}] ${m.plain || m.title}`);
    if (S.seen[id] && clueOf(id)) L.push(`   Typed to start the player off: ${clueOf(id).split('\n').map(x => x.trim()).filter(Boolean).join(' / ')}`);
    L.push(S.seen[id] ? `   My move: ${answered(id) ? S.notes[id].trim() : '(no answer yet)'}` : '   (not found yet)');
  });
  L.push('');
  L.push(CHECK().file);
  DEF.cover.forEach((p, i) => {
    const mine = S.cover[i] === 'y' ? CHECK().mineYes : S.cover[i] === 'n' ? CHECK().mineNo : 'not marked';
    L.push(` - "${p.t}" — me: ${mine}; builder: ${verdictOf(p)[0]}`);
  });
  (DEF.exportExtra ? DEF.exportExtra() : []).forEach(x => L.push(x));
  return L.join('\n');
}

const USE = { yes: ['in the trainer', 'v-yes'], pic: ['in the picture only', 'v-half'], no: ['not in the trainer', 'v-no'] };

function reportStage() {
  return {
    key: 'report', label: 'Report', title: 'The builder&rsquo;s report',
    note: (DEF.light
      ? 'What holds together, and the questions about your sheet. <b>If this is your station, this is your to-do list.</b>'
      : `Everything in one place: what holds together, ${DEF.groups ? 'the questions about your sheet' : 'where the builder got stuck'}, and what was on the sheet but never needed. <b>If this is your station, this is your to-do list.</b>`)
      + (SHEET.version > 1 ? ' The cards the author settled after the first version are listed too, with the answers.' : ''),
    done: () => true,
    html() {
      const fits = (DEF.fits || []).map(f => `<li>${f}</li>`).join('');
      const trail = SHEET.kind === 'trail', answers = SHEET.kind === 'answers';
      const use = (trail ? DEF.stationUse : answers ? DEF.answerUse : DEF.pieceUse) || [];
      const pieces = ITEMS().map((p, i) => {
        const u = use[i] || { use: 'no', note: '' };
        return `<li class="${p.chosen ? 'chosen' : ''}"><span class="vt">${esc(trail ? p.name : answers ? p.n + '. ' + p.q : p.text)}</span>` +
          (p.chosen ? ' <b class="tick">★ chosen</b>' : '') +
          ` <span class="chip ${USE[u.use][1]}">${USE[u.use][0]}</span>` +
          (u.note ? `<span class="pnote">${u.note}</span>` : '') + '</li>';
      }).join('');
      const seams = seamIds().map(id => {
        const m = DEF.seams[id];
        const at = STAGES.findIndex(s => s.key === m.stage);
        if (!S.seen[id]) {
          return `<li class="unseen"><span class="chip plain">not found yet</span> It is waiting in stage ${at} · ${STAGES[at].label}.
            <button type="button" class="ghost sm" data-act="go" data-n="${at}">Go there</button></li>`;
        }
        if (DEF.light) {
          const g = GROUP(id);
          return `<li class="slim">${g ? `<span class="chip grp g-${g.key}">${g.key}</span> ` : ''}<b>${m.title}</b>` +
            (answered(id) ? '' : ' <span class="chip plain">no answer yet</span>') +
            ` <button type="button" class="ghost sm" data-act="go" data-n="${at}">${answered(id) ? 'Change my answer' : 'Answer it'}</button>` +
            (answered(id) ? `<div class="mymove">${esc(S.notes[id])}</div>` : '') + '</li>';
        }
        return `<li><span class="chip k-${m.kind}">${KIND[m.kind]}</span> <b>${m.title}</b>` +
          `<div class="mymove ${answered(id) ? '' : 'empty'}">${answered(id) ? esc(S.notes[id]) : 'No answer yet.'}</div>` +
          `<button type="button" class="ghost sm" data-act="go" data-n="${at}">${answered(id) ? 'Change my answer' : 'Answer it'}</button></li>`;
      }).join('');
      const left = (DEF.leftover || []).map(l => `<li>${sq(l.text, l.src)}<p class="lwhy">${l.why}</p></li>`).join('');
      /* a section of the report: under a heading, or on a light page folded under it */
      const part = (title, inner) => DEF.light
        ? `<details class="fold"><summary>${title}</summary>${inner}</details>`
        : `<h3 class="sub">${title}</h3>${inner}`;
      return `
        <h3 class="sub ok">What holds together</h3>
        <ul class="fits">${fits}</ul>
        ${part(trail ? 'The stations of the trail, and whether the trainer used them' : answers ? 'The questions, and what the trainer built from each answer' : 'The pieces, and whether the trainer needed them',
          `<ol class="pcs rep${answers ? ' bare' : ''}">${pieces}</ol>`)}
        ${(DEF.gaps || []).length ? `<h3 class="sub">Asked on the sheet, and not answered yet</h3>
          <ul class="leftover">${DEF.gaps.map(l => `<li>${sq(l.text, l.src)}<p class="lwhy">${l.why}</p></li>`).join('')}</ul>` : ''}
        <h3 class="sub warn">${WORDS().title}</h3>
        ${seamIds().length ? `<ul class="seamlist">${seams}</ul>` : '<p class="lead">Nowhere in this version.</p>'}
        ${settledIds().length ? `<h3 class="sub ok">Settled since the first version</h3>
          <ul class="settledlist">${settledIds().map(settledBrief).join('')}</ul>` : ''}
        ${left ? part('On the sheet, never used by the trainer', `<ul class="leftover">${left}</ul>`) : ''}
        <h3 class="sub">Hand it in</h3>
        <p class="lead">${DEF.light ? 'Copy your answers, or download them as a file, and send them to your teacher.' : 'Your moves are saved in this browser as you type. Copy them, or download them as a file, and send them to your teacher.'}</p>
        ${(open => !seamIds().length
          ? `<div class="cap good" id="handState">No card is waiting for an answer in this version. The file carries your marks ${DEF.check ? 'from the ' + CHECK().label.toLowerCase() + ' stage' : 'on the sentence'}.</div>`
          : open
          ? `<div class="cap bad" id="handState"><b>${open} of ${seamIds().length} ${open === 1 ? WORDS().one : WORDS().many} ${open === 1 ? 'has' : 'have'} no answer yet.</b>
              You can still hand the file in, but its first lines will say so. Your answers to the amber cards are the part your teacher needs.</div>`
          : `<div class="cap good" id="handState">Every ${WORDS().one} has an answer. Ready to hand in.</div>`)(seamIds().filter(id => !(S.seen[id] && answered(id))).length)}
        <textarea class="fld sheetout" id="sheetOut" rows="10" readonly>${esc(exportText())}</textarea>
        <div class="scenebtns">
          <button type="button" class="act" data-act="copy">Copy my moves</button>
          <button type="button" class="act alt" data-act="download">Download as a file</button>
          <span class="toast" id="copyMsg" aria-live="polite"></span>
        </div>`;
    },
    on(act, el) {
      if (act === 'copy') {
        const t = exportText(), msg = $('#copyMsg');
        const ok = () => { msg.textContent = 'Copied.'; };
        const fallback = () => {
          const ta = $('#sheetOut'); ta.focus(); ta.select();
          try { document.execCommand('copy'); ok(); } catch (e) { msg.textContent = 'Select the text above and copy it.'; }
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok).catch(fallback);
        else fallback();
        return false;
      }
      if (act === 'download') {
        const url = URL.createObjectURL(new Blob([exportText()], { type: 'text/plain;charset=utf-8' }));
        const a = document.createElement('a');
        a.href = url; a.download = 'station-check-' + SLUG + '.txt';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        return false;
      }
    },
  };
}

/* ---------------- shell ---------------- */

function stageDone(i) { return !!S.visited[i] && STAGES[i].done(); }

function renderSeg() {
  $('#segStages').innerHTML = STAGES.map((st, i) =>
    `<button type="button" data-go="${i}" aria-pressed="${i === S.stage}">${i} · ${st.label} ` +
    `<span class="tick">${stageDone(i) && i !== S.stage ? '✓' : ''}</span></button>`).join('');
}

function renderLog() {
  const ids = seamIds();
  const seen = ids.filter(id => S.seen[id]).length;
  $('#logCount').textContent = ids.length ? `${seen} / ${ids.length}` : 'nothing open';
  const row = id => {
    const m = DEF.seams[id];
    if (!S.seen[id]) return `<tr class="off"><td><span class="dot"></span><span class="nm">Not found yet</span></td><td></td></tr>`;
    return `<tr class="on"><td><span class="dot"></span><span class="nm">${m.title}</span></td>
      <td><span class="chip ${answered(id) ? 'v-yes' : 'plain'}">${answered(id) ? 'answered' : 'no answer yet'}</span></td></tr>`;
  };
  /* a light page lists the questions met so far and says in one line how many are still ahead */
  const rows = !DEF.light ? ids.map(row).join('')
    : ids.filter(id => S.seen[id]).map(row).join('') + (seen < ids.length
      ? `<tr class="off"><td><span class="dot"></span><span class="nm">${ids.length - seen} ${ids.length - seen === 1 ? 'question waits' : 'questions wait'} in the stages ahead</span></td><td></td></tr>` : '');
  $('#logTable').innerHTML = rows + settledIds().map(id =>
    `<tr class="on"><td><span class="dot"></span><span class="nm">${DEF.settled[id].title}</span></td>
      <td><span class="chip v-yes">settled by the author</span></td></tr>`).join('');
  const all = seen === ids.length;
  const done = ids.every(id => S.seen[id] && answered(id));
  const ld = $('#logDone');
  ld.hidden = !all;
  ld.textContent = !ids.length
    ? `No ${WORDS().many} in this version: the author answered every card of the first one.`
    : done
    ? `Every ${WORDS().one} is found and answered. Copy your moves from the Report stage and hand them in.`
    : `You have found every ${WORDS().one} on this page. Answer them, then open the Report stage.`;
}

function render() {
  const st = STAGES[S.stage];
  S.visited[S.stage] = true;
  const last = S.stage === STAGES.length - 1;
  $('#stageNote').innerHTML = st.note || '';
  $('#stageHost').innerHTML = `<section class="card stage" data-stage="${st.key}">
      <h2>${S.stage} · ${st.title}</h2>
      ${st.ask ? `<p class="askline"><span class="src">The question that was set</span><span class="vt">${esc(st.ask)}</span></p>` : ''}
      ${!st.line ? '' : st.showLine && !st.showLine()
        ? `<p class="held">${st.held || 'The sheet’s line for this stage is shown after your first move.'}</p>`
        : sq(st.line, st.src)}
      <div id="stageBody">${st.html()}</div>
      <div class="navrow">
        ${S.stage > 0 ? '<button type="button" class="ghost" data-go="' + (S.stage - 1) + '">← Back</button>' : '<span></span>'}
        ${last ? '' : `<button type="button" class="act" id="btnNext" data-go="${S.stage + 1}" ${st.done() ? '' : 'disabled'}>${S.stage === 0 ? 'Start the trainer →' : 'Next →'}</button>`}
      </div>
    </section>`;
  FX = null;
  renderSeg();
  renderLog();
  saveState();
  if (st.after) st.after($('#stageBody'));
}

function go(n) {
  n = Math.max(0, Math.min(STAGES.length - 1, +n));
  S.stage = n;
  render();
  const top = $('#stageNote').getBoundingClientRect().top + window.scrollY - 12;
  if (window.scrollY > top) window.scrollTo(0, top);
}

function boot(def) {
  DEF = def;
  /* the part-by-part stage comes after the station's own stages, unless the station file
     gives it a place among them with { builtin: 'check' } */
  const own = def.stages.some(st => st.builtin === 'check')
    ? def.stages.map(st => st.builtin === 'check' ? sentenceStage() : st)
    : [...def.stages, sentenceStage()];
  STAGES = [sheetStage(), ...own, reportStage()];
  STAGES.forEach(st => { if (!st.done) st.done = () => true; if (!st.on) st.on = () => {}; });
  seamIds().forEach(id => {
    if (!STAGES.some(s => s.key === DEF.seams[id].stage)) throw new Error(`seam ${id}: no stage "${DEF.seams[id].stage}"`);
  });
  if (DEF.check) {
    /* each part is a stretch of the sheet, and it says which field it was cut from */
    DEF.cover.forEach(p => { if (typeof p.from !== 'string' || !p.from.includes(p.t)) throw new Error('checked part is not on the sheet: ' + p.t); });
  } else {
    DEF.cover.forEach(p => { if (!SENTENCE().includes(p.t)) throw new Error('sentence part is not in the sentence: ' + p.t); });
  }
  settledIds().forEach(id => {
    MOVE(id);
    if (!STAGES.some(s => s.key === DEF.settled[id].stage)) throw new Error(`settled card ${id}: no stage "${DEF.settled[id].stage}"`);
  });
  S = loadState();
  if (S.stage >= STAGES.length) S.stage = 0;
  sheetFoot();

  document.addEventListener('click', ev => {
    const g = ev.target.closest('[data-go]');
    if (g) { if (!g.disabled) go(g.dataset.go); return; }
    const a = ev.target.closest('[data-act]');
    if (!a || a.disabled || a.getAttribute('aria-disabled') === 'true') return;
    if (a.dataset.act === 'go') { go(a.dataset.n); return; }
    const res = STAGES[S.stage].on(a.dataset.act, a, ev);
    if (res !== false) render();
  });
  /* keyboard access to the tappable parts of a picture */
  document.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    const a = ev.target.closest('svg [data-act]');
    if (a) { ev.preventDefault(); a.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
  /* typing never redraws the stage: the caret would jump */
  document.addEventListener('input', ev => {
    const t = ev.target;
    if (t.dataset && t.dataset.note) {
      S.notes[t.dataset.note] = t.value;
      t.classList.toggle('isclue', !!clueOf(t.dataset.note) && !!t.value.trim() && !answered(t.dataset.note));
      saveState(); renderLog();
    }
    else if (t.dataset && t.dataset.x) { S.x[t.dataset.x] = t.value; saveState(); syncNext(); }
  });
  /* a folded answer that was opened stays open when the stage is drawn again (toggle does not bubble) */
  document.addEventListener('toggle', ev => {
    const d = ev.target;
    if (!d.matches || !d.matches('details.ans')) return;
    S.open = Object.assign({}, S.open, { [d.dataset.n]: d.open });
    saveState();
  }, true);
  $('#btnReset').addEventListener('click', () => {
    if (!window.confirm('Clear everything you did and wrote on this page and start again?')) return;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* nothing stored */ }
    S = freshState();
    go(0);
  });
  render();
}
function syncNext() {
  const b = $('#btnNext');
  if (b) b.disabled = !STAGES[S.stage].done();
}

window.__S = () => JSON.parse(JSON.stringify(S));
window.__T = { go, stages: () => STAGES.map(s => s.key), seams: () => seamIds(), settled: () => settledIds(), groups: () => DEF.groups || null };

/* ---------------- drawing helpers shared by the stations ---------------- */

function svgWrap(w, h, inner, label) {
  return `<div class="scene"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">${inner}</svg></div>`;
}
/* an emoji drawn inside a picture */
function em(ch, x, y, size, extra) {
  return `<text class="em" x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="central" ${extra || ''}>${ch}</text>`;
}
/* a tappable group */
function hot(act, inner, attrs, label) {
  return `<g class="hot" data-act="${act}" tabindex="0" role="button" aria-label="${esc(label || act)}" ${attrs || ''}>${inner}</g>`;
}
