/* ==========================================================================
   U6.S2 — Lichen

   Table B: "1.lichen build from fungui and plants 2.look at it 3. how it
   cleans the air". Line 1 is a fact and line 3 is a topic; only "look at it"
   is something a player does. The builder turned each into a stage and says
   so on the page.

   Where the sheet does not hold together:
   - it begins "It measures air pollution" and ends "lichen helps us at
     cleaning the air". Stage 3 runs the sheet's own mechanism (the lichen
     sucks the poison in and keeps it) and shows what that does: the lichen
     dies, the air stays as dirty. That is measuring, not cleaning;
   - "bad oxygen in, good oxygen out" cannot be built. The piece that was
     ticked (carbon dioxide, sunlight, water) is right, and is in neither
     table;
   - the green partner in a lichen is an alga, not a plant;
   - the planned mistake ("learning about lichen and how it helps") is an
     aim, not a mistake.
   ========================================================================== */
(() => {
const A = SHEET.A, B = SHEET.B, LN = SHEET.lines;

function wall(w, h) {
  let g = `<rect width="${w}" height="${h}" fill="#DAD6CD"/>`;
  for (let y = 68, r = 0; y < h; y += 68, r++) {
    g += `<path d="M0 ${y} H${w}" stroke="#C4BFB4" stroke-width="2"/>`;
  }
  for (let y = 0, r = 0; y < h; y += 68, r++) {
    for (let x = (r % 2 ? 60 : 130); x < w; x += 140) g += `<path d="M${x} ${y} v68" stroke="#C4BFB4" stroke-width="2"/>`;
  }
  return g;
}
/* three kinds of lichen. st: 'ok' | 'sick' | 'dead' */
function crusty(cx, cy, st) {
  const fill = st === 'ok' ? '#E3B341' : '#C4B48A', line = st === 'ok' ? '#B8862B' : '#9C8F6A';
  let g = `<path d="M${cx - 52} ${cy + 4} q 6 -34 34 -36 q 22 -14 44 4 q 26 6 24 32 q 6 26 -22 34 q -24 16 -48 2 q -30 -6 -32 -36 z" fill="${fill}" stroke="${line}" stroke-width="2"/>`;
  [[-20, -8], [8, -16], [24, 6], [-6, 14], [-30, 12], [14, 24]].forEach(([dx, dy]) => { g += `<circle cx="${cx + dx}" cy="${cy + dy}" r="4" fill="${line}" opacity=".55"/>`; });
  return g;
}
function leafy(cx, cy, st) {
  if (st === 'dead') return `<circle cx="${cx}" cy="${cy}" r="50" fill="none" stroke="#BDB7AB" stroke-width="2" stroke-dasharray="4 6"/>`;
  const fill = st === 'ok' ? '#A9C4A0' : '#B49A6A', line = st === 'ok' ? '#7D9E78' : '#8A7448';
  let g = '';
  for (let i = 0; i < 8; i++) {
    const a = i * 45, r = a * Math.PI / 180;
    g += `<ellipse cx="${(cx + 36 * Math.cos(r)).toFixed(1)}" cy="${(cy + 36 * Math.sin(r)).toFixed(1)}" rx="24" ry="15" fill="${fill}" stroke="${line}" stroke-width="2" transform="rotate(${a} ${(cx + 36 * Math.cos(r)).toFixed(1)} ${(cy + 36 * Math.sin(r)).toFixed(1)})"/>`;
  }
  return g + `<circle cx="${cx}" cy="${cy}" r="24" fill="${fill}" stroke="${line}" stroke-width="2"/>`;
}
function bushy(cx, cy, st) {
  const base = cy + 46;
  if (st === 'dead') return `<path d="M${cx} ${base} l -8 -14 M${cx} ${base} l 2 -18 M${cx} ${base} l 10 -12" stroke="#A9A39A" stroke-width="3.5" stroke-linecap="round" fill="none"/>`;
  const col = st === 'ok' ? '#86B870' : '#A88958';
  let d = '';
  [[-48, -30], [-30, -52], [-10, -62], [12, -60], [32, -50], [50, -28]].forEach(([dx, dy]) => {
    const ex = cx + dx, ey = cy + dy;
    d += `M${cx} ${base} Q ${cx + dx * .2} ${cy + 10} ${ex} ${ey} `;
    d += `M${cx + dx * .55} ${cy + dy * .35 + 14} l ${dx > 0 ? 14 : -14} -12 M${cx + dx * .8} ${cy + dy * .75 + 6} l ${dx > 0 ? -8 : 8} -16 `;
  });
  return `<path d="${d}" stroke="${col}" stroke-width="4" stroke-linecap="round" fill="none"/>`;
}
const KINDS = [
  { k: 'crusty', name: 'crusty', at: [130, 204], draw: crusty, say: 'Flat, like a splash of paint. You could not peel it off the stone.' },
  { k: 'leafy', name: 'leafy', at: [322, 150], draw: leafy, say: 'Flat lobes like tiny leaves, loose at the edges.' },
  { k: 'bushy', name: 'bushy', at: [514, 196], draw: bushy, say: 'A little bush, standing free in the air.' },
];
/* what each kind looks like after r runs of dirty air */
const AFTER = {
  bushy: ['ok', 'sick', 'dead', 'dead', 'dead'],
  leafy: ['ok', 'ok', 'sick', 'dead', 'dead'],
  crusty: ['ok', 'ok', 'ok', 'ok', 'sick'],
};

/* stage 1: one lichen, and what it is built from */
function closeScene() {
  const x = S.x;
  let g = wall(640, 340);
  g += hot('open', `<circle cx="210" cy="176" r="74" fill="transparent"/>` + leafy(210, 176, 'ok'), '', 'the lichen');
  if (x.inside) {
    g += `<line x1="262" y1="150" x2="398" y2="150" stroke="#7D9E78" stroke-width="2" stroke-dasharray="4 4"/>
      <g class="popin"><circle cx="492" cy="170" r="104" fill="#FBF7EC" stroke="#7D9E78" stroke-width="3"/>
      <clipPath id="lens"><circle cx="492" cy="170" r="101"/></clipPath><g clip-path="url(#lens)">`;
    [96, 128, 162, 196, 228, 256].forEach((y, i) => {
      g += `<path d="M380 ${y} q 28 ${i % 2 ? 14 : -14} 56 0 t 56 0 t 56 0 t 56 0" fill="none" stroke="#D2BE93" stroke-width="5" stroke-linecap="round"/>`;
    });
    [[430, 112], [462, 142], [494, 112], [526, 144], [556, 114], [446, 176], [512, 178], [478, 148]].forEach(([a, b]) => {
      g += `<circle cx="${a}" cy="${b}" r="11" fill="#5FAE3C" stroke="#3F8F3A" stroke-width="2"/>`;
    });
    g += `</g></g>
      <text class="lab" x="492" y="50" text-anchor="middle">INSIDE THE LICHEN</text>
      <text class="lab" x="492" y="300" text-anchor="middle">threads = the fungus · green = ?</text>`;
  }
  return svgWrap(640, 340, g, 'A lichen growing on a stone wall.');
}

/* stages 2 and 3: the wall with three kinds of lichen on it. r = runs of dirty air so far */
function wallScene(r, looking) {
  const x = S.x;
  let g = wall(640, 340);
  KINDS.forEach(q => {
    const st = AFTER[q.k][r];
    const body = q.draw(q.at[0], q.at[1], st);
    g += looking ? hot('lichen', `<circle cx="${q.at[0]}" cy="${q.at[1]}" r="72" fill="transparent"/>` + body, `data-k="${q.k}"`, 'a lichen')
                 : `<g class="${FX && FX.t === 'run' && AFTER[q.k][r] !== AFTER[q.k][r - 1] ? 'fadein' : ''}">${body}</g>`;
    if (looking ? x.looked[q.k] : true) g += `<text class="lab" x="${q.at[0]}" y="${q.at[1] + 92}" text-anchor="middle">${q.name.toUpperCase()}${st === 'dead' ? ' · DEAD' : st === 'sick' ? ' · SICK' : ''}</text>`;
  });
  if (!looking) {
    [[40, 34], [120, 62], [230, 30], [330, 58], [440, 28], [540, 60], [610, 36]].forEach(([a, b]) => {
      g += `<circle class="smoke" cx="${a}" cy="${b}" r="6"/>`;
    });
    if (FX && FX.t === 'run') {
      KINDS.forEach((q, i) => {
        if (AFTER[q.k][r - 1] === 'dead') return;
        [[-40, 0], [36, 12]].forEach(([ox, oy], j) => {
          const sx = q.at[0] + ox, sy = 40 + oy;
          g += `<circle class="smoke in" cx="${sx}" cy="${sy}" r="6" style="--dx:${q.at[0] - sx}px;--dy:${q.at[1] - sy}px;animation-delay:${(i * 2 + j) * .08}s"/>`;
        });
      });
    }
    g += `<text class="lab" x="16" y="96">DIRTY AIR →</text>`;
  }
  return svgWrap(640, 340, g, 'A stone wall with three kinds of lichen: crusty, leafy and bushy.');
}

/* two walls to compare */
function twoWalls() {
  const mini = (ox, set) => {
    let g = `<g transform="translate(${ox} 0)">${wall(300, 230)}`;
    [['crusty', 62, 150], ['leafy', 150, 96], ['bushy', 238, 146]].forEach(([k, a, b]) => {
      if (!set.includes(k)) return;
      const q = KINDS.find(z => z.k === k);
      g += `<g transform="translate(${a} ${b}) scale(.56)">${q.draw(0, 0, 'ok')}</g>`;
    });
    return g + `</g>`;
  };
  return svgWrap(640, 230,
    mini(10, ['crusty', 'leafy', 'bushy']) + mini(330, ['crusty']) +
    `<rect x="10" y="0" width="300" height="230" fill="none" stroke="#fff" stroke-width="4"/><rect x="330" y="0" width="300" height="230" fill="none" stroke="#fff" stroke-width="4"/>
     <text class="lab" x="24" y="24">WALL A</text><text class="lab" x="344" y="24">WALL B</text>`,
    'Two walls. Wall A carries crusty, leafy and bushy lichen. Wall B carries only crusty lichen.');
}

const RUN_SAY = [
  'Clean air so far. All three lichens are alive.',
  'The lichen takes the dirt in. A lichen has no roots and no waxy skin: it drinks rain and air with its whole body, so whatever is in the air gets in. The bushy one is turning brown.',
  'The bushy lichen is dead. The leafy one is turning brown.',
  'The leafy lichen is dead as well. Only the crust is left.',
  'The crust hangs on, sick. And the air? As dirty as before.',
];

boot({
  fresh: () => ({ inside: false, looked: {}, last: null, runs: 0, cmp: null }),
  sheetSeams: [],

  stages: [
    {
      key: 'built', label: 'What it is', title: 'What a lichen is built from',
      src: 'Table B · what the player does · line 1', line: LN[0],
      note: 'Line 1 is not something to do — it is a fact. Look at what the builder made of it.',
      done: () => S.x.inside,
      html() {
        const x = S.x;
        return guess(`Line 1 is a fact, not a move. The builder turned it into something to do: tap the lichen and look inside.`) +
          closeScene() + (x.inside
            ? `<div class="cap good">Pale threads, and round green cells caught between them. The threads are the fungus.</div>` + seam('plants')
            : `<div class="cap">Tap the lichen on the wall.</div>`);
      },
      on(act) { if (act === 'open' && !S.x.inside) S.x.inside = true; else return false; },
    },
    {
      key: 'look', label: 'Look at it', title: 'Look at it',
      src: 'Table B · what the player does · line 2', line: LN[1],
      note: 'The one line on this sheet that is a real move. Do what it says: look at <b>all three</b>.',
      done: () => KINDS.every(q => S.x.looked[q.k]),
      html() {
        const x = S.x, q = KINDS.find(z => z.k === x.last);
        const n = KINDS.filter(z => x.looked[z.k]).length;
        return wallScene(0, true) +
          `<div class="scenebtns"><span class="meter">Looked at: <b>${n} / 3</b></span></div>` +
          (q ? `<div class="cap good"><b>${q.name[0].toUpperCase() + q.name.slice(1)} lichen.</b> ${q.say}</div>` : `<div class="cap">Three lichens grow on this wall. Tap each one to look at it.</div>`) +
          guess(`The line says ${iq(exact(B.actions, 'look at it'))}, but the sheet does not say what there is to see.
            The builder put three kinds of lichen on the wall. You will need to tell them apart in the next stage.`) +
          (n === 3 ? seam('wrong') : '');
      },
      on(act, el) {
        if (act !== 'lichen') return false;
        S.x.looked[el.dataset.k] = true; S.x.last = el.dataset.k;
      },
    },
    {
      key: 'clean', label: 'How it cleans', title: 'How it cleans the air',
      src: 'Table B · what the player does · line 3', line: LN[2],
      note: 'Line 3 is a topic, not a move. To build it, the builder went looking for the lines on the sheet that say <b>how</b>.',
      done: () => S.x.runs >= 4,
      html() {
        const x = S.x, r = x.runs;
        let out = `<p class="lead">Only two lines on the sheet say <i>how</i> a lichen would clean the air:</p>
          ${sq(PIECE(1), 'Pieces found')}
          ${sq(cut(A.borrowed, 'to clean air', 'side of lichen'), 'Table A · borrowed from')}
          ${seam('gas')}
          <p class="lead">The second line <b>can</b> be built. Send dirty air past the wall and watch what the lichen does with it.</p>
          ${wallScene(r, false)}
          <div class="scenebtns">
            <button type="button" class="act" data-act="run" ${r >= 4 ? 'disabled' : ''}>Send dirty air past the wall</button>
            <span class="meter">Sent: <b>${r} / 4</b></span>
            <span class="meter">Dirt in the air: <b>${r ? 'as much as before' : '—'}</b></span>
          </div>
          <div class="cap ${r >= 2 ? 'bad' : ''}">${RUN_SAY[r]}</div>`;
        if (r >= 1) {
          out += guess(`The sheet says the lichen keeps the poison inside. It does not say what the poison does in there.
            The builder drew what happens to real lichen in dirty air: the bushy kinds die first, the crusty ones last.`);
        }
        if (r >= 4) {
          out += seam('clean') +
            `<p class="lead">One more look. These are two walls in two different places.</p>
             ${twoWalls()}
             <div class="opts"><span class="lead" style="margin:0 6px 0 0">Which wall stands in dirty air?</span>
               <button type="button" class="opt ${x.cmp === 'A' ? 'on' : ''}" data-act="cmp" data-k="A">Wall A</button>
               <button type="button" class="opt ${x.cmp === 'B' ? 'on' : ''}" data-act="cmp" data-k="B">Wall B</button></div>` +
            (x.cmp === 'B' ? `<div class="cap good">Yes. Nobody told you anything about the air — you read it off the wall. You have just measured the air with a lichen.</div>`
              : x.cmp === 'A' ? `<div class="cap bad">Look again. On which wall have the bushy and the leafy lichen gone missing?</div>` : '');
        }
        return out;
      },
      on(act, el) {
        const x = S.x;
        if (act === 'run' && x.runs < 4) { x.runs++; FX = { t: 'run' }; }
        else if (act === 'cmp') x.cmp = el.dataset.k;
        else return false;
      },
    },
  ],

  seams: {
    plants: {
      kind: 'fact', stage: 'built', title: 'A fungus and … plants?',
      body: () => `<p>Line 1 says:</p>
        ${sq(LN[0], 'Table B · what the player does · line 1')}
        <p>The fungus is right. Now look at the green part in the picture again. It is not a plant with roots and leaves:
        it is an <b>alga</b> — tiny green cells living between the fungus threads. (In some lichens the green partner is a kind of bacteria.)</p>`,
      ask: 'What can the green cells do that the fungus cannot? And where do algae sit on the tree of life?',
    },
    wrong: {
      kind: 'nobuild', stage: 'look', title: 'Nothing can go wrong in this trainer',
      body: () => `<p>Every trainer needs a mistake that a player might really make. This is the one the sheet planned:</p>
        ${sq(B.wrong, 'Table B · what they should get wrong')}
        <p>That is the aim of a trainer, not a mistake. The builder had nothing to build, so in this stage — the only one where
        the player does something the sheet asked for — nothing can go wrong.</p>`,
      ask: 'What might a player really get wrong about lichen? Name one wrong idea, and what the trainer should show when someone has it.',
    },
    gas: {
      kind: 'fact', stage: 'clean', title: 'Bad oxygen in, good oxygen out?',
      body: () => `<p>The first of the two lines says a lichen works ${iq(exact(PIECE(1), 'like a filter'))}:
        ${iq(cut(PIECE(1), 'you breath the bad oxygen', 'good oxygen'))}. Oxygen is just oxygen: the air holds no bad kind that a lichen could turn into a good kind.
        So this could not be built.</p>
        <p>But the piece that was <b>chosen as the station</b> names three real things a lichen takes in — and it is in neither table:</p>
        ${sq(TICKED(), 'Pieces found · chosen')}`,
      ask: 'Use the chosen piece: which gas do the green cells take in, and which gas do they give out? And with no roots — where does a lichen get its water?',
    },
    clean: {
      kind: 'disagree', stage: 'clean', title: 'Cleaning the air — or measuring it?',
      body: () => `<p>The trainer did what the sheet says: the lichen sucked the poison in and kept it inside.
        Look at what that did to the lichen. And look at the air: it is as dirty as before, because a wall of lichen is very small and the air is very big.</p>
        <p>Now read the first line of the sheet, and the last one:</p>
        ${sq(SHEET.purpose, 'What it is for')}
        ${sq(B.sentence, 'Table B · the one sentence afterwards')}`,
      ask: 'Which of the two did the trainer just show — measuring or cleaning? How could a person use a wall like this to find out about the air?',
    },
  },

  cover: [
    { t: 'lichen helps us', shown: 'yes', why: 'Stage 3: by looking at the lichen you could tell which wall stands in dirty air.' },
    { t: 'at cleaning the air', shown: 'no', why: 'Stage 3: the lichen took the poison in, and the air stayed as dirty as before.' },
  ],
  coverNote: 'Half of the sentence holds: lichen does help us, and the trainer showed how. It is the other half the trainer could not show.',

  fits: [
    `${iq(exact(B.actions, 'look at it'))} is a real move, and the right one: the whole invention is about looking at a wall.`,
    `${iq(cut(A.borrowed, 'suck poison substances', 'side of lichen'))} — true, and it is the key to the invention.`,
    `The chosen piece names what the green cells really use: ${iq(exact(TICKED(), 'carbon dioxide,sunlight and water'))}.`,
    'Lichen as winter food for animals is true as well.',
  ],
  pieceUse: [
    { use: 'no', note: 'It does not say which climate or which place, so the builder could not use it.' },
    { use: 'yes', note: 'Stage 3 was built from it — as far as it could be built.' },
    { use: 'no', note: 'Chosen as the station, in neither table — and the truest line on the sheet.' },
  ],
  leftover: [
    {
      text: cut(A.borrowed, 'in the north', 'moose'), src: 'Table A · borrowed from',
      why: 'True — and nothing in a trainer about air needs it. It belongs to another station: who eats lichen.',
    },
    {
      text: A.know, src: 'Table A · did they know?',
      why: 'This answers a different question. People knew lichen as food for animals. Did they know it could tell them about the air?',
    },
    {
      text: A.away, src: 'Table A · take it away',
      why: 'This says what is gone, not what is lost. With no lichen on the wall, what could a person no longer find out?',
    },
  ],
});
})();
