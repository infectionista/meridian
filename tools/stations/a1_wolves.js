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

   THIS IS THE SECOND EDITION OF THE TRAINER (30 December 2026), built after the
   teacher read the first one. The sheet is the same, word for word. Her notes,
   and what was done about each:
   - "there should not be so much plain text, it is overloading the page": the
     page is light (see engine.js). No answer is printed whole on a stage: the
     stages quote the few words they are built on. Every text here is shorter.
   - "from 'How the sheet begins' make it a dropping list and name it 'The
     student's sheet content'", at the bottom of the trainer in small print,
     with a working link to the first version beside it: that is the foot of a
     light page. The first edition stays at its own address, as it was.
   - stage 3, the ten kills: "didn't get what is going on here and nothing is
     clickable". The kills are now buttons: the player gives them to the bear,
     and two bars show what is left for one wolf.
   - stage 4, "Number the rest" and step 3: "didn't get". Each is now one
     question with its own picture beside it: which number the last wolf of
     the line gets, and in how many years of ten only the pair has pups.
   - stage 7: "radically simplify, to transfer the idea that not 100% of the
     topic can be concentrated in just one unit". One guess, then the five
     answers each with the unit it leans on. No sorting, no counting.

   The eight amber cards, in five named groups (see `groups`): only `coat` is a
   slip.
   - four    (pack)     "everybody gets a very large share" points to the pair,
                        and yet the best-fed pack is four. What a third and a
                        fourth wolf add, the sheet does not say. Half of it is
                        in answer 3 (who else eats the kill), and stage 3 sends
                        the player back here.
   - fear    (count)    The fear of people is put down to the hunted Canadian
                        population the founders came from; they have been dead
                        for years.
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
   - trail   (trail)    The sheet has no title of its own.

   Left out of this edition, and still in the first one: the sentence of
   answer 2 that pulls two ways ("so many humans … that the wolves don't get
   used to humans"), and the request to list the stations of a trail.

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
/* a question with a few answers to tap: the right one turns green and locks the row, a wrong one turns pink */
const ask3 = (act, opts, pick, right) => `<div class="steps row">${opts.map((t, i) =>
  `<button type="button" class="pick${pick === i ? (i === right ? ' right' : ' wrong') : ''}" data-act="${act}" data-i="${i}" ${pick === right ? 'disabled' : ''}><b>${esc(String(t))}</b></button>`).join('')}</div>`;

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
/* the food web of the answer, with the verbs of the sheet on the arrows; nothing in the picture is tapped */
function webScene(out) {
  const w = 640, h = 340;
  let g = `<rect width="${w}" height="${h}" fill="#F9FBF4"/>`;
  g += box(20, 30, 112, 44, 'ELK') + box(20, 104, 112, 44, 'BISON');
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
  g += tx(366, 324, out ? 'WITH NO WOLVES' : 'WITH WOLVES', { size: 9.5, fill: out ? '#B23A3A' : '#3D6B14' });
  return svgWrap(w, h, g, out
    ? 'The food web with the wolves taken out: eight dots of coyotes, three of foxes, and no kills for the birds, the bears and the bugs.'
    : 'The food web of the answer: wolves hunt elk and bison and hunt coyotes; coyotes eat foxes; the kill is eaten by birds, stolen by bears and eaten by bugs.');
}

/* ten kills, each one a button: a tap gives it to the bear, another tap gives it back to the wolves */
const KILLS = 10, PACK = 4;
const MORE_THAN_HALF = Math.floor(KILLS / 2) + 1;      /* "more than 50%" of ten kills: six or more */
const killsHtml = bear => `<div class="kills" role="group" aria-label="Ten kills">${Array.from({ length: KILLS }, (_, i) => {
  const b = bear.includes(i);
  return `<button type="button" class="kill${b ? ' bear' : ''}" data-act="kill" data-i="${i}" aria-pressed="${b}" aria-label="Kill ${i + 1}: ${b ? 'the bear takes it' : 'the wolves keep it'}">
    <span class="kn">${i + 1}</span><span class="ke">${b ? '🐻' : '🐺'}</span><span class="kw">${b ? 'bear' : 'wolves'}</span></button>`;
}).join('')}</div>`;
/* what one wolf of a pack of four eats out of a number of kills, in plain words */
const share = kept => {
  const v = kept / PACK;
  return v === 0 ? 'nothing' : `${v} kill${v === 1 ? '' : 's'}`;
};
/* how many of the wolves brought to the park had met a bison before: three answers, the last one right */
const MET = ['All 41', 'About half', 'Only 2'], MET_RIGHT = 2;

/* ======================= stage 4 · the pair and the rest ======================= */

/* These three pictures are plain boxes of the page, not drawings, so that they stay readable on a phone. */

/* the breeding pair, and which of the two (or both) the player marked as the head */
function headScene(head) {
  const tok = (v, letter, name) => `<span class="pk${head === v ? ' head' : ''}"><b>${letter}</b><i>${name}</i>${head === v ? '<em>head of the pack</em>' : ''}</span>`;
  return `<div class="packbox${head === 'both' ? ' both' : ''}" role="img" aria-label="The breeding pair, a male and a female${head ? ', with the head of the pack marked as the player chose' : ''}.">
    <span class="pkh">The breeding pair</span>
    <div class="pkrow">${tok('m', 'M', 'male')}${tok('f', 'F', 'female')}</div>
    ${head === 'both' ? '<em class="pkeq">equal</em>' : ''}</div>`;
}
/* a pack of eight in the order of the sheet: the pair are 1 and 2, the rest stand in a line from the third on */
const REST = 6;
function lineScene(numbered) {
  const rest = Array.from({ length: REST }, (_, i) => `<span class="pk plain${numbered ? '' : ' unk'}"><b>${numbered ? i + 3 : '?'}</b></span>`).join('');
  return `<div class="packbox line" role="img" aria-label="A pack of eight: the breeding pair are numbers one and two; six other wolves stand in a line${numbered ? ', numbered three to eight' : ', not numbered yet'}.">
    <div class="pkgroup"><span class="pkh">The breeding pair</span><div class="pkrow"><span class="pk"><b>1</b></span><span class="pk"><b>2</b></span></div></div>
    <div class="pkgroup"><span class="pkh">Everybody else, in a line</span><div class="pkrow">${rest}</div>
      <span class="pkends"><i>top of the rest</i><i>last</i></span></div></div>`;
}
const LAST_NUM = ['3', '6', '8'], LAST_RIGHT = 2;       /* which number the last wolf of the line gets */

/* ten years of one pack: a paw for every litter born that spring */
const YEARS = 10, SECOND_LITTER = 6;                    /* the year with a second litter: the builder's choice */
const ONLY_PAIR = ['1', '5', '9', '10'], ONLY_RIGHT = 2;  /* in how many of ten years only the pair has pups */
function yearsScene(shown) {
  const box = i => {
    const two = shown && i === SECOND_LITTER;
    return `<span class="yr${!shown ? ' blank' : two ? ' two' : ''}">
      <b class="yp">${!shown ? '?' : two ? '🐾🐾' : '🐾'}</b><i class="yw">${!shown ? '&nbsp;' : two ? 'the pair + 1 more' : 'the pair'}</i><i class="yn">year ${i + 1}</i></span>`;
  };
  return `<div class="years" role="img" aria-label="${shown
      ? 'Ten years of one pack: in nine of them one litter, the pair’s; in one year two litters, the pair’s and one more.'
      : 'Ten years of one pack, not filled in yet.'}">${Array.from({ length: YEARS }, (_, i) => box(i)).join('')}</div>` +
    (shown ? `<p class="stripnote"><span class="yp">🐾</span> = one litter of pups, born in April</p>` : '');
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

/* ======================= stage 7 · one topic, more than one unit ======================= */

const MODS = SHEET.modules;
const HOME = 'Evolution & ecology';
const mod = name => { if (!MODS.includes(name)) throw new Error('not a module of the map: ' + name); return name; };
/* the builder's reading: the unit each answer leans on, in a few words, and a goal already on the map there */
const READING = [
  { n: 1, about: 'the pack', mod: mod('Thinking like a scientist'), goal: ['U10.K2', 'Every study has a blind spot'],
    why: 'Somebody had to count hunts to find &ldquo;four&rdquo;. What can such a study show, and what not?' },
  { n: 2, about: 'the count', mod: mod('Microbes & body systems'), goal: ['U7.K2', "Your body's standing army"],
    why: 'In 2005 and 2008 the count fell by more than a quarter. Both years a virus was in the park: canine distemper.' },
  { n: 3, about: 'the food web', mod: mod(HOME), goal: ['U6.K4', "The planet's balance sheet"],
    why: 'Home: who eats whom, and who lives off whose kill.' },
  { n: 4, about: 'the pair', mod: mod('Division & inheritance'), goal: ['U4.K1', 'Two kinds of you'],
    why: 'If only two wolves breed, only their genes go on.' },
  { n: 5, about: 'males and females', mod: mod('Molecular genetics'), goal: ['U3.K2', 'Typos, fixes and bookmarks'],
    why: 'A black coat is one gene with three letters missing.' },
];
const STAY = ['All five', 'Three', 'One'];               /* the player's guess: how many answers stay in the home unit */
const AT_HOME = READING.filter(r => r.mod === HOME).length;
if (AT_HOME !== 1) throw new Error('the page says one answer stays at home; the reading says ' + AT_HOME);

/* ======================= the page ======================= */

const NUM_VERDICT = { yes: ['matches the count', 'v-yes'], half: ['close', 'v-half'], no: ['does not match', 'v-no'] };

boot({
  light: true,
  fresh: () => ({ sizes: [], size: null, qa: null, qb: null,
                  start: false, peak: false, band: false, life: false,
                  out: false, wasOut: false, bear: [], met: null,
                  head: null, last: null, only: null,
                  coat: 0, weighed: false, def: false, hunt: false,
                  stay: null }),
  sheetSeams: [],
  startNote: 'Five stages, one for each answer. Then the numbers, the map and the report.',
  startHtml: () => `<p class="lead">This trainer was built from your answers about the wolves of Yellowstone. Each stage takes one answer and lets you try it out.</p>`,
  sheetNote: `The sheet has no title: the page is called ${iq(SHEET.title)} after its file. And the answers explain, they do not say what a player should do. So every move here is the builder&rsquo;s, made from your own numbers and sentences.`,

  groupsLede: 'They are <b>not eight mistakes</b>: only <b>one</b> is a slip. To answer, change a line or say why it is right. Both count.',
  groups: [
    { key: 'A', name: 'One real slip', cards: ['coat'], note: 'The wolves themselves say otherwise. Quick to fix.' },
    { key: 'B', name: 'Two of your lines disagree', cards: ['head'], note: 'Choose one, or say when each is true.' },
    { key: 'C', name: 'A step is missing', cards: ['four', 'fear'], note: 'Probably right. One step is not on the sheet yet.' },
    { key: 'D', name: 'Set it against the count', cards: ['taught', 'hunt', 'sources'], note: 'Good reasoning, and thirty years of counting have a say.' },
    { key: 'E', name: 'Yours to name', cards: ['trail'], note: 'The sheet has no title yet.' },
  ],

  stages: [
    /* ---------------- 1 · the pack ---------------- */
    {
      key: 'pack', label: 'The pack', title: 'Answer 1 — how big is a pack?',
      ask: ASK(1),
      note: 'Your answer names four pack sizes and one rule about food.',
      done: () => S.x.sizes.length === SIZES.length && S.x.qa === 0 && S.x.qb === 1,
      html() {
        const x = S.x, all = x.sizes.length === SIZES.length;
        const n = x.size === null ? 1 : SIZES[x.size].n;
        let out = `<p class="lead"><b>1.</b> Tap each pack size from your sheet.</p>
          <div class="steps">${SIZES.map((z, i) =>
            `<button type="button" class="pick${x.size === i ? ' on' : ''}${x.sizes.includes(i) ? ' seen' : ''}" data-act="size" data-i="${i}"><b>${z.n}</b><span class="vt">${esc(z.said)}</span></button>`).join('')}</div>`;
        out += packScene(n);
        out += `<div class="cap">${x.size === null
          ? 'One wolf alone gets the whole kill.'
          : `Your rule: ${iq(exact(A1, 'everybody gets a very large share'))}. With ${n} wolves, ${pct(n)}% of a kill each.` +
            (n === 30 ? ` Your way out: ${iq(exact(A1, 'split up into smaller groups'))}.` : '')}
          <b>${x.sizes.length} / ${SIZES.length} tried.</b></div>`;
        out += guess('The bar only divides one kill by the number of wolves. The sheet gives no kilograms.');
        if (!all) return out;
        out += `<p class="lead"><b>2.</b> On the bar, which pack gives each wolf the biggest share?</p>` + ask3('qa', SIZES.map(z => z.n), x.qa, 0);
        if (x.qa !== null) out += `<div class="cap ${x.qa === 0 ? 'good' : 'bad'}">${x.qa === 0 ? 'Yes, the pair: half a kill each.' : 'Look at the bar: a share is one kill divided by the number of wolves.'}</div>`;
        if (x.qa === 0) {
          out += `<p class="lead"><b>3.</b> And which pack does your sheet call the best fed, when the prey is elk?</p>` + ask3('qb', SIZES.map(z => z.n), x.qb, 1);
          if (x.qb !== null) out += `<div class="cap ${x.qb === 1 ? 'good' : 'bad'}">${x.qb === 1 ? `Yes: ${iq(exact(A1, 'around four for elk hunting'))}.` : 'Look at the four buttons above: one of them says it.'}</div>`;
        }
        if (x.qa === 0 && x.qb === 1) out += `<div class="cap">The bar says two. The sheet says four. Something is missing between them.</div>` + seam('four');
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
      ask: ASK(2),
      note: 'Three numbers from your answer, next to the count kept since 1995.',
      done: () => S.x.start && S.x.peak && S.x.band && S.x.life,
      html() {
        const x = S.x, three = x.start && x.peak && x.band;
        const b = (act, on, head, said) => `<button type="button" class="pick${on ? ' seen' : ''}" data-act="${act}"><b>${head}</b><span class="vt">${esc(said)}</span></button>`;
        let out = `<p class="lead"><b>1.</b> Tap each number to lay it over the count.</p>
          <div class="steps">
            ${b('start', x.start, 'The start', exact(A2, 'started out of two groups of 13'))}
            ${b('peak', x.peak, 'The peak', exact(A2, 'the peak was around 180'))}
            ${b('band', x.band, 'Now', exact(A2, 'between 80 and 120'))}
          </div>` + countScene({ start: x.start, peak: x.peak, band: x.band });
        let said = '';
        if (x.start) said += `<li><b class="h">The start</b><span class="cnt">The count:</span> 14 wolves in 1995 and 17 in 1996, from Canada. Then 10 from Montana.</li>`;
        if (x.peak) said += `<li><b class="h">The peak</b><span class="cnt">The count:</span> ${PEAK[1]}, in ${PEAK[0]}.</li>`;
        if (x.band) said += `<li><b class="h">Now</b><span class="cnt">The count:</span> ${LOW} to ${HIGH} since ${SINCE}. That is ${LAST - SINCE + 1} years; your sheet says ${iq(exact(A2, 'for the last 19 years'))}.</li>`;
        if (said) out += `<ul class="said">${said}</ul>`;
        out += guess('The green line is not on your sheet. It is the count the Yellowstone Wolf Project publishes every year. The dashed part, to 1999, counted the whole Yellowstone area.');
        if (!three) return out;
        out += `<div class="cap good">All three land close to the count.</div>
          <p class="lead"><b>2.</b> Why are they afraid of people? Your sheet: ${iq(exact(A2, 'due to originally being transported from a Canadian population that’s constantly hunted'))}.</p>
          <div class="scenebtns"><button type="button" class="act" data-act="life" ${x.life ? 'disabled' : ''}>How long does a wolf live?</button></div>`;
        if (x.life) {
          out += `<div class="lifebar" role="img" aria-label="From 1995 to 2008 wolves brought from Canada could still be alive; from 2009 on none of them is left.">
              <span class="a">1995&ndash;2008<br>wolves from Canada could still be alive</span>
              <span class="b">2009&ndash;${LAST}<br>none of them is left</span></div>
            <div class="cap">Four or five years in the park; the oldest known, twelve and a half. The last wolves from Canada came in 1996, so no wolf alive today was brought from there.</div>` +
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
      ask: ASK(3),
      note: 'Your answer is a food web in words. Here it is drawn, with your own verbs on the arrows.',
      done: () => S.x.wasOut && !S.x.out && S.x.bear.length >= MORE_THAN_HALF && S.x.met === MET_RIGHT,
      html() {
        const x = S.x, b = x.bear.length, kept = KILLS - b;
        let out = `<p class="lead"><b>1.</b> Take the wolves out, as your answer does.</p>` + webScene(x.out) +
          `<div class="scenebtns"><button type="button" class="act${x.out ? ' alt' : ''}" data-act="out">${x.out ? 'Put the wolves back' : 'Take the wolves out'}</button></div>`;
        if (x.out) {
          out += `<div class="cap bad">${iq(exact(A3, 'with no wolves, the coyote population doubles'))}: four dots became eight. ${iq(exact(A3, 'So it makes the fox population go down'))}. And no kills: nothing for the birds, the bears and the bugs. Now put the wolves back.</div>`;
        }
        out += guess('How far the foxes fall the sheet does not say. The builder halved them.');
        if (!x.wasOut || x.out) return out;

        out += `<p class="lead"><b>2.</b> Who gets the kill? Your sheet: ${iq(exact(A3, 'bears steal more than 50% of their kills'))}. Here are ten kills. <b>Tap the ones the bear takes.</b></p>` +
          killsHtml(x.bear) +
          `<div class="cap${b >= MORE_THAN_HALF ? ' good' : ''}">Bear: <b>${b}</b> &middot; Wolves: <b>${kept}</b>. ${b >= MORE_THAN_HALF
            ? 'That is more than half.'
            : `More than 50% of ten is at least ${MORE_THAN_HALF}: tap ${MORE_THAN_HALF - b} more.`}</div>`;
        if (b < MORE_THAN_HALF && x.met === null) return out;
        out += `<p class="lead">What that leaves for one wolf in a pack of four, over these ten kills:</p>
          <div class="bars wide">
            <div class="bar"><span class="bl">No bear</span><span class="bt"><i style="width:100%;background:#0B8A75"></i></span><span class="bv">${share(KILLS)} each</span></div>
            <div class="bar"><span class="bl">Bear: ${b}</span><span class="bt"><i style="width:${kept * 10}%;background:#B05684"></i></span><span class="bv">${share(kept)} each</span></div>
          </div>
          <div class="cap">A kill is only worth what the pack can keep. That is a clue for &ldquo;Why four, and not two?&rdquo; in stage 1.
            <button type="button" class="ghost sm" data-act="go" data-n="1">Back to that card</button></div>` +
          guess('Which kills the bear takes is your pick. For the 50% itself the builder found no count: see stage 6.');

        out += `<p class="lead"><b>3.</b> Who taught them? Your sheet: ${iq(exact(A3, 'they’ll only hunt what their parents taught them to hunt'))}, and ${iq(exact(A3, 'the adult wolves specifically hunt bison and elk'))}. Of the 41 wolves brought to the park, how many had ever met a bison?</p>` +
          ask3('met', MET, x.met, MET_RIGHT);
        if (x.met !== null) {
          out += `<div class="cap ${x.met === MET_RIGHT ? 'good' : 'bad'}">${x.met === MET_RIGHT
            ? 'Only 2. Nobody taught the other 39, and the wolves of Yellowstone hunt bison.'
            : 'Fewer than that. Try again.'}</div>`;
        }
        if (x.met === MET_RIGHT) out += seam('taught');
        return out;
      },
      on(act, el) {
        const x = S.x;
        if (act === 'out') { x.out = !x.out; if (x.out) x.wasOut = true; }
        else if (act === 'kill' && x.wasOut && !x.out) {
          const i = +el.dataset.i;
          x.bear = x.bear.includes(i) ? x.bear.filter(k => k !== i) : x.bear.concat([i]);
        }
        else if (act === 'met' && x.met !== MET_RIGHT && (x.bear.length >= MORE_THAN_HALF || x.met !== null)) x.met = +el.dataset.i;
        else return false;
      },
    },

    /* ---------------- 4 · the pair and the rest ---------------- */
    {
      key: 'pair', label: 'The pair', title: 'Answer 4 — who breeds, and who is above whom',
      ask: ASK(4),
      note: 'Your answer is a set of rules for a pack. Three of them are tried here.',
      done: () => !!S.x.head && S.x.last === LAST_RIGHT && S.x.only === ONLY_RIGHT,
      html() {
        const x = S.x;
        const hb = (v, t) => `<button type="button" class="pick${x.head === v ? ' on' : ''}" data-act="head" data-v="${v}"><b>${t}</b></button>`;
        let out = `<p class="lead"><b>1.</b> Who is the head of the pack?</p>
          <div class="steps">${hb('m', 'The male')}${hb('f', 'The female')}${hb('both', 'Both, as equals')}</div>` + headScene(x.head);
        if (!x.head) return out;
        out += x.head === 'both'
          ? `<div class="cap">Answer 1 agrees: ${iq(exact(A1, 'a head breeding pair of a pack who are equal'))}. Answer 4 does not: ${iq(exact(A4, 'One of the two wolves in the breeding pair is the head pair.'))}</div>`
          : `<div class="cap">Answer 4 agrees: ${iq(exact(A4, 'One of the two wolves in the breeding pair is the head pair.'))} ${iq(exact(A4, 'It’s regardless of sex.'))} Answer 1 does not: there the pair are ${iq(exact(A1, 'equal'))}.</div>`;
        out += seam('head');

        out += `<p class="lead"><b>2.</b> The rest stand in a line. Your sheet: ${iq(exact(A4, 'Whoever’s the top of that group is third, and then it keeps on going up numerically.'))} In this pack of eight, which number does the last wolf get?</p>` +
          lineScene(x.last === LAST_RIGHT) + ask3('last', LAST_NUM, x.last, LAST_RIGHT);
        if (x.last !== null) {
          out += `<div class="cap ${x.last === LAST_RIGHT ? 'good' : 'bad'}">${x.last === LAST_RIGHT
            ? 'Yes. The pair are 1 and 2, the top of the rest is 3, and the line runs on to 8.'
            : 'Count on from the pair: they are 1 and 2.'}</div>`;
        }
        if (x.last !== LAST_RIGHT) return out;
        out += guess(`The sheet does not say what puts one wolf above another. The builder drew them oldest first, because your answer 1 calls a pack a family: ${iq(exact(A1, 'These are usually family units'))}.`);

        out += `<p class="lead"><b>3.</b> Your sheet: ${iq(exact(A4, 'The breeding pair is the only breeding pair in the pack. In 90% of years.'))} Follow one pack for ten years. In how many of them does only the pair have pups?</p>` +
          yearsScene(x.only === ONLY_RIGHT) + ask3('only', ONLY_PAIR, x.only, ONLY_RIGHT);
        if (x.only !== null) {
          out += `<div class="cap ${x.only === ONLY_RIGHT ? 'good' : 'bad'}">${x.only === ONLY_RIGHT
            ? `Nine. In one year of the ten (here, year ${SECOND_LITTER + 1}) a second female has pups too. And never more than one litter each: ${iq(exact(A4, 'Wolves also only breed once a year.'))}`
            : '90% of ten years. Try again.'}</div>`;
        }
        if (x.only === ONLY_RIGHT) out += guess('Which of the ten years gets the second litter is the builder&rsquo;s pick. The park counts this by packs, not by years: see stage 6.');
        return out;
      },
      on(act, el) {
        const x = S.x;
        if (act === 'head') x.head = el.dataset.v;
        else if (act === 'last' && x.head && x.last !== LAST_RIGHT) x.last = +el.dataset.i;
        else if (act === 'only' && x.last === LAST_RIGHT && x.only !== ONLY_RIGHT) x.only = +el.dataset.i;
        else return false;
      },
    },

    /* ---------------- 5 · males and females ---------------- */
    {
      key: 'sexes', label: 'Males & females', title: 'Answer 5 — colour, size and jobs',
      ask: ASK(5),
      note: 'Three claims about males and females, each tried on real wolves.',
      done: () => S.x.coat === 2 && S.x.weighed && S.x.def && S.x.hunt,
      html() {
        const x = S.x;
        let out = `<p class="lead"><b>1.</b> The coat. Your sheet: ${iq(exact(A5, 'the gray wolf males are actually gray. Well, the females are as black as the night.'))}</p>` +
          collarScene(x.coat) +
          `<div class="scenebtns">
            <button type="button" class="act" data-act="coat1" ${x.coat === 0 ? '' : 'disabled'}>Colour them by the sheet</button>
            <button type="button" class="act alt" data-act="coat2" ${x.coat === 1 ? '' : 'disabled'}>Show their real coats</button>
          </div>`;
        if (x.coat === 1) out += `<div class="cap">By your rule: thirteen grey males, thirteen black females. Now show the real coats.</div>`;
        if (x.coat === 2) {
          out += `<table class="tally"><tr><th></th><th>black</th><th>grey</th></tr>
              <tr><th>13 males</th><td>${TALLY.Mb}</td><td>${TALLY.Mg}</td></tr>
              <tr><th>13 females</th><td>${TALLY.Fb}</td><td>${TALLY.Fg}</td></tr></table>
            <div class="cap bad">The rule fits ${FITS} of the ${COLLARS.length} wolves.</div>`;
        }
        out += guess('The 26 are the wolves caught and collared in 2017, with the sex and coat the Yellowstone Wolf Project wrote down for each.');
        if (x.coat !== 2) return out;
        out += seam('coat');

        out += `<p class="lead"><b>2.</b> The size. Your sheet: ${iq(exact(A5, 'the males are 20%  bigger than the females'))}.</p>
          <div class="scenebtns"><button type="button" class="act" data-act="weigh" ${x.weighed ? 'disabled' : ''}>Weigh them</button></div>`;
        if (!x.weighed) return out;
        out += `<div class="bars">
            <div class="bar"><span class="bl">Male</span><span class="bt"><i style="width:100%;background:#7733FF"></i></span><span class="bv">50 kg on average</span></div>
            <div class="bar"><span class="bl">Female</span><span class="bt"><i style="width:82%;background:#B05684"></i></span><span class="bv">41 kg on average</span></div>
          </div>
          <div class="cap good">The average male is 22% heavier. Your 20% holds.</div>
          <p class="lead"><b>3.</b> The jobs. Your sheet: ${iq(exact(A5, 'The males are better at defending because they’re bigger and stronger, but the females are much better at hunting because they’re a lot faster and less bulky.'))} Both jobs have been watched for years. Open the two notebooks.</p>
          <div class="steps">
            <button type="button" class="pick${x.def ? ' seen' : ''}" data-act="def"><b>Defending the pack</b></button>
            <button type="button" class="pick${x.hunt ? ' seen' : ''}" data-act="hunt"><b>Hunting elk</b></button>
          </div>`;
        if (x.def) out += `<div class="cap good"><b>Defending: it matches.</b> In sixteen years of watching, the males were the ones who took rival packs on.</div>`;
        if (x.hunt) out += `<div class="cap bad"><b>Hunting: it does not match.</b> 94 wolves were scored while hunting elk, and the males came out ahead.</div>`;
        if (x.def && x.hunt) out += seam('hunt');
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

    /* ---------------- 7 · one topic, more than one unit ---------------- */
    {
      key: 'trail', label: 'The map', title: 'One topic, more than one unit',
      note: 'No topic fits into one unit of the map. Yours does not either.',
      done: () => S.x.stay !== null,
      html() {
        const x = S.x;
        let out = `<p class="lead">This station stands in the unit <b>${esc(HOME)}</b>. Guess: how many of your five answers can be explained inside that unit alone?</p>
          <div class="steps row">${STAY.map((t, i) =>
            `<button type="button" class="pick${x.stay === i ? ' on' : ''}" data-act="stay" data-i="${i}"><b>${t}</b></button>`).join('')}</div>`;
        if (x.stay === null) return out;
        out += `<div class="unitstrip" role="img" aria-label="Five answers: one stays in ${esc(HOME)}, four lean on other units.">${READING.map(r =>
            `<span class="${r.mod === HOME ? 'home' : 'away'}">${r.n}</span>`).join('')}</div>
          <p class="stripnote">The builder&rsquo;s reading: <b>1 of 5</b> stays in this unit. <b>4 of 5</b> lean on another one.</p>
          <ol class="trailrows">${READING.map(r => `<li>
            <span class="tq">Answer ${r.n} &middot; ${r.about}</span>
            <span class="tu chip ${r.mod === HOME ? 'v-yes' : 'grp g-B'}">${esc(r.mod)}</span>
            <span class="tb">${r.why} On the map: <a href="${MAP}#${r.goal[0]}" target="_blank" rel="noopener">${esc(r.goal[1])}</a></span></li>`).join('')}</ol>
          <div class="cap good">One topic, five units. That is why a trail crosses the map and does not stay in one place.</div>` +
          guess('Which unit an answer leans on is the builder&rsquo;s reading, not something the sheet says. Another unit with a reason is just as good.') +
          seam('trail');
        return out;
      },
      on(act, el) {
        if (act === 'stay') S.x.stay = +el.dataset.i;
        else return false;
      },
    },
  ],

  /* ---------------- the amber cards ---------------- */

  seams: {
    four: {
      kind: 'hole', stage: 'pack', title: 'Why four, and not two?',
      body: () => `<p>By ${iq(exact(A1, 'everybody gets a very large share'))} the best-fed pack would be the pair. But your sheet says ${iq(exact(A1, 'the best nutritional life in packs of around four for elk hunting'))}.</p>
        <p>So a third and a fourth wolf must add something. A hint is in your own answer 3: look at who else eats the kill.</p>`,
      ask: 'What do a third and a fourth wolf add, in the hunt and at the carcass?',
      clue: 'Four is better than two because ',
    },
    fear: {
      kind: 'hole', stage: 'count', title: 'Afraid of people: from where?',
      body: () => `<p>The wolves that were ${iq(exact(A2, 'transported from a Canadian population that’s constantly hunted'))} have been dead for years. So the fear has to pass from one generation to the next, and the sheet does not say how.</p>
        <p>One more thing to weigh: a wolf that steps over the park line can still be shot. In the winter of 2021&ndash;22, 25 wolves of the park&rsquo;s packs were.</p>`,
      ask: 'How does the fear reach a pup born in the park: in the genes, or from the parents? And does the hunting at the park line matter?',
      clue: 'A pup born in the park gets its fear of people from ',
    },
    taught: {
      kind: 'fact', stage: 'web', title: 'Who taught the first ones to hunt bison?',
      body: () => `<p>Your sheet: ${iq(exact(A3, 'they’ll only hunt what their parents taught them to hunt'))}. But 39 of the 41 had never met a bison, and their young hunt bison today. So ${iq(exact(A3, 'only'))} may be too strong a word.</p>`,
      ask: 'What does a pup learn from its parents, and what can a wolf work out for itself?',
      clue: 'Wolves do not only hunt what their parents taught them. They can also ',
    },
    head: {
      kind: 'disagree', stage: 'pair', title: 'Equal, or one of the two?',
      body: () => `<p>Answer 1: the pair ${iq(exact(A1, 'are equal'))}. Answer 4: ${iq(exact(A4, 'One of the two wolves in the breeding pair is the head pair.'))} Both cannot stand as they are.</p>
        <p>People who have watched wild packs for decades describe two parents who share the leading and divide the work.</p>`,
      ask: 'Which is it? If it depends on what the pack is doing, say who leads what.',
      clue: 'The two breeders are ',
    },
    coat: {
      kind: 'fact', stage: 'sexes', title: 'Grey males, black females?',
      body: () => `<p>On the list above, ${TALLY.Mb} of the 13 males are black and ${TALLY.Fg} of the 13 females are grey. Coat colour does not go with sex. It goes with one gene: a wolf with one copy of the black version is black.</p>`,
      ask: 'Write the line again so that it is true. Then find out which gene it is, and where wolves got it from.',
      clue: 'In wolves, coat colour does not depend on \nA wolf is black if ',
    },
    hunt: {
      kind: 'fact', stage: 'sexes', title: 'Faster, so better hunters?',
      body: () => `<p>${iq(exact(A5, 'the females are much better at hunting because they’re a lot faster and less bulky'))} is a real hypothesis, and it was tested on those 94 wolves. Heavier wolves were better at pulling an elk down, and the males were ahead overall. The first half of your sentence, the defending, stands.</p>`,
      ask: 'Keep the idea and make it exact: where in a hunt could being lighter help?',
      clue: 'Being lighter could help when ',
    },
    sources: {
      kind: 'hole', stage: 'numbers', title: 'Where did the numbers come from?',
      body: () => `<p>Most of your numbers stand up to the counts: you read good things. But the sheet names no source, and for ${iq(exact(A3, 'bears steal more than 50% of their kills'))} the builder found no count at all. That does not make it wrong. It makes it yours to prove.</p>`,
      ask: 'Where does the 50% come from? Name the sources of the three numbers you care about most.',
      clue: 'The 50% for the bears comes from \nMy other sources: ',
    },
    trail: {
      kind: 'hole', stage: 'trail', title: 'What is your name for it?',
      body: () => `<p>Your sheet has no title. The builder called this page ${iq(SHEET.title)} after the file it came in.</p>`,
      ask: 'What would you call it yourself?',
      clue: 'I would call it ',
    },
  },

  /* ---------------- the numbers of the sheet, next to the counts ---------------- */

  check: {
    key: 'numbers', label: 'The numbers', title: 'Your numbers, next to the counts',
    note: 'Every number on your sheet. These wolves have been counted since 1995.',
    lead: 'For each number: would you <b>keep</b> it as it is, or <b>check</b> it? Mark all twelve, then compare.',
    yes: 'Keep it', no: 'Check it', mineYes: 'I would keep it', mineNo: 'I would check it',
    compare: 'Compare with the counts', again: 'Mark them again',
    verdict: NUM_VERDICT, file: 'THE NUMBERS, ONE BY ONE',
    score: (n, of) => `${n} of the ${of} numbers match the count as they stand.`,
  },
  cover: [
    { t: exact(A1, 'two groups of around 13'), from: A1, src: 'Answer 1', shown: 'half',
      why: '14 came in 1995 and 17 in 1996, from Canada. Then 10 from Montana: 41 in all.' },
    { t: exact(A1, 'each of around two'), from: A1, src: 'Answer 1', shown: 'no',
      why: 'They came as seven groups of 2 to 6 wolves, mostly parents with pups. One group was a pair.' },
    { t: exact(A1, 'packs as large as 30 wolves'), from: A1, src: 'Answer 1', shown: 'yes',
      why: 'And more: the Druid Peak pack reached 37 in 2001.' },
    { t: exact(A1, 'around four for elk hunting'), from: A1, src: 'Answer 1', shown: 'yes',
      why: 'Measured: the chance of catching an elk stops rising beyond four wolves.' },
    { t: exact(A1, 'eight for buffalo hunting'), from: A1, src: 'Answer 1', shown: 'half',
      why: 'For bison it levels off higher, at 9 to 13 wolves.' },
    { t: exact(A2, 'the peak was around 180'), from: A2, src: 'Answer 2', shown: 'yes',
      why: `${PEAK[1]} at the end of ${PEAK[0]}.` },
    { t: exact(A2, 'for the last 19 years'), from: A2, src: 'Answer 2', shown: 'half',
      why: `In your band since ${SINCE}: ${LAST - SINCE + 1} years. In ${BAND_FROM} there were ${COUNTS.find(c => c[0] === BAND_FROM)[1]}.` },
    { t: exact(A2, 'between 80 and 120'), from: A2, src: 'Answer 2', shown: 'yes',
      why: `${LOW} at the lowest (2018), ${HIGH} at the highest (2023).` },
    { t: exact(A3, 'the coyote population doubles'), from: A3, src: 'Answer 3', shown: 'yes',
      why: 'Counted the other way round: when the wolves came back, coyotes fell by as much as half.' },
    { t: exact(A3, 'bears steal more than 50% of their kills'), from: A3, src: 'Answer 3', shown: 'no', verdict: ['no count found', 'v-half'],
      why: 'Bears do take wolf kills, mostly in summer. How large a share, the builder could not find.' },
    { t: exact(A4, 'In 90% of years'), from: A4, src: 'Answer 4', shown: 'half',
      why: 'The park counts by packs, not years: about a quarter of the packs have more than one breeding pair.' },
    { t: exact(A5, 'the males are 20%  bigger'), from: A5, src: 'Answer 5', shown: 'yes',
      why: '50 kg against 41 kg: 22% more.' },
  ],
  coverNote: 'Six stand as you wrote them, and four more are close. For a sheet written from reading and memory that is a lot. The counts are from the Yellowstone Wolf Project, the National Park Service and studies of these wolves; your teacher has the list.',
  coverSeams: ['sources'],

  /* ---------------- the report ---------------- */

  fits: [
    `The story at the top is right: people wiped the wolves out, and they were brought back from Canada, starting in ${iq(exact(SHEET.intro, '1995'))}.`,
    `${iq(exact(A1, 'around four for elk hunting'))} is exactly what was measured in Yellowstone.`,
    `Your three population numbers land on the count.`,
    `${iq(exact(A3, 'with no wolves, the coyote population doubles'))} matches what was counted when the wolves came back.`,
    `${iq(exact(A3, 'just looking at common wolf kill sites'))} is the newest science on the sheet: a study of 2026 tracked 69 of the birds and 20 wolves and found exactly that. One word to change: they are ravens, not crows.`,
    `${iq(exact(A5, 'the males are 20%  bigger'))} holds, and so does the first half of your last sentence: the males defend.`,
  ],
  answerUse: [
    { use: 'yes', note: 'Stage 1: four pack sizes and the rule about the share.' },
    { use: 'yes', note: 'Stage 2: three numbers over the count, and the reason for the fear.' },
    { use: 'yes', note: 'Stage 3: the food web, ten kills, and who taught them.' },
    { use: 'yes', note: 'Stage 4: the head, the line, and ten years of litters.' },
    { use: 'yes', note: 'Stage 5: the coat, the size and the two jobs.' },
  ],
  gaps: [
    { text: exact(ASK(1), 'How they keep their territory?'), src: 'Question 1',
      why: `Your answer stops at ${iq(exact(A1, 'patrolling the territory'))}. It is worth a paragraph: inside the park, the commonest way for a wolf to die is to be killed by other wolves.` },
  ],
  leftover: [
    { text: exact(A4, 'like most mammals are'), src: 'Answer 4',
      why: 'A large claim in four words. Do most kinds of mammal live in ranked groups at all?' },
    { text: exact(A3, 'The wolves are. carnivores, so they’ll eat basically any dead things they find.'), src: 'Answer 3',
      why: 'The trainer drew the hunting and left the scavenging out. They are different arrows in a food web.' },
    { text: exact(A2, 'unlike in other parts of North America where you have a practically 0% chance of ever seeing one just by wandering around'), src: 'Answer 2',
      why: 'Hard to check as it stands. It would be worth a number: how many wolves live outside the park?' },
  ],

  exportExtra: () => {
    const x = S.x;
    const head = { m: 'the male', f: 'the female', both: 'both, as equals' }[x.head] || 'not chosen';
    return ['', 'WHAT I CHOSE ON THE WAY',
      ` - kills I gave to the bear (stage 3): ${x.bear.length} of ${KILLS}`,
      ` - the head of the pack (stage 4): ${head}`,
      ` - answers that stay in the home unit, my guess (stage 7): ${x.stay === null ? 'not chosen' : STAY[x.stay].toLowerCase()} — the builder: one`];
  },
});
})();
