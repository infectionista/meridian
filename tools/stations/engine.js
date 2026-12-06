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

   SHEET, STATION_ID, LINKS are injected by build.py. A station file calls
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

/* ---------------- the builder's own voice ---------------- */

const KIND = {
  disagree: 'Two lines disagree',
  hole: 'The sheet does not say',
  nobuild: 'Could not be built',
  fact: 'Check this fact',
};

function guess(html) {
  return `<p class="guess"><b>🔧 Builder&rsquo;s guess.</b> ${html}</p>`;
}

/* ---------------- state ---------------- */

const SAVE_KEY = 'meridian-station-' + STATION_ID;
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
  return `<section class="seam" data-seam="${id}">
    <div class="seamhead"><span class="seamtag">🧩 The builder got stuck</span><span class="chip k-${m.kind}">${KIND[m.kind]}</span></div>
    <h3>${m.title}</h3>
    <div class="seambody">${m.body()}</div>
    <p class="seamask">${m.ask}</p>
    <label class="seamlab" for="note-${id}">Your move — change it, or say why it is right as it is:</label>
    <textarea class="fld" id="note-${id}" data-note="${id}" rows="2" placeholder="I would change … / It is right, because …">${esc(S.notes[id] || '')}</textarea>
  </section>`;
}
const seamIds = () => Object.keys(DEF.seams);
const answered = id => (S.notes[id] || '').trim().length > 0;

/* ---------------- the three stages every station has ---------------- */

function sheetStage() {
  return {
    key: 'sheet', label: 'The sheet', title: 'The sheet this trainer was built from',
    note: 'Read it first. It is shown <b>exactly as it was handed in</b> — spelling, grammar and all. Everything after this stage was built from these lines and from nothing else.',
    done: () => true,
    html() {
      const tags = DEF.pieceTags || {};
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
          ${sq(SHEET.B.wrong, 'What they should get wrong')}
          ${sq(SHEET.B.sentence, 'The one sentence afterwards')}
        </div>
      </div>
      ${(DEF.sheetSeams || []).map(seam).join('')}`;
    },
    on() {},
  };
}

const VERDICT = { yes: ['shown', 'v-yes'], half: ['half shown', 'v-half'], no: ['not shown', 'v-no'] };

function sentenceStage() {
  return {
    key: 'sentence', label: 'The sentence', title: 'Did the trainer earn its sentence?',
    note: 'A trainer is finished when the player can say its one sentence <b>because of what they did</b>, not because they were told. Check this one, part by part.',
    done: () => S.compared,
    html() {
      const parts = DEF.cover;
      const all = parts.every((p, i) => S.cover[i]);
      const rows = parts.map((p, i) => {
        const mine = S.cover[i];
        const v = VERDICT[p.shown];
        const clash = S.compared && ((mine === 'y') !== (p.shown === 'yes'));
        return `<tr class="${clash ? 'clash' : ''}">
          <td class="cpart">${iq(p.t)}</td>
          <td class="cbtn">
            <button type="button" class="opt ${mine === 'y' ? 'on' : ''}" data-act="cov" data-i="${i}" data-v="y" ${S.compared ? 'disabled' : ''}>I saw it</button>
            <button type="button" class="opt ${mine === 'n' ? 'on' : ''}" data-act="cov" data-i="${i}" data-v="n" ${S.compared ? 'disabled' : ''}>I did not</button>
          </td>
          <td class="cver">${S.compared ? `<span class="chip ${v[1]}">${v[0]}</span> <span class="cwhy">${p.why}</span>` : ''}</td>
        </tr>`;
      }).join('');
      const nYes = parts.filter(p => p.shown === 'yes').length;
      const after = !S.compared ? '' : `
        <div class="${nYes === parts.length ? 'donebar' : 'scoreband'}">${
          nYes === parts.length
            ? `The trainer showed every part of the sentence: ${nYes} of ${parts.length}.`
            : `The trainer showed ${nYes} of the ${parts.length} parts of its own sentence.`}</div>
        ${DEF.coverNote ? `<p class="lead">${DEF.coverNote}</p>` : ''}
        ${(DEF.coverSeams || []).map(seam).join('')}`;
      return `<p class="lead">The sheet says that after this trainer you should be able to say:</p>
        ${sq(SHEET.B.sentence, 'Table B · the one sentence afterwards')}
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
  L.push(`STATION CHECK — ${SHEET.A.name} (${STATION_ID})`);
  L.push('The trainer was built from the Build a Station sheet exactly as written.');
  const ids = seamIds(), found = ids.filter(id => S.seen[id]).length;
  L.push(`Stuck points answered: ${ids.filter(id => S.seen[id] && answered(id)).length} of ${ids.length}` +
    (found < ids.length ? ` (found so far: ${found})` : ''));
  L.push('');
  L.push('WHERE THE BUILDER GOT STUCK');
  seamIds().forEach((id, i) => {
    const m = DEF.seams[id];
    L.push(`${i + 1}. [${KIND[m.kind]}] ${m.plain || m.title}`);
    L.push(S.seen[id] ? `   My move: ${(S.notes[id] || '').trim() || '(no answer yet)'}` : '   (not found yet)');
  });
  L.push('');
  L.push('THE SENTENCE, PART BY PART');
  DEF.cover.forEach((p, i) => {
    const mine = S.cover[i] === 'y' ? 'I saw it' : S.cover[i] === 'n' ? 'I did not see it' : 'not marked';
    L.push(` - "${p.t}" — me: ${mine}; builder: ${VERDICT[p.shown][0]}`);
  });
  (DEF.exportExtra ? DEF.exportExtra() : []).forEach(x => L.push(x));
  return L.join('\n');
}

const USE = { yes: ['in the trainer', 'v-yes'], pic: ['in the picture only', 'v-half'], no: ['not in the trainer', 'v-no'] };

function reportStage() {
  return {
    key: 'report', label: 'Report', title: 'The builder&rsquo;s report',
    note: 'Everything in one place: what holds together, where the builder got stuck, and what was on the sheet but never needed. <b>If this is your station, this is your to-do list.</b>',
    done: () => true,
    html() {
      const fits = (DEF.fits || []).map(f => `<li>${f}</li>`).join('');
      const use = DEF.pieceUse || [];
      const pieces = SHEET.pieces.map((p, i) => {
        const u = use[i] || { use: 'no', note: '' };
        return `<li class="${p.chosen ? 'chosen' : ''}"><span class="vt">${esc(p.text)}</span>` +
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
        return `<li><span class="chip k-${m.kind}">${KIND[m.kind]}</span> <b>${m.title}</b>` +
          `<div class="mymove ${answered(id) ? '' : 'empty'}">${answered(id) ? esc(S.notes[id]) : 'No answer yet.'}</div>` +
          `<button type="button" class="ghost sm" data-act="go" data-n="${at}">${answered(id) ? 'Change my answer' : 'Answer it'}</button></li>`;
      }).join('');
      const left = (DEF.leftover || []).map(l => `<li>${sq(l.text, l.src)}<p class="lwhy">${l.why}</p></li>`).join('');
      return `
        <h3 class="sub ok">What holds together</h3>
        <ul class="fits">${fits}</ul>
        <h3 class="sub">The pieces, and whether the trainer needed them</h3>
        <ol class="pcs rep">${pieces}</ol>
        <h3 class="sub warn">Where the builder got stuck</h3>
        <ul class="seamlist">${seams}</ul>
        ${left ? `<h3 class="sub">On the sheet, never used by the trainer</h3><ul class="leftover">${left}</ul>` : ''}
        <h3 class="sub">Hand it in</h3>
        <p class="lead">Your moves are saved in this browser as you type. Copy them, or download them as a file, and send them to your teacher.</p>
        ${(open => open
          ? `<div class="cap bad" id="handState"><b>${open} of ${seamIds().length} stuck points ${open === 1 ? 'has' : 'have'} no answer yet.</b>
              You can still hand the file in, but its first lines will say so. Your answers to the amber cards are the part your teacher needs.</div>`
          : `<div class="cap good" id="handState">Every stuck point has an answer. Ready to hand in.</div>`)(seamIds().filter(id => !(S.seen[id] && answered(id))).length)}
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
  $('#logCount').textContent = `${seen} / ${ids.length}`;
  $('#logTable').innerHTML = ids.map(id => {
    const m = DEF.seams[id];
    if (!S.seen[id]) return `<tr class="off"><td><span class="dot"></span><span class="nm">Not found yet</span></td><td></td></tr>`;
    return `<tr class="on"><td><span class="dot"></span><span class="nm">${m.title}</span></td>
      <td><span class="chip ${answered(id) ? 'v-yes' : 'plain'}">${answered(id) ? 'answered' : 'no answer yet'}</span></td></tr>`;
  }).join('');
  const all = seen === ids.length;
  const done = ids.every(id => S.seen[id] && answered(id));
  const ld = $('#logDone');
  ld.hidden = !all;
  ld.textContent = done
    ? 'Every stuck point is found and answered. Copy your moves from the Report stage and hand them in.'
    : 'You have found every place where the builder got stuck. Answer them, then open the Report stage.';
}

function render() {
  const st = STAGES[S.stage];
  S.visited[S.stage] = true;
  const last = S.stage === STAGES.length - 1;
  $('#stageNote').innerHTML = st.note || '';
  $('#stageHost').innerHTML = `<section class="card stage" data-stage="${st.key}">
      <h2>${S.stage} · ${st.title}</h2>
      ${st.line ? sq(st.line, st.src) : ''}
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
  STAGES = [sheetStage(), ...def.stages, sentenceStage(), reportStage()];
  STAGES.forEach(st => { if (!st.done) st.done = () => true; if (!st.on) st.on = () => {}; });
  seamIds().forEach(id => {
    if (!STAGES.some(s => s.key === DEF.seams[id].stage)) throw new Error(`seam ${id}: no stage "${DEF.seams[id].stage}"`);
  });
  DEF.cover.forEach(p => { if (!SHEET.B.sentence.includes(p.t)) throw new Error('sentence part is not in the sentence: ' + p.t); });
  S = loadState();
  if (S.stage >= STAGES.length) S.stage = 0;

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
    if (t.dataset && t.dataset.note) { S.notes[t.dataset.note] = t.value; saveState(); renderLog(); }
    else if (t.dataset && t.dataset.x) { S.x[t.dataset.x] = t.value; saveState(); syncNext(); }
  });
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
window.__T = { go, stages: () => STAGES.map(s => s.key), seams: () => seamIds() };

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
