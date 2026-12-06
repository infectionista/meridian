/* ==========================================================================
   U6.S6 — The 1859 Rabbit Escape.

   Table B has three lines, and none of them is a move: each says what
   happened (Austin let them out; the population exploded; a virus escaped).
   The builder gave every stage one move of its own and says so on the page.
   A fourth stage plays the two what-ifs of the sheet: Take it away (Table A)
   and the wrong guess the sheet plans for the player (Table B).

   Where the sheet does not hold together — the seven amber cards:
   - moves    (stage 1) "What the learner does" names no learner. Build a
              Station asks for actions "a finger can do".
   - accident (stage 1) Line 1 says "by accident"; the chosen piece and the
              purpose say "for hunting".
   - sea      (stage 2) Rabbits "spread ... throughout countries around
              Australia", "and New Zealand". There is sea all round Australia.
   - restore  (stage 3) "restoring all food and supply": one rabbit in ten is
              left, and line 2 has not gone away — the years button still works.
   - away     (stage 4) Take it away removes the virus, not the chosen piece,
              and gives the answer the assignment warns about ("it all
              collapses"). The world it describes is stage 2 again.
   - local    (stage 4) The planned wrong guess is there, but not what the
              player sees after making it. With no release there are no "local
              rabbits" on this sheet, and no predator anywhere on it.
   - missing  (sentence) The sentence fits almost any trainer. The assignment
              asked of this invention: which piece was missing?

   Every card has a typed start (`clue`): the first words of the answer the
   builder expects, so that the author does not face an empty box (asked for by
   Oksana on 6 Dec 2026). Each start says which way the answer goes and stops
   before the part the author has to find or decide.

   Facts behind the cards, checked on 6 Dec 2026: Thomas Austin had 24 rabbits
   shipped from England and released them on his estate in Victoria in 1859, to
   hunt them. Rabbits crossed into New South Wales in 1880 and reached Western
   Australia in 1894. New Zealand's rabbits were brought there by ship, from
   the 1830s on. A rabbit virus on trial in a quarantine station on Wardang
   Island, off South Australia, got out in 1995 and killed up to 90-95% of the
   rabbits in dry country; the rabbits have been growing resistant since. An
   earlier virus (myxoma) was released on purpose in 1950.
   ========================================================================== */
(() => {
const A = SHEET.A, B = SHEET.B, LN = SHEET.lines;
/* buildastation.html, INVENTIONS → rabbits: the question the assignment puts to this invention */
const ASKED = 'This is the one that went wrong. Which piece was missing?';

/* ---------------- stage 1: the pen and its gate ---------------- */

const HOME = [], AWAY = [[362, 84], [404, 62], [452, 104], [512, 66], [574, 98], [614, 150], [352, 150], [410, 128], [470, 160], [534, 132], [596, 196], [366, 204],
  [428, 186], [490, 214], [552, 180], [610, 244], [346, 256], [400, 238], [462, 262], [524, 246], [584, 276], [330, 196], [444, 60], [560, 232]];
for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) HOME.push([80 + c * 35, 106 + r * 36]);

function penScene() {
  const x = S.x, F = '#8A6A45';
  let g = `<rect width="640" height="300" fill="#DCE8BE"/>`;
  [[372, 110], [486, 48], [600, 130], [446, 226], [566, 262], [322, 280], [626, 214], [520, 168]].forEach(([a, b]) => {
    g += `<path d="M${a} ${b} l -5 -9 M${a} ${b} l 0 -11 M${a} ${b} l 5 -9" stroke="#B4CA8C" stroke-width="2.5" stroke-linecap="round"/>`;
  });
  g += `<rect x="52" y="78" width="238" height="164" rx="6" fill="#EADFC2"/>
    <path d="M52 78 H290 M52 78 V242 M52 242 H290 M290 78 V136 M290 184 V242" stroke="${F}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
  [[52, 78], [171, 78], [290, 78], [52, 242], [171, 242], [290, 242], [52, 160], [290, 136], [290, 184]].forEach(([a, b]) => {
    g += `<circle cx="${a}" cy="${b}" r="5" fill="${F}"/>`;
  });
  g += `<text class="lab" x="56" y="64">AUSTIN’S RABBITS · 24</text>`;
  if (x.out) {
    g += `<path d="M290 136 L336 112" stroke="${F}" stroke-width="6" stroke-linecap="round"/>`;
  } else {
    g += hot('gate', `<rect x="268" y="122" width="46" height="76" fill="transparent"/>
      <path d="M290 136 V184" stroke="${F}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="290" cy="160" r="19" fill="none" stroke="#7733FF" stroke-width="2" stroke-dasharray="4 4"/>
      <circle cx="290" cy="160" r="4.5" fill="#fff" stroke="${F}" stroke-width="2"/>`, '', 'the gate of the pen');
  }
  HOME.forEach(([hx, hy], i) => {
    if (!x.out) { g += em('🐇', hx, hy, 23); return; }
    const [ax, ay] = AWAY[i];
    g += `<g class="${FX && FX.t === 'out' ? 'walkin' : ''}" style="--fx:${hx - ax}px;--fy:${hy - ay}px;animation-delay:${(i % 6) * .07}s">` +
      em('🐇', ax, ay, 22, `transform="translate(${2 * ax} 0) scale(-1 1)"`) + `</g>`;
  });
  return svgWrap(640, 300, g, x.out
    ? 'An empty pen with its gate open. Twenty-four rabbits are running across the field.'
    : 'A fenced pen with twenty-four rabbits in it. The gate is shut, but the latch is off.');
}

/* ---------------- stages 2 to 4: the map ---------------- */

const AUS = [[88, 150], [110, 118], [150, 96], [178, 74], [205, 62], [222, 74], [240, 56], [268, 44], [292, 52], [300, 74], [318, 96], [338, 92], [350, 62], [362, 34],
  [374, 60], [386, 96], [410, 128], [438, 160], [458, 196], [462, 226], [450, 256], [436, 282], [414, 300], [386, 306], [362, 296], [340, 300], [326, 280], [310, 270],
  [290, 264], [262, 250], [220, 256], [180, 270], [150, 286], [120, 292], [98, 280], [92, 250], [84, 210], [78, 178]];
const AUS_D = 'M' + AUS.map(p => p.join(' ')).join(' L') + ' Z';
const START = [374, 294];   /* where the 24 begin: the south-east corner */
function onLand(px, py) {
  let inside = false;
  for (let i = 0, j = AUS.length - 1; i < AUS.length; j = i++) {
    const [xi, yi] = AUS[i], [xj, yj] = AUS[j];
    if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/* Each dot stands for a great many rabbits. The dots are fixed, so the picture is the same for
   everyone, and they are sorted by how far they are from the start. The far north stays empty. */
const DOTS = (() => {
  const out = []; let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let guard = 0;
  while (out.length < 180 && guard++ < 20000) {
    const px = 74 + rnd() * 392, py = 140 + rnd() * 168;
    if ([[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]].every(([a, b]) => onLand(px + a, py + b)) &&
        out.every(([qx, qy]) => Math.hypot(qx - px, qy - py) > 9)) {
      out.push([+px.toFixed(1), +py.toFixed(1), Math.hypot(px - START[0], py - START[1])]);
    }
  }
  return out.sort((a, b) => a[2] - b[2]);
})();
const REACH = [0, 62, 158, 9999];   /* how far the rabbits have got after 0, 20, 40, 60 years */
const FOOD = [100, 85, 50, 15];
const FOOD_WORD = { 100: 'all of it', 85: 'most of it', 50: 'about half', 15: 'very little' };

/* o.show(i, d) → is dot i on the map; o.gone(i, d) → it is fading out right now;
   o.lab: 'tap' | 'open' | 'quiet' | undefined; o.sea: the rabbits were sent on and stopped */
function mapScene(o, label) {
  const land = o.food >= 85 ? '#CFE0A8' : o.food >= 50 ? '#DDDDA8' : '#E9D8A8';
  const coast = `stroke="#A8996B" stroke-width="2.5" stroke-linejoin="round"`;
  let g = `<rect width="640" height="360" fill="#D6EAF5"/>
    <path d="${AUS_D}" fill="${land}" ${coast}/>
    <path d="M392 322 L416 322 L407 344 L396 340 Z" fill="${land}" ${coast}/>
    <path d="M596 262 L612 274 L606 296 L594 300 L590 284 Z M586 302 L598 312 L584 344 L568 336 L574 318 Z" fill="#CFE0A8" ${coast}/>
    <text class="lab" x="630" y="356" text-anchor="end">NEW ZEALAND</text>
    <text class="lab" x="246" y="122" text-anchor="middle" style="fill:#9A8C5E;letter-spacing:.3em">AUSTRALIA</text>
    <path d="M384 300 L352 326" stroke="#5B6B85" stroke-width="1.5"/><text class="lab" x="348" y="336" text-anchor="end">VICTORIA</text>
    <path d="M446 244 L478 232" stroke="#5B6B85" stroke-width="1.5"/><text class="lab" x="482" y="230">NEW SOUTH WALES</text>`;
  DOTS.forEach(([px, py, d], i) => {
    if (o.show(i, d)) g += `<circle class="rdot ${o.fresh && o.fresh(i, d) ? 'fadein' : ''}" cx="${px}" cy="${py}" r="3.1"/>`;
    else if (o.gone && o.gone(i, d)) g += `<circle class="rdot fadeout" cx="${px}" cy="${py}" r="3.1"/>`;
  });
  if (!o.empty) {
    g += `<path d="M${START[0]} ${START[1]} v-17" stroke="#3B2A1A" stroke-width="2"/><path d="M${START[0]} ${START[1] - 17} l 12 4 l -12 4 z" fill="#D64545"/>
      <text x="${START[0] + 16}" y="${START[1] - 9}" font-size="12" font-weight="800" fill="#3B2A1A" style="font-family:var(--ui);paint-order:stroke;stroke:#fff;stroke-width:3px">1859</text>`;
  }
  if (o.sea) {
    g += `<path d="M468 256 L584 296" stroke="#D64545" stroke-width="2" stroke-dasharray="5 6" fill="none"/>
      <path d="M461 250 l 12 12 M473 250 l -12 12" stroke="#D64545" stroke-width="3.5" stroke-linecap="round"/>
      <text x="530" y="264" text-anchor="middle" font-size="12" font-weight="800" fill="#B23A3A" style="font-family:var(--ui);paint-order:stroke;stroke:#D6EAF5;stroke-width:4px">2,000 km of sea</text>`;
  }
  if (o.lab) {
    const LX = 244, LY = 290;
    const house = `<ellipse cx="${LX}" cy="${LY + 7}" rx="13" ry="8" fill="#E9D8A8" ${coast}/>
      <rect x="${LX - 7}" y="${LY - 7}" width="14" height="11" fill="#fff" stroke="#3B4A63" stroke-width="2"/>
      <path d="M${LX - 10} ${LY - 6} L${LX} ${LY - 14} L${LX + 10} ${LY - 6}" fill="none" stroke="#3B4A63" stroke-width="2" stroke-linejoin="round"/>
      ${o.lab === 'open' ? `<circle cx="${LX}" cy="${LY - 1}" r="3" fill="#D64545"/>` : ''}`;
    g += o.lab === 'tap'
      ? hot('lab', `<circle cx="${LX}" cy="${LY}" r="22" fill="transparent"/>` + house +
          `<circle cx="${LX}" cy="${LY}" r="21" fill="none" stroke="#7733FF" stroke-width="2" stroke-dasharray="4 4"/>`, '', 'the laboratory on the island')
      : house;
    g += `<text class="lab" x="${LX}" y="${LY + 32}" text-anchor="middle">${o.lab === 'idle' ? 'LAB ?' : 'LAB'}</text>`;
    if (o.germs) {
      [[206, 254], [238, 250], [270, 250], [300, 262], [330, 276], [176, 266]].forEach(([tx, ty], i) => {
        g += `<circle class="germ go" cx="${LX}" cy="${LY - 1}" r="4" style="--dx:${tx - LX}px;--dy:${ty - LY + 1}px;animation-delay:${i * .08}s"/>`;
      });
    }
  }
  return svgWrap(640, 360, g, label);
}
function bars(rabbits, rabbitWord, food) {
  return `<div class="bars">
    <div class="bar"><span class="bl">Rabbits</span><span class="bt"><i style="width:${rabbits}%;background:#8A5A33"></i></span><span class="bv">${rabbitWord}</span></div>
    <div class="bar"><span class="bl">Food</span><span class="bt"><i style="width:${food}%;background:#5B9E22"></i></span><span class="bv">${FOOD_WORD[food]}</span></div>
  </div>`;
}
const KEY = `<div class="key"><span><i style="background:#7A5230"></i>one dot = a great many rabbits</span></div>`;

/* the country after the virus: one dot in ten, then half, then all of them again */
const LEFT = [i => i % 10 === 0, i => i % 2 === 0, () => true];
const AFTER_FOOD = [100, 50, 15];
const AFTER_RAB = [[10, 'one in ten left'], [55, 'many again'], [100, 'as many as before']];

const BOOM_SAY = [
  () => `1859. Twenty-four rabbits in the south-east corner — in ${iq(exact(PIECE(2), 'Victoria'))}, where the sheet has them first.`,
  () => `Twenty years on. Victoria is full of rabbits, and the first of them are at the edge of ${iq(exact(PIECE(2), 'New South Whales'))}.`,
  () => `Forty years on. They are far beyond it, and half the food is gone.`,
  () => `Sixty years on. Rabbits from coast to coast, ${iq(cut(LN[1], 'eating crops', 'food supply'))}.`,
];

boot({
  fresh: () => ({ out: false, level: 0, tried: false, virus: false, after: 0, wi: null, seenV: false, seenR: false, guess: null }),
  sheetSeams: [],

  stages: [
    {
      key: 'out', label: 'Out', title: 'The rabbits get out',
      src: 'Table B · what the player does · line 1', line: LN[0],
      note: 'Line 1 tells what Austin did. It does not say what <b>you</b> do — so the builder had to find you a move.',
      done: () => S.x.out,
      html() {
        const x = S.x;
        return penScene() + (x.out
          ? `<div class="cap good">The gate swings open, and twenty-four rabbits are out.</div>`
          : `<div class="cap">The latch is off. Tap the gate.</div>`) +
          guess(`Line 1 is not a move: it is what happened. The builder gave you a gate to tap, and built it the way the line has it —
            ${iq(exact(LN[0], 'by accident'))}: nobody decides anything, the latch was simply off.`) +
          (x.out ? seam('moves') + seam('accident') : '');
      },
      on(act) {
        if (act === 'gate' && !S.x.out) { S.x.out = true; FX = { t: 'out' }; } else return false;
      },
    },
    {
      key: 'boom', label: 'The explosion', title: 'The population explodes',
      src: 'Table B · what the player does · line 2', line: LN[1],
      note: 'Line 2 is not a move either: a population explodes by itself. The one thing a player can do about it is <b>let time pass</b>.',
      done: () => S.x.level >= 3 && S.x.tried,
      html() {
        const x = S.x, L = x.level;
        const moved = FX && FX.t === 'years';
        let out = mapScene({
          food: FOOD[L], sea: x.tried,
          show: (i, d) => d <= REACH[L],
          fresh: (i, d) => moved && d > REACH[L - 1],
        }, `A map of Australia with New Zealand far to the east. ${L === 0 ? 'A flag marks where the 24 rabbits start.' : 'Dots show how far the rabbits have spread.'}`) +
          KEY + bars([2, 30, 65, 100][L], ['24', 'many', 'very many', 'everywhere'][L], FOOD[L]) +
          `<div class="scenebtns">
            <button type="button" class="act" data-act="years" ${L >= 3 ? 'disabled' : ''}>Let twenty years pass</button>
            ${L >= 3 ? `<button type="button" class="act alt" data-act="on" ${x.tried ? 'disabled' : ''}>Let them spread on, to the countries around</button>` : ''}
          </div>
          <div class="cap ${L >= 2 ? 'bad' : ''}">${x.tried ? 'They do not go. The rabbits reach the beach, and stop.' : BOOM_SAY[L]()}</div>`;
        if (L >= 1) {
          out += guess(`The sheet has two numbers, 24 and 90%. How fast the rabbits went and how much they ate is not on it.
            The builder took the pace from the real rabbits; the bars are the builder’s own.`);
        }
        if (L >= 3 && !x.tried) {
          out += `<p class="lead">Australia is full. But the sheet does not stop there:</p>${sq(PIECE(1), 'Pieces found')}<p class="lead">Press the second button and send them on.</p>`;
        }
        if (x.tried) out += seam('sea');
        return out;
      },
      on(act) {
        const x = S.x;
        if (act === 'years' && x.level < 3) { x.level++; FX = { t: 'years' }; }
        else if (act === 'on' && x.level >= 3 && !x.tried) x.tried = true;
        else return false;
      },
    },
    {
      key: 'virus', label: 'The virus', title: 'A virus escapes',
      src: 'Table B · what the player does · line 3', line: LN[2],
      note: 'Line 3 is the third thing that happens by itself. The builder made the laboratory the move — and then left one button from stage 2 on the page.',
      done: () => S.x.virus && S.x.after >= 1,
      html() {
        const x = S.x, n = x.after;
        const hit = FX && FX.t === 'virus', grew = FX && FX.t === 'after';
        let out = `<p class="lead">One piece on the sheet says where the virus comes from:</p>${sq(PIECE(3), 'Pieces found')}`;
        if (!x.virus) {
          return out + mapScene({ food: 15, lab: 'tap', show: () => true },
              'The map of Australia, covered in rabbit dots. South of the coast lies a small island with a laboratory on it.') +
            KEY + bars(100, 'everywhere', 15) +
            `<div class="cap">Rabbits everywhere, and very little food. Now look south of the coast: a small island, with a laboratory on it. Tap the laboratory.</div>` +
            guess(`A virus that escapes is not a move. The builder made the laboratory door the thing you tap.`);
        }
        out += mapScene({
            food: AFTER_FOOD[n], lab: 'open', germs: hit,
            show: i => LEFT[n](i),
            gone: i => hit && !LEFT[0](i),
            fresh: i => grew && !LEFT[n - 1](i),
          }, `The map of Australia after the virus. ${n === 0 ? 'Nine rabbit dots in ten are gone.' : 'The rabbit dots are filling the country again.'}`) +
          KEY + bars(AFTER_RAB[n][0], AFTER_RAB[n][1], AFTER_FOOD[n]) +
          `<div class="scenebtns"><button type="button" class="act" data-act="after" ${n >= 2 ? 'disabled' : ''}>Let twenty years pass</button></div>`;
        out += n === 0
          ? `<div class="cap good">The virus is out. ${iq(exact(LN[2], '90% of the population was killed'))}: nine dots in ten are gone.
              And the food is back — all of it, as the line says: ${iq(exact(LN[2], 'restoring all food and supply'))}.</div>`
          : n === 1
            ? `<div class="cap bad">Twenty years on. The rabbits that lived have had young, and those have had young. Half the food is gone again.</div>`
            : `<div class="cap bad">Forty years on. As many rabbits as before the virus, and as little food.</div>`;
        out += guess(`Line 3 ends the story at the moment the food comes back. Line 2 does not say that rabbits ever stop, so the builder left its button here.`);
        if (n >= 1) out += seam('restore');
        return out;
      },
      on(act) {
        const x = S.x;
        if (act === 'lab' && !x.virus) { x.virus = true; FX = { t: 'virus' }; }
        else if (act === 'after' && x.virus && x.after < 2) { x.after++; FX = { t: 'after' }; }
        else return false;
      },
    },
    {
      key: 'whatif', label: 'What if?', title: 'Two what-ifs',
      note: 'The sheet asks “what if?” twice, in two different boxes. The builder built both. Try each one.',
      done: () => S.x.seenV && S.x.seenR && !!S.x.guess,
      html() {
        const x = S.x;
        let out = `<div class="opts"><span class="lead" style="margin:0 6px 0 0">What if …</span>
            <button type="button" class="opt ${x.wi === 'virus' ? 'on' : ''}" data-act="wi" data-k="virus">… there had been no virus?</button>
            <button type="button" class="opt ${x.wi === 'release' ? 'on' : ''}" data-act="wi" data-k="release">… the rabbits had never got out?</button></div>`;
        if (!x.wi) return out + `<div class="cap">Choose one. You will need both to go on.</div>`;
        if (x.wi === 'virus') {
          out += sq(A.away, 'Table A · take it away') +
            mapScene({ food: 15, show: () => true }, 'The map of Australia, covered in rabbit dots. There is no laboratory.') +
            KEY + bars(100, 'everywhere', 15) +
            `<div class="cap bad">No virus. The rabbits stay everywhere, and the food stays low. You know this picture: it is how stage 2 ended.</div>` +
            seam('away');
        } else {
          out += sq(B.wrong, 'Table B · what they should get wrong') +
            `<p class="lead">This is the guess the sheet wants a player to make. So, before you look:</p>
             <div class="opts"><span class="lead" style="margin:0 6px 0 0">Is that what would have happened?</span>
               <button type="button" class="opt ${x.guess === 'yes' ? 'on' : ''}" data-act="guess" data-k="yes" ${x.guess ? 'disabled' : ''}>Yes, that is what would happen</button>
               <button type="button" class="opt ${x.guess === 'no' ? 'on' : ''}" data-act="guess" data-k="no" ${x.guess ? 'disabled' : ''}>No, something does not fit</button></div>`;
          if (x.guess) {
            out += mapScene({ food: 100, empty: true, lab: 'idle', show: () => false },
                'The map of Australia with no rabbit dots on it at all. The island laboratory is marked with a question mark.') +
              KEY + bars(0, 'none', 100) +
              `<div class="cap ${x.guess === 'yes' ? 'bad' : 'good'}">${x.guess === 'yes'
                ? '<b>That was the guess the sheet planned, and you made it.</b> Now look at the map.'
                : '<b>The sheet planned for you to say yes.</b> Look at the map and see whether you were right to doubt it.'}
                No release: not one rabbit anywhere, and all the food is there.</div>` + seam('local');
          }
        }
        const left = !x.seenV ? 'The other what-if is still waiting.' : !x.guess ? (x.wi === 'release' ? '' : 'The other what-if is still waiting.') : '';
        return out + (left ? `<p class="lead">${left}</p>` : '');
      },
      on(act, el) {
        const x = S.x;
        if (act === 'wi') {
          x.wi = el.dataset.k === 'release' ? 'release' : 'virus';
          if (x.wi === 'virus') x.seenV = true; else x.seenR = true;
        } else if (act === 'guess' && x.wi === 'release' && !x.guess) x.guess = el.dataset.k === 'yes' ? 'yes' : 'no';
        else return false;
      },
    },
  ],

  seams: {
    moves: {
      kind: 'hole', stage: 'out', title: 'Three lines — and the player is in none of them',
      body: () => `<p>Build a Station asks for three to five actions, and adds: <b>“Every one has to be something a finger can do.”</b> These are the three lines of the sheet:</p>
        ${sq(LN[0], 'Table B · what the player does · line 1')}
        ${sq(LN[1], 'Table B · what the player does · line 2')}
        ${sq(LN[2], 'Table B · what the player does · line 3')}
        <p>Each one tells what somebody else did: Austin, the rabbits, a virus. It is the story, and it is in the right order. But a player cannot <i>do</i> a story.
        So in every stage the builder had to invent the move — here, a gate to tap — and says so each time.</p>`,
      ask: 'What does the player do in each of the three stages? Write the three lines again so that each one starts with the player: tap …, choose …, count …, drag …',
      clue: '1. The player taps the gate and \n2. The player \n3. The player ',
    },
    accident: {
      kind: 'disagree', stage: 'out', title: 'By accident — or for hunting?',
      body: () => `<p>The builder built line 1 as it stands: the gate opens ${iq(exact(LN[0], 'by accident'))}, and nobody meant it. But two other lines of the sheet say that he meant it:</p>
        ${sq(TICKED(), 'Pieces found · chosen as the station')}
        ${sq(SHEET.purpose, 'What it is for')}
        <p>And the name of the station can be read both ways: ${iq(A.name)}</p>`,
      ask: 'What happened in 1859 — a release or an accident? Then read your last sentence again: who put the imbalance into nature?',
      clue: 'It was a release, not an accident: Austin let the rabbits out because he wanted to \nSo the imbalance was put into nature by ',
    },
    sea: {
      kind: 'fact', stage: 'boom', title: 'Countries around Australia?',
      body: () => `<p>The builder filled Australia with rabbits, as the sheet says. Then two lines send them further:</p>
        ${sq(PIECE(1), 'Pieces found')}
        ${sq(A.borrowed, 'Table A · borrowed from')}
        <p>That could not be built. There is sea on every side of Australia — about 2,000 km of it on the way to New Zealand — and no rabbit swims that far.</p>`,
      ask: 'New Zealand does have wild rabbits. So how did they get there — and was that before 1859, or after?',
      clue: 'No rabbit swam to New Zealand. The rabbits got there because people \nIt happened ',
    },
    restore: {
      kind: 'disagree', stage: 'virus', title: 'All the food back — for how long?',
      body: () => `<p>Line 3 was built as it stands: nine rabbits in ten died, and all the food came back.</p>
        ${sq(LN[2], 'Table B · what the player does · line 3')}
        <p>But one rabbit in ten is still alive, and that is far more than 24. And line 2 has not gone away:</p>
        ${sq(LN[1], 'Table B · what the player does · line 2')}
        <p>So the years button still works, and you have just seen what it does.</p>`,
      ask: 'Is the story over once the virus has passed? Think about the rabbits that did not die: what might they pass on to their young?',
      clue: 'No, the story is not over, because the rabbits that lived \nThey can pass on to their young ',
    },
    away: {
      kind: 'disagree', stage: 'whatif', title: 'Take it away — but that is another piece',
      body: () => `<p>Take it away is for the piece chosen as the station. On this sheet that is the release:</p>
        ${sq(TICKED(), 'Pieces found · chosen as the station')}
        <p>The line takes away the virus instead:</p>
        ${sq(A.away, 'Table A · take it away')}
        <p>The builder built it anyway, and it is a world you have already played: stage 2, all the years before the virus got out. The food is low there.
        But nobody has left — line 3 needs people for the food to come back to. Build a Station warns about this kind of answer: <b>“it all collapses”</b> is usually the lazy one.</p>`,
      ask: 'How many years did Australia live with the rabbits before any virus? Was the country abandoned — and what did people do instead?',
      clue: 'Before any virus, Australia lived with the rabbits for about \nThe country was not abandoned. Instead, people ',
    },
    local: {
      kind: 'hole', stage: 'whatif', title: 'And what does the player see after the wrong guess?',
      body: () => `<p>Build a Station asks for two things in this box: the wrong guess, and <b>what the player sees</b> when they make it. The sheet gives the guess:</p>
        ${sq(B.wrong, 'Table B · what they should get wrong')}
        <p>It does not say what comes next, so the builder showed the only thing the sheet’s own pieces allow. Every rabbit on this sheet came out of Austin’s 24.
        With no release the map is empty, and there are no ${iq(exact(B.wrong, 'local rabbits'))} for a virus to kill.
        The second half could not be built at all: ${iq(cut(B.wrong, 'predators would be more aggressive', 'even to humans'))} — and no predator stands anywhere on the sheet.</p>`,
      ask: 'Why was a rabbit-killing virus being kept on an island near Australia in the first place? And what should a player see right after this wrong guess?',
      clue: 'The virus was on the island because scientists wanted to \nRight after the wrong guess, the player should see ',
    },
    missing: {
      kind: 'hole', stage: 'sentence', title: 'Which piece was missing?',
      body: () => `<p>Both parts of the sentence were shown. But look at how little it asks for: it names no rabbit, no crop and no reason, and it would fit a trainer about almost anything.
        Build a Station says of this box: <b>“A vague sentence makes a vague trainer.”</b></p>
        <p>The assignment put one question to this invention: <b>“${ASKED}”</b> The sheet tells very well what went wrong. No line on it names a missing piece.</p>`,
      ask: 'The 24 came by ship from England, where rabbits had lived for hundreds of years. What held their numbers down there that was missing in Australia? Put it into your one sentence.',
      clue: 'In England the rabbits were held down by \nMy one sentence, written again: ',
    },
  },

  cover: [
    { t: exact(B.sentence, 'If we put some inbalance in nature'), shown: 'yes', why: 'Stage 1: twenty-four rabbits go out through the gate. Whether anybody <i>put</i> them there is the second card of that stage.' },
    { t: exact(B.sentence, 'you would have consequences'), shown: 'yes', why: 'Stage 2: the food went down as the rabbits went up. Stage 3: it happened again after the virus.' },
  ],
  coverSeams: ['missing'],

  fits: [
    `The piece chosen as the station is the piece Table A describes, in the same words: ${iq(TICKED())} It is the right piece to choose: everything else on the sheet follows from it.`,
    `${iq(exact(PIECE(2), 'from Victoria to New South Whales'))} — true, and in that order.`,
    `${iq(cut(PIECE(3), 'A rabbit killing virus escapes', 'near Australia'))} — this really happened, and nine in ten is about right for the dry parts of the country.`,
    'The three lines of Table B tell the story in the order it happened.',
    `${iq(cut(A.know, 'finding out', 'all of the crops'))} — this is how people noticed, and the food bar in stages 2 and 3 is built on it.`,
  ],
  pieceUse: [
    { use: 'yes', note: 'Stage 1 — though line 1 tells it as an accident.' },
    { use: 'yes', note: 'Stage 2 — as far as the coast.' },
    { use: 'yes', note: 'Stage 2: the first forty years on the map.' },
    { use: 'yes', note: 'Stage 3: the island, the laboratory and the nine in ten.' },
  ],
  leftover: [
    {
      text: cut(B.wrong, 'predators would be more aggressive', 'even to humans'), src: 'Table B · what they should get wrong',
      why: 'No predator is named anywhere on the sheet, so nothing in the trainer could turn aggressive. If predators belong in this story, they need a piece of their own.',
    },
    {
      text: cut(A.away, 'Australia would have to be abandoned', 'rabbit land'), src: 'Table A · take it away',
      why: 'The trainer shows the country full of rabbits and short of food — twice. It never shows anybody leaving, because no line says who would leave, or when.',
    },
  ],

  exportExtra: () => ['', 'MY GUESS IN STAGE 4',
    ` - Is that what would have happened? — ${S.x.guess === 'yes' ? 'yes (the guess the sheet planned)' : S.x.guess === 'no' ? 'no, something does not fit' : 'no guess yet'}`],
});
})();
