/* ==========================================================================
   crispr — "CRISPR: The DNA Scissors", the Invention Trail of a 15-18 student.

   Table C names two stations for the trainer ("The Perfect Match and The
   Molecular Scissors") and then gives four numbered parts: an introduction and
   three tasks. The three tasks are real tasks, with answers and feedback
   written out, so each one is a stage and the player answers it in the
   author's own words. The introduction is not a task; the builder gave it a
   move of its own and says so.

   Where the sheet does not hold together — the eight amber cards. They are
   sorted into five named groups (see `groups` below), and the key at the top of
   the sheet stage says how many of them are what: nine identical "THE BUILDER
   GOT STUCK" headings read as nine failures, which is not what they are. Only
   `tee` is a slip.
   - defense  (sheet)     Station 1 says the bacterial system is not
                          load-bearing; station 2 is that system's own protein,
                          and is load-bearing.
   - told     (intro)     The introduction states the answers to tasks 2 and 3,
                          and almost the one sentence, before the player moves.
   - tee      (match)     One wrong answer has a T in it. The reference guide
                          two lines above says RNA uses U instead of T, so that
                          answer can be struck out without doing the pairing.
   - twelve   (match)     A twelve-letter address is not one spot out of three
                          billion — the student's own invention row, and their
                          own support trainer, say so.
   - pam      (parts)     Station 4's "borrowed from" is the name of what CRISPR
                          does, not a source, and what it is repeats stations 2
                          and 3; the one new thing in it is the PAM, which the
                          reference guide makes necessary for the cut while the
                          answer list leaves it out altogether. One card, because
                          both ends are the same point: a piece the world
                          provides is not a component you add.
   - already  (missing)   Task 3 asks what task 2 has already answered, in task
                          2's own feedback.
   - strand   (missing)   One strand is on the screen. DNA has two, the guide
                          pairs with one of them, and the PAM sits on the other.
   - repair   (sentence)  The trail has five stations; its one sentence stops at
                          the cut, and station 5 is where the edit is made.

   Every card has a typed start (`clue`): the first words of the answer the
   builder expects, so that the author does not face an empty box. Each start
   says which way the answer goes and stops before the part the author has to
   find or decide.

   Facts behind the cards, checked on 6 December 2026:
   - The guide RNA's spacer base-pairs with the target strand of the DNA and
     displaces the other one (an R-loop); the PAM, 5'-NGG-3' for the Cas9 in
     common use, sits on that displaced non-target strand, beside the target.
     Cas9 needs the PAM before it will open the DNA at all: a sequence that
     matches the guide perfectly but has no PAM beside it is ignored.
     (Jinek/Anders, Nature 513:569, 2014; Sternberg, Nature 507:62, 2014.)
   - That PAM is the bacterium's safety catch: its own CRISPR array keeps a
     record of past viruses but with no PAM beside it, so the scissors do not
     turn on their owner. Aim the Scissors, stage 2, teaches exactly this.
   - The guide's spacer is about 20 letters long. A six-letter address turns up
     about 760,000 times in a human genome and a twenty-letter one about once
     (Aim the Scissors, stage 2). Twelve letters: 4^12 = 16,777,216, so about
     185 places in 3.1 billion letters — computed 6 Dec 2026, not from memory.
   - Cas9 makes a double-strand break; the cell's own repair (end-joining, or
     homology-directed repair from a template) is what turns the break into an
     edit. Station 5 of this sheet has that right.
   - There is an approved CRISPR medicine for sickle cell disease (Casgevy, FDA
     8 December 2023). It does not repair the sickle typo: it breaks an
     erythroid enhancer of BCL11A so that fetal haemoglobin comes back. Flip
     the Switch, stage 4, is that story.

   By their own rule — DNA A→RNA U, T→A, C→G, G→C — ATCGTACGATGC pairs as
   UAGCAUGCUACG, which is the answer they marked correct. Checked by running it.
   ========================================================================== */
(() => {
const LN = SHEET.lines;
const INTRO = LN[0], L1 = LN[1], L2 = LN[2], L3 = LN[3];

/* ---------------- words of the sheet used more than once ---------------- */

const DNA = exact(L1, 'ATCGTACGATGC');
const OPTS1 = [exact(L1, 'CAGCATGCUACA'), exact(L1, 'GCUAGUGCUACG'),
               exact(L1, 'UAGCAUGCUACG'), exact(L1, 'UACGACGAUACU')];
const RIGHT1 = 2;                                   /* marked "(the correct answer)" on the sheet */
exact(L1, 'UAGCAUGCUACG  (the correct answer)');
const OPTS2 = [exact(L2, 'Guide RNA only'), exact(L2, 'Guide RNA + Cas9'),
               exact(L2, 'Cas9 only'), exact(L2, 'Ribosome + Cas9')];
const RIGHT2 = 1;
exact(L2, 'Guide RNA + Cas9 (the correct answer)');
const OPTS3 = [exact(L3, 'Yes, guide RNA can cut the DNA by itself.'),
               exact(L3, 'No, the DNA will not be cut without Cas9.'),
               exact(L3, 'Yes, the DNA will break automatically.')];
const RIGHT3 = 1;
exact(L3, 'No, the DNA will not be cut without Cas9. (the correct answer)');

/* ---------------- the trail, drawn as a strip of five stations ---------------- */

/* a long module name on two lines, split at a space: nothing is dropped */
function wrap2(text, max) {
  if (text.length <= max) return [text];
  const words = text.split(' ');
  let a = '';
  for (const word of words) {
    if (a && (a + ' ' + word).length > max) break;
    a = a ? a + ' ' + word : word;
  }
  return [a, text.slice(a.length + 1)];
}

function strip(lit) {
  const w = 640, bw = 116, gap = 10, x0 = 12, h = 136;
  let g = `<rect width="${w}" height="${h}" fill="#F7F5FC"/>`;
  SHEET.stations.forEach((s, i) => {
    const x = x0 + i * (bw + gap), on = lit.has(s.n), ink = on ? '#7A5B00' : '#767191';
    if (i) g += `<path d="M${x - gap - 1} 62 H${x - 2}" stroke="#C2C6D1" stroke-width="2"/>`;
    g += `<rect x="${x}" y="24" width="${bw}" height="80" rx="10" fill="${on ? '#FFF3C4' : '#fff'}"
      stroke="${on ? '#B8860B' : '#E7E3F2'}" stroke-width="${on ? 2.5 : 1.5}"/>
      <text class="lab" x="${x + bw / 2}" y="50" text-anchor="middle" style="fill:${ink};font-size:19px">${s.n}</text>`;
    wrap2(s.module, 16).forEach((ln, k) => {
      g += `<text class="lab" x="${x + bw / 2}" y="${68 + k * 11}" text-anchor="middle" style="fill:${ink};font-size:9px">${esc(ln)}</text>`;
    });
    if (s.chosen) g += `<text x="${x + bw / 2}" y="97" text-anchor="middle" font-size="11">★</text>`;
  });
  g += `<text class="lab" x="${x0}" y="15" style="font-size:9.5px">THE FIVE STATIONS OF THE TRAIL &middot; ★ = GOES INTO THIS TRAINER</text>`;
  return svgWrap(w, h, g, 'The five stations of the trail as a strip, each with the module it was put in.');
}
/* ---------------- the DNA strand, drawn ---------------- */

/* o.rna: the letters to show above the strand (or null); o.paired: how many are bonded;
   o.cut: the strand is cut in the middle; o.pam: the PAM box is drawn; o.cas: 'in' | 'gone' | null */
function strandScene(o, label) {
  const bw = 34, x0 = 42, w = 640;
  const n = DNA.length;
  const y = o.rna ? 150 : 76;          /* no guide RNA yet: no empty sky above the strand */
  const h = y + (o.cas ? 78 : 36);
  let g = `<rect width="${w}" height="${h}" fill="#fff"/>`;
  const mid = x0 + (n / 2) * bw;
  if (o.cut) {
    g += `<path d="M${mid} ${y - 46} V${y + 10}" stroke="#D64545" stroke-width="2.5" stroke-dasharray="5 4"/>
      <text class="lab" x="${mid + 7}" y="${y + 16}" style="fill:#B23A3A">CUT</text>`;
  }
  /* the RNA, above */
  if (o.rna) {
    g += `<text class="lab" x="${x0}" y="58" style="font-size:9.5px">GUIDE RNA</text>`;
    for (let i = 0; i < o.rna.length; i++) {
      const x = x0 + i * bw, bonded = i < (o.paired === undefined ? o.rna.length : o.paired);
      g += `<rect x="${x + 2}" y="66" width="${bw - 4}" height="30" rx="6" fill="#F1EAFF" stroke="#7733FF" stroke-width="1.5"/>
        <text class="seqlet" x="${x + bw / 2}" y="86" style="fill:#5B21B6">${o.rna[i]}</text>`;
      if (bonded) g += `<path d="M${x + bw / 2} 98 V${y - 32}" stroke="#7733FF" stroke-width="1.6" stroke-dasharray="3 3"/>`;
    }
  }
  /* the DNA, below */
  g += `<text class="lab" x="${x0}" y="${y + 18}" style="font-size:9.5px">THE DNA ON THE SHEET</text>`;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * bw;
    const shift = o.cut ? (i < n / 2 ? -5 : 5) : 0;
    g += `<rect x="${x + 2 + shift}" y="${y - 30}" width="${bw - 4}" height="30" rx="6" fill="#E7EFFD" stroke="#2563EB" stroke-width="1.5"/>
      <text class="seqlet" x="${x + bw / 2 + shift}" y="${y - 10}" style="fill:#1D4ED8">${DNA[i]}</text>`;
  }
  if (o.pam) {
    const x = x0 + n * bw;
    g += `<rect x="${x + 4}" y="${y - 30}" width="52" height="30" rx="6" fill="#FFF3C4" stroke="#B8860B" stroke-width="1.5" stroke-dasharray="4 3"/>
      <text class="seqlet" x="${x + 30}" y="${y - 10}" style="fill:#7A5B00;font-size:13px">PAM?</text>`;
  }
  /* Cas9 */
  if (o.cas) {
    const cx = mid, cy = y + 44;
    if (o.cas !== 'gone') {
      g += `<g class="${o.cas === 'in' ? 'popin' : ''}">${em('✂️', cx, cy, 34)}
        <text class="lab" x="${cx}" y="${cy + 30}" text-anchor="middle">CAS9</text></g>`;
    } else {
      g += `<text class="lab" x="${cx}" y="${cy}" text-anchor="middle" style="fill:#B23A3A">CAS9 &mdash; GONE</text>`;
    }
  }
  return svgWrap(w, h, g, label);
}

/* ---------------- the quiz boxes, in the author's own words ---------------- */

function quiz(o) {
  /* o.opts, o.right, o.pick, o.act, o.good, o.bad */
  const picked = o.pick !== null && o.pick !== undefined;
  return `<div class="qz">${o.opts.map((t, i) => {
    const on = o.pick === i;
    const cls = on ? (i === o.right ? ' right' : ' wrong') : '';
    return `<button type="button" class="qopt${cls}" data-act="${o.act}" data-i="${i}"
      ${picked && o.pick === o.right ? 'disabled' : ''}><span class="vt">${esc(t)}</span></button>`;
  }).join('')}</div>` +
  (!picked ? '' : o.pick === o.right
    ? `<div class="cap good">${iq(o.good)}</div>`
    : `<div class="cap bad">${iq(o.bad)}</div>`);
}

boot({
  fresh: () => ({ tapped: [], pick1: null, pick2: null, ran: false, pick3: null, after: false }),
  sheetSeams: ['defense'],

  /* What the cards are, said before the first one is met. The counts come from
     the cards themselves, so the key cannot drift from the page. */
  groupsLede: 'Eight questions came up while your sheet was being built. They are not eight mistakes: <b>one</b> of them is a slip, and the rest are decisions to make and say out loud. Answering one means changing a line <i>or</i> saying why it is right as it stands — both count the same.',
  groups: [
    { key: 'A', name: 'One real slip', cards: ['tee'],
      note: 'A letter that cannot be where it is. About a minute to fix.' },
    { key: 'B', name: 'You simplified — say so', cards: ['twelve', 'strand'],
      note: 'Not wrong: you shortened something on purpose, the way a textbook does. It only needs saying out loud in the trainer.' },
    { key: 'C', name: 'The order, not the biology', cards: ['told', 'already'],
      note: 'Your science is right here. The answer just stands before the question that asks it.' },
    { key: 'D', name: 'This is what the project is for', cards: ['pam', 'defense'],
      note: 'Which piece the world provided and which one you add. Nobody gets this right first time — it is why the project exists.' },
    { key: 'E', name: 'Not a problem at all', cards: ['repair'],
      note: 'Your best idea is missing from your own sentence. Put it in and the trail gets bigger.' },
  ],

  stages: [
    /* ---------------- 1 · the introduction ---------------- */
    {
      key: 'intro', label: 'Introduction', title: 'The introduction, before anything is asked',
      src: 'Table C · what the learner does · part 0', line: INTRO,
      note: 'The sheet numbers this part <b>0/Introduction</b>, and it is not a task: there is nothing for a player to do in it. So the builder made one move out of it &mdash; tap each sentence that states a mechanism and see which station of the trail it belongs to, and whether a task later asks about it.',
      done: () => S.x.tapped.length >= 4,
      html() {
        const SENT = [
          { t: exact(INTRO, 'CRISPR is part of a natural defense system found in bacteria that helps them protect themselves against viruses.'),
            lit: [1], say: `Station 1, ${iq(ST(1).name)}. Background: the trainer never asks about it.` },
          { t: exact(INTRO, 'Cas9 is an enzyme — a special type of protein that helps chemical reactions happen.'),
            lit: [2], say: `Station 2, ${iq(ST(2).name)} &mdash; one of the two the trainer is built from. Task 2 says this same sentence again, word for word.` },
          { t: exact(INTRO, 'Guide RNA helps Cas9 find a specific DNA sequence, and Cas9 cuts it.'),
            lit: [2, 3, 4], say: 'Stations 2, 3 and 4 at once &mdash; and this is the answer to task 2, the answer to task 3, and very nearly the one sentence the player is meant to be able to say at the end.' },
          { t: exact(INTRO, 'The cell then tries to repair the cut, sometimes changing the DNA.'),
            lit: [5], say: `Station 5, ${iq(ST(5).name)}. No task in the trainer touches it.` },
        ];
        const lit = new Set();
        S.x.tapped.forEach(i => SENT[i].lit.forEach(n => lit.add(n)));
        return strip(lit) +
          `<p class="lead">Four sentences of the introduction say how the thing works. Tap each one.</p>
          <ul class="sents">${SENT.map((s, i) => {
            const on = S.x.tapped.includes(i);
            return `<li><button type="button" class="sentbtn${on ? ' on' : ''}" data-act="s" data-i="${i}"><span class="vt">${esc(s.t)}</span></button>` +
              (on ? `<p class="lwhy">${s.say}</p>` : '') + '</li>';
          }).join('')}</ul>
          <div class="cap">${S.x.tapped.length} / 4 tapped.</div>` +
          guess('Which station each sentence belongs to is the builder&rsquo;s reading of the trail, not something the sheet says. What is not a guess: the sentences are quoted from the introduction as written, and the task they answer is the task that asks it.') +
          (S.x.tapped.length >= 4 ? seam('told') : '');
      },
      on(act, el) {
        if (act !== 's') return false;
        const i = +el.dataset.i;
        if (S.x.tapped.includes(i)) return false;
        S.x.tapped = S.x.tapped.concat([i]);
      },
    },

    /* ---------------- 2 · task 1 ---------------- */
    {
      key: 'match', label: 'Match', title: 'Task 1 — match RNA and DNA',
      src: 'Table C · what the learner does · part 1', line: L1,
      note: 'The first task, played as the sheet wrote it: the sheet&rsquo;s DNA, the sheet&rsquo;s four answers, the sheet&rsquo;s feedback. This is the one place in the trainer where a player can be wrong about something they worked out themselves.',
      done: () => S.x.pick1 === RIGHT1,
      html() {
        const x = S.x, picked = x.pick1 !== null;
        return `<div class="reading">
            <h3 class="sub">The reference guide, beside the task</h3>
            ${sq(cut(L1, 'DNA contains four bases', 'DNA G → RNA C'), 'Table C · part 1')}
          </div>` +
          strandScene({ rna: picked ? OPTS1[x.pick1] : null, cut: false },
            picked ? 'The DNA of the sheet with the chosen RNA above it, paired letter by letter.'
                   : 'The twelve letters of DNA from the sheet, in a row.') +
          `<p class="lead">${iq(cut(L1, 'Which of the RNA sequences align', 'ATCGTACGATGC?'))}</p>` +
          quiz({ opts: OPTS1, right: RIGHT1, pick: x.pick1, act: 'q1',
                 good: cut(L1, 'Great job! The RNA sequence matches', 'Move on!'),
                 bad: cut(L1, 'Try again! Some bases do not match', 'and G–C.') }) +
          (picked && x.pick1 !== RIGHT1
            ? `<div class="cap">The sheet plans for this: ${iq(exact(TC('wrong'), 'The learner might choose an incorrect guide RNA sequence'))} &mdash; and here it happened. Try again.</div>`
            : '') +
          (picked ? seam('tee') + seam('twelve') : '');
      },
      on(act, el) {
        if (act !== 'q1' || S.x.pick1 === RIGHT1) return false;
        S.x.pick1 = +el.dataset.i;
      },
    },

    /* ---------------- 3 · task 2 ---------------- */
    {
      key: 'parts', label: 'The parts', title: 'Task 2 — make CRISPR work',
      src: 'Table C · what the learner does · part 2', line: L2,
      note: 'The second task, as written. Its reference guide brings in one thing the first task never mentioned: the PAM.',
      done: () => S.x.pick2 === RIGHT2,
      html() {
        const x = S.x;
        return `<div class="reading">
            <h3 class="sub">The reference guide, beside the task</h3>
            ${sq(cut(L2, 'Guide RNA acts like a GPS', 'Cas9 cannot make the cut.'), 'Table C · part 2')}
          </div>` +
          strandScene({ rna: OPTS1[RIGHT1], cut: false, pam: true, cas: 'wait' },
            'The DNA with the right guide RNA on it, a box marked PAM beside the last letter, and Cas9 below.') +
          `<p class="lead">${iq(exact(L2, 'Which components are needed to find and cut the targeted DNA?'))}</p>` +
          quiz({ opts: OPTS2, right: RIGHT2, pick: x.pick2, act: 'q2',
                 good: cut(L2, 'Great job! Guide RNA acts like a GPS, guiding', 'they work together!'),
                 bad: cut(L2, 'Try again! Guide RNA identifies the target', 'each component does.') }) +
          (x.pick2 !== null ? seam('pam') : '');
      },
      on(act, el) {
        if (act !== 'q2' || S.x.pick2 === RIGHT2) return false;
        S.x.pick2 = +el.dataset.i;
      },
    },

    /* ---------------- 4 · task 3 ---------------- */
    {
      key: 'missing', label: 'Take one away', title: 'Task 3 — what happens if something is missing?',
      src: 'Table C · what the learner does · part 3', line: L3,
      note: 'The third task, as written: an animation, a question, then a second animation. The sheet asks for all three, in that order.',
      done: () => S.x.ran && S.x.pick3 === RIGHT3 && S.x.after,
      html() {
        const x = S.x;
        let out = `<div class="reading">
            <h3 class="sub">The reference guide, beside the task</h3>
            ${sq(cut(L3, 'CRISPR needs two components to work', 'when one of them is missing'), 'Table C · part 3')}
          </div>`;
        if (!x.ran) {
          return out + strandScene({ rna: OPTS1[RIGHT1], paired: 0, cas: 'wait' },
              'The DNA, the guide RNA above it and Cas9 below, all still apart.') +
            `<div class="scenebtns"><button type="button" class="act" data-act="run">${esc(exact(L3, 'Run CRISPR.').slice(0, -1))}</button></div>
            <div class="cap">${iq(exact(L3, 'The learner sees a DNA strand, guide RNA, and Cas9 on the screen.'))}</div>`;
        }
        out += strandScene({ rna: OPTS1[RIGHT1], cut: !x.after, cas: x.after ? 'gone' : 'in' },
          x.after ? 'The same picture without Cas9: the guide RNA is on the DNA and the DNA is in one piece.'
                  : 'The guide RNA is paired along the DNA and Cas9 has cut the strand in two.');
        out += `<div class="cap ${x.after ? 'bad' : 'good'}">${iq(x.after
          ? cut(L3, 'The animation shows guide RNA remaining in the system', 'because Cas9 is missing.')
          : cut(L3, 'An animation shows guide RNA finding the matching DNA sequence', 'cutting the DNA.'))}</div>`;
        if (x.pick3 === null) {
          out += `<p class="lead">${iq(cut(L3, 'What will happen if we remove Cas9?', 'Will the DNA still be cut?'))}</p>` +
            quiz({ opts: OPTS3, right: RIGHT3, pick: null, act: 'q3' });
          return out;
        }
        out += `<p class="lead">${iq(cut(L3, 'What will happen if we remove Cas9?', 'Will the DNA still be cut?'))}</p>` +
          quiz({ opts: OPTS3, right: RIGHT3, pick: x.pick3, act: 'q3',
                 good: cut(L3, 'Great job! Guide RNA helps find the target', 'that cuts DNA.'),
                 bad: cut(L3, 'Not quite! Guide RNA cannot cut DNA by itself', 'without Cas9!') });
        if (x.pick3 === RIGHT3 && !x.after) {
          out += `<div class="scenebtns"><button type="button" class="act alt" data-act="after">${esc(exact(L3, 'See What Happens.').slice(0, -1))}</button></div>`;
        }
        out += seam('already');
        if (x.after) out += seam('strand');
        return out;
      },
      on(act, el) {
        const x = S.x;
        if (act === 'run' && !x.ran) x.ran = true;
        else if (act === 'q3' && x.ran && x.pick3 !== RIGHT3) x.pick3 = +el.dataset.i;
        else if (act === 'after' && x.pick3 === RIGHT3) x.after = true;
        else return false;
      },
    },
  ],

  /* ---------------- the amber cards ---------------- */

  seams: {
    defense: {
      kind: 'disagree', stage: 'sheet', title: 'Is the bacterium load-bearing, or not?',
      body: () => `<p>Station 1 says the engineered tool can do without the bacterial system:</p>
        ${sq(STC(1, 'away'), 'Station 1 · take it out')}
        ${sq(STC(1, 'verdict'), 'Station 1 · load-bearing?')}
        <p>Station 2 is a piece <i>of that system</i>, and it is load-bearing:</p>
        ${sq(STC(2, 'what'), 'Station 2 · what it is')}
        ${sq(STC(2, 'borrowed'), 'Station 2 · borrowed from')}
        <p>Both cannot be true as they stand. The verdict on station 1 is a good one &mdash; much better than
        &ldquo;nothing works&rdquo; &mdash; but it needs saying more exactly: a laboratory does not keep bacteria to do the cutting,
        and yet the protein in the tube, its RNA and its PAM rule all came out of one.</p>`,
      ask: 'Rewrite station 1 so that it says which part of the bacterial system the engineered tool still needs and which part it does not. What exactly can you take away and still cut DNA — the living bacterium, or the protein?',
      clue: 'The engineered tool does not need a living bacterium, but it does still need \nSo what station 1 really contributes is ',
    },
    told: {
      kind: 'disagree', stage: 'intro', title: 'The introduction answers the trainer',
      body: () => `<p>One sentence of the introduction does most of the trainer&rsquo;s work before the player has done anything:</p>
        ${sq(exact(INTRO, 'Guide RNA helps Cas9 find a specific DNA sequence, and Cas9 cuts it.'), 'Table C · the introduction')}
        <p>Task 2 asks which parts are needed to find and cut the DNA. Task 3 asks whether the DNA is still cut without Cas9.
        Both are answered there. And the one sentence the sheet wants the player to be able to say at the end is nearly the same words again:</p>
        ${sq(cut(TC('sentence'), 'CRISPR-Cas9 uses guide RNA', 'enzyme to cut it.'), 'Table C · the one sentence afterwards')}
        <p>The assignment&rsquo;s own note on that row: <b>&ldquo;That last row is the whole point of the trainer.&rdquo;</b>
        A player who is told the answer first can repeat it; that is not the same as being able to say it.</p>`,
      ask: 'Which sentences of the introduction does a player actually need before task 1 — and which ones give away tasks 2 and 3? Move or cut the ones that answer the questions.',
      clue: 'Before task 1 the player only needs to know that \nThe sentences that give the answer away are ',
    },
    tee: {
      kind: 'disagree', stage: 'match', title: 'One wrong answer is not even RNA',
      body: () => `<p>The reference guide, two lines above the question:</p>
        ${sq(exact(L1, 'DNA contains four bases (A, T, C, G), while RNA uses U instead of T.'), 'Table C · part 1')}
        <p>And the first of the four answers:</p>
        ${sq(OPTS1[0], 'Table C · part 1 · answers')}
        <p>It has a <b>T</b> in it. By the sheet&rsquo;s own rule that is not an RNA sequence at all, so a player can strike it out
        without pairing a single base. A wrong answer that can be rejected by a rule you just read teaches nothing.
        The other two wrong answers are better: both are real RNA, and both differ from the right one in five places.</p>`,
      ask: 'Change that answer so that a player has to do the pairing to see it is wrong. Which letters would you change, and how many should be wrong — one, or several?',
      clue: 'The T has to go. I would change that answer to \nI would make it wrong in ',
    },
    twelve: {
      kind: 'fact', stage: 'match', title: 'Twelve letters is not one spot out of three billion',
      body: () => `<p>This is the target the task puts on the screen:</p>
        ${sq(DNA, 'Table C · part 1 · the DNA in the task')}
        <p>Twelve letters. The one trainer you named as your support,
        <a href="https://meridian-one-jet.vercel.app/aimthescissors.html" target="_blank" rel="noopener">Aim the Scissors</a>,
        works this out in its second stage: a six-letter address turns up about <b>760,000</b> times in a human genome,
        and a twenty-letter one about <b>once</b>. Twelve lands in between &mdash; about <b>185</b> places, and the scissors
        would go to all of them.</p>
        <p>And your own trail promises better than that:</p>
        ${sq(TR('sentence'), 'Table A · what a visitor can say after walking the trail')}
        <p>A <i>specific</i> sequence is what twenty letters buy you. Twelve is fine for a puzzle on a screen &mdash; but then
        the trainer has to say that it is shortened, or the player carries the wrong number away.</p>`,
      ask: 'How long is a real guide RNA, and what would happen in a human cell with a twelve-letter one? Decide what the trainer should do: use twenty letters, or keep twelve and say out loud that it is shortened.',
      clue: 'A real guide RNA is about \nWith only twelve letters the scissors would \nIn the trainer I would ',
    },
    pam: {
      kind: 'disagree', stage: 'parts', title: 'Station 4, and where the PAM came from',
      body: () => `<p>Every other station names something the world provided. Station 4 names what CRISPR does:</p>
        ${sq(STC(4, 'borrowed'), 'Station 4 · borrowed from')}
        <p>And what it is repeats the two stations before it &mdash; ${iq(ST(2).name)} and ${iq(ST(3).name)}:</p>
        ${sq(STC(4, 'what'), 'Station 4 · what it is')}
        <p>One thing in it is new, and it is the one this task goes on to teach. Your reference guide makes it
        necessary for the cut:</p>
        ${sq(cut(L2, 'Cas9 also looks for a short DNA sequence called PAM', 'Cas9 cannot make the cut.'), 'Table C · part 2')}
        <p>Then the question asks what is needed, and the four answers never mention it:</p>
        ${sq(cut(L2, 'Which components are needed', 'Ribosome + Cas9'), 'Table C · part 2 · question and answers')}
        <p>Both ends of this are the same thing. A <i>piece</i> is something the world has to provide; a
        <i>component</i> is something you put in the tube. The PAM is not in the tube &mdash; it has to be there already,
        in the DNA. That is why it is a station of its own, and why it is not in a list of components.</p>`,
      ask: 'Where does a PAM come from — why does a bacterium need one beside the target, when its own CRISPR array holds the same sequences? (Aim the Scissors, stage 2, has this.) Then say whether station 4 is really about the PAM, and whether your question should mention it at all.',
      clue: 'A PAM is not something you add: it has to be \nThe bacterium needs one so that \nSo station 4 is really about ',
    },
    already: {
      kind: 'nobuild', stage: 'missing', title: 'Task 3 asks what task 2 has already answered',
      body: () => `<p>The planned mistake of this task is that a player thinks the guide RNA can cut by itself. But task 2&rsquo;s own
        feedback for a wrong answer has already told them otherwise:</p>
        ${sq(cut(L2, 'Try again! Guide RNA identifies the target', 'each component does.'), 'Table C · part 2 · feedback')}
        <p>And this task&rsquo;s own reference guide says it a third time, right above the question:</p>
        ${sq(cut(L3, 'CRISPR needs two components to work', 'and Cas9 to cut it.'), 'Table C · part 3')}
        <p>So the builder could not build a mistake here that a reader of the sheet could honestly make.
        The <i>animation</i> is worth keeping &mdash; seeing the DNA stay whole is not the same as being told &mdash; but the question in front of it has no work left to do.</p>`,
      ask: 'What could task 3 ask that tasks 1 and 2 have not already answered? One idea: take away the guide RNA instead of Cas9, and ask what Cas9 alone does to the DNA.',
      clue: 'Instead of asking again whether Cas9 is needed, task 3 could ask \nIf we took away the guide RNA instead, Cas9 would ',
    },
    strand: {
      kind: 'hole', stage: 'missing', title: 'DNA has two strands — which one is on the screen?',
      body: () => `<p>Station 3 is about the pairing, and it is in the right module for it:</p>
        ${sq(STC(3, 'what'), 'Station 3 · what it is')}
        <p>But the sheet only ever shows one row of letters:</p>
        ${sq(exact(L3, 'The learner sees a DNA strand, guide RNA, and Cas9 on the screen.'), 'Table C · part 3')}
        <p>A real target has two strands. The guide RNA pairs with one of them and pushes the other aside &mdash; and the PAM
        that task 2 brought in sits on the strand that was pushed aside. The cut goes through both. None of that can be seen in a
        picture with one strand in it, and the builder could not add the second one without inventing letters you did not write.</p>`,
      ask: 'Draw the second strand of ATCGTACGATGC under the first. Which strand does the guide RNA pair with, and which one carries the PAM?',
      clue: 'The second strand of ATCGTACGATGC is \nThe guide RNA pairs with the strand that \nThe PAM sits on ',
    },
    repair: {
      kind: 'disagree', stage: 'sentence', title: 'The trail has five stations — the sentence has three',
      body: () => `<p>Both sentences of the sheet stop at the cut:</p>
        ${sq(TR('sentence'), 'Table A · what a visitor can say after walking the trail')}
        ${sq(cut(TC('sentence'), 'CRISPR-Cas9 uses guide RNA', 'enzyme to cut it.'), 'Table C · the one sentence afterwards')}
        <p>But your own station 5 says the cut is not the edit:</p>
        ${sq(STC(5, 'what'), 'Station 5 · what it is')}
        ${sq(STC(5, 'away'), 'Station 5 · take it out')}
        <p>That is the best thing on this sheet, and it is the piece most people leave out: CRISPR breaks the DNA, and the
        <i>cell</i> makes the change while mending it. Neither sentence mentions it, and no task in the trainer shows it.</p>`,
      ask: 'Put station 5 into the one sentence — or say plainly why the trail stops at the cut. And if the cell is what makes the edit, should a fourth task show the mending?',
      clue: 'My one sentence, written again: CRISPR-Cas9 uses guide RNA to find a matching DNA sequence, the Cas9 enzyme to cut it, and \nThe trainer should show the mending by ',
    },
  },

  /* ---------------- the one sentence ---------------- */

  cover: [
    { t: exact(TC('sentence'), 'uses guide RNA to find a matching DNA sequence'), shown: 'half',
      why: 'Task 1 really is doing it: the player pairs the bases themselves and can get it wrong. But that the guide then <i>steers Cas9</i> to the match is told, not done &mdash; the introduction says it before task 1, and the animation in task 3 plays it while the player watches.' },
    { t: exact(TC('sentence'), 'the Cas9 enzyme to cut it'), shown: 'half',
      why: 'Task 3 earns this honestly: take Cas9 away and the DNA stays whole. But by then the player has read it four times &mdash; in the introduction, in task 2&rsquo;s guide, in task 2&rsquo;s feedback and in task 3&rsquo;s own guide, which states the whole sentence one line above the question.' },
  ],
  coverNote: 'Both parts are shown, and one of them is shown by the player doing it. What pulls them both down to half is the same thing: everything in the sentence is on the screen in plain words before the player moves. The card below is about what the sentence leaves out.',
  coverSeams: ['repair'],

  /* ---------------- the report ---------------- */

  fits: [
    `The answer marked correct in task 1 <b>is</b> the correct one. By the sheet&rsquo;s own rules ${iq(exact(L1, 'DNA A → RNA U DNA T → RNA A DNA C → RNA G DNA G → RNA C'))}, the twelve letters ${iq(DNA)} pair as ${iq(OPTS1[RIGHT1])} &mdash; letter for letter the answer the sheet ticks.`,
    'Both other tasks are right too, and so is every line of feedback: the wrong answers are told exactly what they got wrong, in words a player can use.',
    `The three tasks are in the right order: pair the bases, then name the parts, then take a part away. The third one is a real sabotage test &mdash; the same move the project asks for in the stations table.`,
    `Three of the five stations sit outside Molecular genetics, which is what the project asks for &mdash; and they are the right three: a protein holding its shape in ${iq(ST(2).module)}, base pairing in ${iq(ST(3).module)}, a bacterium&rsquo;s defence in ${iq(ST(1).module)}.`,
    `Station 2&rsquo;s sabotage is exact, and it is the kind of answer the project is after: ${iq(STC(2, 'away'))}`,
    `Station 5 is the piece most people miss altogether. The cut is not the edit; the cell&rsquo;s own mending makes the change. That is right, and it is why ${iq(STC(5, 'verdict'))} is a fair verdict rather than a dodge.`,
    `${iq(exact(INTRO, 'treat certain diseases, such as sickle cell disease'))} &mdash; true: there is an approved CRISPR treatment for it. Worth knowing for the trail: it does not repair the sickle typo, it breaks a switch so that fetal haemoglobin comes back. That story is in <a href="https://meridian-one-jet.vercel.app/fliptheswitch.html" target="_blank" rel="noopener">Flip the Switch</a>, stage 4.`,
  ],
  stationUse: [
    { use: 'no', note: 'Named in the introduction, then never again. The trainer asks nothing about it.' },
    { use: 'yes', note: 'Tasks 2 and 3 — and task 3 takes it away, which is the strongest moment in the trainer.' },
    { use: 'yes', note: 'Task 1: the player does the pairing by hand.' },
    { use: 'pic', note: 'Not one of the two chosen stations, but task 2 teaches its PAM in the reference guide and the picture shows it.' },
    { use: 'no', note: 'One sentence of the introduction, and nothing else. The sheet&rsquo;s own best piece is the one the trainer never uses.' },
  ],
  leftover: [
    { text: exact(INTRO, 'Scientists use CRISPR-Cas9 to study genes, understand genetic diseases, investigate cancer, and develop new treatments.'),
      src: 'Table C · the introduction',
      why: 'Four uses, none of which any task touches. Good for a station of its own — a trail about what it is for — but in the introduction it is a list to read past.' },
    { text: cut(TC('wrong'), 'In the final task, they can see that removing Cas9', 'from being cut.'),
      src: 'Table C · what they should get wrong',
      why: 'This one is built: it is the second animation of task 3. It is written as what the player sees after a mistake, but the sheet puts it after the right answer, so the builder put it there too.' },
  ],

  exportExtra: () => {
    const name = (opts, i) => (i === null || i === undefined) ? 'not answered' : opts[i];
    return ['', 'WHAT I ANSWERED IN THE THREE TASKS',
      ` - task 1, the RNA that pairs with ${DNA}: ${name(OPTS1, S.x.pick1)}`,
      ` - task 2, what is needed to find and cut: ${name(OPTS2, S.x.pick2)}`,
      ` - task 3, is the DNA still cut without Cas9: ${name(OPTS3, S.x.pick3)}`];
  },
});
})();
