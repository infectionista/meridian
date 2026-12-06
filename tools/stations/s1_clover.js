/* ==========================================================================
   U6.S1 — The Secret of Clover Roots

   Built from Table B, four lines, in order: tap the clover, tap a nodule, tap
   the air, tap the next season's crop. The planned mistake (tapping leaves or
   blossoms, nitrogen bounces off) is built into the first picture.

   Where the sheet does not hold together:
   - the piece that was chosen (the farmer mows or ploughs the clover in) is
     not the piece Table A describes (the bacteria);
   - between step 3 and step 4 the nitrogen has to get from the nodules into
     the soil, and no step says how. The chosen piece is one of the two
     pieces that could say it.

   Second version, 6 Dec 2026, after a student played the first one and handed
   in the check. Both cards were left unanswered, so the sheet is unchanged.
   The check did mark one part of the sentence differently from the builder,
   and rightly: "turn air nitrogen into plant food" had been called shown, on
   the strength of a change of colour that the builder had added and not
   declared. It is now marked as a builder's guess in stage 3 and as half
   shown in the sentence stage. "without synthetic fertilizer" stays not
   shown; its note now answers the player who saw it.
   ========================================================================== */
(() => {
const A = SHEET.A, B = SHEET.B, LN = SHEET.lines;

const PLX = [150, 320, 490];
const NOD = [[258, 150], [384, 138], [232, 238], [410, 232], [300, 282], [352, 206]];

function trefoil(cx, cy, r) {
  return `<circle cx="${cx}" cy="${cy - r * .7}" r="${r}"/><circle cx="${cx - r * .8}" cy="${cy + r * .5}" r="${r}"/><circle cx="${cx + r * .8}" cy="${cy + r * .5}" r="${r}"/>`;
}
function ndot(x, y, cls, style) {
  return `<g class="ndot ${cls || ''}" ${style ? `style="${style}"` : ''}><circle cx="${x}" cy="${y}" r="10"/><text x="${x}" y="${y + 3.5}">N</text></g>`;
}
function food(x, y, cls, style) {
  return `<g class="food ${cls || ''}" ${style ? `style="${style}"` : ''}><circle cx="${x}" cy="${y}" r="8"/></g>`;
}
const KEY = `<div class="key"><span><i style="background:#8FA9CC"></i>nitrogen in the air</span><span><i style="background:#7BC96F"></i>nitrogen a plant can use</span></div>`;

/* the plot seen from the side, above the ground */
function fieldScene() {
  let g = `<rect width="640" height="232" fill="#EAF4FF"/><rect y="232" width="640" height="128" fill="#B98F65"/><rect y="232" width="640" height="10" fill="#8A6642"/>`;
  [[70, 60], [210, 40], [330, 78], [450, 45], [570, 70], [110, 112]].forEach(([a, b]) => { g += ndot(a, b, 'drift'); });
  g += `<text class="lab" x="16" y="24">THE AIR</text><text class="lab light" x="16" y="348">THE SOIL</text>`;
  PLX.forEach((px, i) => {
    g += hot('plant',
      `<rect x="${px - 15}" y="150" width="30" height="98" fill="transparent"/>
       <path d="M${px} 242 q -9 18 -17 32 M${px} 242 v 38 M${px} 242 q 9 18 17 32" stroke="#EAD8BF" stroke-width="2.5" stroke-dasharray="3 4" fill="none"/>
       <path d="M${px} 236 V 150 M${px} 196 L${px - 30} 182 M${px} 188 L${px + 30} 174" stroke="#4E8F2B" stroke-width="5" stroke-linecap="round" fill="none"/>
       <ellipse cx="${px}" cy="236" rx="24" ry="8" fill="#4E8F2B"/>`,
      `data-p="${i}"`, 'the clover plant');
    g += hot('leaf', `<g fill="#6DBB3C">${trefoil(px - 32, 176, 11)}${trefoil(px + 32, 168, 11)}</g>`, `data-p="${i}"`, 'clover leaves');
    g += hot('blossom',
      `<circle cx="${px}" cy="134" r="16" fill="#E58FB8"/><circle cx="${px - 5}" cy="129" r="4.5" fill="#F4BFD7"/><circle cx="${px + 6}" cy="136" r="4.5" fill="#F4BFD7"/>`,
      `data-p="${i}"`, 'a clover blossom');
    if (FX && FX.t === 'bounce' && FX.p === i) g += ndot(px + (FX.on === 'blossom' ? 0 : 32), FX.on === 'blossom' ? 112 : 150, 'bounce');
  });
  return svgWrap(640, 360, g, 'A field plot with three clover plants. Nitrogen floats in the air above it.');
}

/* the same plot cut open: roots and nodules. o = {hotNodule, inset, sky, air, n} */
function underScene(o) {
  let g = `<rect width="640" height="76" fill="#EAF4FF"/><rect y="76" width="640" height="284" fill="#B98F65"/><rect y="76" width="640" height="9" fill="#8A6642"/>`;
  g += `<g fill="#6DBB3C">${trefoil(294, 44, 11)}${trefoil(348, 38, 11)}</g>
        <path d="M320 82 V 30 M320 62 L294 50 M320 56 L348 44" stroke="#4E8F2B" stroke-width="5" stroke-linecap="round" fill="none"/>`;
  g += `<g fill="none" stroke="#F3E3CB" stroke-width="5" stroke-linecap="round">
      <path d="M320 80 C 318 150, 326 230, 320 326"/>
      <path d="M320 112 C 292 120, 270 134, 258 150 C 246 180, 240 210, 232 238"/>
      <path d="M321 106 C 350 110, 372 122, 384 138 C 400 170, 408 200, 410 232"/>
      <path d="M321 192 C 334 196, 344 200, 352 206"/>
      <path d="M320 252 C 312 262, 306 272, 300 282"/></g>`;
  NOD.forEach(([a, b], i) => {
    const full = o.n !== undefined && i < o.n * 2;
    const fresh = FX && FX.t === 'send' && i >= (o.n - 1) * 2 && i < o.n * 2;
    const body = `<ellipse class="nod ${full ? 'full' : ''} ${fresh ? 'fresh' : ''}" cx="${a}" cy="${b}" rx="12" ry="10"/>`;
    g += o.hotNodule ? hot('nodule', body, '', 'a root nodule') : body;
  });
  if (o.inset) {
    g += `<line x1="410" y1="232" x2="482" y2="206" stroke="#B86A63" stroke-width="2" stroke-dasharray="4 4"/>
      <g class="popin"><circle cx="548" cy="190" r="78" fill="#FBE4E1" stroke="#B86A63" stroke-width="3"/>`;
    [[510, 150, 20], [560, 140, -30], [590, 180, 70], [525, 190, -10], [565, 205, 35], [505, 225, 60], [548, 240, -20], [592, 222, 10], [540, 165, 80]]
      .forEach(([a, b, r]) => { g += `<rect x="${a - 11}" y="${b - 4.5}" width="22" height="9" rx="4.5" fill="#7C5CC4" transform="rotate(${r} ${a} ${b})"/>`; });
    g += `</g><text class="lab" x="548" y="100" text-anchor="middle">INSIDE ONE NODULE</text>`;
  }
  if (o.sky) {
    let dots = `<rect width="640" height="76" fill="transparent"/>`;
    [[60, 30], [150, 52], [240, 26], [420, 30], [510, 54], [590, 28]].forEach(([a, b]) => { dots += ndot(a, b, 'drift'); });
    g += o.air ? hot('air', dots, '', 'the air above the field') : dots;
    if (FX && FX.t === 'send') {
      NOD.slice((o.n - 1) * 2, o.n * 2).forEach(([a, b], k) => {
        const sx = k ? 420 : 240;
        g += ndot(sx, 30, 'send', `--dx:${a - sx}px;--dy:${b - 30}px`);
      });
    }
  }
  g += `<text class="lab" x="16" y="24">THE AIR</text><text class="lab light" x="16" y="348">UNDER THE GROUND</text>`;
  return svgWrap(640, 360, g, 'The plot cut open: clover roots with small round nodules on them.');
}

/* one season later */
function nextScene() {
  const x = S.x;
  const GX = [130, 250, 390, 510];
  const DOTS = [[170, 272], [232, 312], [300, 264], [362, 318], [432, 274], [482, 308]];
  let g = `<rect width="640" height="204" fill="#FFF6DC"/><rect y="204" width="640" height="156" fill="#B98F65"/><rect y="204" width="640" height="9" fill="#8A6642"/>`;
  let crop = `<rect x="86" y="40" width="468" height="176" fill="transparent"/>`;
  GX.forEach(px => {
    const top = x.grain ? 84 : 132;
    crop += `<path d="M${px} 208 V ${top}" stroke="${x.grain ? '#C9A227' : '#7FB24A'}" stroke-width="5" stroke-linecap="round"/>
             <path d="M${px} 214 q -8 14 -14 26 M${px} 214 v 30 M${px} 214 q 8 14 14 26" stroke="#F3E3CB" stroke-width="3" fill="none" stroke-linecap="round"/>` +
            em('🌾', px + 4, top - 16, x.grain ? 46 : 30);
  });
  g += hot('grain', crop, '', 'the next season’s crop');
  DOTS.forEach(([a, b], i) => {
    if (!x.grain) g += food(a, b, '');
    else if (FX && FX.t === 'draw') g += food(a, b, 'rise', `--dx:${GX[i % 4] - a}px;--dy:${226 - b}px`);
  });
  if (!x.grain) g += `<g class="qmark"><circle cx="566" cy="292" r="15"/><text x="566" y="298">?</text></g>`;
  g += `<text class="lab" x="16" y="24">ONE SEASON LATER</text><text class="lab light" x="16" y="348">THE SOIL</text>`;
  return svgWrap(640, 360, g, 'The same plot one season later, now planted with grain.');
}

boot({
  fresh: () => ({ zoom: false, bounced: 0, lastWrong: null, nodule: false, n: 0, grain: false }),

  pieceTags: {
    1: 'a person does this — a step',
    3: 'a person does this — a step',
    5: 'a person does this — a step',
  },
  sheetSeams: ['tick'],

  stages: [
    {
      key: 'zoom', label: 'Zoom in', title: 'Zoom in',
      src: 'Table B · what the player does · line 1', line: LN[0],
      note: 'Do what the line says. The sheet also planned <b>a mistake</b> for this spot — you may walk straight into it.',
      done: () => S.x.zoom,
      html() {
        const x = S.x;
        const note = guess(`Line 1 says ${iq(exact(B.actions, 'Tap the clover plant'))}. The planned mistake is
          ${iq(exact(B.wrong, 'Tapping the clover leaves or blossoms alone'))}. But leaves and blossoms <i>are</i> the clover plant, so
          the sheet uses the same tap for the right move and for the wrong one. The builder had to choose: the stem zooms in,
          a leaf or a blossom is the mistake.`);
        if (x.zoom) {
          return underScene({}) +
            `<div class="cap good">You are looking under the ground now. The pink beads on the roots are root nodules.</div>` + note;
        }
        const cap = x.lastWrong
          ? `<div class="cap bad"><b>The mistake the sheet planned.</b> You tapped ${x.lastWrong}. What the sheet says the player sees:
              ${iq(cut(B.wrong, 'The air nitrogen bounces off the leaves', 'usable soil nitrogen'))}. Now tap another part of the plant.</div>`
          : `<div class="cap">Tap the clover plant.</div>`;
        return fieldScene() + cap + (x.lastWrong ? note : '');
      },
      on(act, el) {
        const x = S.x;
        if (x.zoom) return false;
        if (act === 'leaf' || act === 'blossom') {
          x.bounced++;
          x.lastWrong = act === 'leaf' ? 'the leaves' : 'a blossom';
          FX = { t: 'bounce', p: +el.dataset.p, on: act };
        } else if (act === 'plant') x.zoom = true;
        else return false;
      },
    },
    {
      key: 'nodule', label: 'Open a nodule', title: 'Open a nodule',
      src: 'Table B · what the player does · line 2', line: LN[1],
      note: 'You are under the ground. Do what the line says.',
      done: () => S.x.nodule,
      html() {
        const x = S.x;
        return underScene({ hotNodule: !x.nodule, inset: x.nodule }) + (x.nodule
          ? `<div class="cap good">The nodule is packed with bacteria. The sheet has their name: Rhizobium.</div>`
          : `<div class="cap">Tap one of the pink beads on the roots.</div>`);
      },
      on(act) { if (act === 'nodule' && !S.x.nodule) S.x.nodule = true; else return false; },
    },
    {
      key: 'air', label: 'Send nitrogen', title: 'Send the nitrogen down',
      src: 'Table B · what the player does · line 3', line: LN[2],
      note: 'Do what the line says, and keep going until every nodule is full.',
      done: () => S.x.n >= 3,
      html() {
        const x = S.x;
        return underScene({ sky: true, air: x.n < 3, n: x.n }) + KEY +
          `<div class="scenebtns"><span class="meter">Nodules filled: <b>${x.n * 2} / 6</b></span></div>` + (x.n >= 3
            ? `<div class="cap good">Every nodule is full. In the words of the sheet: ${iq(PIECE(0))}
                The nitrogen is now <b>inside the clover&rsquo;s root nodules</b>. Remember where it is.</div>`
            : `<div class="cap">Tap the air above the field${x.n ? ' again' : ''}.</div>`) +
          (x.n ? guess(`Line 3 sends the nitrogen into the nodules and stops there. That the bacteria then change it is in none of
            the four lines, so the builder could only show it as a change of colour, from grey to green. The sheet does say the
            player will ${iq(exact(B.wrong, 'see the bacteria doing the conversion'))} when the nodules are opened. But line 2 opens
            a nodule before line 3 has sent any nitrogen down, and line 3 does not look inside again.`) : '');
      },
      on(act) {
        if (act === 'air' && S.x.n < 3) { S.x.n++; FX = { t: 'send' }; } else return false;
      },
    },
    {
      key: 'next', label: 'Next season', title: 'The next season',
      src: 'Table B · what the player does · line 4', line: LN[3],
      note: 'One season later, on the same plot. Do what the line says — and look at where the nitrogen is.',
      done: () => S.x.grain,
      html() {
        const x = S.x;
        return nextScene() + KEY + (x.grain
          ? `<div class="cap good">The grain draws the nitrogen up from the soil and grows tall, as line 4 says.</div>` + seam('hole')
          : `<div class="cap">Tap the next season&rsquo;s crop.</div>`);
      },
      on(act) { if (act === 'grain' && !S.x.grain) { S.x.grain = true; FX = { t: 'draw' }; } else return false; },
    },
  ],

  seams: {
    tick: {
      kind: 'disagree', stage: 'sheet', title: 'The chosen piece is not the station',
      body: () => `<p>On the sheet, this piece was chosen as the station:</p>
        ${sq(TICKED(), 'Pieces found · 6 · chosen')}
        <p>But Table A describes a different piece:</p>
        ${sq(A.what, 'Table A · what it is')}
        <p>A station is one piece. The trainer was built from Table A and Table B, so it is about the bacteria.
        The chosen piece is something the farmer does, and it is nowhere in the trainer. Keep it in mind: it comes back in stage 4.</p>`,
      ask: 'Which piece is this station: the one that was chosen, or the one that was described?',
    },
    hole: {
      kind: 'hole', stage: 'next', title: 'How did the nitrogen get into the soil?',
      body: () => `<p>At the end of stage 3 the nitrogen was inside the clover&rsquo;s root nodules. In line 4 the next crop takes it
        ${iq(exact(B.actions, 'from the soil'))}. The sheet never says how it got out of the clover and into the soil,
        so the trainer could only put it there and mark it with a question mark.</p>
        <p>Two pieces on the sheet could fill this hole. Neither of them is in the trainer:</p>
        ${sq(PIECE(2), 'Pieces found · 3')}
        ${sq(PIECE(5), 'Pieces found · 6 · chosen')}`,
      ask: 'Does the chosen piece belong in this trainer after all? Between which two lines would it go?',
    },
  },

  cover: [
    { t: 'Rhizobium bacteria inside clover root nodules', shown: 'yes', why: 'Stage 2: you opened a nodule and they were there.' },
    { t: 'turn air nitrogen into plant food', shown: 'half', why: 'Stage 3 sends the nitrogen into the nodules, as line 3 says. The change into plant food is only a change of colour that the builder added. The builder first called this part shown; a player checked, did not see it, and was right.' },
    { t: 'that enriches the soil for later crops', shown: 'half', why: 'Stage 4 shows the crop taking it from the soil — not how it got into the soil.' },
    { t: 'without synthetic fertilizer', shown: 'no', why: 'No fertilizer is ever used in the trainer, and someone who knows the sheet can notice that. But nothing names fertilizer or shows what it would change, so a new player has nothing to compare with.' },
  ],
  coverNote: 'Both half-shown parts are things the sheet says happen, but no line of Table B lets the player watch them happen: the bacteria changing the nitrogen, and the nitrogen getting from the clover into the soil.',

  fits: [
    'All four lines are things a player can really do, in an order that works: tap, tap, tap, tap.',
    'The planned mistake is a real one and it could be built: tap a leaf, and the nitrogen bounces off.',
    `“Take it away” is about the station itself: without the bacteria the next crop gets no ${iq(exact(A.away, 'free air-to-soil nitrogen boost'))}.`,
    `“Did they know?” gives names and a time that can be checked: ${iq(exact(A.know, 'late 1800s'))}.`,
  ],
  pieceUse: [
    { use: 'yes', note: 'Stages 2 and 3.' },
    { use: 'no', note: 'The clover is already growing when the trainer starts.' },
    { use: 'no', note: 'Could fill the hole before line 4.' },
    { use: 'yes', note: 'Stage 4: the next season’s crop.' },
    { use: 'no', note: 'True, and no step of the trainer needs it.' },
    { use: 'no', note: 'Chosen as the station. Could fill the hole before line 4.' },
  ],
  leftover: [
    {
      text: exact(A.borrowed, 'bacteria get sugars and a home in root nodules'), src: 'Table A · borrowed from',
      why: 'The trainer never shows the clover paying the bacteria. Is the sugar part of this station? If it is, which line shows it?',
    },
  ],
});
})();
