/* ==========================================================================
   U6.S3 — Ant's and tree

   Table B has four lines, and three of them are school steps rather than
   moves in a trainer: read, write what you learned, do a quiz. Only line 3
   is about the station: what happens if people, then ants, then insects are
   taken away.

   Where the sheet does not hold together:
   - line 1: there is nothing on the sheet to read, except the sheet;
   - "Borrowed from" pays the ants in fruit. These ants are hunters;
   - the planned mistake ("maby write something wrong") names no mistake, so
     the trainer cannot catch it, and the quiz "about your mistakes" has no
     questions;
   - the chosen piece says the other insects are not needed; Table A says the
     ants need food. Taking the insects away is where the two collide;
   - nothing says what happens without people;
   - the final sentence says that the player knows, not what.
   ========================================================================== */
(() => {
const A = SHEET.A, B = SHEET.B, LN = SHEET.lines;

const WHO = [
  { k: 'people', name: 'people' },
  { k: 'ants', name: 'ants' },
  { k: 'insects', name: 'insects' },
];

function grove() {
  const rm = S.x.rm;
  let g = `<rect width="640" height="296" fill="#EAF4FF"/><rect y="296" width="640" height="44" fill="#C9B28A"/><rect y="292" width="640" height="7" fill="#7FB24A"/>`;
  g += `<rect x="309" y="196" width="22" height="100" rx="6" fill="#8A5A3B"/>
    <circle cx="320" cy="134" r="98" fill="#3F8F3A"/><circle cx="278" cy="102" r="54" fill="#4FA348"/><circle cx="360" cy="158" r="50" fill="#37823A"/>`;
  const fruit = [[262, 150], [300, 78], [356, 96], [384, 170], [326, 196], [270, 204]];
  fruit.forEach(([a, b], i) => {
    const eaten = rm === 'ants' && i !== 1 && i !== 4;
    g += eaten
      ? `<circle cx="${a}" cy="${b}" r="11" fill="#9A6A3A" stroke="#6B4623" stroke-width="1.5"/><circle cx="${a + 6}" cy="${b - 5}" r="5" fill="#3F8F3A"/>`
      : `<circle cx="${a}" cy="${b}" r="11" fill="#F59A23" stroke="#D07A0E" stroke-width="1.5"/>`;
  });
  /* people */
  if (rm === 'people') g += `<g class="qmark"><circle cx="112" cy="252" r="24"/><text x="112" y="259" style="font-size:24px">?</text></g>`;
  else g += em('🧑‍🌾', 104, 250, 58) + em('🧺', 164, 276, 30);
  /* ants */
  if (rm === 'insects') {
    if (FX && FX.t === 'leave') [[286, 128], [334, 112], [352, 178], [300, 176]].forEach(([a, b], i) => {
      g += `<g class="leave" style="animation-delay:${.5 + i * .25}s">${em('🐜', a, b, 22)}</g>`;
    });
    g += `<text class="lab" x="624" y="282" text-anchor="end">THE ANTS HAVE LEFT →</text>`;
  } else if (rm !== 'ants') {
    [[286, 128], [334, 112], [352, 178], [300, 176]].forEach(([a, b], i) => { g += `<g class="patrol" style="animation-delay:-${i * .6}s">${em('🐜', a, b, 22)}</g>`; });
  }
  /* the other insects */
  if (rm !== 'insects') {
    const bugs = rm === 'ants'
      ? [[248, 108, '🐛'], [318, 60, '🐛'], [392, 128, '🦗'], [368, 206, '🐛'], [286, 226, '🐛'], [232, 176, '🦗'], [336, 150, '🐛']]
      : [[402, 120, '🐛'], [238, 176, '🦗'], [346, 222, '🐛']];
    bugs.forEach(([a, b, ch], i) => { g += `<g class="${rm === 'ants' ? 'popin' : ''}" style="animation-delay:${i * .12}s">${em(ch, a, b, 24)}</g>`; });
  }
  return svgWrap(640, 340, `<g>${g}</g>`, 'An orange tree with ants and other insects on it, and a person with a basket beside it.');
}

const EMPTY_QUIZ = `<div class="emptyquiz" aria-label="An empty quiz">
  <p><b>Question 1.</b> <span class="blank"></span></p>
  <div class="opts"><span class="opt ghosty">A.</span><span class="opt ghosty">B.</span><span class="opt ghosty">C.</span></div>
</div>`;

boot({
  fresh: () => ({ read: false, wrote: '', handed: false, rm: null, rmSeen: {} }),
  sheetSeams: [],

  stages: [
    {
      key: 'read', label: 'Read', title: 'Read the information',
      src: 'Table B · what the player does · line 1', line: LN[0],
      note: 'Do what the line says. The sheet gives nothing to read, so the builder had to find something.',
      done: () => S.x.read,
      html() {
        const x = S.x;
        return guess(`Line 1 says ${iq(exact(B.actions, 'you read information about its'))}, but the information is not on the sheet.
            The only text the builder had is the sheet itself. So that is what there is to read.`) +
          `<div class="reading">
            ${sq(SHEET.purpose, 'What it is for')}
            ${SHEET.pieces.map((p, i) => sq(p.text, 'Pieces found · ' + (i + 1) + (p.chosen ? ' · chosen' : ''))).join('')}
            ${sq(A.borrowed, 'Table A · borrowed from')}
            ${sq(A.know, 'Table A · did they know?')}
            ${sq(A.away, 'Table A · take it away')}
          </div>
          <div class="scenebtns"><button type="button" class="act" data-act="read" ${x.read ? 'disabled' : ''}>I have read it</button></div>` +
          (x.read ? seam('pay') : '');
      },
      on(act) { if (act === 'read') S.x.read = true; else return false; },
    },
    {
      key: 'write', label: 'Write', title: 'Write what you learned',
      src: 'Table B · what the player does · line 2', line: LN[1],
      note: 'Do what the line says, then hand it to the trainer.',
      done: () => S.x.handed,
      html() {
        const x = S.x;
        return `<label class="seamlab" style="color:var(--fg-dim)" for="wrote">What did you learn from the reading?</label>
          <textarea class="fld" id="wrote" data-x="wrote" rows="4" placeholder="Write here …" ${x.handed ? 'readonly' : ''}>${esc(x.wrote || '')}</textarea>
          <div class="scenebtns">
            ${x.handed
              ? '<button type="button" class="ghost" data-act="again">Write it again</button>'
              : '<button type="button" class="act" data-act="hand">Hand it to the trainer</button>'}
          </div>` +
          (x.handed
            ? `<div class="cap">The trainer says: thank you. It cannot tell whether what you wrote is right or wrong.</div>` + seam('mistake')
            : (FX && FX.t === 'short' ? `<div class="cap bad">Write at least one full sentence first.</div>` : ''));
      },
      on(act) {
        const x = S.x;
        if (act === 'hand') {
          if ((x.wrote || '').trim().length < 10) { FX = { t: 'short' }; return; }
          x.handed = true;
        } else if (act === 'again') x.handed = false;
        else return false;
      },
    },
    {
      key: 'away', label: 'Take away', title: 'Take them away, one at a time',
      src: 'Table B · what the player does · line 3', line: LN[2],
      note: 'Do what the line says. Take away the people, then the ants, then the insects — and watch the tree each time.',
      done: () => WHO.every(w => S.x.rmSeen[w.k]),
      html() {
        const x = S.x;
        const btns = WHO.map(w =>
          `<button type="button" class="opt ${x.rm === w.k ? 'on' : ''}" data-act="rm" data-k="${w.k}">Remove the ${w.name}${x.rmSeen[w.k] ? ' ✓' : ''}</button>`).join('');
        let out = `<div class="cap">People, ants and other insects are all here. Take one of them away.</div>`;
        if (x.rm === 'people') {
          out = `<div class="cap">No people. And then? The sheet does not say, so the trainer has nothing to show.</div>` + seam('people');
        } else if (x.rm === 'ants') {
          out = `<div class="cap bad">No ants. This is the one removal the sheet answers: ${iq(cut(A.away, 'if we remove ant', 'coe and eat'))}.</div>`;
        } else if (x.rm === 'insects') {
          out = `<div class="cap bad">No other insects — and with them the ants&rsquo; food is gone. A colony that finds nothing to hunt cannot feed its young. The ants have left the tree.</div>` + seam('food');
        }
        return grove() +
          `<div class="opts">${btns}${x.rm ? '<button type="button" class="ghost" data-act="back">Put everything back</button>' : ''}</div>` + out;
      },
      on(act, el) {
        const x = S.x;
        if (act === 'rm') {
          x.rm = el.dataset.k; x.rmSeen[x.rm] = true;
          if (x.rm === 'insects') FX = { t: 'leave' };
        } else if (act === 'back') x.rm = null;
        else return false;
      },
    },
    {
      key: 'quiz', label: 'Quiz', title: 'The quiz about your mistakes',
      src: 'Table B · what the player does · line 4', line: LN[3],
      note: 'The last line of the instruction. Look at what the builder could make of it.',
      done: () => true,
      html() { return seam('quiz'); },
    },
  ],

  seams: {
    pay: {
      kind: 'fact', stage: 'read', title: 'Who pays the ants?',
      body: () => `<p>The sheet says both sides profit, and it says what each side gets:</p>
        ${sq(A.borrowed, 'Table A · borrowed from')}
        <p>Check the ants&rsquo; share before a trainer teaches it. These ants are hunters: they live mainly on other insects.
        They do not eat the oranges.</p>`,
      ask: 'If the ants do not take fruit, what is their pay? And who, on this tree, is that pay?',
    },
    mistake: {
      kind: 'nobuild', stage: 'write', title: 'The trainer cannot catch this mistake',
      body: () => `<p>The mistake the sheet planned:</p>
        ${sq(B.wrong, 'Table B · what they should get wrong')}
        <p>A trainer can only catch a mistake it knows about. The sheet does not say <i>which</i> wrong thing a player
        might write, so the trainer cannot tell a right answer from a wrong one. It has to accept anything.</p>`,
      ask: 'Name one wrong idea a player could really have about the ants and the tree. How would the trainer notice it?',
    },
    people: {
      kind: 'hole', stage: 'away', title: 'Nothing says what happens without people',
      body: () => `<p>Line 3 asks about three removals. The sheet answers one of them — the ants:</p>
        ${sq(cut(A.away, 'if we remove ant', 'coe and eat'), 'Table A · take it away')}
        <p>For the people there is no answer anywhere on the sheet.</p>`,
      ask: 'What happens to the tree, the ants and the fruit if the people go away? Write what the trainer should show.',
    },
    food: {
      kind: 'disagree', stage: 'away', title: 'The chosen piece says the other insects are not needed',
      body: () => `<p>This piece was chosen as the station:</p>
        ${sq(TICKED(), 'Pieces found · 3 · chosen')}
        <p>But Table A describes a different piece, and it says the ants need food:</p>
        ${sq(A.what, 'Table A · what it is')}
        <p>The trainer took the other insects away, as line 3 asks. The ants&rsquo; food went with them.</p>`,
      ask: 'Do we need the other insects after all? What for? And which piece is this station — the one that was chosen, or the one that was described?',
    },
    quiz: {
      kind: 'nobuild', stage: 'quiz', title: 'A quiz needs questions',
      body: () => `<p>Line 4 asks for a quiz about the player&rsquo;s mistakes. But the sheet has no questions and no answers — and,
        as stage 2 showed, the trainer never finds out what the player&rsquo;s mistakes were. This is all the builder could make:</p>
        ${EMPTY_QUIZ}`,
      ask: 'Write one question for this quiz, with its right answer and two wrong ones.',
    },
    sentence: {
      kind: 'hole', stage: 'sentence', title: 'The sentence says that you know — not what you know',
      body: () => `<p>Every part of this sentence is about the player: ${iq(exact(B.sentence, 'i know what i read'))}.
        None of it says anything about ants, trees or insects, so there is nothing in it a trainer could show.</p>`,
      ask: 'Write the sentence that says it. You could start with: “The ants protect the orange tree because …”',
    },
  },

  cover: [
    { t: 'i know what i read', shown: 'no', why: 'It says that you know something. It does not say what.' },
    { t: 'i know what happends', shown: 'no', why: 'What happens — to whom, and when? The sentence does not say.' },
    { t: 'why they get profit', shown: 'half', why: 'Stage 3 is about who gains and who loses. But the sentence says neither who “they” are nor why.' },
  ],
  coverSeams: ['sentence'],

  fits: [
    'Line 3 is a real task for a trainer: take three things away, one at a time. It is the best line on this sheet.',
    `The purpose sees that both sides gain: ${iq(exact(SHEET.purpose, 'make profit for both'))}.`,
    `“Did they know?” has a sharp idea in it: ${iq(exact(A.know, 'they just want food'))}.`,
    `“Take it away” answers clearly for the ants: ${iq(cut(A.away, 'if we remove ant', 'coe and eat'))}.`,
  ],
  pieceUse: [
    { use: 'no', note: 'The tree is already grown when the trainer starts.' },
    { use: 'yes', note: 'Table A is this piece, word for word. Stage 3 takes the ants away.' },
    { use: 'yes', note: 'Chosen as the station. Stage 3 puts it to the test: the insects are taken away.' },
  ],
  leftover: [
    {
      text: exact(PIECE(1), 'if we will give them sugar they will not go there'), src: 'Pieces found · 2',
      why: `A claim the trainer never tests. The station “${NAMES['U6.S5']}” says the opposite: take the ants&rsquo; sugar away and they slow down. Which of the two is right — and how could you find out?`,
    },
    {
      text: cut(A.away, 'but if we punish them', 'infected'), src: 'Table A · take it away',
      why: 'The builder could not tell what this means. Who is punished, and how? What infects the fruit?',
    },
  ],
  exportExtra: () => ['', 'WHAT I WROTE IN STAGE 2', (S.x.wrote || '').trim() || '(nothing)'],
});
})();
