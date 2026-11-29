/* ==========================================================================
   U6.S4 — How rice grow in water ?

   Built from Table B, five lines: look at the paddy, choose what rice needs,
   add water, sunlight and nutrients, see it grow, remove one thing.

   This is the sheet that holds together best: the chosen piece is the piece
   Table A describes, every line can be played, and the trainer shows every
   part of its own sentence. What does not fit:
   - line 3 tells the player what to add, so the planned mistake ("only
     water") cannot happen to anyone who follows it;
   - "Take it away" removes the ducks and fish, not the chosen piece;
   - the title asks how rice grows in water, and nothing in the trainer is
     about the flood: it would work the same for any plant in a pot.
   ========================================================================== */
(() => {
const A = SHEET.A, B = SHEET.B, LN = SHEET.lines;

/* the six things in the first picture, each tied to one piece of the sheet */
const THINGS = [
  { k: 'duck', name: 'ducks', piece: 0 },
  { k: 'fish', name: 'fish', piece: 1 },
  { k: 'rice', name: 'rice plants', piece: 2 },
  { k: 'water', name: 'water', piece: 3 },
  { k: 'drop', name: 'duck droppings', piece: 4 },
  { k: 'weed', name: 'weeds', piece: 5 },
];
const CHOICES = [
  { k: 'w', name: '💧 Water', need: true },
  { k: 's', name: '☀️ Sunlight', need: true },
  { k: 'n', name: '🟤 Nutrients from the soil', need: true },
  { k: 'duck', name: '🦆 Ducks', need: false },
  { k: 'fish', name: '🐟 Fish', need: false },
  { k: 'weed', name: '🌿 Weeds', need: false },
];
const NEED = { w: 'water', s: 'sunlight', n: 'nutrients' };

function clump(px, base, h, col, wd, heads) {
  let g = `<path d="M${px} ${base} Q ${px - 7} ${base - h * .55} ${px - 16} ${base - h * .92} M${px} ${base} V ${base - h} M${px} ${base} Q ${px + 7} ${base - h * .55} ${px + 16} ${base - h * .9}"
     stroke="${col}" stroke-width="${wd}" stroke-linecap="round" fill="none"/>`;
  if (heads) {
    [[-16, .92], [0, 1], [16, .9]].forEach(([dx, f]) => {
      g += `<ellipse cx="${px + dx}" cy="${base - h * f - 9}" rx="5" ry="12" fill="#E3C34A" stroke="#B8962B" stroke-width="1"/>`;
    });
  }
  return g;
}

/* stage 1: the whole paddy, with everything the sheet names in it */
function paddyScene() {
  let g = `<rect width="640" height="152" fill="#EAF4FF"/><circle cx="566" cy="58" r="34" fill="#FFD34D"/>
    <rect y="240" width="640" height="120" fill="#8B6B4A"/>`;
  g += hot('thing', `<rect y="152" width="640" height="88" fill="#BFE3F5"/><path d="M0 152 H640" stroke="#8CC6E4" stroke-width="3"/>`, 'data-k="water"', 'the water');
  g += hot('thing', [90, 205, 320, 435, 550].map(px => clump(px, 244, 170, '#4FA33A', 5, true)).join('') +
    `<rect x="70" y="60" width="500" height="92" fill="transparent"/>`, 'data-k="rice"', 'the rice plants');
  g += hot('thing', [150, 492].map(px => clump(px, 244, 96, '#2F6B2F', 3.5, false)).join(''), 'data-k="weed"', 'the weeds');
  g += hot('thing', `<circle cx="262" cy="140" r="26" fill="transparent"/>` + em('🦆', 262, 138, 44), 'data-k="duck"', 'a duck');
  g += hot('thing', `<circle cx="378" cy="198" r="22" fill="transparent"/>` + em('🐟', 378, 198, 32), 'data-k="fish"', 'a fish');
  g += hot('thing', `<rect x="236" y="196" width="40" height="46" fill="transparent"/>
      <circle cx="250" cy="208" r="5" fill="#5A3B1F"/><circle cx="262" cy="222" r="5" fill="#5A3B1F"/><circle cx="246" cy="232" r="5" fill="#5A3B1F"/>`,
      'data-k="drop"', 'something dropping from the duck');
  g += `<text class="lab" x="16" y="24">A RICE PADDY</text>`;
  return svgWrap(640, 360, g, 'A flooded rice field with rice plants, weeds, a duck, a fish and the sun.');
}

/* what the three plants look like for one combination of water, sunlight, nutrients */
function look(w, s, n) {
  if (!w) return 'dry';
  if (s && n) return 'full';
  if (s) return 'yellow';
  if (n) return 'pale';
  return 'weak';
}
function plantsFig(state, env) {
  let g = `<rect width="640" height="230" fill="${env.s ? '#FFF6DC' : '#E3E6EC'}"/>`;
  if (env.s) g += `<circle cx="566" cy="56" r="34" fill="#FFD34D"/>`;
  else g += `<text class="lab" x="624" y="60" text-anchor="end">NO SUNLIGHT</text>`;
  g += `<rect y="230" width="640" height="110" fill="#8B6B4A"/>`;
  if (env.w) g += `<rect y="196" width="640" height="34" fill="#BFE3F5" opacity=".9"/><path d="M0 196 H640" stroke="#8CC6E4" stroke-width="3"/>`;
  else g += `<path d="M40 252 l20 14 l-8 16 M250 250 l-16 18 l14 12 M470 252 l18 12 l-10 18 M580 250 l-14 16" stroke="#6B4E33" stroke-width="2.5" fill="none"/>`;
  if (env.n) [[90, 268], [170, 300], [260, 272], [350, 304], [440, 270], [520, 298], [600, 276]].forEach(([a, b]) => { g += `<circle cx="${a}" cy="${b}" r="6" fill="#F2B544"/>`; });
  [200, 320, 440].forEach(px => {
    if (state === 'seed' || state === 'dry') g += `<ellipse cx="${px}" cy="246" rx="9" ry="6" fill="#D9C08A" stroke="#A8894F" stroke-width="1.5"/>`;
    else if (state === 'weak') g += clump(px, 232, 46, '#C7D8A2', 3, false);
    else if (state === 'yellow') g += clump(px, 232, 104, '#C8C24A', 4, false);
    else if (state === 'pale') g += `<path d="M${px} 232 Q ${px - 30} 120 ${px - 78} 150 M${px} 232 Q ${px + 10} 100 ${px + 64} 132" stroke="#DCE6C2" stroke-width="2.5" stroke-linecap="round" fill="none"/>`;
    else if (state === 'full') g += clump(px, 232, 168, '#4FA33A', 5, true);
    else if (state === 'dried') g += `<path d="M${px} 232 Q ${px - 20} 170 ${px - 62} 214 M${px} 232 Q ${px + 4} 160 ${px + 50} 206 M${px} 232 Q ${px + 22} 190 ${px + 74} 226" stroke="#A0764A" stroke-width="4" stroke-linecap="round" fill="none"/>`;
  });
  return svgWrap(640, 340, `<g class="fadein">${g}</g>`, 'Three rice plants. How they look depends on what they were given.');
}
const SAY = {
  dry: 'No water. The seeds stay dry in the soil and nothing comes up.',
  weak: 'Water only. A pale little sprout comes up, and then it stops.',
  yellow: 'Water and sunlight, no nutrients. The plants grow a bit, turn yellow, and make no grain.',
  pale: 'Water and nutrients, no sunlight. Long, thin, pale shoots that fall over. A plant makes its food with light.',
  full: 'Water, sunlight and nutrients. Tall green plants, heavy with grain.',
};

boot({
  fresh: () => ({ seen: {}, last: null, pick: {}, checked: false, add: null, grown: null, tries: 0, everAll: false, rem: null, remSeen: {} }),
  sheetSeams: [],

  stages: [
    {
      key: 'look', label: 'Look', title: 'Look at the paddy',
      src: 'Table B · what the player does · line 1', line: LN[0],
      note: 'Do what the line says. The picture holds <b>six things the sheet names</b> — tap them to find them all.',
      done: () => THINGS.every(t => S.x.seen[t.k]),
      html() {
        const x = S.x, t = THINGS.find(q => q.k === x.last);
        const found = THINGS.filter(q => x.seen[q.k]).length;
        const chips = THINGS.map(q => x.seen[q.k] ? `<span class="chip v-yes">${q.name} ✓</span>` : `<span class="chip plain">?</span>`).join(' ');
        const cap = t
          ? `<div class="cap good">You found the <b>${t.name}</b>. Piece ${t.piece + 1} on the sheet${SHEET.pieces[t.piece].chosen ? ' — the one that was chosen as the station' : ''}: ${iq(PIECE(t.piece))}</div>`
          : `<div class="cap">Tap anything in the picture.</div>`;
        return paddyScene() + `<div class="chips" style="margin-top:10px">${chips}</div>` +
          `<div class="scenebtns"><span class="meter">Found: <b>${found} / 6</b></span></div>` + cap +
          guess(`Line 1 says ${iq(exact(B.actions, 'Look at the picture of a rice paddy'))} but not what to look for.
            The builder drew the six pieces from the sheet into the picture, so that looking has something to find.`);
      },
      on(act, el) {
        if (act !== 'thing') return false;
        S.x.seen[el.dataset.k] = true; S.x.last = el.dataset.k;
      },
    },
    {
      key: 'choose', label: 'Choose', title: 'What does the rice need?',
      src: 'Table B · what the player does · line 2', line: LN[1],
      note: 'Do what the line says. Pick as many as you think, then lock your choice in.',
      done: () => S.x.checked,
      html() {
        const x = S.x;
        const picked = CHOICES.filter(c => x.pick[c.k]);
        const opts = CHOICES.map(c =>
          `<button type="button" class="opt ${x.pick[c.k] ? 'on' : ''}" data-act="pick" data-k="${c.k}" ${x.checked ? 'disabled' : ''}>${c.name}</button>`).join('');
        let fb = '';
        if (x.checked) {
          const right = CHOICES.every(c => !!x.pick[c.k] === c.need);
          const onlyWater = picked.length === 1 && x.pick.w;
          const answer = iq(exact(B.sentence, 'water, sunlight and nutrients from the soil'));
          if (right) fb = `<div class="cap good">That is the sheet&rsquo;s answer too: ${answer}.</div>`;
          else if (onlyWater) fb = `<div class="cap bad"><b>The mistake the sheet planned.</b> ${iq(cut(B.wrong, 'They might think', 'water to grow.'))}
            Go on to the next stage and try it.</div>`;
          else {
            const notes = [];
            const missing = CHOICES.filter(c => c.need && !x.pick[c.k]).map(c => NEED[c.k]);
            if (missing.length) notes.push(`You left out ${missing.join(' and ')}.`);
            if (x.pick.duck || x.pick.fish) notes.push(`About ducks and fish, the sheet says the rice could grow ${iq(exact(A.away, 'even without ducks and fish'))}.`);
            if (x.pick.weed) notes.push(`About weeds, the sheet says they ${iq(exact(PIECE(5), 'compete with rice plants for nutrients'))}.`);
            fb = `<div class="cap bad">The sheet&rsquo;s answer is ${answer}. ${notes.join(' ')} Go on and try your choice in the next stage.</div>`;
          }
        }
        return `<div class="opts">${opts}</div>
          <div class="scenebtns">
            ${x.checked
              ? '<button type="button" class="ghost" data-act="unlock">Change my choice</button>'
              : `<button type="button" class="act" data-act="lock" ${picked.length ? '' : 'disabled'}>That is my choice</button>`}
          </div>${fb}` +
          guess(`Line 2 says to choose, but the sheet does not list what there is to choose from.
            The builder took the choices from the sheet&rsquo;s own pieces: three things the final sentence names, and three it does not.`);
      },
      on(act, el) {
        const x = S.x;
        if (act === 'pick' && !x.checked) x.pick[el.dataset.k] = !x.pick[el.dataset.k];
        else if (act === 'lock') { x.checked = true; x.add = null; }
        else if (act === 'unlock') x.checked = false;
        else return false;
      },
    },
    {
      key: 'grow', label: 'Add and grow', title: 'Add, then watch it grow',
      src: 'Table B · what the player does · line 3', line: LN[2],
      note: 'Lines 3 and 4 go together. Switch things on or off, then press <b>Grow</b>. Try as many times as you like.',
      done: () => S.x.everAll,
      html() {
        const x = S.x;
        if (!x.add) x.add = { w: !!x.pick.w, s: !!x.pick.s, n: !!x.pick.n };
        const a = x.add;
        const tog = ['w', 's', 'n'].map(k => {
          const c = CHOICES.find(q => q.k === k);
          return `<button type="button" class="opt ${a[k] ? 'on' : ''}" data-act="tog" data-k="${k}" aria-pressed="${!!a[k]}">${c.name}: ${a[k] ? 'on' : 'off'}</button>`;
        }).join('');
        const env = x.grown ? { w: x.grown.includes('w'), s: x.grown.includes('s'), n: x.grown.includes('n') } : a;
        const state = x.grown === null ? 'seed' : look(env.w, env.s, env.n);
        let cap = `<div class="cap">Three seeds are waiting in the soil. Press Grow.</div>`;
        if (x.grown !== null) {
          cap = `<div class="cap ${state === 'full' ? 'good' : 'bad'}">${SAY[state]}` +
            (state === 'weak' ? ` <b>The mistake the sheet planned</b> — and what it says the player finds out: ${iq(cut(B.wrong, 'When they try it', 'from the soil.'))}` : '') +
            (state === 'full' ? '' : ' Change the switches and grow again.') + `</div>`;
        }
        return sq(LN[3], 'Table B · what the player does · line 4') +
          plantsFig(state, env) +
          `<div class="opts">${tog}</div>
           <div class="scenebtns"><button type="button" class="act" data-act="grow">Grow</button>
             <span class="meter">Tries: <b>${x.tries}</b></span></div>` + cap +
          (x.tries ? seam('giveaway') : '');
      },
      on(act, el) {
        const x = S.x;
        if (act === 'tog') { x.add[el.dataset.k] = !x.add[el.dataset.k]; x.grown = null; }
        else if (act === 'grow') {
          x.grown = ['w', 's', 'n'].filter(k => x.add[k]).join('');
          x.tries++;
          if (x.grown === 'wsn') x.everAll = true;
        } else return false;
      },
    },
    {
      key: 'remove', label: 'Remove one', title: 'Take one thing away',
      src: 'Table B · what the player does · line 5', line: LN[4],
      note: 'The plants have everything. Do what the line says: take <b>one</b> thing away and watch.',
      done: () => Object.keys(S.x.remSeen).length > 0,
      html() {
        const x = S.x;
        const env = { w: x.rem !== 'w', s: x.rem !== 's', n: x.rem !== 'n' };
        const state = x.rem === 'w' ? 'dried' : x.rem ? look(env.w, env.s, env.n) : 'full';
        const said = {
          w: 'No water: the plants dry out and fall over.',
          s: 'No sunlight: the plants turn pale and thin and stop growing. A plant makes its food with light.',
          n: 'No nutrients: the plants stay small and yellow, with no grain.',
        };
        const btns = ['w', 's', 'n'].map(k =>
          `<button type="button" class="opt ${x.rem === k ? 'on' : ''}" data-act="rem" data-k="${k}">Remove ${NEED[k]}${x.remSeen[k] ? ' ✓' : ''}</button>`).join('');
        return plantsFig(state, env) +
          `<div class="opts">${btns}${x.rem ? '<button type="button" class="ghost" data-act="back">Put it back</button>' : ''}</div>` +
          (x.rem ? `<div class="cap bad">${said[x.rem]}</div>` : `<div class="cap good">Water, sunlight and nutrients: tall green plants, heavy with grain.</div>`) +
          guess(`Line 5 says ${iq(exact(B.actions, 'observe what changes'))} but not what the player should see.
            The builder drew what happens to a real rice plant.`) +
          (Object.keys(x.remSeen).length ? seam('away') : '');
      },
      on(act, el) {
        const x = S.x;
        if (act === 'rem') { x.rem = el.dataset.k; x.remSeen[x.rem] = true; }
        else if (act === 'back') x.rem = null;
        else return false;
      },
    },
  ],

  seams: {
    giveaway: {
      kind: 'disagree', stage: 'grow', title: 'Line 3 gives the answer away',
      body: () => `<p>Line 3 tells the player exactly what to add:</p>
        ${sq(LN[2], 'Table B · what the player does · line 3')}
        <p>But the sheet also plans this mistake:</p>
        ${sq(cut(B.wrong, 'They might think', 'water to grow.'), 'Table B · what they should get wrong')}
        <p>A player who follows line 3 adds all three and can never make that mistake. The builder left the three switches free,
        so the mistake can still happen — but only to a player who does <i>not</i> do what line 3 says.</p>`,
      ask: 'Which one do you keep: the line that says what to add, or the mistake? How would you rewrite line 3?',
    },
    away: {
      kind: 'disagree', stage: 'remove', title: '“Take it away” takes away something else',
      body: () => `<p>The piece that was chosen as the station:</p>
        ${sq(TICKED(), 'Pieces found · 3 · chosen')}
        <p>“Take it away” is meant to say what is lost without <i>that</i> piece. The sheet takes away the ducks and the fish instead:</p>
        ${sq(A.away, 'Table A · take it away')}
        <p>In this stage the trainer took away water, sunlight and nutrients, as line 5 asks.
        The ducks and the fish were only in the first picture, so there was nothing of them to take away.</p>`,
      ask: 'What would be lost if rice could not grow in flooded soil? Write the “Take it away” line for the piece that was chosen.',
    },
    water: {
      kind: 'hole', stage: 'sentence', title: 'The question in the title is never answered',
      body: () => `<p>The station is called:</p>
        ${sq(A.name, 'Table A · station name')}
        <p>The trainer shows that rice needs water, sunlight and nutrients. So does a tomato in a pot.
        Nothing in it is about a <b>flooded</b> field, and nothing explains why the invention is ${iq(SHEET.invention)}.</p>
        <p>A hint: most weeds drown in a flooded field. Rice does not.</p>`,
      ask: 'So what is the water in a paddy for? Which of the six pieces could a new line of this trainer use to show it?',
    },
  },

  cover: [
    { t: 'Rice plants need water', shown: 'yes', why: 'Stages 3 and 4: no water, no plants.' },
    { t: 'sunlight', shown: 'yes', why: 'Stages 3 and 4: without sunlight the plants turn pale and stop.' },
    { t: 'and nutrients from the soil', shown: 'yes', why: 'Stages 3 and 4: without nutrients they stay small and yellow.' },
    { t: 'to grow properly', shown: 'yes', why: 'Stage 4 shows what “not properly” looks like.' },
  ],
  coverNote: 'Every part of the sentence was shown by something the player did. That is what a finished trainer looks like. One thing is still open:',
  coverSeams: ['water'],

  fits: [
    'The piece that was chosen is the piece Table A describes. On this sheet the two match.',
    'All five lines are things a player can really do, in an order that works.',
    'The planned mistake is a real one and it could be built: give the rice only water and it stays weak.',
    'The trainer shows every part of its own sentence.',
  ],
  pieceUse: [
    { use: 'pic', note: 'Stage 1 only.' },
    { use: 'pic', note: 'Stage 1 only.' },
    { use: 'yes', note: 'The whole trainer is about it.' },
    { use: 'yes', note: 'As water for the plant. Never as a home for fish.' },
    { use: 'pic', note: 'Stage 1 only.' },
    { use: 'pic', note: 'Stage 1, and as a wrong choice in stage 2.' },
  ],
  leftover: [
    {
      text: PIECE(4), src: 'Pieces found · 5',
      why: 'The trainer has a switch called “nutrients”. This piece says where nutrients come from in a real paddy. The trainer never connects the two.',
    },
    {
      text: SHEET.purpose, src: 'What it is for',
      why: 'This is the reason people put fish and ducks into a paddy. After the first picture the trainer has no fish, no ducks, no insects and no weeds in it.',
    },
  ],
});
})();
