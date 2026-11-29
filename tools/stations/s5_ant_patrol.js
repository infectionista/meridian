/* ==========================================================================
   U6.S5 — Ant Patrol on Orange Trees

   Table B has ONE line for the player: drag a bamboo bridge between two trees.
   The planned mistake is a different move (tap away every sap-feeding insect)
   with a result the player can see.

   Where the sheet does not hold together:
   - the piece that was chosen (orange trees grow when warm and watered) is
     nowhere in Table A or Table B;
   - the mistake needs a move that is not on the list of things the player
     does, about insects that are in none of the three pieces. The builder
     had to add them to let the mistake happen at all;
   - the final sentence is long and good, and most of it rests on the mistake,
     not on the one thing the player is told to do.
   ========================================================================== */
(() => {
const A = SHEET.A, B = SHEET.B;

const T1 = 170, T2 = 510;
const SAP = [[468, 104], [540, 92], [588, 152], [476, 206]];
const CATS = [[462, 150], [520, 172], [556, 128]];
let dragEnd = 0;

function tree(cx) {
  return `<rect x="${cx - 11}" y="215" width="22" height="122" rx="6" fill="#8A5A3B"/>
    <circle cx="${cx}" cy="150" r="95" fill="#3F8F3A"/><circle cx="${cx - 40}" cy="118" r="52" fill="#4FA348"/><circle cx="${cx + 38}" cy="172" r="48" fill="#37823A"/>`;
}
const orange = (x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="#F59A23" stroke="#D07A0E" stroke-width="1.5"/>`;
function ant(x, y, cls, style) {
  return `<g class="${cls || ''}" ${style ? `style="${style}"` : ''}>${em('🐜', x, y, 22)}</g>`;
}
function pole(placed) {
  const body = `<rect x="0" y="0" width="180" height="12" rx="6" fill="#D9C46B" stroke="#A08C3A" stroke-width="2"/>
    <path d="M45 0 v12 M90 0 v12 M135 0 v12" stroke="#A08C3A" stroke-width="2"/>`;
  if (placed) return `<g transform="translate(250 144)">${body}</g>`;
  return `<g transform="translate(250 344) rotate(-4)"><g id="pole" class="hot" data-act="pole" tabindex="0" role="button" aria-label="the bamboo pole">
      <rect x="-10" y="-14" width="200" height="40" fill="transparent"/>${body}</g></g>`;
}

/* the two trees. stage 1: bridge or no bridge. stage 2: the sap-feeders the builder added */
function orchard(stage) {
  const x = S.x;
  const sapLeft = x.sap.filter(v => !v).length;
  const slow = stage === 2 && sapLeft === 0;
  let g = `<rect width="680" height="336" fill="#EAF4FF"/><rect y="336" width="680" height="44" fill="#C9B28A"/><rect y="332" width="680" height="7" fill="#7FB24A"/>`;
  g += tree(T1) + tree(T2);
  [[205, 116], [224, 190], [138, 204], [166, 82]].forEach(([a, b]) => { g += orange(a, b); });
  [[452, 196], [548, 190], [506, 84], [574, 104]].forEach(([a, b]) => { g += orange(a, b); });
  /* the ants' nest: leaves stitched together */
  g += `<ellipse cx="118" cy="122" rx="24" ry="17" fill="#B7DB7A" stroke="#5B8F2B" stroke-width="2"/><path d="M100 118 q 18 -10 36 0 M102 128 q 16 8 32 0" stroke="#5B8F2B" stroke-width="1.5" fill="none"/>`;
  g += `<text class="lab" x="${T1}" y="38" text-anchor="middle">THE ANTS LIVE HERE</text><text class="lab" x="${T2}" y="38" text-anchor="middle">NO ANTS HERE${x.bridge ? ' — UNTIL NOW' : ''}</text>`;

  if (!x.bridge) {
    g += `<rect x="246" y="136" width="188" height="28" rx="8" fill="none" stroke="#7733FF" stroke-width="2" stroke-dasharray="6 6" opacity=".55"/>
      <text class="lab" x="340" y="126" text-anchor="middle" style="fill:#7733FF">THE GAP</text>`;
    [[112, 150], [150, 132], [186, 160], [232, 150]].forEach(([a, b], i) => { g += ant(a, b, 'patrol', `animation-delay:-${i * .7}s`); });
    CATS.forEach(([a, b]) => { g += em('🐛', a, b, 26); });
    g += pole(false);
  } else {
    g += pole(true);
    [[112, 150], [186, 160]].forEach(([a, b], i) => { g += ant(a, b, 'patrol', `animation-delay:-${i * .7}s`); });
    const crossing = FX && FX.t === 'cross';
    [[458, 128], [506, 150], [548, 164]].forEach(([a, b], i) => {
      g += crossing
        ? ant(a, b, 'walkin', `--fx:${232 - a}px;--fy:${150 - b}px;animation-delay:${i * .25}s`)
        : ant(a, b, slow ? 'patrol slow' : 'patrol', `animation-delay:-${i * .9}s`);
    });
    if (stage === 1 && crossing) CATS.forEach(([a, b], i) => { g += `<g class="fadeout" style="animation-delay:${1.5 + i * .5}s">${em('🐛', a, b, 26)}</g>`; });
    if (stage === 2) {
      SAP.forEach(([a, b], i) => {
        if (x.sap[i]) return;
        g += hot('sap', `<circle cx="${a}" cy="${b}" r="20" fill="transparent"/>
          <ellipse cx="${a}" cy="${b}" rx="11" ry="7.5" fill="#C9A56B" stroke="#8A6B3A" stroke-width="2"/>
          <circle cx="${a + 9}" cy="${b + 12}" r="4" fill="#F7D774" stroke="#D9B03C" stroke-width="1"/>` + em('🐜', a - 18, b - 4, 15),
          `data-i="${i}"`, 'a sap-feeding insect');
      });
      if (slow) CATS.forEach(([a, b], i) => { g += `<g class="${FX && FX.t === 'slow' ? 'fadein' : ''}" style="animation-delay:${.4 + i * .4}s">${em('🐛', a, b, 26)}</g>`; });
    }
  }
  return svgWrap(680, 380, g, 'Two orange trees. Ants live in the left one.');
}

boot({
  fresh: () => ({ bridge: false, sap: [false, false, false, false] }),
  sheetSeams: ['tick'],

  stages: [
    {
      key: 'bridge', label: 'The bridge', title: 'Build the bridge',
      src: 'Table B · what the player does · the only line', line: B.actions,
      note: 'Do what the line says. Drag the bamboo pole with a finger or the mouse — a tap on it works too.',
      done: () => S.x.bridge,
      html() {
        const x = S.x;
        return orchard(1) + (x.bridge
          ? `<div class="cap good">The ants walk across and hunt on the second tree. The caterpillars are gone.</div>` +
            guess(`The line stops at ${iq(exact(B.actions, 'so ants can cross'))}. It does not say what the player sees next.
              The builder used a piece from the sheet: ${iq(PIECE(0))}`)
          : `<div class="cap">The ants live in the left tree. Caterpillars are eating the right one. Drag the bamboo pole up between the two trees.</div>`);
      },
      on(act) {
        if (act !== 'pole' || S.x.bridge) return false;
        if (Date.now() - dragEnd < 450) return false;      // the click that follows a drag
        S.x.bridge = true; FX = { t: 'cross' };
      },
      after(host) {
        const p = host.querySelector('#pole');
        if (!p) return;
        const svg = p.ownerSVGElement;
        let start = null, moved = false;
        const at = ev => {
          const q = svg.createSVGPoint(); q.x = ev.clientX; q.y = ev.clientY;
          return q.matrixTransform(svg.getScreenCTM().inverse());
        };
        p.addEventListener('pointerdown', ev => {
          start = at(ev); moved = false;
          try { p.setPointerCapture(ev.pointerId); } catch (e) { /* older browsers */ }
        });
        p.addEventListener('pointermove', ev => {
          if (!start) return;
          const q = at(ev), dx = q.x - start.x, dy = q.y - start.y;
          if (Math.abs(dx) + Math.abs(dy) > 8) moved = true;
          if (moved) p.setAttribute('transform', `translate(${dx} ${dy})`);
        });
        const drop = ev => {
          if (!start) return;
          const q = at(ev), dy = q.y - start.y, dx = q.x - start.x;
          start = null;
          if (!moved) return;                              // a plain tap: the click handler places it
          dragEnd = Date.now();
          /* the pole lies at about (340, 350); the gap between the crowns is around (340, 150) */
          if (Math.abs(dx) < 90 && dy < -120 && dy > -280) { S.x.bridge = true; FX = { t: 'cross' }; render(); }
          else p.setAttribute('transform', '');
        };
        p.addEventListener('pointerup', drop);
        p.addEventListener('pointercancel', () => { start = null; p.setAttribute('transform', ''); });
      },
    },
    {
      key: 'mistake', label: 'The mistake', title: 'The mistake the sheet planned',
      src: 'Table B · what they should get wrong', line: B.wrong,
      note: 'Read the amber card first: this stage could only be built because the builder <b>added something</b> that is not on the sheet.',
      done: () => S.x.sap.every(Boolean),
      html() {
        const x = S.x, left = x.sap.filter(v => !v).length;
        return seam('second') + orchard(2) +
          `<div class="scenebtns"><span class="meter">Sap-feeding insects left: <b>${left} / 4</b></span></div>` + (left
            ? `<div class="cap">The small brown bumps on the right-hand tree are sap-feeding insects, each with an ant beside it.
                The sheet says what the ants get from them: ${iq(exact(A.borrowed, 'sugary honeydew from sap-feeding insects'))}. Tap a bump to remove it.</div>`
            : `<div class="cap bad">All removed. What the sheet says the player sees now:
                ${iq(cut(B.wrong, 'ants lose a steady sugar source', 'caterpillars behind'))}.</div>` +
              guess(`The builder could not check this result. It is drawn the way the sheet describes it. The station “${NAMES['U6.S3']}” claims the opposite: give the ants sugar and they stop going to the tree. Which of the two is right — and how could you find out?`));
      },
      on(act, el) {
        if (act !== 'sap') return false;
        S.x.sap[+el.dataset.i] = true;
        if (S.x.sap.every(Boolean)) FX = { t: 'slow' };
      },
    },
  ],

  seams: {
    tick: {
      kind: 'disagree', stage: 'sheet', title: 'The chosen piece is not in the station',
      body: () => `<p>This piece was chosen as the station:</p>
        ${sq(TICKED(), 'Pieces found · 2 · chosen')}
        <p>But Table A describes something else:</p>
        ${sq(A.what, 'Table A · what it is')}
        <p>That is not one piece. It is the whole invention, and it starts with something people do
        (${iq(exact(A.what, 'Introducing predatory ants'))}). The trainer was built from Table A and Table B.
        There is no warmth and no watering in it, so the chosen piece is nowhere in the trainer.</p>`,
      ask: 'Which single piece is this station about? Choose that one — or say where warmth and water come into the trainer.',
    },
    second: {
      kind: 'hole', stage: 'mistake', title: 'The mistake needs a move that is not on the list',
      body: () => `<p>“What the player does” has one line:</p>
        ${sq(B.actions, 'Table B · what the player does')}
        <p>The planned mistake is a different move:</p>
        ${sq(cut(B.wrong, 'Tap to remove every sap-feeding insect', 'on their own'), 'Table B · what they should get wrong')}
        <p>Removing insects is not on the list of things the player does, and sap-feeding insects are in none of the three pieces.
        For the mistake to happen at all, the builder had to put them on the right-hand tree and let the player tap them away.</p>`,
      ask: 'Should “remove the sap-feeding insects” be a second line of the trainer? And which piece do those insects belong to — or is a fourth piece missing?',
    },
  },

  cover: [
    { t: 'Predatory ants protect orange trees from leaf-eating pests', shown: 'yes', why: 'Stage 1: the ants crossed and the caterpillars went — by the builder’s guess, since the line itself stops at the bridge.' },
    { t: 'because they are pursuing their own food and colony needs', shown: 'half', why: 'Only the mistake hints at it: without their sugar the ants stop patrolling.' },
    { t: 'hunting prey for protein', shown: 'no', why: 'The ants hunt, but nothing shows what they do with the prey or why they need it.' },
    { t: 'and collecting honeydew from sap-sucking insects', shown: 'half', why: 'Only in the mistake, and only because the builder added the sap-feeders.' },
    { t: 'rather than working for the grower', shown: 'no', why: 'There is no grower anywhere in the trainer.' },
  ],
  coverNote: 'This sentence is the strongest line on the sheet. But most of it rests on the mistake — not on the one thing the player is told to do.',

  fits: [
    `The one line is something a player can really do, and it comes from history: ${iq(exact(A.know, 'bamboo bridges between trees'))}.`,
    `“Borrowed from” says what the ants are really doing: ${iq(exact(A.borrowed, 'defending their own colony territory'))}. That is the heart of the station.`,
    'The planned mistake has a result the player can see.',
  ],
  pieceUse: [
    { use: 'yes', note: 'Stage 1, after the bridge — by the builder’s guess.' },
    { use: 'no', note: 'Chosen as the station. The trees are only scenery.' },
    { use: 'yes', note: 'The caterpillars in stages 1 and 2.' },
  ],
  leftover: [
    {
      text: cut(A.away, 'honeydew-producing insects', 'disappears'), src: 'Table A · take it away',
      why: 'The trainer never takes the ants away, so nobody sees what this line describes.',
    },
  ],
});
})();
