/* ==========================================================================
   wolves — "Yellowstone wolf project", a 15-18 student's answers to five
   questions the teacher set (29 December 2026).

   The student was to make an Invention Trail and did not follow the template;
   the teacher gave five questions to explore instead, and the sheet is those
   questions with an answer under each. This trainer is built from the answers
   as if they were its instruction: a stage per answer. The answers explain and
   do not say what a player does, so every move here is the builder's, made out
   of the sheet's own numbers and sentences, and each stage says where the
   builder had to add something.

   The sheet has no title. The page is called by the name of the file it came in.

   The eight amber cards, in five named groups (see `groups`): only `coat` is a
   slip.
   - four    (pack)     "smaller numbers … a very large share", and yet the
                        best-fed pack is four for elk, eight for bison, and the
                        pack of two is the hunted, stressed one. What a third
                        and a fourth wolf add, the sheet does not say. Half of
                        it is in answer 3 (who else eats the kill), and stage 3
                        sends the player back here.
   - fear    (count)    The fear of people is put down to the hunted Canadian
                        population the founders came from; they have been dead
                        for years. And one sentence pulls two ways ("so many
                        humans … that the wolves don't get used to humans").
   - taught  (web)      "only hunt what their parents taught them" — the wolves
                        came from Canada and hunt bison.
   - head    (pair)     Answer 1: the pair "are equal". Answer 4: "one of the
                        two … is the head".
   - coat    (sexes)    "males are actually gray … females are as black as the
                        night". Coat colour does not go with sex.
   - hunt    (sexes)    "females are much better at hunting because they're a
                        lot faster": the idea was tested, and the count went
                        the other way.
   - sources (numbers)  No number on the sheet has a source, and for one the
                        builder found no count.
   - trail   (trail)    Five answers under one heading are not yet a trail of
                        stations across the map, and the sheet has no name.

   Every card has a typed start (`clue`).

   Facts behind the stages and the cards, checked on 29 December 2026:
   - The last wolf pack in Yellowstone was killed in 1926. 14 wolves were
     brought from Alberta in January 1995 and 17 from British Columbia in
     January 1996 (31 from Canada); 10 more came from north-west Montana in
     1997: 41 in all. The 31 were held in seven pens: Crystal Creek 6, Rose
     Creek 3, Soda Butte 5 (1995); Chief Joseph 4, Druid Peak 5, Lone Star 2,
     Nez Perce 6 (1996). At the pens they never became tolerant of people.
     (Phillips & Smith 1997, Yellowstone Wolf Project biennial report 1995 and
     1996, table 1; National Park Service, wolf restoration pages.)
   - Wolves counted at the end of each year (Yellowstone Wolf Project annual
     reports; until 1999 the whole Yellowstone area, from 2000 the park): see
     COUNTS below. 174 in 2003 is the highest. 2005: 118 after 171, pups dying
     of disease; 2008: 124 after 171, distemper, mange and wolves killing
     wolves. From 2009 on, between 80 (2018) and 124 (2023); 108 in 2024, 84 in
     2025.
   - National Park Service wolf pages: average male 110 lb (50 kg), female
     90 lb (41 kg); about half the wolves black; a wolf in the park lives four
     to five years, the oldest known 12.5; largest pack Druid Peak, 37 in 2001;
     about 25% of packs have more than one breeding pair; mating in February,
     pups in April; inside the park the leading cause of death is other wolves;
     canine distemper in 2005, 2008 and 2009. The 2020 report: one pack
     (Junction Butte) raised four litters.
   - Hunting elk, success stops rising beyond four wolves (MacNulty et al.
     2012, Behavioral Ecology 23:75); hunting bison it levels off at 9 to 13
     (MacNulty et al. 2014, PLoS ONE 9:e112884).
   - On Isle Royale a wolf would eat best hunting with one partner — if there
     were no ravens. A pair loses about 37% of a moose to them, a pack of six
     17% (Vucetich, Peterson & Waite 2004, Animal Behaviour 67:1117).
   - Ravens do not trail wolves: 69 ravens and 20 wolves were tracked in
     Yellowstone, and the birds kept going back to the places where wolf kills
     are common (Loretto et al. 2026, Science 391:1151). They are common
     ravens, not crows.
   - Only 2 of the 41 wolves had met bison before they were moved; apart from
     one starving calf, the first bison kill came 25 months after the release
     (Smith et al. 2000, Journal of Mammalogy 81:1128).
   - Coyotes on the northern range fell by as much as 50% after the wolves
     came back, and have risen again in the Lamar Valley since; red foxes,
     kept low by coyotes, may have gained (National Park Service).
   - Brown bears take over wolf kills, mostly in summer, and wolves then kill
     less often, not more (Tallian et al. 2017, Proc R Soc B 284:20162368). No
     figure was found for the share of kills that bears take.
   - A wild pack is a family; the two parents share the leading and divide the
     work (Mech 1999, Canadian Journal of Zoology 77:1196).
   - The 26 wolves caught and collared in 2017, with sex and coat colour:
     table 3 of the Yellowstone Wolf Project annual report 2017. Males 10 black
     and 3 grey, females 7 black and 6 grey.
   - A black coat is a 3-letter deletion in one gene (CBD103, the K locus),
     dominant, and it came into wolves from dogs (Anderson et al. 2009, Science
     323:1339). Of 261 matings in the park, 1995-2015, 63.6% were between a
     grey and a black wolf, either way round; 45% of the wolves were black
     (Hedrick, Smith & Stahler 2016, Evolution 70:757). Black wolves come
     through distemper outbreaks better (Cubaynes et al. 2022, Science 378:300).
   - 94 known wolves hunting elk: bigger wolves were better at pulling an elk
     down and no better at picking one out once over about 39 kg; males
     outperformed females at attacking, selecting and killing (MacNulty et al.
     2009, Journal of Animal Ecology 78:532). Males are the ones who take on
     rival packs, sixteen years of encounters, 1995-2011 (Cassidy et al. 2017,
     Behavioural Processes 136:64).
   - In the hunting season of 2021-22, 25 wolves of park packs were killed
     outside the park line, about a fifth of the park's wolves (Associated
     Press and NPR, 2022).
   ========================================================================== */
(() => {
const A1 = ANS(1), A2 = ANS(2), A3 = ANS(3), A4 = ANS(4), A5 = ANS(5);
const MAP = 'https://meridian-one-jet.vercel.app/goals-map-15-18.html';
const INK = '#161925', DIM = '#767191', LEAF = '#5B9E22', AMB = '#B8860B', AMBINK = '#7A5B00', VIO = '#7733FF';

/* a line of text inside a picture */
const tx = (x, y, s, o) => `<text x="${x}" y="${y}" ${o && o.anchor ? `text-anchor="${o.anchor}"` : ''} style="font:${(o && o.w) || 700} ${(o && o.size) || 10}px ${(o && o.mono) ? 'var(--mono)' : 'var(--ui)'};fill:${(o && o.fill) || DIM};letter-spacing:${(o && o.ls) || '.03em'}">${esc(s)}</text>`;

/* ======================= stage 1 · the pack ======================= */

const SIZES = [
  { n: 2, said: exact(A1, 'they never get packs bigger than two') },
  { n: 4, said: exact(A1, 'around four for elk hunting') },
  { n: 8, said: exact(A1, 'eight for buffalo hunting') },
  { n: 30, said: exact(A1, 'packs as large as 30 wolves') },
];
const pct = n => (Math.round(1000 / n) / 10).toString();

function packScene(n) {
  const w = 640, h = 236;
  let g = `<rect width="${w}" height="${h}" fill="#F7F5FC"/>`;
  /* the wolves: up to eight in one row; thirty in the small groups the sheet describes */
  const spots = [];
  if (n <= 8) {
    const gap = 52, x0 = w / 2 - (n - 1) * gap / 2;
    for (let i = 0; i < n; i++) spots.push([x0 + i * gap, 62]);
  } else {
    const groups = [4, 4, 4, 4, 4, 4, 4, 2];          /* 30 wolves */
    groups.forEach((k, gi) => {
      const row = gi < 4 ? 0 : 1, col = gi % 4;
      for (let i = 0; i < k; i++) spots.push([52 + col * 150 + (i % 2) * 30 + Math.floor(i / 2) * 44, 40 + row * 50 + (i % 2) * 14]);
    });
  }
  spots.forEach(([x, y]) => { g += em('🐺', x, y, n <= 8 ? 30 : 20); });
  g += tx(20, 20, n + (n === 1 ? ' WOLF' : ' WOLVES'), { size: 10.5 });
  /* one kill, cut into n equal shares */
  const bx = 40, by = 150, bw = 560, bh = 34, sw = bw / n;
  g += tx(bx, by - 10, 'ONE KILL, SHARED EQUALLY', { size: 10 });
  g += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="8" fill="#fff" stroke="#C2C6D1" stroke-width="1.5"/>`;
  g += `<rect x="${bx}" y="${by}" width="${Math.max(sw, 3)}" height="${bh}" rx="${sw > 16 ? 8 : 2}" fill="${VIO}"/>`;
  for (let i = 1; i < n; i++) g += `<path d="M${bx + i * sw} ${by} v${bh}" stroke="#C2C6D1" stroke-width="1"/>`;
  g += tx(bx, by + bh + 22, `ONE WOLF'S SHARE: 1 KILL ÷ ${n} = ${pct(n)}% OF IT`, { size: 12, fill: '#5B21B6' });
  return svgWrap(w, h, g, `A pack of ${n} wolves, and one kill cut into ${n} equal shares: each wolf gets ${pct(n)} per cent.`);
}

/* ======================= stage 2 · the count ======================= */

/* wolves at the end of each year: Yellowstone Wolf Project annual reports */
const COUNTS = [[1995, 21], [1996, 51], [1997, 86], [1998, 112], [1999, 118], [2000, 119], [2001, 132], [2002, 148], [2003, 174],
  [2004, 171], [2005, 118], [2006, 136], [2007, 171], [2008, 124], [2009, 96], [2010, 97], [2011, 98], [2012, 83], [2013, 95],
  [2014, 104], [2015, 98], [2016, 108], [2017, 97], [2018, 80], [2019, 94], [2020, 123], [2021, 97], [2022, 108], [2023, 124],
  [2024, 108], [2025, 84]];
const PEAK = COUNTS.reduce((a, b) => (b[1] > a[1] ? b : a));
const SINCE = 2009;                                  /* the first year of the run that stays in the band */
const BAND = COUNTS.filter(c => c[0] >= SINCE).map(c => c[1]);
const LOW = Math.min(...BAND), HIGH = Math.max(...BAND);
const LAST = COUNTS[COUNTS.length - 1][0];
const SHEET_YEARS = +exact(A2, 'for the last 19 years').match(/\d+/)[0];     /* 19 */
const BAND_FROM = LAST + 1 - SHEET_YEARS;            /* the last 19 years, counted back from the newest count */

function countScene(x) {
  const w = 640, h = 320, x0 = 44, x1 = 618, y0 = 34, y1 = 266;
  const X = yr => x0 + (yr - 1995) / (LAST - 1995) * (x1 - x0);
  const Y = v => y1 - v / 200 * (y1 - y0);
  let g = `<rect width="${w}" height="${h}" fill="#fff"/>`;
  [0, 50, 100, 150, 200].forEach(v => {
    g += `<path d="M${x0} ${Y(v)} H${x1}" stroke="#E7E3F2" stroke-width="1"/><text class="axis" x="${x0 - 7}" y="${Y(v) + 3.5}" text-anchor="end">${v}</text>`;
  });
  for (let yr = 1995; yr <= LAST; yr += 5) g += `<text class="axis" x="${X(yr)}" y="${y1 + 16}" text-anchor="middle">${yr}</text>`;
  g += tx(x0, 18, 'WOLVES AT THE END OF EACH YEAR', { size: 10 });
  /* who could still be alive: the wolves brought from Canada */
  if (x.life) {
    const xe = X(2008.5);
    g += `<rect x="${x0}" y="${y0}" width="${xe - x0}" height="${y1 - y0}" fill="#F1EAFF" opacity=".75"/>
      <path d="M${xe} ${y0} V${y1}" stroke="${VIO}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    g += tx(165, y1 - 22, 'WOLVES FROM CANADA', { size: 9, fill: '#5B21B6' });
    g += tx(165, y1 - 10, 'COULD STILL BE ALIVE', { size: 9, fill: '#5B21B6' });
    g += tx(xe + 8, y1 - 10, 'NO WOLF BROUGHT FROM CANADA IS LEFT', { size: 9, fill: '#5B21B6' });
  }
  /* the sheet's band */
  if (x.band) {
    g += `<rect x="${X(BAND_FROM)}" y="${Y(120)}" width="${x1 - X(BAND_FROM)}" height="${Y(80) - Y(120)}" fill="#FFF3C4" stroke="${AMB}" stroke-width="1.5" stroke-dasharray="5 4"/>`;
    g += tx((X(SINCE) + x1) / 2, Y(66) + 32, 'THE SHEET: 80 TO 120, THE LAST 19 YEARS', { size: 9, fill: AMBINK, anchor: 'middle' });
  }
  if (x.peak) {
    g += `<path d="M${x0} ${Y(180)} H${x1}" stroke="${AMB}" stroke-width="1.5" stroke-dasharray="5 4"/>`;
    g += tx(x1 - 4, Y(180) - 6, 'THE SHEET: AROUND 180', { size: 9, fill: AMBINK, anchor: 'end' });
  }
  /* the count: dashed while the reports counted the whole Yellowstone area */
  const pts = c => c.map(([yr, v]) => `${X(yr).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  g += `<polyline points="${pts(COUNTS.filter(c => c[0] <= 2000))}" fill="none" stroke="${LEAF}" stroke-width="2.2" stroke-dasharray="4 4"/>`;
  g += `<polyline points="${pts(COUNTS.filter(c => c[0] >= 2000))}" fill="none" stroke="${LEAF}" stroke-width="2.4" stroke-linejoin="round"/>`;
  COUNTS.forEach(([yr, v]) => { g += `<circle cx="${X(yr)}" cy="${Y(v)}" r="2.6" fill="${LEAF}"/>`; });
  if (x.peak) {
    g += `<circle cx="${X(PEAK[0])}" cy="${Y(PEAK[1])}" r="7" fill="none" stroke="${LEAF}" stroke-width="2"/>`;
    g += tx(X(PEAK[0]), Y(PEAK[1]) - 13, `${PEAK[1]} · ${PEAK[0]}`, { size: 10, fill: '#3D6B14', anchor: 'middle' });
  }
  if (x.band) {
    g += `<path d="M${X(SINCE)} ${Y(72)} V${Y(66)} H${x1} V${Y(72)}" fill="none" stroke="${LEAF}" stroke-width="1.5"/>`;
    g += tx((X(SINCE) + x1) / 2, Y(66) + 14, `THE COUNT: ${LOW} TO ${HIGH} SINCE ${SINCE}`, { size: 9, fill: '#3D6B14', anchor: 'middle' });
  }
  if (x.start) {
    g += `<path d="M${X(1995)} ${y1 + 22} V${y1 + 26} H${X(1997)} V${y1 + 22}" fill="none" stroke="${LEAF}" stroke-width="1.5"/>`;
    g += tx(x0, y1 + 40, 'THE COUNT: 14 + 17, THEN 10, BROUGHT IN', { size: 9, fill: '#3D6B14' });
    g += tx(x0 + 250, y1 + 40, '· THE SHEET: 13 + 13', { size: 9, fill: AMBINK });
  }
  return svgWrap(w, h, g, 'A chart of the number of wolves counted at the end of each year from 1995 to ' + LAST +
    ', with the numbers of the sheet laid over it where the player has asked for them.');
}

/* ======================= stage 3 · the food web ======================= */

function box(x, y, w, h, label, o) {
  o = o || {};
  const off = !!o.off;
  const lines = Array.isArray(label) ? label : [label];
  let g = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${off ? '#F4F4F7' : (o.fill || '#fff')}" stroke="${off ? '#C2C6D1' : (o.stroke || '#9AA3B5')}" stroke-width="${o.sw || 1.8}" ${off ? 'stroke-dasharray="5 4"' : ''}/>`;
  const ty = y + h / 2 - (lines.length - 1) * 6 + (o.dots ? -7 : 0);
  lines.forEach((ln, i) => { g += `<text x="${x + w / 2}" y="${ty + 4 + i * 12}" text-anchor="middle" style="font:800 ${o.size || 11}px var(--ui);fill:${off ? '#9AA3B5' : (o.ink || INK)};letter-spacing:.05em">${esc(ln)}</text>`; });
  if (o.dots) {
    const d = 11, x0 = x + w / 2 - (o.dots - 1) * d / 2;
    for (let i = 0; i < o.dots; i++) g += `<circle cx="${x0 + i * d}" cy="${y + h - 13}" r="4" fill="${o.dotfill || '#B05684'}"/>`;
  }
  return g;
}
function arrow(x1, y1, x2, y2, label, o) {
  o = o || {};
  const col = o.col || '#55627A';
  const a = Math.atan2(y2 - y1, x2 - x1), hx = x2 - 9 * Math.cos(a), hy = y2 - 9 * Math.sin(a);
  let g = `<path d="M${x1} ${y1} L${hx} ${hy}" stroke="${col}" stroke-width="2" ${o.dash ? 'stroke-dasharray="5 4"' : ''}/>
    <path d="M${x2} ${y2} L${hx - 5 * Math.sin(a)} ${hy + 5 * Math.cos(a)} L${hx + 5 * Math.sin(a)} ${hy - 5 * Math.cos(a)} Z" fill="${col}"/>`;
  if (label) {
    const lx = (x1 + x2) / 2 + (o.dx || 0), ly = (y1 + y2) / 2 + (o.dy || -5);
    g += `<text x="${lx}" y="${ly}" text-anchor="${o.anchor || 'middle'}" style="font:600 10.5px var(--mono);fill:${col}">${esc(label)}</text>`;
  }
  return g;
}

function webScene(x) {
  const w = 640, h = 340, out = x.out;
  let g = `<rect width="${w}" height="${h}" fill="#F9FBF4"/>`;
  /* prey, on the left: tap them */
  const prey = (k, y, name) => {
    const seen = x.prey[k];
    const inner = box(20, y, 112, 44, name, { stroke: seen ? LEAF : '#9AA3B5', fill: seen ? '#E2FDC7' : '#fff', sw: seen ? 2.4 : 1.8 });
    return out ? box(20, y, 112, 44, name) : hot('prey', inner, `data-k="${k}"`, `${name.toLowerCase()}: who taught the wolves to hunt it?`);
  };
  g += prey('elk', 30, 'ELK') + prey('bison', 104, 'BISON');
  /* wolves, and what they kill */
  g += box(184, 56, 124, 56, out ? 'NO WOLVES' : 'WOLVES', { off: out, fill: '#F1EAFF', stroke: VIO, ink: '#5B21B6', size: 13, sw: 2.4 });
  g += box(356, 62, 92, 44, out ? 'NO KILLS' : 'THE KILL', { off: out, fill: '#FFF6DC', stroke: AMB, ink: AMBINK });
  /* who lives off the kill: the verb of the sheet stands over each name */
  const eater = (y, verb, name) => {
    let b = box(494, y, 132, 46, name, { off: out, size: name.length > 14 ? 9.5 : 11 });
    return b + `<text x="${494 + 66}" y="${y - 5}" text-anchor="middle" style="font:600 10.5px var(--mono);fill:${out ? '#B6BCC9' : '#55627A'}">${verb}</text>`;
  };
  g += eater(28, 'eaten by', 'SCAVENGER BIRDS') + eater(100, 'stolen by', 'BEARS') + eater(172, 'eaten by', ['BUGS AND SMALL', 'ORGANISMS']);
  /* coyotes and foxes */
  g += box(184, 204, 124, 60, 'COYOTES', { dots: out ? 8 : 4, dotfill: '#C2374B' });
  g += box(20, 262, 130, 60, 'FOXES', { dots: out ? 3 : 6, dotfill: '#E8590C' });
  if (!out) {
    g += arrow(184, 74, 134, 56, 'hunt', { dy: -8 });
    g += arrow(184, 96, 134, 122, 'hunt', { dy: 17 });
    g += arrow(308, 84, 354, 84, 'kill', { dy: -8 });
    g += arrow(448, 72, 492, 54, '') + arrow(448, 86, 492, 120, '') + arrow(448, 98, 492, 190, '');
    g += arrow(246, 112, 246, 202, 'hunt: competition', { dx: 8, dy: 4, anchor: 'start' });
  }
  g += arrow(184, 246, 152, 276, 'eat', { dy: -10, dx: -12 });
  g += `<circle cx="366" cy="276" r="4" fill="#C2374B"/><circle cx="366" cy="296" r="4" fill="#E8590C"/>`;
  g += tx(378, 280, 'COYOTES, BY THE SHEET', { size: 9.5 }) + tx(378, 300, 'FOXES, BY THE BUILDER', { size: 9.5 });
  g += tx(366, 324, out ? 'WITH NO WOLVES' : 'WITH WOLVES · TAP THE ELK AND THE BISON', { size: 9.5, fill: out ? '#B23A3A' : '#3D6B14' });
  return svgWrap(w, h, g, out
    ? 'The food web with the wolves taken out: eight dots of coyotes, three of foxes, and no kills for the birds, the bears and the bugs.'
    : 'The food web of the answer: wolves hunt elk and bison and hunt coyotes; coyotes eat foxes; the kill is eaten by birds, stolen by bears and eaten by bugs.');
}

/* ten kills, by the sheet's own two numbers: bears take more than half */
const BEAR_TAKES = [0, 2, 3, 5, 7, 8];                 /* six of the ten: the builder's choice of which */
function killsScene(served) {
  const w = 640, h = 132;
  let g = `<rect width="${w}" height="${h}" fill="#fff"/>` + tx(20, 20, 'TEN KILLS', { size: 10 });
  for (let i = 0; i < 10; i++) {
    const cx = 50 + i * 60, bear = BEAR_TAKES.includes(i);
    g += `<rect x="${cx - 24}" y="34" width="48" height="48" rx="10" fill="${!served ? '#FFF6DC' : bear ? '#FBEFF5' : '#CBF7ED'}" stroke="${!served ? AMB : bear ? '#B05684' : '#0B8A75'}" stroke-width="1.8"/>`;
    g += `<text x="${cx}" y="63" text-anchor="middle" style="font:800 13px var(--ui);fill:${!served ? AMBINK : bear ? '#8A3A63' : '#064F43'}">${i + 1}</text>`;
    if (served) {
      g += `<text x="${cx}" y="100" text-anchor="middle" style="font:700 9.5px var(--ui);fill:${bear ? '#8A3A63' : '#064F43'};letter-spacing:.04em">${bear ? 'BEAR' : 'WOLVES'}</text>`;
      g += `<text x="${cx}" y="113" text-anchor="middle" style="font:600 9px var(--ui);fill:${DIM}">${bear ? 'took it' : 'finished it'}</text>`;
    }
  }
  return svgWrap(w, h, g, served ? 'Ten kills: a bear took six of them, the wolves finished four.' : 'Ten kills, not yet shared out.');
}

/* ======================= stage 4 · the pair and the rest ======================= */

function pairScene(x) {
  const w = 640, h = 232;
  let g = `<rect width="${w}" height="${h}" fill="#F7F5FC"/>`;
  const tok = (cx, cy, label, ring) =>
    (ring ? `<circle cx="${cx}" cy="${cy}" r="29" fill="none" stroke="${AMB}" stroke-width="3"/>` : '') +
    `<circle cx="${cx}" cy="${cy}" r="22" fill="#fff" stroke="${VIO}" stroke-width="2.2"/>
     <text x="${cx}" y="${cy + 5}" text-anchor="middle" style="font:800 14px var(--ui);fill:#5B21B6">${label}</text>`;
  g += tx(20, 22, 'THE BREEDING PAIR', { size: 10 });
  g += tok(262, 62, 'M', x.head === 'm') + tok(378, 62, 'F', x.head === 'f');
  g += tx(262, 104, 'MALE', { size: 9, anchor: 'middle' }) + tx(378, 104, 'FEMALE', { size: 9, anchor: 'middle' });
  if (x.head === 'both') g += `<rect x="222" y="26" width="196" height="72" rx="36" fill="none" stroke="${AMB}" stroke-width="3"/>`;
  if (x.head) g += tx(x.head === 'm' ? 262 : x.head === 'f' ? 378 : 320, 120, x.head === 'both' ? 'EQUAL' : 'HEAD OF THE PACK', { size: 9.5, fill: AMBINK, anchor: 'middle' });
  g += tx(20, 150, 'EVERYBODY ELSE', { size: 10 });
  g += `<path d="M96 186 H548" stroke="#C2C6D1" stroke-width="2"/>`;
  for (let i = 0; i < 6; i++) {
    const cx = 96 + i * 90.4;
    g += `<circle cx="${cx}" cy="186" r="19" fill="#fff" stroke="#9AA3B5" stroke-width="2"/>
      <text x="${cx}" y="191" text-anchor="middle" style="font:800 13px var(--ui);fill:${x.numbered ? INK : '#C2C6D1'}">${x.numbered ? i + 3 : '?'}</text>`;
  }
  if (x.numbered) g += tx(96 - 19, 222, 'OLDEST', { size: 9 }) + tx(548 + 19, 222, 'YOUNGEST', { size: 9, anchor: 'end' });
  return svgWrap(w, h, g, 'A pack of eight: the breeding male and female above, six other wolves in a line below' +
    (x.numbered ? ', numbered three to eight.' : '.'));
}

const SECOND_LITTER = 6;                              /* the year in ten with a second litter: the builder's choice */
function yearsScene() {
  const w = 640, h = 112;
  let g = `<rect width="${w}" height="${h}" fill="#fff"/>` + tx(20, 20, 'TEN YEARS OF ONE PACK · FEBRUARY: MATING · APRIL: PUPS', { size: 10 });
  for (let i = 0; i < 10; i++) {
    const cx = 50 + i * 60, two = i === SECOND_LITTER;
    g += `<rect x="${cx - 24}" y="34" width="48" height="52" rx="10" fill="${two ? '#FFF3C4' : '#F1FBF7'}" stroke="${two ? AMB : '#8FD9C4'}" stroke-width="1.8"/>`;
    g += `<text x="${cx}" y="56" text-anchor="middle" style="font:800 12px var(--ui);fill:${two ? AMBINK : '#064F43'}">${two ? '2' : '1'}</text>`;
    g += `<text x="${cx}" y="72" text-anchor="middle" style="font:600 8.5px var(--ui);fill:${DIM}">${two ? 'litters' : 'litter'}</text>`;
    g += `<text x="${cx}" y="102" text-anchor="middle" class="axis">year ${i + 1}</text>`;
  }
  return svgWrap(w, h, g, 'Ten years of one pack: one litter in nine of the years, two litters in one.');
}

/* ======================= stage 5 · males and females ======================= */

/* the wolves caught and collared in 2017: number, sex, coat as written down (b black, g grey) */
const COLLARS = [['962M', 'b'], ['1047M', 'b'], ['1048M', 'b'], ['964M', 'g'], ['1051M', 'b'], ['1082M', 'b'], ['1084M', 'b'],
  ['890M', 'b'], ['1014M', 'b'], ['1107M', 'b'], ['1108M', 'b'], ['1105M', 'g'], ['1106M', 'g'],
  ['1049F', 'b'], ['963F', 'g'], ['821F', 'g'], ['1050F', 'b'], ['1083F', 'b'], ['1090F', 'b'], ['779F', 'b'],
  ['978F', 'g'], ['1091F', 'g'], ['1104F', 'b'], ['1109F', 'b'], ['907F', 'g'], ['969F', 'g']];
const sexOf = c => c[0].slice(-1);
const bySheet = c => (sexOf(c) === 'M' ? 'g' : 'b');      /* the sheet's rule: males grey, females black */
const TALLY = { Mb: 0, Mg: 0, Fb: 0, Fg: 0 };
COLLARS.forEach(c => { TALLY[sexOf(c) + c[1]]++; });
const FITS = COLLARS.filter(c => bySheet(c) === c[1]).length;

function collarScene(coat) {
  const w = 640, h = 236, GREY = '#AEB6C2', BLACK = '#1F2430';
  let g = `<rect width="${w}" height="${h}" fill="#F7F5FC"/>`;
  ['M', 'F'].forEach((sex, r) => {
    const y = 70 + r * 100;
    g += tx(20, y - 40, sex === 'M' ? '13 MALES' : '13 FEMALES', { size: 10 });
    COLLARS.filter(c => sexOf(c) === sex).forEach((c, i) => {
      const cx = 44 + i * 46;
      const col = coat === 0 ? null : (coat === 1 ? bySheet(c) : c[1]);
      g += `<circle cx="${cx}" cy="${y}" r="16" fill="${col === null ? '#fff' : col === 'b' ? BLACK : GREY}" stroke="${col === null ? '#C2C6D1' : col === 'b' ? '#000' : '#7B8594'}" stroke-width="2" ${col === null ? 'stroke-dasharray="4 3"' : ''}/>`;
      g += `<text class="cell" x="${cx}" y="${y + 31}" style="fill:${DIM}">${c[0]}</text>`;
      if (coat === 2) {
        const ok = bySheet(c) === c[1];
        g += `<text x="${cx}" y="${y - 21}" text-anchor="middle" style="font:800 12px var(--ui);fill:${ok ? '#0B8A75' : '#C2374B'}">${ok ? '✓' : '×'}</text>`;
      }
    });
  });
  g += tx(20, 226, coat === 0 ? 'NOT COLOURED YET' : coat === 1 ? 'COLOURED BY THE SHEET: MALES GREY, FEMALES BLACK'
    : '✓ THE SHEET HAD THIS ONE RIGHT · × IT DID NOT', { size: 9.5 });
  return svgWrap(w, h, g, coat === 2
    ? `Twenty-six collared wolves in their real coats: ten black and three grey males, seven black and six grey females.`
    : coat === 1 ? 'Twenty-six collared wolves coloured by the rule of the sheet: thirteen grey males and thirteen black females.'
    : 'Twenty-six collared wolves, thirteen males and thirteen females, not coloured yet.');
}

/* ======================= stage 7 · the trail ======================= */

const MODS = SHEET.modules;
const HOME = 'Evolution & ecology';
const mod = name => { if (!MODS.includes(name)) throw new Error('not a module of the map: ' + name); return name; };
/* the builder's reading: the module each answer leans on, the line that shows it, and a goal already on the map */
const READING = [
  { n: 1, mod: mod('Thinking like a scientist'), goal: ['U10.K2', 'Every study has a blind spot'],
    line: exact(A1, 'the best nutritional life in packs of around four for elk hunting'),
    why: 'Nobody can read a number like four off a wolf. Somebody watched known wolves hunt, hundreds of times, and counted which hunts ended in a kill. What kind of study is that &mdash; and what can it not show?' },
  { n: 2, mod: mod('Microbes & body systems'), goal: ['U7.K2', "Your body's standing army"],
    line: exact(A2, 'bouncing up and down'),
    why: 'What makes it bounce? Twice the count fell by more than a quarter in a single year &mdash; 2005 and 2008 &mdash; and both times a virus was going through the park: canine distemper.' },
  { n: 3, mod: mod(HOME), goal: ['U6.K4', "The planet's balance sheet"],
    line: exact(A3, 'Wolves contribute to the food chain accidentally'),
    why: 'Home. Who eats whom, and who lives off whose kill, is this module &mdash; and this trainer already stands in it.' },
  { n: 4, mod: mod('Division & inheritance'), goal: ['U4.K1', 'Two kinds of you'],
    line: exact(A4, 'The breeding pair is the only breeding pair in the pack'),
    why: 'If only two wolves breed, only their germ cells reach the next generation, and the rest of the pack are brothers and sisters. What does that do to a population that started from 41 animals?' },
  { n: 5, mod: mod('Molecular genetics'), goal: ['U3.K2', 'Typos, fixes and bookmarks'],
    line: exact(A5, 'as black as the night'),
    why: 'A black coat is three letters missing from one gene. Why would a mutation like that spread through half the wolves of a park? There is a thread from here to the virus of answer 2 &mdash; finding it is worth a station.' },
];
/* the first words of a question, to tell the rows apart: cut at the first ? , ( — and at the first " and " if that is still long */
const shortQ = n => {
  const q = ASK(n);
  let t = q.slice(0, q.search(/[?,(]|$/)).trim();
  if (t.length > 60 && t.indexOf(' and ') > 12) t = t.slice(0, t.indexOf(' and '));
  return t + (t.length < q.replace(/\?$/, '').length ? '…' : '');
};

/* ======================= the page ======================= */

const NUM_VERDICT = { yes: ['matches the count', 'v-yes'], half: ['close', 'v-half'], no: ['does not match', 'v-no'] };

boot({
  fresh: () => ({ sizes: [], size: null, qa: null, qb: null,
                  start: false, peak: false, band: false, life: false,
                  prey: { elk: false, bison: false }, out: false, wasOut: false, served: false,
                  head: null, numbered: false, years: false,
                  coat: 0, weighed: false, def: false, hunt: false,
                  cur: 1, mods: {}, tcmp: false }),
  sheetSeams: [],
  sheetNote: `The sheet has no title: this page is called ${iq(SHEET.title)} after the name of the file it came in. And the answers explain &mdash; they do not say what a player should do. So every move in this trainer is the builder&rsquo;s, made out of your own numbers and sentences, and each stage says where the builder had to add something.`,

  groupsLede: 'Eight questions came up while your sheet was being built. They are not eight mistakes: <b>one</b> of them is a slip, and the rest are steps to add, a choice to make and numbers to set against the count. Answering one means changing a line <i>or</i> saying why it is right as it stands &mdash; both count the same.',
  groups: [
    { key: 'A', name: 'One real slip', cards: ['coat'],
      note: 'A line that the wolves themselves contradict. Two minutes to fix, and the true story is better than the one on the sheet.' },
    { key: 'B', name: 'Two of your lines disagree', cards: ['head'],
      note: 'Not a biology mistake: two sentences of the sheet pull in different directions. Choose one, or say when each is true.' },
    { key: 'C', name: 'A step is missing', cards: ['four', 'fear'],
      note: 'What you wrote may well be right. The step that would make a reader believe it is not on the sheet yet.' },
    { key: 'D', name: 'Good reasoning — set it against the count', cards: ['taught', 'hunt', 'sources'],
      note: 'Your idea makes sense. People have been counting these wolves for thirty years, and the count has a say.' },
    { key: 'E', name: 'This is what the project is for', cards: ['trail'],
      note: 'Five answers want to become a trail across the map. That part is still yours to do.' },
  ],

  stages: [
    /* ---------------- 1 · the pack ---------------- */
    {
      key: 'pack', label: 'The pack', title: 'Answer 1 — how big is a pack?',
      ask: ASK(1), src: 'Answer 1, as handed in', line: A1,
      note: 'The answer names four pack sizes and gives one rule about food. Set each size and watch what the rule does with it.',
      done: () => S.x.sizes.length === SIZES.length && S.x.qa === 0 && S.x.qb === 1,
      html() {
        const x = S.x, all = x.sizes.length === SIZES.length;
        let out = `<p class="lead">Four pack sizes stand on your sheet. Tap each one.</p>
          <div class="steps">${SIZES.map((z, i) =>
            `<button type="button" class="pick${x.size === i ? ' on' : ''}${x.sizes.includes(i) ? ' seen' : ''}" data-act="size" data-i="${i}"><b>${z.n}</b><span class="vt">${esc(z.said)}</span></button>`).join('')}</div>`;
        out += packScene(x.size === null ? 1 : SIZES[x.size].n);
        out += `<div class="cap">${x.size === null
          ? 'One wolf alone gets the whole kill. Now try the sizes of the sheet.'
          : `Your rule: ${iq(exact(A1, 'when you have smaller numbers, when you kill something, everybody gets a very large share'))} &mdash; with ${SIZES[x.size].n} wolves, ${pct(SIZES[x.size].n)}% of a kill each.` +
            (SIZES[x.size].n === 30 ? ` And your way out for a pack this size: ${iq(exact(A1, 'split up into smaller groups patrolling the territory'))}.` : '')}
          &nbsp; <b>${x.sizes.length} / ${SIZES.length} tried.</b></div>`;
        out += guess('The sheet gives no weights and no kilograms of meat. The bar divides one kill by the number of wolves and does nothing else: it draws your sentence about the share, and no more than that. The thirty are drawn in small groups because the last lines of the answer say that is how a large pack spends its time.');
        if (!all) return out;
        const opts = (act, pick, right) => `<div class="steps">${SIZES.map((z, i) =>
          `<button type="button" class="pick${pick === i ? (i === right ? ' right' : ' wrong') : ''}" data-act="${act}" data-i="${i}" ${pick === right ? 'disabled' : ''}><b>${z.n}</b></button>`).join('')}</div>`;
        out += `<p class="lead"><b>1.</b> On the bar, which of the four packs gives each wolf the biggest share?</p>` + opts('qa', x.qa, 0);
        if (x.qa !== null) out += `<div class="cap ${x.qa === 0 ? 'good' : 'bad'}">${x.qa === 0 ? 'Yes: the pair. Half a kill each.' : 'Look at the bar again: a share is one kill divided by the number of wolves.'}</div>`;
        if (x.qa === 0) {
          out += `<p class="lead"><b>2.</b> And which pack does the sheet call the best fed, when the prey is elk?</p>` + opts('qb', x.qb, 1);
          if (x.qb !== null) out += `<div class="cap ${x.qb === 1 ? 'good' : 'bad'}">${x.qb === 1 ? `Yes: ${iq(exact(A1, 'around four for elk hunting'))}.` : 'Read the third paragraph of the answer again.'}</div>`;
        }
        if (x.qa === 0 && x.qb === 1) {
          out += `<div class="cap">By the bar, the best-fed pack is the pair. By the sheet, it is four. Something stands between the two, and the sheet does not say what.</div>` + seam('four');
        }
        return out;
      },
      on(act, el) {
        const x = S.x, i = +el.dataset.i;
        if (act === 'size') { x.size = i; if (!x.sizes.includes(i)) x.sizes = x.sizes.concat([i]); }
        else if (act === 'qa' && x.qa !== 0) x.qa = i;
        else if (act === 'qb' && x.qb !== 1) x.qb = i;
        else return false;
      },
    },

    /* ---------------- 2 · the count ---------------- */
    {
      key: 'count', label: 'The count', title: 'Answer 2 — how many, and why afraid?',
      ask: ASK(2), src: 'Answer 2, as handed in', line: A2,
      note: 'The answer has three numbers and one reason. Lay the numbers over the count that has been kept since 1995, then look at the reason.',
      done: () => S.x.start && S.x.peak && S.x.band && S.x.life,
      html() {
        const x = S.x, three = x.start && x.peak && x.band;
        const b = (act, on, head, said) => `<button type="button" class="pick${on ? ' seen' : ''}" data-act="${act}"><b>${head}</b><span class="vt">${esc(said)}</span></button>`;
        let out = `<p class="lead">Tap each of your three numbers to lay it over the count.</p>
          <div class="steps">
            ${b('start', x.start, 'Where it started', exact(A2, 'started out of two groups of 13'))}
            ${b('peak', x.peak, 'The peak', exact(A2, 'the peak was around 180'))}
            ${b('band', x.band, 'The last 19 years', exact(A2, 'between 80 and 120'))}
          </div>` + countScene(x);
        let said = '';
        if (x.start) said += `<li><b class="h">Where it started</b>The sheet: ${iq(exact(A2, 'started out of two groups of 13'))} &mdash; 26 wolves. <span class="cnt">The count:</span> 14 came in January 1995 and 17 in January 1996, all from Canada, and 10 more from Montana in 1997.</li>`;
        if (x.peak) said += `<li><b class="h">The peak</b>The sheet: ${iq(exact(A2, 'the peak was around 180'))}. <span class="cnt">The count:</span> ${PEAK[1]}, at the end of ${PEAK[0]}.</li>`;
        if (x.band) said += `<li><b class="h">The last 19 years</b>The sheet: ${iq(exact(A2, 'between 80 and 120'))}, ${iq(exact(A2, 'for the last 19 years'))}. <span class="cnt">The count:</span> ${LOW} at the lowest and ${HIGH} at the highest &mdash; from ${SINCE} on, which is ${LAST - SINCE + 1} years. Nineteen years back there were ${COUNTS.find(c => c[0] === BAND_FROM)[1]}.</li>`;
        if (said) out += `<ul class="said">${said}</ul>`;
        out += guess('The green line is not on your sheet. The builder drew it from the count the Yellowstone Wolf Project publishes at the end of every year, so that your numbers have something to stand next to. Up to 1999 (the dashed part) the reports counted the whole Yellowstone area; from 2000, the park.');
        if (!three) return out;
        out += `<div class="cap good">Three numbers, and all three land close to the count. Stage 6 goes through every number of the sheet in turn.</div>
          <h3 class="sub">And the reason</h3>
          ${sq(cut(A2, 'The wolf population in Yellowstone are scared of humans', 'outside of a few refuges.'), 'Answer 2')}
          <div class="scenebtns"><button type="button" class="act" data-act="life" ${x.life ? 'disabled' : ''}>How long does a wolf from Canada last?</button></div>`;
        if (x.life) {
          out += `<div class="cap">A wolf in the park lives four or five years; the oldest one known lived twelve and a half. The last wolves from Canada arrived in January 1996 &mdash; so by 2008, at the very latest, every one of them was dead. To the right of the violet line there is no wolf left that ever lived in Canada: these wolves were born here.</div>` +
            guess('The lifetimes are from the National Park Service, not from your sheet.') + seam('fear');
        }
        return out;
      },
      on(act) {
        const x = S.x;
        if (act === 'start' || act === 'peak' || act === 'band') { if (x[act]) return false; x[act] = true; }
        else if (act === 'life' && x.start && x.peak && x.band && !x.life) x.life = true;
        else return false;
      },
    },

    /* ---------------- 3 · the food web ---------------- */
    {
      key: 'web', label: 'The food web', title: 'Answer 3 — who eats whom, and who eats the kill',
      ask: ASK(3), src: 'Answer 3, as handed in', line: A3,
      note: 'The answer is a food web in words. Here it is drawn, with your own verbs on the arrows. Tap the prey, take the wolves out as the answer does, and then follow ten kills.',
      done: () => S.x.prey.elk && S.x.prey.bison && S.x.wasOut && !S.x.out && S.x.served,
      html() {
        const x = S.x, both = x.prey.elk && x.prey.bison;
        let out = webScene(x) +
          `<div class="scenebtns"><button type="button" class="act${x.out ? ' alt' : ''}" data-act="out">${x.out ? 'Put the wolves back' : 'Take the wolves out'}</button></div>`;
        if (x.out) {
          out += `<div class="cap bad">${iq(exact(A3, 'with no wolves, the coyote population doubles'))} &mdash; four dots have become eight. ${iq(exact(A3, 'So it makes the fox population go down'))}. And the kills are gone, with everything that ate from them: ${iq(exact(A3, 'Wolves contribute to the food chain accidentally'))}.</div>`;
        } else if (x.prey.elk || x.prey.bison) {
          out += `<div class="cap">On the menu: ${iq(exact(A3, 'the adult wolves specifically hunt bison and elk'))}. ${both ? '' : 'Tap the other one too.'}</div>`;
        }
        out += guess('How far the foxes go down the sheet does not say: the builder halved them to have something to draw. Every word on an arrow is a verb of your own.');
        if (both) out += seam('taught');
        if (x.wasOut && !x.out) {
          out += `<h3 class="sub">Follow ten kills</h3>` + killsScene(x.served) +
            `<div class="scenebtns"><button type="button" class="act" data-act="serve" ${x.served ? 'disabled' : ''}>Share out ten kills by the sheet</button></div>`;
          if (x.served) {
            out += `<div class="cap">By your numbers: ${iq(exact(A3, 'bears steal more than 50% of their kills'))} &mdash; of ten kills, at least six. That leaves four, and it fits your other line: ${iq(exact(A3, 'in less than 50% of cases actually get to finish their meals'))}. The birds were at all ten.</div>
              <div class="cap">Now take the pack of four from stage 1. The bar there promised each wolf a quarter of every kill: over ten kills, two and a half kills&rsquo; worth. With six gone to the bears it is a quarter of four &mdash; <b>one</b>.</div>
              <div class="cap good">This is the piece stage 1 was missing. Who else eats the kill decides what a share is worth, and a carcass is easier to hold with eight mouths than with two.
                <button type="button" class="ghost sm" data-act="go" data-n="1">Back to &ldquo;Why four, and not two?&rdquo;</button></div>` +
              guess('&ldquo;More than 50%&rdquo; of ten kills is six or more; the builder took six, and which six is the builder&rsquo;s choice.');
          }
        } else if (both && !x.wasOut) {
          out += `<div class="cap">Now take the wolves out, as your answer does.</div>`;
        }
        return out;
      },
      on(act, el) {
        const x = S.x;
        if (act === 'prey' && !x.out) { const k = el.dataset.k; if (x.prey[k]) return false; x.prey = Object.assign({}, x.prey, { [k]: true }); }
        else if (act === 'out') { x.out = !x.out; if (x.out) x.wasOut = true; }
        else if (act === 'serve' && x.wasOut && !x.out && !x.served) x.served = true;
        else return false;
      },
    },

    /* ---------------- 4 · the pair and the rest ---------------- */
    {
      key: 'pair', label: 'The pair', title: 'Answer 4 — who breeds, and who is above whom',
      ask: ASK(4), src: 'Answer 4, as handed in', line: A4,
      note: 'The answer is a set of rules for a pack. Build a pack of eight by them: mark its head, number the rest, then run it for ten years.',
      done: () => !!S.x.head && S.x.numbered && S.x.years,
      html() {
        const x = S.x;
        const hb = (v, t) => `<button type="button" class="pick${x.head === v ? ' on' : ''}" data-act="head" data-v="${v}"><b>${t}</b></button>`;
        let out = `<p class="lead"><b>1.</b> Mark the head of the pack.</p>
          <div class="steps">${hb('m', 'The breeding male')}${hb('f', 'The breeding female')}${hb('both', 'Both — they are equal')}</div>` + pairScene(x);
        if (x.head) {
          out += x.head === 'both'
            ? `<div class="cap">Answer 1 says so: ${iq(exact(A1, 'a head breeding pair of a pack who are equal'))}. Answer 4 does not: ${iq(exact(A4, 'One of the two wolves in the breeding pair is the head pair.'))}</div>`
            : `<div class="cap">Answer 4 allows it: ${iq(exact(A4, 'One of the two wolves in the breeding pair is the head pair.'))} ${iq(exact(A4, 'It’s regardless of sex.'))} So the builder could not tell which of the two to mark, and took your pick. Answer 1 does not allow it: there the pair are ${iq(exact(A1, 'equal'))}.</div>`;
          out += seam('head');
          out += `<p class="lead"><b>2.</b> Number the rest.</p>
            <div class="scenebtns"><button type="button" class="act" data-act="num" ${x.numbered ? 'disabled' : ''}>Number everybody else</button></div>`;
        }
        if (x.numbered) {
          out += `<div class="cap">${iq(exact(A4, 'Whoever’s the top of that group is third, and then it keeps on going up numerically.'))}</div>` +
            guess(`The sheet does not say what puts one wolf above another in the line. The builder ordered them by age, oldest first, because your answer 1 calls a pack a family &mdash; ${iq(exact(A1, 'These are usually family units'))} &mdash; and then numbers 3 to 8 are mostly the pair&rsquo;s own young of this year and the years before.`) +
            `<p class="lead"><b>3.</b> Run the pack for ten years.</p>
            <div class="scenebtns"><button type="button" class="act" data-act="years" ${x.years ? 'disabled' : ''}>Run ten years</button></div>`;
        }
        if (x.years) {
          out += yearsScene() +
            `<div class="cap">${iq(exact(A4, 'In 90% of years.'))} &mdash; nine years in ten the pair is the only one that breeds; in one year of the ten a second litter is born. ${iq(exact(A4, 'Wolves also only breed once a year.'))} &mdash; one season a year: in the park the wolves mate in February and the pups are born in April.</div>` +
            guess('Which of the ten years gets the second litter is the builder&rsquo;s choice. What the park&rsquo;s own count says about second litters is in stage 6.');
        }
        return out;
      },
      on(act, el) {
        const x = S.x;
        if (act === 'head') x.head = el.dataset.v;
        else if (act === 'num' && x.head && !x.numbered) x.numbered = true;
        else if (act === 'years' && x.numbered && !x.years) x.years = true;
        else return false;
      },
    },

    /* ---------------- 5 · males and females ---------------- */
    {
      key: 'sexes', label: 'Males & females', title: 'Answer 5 — colour, size and jobs',
      ask: ASK(5), src: 'Answer 5, as handed in', line: A5,
      note: 'The answer makes three claims about males and females. Each one is tried here on wolves that were caught, weighed and watched.',
      done: () => S.x.coat === 2 && S.x.weighed && S.x.def && S.x.hunt,
      html() {
        const x = S.x;
        let out = `<h3 class="sub">1 · The coat</h3>
          ${sq(exact(A5, 'the gray wolf males are actually gray. Well, the females are as black as the night.'), 'Answer 5')}` +
          collarScene(x.coat) +
          `<div class="scenebtns">
            <button type="button" class="act" data-act="coat1" ${x.coat === 0 ? '' : 'disabled'}>Colour them by the sheet</button>
            <button type="button" class="act alt" data-act="coat2" ${x.coat === 1 ? '' : 'disabled'}>Show the coats written down at capture</button>
          </div>`;
        if (x.coat === 1) out += `<div class="cap">By your rule: thirteen grey males, thirteen black females. Now look at the coats the people who caught them wrote down.</div>`;
        if (x.coat === 2) {
          out += `<table class="tally"><tr><th></th><th>black</th><th>grey</th></tr>
              <tr><th>13 males</th><td>${TALLY.Mb}</td><td>${TALLY.Mg}</td></tr>
              <tr><th>13 females</th><td>${TALLY.Fb}</td><td>${TALLY.Fg}</td></tr></table>
            <div class="cap bad">The rule fits ${FITS} of the ${COLLARS.length}: the ${TALLY.Mg} grey males and the ${TALLY.Fb} black females.</div>`;
        }
        out += guess('The 26 collars are not on your sheet. They are the wolves the Yellowstone Wolf Project caught and collared in 2017, with the number, the sex and the coat colour that its report for that year gives for each. The builder took one year&rsquo;s list so that the rule has real wolves to be tried on.');
        if (x.coat === 2) {
          out += seam('coat');
          out += `<h3 class="sub">2 · The size</h3>
            ${sq(exact(A5, 'The size difference is that the males are 20%  bigger than the females.'), 'Answer 5')}
            <div class="scenebtns"><button type="button" class="act" data-act="weigh" ${x.weighed ? 'disabled' : ''}>Weigh them</button></div>`;
        }
        if (x.weighed) {
          out += `<div class="bars">
              <div class="bar"><span class="bl">Male</span><span class="bt"><i style="width:100%;background:#7733FF"></i></span><span class="bv">50 kg on average</span></div>
              <div class="bar"><span class="bl">Female</span><span class="bt"><i style="width:82%;background:#B05684"></i></span><span class="bv">41 kg on average</span></div>
            </div>
            <div class="cap good">50 ÷ 41 = 1.22: the average male in the park is about 22% heavier than the average female. Your 20% holds.</div>
            <h3 class="sub">3 · The jobs</h3>
            ${sq(exact(A5, 'The males are better at defending because they’re bigger and stronger, but the females are much better at hunting because they’re a lot faster and less bulky.'), 'Answer 5')}
            <p class="lead">Two claims in one sentence. People have watched both jobs for years and kept score. Open their notebooks.</p>
            <div class="steps">
              <button type="button" class="pick${x.def ? ' seen' : ''}" data-act="def"><b>Defending the pack</b></button>
              <button type="button" class="pick${x.hunt ? ' seen' : ''}" data-act="hunt"><b>Hunting elk</b></button>
            </div>`;
          if (x.def) out += `<div class="cap good"><b>Defending.</b> It matches. Sixteen years of meetings between packs were watched, and the males were the ones who took the rivals on &mdash; a male will chase even when his own pack is outnumbered.</div>`;
          if (x.hunt) out += `<div class="cap bad"><b>Hunting.</b> It does not match. 94 wolves, each known by sight, were scored while hunting elk: the males came out ahead in all three jobs that were scored &mdash; attacking, picking an elk out of the herd, and killing it.</div>`;
          if (x.def && x.hunt) out += seam('hunt');
        }
        return out;
      },
      on(act) {
        const x = S.x;
        if (act === 'coat1' && x.coat === 0) x.coat = 1;
        else if (act === 'coat2' && x.coat === 1) x.coat = 2;
        else if (act === 'weigh' && x.coat === 2 && !x.weighed) x.weighed = true;
        else if ((act === 'def' || act === 'hunt') && x.weighed && !x[act]) x[act] = true;
        else return false;
      },
    },

    /* ---------------- 6 · the numbers: the part-by-part stage, here ---------------- */
    { builtin: 'check' },

    /* ---------------- 7 · the trail ---------------- */
    {
      key: 'trail', label: 'The trail', title: 'From five answers to a trail across the map',
      note: 'The project you were set asks for a trail of stations, each in the module it borrows from. Your five answers already lean on different parts of the map. Say which.',
      done: () => S.x.tcmp,
      html() {
        const x = S.x, all = READING.every(r => x.mods[r.n]);
        const rows = READING.map(r => {
          const mine = x.mods[r.n];
          return `<li class="${!x.tcmp && x.cur === r.n ? 'cur' : ''}">
            <button type="button" class="trow" data-act="tsel" data-n="${r.n}" ${x.tcmp ? 'disabled' : ''}>
              <span class="tq">Answer ${r.n} · ${esc(shortQ(r.n))}</span><br>${iq(r.line)}<br>
              <span class="tm chip ${mine ? 'grp g-B' : 'plain'}">${mine ? esc(mine) : 'no module yet'}</span>
            </button>
            ${x.tcmp ? `<span class="tb"><b>The builder: ${esc(r.mod)}</b> <span class="chip ${mine === r.mod ? 'v-yes' : 'plain'}">${mine === r.mod ? 'same as yours' : 'different from yours'}</span><br>${r.why}
              <br>A goal already on the map where the trail could stop: <a href="${MAP}#${r.goal[0]}" target="_blank" rel="noopener">${esc(r.goal[1])}</a>.</span>` : ''}
          </li>`;
        }).join('');
        let out = `<p class="lead">For each answer: which module of the map can it <b>not</b> be explained without? Tap an answer, then tap a module.</p>
          <ol class="trailrows">${rows}</ol>`;
        if (!x.tcmp) {
          out += `<div class="mods">${MODS.map((m, i) => `<button type="button" class="opt${x.mods[x.cur] === m ? ' on' : ''}" data-act="tmod" data-i="${i}">${esc(m)}</button>`).join('')}</div>
            <div class="scenebtns"><button type="button" class="act" data-act="tcmp" ${all ? '' : 'disabled'}>Compare with the builder</button></div>`;
        } else {
          const mineOut = READING.filter(r => x.mods[r.n] !== HOME).length, hisOut = READING.filter(r => r.mod !== HOME).length;
          out += `<div class="cap">The project asks for at least three stations outside the trail&rsquo;s home module. You put <b>${mineOut}</b> of your five answers outside ${esc(HOME)}; the builder, <b>${hisOut}</b>.</div>
            <div class="scenebtns"><button type="button" class="ghost" data-act="tagain">Choose again</button></div>` +
            guess('Which module an answer leans on is the builder&rsquo;s reading, not something the sheet says, and the line picked out of each answer is the builder&rsquo;s pick too. A different module with a reason is as good an answer as the same one.') +
            seam('trail');
        }
        return out;
      },
      on(act, el) {
        const x = S.x;
        if (act === 'tsel' && !x.tcmp) x.cur = +el.dataset.n;
        else if (act === 'tmod' && !x.tcmp) {
          x.mods = Object.assign({}, x.mods, { [x.cur]: MODS[+el.dataset.i] });
          const next = READING.find(r => !x.mods[r.n]);
          if (next) x.cur = next.n;
        }
        else if (act === 'tcmp' && READING.every(r => x.mods[r.n])) x.tcmp = true;
        else if (act === 'tagain') x.tcmp = false;
        else return false;
      },
    },
  ],

  /* ---------------- the amber cards ---------------- */

  seams: {
    four: {
      kind: 'hole', stage: 'pack', title: 'Why four, and not two?',
      body: () => `<p>Your sheet gives a rule for food:</p>
        ${sq(exact(A1, 'when you have smaller numbers, when you kill something, everybody gets a very large share and doesn’t have to eat for several days'), 'Answer 1')}
        <p>and it names the pack that is best fed:</p>
        ${sq(exact(A1, 'wolves have the best nutritional life in packs of around four for elk hunting and eight for buffalo hunting'), 'Answer 1')}
        <p>By the rule alone the best-fed pack would be the smallest one, the pair. And the pair is the pack your first paragraph describes as the worst off:</p>
        ${sq(exact(A1, 'so wolves are very stressed and unable to actually stay anywhere for a long time, so they never get packs bigger than two'), 'Answer 1')}
        <p>So something on top of the rule has to make four better than two, and eight better than four when the prey is a bison. The sheet does not say what it is. One half you can work out from the hunt itself. The other half is on your own sheet, in answer 3: look at who else eats the kill.</p>`,
      ask: 'What do a third and a fourth wolf add that makes up for the smaller share — during the hunt, and at the carcass afterwards? And why would the number be bigger for a bison than for an elk?',
      clue: 'Two wolves get a bigger share each, but \nFour is better than two for elk because \nFor a bison the number is bigger because ',
    },
    fear: {
      kind: 'hole', stage: 'count', title: 'Afraid of people — from where, and how afraid?',
      body: () => `<p>Your answer gives one cause for the fear:</p>
        ${sq(exact(A2, 'due to originally being transported from a Canadian population that’s constantly hunted'), 'Answer 2')}
        <p>The wolves that were transported have been dead for years. For today&rsquo;s wolves to be afraid for that reason, the fear has to get from one generation to the next, and the sheet does not say how: in the genes, or taught by the parents? Your own answer 3 says wolves learn from their parents what to hunt.</p>
        <p>Then one sentence pulls two ways:</p>
        ${sq(exact(A2, 'there are so many humans in Yellowstone that the wolves don’t get used to humans, but they are not completely terrified'), 'Answer 2')}
        <p>&ldquo;So many humans that&hellip;&rdquo; makes a reader expect that the wolves <i>do</i> get used to them, and your next sentence &mdash; a good chance of seeing one &mdash; says the same. Is ${iq(exact(A2, 'don’t'))} what you meant?</p>
        <p>One more thing to weigh. Hunting is not only in the past and not only in Canada. A wolf that steps over the park line can be shot today: in the winter of 2021&ndash;22 hunters killed 25 wolves of the park&rsquo;s packs just outside it, about one in five.</p>`,
      ask: 'How does the fear reach a wolf born in the park thirty years later — and which hunting matters more for it, the old one in Canada or the one at the park’s edge now? Then say in one sentence how afraid a Yellowstone wolf is of people, compared with a wolf outside.',
      clue: 'A pup born in the park could get its fear of people from \nThe hunting that matters for today’s wolves is \nCompared with wolves outside the park, a Yellowstone wolf is ',
    },
    taught: {
      kind: 'fact', stage: 'web', title: 'Who taught the first ones to hunt bison?',
      body: () => `<p>Your rule about learning:</p>
        ${sq(exact(A3, 'they’ll only hunt what their parents taught them to hunt'), 'Answer 3')}
        <p>What they hunt in Yellowstone:</p>
        ${sq(exact(A3, 'the adult wolves specifically hunt bison and elk'), 'Answer 3')}
        <p>And where they came from, in your answer 1:</p>
        ${sq(exact(A1, 'These two groups came from Canada'), 'Answer 1')}
        <p>The biologists who moved the wolves put it on record: of the 41 wolves brought to the park, only 2 had ever met a bison before. Nobody&rsquo;s parents had taught the other 39 &mdash; and the wolves of Yellowstone hunt bison. So either the rule has an exception, or ${iq(exact(A3, 'only'))} is too strong a word.</p>`,
      ask: 'Find out how long it took the new wolves to kill their first bison, and decide what your sentence should say: what does a pup learn from its parents, and what can a wolf work out for itself?',
      clue: 'The first bison was killed about \nSo wolves do not only hunt what their parents taught them: they can also \nWhat the parents do teach is ',
    },
    head: {
      kind: 'disagree', stage: 'pair', title: 'Equal — or one of the two?',
      body: () => `<p>Answer 1:</p>
        ${sq(exact(A1, 'Their structure starts out with a head breeding pair of a pack who are equal, and everybody else is under them.'), 'Answer 1')}
        <p>Answer 4:</p>
        ${sq(exact(A4, 'One of the two wolves in the breeding pair is the head pair. Of the pack. It’s regardless of sex.'), 'Answer 4')}
        <p>Both cannot stand as they are: in the first the pair lead together, in the second one of them does. Either can be defended. People who have watched wild packs for decades describe the two as parents who share the leading and divide the work between them &mdash; which is closer to your first answer. But the sheet has to choose, or say when each is true.</p>`,
      ask: 'Which is it: two equal leaders, or one head who can be of either sex? If it depends on what the pack is doing — travelling, hunting, guarding pups — say who leads what.',
      clue: 'The two breeders are \nWhen the pack travels or hunts, the one in front is usually \nWhen there are pups to guard, ',
    },
    coat: {
      kind: 'fact', stage: 'sexes', title: 'Grey males, black females?',
      body: () => `<p>The sheet:</p>
        ${sq(exact(A5, 'the gray wolf males are actually gray. Well, the females are as black as the night.'), 'Answer 5')}
        <p>The list above is real, and it says otherwise: ten of the thirteen males are black, and six of the thirteen females are grey. Coat colour does not go with sex.</p>
        <p>It goes with one gene. A wolf that carries a single copy of the black version is black, whichever sex it is, and a little under half the wolves of the park are. Here is a guess at where your idea came from: most breeding pairs in Yellowstone are one grey wolf and one black one. But the black one is the male about as often as the female.</p>`,
      ask: 'Write the first line of answer 5 again so that it is true. Then find out what a black coat is inherited with — which gene, and where the wolves got it from. It is a better story than the one on the sheet.',
      clue: 'In wolves, coat colour does not depend on \nA wolf is black if \nThe black version of the gene came into wolves from ',
    },
    hunt: {
      kind: 'fact', stage: 'sexes', title: 'Faster, so better hunters?',
      body: () => `<p>Your reasoning:</p>
        ${sq(exact(A5, 'the females are much better at hunting because they’re a lot faster and less bulky'), 'Answer 5')}
        <p>It is a real idea, and the people who watch the wolves had it too: a heavier wolf should be the stronger one at the kill and the slower one in the chase. They tested it on those 94 wolves. A bigger wolf did turn out better at pulling an elk down &mdash; and no better at picking one out of a running herd, once it weighed more than about 39 kilograms. So weight does stop helping at some point, just as you thought. But when the sexes were compared, the males were ahead in every job that was scored.</p>
        <p>The first half of your sentence stands. The second half is a good hypothesis that the count did not bear out.</p>`,
      ask: 'Keep your idea and make it exact: in which part of a hunt does being lighter help, and what did the count show about females and males? Then write the sentence again.',
      clue: 'Being lighter helps most when \nBut in the count of 94 wolves, \nSo my sentence should say ',
    },
    sources: {
      kind: 'hole', stage: 'numbers', title: 'Where did the numbers come from?',
      body: () => `<p>Most of your numbers stand up to the counts, which means you read good things. But the sheet names none of them. A number without a source cannot be checked by the next reader &mdash; and for one of yours the builder looked and found no count at all:</p>
        ${sq(exact(A3, 'bears steal more than 50% of their kills'), 'Answer 3')}
        <p>That does not make it wrong. It makes it yours to prove.</p>`,
      ask: 'Pick the three numbers you would least like to lose and write where you got each one: a page, a film, a book, a person. Then say which of the numbers marked “close” or “does not match” you will change, and to what.',
      clue: 'The 50% for the bears comes from \nMy other sources: \nI will change ',
    },
    trail: {
      kind: 'hole', stage: 'trail', title: 'Five answers are not yet a trail',
      body: () => `<p>The project you were set asks for a trail: four to six stations, each in the module it borrows from, at least three of them outside the trail&rsquo;s home module, and one station that becomes a trainer. Your sheet has five good answers instead, and all five stand under one heading: wolves.</p>
        <p>The answers already reach into other parts of the map; the list above shows where the builder thinks they do. And a station does not have to be a new dot on the map. It can be a stop at a goal that is already there, with one sentence of yours saying what the wolves borrow from it.</p>
        <p>The sheet has no name either: the page is called ${iq(SHEET.title)} after its file.</p>`,
      ask: 'Name the trail. Then list its stations — four to six, each with its module — and say which one this trainer should grow out of.',
      clue: 'My trail is called \nIts stations, and the module of each: \n1. \n2. \n3. \n4. \nThe station that becomes the trainer is ',
    },
  },

  /* ---------------- the numbers of the sheet, next to the counts ---------------- */

  check: {
    key: 'numbers', label: 'The numbers', title: 'Your numbers, next to the counts',
    note: 'These wolves have been counted, collared and followed since 1995. Here is every number of the sheet. First mark each one yourself &mdash; would you keep it as it is, or check it? Then compare.',
    lead: 'The numbers of the sheet, in the order they stand in it. For each one: would you <b>keep</b> it as it is, or <b>check</b> it?',
    yes: 'Keep it', no: 'Check it', mineYes: 'I would keep it', mineNo: 'I would check it',
    compare: 'Compare with the counts', again: 'Mark them again',
    verdict: NUM_VERDICT, file: 'THE NUMBERS, ONE BY ONE',
    score: (n, of) => `${n} of the ${of} numbers match the count as they stand.`,
  },
  cover: [
    { t: exact(A1, 'two groups of around 13'), from: A1, src: 'Answer 1', shown: 'half',
      why: 'Fourteen wolves came in January 1995 and seventeen in January 1996, all from Canada; ten more came from Montana in 1997. Forty-one in all.' },
    { t: exact(A1, 'each of around two'), from: A1, src: 'Answer 1', shown: 'no',
      why: 'The 31 wolves from Canada were held in seven pens, as groups of 6, 3 and 5 in 1995 and 4, 5, 2 and 6 in 1996 &mdash; most of them parents with their pups. One group of the seven was a pair.' },
    { t: exact(A1, 'packs as large as 30 wolves'), from: A1, src: 'Answer 1', shown: 'yes',
      why: 'And more: the Druid Peak pack reached 37 in 2001, the largest pack recorded in the park.' },
    { t: exact(A1, 'around four for elk hunting'), from: A1, src: 'Answer 1', shown: 'yes',
      why: 'This is what was measured: the chance that a hunt ends with an elk caught stops rising beyond four wolves. Note what was counted, though &mdash; kills, not meat per wolf.' },
    { t: exact(A1, 'eight for buffalo hunting'), from: A1, src: 'Answer 1', shown: 'half',
      why: 'For bison the same count levels off higher, at 9 to 13 wolves. A bison is about three times as hard to catch as an elk.' },
    { t: exact(A2, 'the peak was around 180'), from: A2, src: 'Answer 2', shown: 'yes',
      why: `${PEAK[1]} at the end of ${PEAK[0]}.` },
    { t: exact(A2, 'for the last 19 years'), from: A2, src: 'Answer 2', shown: 'half',
      why: `The count has stayed in your band since ${SINCE}: ${LAST - SINCE + 1} years to the end of ${LAST}. Nineteen years back, in ${BAND_FROM}, there were ${COUNTS.find(c => c[0] === BAND_FROM)[1]}.` },
    { t: exact(A2, 'between 80 and 120'), from: A2, src: 'Answer 2', shown: 'yes',
      why: `${LOW} at the lowest (2018) and ${HIGH} at the highest (2023).` },
    { t: exact(A3, 'the coyote population doubles'), from: A3, src: 'Answer 3', shown: 'yes',
      why: 'The same thing was counted the other way round: when the wolves came back, coyotes in the north of the park fell by as much as half. In one valley they have risen again since.' },
    { t: exact(A3, 'bears steal more than 50% of their kills'), from: A3, src: 'Answer 3', shown: 'no', verdict: ['no count found', 'v-half'],
      why: 'Bears do take wolf kills over, mostly in summer, and where they do the wolves kill less often, not more. The builder could not find how large a share of the kills it is.' },
    { t: exact(A4, 'In 90% of years'), from: A4, src: 'Answer 4', shown: 'half',
      why: 'The park&rsquo;s figure is counted by packs, not years: about a quarter of the packs have more than one breeding pair. In 2020 one pack raised four litters.' },
    { t: exact(A5, 'the males are 20%  bigger'), from: A5, src: 'Answer 5', shown: 'yes',
      why: 'An average male in the park weighs 50 kg and an average female 41 kg: 22% more.' },
  ],
  coverNote: 'Six of the twelve stand exactly as you wrote them, and four more are one word or one digit away. For a sheet written out of reading and memory that is a lot. One does not match, and for one the builder found no count. Every count here is from the Yellowstone Wolf Project&rsquo;s yearly reports, the National Park Service or the studies of the wolves; your teacher has the list.',
  coverSeams: ['sources'],

  /* ---------------- the report ---------------- */

  fits: [
    `The story at the top is right: wolves were gone from the park because people killed them &mdash; the last pack in 1926 &mdash; and they were brought back from Canada, starting in ${iq(exact(SHEET.intro, '1995'))}.`,
    `${iq(exact(A1, 'around four for elk hunting'))} is exactly what was measured in Yellowstone, and you saw the trade-off the researchers argue about: bigger packs for defence, smaller ones for the share.`,
    `${iq(exact(A1, 'These are usually family units, as they start out with one male and one female separating from two packs'))} &mdash; that is how a pack begins.`,
    `Your three population numbers land on the count: a peak near 180, and a band of 80 to 120 that the wolves have stayed in for years.`,
    `The wolves brought from Canada really were afraid of people. The report of the first two years says that at the pens they never got used to anyone coming near. And ${iq(exact(A2, 'You actually have a pretty good chance of seeing one'))} is true: Yellowstone is one of the best places in the world to see a wild wolf.`,
    `${iq(exact(A3, 'with no wolves, the coyote population doubles'))} matches what was counted when the wolves came back, and so does the direction for the foxes.`,
    `${iq(exact(A3, 'just looking at common wolf kill sites'))} &mdash; this is the newest science on the sheet. In March 2026 a study that tracked 69 of the birds and 20 wolves showed exactly that: the birds do not follow the wolves, they keep going back to the places where kills are common. One word to change: the birds at the kills are ravens, a different and bigger species than crows.`,
    `${iq(exact(A4, 'Wolves also only breed once a year.'))} True: mating in February, pups in April.`,
    `${iq(exact(A5, 'the males are 20%  bigger'))} holds, and so does the first half of your last sentence: the males are the ones who defend.`,
  ],
  answerUse: [
    { use: 'yes', note: 'Stage 1: the four pack sizes and the rule about the share.' },
    { use: 'yes', note: 'Stage 2: the three numbers laid over the count, and the reason for the fear.' },
    { use: 'yes', note: 'Stage 3: the web with your verbs on the arrows, the wolves taken out, and ten kills shared out by your two numbers.' },
    { use: 'yes', note: 'Stage 4: a pack of eight built by your rules and run for ten years.' },
    { use: 'yes', note: 'Stage 5: the coat, the size and the two jobs, each tried on real wolves.' },
  ],
  gaps: [
    { text: exact(ASK(1), 'How they keep their territory?'), src: 'Question 1',
      why: `The answer says ${iq(exact(A1, 'patrolling the territory'))} and stops there. It is worth a paragraph of its own: inside the park the commonest way for a wolf to die is to be killed by other wolves.` },
  ],
  leftover: [
    { text: exact(A4, 'like most mammals are'), src: 'Answer 4',
      why: 'A large claim in four words, and the trainer did not test it. Do most kinds of mammal live in ranked groups at all?' },
    { text: exact(A3, 'The wolves are. carnivores, so they’ll eat basically any dead things they find.'), src: 'Answer 3',
      why: 'The trainer drew the hunting and left the scavenging out. It matters, though: finding a dead animal and killing a live one are different arrows in a food web.' },
    { text: exact(A2, 'unlike in other parts of North America where you have a practically 0% chance of ever seeing one just by wandering around'), src: 'Answer 2',
      why: 'Not used, and hard to check as it stands. It would be worth a number: how many wolves are there outside the park, and over how much land?' },
  ],

  exportExtra: () => {
    const x = S.x;
    const head = { m: 'the breeding male', f: 'the breeding female', both: 'both — they are equal' }[x.head] || 'not chosen';
    return ['', 'WHAT I CHOSE ON THE WAY',
      ` - the head of the pack (stage 4): ${head}`,
      ' - the module each answer leans on (stage 7):'].concat(
      READING.map(r => `     answer ${r.n}: ${x.mods[r.n] || 'not chosen'} — the builder: ${r.mod}`));
  },
});
})();
