/* ==========================================================================
   U6.S2 — Lichen · second version

   The sheet is the one that was handed in. On 6 Dec 2026 its author played
   the first version of this trainer and answered all four cards. This file
   builds the trainer again from the sheet AND from those answers
   (SHEET.moves — quoted with MOVE(), cut() and exact(), never retyped).

   Table B: "1.lichen build from fungui and plants 2.look at it 3. how it
   cleans the air". Line 1 is a fact and line 3 is a topic; only "look at it"
   is something a player does. The builder turned each into a stage and says
   so on the page.

   What each answer changed:
   - plants ("A fungus and … plants?"): the green partner is named in the
     picture. Line 1 stays as written and is defended: where green algae are
     counted among the plants it is right for about nine lichens in ten.
   - wrong ("Nothing can go wrong in this trainer"): the author named a wrong
     idea a player can really have — one plant, growing from soil. It is built
     twice, as a guess before the look inside (stage 1) and as a question
     about water (stage 4). Line 1 gives the first guess away, so that stage
     holds its sheet line back until the player has guessed.
   - gas ("Bad oxygen in, good oxygen out?"): the piece that could not be
     built is built from the answer — two gases, day and night (stage 3).
   - clean ("Cleaning the air — or measuring it?"): the trainer ends on the
     indicator, and the sentence stage is checked against this answer.

   What the answers could not change, and what they opened — the two amber
   cards of this version:
   - day: the answer says the fungus breathes all the time and the green
     cells breathe at night. Drawn as written, nothing goes into the green
     cells by day. Does a living cell stop breathing in the light?
   - lines: line 3, the one sentence and Table A still say "clean". An answer
     is not a new line of the sheet; only the author can rewrite those.
   ========================================================================== */
(() => {
const A = SHEET.A, B = SHEET.B, LN = SHEET.lines;
const M_PLANTS = MOVE('plants'), M_WRONG = MOVE('wrong'), M_GAS = MOVE('gas'), M_CLEAN = MOVE('clean');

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

/* stage 1: one lichen, and what it is built from. It can be opened only after the guess. */
function closeScene() {
  const x = S.x;
  let g = wall(640, 340);
  const body = `<circle cx="210" cy="176" r="74" fill="transparent"/>` + leafy(210, 176, 'ok');
  g += x.idea && !x.inside ? hot('open', body, '', 'the lichen') : body;
  if (x.inside) {
    g += `<line x1="262" y1="150" x2="398" y2="150" stroke="#7D9E78" stroke-width="2" stroke-dasharray="4 4"/>
      <g class="${FX && FX.t === 'open' ? 'popin' : ''}"><circle cx="492" cy="170" r="104" fill="#FBF7EC" stroke="#7D9E78" stroke-width="3"/>
      <clipPath id="lens"><circle cx="492" cy="170" r="101"/></clipPath><g clip-path="url(#lens)">`;
    [96, 128, 162, 196, 228, 256].forEach((y, i) => {
      g += `<path d="M380 ${y} q 28 ${i % 2 ? 14 : -14} 56 0 t 56 0 t 56 0 t 56 0" fill="none" stroke="#D2BE93" stroke-width="5" stroke-linecap="round"/>`;
    });
    [[430, 112], [462, 142], [494, 112], [526, 144], [556, 114], [446, 176], [512, 178], [478, 148]].forEach(([a, b]) => {
      g += `<circle cx="${a}" cy="${b}" r="11" fill="#5FAE3C" stroke="#3F8F3A" stroke-width="2"/>`;
    });
    g += `</g></g>
      <text class="lab" x="492" y="50" text-anchor="middle">INSIDE THE LICHEN</text>
      <text class="lab" x="492" y="300" text-anchor="middle">threads = fungus · green = alga</text>`;
  }
  return svgWrap(640, 340, g, x.inside
    ? 'A lichen on a stone wall, and a look inside it: pale threads of fungus with round green cells of an alga between them.'
    : 'A lichen growing on a stone wall.');
}

/* stages 2 and 4: the wall with three kinds of lichen on it. r = runs of dirty air so far */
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

/* stage 3: the two gases, by day and by night. Drawn from the author's answer and from
   nothing else: what the answer does not say is not in the picture. */
const O2 = '#2F6FDE', CO2 = '#6B7280', SUGAR = '#B07A2A';
function arrow(x1, y1, x2, y2, col) {
  const a = Math.atan2(y2 - y1, x2 - x1), h = 13, w = 7;
  const bx = x2 - h * Math.cos(a), by = y2 - h * Math.sin(a);
  const p = s => `${(bx - s * w * Math.sin(a)).toFixed(1)},${(by + s * w * Math.cos(a)).toFixed(1)}`;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".9"/>
    <line x1="${x1}" y1="${y1}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${col}" stroke-width="4" stroke-linecap="round"/>
    <polygon points="${x2},${y2} ${p(1)} ${p(-1)}" fill="${col}"/>`;
}
/* a gas name in a small white pill; the 2 is set low by hand, so it does not depend on the font */
function gasTag(kind, x, y) {
  const col = kind === 'o2' ? O2 : CO2;
  return `<rect x="${x - 23}" y="${y - 15}" width="46" height="24" rx="12" fill="#fff" stroke="${col}" stroke-width="2"/>
    <text x="${x}" y="${y + 2}" text-anchor="middle" font-size="14" font-weight="800" fill="${col}" style="font-family:var(--ui)">${kind === 'o2' ? 'O' : 'CO'}<tspan dy="4" font-size="10">2</tspan></text>`;
}
function gasScene(mode) {
  const day = mode === 'day', night = mode === 'night';
  const sky = day ? '#DDF0FF' : night ? '#1F2A44' : '#EEF2F6';
  let g = `<rect width="640" height="120" fill="${sky}"/>`;
  if (day) {
    g += `<circle cx="56" cy="48" r="22" fill="#F6C445"/>`;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      g += `<line x1="${(56 + 29 * Math.cos(a)).toFixed(1)}" y1="${(48 + 29 * Math.sin(a)).toFixed(1)}" x2="${(56 + 38 * Math.cos(a)).toFixed(1)}" y2="${(48 + 38 * Math.sin(a)).toFixed(1)}" stroke="#F6C445" stroke-width="4" stroke-linecap="round"/>`;
    }
  } else if (night) {
    g += `<circle cx="56" cy="48" r="20" fill="#F4F1DE"/><circle cx="66" cy="41" r="17" fill="${sky}"/>`;
    [[296, 100], [300, 20], [344, 78], [452, 96], [566, 70], [604, 96], [96, 100], [212, 84]].forEach(([a, b]) => { g += `<circle cx="${a}" cy="${b}" r="1.8" fill="#fff" opacity=".8"/>`; });
  }
  g += `<text class="lab${night ? ' light' : ''}" x="624" y="24" text-anchor="end">THE AIR</text>`;
  /* the lichen, cut open */
  g += `<rect y="120" width="640" height="190" fill="#FBF7EC"/><path d="M0 120 H640" stroke="#7D9E78" stroke-width="5"/>`;
  [170, 216, 262].forEach((y, i) => {
    g += `<path d="M-20 ${y} q 20 ${i % 2 ? 11 : -11} 40 0 ${'t 40 0 '.repeat(17)}" fill="none" stroke="#DCCBA4" stroke-width="6" stroke-linecap="round"/>`;
  });
  g += `<rect x="364" y="191" width="136" height="30" rx="15" fill="#E9DAB6" stroke="#B49A6A" stroke-width="2"/>`;
  [[190, 206, 30], [138, 236, 14], [246, 236, 15]].forEach(([a, b, r]) => {
    g += `<circle cx="${a}" cy="${b}" r="${r}" fill="#5FAE3C" stroke="#3F8F3A" stroke-width="2"/>`;
  });
  g += `<text class="lab" x="624" y="142" text-anchor="end">INSIDE THE LICHEN</text>
    <text class="lab" x="190" y="298" text-anchor="middle">GREEN CELLS</text>
    <text class="lab" x="432" y="298" text-anchor="middle">FUNGUS THREAD</text>`;
  if (mode) {
    let f = '';
    if (day) {
      f += `<line x1="74" y1="70" x2="156" y2="192" stroke="#E0A800" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/>
        <text class="lab" x="18" y="108" style="fill:#9A7300">LIGHT</text>`;
      f += arrow(130, 54, 172, 178, CO2) + gasTag('co2', 122, 30);
      f += arrow(208, 178, 250, 54, O2) + gasTag('o2', 258, 30);
      f += arrow(228, 206, 360, 206, SUGAR) +
        `<rect x="262" y="176" width="64" height="22" rx="11" fill="#fff" stroke="${SUGAR}" stroke-width="2"/>
         <text x="294" y="191" text-anchor="middle" font-size="11" font-weight="800" fill="${SUGAR}" style="font-family:var(--ui);letter-spacing:.06em">SUGAR</text>`;
    } else {
      f += arrow(130, 54, 172, 178, O2) + gasTag('o2', 122, 30);
      f += arrow(208, 178, 250, 54, CO2) + gasTag('co2', 258, 30);
    }
    f += arrow(378, 54, 412, 188, O2) + gasTag('o2', 370, 30);
    f += arrow(452, 188, 486, 54, CO2) + gasTag('co2', 494, 30);
    g += `<g class="${FX && FX.t === 'gas' ? 'fadein' : ''}">${f}</g>`;
  } else {
    g += `<text class="lab" x="320" y="66" text-anchor="middle">DAY OR NIGHT?</text>`;
  }
  return svgWrap(640, 310, g, day
    ? 'By day. Green cells: light and carbon dioxide go in, oxygen comes out, sugar passes to the fungus thread. Fungus thread: oxygen goes in, carbon dioxide comes out.'
    : night ? 'By night. Green cells: oxygen goes in, carbon dioxide comes out. Fungus thread: oxygen goes in, carbon dioxide comes out.'
    : 'The inside of a lichen under the open air: green cells and a fungus thread. No arrows yet.');
}

const RUN_SAY = [
  'Clean air so far. All three lichens are alive.',
  'The lichen takes the dirt in the same way it takes in water: over its whole surface. The bushy one is turning brown.',
  'The bushy lichen is dead. The leafy one is turning brown.',
  'The leafy lichen is dead as well. Only the crust is left.',
  'The crust hangs on, sick. And the air? As dirty as before.',
];
const pick = (act, k, cur, label) =>
  `<button type="button" class="opt ${cur === k ? 'on' : ''}" data-act="${act}" data-k="${k}" ${cur ? 'disabled' : ''}>${label}</button>`;

boot({
  fresh: () => ({ idea: null, inside: false, looked: {}, last: null, gas: null, day: false, night: false, water: null, runs: 0, cmp: null }),
  sheetSeams: [],
  pieceTags: { 1: 'corrected by the author · see stage 3' },
  replaced: {
    wrong: 'The trainer now builds the mistake the author named after the first version: stages 1 and 4.',
    sentence: 'The trainer is now checked against the author’s answer to the last card: stage 5.',
  },

  stages: [
    {
      key: 'built', label: 'What it is', title: 'What a lichen is built from',
      src: 'Table B · what the player does · line 1', line: LN[0],
      showLine: () => !!S.x.idea,
      held: 'The sheet’s line for this stage comes back after your guess: it gives the answer away.',
      note: 'This stage begins with a <b>guess</b>. The author planned it after playing the first version. Guess before you look.',
      done: () => S.x.inside,
      html() {
        const x = S.x;
        let out = `<div class="opts"><span class="lead" style="margin:0 6px 0 0">Before you look inside: what is a lichen?</span>
            ${pick('idea', 'one', x.idea, 'One plant')}${pick('idea', 'two', x.idea, 'Two living things, living as one')}</div>` + closeScene();
        if (!x.idea) return out + `<div class="cap">Choose first. Then you can look inside.</div>`;
        if (!x.inside) return out + `<div class="cap">Now tap the lichen on the wall and look inside.</div>`;
        out += x.idea === 'one'
          ? `<div class="cap bad"><b>Not one plant.</b> Pale threads, and round green cells caught between them: two living things. The threads are the fungus.</div>`
          : `<div class="cap good"><b>Yes, two.</b> Pale threads, and round green cells caught between them. The threads are the fungus.</div>`;
        return out +
          guess(`Line 1 is a fact, not a move. The builder turned it into something to do: guess, then tap the lichen and look inside.
            The line is held back until the guess is made, because it tells the player the answer.`) +
          settled('wrong') + settled('plants');
      },
      on(act, el) {
        const x = S.x;
        if (act === 'idea' && !x.idea) x.idea = el.dataset.k;
        else if (act === 'open' && x.idea && !x.inside) { x.inside = true; FX = { t: 'open' }; }
        else return false;
      },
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
            The builder put three kinds of lichen on the wall. You will need to tell them apart in stage 4.`);
      },
      on(act, el) {
        if (act !== 'lichen') return false;
        S.x.looked[el.dataset.k] = true; S.x.last = el.dataset.k;
      },
    },
    {
      key: 'gas', label: 'The gases', title: 'What a lichen does with the air: the gases',
      src: 'Table B · what the player does · line 3', line: LN[2],
      note: 'Line 3 is a topic, not a move: it asks <i>how</i>. Two lines on the sheet say how. This stage takes the first of them — the one the first version <b>could not build</b>.',
      done: () => S.x.day && S.x.night,
      html() {
        const x = S.x, both = x.day && x.night;
        const say = !x.gas ? 'Press <b>Day</b>, then <b>Night</b>. Watch which arrows change, and which do not.'
          : x.gas === 'day'
            ? `In the light: ${iq(cut(M_GAS, 'Green cells absorb', 'photosynthesis.'))} And the sugar is shared: ${iq(exact(M_PLANTS, 'Both the algae and the fungus feed on these sugars'))}.`
            : `In the dark: ${iq(cut(M_GAS, 'at night, without light', 'release CO₂.'))} The arrows of the fungus did not change: ${iq(exact(M_GAS, 'the fungus breathes all the time'))}.`;
        return `<p class="lead">The first of the two lines, as it stood in the first version:</p>
          ${sqOld(PIECE(1), 'Pieces found · first version')}
          <p class="lead">The first version could not build it. The author’s answer made it buildable: here is the inside of a lichen under the open air.</p>
          ${gasScene(x.gas)}
          <div class="key"><span><i style="background:${O2}"></i>oxygen</span><span><i style="background:${CO2}"></i>carbon dioxide</span><span><i style="background:${SUGAR}"></i>sugar</span></div>
          <div class="scenebtns">
            <button type="button" class="opt ${x.gas === 'day' ? 'on' : ''}" data-act="gas" data-k="day">☀️ Day</button>
            <button type="button" class="opt ${x.gas === 'night' ? 'on' : ''}" data-act="gas" data-k="night">🌙 Night</button>
            <span class="meter">Seen: <b>${(x.day ? 1 : 0) + (x.night ? 1 : 0)} / 2</b></span>
          </div>
          <div class="cap">${say}</div>
          ${both ? settled('gas') + seam('day') : ''}`;
      },
      on(act, el) {
        if (act !== 'gas') return false;
        const k = el.dataset.k === 'night' ? 'night' : 'day';
        S.x.gas = k; S.x[k] = true; FX = { t: 'gas' };
      },
    },
    {
      key: 'dirt', label: 'The dirt', title: 'What a lichen does with the air: the dirt',
      src: 'Table B · what the player does · line 3', line: LN[2],
      note: 'The second line that says <i>how</i>. The first version could build this one already. The author’s answers changed how it begins and how it ends.',
      done: () => S.x.runs >= 4 && S.x.cmp === 'B',
      html() {
        const x = S.x, r = x.runs;
        let out = `<p class="lead">The second of the two lines:</p>
          ${sq(cut(A.borrowed, 'to clean air', 'side of lichen'), 'Table A · borrowed from')}
          <p class="lead">It can be built as it stands. One question first.</p>
          <div class="opts"><span class="lead" style="margin:0 6px 0 0">This lichen sits on bare stone. Where does it get its water?</span>
            ${pick('water', 'roots', x.water, 'From soil, through roots')}${pick('water', 'skin', x.water, 'From rain and fog, through its whole surface')}</div>`;
        if (!x.water) return out;
        out += (x.water === 'roots'
          ? `<div class="cap bad"><b>No roots, and no soil.</b> This is the other half of the mistake the author planned: ${iq(cut(M_WRONG, 'it does not grow from soil', 'like a plant'))}.`
          : `<div class="cap good"><b>Yes.</b> No roots, and no soil.`) +
          ` How it drinks, from the author’s answer: ${iq(cut(M_GAS, 'Absorbs moisture', 'like a sponge.'))}</div>
          <p class="lead">A body that drinks with its whole surface cannot keep anything out. Send dirty air past the wall and watch what the lichen does with it.</p>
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
          out += settled('clean') +
            `<p class="lead">So what is a wall like this good for? These are two walls in two different places.</p>
             ${twoWalls()}
             <div class="opts"><span class="lead" style="margin:0 6px 0 0">Which wall stands in dirty air?</span>
               <button type="button" class="opt ${x.cmp === 'A' ? 'on' : ''}" data-act="cmp" data-k="A">Wall A</button>
               <button type="button" class="opt ${x.cmp === 'B' ? 'on' : ''}" data-act="cmp" data-k="B">Wall B</button></div>` +
            (x.cmp === 'B' ? `<div class="cap good">Yes. Nobody told you anything about the air — you read it off the wall. You have just measured the air with a lichen.</div>` + seam('lines')
              : x.cmp === 'A' ? `<div class="cap bad">Look again. On which wall have the bushy and the leafy lichen gone missing?</div>` : '');
        }
        return out;
      },
      on(act, el) {
        const x = S.x;
        if (act === 'water' && !x.water) x.water = el.dataset.k === 'roots' ? 'roots' : 'skin';
        else if (act === 'run' && x.water && x.runs < 4) { x.runs++; FX = { t: 'run' }; }
        else if (act === 'cmp' && x.runs >= 4) x.cmp = el.dataset.k === 'B' ? 'B' : 'A';
        else return false;
      },
    },
  ],

  /* the four cards of the first version, each with what the author's answer did to it */
  settled: {
    plants: {
      kind: 'fact', stage: 'built', title: 'A fungus and … plants?',
      was: () => `<p>Line 1 says:</p>
        ${sq(LN[0], 'Table B · what the player does · line 1')}
        <p>The first version stopped at the last word. It asked what the green cells can do that the fungus cannot, and where algae sit on the tree of life.</p>`,
      reply: `Built in: the picture now names the green cells, and stage 3 runs what they do. The answer also <b>defends</b> line 1.
        Where green algae are counted among the plants, ${iq(exact(LN[0], 'fungui and plants'))} is right for about nine lichens in ten.
        In the tenth the green partner is a cyanobacterium, and that is a bacterium. One word to tighten: the oxygen comes out of the <b>water</b>; the light gives the energy.`,
      now: 'Built in: stage 1 names the green cells. Line 1 stays as written — the answer defends it.',
    },
    wrong: {
      kind: 'nobuild', stage: 'built', title: 'Nothing can go wrong in this trainer',
      was: () => `<p>Every trainer needs a mistake that a player might really make. The first version had none to build, because the sheet planned this:</p>
        ${sqOld(B.wrong, 'Table B · what they should get wrong · first version')}
        <p>That is the aim of a trainer, not a mistake.</p>`,
      reply: `Now there is a mistake a player can really make, and you have just met it: the guess at the top of this stage is the first half of this answer.
        The second half — ${iq(cut(M_WRONG, 'it does not grow from soil', 'like a plant'))} — is the question that opens stage 4.`,
      now: 'Built in: stage 1 opens with a guess that can go wrong, and stage 4 with a second one.',
    },
    gas: {
      kind: 'fact', stage: 'gas', title: 'Bad oxygen in, good oxygen out?',
      was: () => `<p>The first version could not build this: ${iq(cut(PIECE(1), 'you breath the bad oxygen', 'good oxygen'))}.
        Oxygen is just oxygen — the air holds no bad kind that a lichen could turn into a good kind. The card asked which gas the green cells
        take in and which they give out, and where a lichen with no roots gets its water.</p>`,
      reply: `The switch above is built from the first half of this answer, arrow by arrow. The second half — the water — is the question that opens stage 4.`,
      now: 'Built in: stage 3 is a day-and-night switch for the two gases, and stage 4 opens with the water.',
    },
    clean: {
      kind: 'disagree', stage: 'dirt', title: 'Cleaning the air — or measuring it?',
      was: () => `<p>The sheet begins with measuring and ends with cleaning:</p>
        ${sq(SHEET.purpose, 'What it is for')}
        ${sqOld(B.sentence, 'Table B · the one sentence afterwards · first version')}
        <p>The trainer did what the sheet says: the lichen sucked the poison in and kept it. You saw what that did to the lichen — and the air is as dirty as before,
        because a wall of lichen is very small and the air is very big. The first version asked which of the two it had shown.</p>`,
      reply: `So this trainer no longer tries to show cleaning. It ends on what the wall can tell you — try it below — and the sentence stage is checked against this answer.`,
      now: 'Built in: stage 4 ends on reading the air off a wall, and stage 5 is checked against this answer.',
    },
  },

  seams: {
    day: {
      kind: 'fact', stage: 'gas', title: 'Do the green cells stop breathing by day?',
      body: () => `<p>The answer gives the fungus no break: ${iq(exact(M_GAS, 'the fungus breathes all the time'))}.
        For the green cells it names one time: ${iq(cut(M_GAS, 'at night, without light', 'like all living things'))}.
        It does not say what they do about breathing by day.</p>
        <p>The builder drew exactly that. Press <b>Day</b> again and look at the green cells: carbon dioxide goes in, oxygen comes out, and <b>no oxygen goes in</b>.</p>`,
      ask: 'Is the day picture complete? Does a living cell stop breathing when the light comes on? Say what you would add to it, or why it is right as it is.',
    },
    lines: {
      kind: 'disagree', stage: 'dirt', title: 'The sheet still says “cleans”',
      body: () => `<p>The author’s answer says: ${iq(cut(M_CLEAN, 'It doesn', 'clean the air'))}. The trainer now follows that answer. But the sheet still says the opposite, in three places:</p>
        ${sq(LN[2], 'Table B · what the player does · line 3')}
        ${sq(B.sentence, 'Table B · the one sentence afterwards')}
        <p>and Table A opens with ${iq(exact(A.borrowed, 'to clean air'))}.</p>
        <p>The builder may change the trainer, but not these lines: an answer to a card is not a new line of the sheet, and a sheet is rewritten only by its author.</p>`,
      ask: 'If this is your station: write line 3 and the one sentence again, so that they say what the trainer now shows. Use your own words, and keep the sentence to one sentence.',
    },
  },

  sentence: M_CLEAN,
  sentenceNote: `The author did not hand in a new sentence as such: this is the answer to the last card of the first version.
    The builder checks the trainer against it, because it says what the old sentence could not. The amber card in stage 4 asks the author for a sentence of their own.`,
  cover: [
    { t: cut(M_CLEAN, 'A wall with lichens', 'natural indicator.'), shown: 'yes', why: 'Stage 4: the lichens took the dirt in and the air stayed as dirty — no filter. Then you read the air off two walls.' },
    { t: cut(M_CLEAN, 'It doesn', 'the air,'), shown: 'yes', why: 'Stage 4: four runs of dirty air, and the dirt in the air never changed.' },
    { t: cut(M_CLEAN, 'but it tells', 'like.'), shown: 'yes', why: 'Stage 4: you told which wall stands in dirty air by the lichens that were missing.' },
  ],
  coverNote: 'Every part of this answer can be pointed at in stage 4. The sentence of the first version ended at cleaning the air, and that half could not be shown.',

  fits: [
    `${iq(exact(B.actions, 'look at it'))} is a real move, and the right one: the whole invention is about looking at a wall.`,
    `${iq(cut(A.borrowed, 'suck poison substances', 'side of lichen'))} — true, and it is the key to the invention.`,
    `The chosen piece names what the green cells really use: ${iq(exact(TICKED(), 'carbon dioxide,sunlight and water'))}. The author’s answer adds what they make of it: ${iq(exact(M_PLANTS, 'sugars'))}, with oxygen on the side.`,
    `The first line of the sheet was right from the start: ${iq(exact(SHEET.purpose, 'It measures air pollution'))}. The author’s last answer comes back to it.`,
    'Since the first version there is a mistake a player can really make. It is built twice: stage 1 and stage 4.',
    'Lichen as winter food for animals is true as well.',
  ],
  pieceUse: [
    { use: 'no', note: 'It does not say which climate or which place, so the builder could not use it.' },
    { use: 'yes', note: 'Corrected by the author after the first version. Stage 3 builds the corrected piece: two gases, day and night.' },
    { use: 'yes', note: 'Chosen as the station, in neither table — and now in the trainer: it is the day half of stage 3.' },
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

  exportExtra: () => {
    const x = S.x;
    return ['', 'MY GUESSES',
      ` - What is a lichen? — ${x.idea === 'one' ? 'one plant (the mistake the author planned)' : x.idea === 'two' ? 'two living things' : 'no guess yet'}`,
      ` - Where does it get its water? — ${x.water === 'roots' ? 'from soil, through roots (the mistake the author planned)' : x.water === 'skin' ? 'from rain and fog, through its whole surface' : 'no guess yet'}`];
  },
});
})();
