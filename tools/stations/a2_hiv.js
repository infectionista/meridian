/* ==========================================================================
   hiv — "King of infections": a 15-18 student's answers to five questions
   about HIV that the teacher set (30 December 2026).

   The student was to make an Invention Trail and did not get on with the
   template; the teacher gave five questions to explore instead, and the sheet
   is those questions with an answer under each. It is the second sheet of this
   kind (the first is a1_wolves.js) and is built the same way: the answers are
   read as the instruction for a trainer, a stage per answer.

   - The answers say what is true; they do not say what a player does. So every
     move in the five stages is the builder's, and each stage says so once, in a
     "builder's guess". What is never the builder's: the words. Every sentence a
     player places, every heading on a tile and every line of feedback is cut out
     of the answers (exact / cut on ANS(n)), spelled as it was handed in.
   - The sheet has no title and the file it came in was never named. The page is
     called by a phrase of answer 1 (student-answers.json: title_from), and the
     last card hands the name back to the author.
   - The sheet has no "one sentence". The part-by-part stage therefore checks one
     line of the author's own from each answer: did the trainer show it?
   - The answers are long (2,200 words) and came with headings, lists and links.
     They are stored paragraph by paragraph (`blocks`) and shown folded.
   - Laying the answers out as a trail across the map is the author's part of
     the project. The last stage asks for it and then shows the builder's
     reading: one existing goal of the map per answer (READING).

   Where the answers do not hold together — eleven amber cards, in five groups.
   Only two are slips.
     A  Fix in a minute
        cd4t      (inside)   "CD4T and CCR5 receptors": CD4 is the receptor, the
                             CD4 T cell is the cell. Answer 4 has it right.
        anymut    (door)     "just like any other mutation": only a mutation in
                             the germ line is passed on.
     B  One more sentence
        routes    (inside)   Two routes of three; and "another person who is
                             infected" is wider than answer 4's own line about
                             a person on treatment.
        and       (berlin)   "…were tested." The paragraph stops before the
                             result; no year for the transplant; "first" of what.
     C  Right fact, wrong place
        ribosome  (inside)   The ribosome stands before reverse transcription;
                             answer 4 uses it where it belongs.
        whichtest (copy)     One answer about two tests: the one for the gene and
                             the one for the virus. They read their result in
                             opposite ways.
        copies    (freeze)   Two copies of the deletion answer question 2 (not
                             infected). One copy is the gene answer to question 4.
     D  Your answers answer each other
        six       (freeze)   "Six classes": four on the list are classes, two are
                             not, and the class at the door — the CCR5 blocker —
                             is the one left out.
        repeat    (berlin)   Only the failures are listed. Thirteen people by
                             July 2026; in two of them the donor did not have two
                             copies of the deletion.
     E  Yours to decide
        sentence  (lines)    The one sentence.
        trail     (trail)    Five answers under one heading are not yet a trail,
                             and the name of the page is borrowed.

   Facts behind the cards, checked on 29 and 30 December 2026 (not from memory):
   - HIV needs the CD4 receptor and a chemokine receptor, principally CCR5
     (Hütter et al., N Engl J Med 2009;360:692-8, doi:10.1056/NEJMoa0802905).
     Reverse transcriptase, integrase and protease are HIV's own enzymes; the
     cell's machinery builds the viral proteins only after integration (NIH
     HIVinfo, "The HIV Life Cycle", reviewed 9 April 2025).
   - Routes: blood, breast milk, semen, vaginal secretions; mother to child in
     pregnancy, at delivery and through breast milk. People on treatment with an
     undetectable viral load do not transmit HIV to their sexual partners (WHO
     fact sheet "HIV and AIDS", 27 July 2026).
   - CCR5-delta32 is a 32-base-pair deletion: a frame shift, a truncated protein
     that cannot be detected at the cell surface (Liu et al., Cell 1996;86:367-77;
     Samson et al., Nature 1996;382:722-5, doi:10.1038/382722a0). Among 1,955
     people in six cohorts, the 17 with two copies were all among the 612 exposed
     and uninfected, none among the 1,343 infected; infected people with one copy
     progressed to AIDS more slowly (Dean et al., Science 1996;273:1856-62,
     doi:10.1126/science.273.5283.1856). Samson found one-copy carriers 35% rarer
     among the infected and called it possible partial resistance — so "lower,
     but not zero" on the sheet is not wrong, and no card says it is.
   - Transplanted blood stem cells make blood and immune cells; the germ line
     stays the patient's own. (The course goal "Two kinds of you", U4.K1.)
   - The test for the deletion: PCR with primers on either side of the 32 base
     pairs; the product is 32 bp shorter from a deleted allele, and a carrier of
     one copy shows both bands (CDC, Emerging Infectious Diseases 1997;3(3),
     figure 3: 182 bp, 150 bp, or both). The test for the virus: HIV RNA in
     plasma, by reverse-transcription PCR (Mayo Clinic Laboratories, test HIVQN);
     "a NAT looks for the actual virus in the blood" (CDC, Getting tested for HIV).
   - PCR: annealing "in the range of 55 to 72 °C", extension "usually performed
     at 72 °C" (US National Institute of Justice, DNA amplification course).
     2^30 = 1,073,741,824 (computed).
   - aidsmap, "Types of antiretroviral medications" (R. Pebody, 11 April 2024):
     the sentence about six classes stands there word for word; its headings are
     NRTIs, NNRTIs, integrase inhibitors, protease inhibitors, booster drugs, and
     the entry and capsid inhibitors for people with few options. Maraviroc
     blocks the CCR5 co-receptor.
   - Berlin patient: no viral rebound 20 months after the transplant and the end
     of treatment (Hütter 2009). 13 people appeared free of HIV after stem-cell
     transplants by July 2026; the Geneva patient's donor had no copy of the
     deletion, the next Berlin patient's donor one copy (POZ, report from AIDS
     2026; aidsmap, "Cases of HIV cure", 12 May 2024). The second Berlin patient,
     himself a carrier of one copy, received cells from a donor with one copy:
     "long, treatment-free HIV remission was achieved after allo-SCT with
     functionally active CCR5", which the authors call a conceptual shift
     (Nature 2026;650:701-709, doi:10.1038/s41586-025-09893-0; WHO news item of
     25 July 2024). The Berlin patient had two transplants (Gupta et al., Nature
     2019;568:244-8, abstract).
   ========================================================================== */
(() => {
const A1 = ANS(1), A2 = ANS(2), A3 = ANS(3), A4 = ANS(4), A5 = ANS(5);
const SITE = 'https://meridian-one-jet.vercel.app/';
const ext = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
const WHO_FS = 'https://www.who.int/news-room/fact-sheets/detail/hiv-aids';
const DEAN = 'https://doi.org/10.1126/science.273.5283.1856';
const HUTTER = 'https://doi.org/10.1056/NEJMoa0802905';
const AIDSMAP_TYPES = 'https://www.aidsmap.com/about-hiv/types-antiretroviral-medications';
const AIDSMAP_CURE = 'https://www.aidsmap.com/about-hiv/cases-hiv-cure';
const POZ13 = 'https://www.poz.com/article/13-people-now-appear-cured-hiv-stem-cell-transplants';
const BERLIN2 = 'https://doi.org/10.1038/s41586-025-09893-0';
const EID_FIG = 'https://wwwnc.cdc.gov/eid/article/3/3/97-0302-f3';
const MAYO_VL = 'https://www.mayocliniclabs.com/test-catalog/Performance/113581';
const NIJ_PCR = 'https://nij.ojp.gov/nij-hosted-online-training-courses/dna-amplification/overview/thermal-cycling-parameters-optimization';

/* a choice among answers; o.vt marks options that are the author's own words */
function choice(o) {
  const picked = o.pick !== null && o.pick !== undefined;
  return `<div class="qz">${o.opts.map((t, i) => {
    const on = o.pick === i;
    const cls = on ? (i === o.right ? ' right' : ' wrong') : '';
    return `<button type="button" class="qopt${cls}" data-act="${o.act}" data-i="${i}"
      ${picked && o.pick === o.right ? 'disabled' : ''}>${o.vt ? `<span class="vt">${esc(t)}</span>` : t}</button>`;
  }).join('')}</div>` +
  (!picked ? '' : `<div class="cap ${o.pick === o.right ? 'good' : 'bad'}">${o.pick === o.right ? o.good : o.bad}</div>`);
}

/* ---------------- the cell, drawn from the words of answers 1 and 4 ---------------- */

const ZONES = {
  dock: { x: 214, y: 6, w: 132, h: 76, label: 'the surface of the cell, where the two docks are' },
  ribo: { x: 150, y: 118, w: 122, h: 88, label: 'the ribosome' },
  cyto: { x: 316, y: 86, w: 214, h: 68, label: 'inside the cell, where RNA is turned into DNA' },
  nuc:  { x: 296, y: 164, w: 230, h: 122, label: 'the nucleus' },
  out:  { x: 550, y: 104, w: 122, h: 150, label: 'the surface of the cell, where new viruses leave' },
};

function virus(x, y, r, cls) {
  let g = `<g${cls ? ` class="${cls}"` : ''}>`;
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    const x1 = (x + Math.cos(a) * r).toFixed(1), y1 = (y + Math.sin(a) * r).toFixed(1);
    const x2 = (x + Math.cos(a) * (r + r * .36)).toFixed(1), y2 = (y + Math.sin(a) * (r + r * .36)).toFixed(1);
    g += `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#D64545" stroke-width="${r > 10 ? 2 : 1.4}" stroke-linecap="round"/>
      <circle cx="${x2}" cy="${y2}" r="${r > 10 ? 2.2 : 1.5}" style="fill:#D64545"/>`;
  }
  return g + `<circle cx="${x}" cy="${y}" r="${r}" style="fill:#FBD5D5;stroke:#D64545;stroke-width:2"/></g>`;
}

/* o.names: what the two docks are called (the author's words for them in this answer);
   o.lit: {zone: step number}; o.miss: a zone tapped wrongly; o.tap: zones can be tapped;
   o.pasted: the viral DNA is in the cell's DNA; o.buds: new viruses are leaving; o.dead: the cell is dead;
   o.meds: {zone: [tags]}; o.nomed: mark the door as the place with no medicine */
function cellScene(o, label) {
  const w = 680, h = 332;
  const ink = o.dead ? '#9AA3B2' : '#B05684';
  let g = `<rect x="110" y="56" width="470" height="244" rx="118" style="fill:${o.dead ? '#E9EBF0' : '#fff'};stroke:${ink};stroke-width:5"/>`;
  const zone = (key, inner) => {
    const z = ZONES[key];
    const cls = 'zone' + (o.lit && o.lit[key] ? ' lit' : '') + (o.miss === key ? ' miss' : '');
    const box = `<rect class="${cls}" x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="12"/>`;
    let extra = '';
    if (o.lit && o.lit[key]) {
      extra += `<circle cx="${z.x + 4}" cy="${z.y + 4}" r="11" style="fill:#B8860B"/>
        <text x="${z.x + 4}" y="${z.y + 8}" text-anchor="middle" style="font:800 12px var(--ui);fill:#fff">${o.lit[key]}</text>`;
    }
    ((o.meds || {})[key] || []).forEach((tag, k) => {
      const tw = 16 + tag.length * 6.6;
      /* where a medicine's mark goes: beside the thing it stops, never on a line of the picture */
      const tx = key === 'cyto' ? z.x + 8 + k * 62 : key === 'nuc' ? 411 - tw / 2 : key === 'out' ? z.x + 44 : z.x + 6;
      const ty = key === 'cyto' ? z.y + 5 : key === 'nuc' ? 184 : z.y + 4 + k * 21;
      extra += `<g class="popin"><rect x="${tx}" y="${ty}" width="${tw.toFixed(0)}" height="17" rx="8.5" style="fill:#D64545"/>
        <text x="${(tx + tw / 2).toFixed(1)}" y="${ty + 12}" text-anchor="middle" style="font:800 9.5px var(--ui);fill:#fff;letter-spacing:.04em">${tag}</text></g>`;
    });
    const body = box + inner + extra;
    return o.tap ? hot('z', body, `data-z="${key}"`, z.label) : `<g>${body}</g>`;
  };

  /* the docks on the membrane, and the virus that arrives */
  g += zone('dock', `
    <path d="M246 56 V34" stroke="#2563EB" stroke-width="4" stroke-linecap="round"/><circle cx="246" cy="30" r="7" style="fill:#2563EB"/>
    <path d="M294 56 V38 M314 56 V38" stroke="#B05684" stroke-width="5" stroke-linecap="round"/>
    <path d="M294 50 H314" stroke="#B05684" stroke-width="5"/>
    <text class="lab" x="246" y="18" text-anchor="middle">${esc(o.names[0])}</text>
    <text class="lab" x="306" y="26" text-anchor="middle">${esc(o.names[1])}</text>`);
  g += virus(168, 34, 15) + `<text class="lab" x="140" y="38" text-anchor="end" style="fill:#B23A3A">HIV</text>
    <path d="M190 40 L222 44" stroke="#D64545" stroke-width="2" stroke-dasharray="4 4" marker-end="url(#arr)"/>`;

  /* the ribosome */
  g += zone('ribo', `
    <ellipse cx="211" cy="166" rx="30" ry="15" style="fill:#FFD9B5;stroke:#E8590C;stroke-width:2"/>
    <ellipse cx="211" cy="149" rx="20" ry="11" style="fill:#FFE9D4;stroke:#E8590C;stroke-width:2"/>
    <text class="lab" x="211" y="198" text-anchor="middle">RIBOSOME</text>`);

  /* RNA in, DNA out */
  g += zone('cyto', `
    <path d="M330 126 q8 -12 16 0 t16 0 t16 0 t16 0" style="fill:none;stroke:#E8590C;stroke-width:3;stroke-linecap:round"/>
    <path d="M404 126 H424" stroke="#5B6B85" stroke-width="2" marker-end="url(#arrg)"/>
    <path d="M440 120 H514 M440 132 H514" stroke="#7733FF" stroke-width="3" stroke-linecap="round"/>
    <path d="M450 120 V132 M464 120 V132 M478 120 V132 M492 120 V132 M506 120 V132" stroke="#7733FF" stroke-width="1.5"/>
    <text class="lab" x="423" y="150" text-anchor="middle">RNA &rarr; VIRAL DNA</text>`);

  /* the nucleus and the cell's own DNA */
  g += zone('nuc', `
    <ellipse cx="411" cy="224" rx="104" ry="50" style="fill:#F1EAFF;stroke:#7733FF;stroke-width:2.5"/>
    <path d="M330 218 q10 -14 20 0 t20 0 t20 0" style="fill:none;stroke:#2563EB;stroke-width:3;stroke-linecap:round"/>
    <path d="M432 218 q10 -14 20 0 t20 0 t20 0" style="fill:none;stroke:#2563EB;stroke-width:3;stroke-linecap:round"/>
    ${o.pasted
      ? `<path class="popin" d="M390 218 q10 -14 21 0 t21 0" style="fill:none;stroke:#D64545;stroke-width:4;stroke-linecap:round"/>`
      : `<path d="M390 218 H432" stroke="#2563EB" stroke-width="3" stroke-dasharray="2 5" stroke-linecap="round"/>`}
    <text class="lab" x="411" y="258" text-anchor="middle">NUCLEUS</text>`);

  /* new viruses leaving */
  g += zone('out', (o.buds
      ? virus(600, 148, 9, 'popin') + virus(634, 184, 9, 'popin') + virus(602, 218, 9, 'popin')
      : `<circle cx="600" cy="148" r="9" style="fill:none;stroke:#C2C6D1;stroke-width:1.5;stroke-dasharray:3 3"/>
         <circle cx="634" cy="184" r="9" style="fill:none;stroke:#C2C6D1;stroke-width:1.5;stroke-dasharray:3 3"/>
         <circle cx="602" cy="218" r="9" style="fill:none;stroke:#C2C6D1;stroke-width:1.5;stroke-dasharray:3 3"/>`) +
    `<text class="lab" x="622" y="246" text-anchor="middle" style="font-size:11px">MANY COPIES</text>`);

  if (o.nomed) {
    g += `<g class="popin"><rect x="8" y="64" width="176" height="36" rx="9" style="fill:#FFF8E1;stroke:#B8860B;stroke-width:2;stroke-dasharray:5 4"/>
      <text x="96" y="80" text-anchor="middle" style="font:800 9.5px var(--ui);fill:#7A5B00;letter-spacing:.05em">NO MEDICINE</text>
      <text x="96" y="93" text-anchor="middle" style="font:800 9.5px var(--ui);fill:#7A5B00;letter-spacing:.05em">ON YOUR LIST WORKS HERE</text>
      <path d="M184 74 L214 58" stroke="#B8860B" stroke-width="2" stroke-dasharray="4 3"/></g>`;
  }
  if (o.dead) g += `<text class="lab" x="213" y="246" text-anchor="middle" style="fill:#55627A">THE CELL IS DEAD</text>`;
  const defs = `<defs>
    <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" style="fill:#D64545"/></marker>
    <marker id="arrg" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" style="fill:#5B6B85"/></marker></defs>`;
  /* the whole picture sits a little lower than it is drawn, so that the virus and its name have room above the cell */
  return svgWrap(w, h, `${defs}<rect width="${w}" height="${h}" style="fill:#F7F5FC"/><g transform="translate(0 18)">${g}</g>`, label);
}

/* ---------------- answer 1: six sentences, each put where it happens ---------------- */

const HOW = [
  exact(A1, 'Hiv gets to a cell then gets inside of it by attaching to CD4T and CCR5 receptors.'),
  exact(A1, 'Possess ribosome and takes RNA.'),
  cut(A1, 'Reverse transcripts RNA into viral DNA', 'with itself inside of it.'),
  cut(A1, 'Then sends this viral DNA', 'the main dna of the cell.'),
  exact(A1, 'Resulting in many copies of HIV being made and spread through your body.'),
  exact(A1, 'It also then kills this immune cell.'),
];
const HOW_ZONE = ['dock', 'ribo', 'cyto', 'nuc', 'out'];
const HOW_SAY = [
  'At the surface. The picture has two docks because your sentence names two, and they carry the names it gives them.',
  'At a ribosome: that is the word on the sheet, so that is where the mark goes.',
  'Inside the cell, before the nucleus: one strand of RNA in, a copy in DNA out.',
  'The nucleus. Two things arrive &mdash; the new DNA and the protein that pastes it in &mdash; and the cell&rsquo;s own DNA now holds a stretch that is not its own.',
  'Out through the surface again: new particles, off to the next cells.',
  'The last sentence needs no place of its own. It is the whole cell.',
];
const ROUTES = cut(A1, 'How to get HIV?', 'non sterilized syringes.');

/* ---------------- answer 2: the dock that is, or is not, on the cell ---------------- */

const COPIES = [exact(A2, 'without mutation'), exact(A2, 'only one copy'), exact(A2, 'two copies')];
const ONE_COPY = exact(A2, 'If you have only one copy then your risks of HIV are lower then in person without mutation but not zero.');
const TWO_COPIES = cut(A2, 'Resulting in Removal of CCR5 protein', 'CD4T cell.');
const ONE_OPTS = ['The virus cannot get in at all.', 'The virus still gets in, but finds fewer docks to land on.', 'Nothing changes: one copy does nothing.'];

function doorScene(c, sent, label) {
  const w = 680, h = 236, xs = [70, 178, 286, 394, 502, 610];
  const have = c === 0 ? [0, 1, 2, 3, 4, 5] : c === 1 ? [0, 2, 4] : [];
  const land = c === 0 ? [1, 3, 5] : c === 1 ? [0, 2, 4] : [];
  let g = `<rect width="${w}" height="${h}" style="fill:#F7F5FC"/>
    <rect x="0" y="150" width="${w}" height="86" style="fill:#fff"/>
    <rect x="0" y="142" width="${w}" height="14" style="fill:#EBC6D8;stroke:#B05684;stroke-width:2"/>
    <text class="lab" x="14" y="20" style="font-size:9.5px">OUTSIDE</text>
    <text class="lab" x="14" y="226" style="font-size:9.5px">INSIDE THE CELL</text>
    <text class="lab" x="${w - 14}" y="226" text-anchor="end" style="font-size:9.5px">${esc(exact(A2, 'outer layer').toUpperCase())} &uarr;</text>`;
  xs.forEach((x, i) => {
    const on = have.includes(i);
    g += on
      ? `<path d="M${x - 14} 142 V112 M${x + 14} 142 V112" stroke="#B05684" stroke-width="7" stroke-linecap="round"/>
         <path d="M${x - 14} 136 H${x + 14}" stroke="#B05684" stroke-width="7"/>
         <text class="lab" x="${x + 26}" y="134" style="font-size:10px">CCR5</text>`
      : `<path d="M${x - 14} 142 V112 M${x + 14} 142 V112 M${x - 14} 136 H${x + 14}" style="fill:none;stroke:#C2C6D1;stroke-width:2;stroke-dasharray:4 4;stroke-linecap:round"/>`;
  });
  /* three viruses: waiting above, or sent down to the cell */
  [0, 1, 2].forEach(k => {
    if (!sent) { g += virus(160 + k * 180, 46, 14); return; }
    if (land.length) {
      const x = xs[land[k]];
      g += virus(x, 110, 14, 'popin') +
        `<path class="fadein" d="M${x} 158 V196" stroke="#D64545" stroke-width="2.5" stroke-dasharray="5 4" marker-end="url(#arrd)"/>
         <text class="lab fadein" x="${x + 10}" y="200" style="fill:#B23A3A;font-size:10px">IN</text>`;
    } else {
      const x = xs[[1, 3, 5][k]] - 54;
      g += virus(x, 118, 14, 'popin') + `<text class="lab fadein" x="${x}" y="92" text-anchor="middle" style="fill:#55627A;font-size:10px">STAYS OUT</text>`;
    }
  });
  const defs = `<defs><marker id="arrd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" style="fill:#D64545"/></marker></defs>`;
  return svgWrap(w, h, defs + g, label);
}

/* ---------------- answer 3: one PCR cycle, with the sheet's three temperatures ---------------- */

const T_HOT = exact(A3, '~95°C'), T_COOL = exact(A3, '55°C–72°C'), T_BUILD = exact(A3, '75°C–80°C');
const SAMPLE = [exact(A3, 'If you are infected'), exact(A3, 'If not')];
const P_HEAT = cut(A3, 'Heating separates', 'base pairs.');
const P_COOL = cut(A3, 'Cooling allows primers', 'depending on primer properties.');
const P_BUILD = cut(A3, 'DNA polymerase extends', 'new complementary strands.');
const P_NONE = exact(A3, 'primers do not attach and no copying can happen');
const P_START = exact(A3, 'serve as starting points for building new DNA strands');
const ANTS = exact(A3, 'It is easier to detect ants if there are many of them.');
const MANY_OPTS = ['30', '60', 'About a thousand', 'About a billion'];
const NEXT_STEP = ['Heat it', 'Cool it', 'Let the enzyme build', 'Next cycle'];

/* o.target: the sample holds the stretch the primers fit; o.ph: 0 start, 1 heated, 2 cooled, 3 built; o.copies: the number shown */
function pcrScene(o, label) {
  const w = 680, h = 250;
  const yT = [206, 44, 128, 88][o.ph];                 /* where the mercury stands: room, ~95, 55-72, 75-80 */
  let g = `<rect width="${w}" height="${h}" style="fill:#fff"/>
    <rect x="40" y="30" width="14" height="190" rx="7" style="fill:#F7F5FC;stroke:#9AA3B2;stroke-width:1.5"/>
    <rect x="43" y="${yT}" width="8" height="${216 - yT}" rx="4" style="fill:#D64545"/>
    <circle cx="47" cy="226" r="13" style="fill:#D64545"/>`;
  [[44, T_HOT, 1], [88, T_BUILD, 3], [128, T_COOL, 2]].forEach(([y, t, ph]) => {
    const on = o.ph === ph;
    g += `<path d="M56 ${y} H66" stroke="${on ? '#D64545' : '#9AA3B2'}" stroke-width="${on ? 2.5 : 1.5}"/>
      <text class="lab" x="70" y="${y + 4}" style="fill:${on ? '#B23A3A' : '#767191'};font-size:${on ? 12.5 : 11}px">${esc(t)}</text>`;
  });
  const x0 = 200, x1 = 520, ta = 290, tb = 430;         /* the strands, and the stretch the primers fit */
  const strand = (y, colour, dash) => `<path d="M${x0} ${y} H${x1}" style="stroke:${colour};stroke-width:4;stroke-linecap:round${dash ? ';stroke-dasharray:1 7' : ''}"/>`;
  const target = y => o.target ? `<path d="M${ta} ${y} H${tb}" style="stroke:#E8590C;stroke-width:6;stroke-linecap:round"/>` : '';
  const rungs = (ya, yb, a, b) => { let r = ''; for (let x = a; x <= b; x += 20) r += `<path d="M${x} ${ya} V${yb}" stroke="#B9C6E8" stroke-width="1.5"/>`; return r; };
  if (o.ph === 0) {
    g += rungs(112, 128, x0 + 10, x1 - 10) + strand(112, '#2563EB') + strand(128, '#2563EB') + target(112) + target(128);
  } else {
    g += strand(92, '#2563EB') + strand(152, '#2563EB') + target(92) + target(152);
    if (o.ph >= 2 && o.target) {
      const head = o.ph === 2 ? ' marker-end="url(#arrp)"' : '';
      g += `<path${o.ph === 2 ? ' class="popin"' : ''} d="M${ta} 104 H${ta + 44}" style="stroke:#7733FF;stroke-width:5;stroke-linecap:round"${head}/>
        <path${o.ph === 2 ? ' class="popin"' : ''} d="M${tb} 140 H${tb - 44}" style="stroke:#7733FF;stroke-width:5;stroke-linecap:round"${head}/>`;
    }
    if (o.ph >= 2 && !o.target) {
      g += `<g class="${o.ph === 2 ? 'fadein' : ''}"><path d="M318 122 H354" style="stroke:#7733FF;stroke-width:5;stroke-linecap:round"/>
        <path d="M392 122 H428" style="stroke:#7733FF;stroke-width:5;stroke-linecap:round"/>
        <text class="lab" x="373" y="127" text-anchor="middle" style="fill:#7733FF">?</text></g>`;
    }
    if (o.ph === 3 && o.target) {
      g += `<path class="fadein" d="M${ta + 44} 104 H${x1}" style="stroke:#0B8A75;stroke-width:4;stroke-linecap:round"/>
        <path class="fadein" d="M${tb - 44} 140 H${x0}" style="stroke:#0B8A75;stroke-width:4;stroke-linecap:round"/>` +
        rungs(92, 104, ta + 10, x1 - 10) + rungs(140, 152, x0 + 10, tb - 10);
    }
  }
  g += `<text class="lab" x="${x0}" y="${o.ph === 0 ? 96 : 76}" style="font-size:9.5px">${o.target ? 'THE SAMPLE: DNA WITH THE STRETCH THE PRIMERS FIT' : 'THE SAMPLE: DNA WITHOUT THAT STRETCH'}</text>`;
  if (o.ph >= 2) g += `<text class="lab" x="${x0}" y="184" style="font-size:9.5px;fill:#7733FF">PRIMERS${o.ph === 3 && o.target ? ' &middot; ' : ''}</text>` +
    (o.ph === 3 && o.target ? `<text class="lab" x="${x0 + 62}" y="184" style="font-size:9.5px;fill:#0B8A75">NEW STRANDS</text>` : '');
  g += `<text class="lab" x="604" y="92" text-anchor="middle" style="font-size:9.5px">COPIES OF</text>
    <text class="lab" x="604" y="104" text-anchor="middle" style="font-size:9.5px">THE STRETCH</text>
    <text x="604" y="148" text-anchor="middle" style="font:800 ${String(o.copies).length > 3 ? 26 : 36}px var(--ui);fill:${o.target ? '#E8590C' : '#9AA3B2'}">${o.copies}</text>
    <text class="lab" x="604" y="172" text-anchor="middle" style="font-size:9.5px">AFTER ${o.cycles} ${o.cycles === 1 ? 'CYCLE' : 'CYCLES'}</text>`;
  const defs = `<defs><marker id="arrp" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 z" style="fill:#7733FF"/></marker></defs>`;
  return svgWrap(w, h, defs + g, label);
}

/* ---------------- answer 4: where each medicine stops the virus ---------------- */

const REASONS = [exact(A4, 'medications'), exact(A4, 'mutation')];
const TWO_REASONS = cut(A4, 'There are people that are HIV infected', 'medications and mutation.');
const MUTATION = cut(A4, 'HIV infects CD4T cells', 'into DNA of the cell.');
const WATER = cut(A4, 'For water manipulation', 'than it does not.');
const FREEZE = cut(A4, 'Important note: medications freeze HIV', 'resistant to medications.');
const MED = [
  { name: exact(A4, 'Nucleoside/nucleotide reverse transcriptase inhibitors (NRTIs)'), z: 'cyto', tag: 'NRTI',
    hint: cut(A4, 'When reverse transcriptase tries to assemble', 'instead of real ones.'),
    own: cut(A4, 'Basically this medication larps DNA', 'because of this.') },
  { name: exact(A4, 'Non-nucleoside reverse transcriptase inhibitors (NNRTIs)'), z: 'cyto', tag: 'NNRTI',
    hint: exact(A4, 'NNRTIs interfere with the reverse transcriptase enzyme by binding directly to it'),
    own: exact(A4, 'This medicine stops HIV from taking RNA and making new LARP DNA') },
  { name: exact(A4, 'Integrase inhibitors'), z: 'nuc', tag: 'INTEGRASE INH.',
    hint: exact(A4, 'the viral DNA cannot be stitched into the human chromosome'),
    own: cut(A4, 'When HIV sends his goons', 'LARP DNA just dies.') },
  { name: exact(A4, 'Protease inhibitors (PIs)'), z: 'out', tag: 'PI',
    hint: cut(A4, 'the newly released virus particles', 'and immature'),
    own: cut(A4, 'Basically this thing makes HIV produce baby copies', 'they are harmless') },
  { name: exact(A4, 'Booster drugs'), z: 'none', tag: 'BOOSTER',
    hint: exact(A4, 'deliberately blocks those liver enzymes'),
    own: cut(A4, 'In order to gain more productive drugs', 'from toxins etc.') },
  { name: exact(A4, 'Single-tablet regimens'), z: 'none', tag: 'ONE PILL',
    hint: exact(A4, 'combine two or three antiretroviral drugs from more than one class into a single pill'),
    own: exact(A4, 'Todo and itadori work better together rather than by them selfs') },
];
const SIX = cut(A4, 'There are six main types', 'of antiretroviral drugs.');
const DOCKS4 = exact(A4, 'two receptors CD4 and CCR5');

/* ---------------- answer 5: the story in the order it happened ---------------- */

const EV = [
  exact(A5, 'He was diagnosed with HIV in 1995 and began therapy.'),
  cut(A5, 'In 2006, Brown was diagnosed', '(blood cancer).'),
  cut(A5, 'His physician', 'on the CCR5 receptor.'),
  exact(A5, 'Brown stopped taking his antiretroviral medication on the day of his first transplant.'),
  cut(A5, 'Three months after the first stem cell transplant', 'cell count increased.'),
  cut(A5, 'In addition, blood and tissue samples', 'were tested.'),
];
const EV_TAG = ['1995', '2006', 'TRANSPLANT', 'SAME DAY', '+3 MONTHS', 'AND THEN'];
const EV_SHUFFLE = [3, 0, 5, 2, 4, 1];             /* the order the lines are offered in */
const FAMOUS = cut(A5, 'The most famous case of the person', 'was a Berlin patient.');
const FAILED = cut(A5, 'Many attempts did not succeed', 'after stopping medication');
const RISK = cut(A5, 'Stem cell transplants carry serious risks', 'not as a routine HIV treatment.');
const ONLY_FOR = cut(A5, 'Doctors only perform them', 'not as a routine HIV treatment.');
const IMAGINE = cut(A5, 'Imagine during this treatment', 'very risky for your life.');

function lineScene(n, label) {
  const w = 680, h = 118, x = i => 62 + i * 111;
  let g = `<rect width="${w}" height="${h}" style="fill:#fff"/><path d="M${x(0)} 62 H${x(5)}" stroke="#E7E3F2" stroke-width="4" stroke-linecap="round"/>`;
  if (n > 1) g += `<path d="M${x(0)} 62 H${x(Math.min(n, 6) - 1)}" stroke="#B8860B" stroke-width="4" stroke-linecap="round"/>`;
  EV_TAG.forEach((tag, i) => {
    const on = i < n;
    g += `<circle cx="${x(i)}" cy="62" r="${on ? 11 : 8}" style="fill:${on ? '#B8860B' : '#fff'};stroke:${on ? '#B8860B' : '#C2C6D1'};stroke-width:2"${on && i === n - 1 ? ' class="popin"' : ''}/>` +
      (on ? `<text x="${x(i)}" y="66" text-anchor="middle" style="font:800 11px var(--ui);fill:#fff">${i + 1}</text>
             <text class="lab" x="${x(i)}" y="36" text-anchor="middle" style="font-size:10px;fill:#7A5B00">${tag}</text>` : '');
  });
  if (n >= 6) {
    g += `<g class="popin"><rect x="${x(5) - 46}" y="80" width="92" height="28" rx="8" style="fill:#FFF8E1;stroke:#B8860B;stroke-width:2;stroke-dasharray:5 4"/>
      <text x="${x(5)}" y="99" text-anchor="middle" style="font:800 12px var(--ui);fill:#7A5B00">RESULT: ?</text></g>`;
  }
  return svgWrap(w, h, g, label);
}

/* ---------------- one line from each answer, and whether the trainer showed it ---------------- */
const LINE1 = cut(A1, 'It grows inside of you', 'then kills you.');
const LINE4 = exact(A4, 'medications freeze HIV but do not kill it fully.');

/* ---------------- the trail: the module each answer leans on ---------------- */
const MODS = SHEET.modules;
const HOME = 'Microbes & body systems';
const mod = name => { if (!MODS.includes(name)) throw new Error('not a module of the map: ' + name); return name; };
/* the builder's reading: the module each answer leans on, the line that shows it, and a goal already on the map */
const READING = [
  { n: 1, mod: mod(HOME), goal: ['U7.K2', "Your body's standing army"],
    line: exact(A1, 'it makes your immune system weaker'),
    why: 'Home. A virus, the cells it gets into and what that does to the body&rsquo;s defence is this module &mdash; and this trainer already stands in it.' },
  { n: 2, mod: mod('Cells & membranes'), goal: ['U2.K2', 'Customs at the cell border'],
    line: exact(A2, 'Removal of CCR5 protein from outer layer of CD4T cell'),
    why: 'What a cell lets in is decided by the proteins in its outer layer. Take one away and a door is gone. (The last three lines of this answer, about passing the mutation on, lean on another module: Division &amp; inheritance. One answer can be two stations.)' },
  { n: 3, mod: mod('Molecular genetics'), goal: ['U3.K3', 'Switches, scissors, photocopiers'],
    line: exact(A3, 'a copying machine with condition'),
    why: 'PCR is the photocopier of this goal: heat, primers, and an enzyme that builds DNA.' },
  { n: 4, mod: mod('Biomolecules & enzymes'), goal: ['U1.K3', 'Locks, keys and saboteurs'],
    line: exact(A4, 'this medication larps DNA'),
    why: 'Four of your six headings are medicines that stop an enzyme: the first by posing as its building block, the others by sitting in it. This goal has a word for a molecule that does that: a saboteur.' },
  { n: 5, mod: mod('Thinking like a scientist'), goal: ['U10.K2', 'Every study has a blind spot'],
    line: exact(A5, 'The most famous case of the person who was cured from HIV'),
    why: 'One patient. What can a single case show, and what can it not? The people after him are how anyone found out.' },
];
/* the first words of a question, to tell the rows apart */
const shortQ = n => {
  const q = ASK(n);
  let t = q.slice(0, q.search(/[?,(]|$/)).trim();
  if (t.length > 60 && t.indexOf(' and ') > 12) t = t.slice(0, t.indexOf(' and '));
  return t + (t.length < q.replace(/\?$/, '').length ? '…' : '');
};

boot({
  fresh: () => ({ h: 0, hm: null, c: null, seen0: false, seen2: false, g1: null,
                  s: null, ph: 0, cyc: 0, ncyc: 0, noRun: false, g3: null,
                  rMed: false, rMut: false, m: 0, mm: null,
                  t: 0, tm: null, g5: null,
                  mods: {}, cur: 1, tcmp: false }),
  sheetSeams: [],
  sheetNote: `The sheet has no title, and the file it came in was never named. So this page is called ${iq(SHEET.title)}: the first thing your answer 1 calls the virus. And the answers explain &mdash; they do not say what a player should do. So every move in this trainer is the builder&rsquo;s, made out of your own sentences, and each stage says where the builder had to add something. The answers are long, so each one is folded under its question: tap it to read it as you handed it in.`,

  /* What the cards are, said before the first one is met. The counts come from the cards themselves. */
  groupsLede: 'Eleven questions came up while your five answers were being built into a trainer. They are not eleven mistakes: <b>two</b> are slips that take a minute to fix. The rest are things to finish, to sort or to decide &mdash; and two of them are the best thing on the sheet. Answering a card means changing a line <i>or</i> saying why it is right as it stands; both count the same.',
  groups: [
    { key: 'A', name: 'Fix in a minute', cards: ['cd4t', 'anymut'],
      note: 'A word that does not fit. Your own sheet, or your own course, already has the right one.' },
    { key: 'B', name: 'One more sentence', cards: ['routes', 'and'],
      note: 'A line that stops early. One sentence closes it.' },
    { key: 'C', name: 'Right fact, wrong place', cards: ['ribosome', 'whichtest', 'copies'],
      note: 'What you wrote is true. It is standing at the wrong step, or under the wrong question.' },
    { key: 'D', name: 'Your answers answer each other', cards: ['six', 'repeat'],
      note: 'Something missing in one answer is sitting in another. Seeing that is what a trail is for.' },
    { key: 'E', name: 'Yours to decide', cards: ['sentence', 'trail'],
      note: 'Not about mistakes at all: the one sentence, and the trail with its name.' },
  ],

  stages: [
    /* ---------------- 1 · inside the cell ---------------- */
    {
      key: 'inside', label: 'Inside', title: 'Answer 1 — where each sentence happens', ask: ASK(1),
      note: 'Your first answer tells what the virus does in six sentences. It does not say what a player does with them, so the builder made the move: <b>put each sentence where it happens</b>, in a cell drawn from your own words.',
      done: () => S.x.h >= 6,
      html() {
        const x = S.x, i = x.h;
        const lit = {};
        HOW_ZONE.slice(0, Math.min(i, 5)).forEach((z, k) => { lit[z] = k + 1; });
        let out = answerBox(1) +
          cellScene({ names: [exact(A1, 'CD4T'), exact(A1, 'CCR5')], lit, miss: i < 5 ? x.hm : null, tap: i < 5,
                      pasted: i >= 4, buds: i >= 5, dead: i >= 6 },
            'A cell with two docks on its surface, a ribosome, a place where RNA is turned into DNA, a nucleus, and new viruses leaving on the right.');
        if (i < 5) {
          out += `<div class="now"><span class="src">Sentence ${i + 1} of 6 &middot; tap the place in the cell where it happens</span><span class="vt">${esc(HOW[i])}</span></div>` +
            (x.hm ? '<div class="cap bad">Not there. Read the sentence once more: it names its place.</div>' : '');
        } else if (i === 5) {
          out += `<div class="now"><span class="src">Sentence 6 of 6</span><span class="vt">${esc(HOW[5])}</span></div>
            <div class="scenebtns"><button type="button" class="act" data-act="kill">Show it</button></div>`;
        }
        if (i) {
          out += `<ol class="placed">${HOW.slice(0, i).map((t, k) =>
            `<li><span class="pn">${k + 1}</span><span class="vt">${esc(t)}</span><span class="psay">${HOW_SAY[k]}</span></li>`).join('')}</ol>`;
        }
        if (i >= 1) out += seam('cd4t');
        if (i >= 3) out += seam('ribosome');
        if (i >= 6) {
          out += `<h3 class="sub">And how it gets from one person to the next</h3>
            ${sq(ROUTES, 'Answer 1 · the last lines')}` + seam('routes') +
            guess('The cell, its docks, its ribosome and its nucleus are the builder&rsquo;s drawing: the sheet has no picture. The labels on the docks are the words of your answer 1, spelled as you spelled them.');
        }
        return out;
      },
      on(act, el) {
        const x = S.x;
        if (act === 'z' && x.h < 5) {
          if (el.dataset.z === HOW_ZONE[x.h]) { x.h += 1; x.hm = null; } else x.hm = el.dataset.z;
        } else if (act === 'kill' && x.h === 5) x.h = 6;
        else return false;
      },
    },

    /* ---------------- 2 · the door ---------------- */
    {
      key: 'door', label: 'The door', title: 'Answer 2 — no copy, one copy, two copies', ask: ASK(2),
      note: 'Your second answer says what CCR5 is, and what happens to a person with two copies of the mutation, or with one. The builder made a move out of the last part: <b>set the number of copies and send the virus</b>.',
      done: () => S.x.seen0 && S.x.seen2 && S.x.g1 === 1,
      html() {
        const x = S.x, both = x.seen0 && x.seen2;
        let out = answerBox(2) +
          `<p class="lead">Choose how many copies of ${iq(exact(A2, 'CCR5delta 32'))} this person has. Try the two ends first.</p>
          <div class="vbtns">${COPIES.map((t, c) =>
            `<button type="button" class="vbtn${x.c === c ? ' on' : ''}" data-act="copies" data-c="${c}" ${c === 1 && !both ? 'disabled' : ''}><span class="vt">${esc(t)}</span></button>`).join('')}</div>`;
        const asking = x.c === 1 && x.g1 !== 1;
        out += doorScene(x.c === null ? 0 : x.c, x.c !== null && !asking,
          x.c === null ? 'A stretch of the outside of a cell with six CCR5 docks on it, and three viruses waiting above.'
          : x.c === 2 ? 'The same stretch of cell with no dock on it: the three viruses stay outside.'
          : x.c === 1 ? 'The same stretch of cell with three docks instead of six.'
          : 'The stretch of cell with six docks: three viruses have landed on docks and are going in.');
        if (x.c === 0) {
          out += `<div class="cap">Every dock is in place, and the virus uses one to get in. The docks are not there for the virus &mdash; your answer says what they are for: ${iq(exact(A2, 'CCR5 is a guide/leader for immune cells'))}. The virus only borrows them.</div>`;
        } else if (x.c === 2) {
          out += `<div class="cap good">${iq(TWO_COPIES)} No dock, no way in.</div>`;
        } else if (x.c === 1) {
          out += `<p class="lead">One copy. Before you send the virus: what do you expect?</p>` +
            choice({ opts: ONE_OPTS, right: 1, pick: x.g1, act: 'g1',
                     good: `Your own line: ${iq(ONE_COPY)}`,
                     bad: `Read your own line once more: ${iq(ONE_COPY)}` });
        }
        if (both && x.c !== 1 && x.g1 !== 1) out += '<div class="cap">Both ends tried. Now the middle: one copy.</div>';
        if (x.g1 === 1) {
          out += `<h3 class="sub">Where the copies come from</h3>
            ${sq(cut(A2, 'Can they be passed', 'will have it too'), 'Answer 2 · the last lines')}` + seam('anymut') +
            guess('How many docks one copy leaves is not on the sheet: it says &ldquo;lower&rdquo;, not how much lower. Half is the builder&rsquo;s drawing. And the picture shows only the dock your answer 2 is about; the second one, from answer 1, is left out here.');
        }
        return out;
      },
      on(act, el) {
        const x = S.x;
        if (act === 'copies') {
          const c = +el.dataset.c;
          if (c === 1 && !(x.seen0 && x.seen2)) return false;
          x.c = c;
          if (c === 0) x.seen0 = true;
          if (c === 2) x.seen2 = true;
        } else if (act === 'g1' && x.c === 1 && x.g1 !== 1) x.g1 = +el.dataset.i;
        else return false;
      },
    },

    /* ---------------- 3 · the copier ---------------- */
    {
      key: 'copy', label: 'The copier', title: 'Answer 3 — the copying machine, and its condition', ask: ASK(3),
      note: 'Your third answer lists the tests, gives the three steps of a PCR cycle with their temperatures, and sums PCR up in one picture of your own. The builder made a move out of the three steps: <b>run the cycle by hand</b>, once on each kind of sample.',
      done: () => S.x.cyc >= 2 && S.x.noRun && S.x.g3 === 3,
      html() {
        const x = S.x, inf = x.s === 0;
        let out = answerBox(3) +
          `${sq(cut(A3, 'Think of PCR as a copying machine', 'no copying can happen.'), 'Answer 3 · your own picture of it')}
          <p class="lead">Two samples, named in your words. Choose one and take it through the three steps.</p>
          <div class="vbtns">${SAMPLE.map((t, k) =>
            `<button type="button" class="vbtn${x.s === k ? ' on' : ''}${(k === 0 ? x.cyc >= 2 : x.noRun) ? ' done' : ''}" data-act="sample" data-k="${k}"><span class="vt">${esc(t)}</span></button>`).join('')}</div>`;
        if (x.s === null) return out + pcrScene({ target: true, ph: 0, copies: 1, cycles: 0 }, 'A thermometer with three marks, and a double strand of DNA with one stretch marked.');
        const copies = inf ? 2 ** x.cyc : 0;          /* a cycle counts as soon as its new strands are built */
        const cycles = inf ? x.cyc : x.ncyc;
        out += pcrScene({ target: inf, ph: x.ph, copies, cycles },
          ['The DNA of the sample as a double strand, before the first step.', 'Heated: the two strands have come apart.',
           inf ? 'Cooled: a primer sits on each strand at the marked stretch.' : 'Cooled: the two primers float between the strands and attach nowhere.',
           inf ? 'Built: each strand has a new partner. Two copies of the stretch where there was one.' : 'Nothing has been built: the strands are as they were.'][x.ph]);
        out += `<div class="scenebtns"><button type="button" class="act" data-act="step">${NEXT_STEP[x.ph]}</button></div>`;
        if (x.ph === 1) out += `<div class="cap">${iq(T_HOT)} &middot; ${iq(P_HEAT)}</div>`;
        if (x.ph === 2) out += inf ? `<div class="cap">${iq(T_COOL)} &middot; ${iq(P_COOL)}</div>`
                                   : `<div class="cap bad">${iq(T_COOL)} &middot; The condition is not met: ${iq(P_NONE)}.</div>`;
        if (x.ph === 3) out += inf ? `<div class="cap good">${iq(T_BUILD)} &middot; ${iq(P_BUILD)}</div>`
                                   : `<div class="cap bad">${iq(T_BUILD)} &middot; Nothing to build on: primers ${iq(P_START)}, and there is none in place. Still no copy.</div>`;
        if (x.cyc >= 2) {
          out += `<p class="lead">One stretch went in, and every cycle so far has doubled it. After thirty cycles, how many copies?</p>` +
            choice({ opts: MANY_OPTS, right: 3, pick: x.g3, act: 'g3',
                     good: `2<sup>30</sup> is 1,073,741,824. And that is the point of it, in your words: ${iq(ANTS)}`,
                     bad: 'A cycle does not add one copy. It copies every copy there is. Run it once more and watch the number.' });
        }
        if (x.cyc >= 1 && x.noRun) {
          out += seam('whichtest') +
            guess(`That every cycle doubles the copies is not on your sheet; the builder took it from ${ext(SITE + 'aimthescissors.html', 'Aim the Scissors')}, stage 3. The three temperatures are yours as written. Lab protocols usually run the last step at 72&nbsp;&deg;C (${ext(NIJ_PCR, 'a forensic-science course says so in one line')}): if you keep ${iq(T_BUILD)}, say where the number is from.`);
        }
        return out;
      },
      on(act, el) {
        const x = S.x;
        if (act === 'sample') { x.s = +el.dataset.k; x.ph = 0; }
        else if (act === 'step' && x.s !== null) {
          x.ph = (x.ph + 1) % 4;
          if (x.ph === 3) { if (x.s === 0) x.cyc += 1; else { x.ncyc += 1; x.noRun = true; } }
        } else if (act === 'g3' && x.cyc >= 2 && x.g3 !== 3) x.g3 = +el.dataset.i;
        else return false;
      },
    },

    /* ---------------- 4 · the medicines ---------------- */
    {
      key: 'freeze', label: 'The medicines', title: 'Answer 4 — where each medicine stops the virus', ask: ASK(4),
      note: 'Your fourth answer is the longest: two reasons why a person with HIV may not get AIDS, and six headings about medicines. The builder made two moves out of it: <b>open each reason</b>, then <b>put each heading on the place in the cell where it stops the virus</b>.',
      done: () => S.x.rMed && S.x.rMut && S.x.m >= 6,
      html() {
        const x = S.x, i = x.m;
        let out = answerBox(4) + sq(TWO_REASONS, 'Answer 4 · the first lines') +
          `<p class="lead">Two reasons. Open each.</p>
          <div class="vbtns">${REASONS.map((t, k) =>
            `<button type="button" class="vbtn${(k === 0 ? x.rMed : x.rMut) ? ' on' : ''}" data-act="reason" data-k="${k}"><span class="vt">${esc(t)}</span></button>`).join('')}</div>`;
        if (x.rMut) {
          out += `<h3 class="sub">The second reason on the sheet</h3>${sq(MUTATION, 'Answer 4 · mutation')}${sq(WATER, 'Answer 4 · your own picture of it')}` + seam('copies');
        }
        if (!x.rMed) return out;
        const meds = {};
        MED.slice(0, i).forEach(d => { if (d.z !== 'none') (meds[d.z] = meds[d.z] || []).push(d.tag); });
        out += `<h3 class="sub">The first reason on the sheet</h3>${sq(FREEZE, 'Answer 4 · your own summary')}
          <p class="lead">Six headings follow on the sheet. For each one: where in the cell does it stop the virus?</p>` +
          cellScene({ names: [exact(DOCKS4, 'CD4'), exact(DOCKS4, 'CCR5')], meds, miss: i < 6 ? x.mm : null, tap: i < 6,
                      pasted: true, buds: true, nomed: i >= 6 },
            'The same cell as in stage 1. Each medicine that has been placed is marked in red at the step it stops.');
        if (i < 6) {
          out += `<div class="scenebtns nowhere"><button type="button" class="ghost" data-act="z" data-z="none">Nowhere in this cell: it does not touch the virus</button></div>
            <div class="now"><span class="src">Heading ${i + 1} of 6 &middot; tap where it stops the virus, or the button above</span><span class="vt">${esc(MED[i].name)}</span></div>` +
            (x.mm ? `<div class="cap bad">Not there. The sheet says where: ${iq(MED[i].hint)}</div>` : '');
        }
        if (i) {
          out += `<ol class="placed">${MED.slice(0, i).map((d, k) =>
            `<li><span class="pn">${k + 1}</span><span class="vt">${esc(d.name)}</span><span class="psay">${
              d.z === 'none' ? 'Nowhere in this cell. In your words: ' : 'Placed. In your words: '}${iq(d.own)}</span></li>`).join('')}</ol>`;
        }
        if (i >= 6) {
          out += `<div class="cap">Six headings placed. Four of them stop the virus, at three places. Two of them do not touch it. And one place in the picture has no medicine on it at all.</div>` +
            seam('six') +
            guess(`Your own line for the second heading says the same as your line for the first. The line above it says how the two differ &mdash; ${iq(exact(A4, 'binding directly to it'))} &mdash; and that difference is not in the picture: both are marked at the same step, because both stop the same copying. The docks carry the names your answer 4 gives them, which are not quite the names of answer 1.`);
        }
        return out;
      },
      on(act, el) {
        const x = S.x;
        if (act === 'reason') { if (+el.dataset.k === 0) x.rMed = true; else x.rMut = true; }
        else if (act === 'z' && x.rMed && x.m < 6) {
          if (el.dataset.z === MED[x.m].z) { x.m += 1; x.mm = null; } else x.mm = el.dataset.z;
        } else return false;
      },
    },

    /* ---------------- 5 · Berlin ---------------- */
    {
      key: 'berlin', label: 'Berlin', title: 'Answer 5 — one patient, and after', ask: ASK(5),
      note: 'Your last answer tells one patient&rsquo;s story in a single paragraph, and then says why it is not done for everyone. The builder made two moves out of it: <b>put the story in order</b>, and <b>decide who would be offered the same</b>.',
      done: () => S.x.t >= 6 && S.x.g5 === 1,
      html() {
        const x = S.x, n = x.t;
        let out = answerBox(5) + sq(FAMOUS, 'Answer 5 · the first line') +
          `<p class="lead">${n < 6 ? 'Six lines of the story, out of order. Tap them in the order they happened.' : 'The story, in order.'}</p>` +
          lineScene(n, 'A line with six points in time. The points already placed are filled and numbered.');
        if (n < 6) {
          out += `<div class="vbtns">${EV_SHUFFLE.filter(k => k >= n).map(k =>
            `<button type="button" class="vbtn" data-act="ev" data-k="${k}"><span class="vt">${esc(EV[k])}</span></button>`).join('')}</div>` +
            (x.tm !== null ? '<div class="cap bad">Not yet. Something on the sheet happens before that.</div>' : '');
        }
        if (n) {
          out += `<ol class="placed">${EV.slice(0, n).map((t, k) =>
            `<li><span class="pn">${k + 1}</span><span class="vt">${esc(t)}</span></li>`).join('')}</ol>`;
        }
        if (n < 6) return out;
        out += '<div class="cap">The story on the sheet stops here, at point 6.</div>' + seam('and') +
          `<h3 class="sub">And after him</h3>
          <p class="lead">A person has HIV, takes the medicines every day and is otherwise healthy. Would doctors offer this transplant?</p>` +
          choice({ opts: ['Yes', 'No'], right: 1, pick: x.g5, act: 'g5',
                   good: `No. In your words: ${iq(ONLY_FOR)}`,
                   bad: `The sheet says what the treatment costs: ${iq(IMAGINE)}` });
        if (x.g5 === 1) {
          out += sq(FAILED, 'Answer 5 · why it did not work well') + sq(RISK, 'Answer 5 · why it is not done for everyone') +
            seam('repeat') +
            guess('The order game and the question are the builder&rsquo;s. The six lines are yours, cut from one paragraph; the words above the timeline are the builder&rsquo;s shorthand for them.');
        }
        return out;
      },
      on(act, el) {
        const x = S.x;
        if (act === 'ev' && x.t < 6) {
          if (+el.dataset.k === x.t) { x.t += 1; x.tm = null; } else x.tm = +el.dataset.k;
        } else if (act === 'g5' && x.t >= 6 && x.g5 !== 1) x.g5 = +el.dataset.i;
        else return false;
      },
    },

    /* ---------------- 6 · one line from each answer: the part-by-part stage, here ---------------- */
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
              <br>A goal already on the map where the trail could stop: <a href="${SITE}goals-map-15-18.html#${r.goal[0]}" target="_blank" rel="noopener">${esc(r.goal[1])}</a>.</span>` : ''}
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
    cd4t: {
      kind: 'disagree', stage: 'inside', title: 'A receptor, or a cell?',
      body: () => `<p>Your first sentence names the two things the virus holds on to:</p>
        ${sq(HOW[0], 'Answer 1')}
        <p>Three answers later the same two are named again, and one of them has lost a letter:</p>
        ${sq(exact(A4, 'To infect them it has to attach itself to two receptors CD4 and CCR5.'), 'Answer 4')}
        <p>They cannot both be the name of the receptor. One is the receptor. The other is the <i>cell</i> that carries it &mdash; and that is how your own answer 4 uses the word, one sentence earlier:</p>
        ${sq(exact(A4, 'HIV infects CD4T cells and writes itself onto DNA.'), 'Answer 4')}
        <p>The word stands four times on your sheet. Three times it is the cell, and right. Once it is called a receptor. The picture above carries the label of answer 1; the picture in stage 4 will carry the label of answer 4, so a visitor meets both.</p>`,
      ask: 'Which is the receptor, and which is the cell? Write the first sentence of answer 1 again with the right one.',
      clue: 'The receptor is called \nThe cell that carries it is called \nThe sentence, written again: Hiv gets to a cell then gets inside of it by attaching to ',
    },
    ribosome: {
      kind: 'disagree', stage: 'inside', title: 'The ribosome arrives three steps early',
      body: () => `<p>Your second sentence sends the virus to a ribosome before it has copied anything:</p>
        ${sq(HOW[1], 'Answer 1')}
        <p>But the RNA of your next sentence is not taken from the cell. It is the virus&rsquo;s own, and so is the tool that copies it. Your answer 4 says so:</p>
        ${sq(cut(A4, 'HIV works backward', 'to build a DNA copy of itself.'), 'Answer 4 · the first medicine')}
        <p>And the same answer puts the cell&rsquo;s protein-building to work much later, after the nucleus:</p>
        ${sq(cut(A4, 'After HIV hijacks a human cell', 'builds new HIV proteins.'), 'Answer 4 · the fourth medicine')}
        <p>Building proteins is what a ribosome does. So the ribosome does belong in this story, and your answer 4 has it in the right place. In answer 1 it stands three steps too early, with nothing to do there yet.</p>`,
      ask: 'Where among your six sentences does the ribosome belong, and what does it make there? Move it, and say what the virus carries in with it instead.',
      clue: 'The ribosome belongs after the sentence about \nThere it makes \nWhat the virus brings in with it is ',
    },
    routes: {
      kind: 'hole', stage: 'inside', title: 'Two ways on the sheet. There is a third, and the first is too wide',
      body: () => `<p>The sheet names two ways:</p>
        ${sq(cut(A1, 'Through unsafe intercorse', 'with uninfected blood.'), 'Answer 1')}
        <p>The World Health Organization&rsquo;s ${ext(WHO_FS, 'list')} has a third that is neither of them: from a mother to her child, during pregnancy, at birth or through breast milk.</p>
        <p>And your first way is wider than your own answer 4 allows. There you write about a person on treatment who</p>
        ${sq(exact(A4, 'showed low levels of HIV and did not infect anyone'), 'Answer 4')}
        <p>That is not a detail. A person whose treatment keeps the virus too low to be measured does not pass it on through sex &mdash; the same WHO page says so. So &ldquo;another person who is infected&rdquo; is one sentence short.</p>`,
      ask: 'Add the third way. Then finish your first one so that it agrees with your own answer 4: infected — and what else has to be true?',
      clue: 'The third way is \nSex passes the virus on only if the person who has it ',
    },
    anymut: {
      kind: 'fact', stage: 'door', title: 'Passed on, yes. Like any other mutation, no',
      body: () => `<p>The answer to your own question is right:</p>
        ${sq(cut(A2, 'Can they be passed', 'any other mutation etc.'), 'Answer 2')}
        <p>This mutation is passed on. But not &ldquo;just like any other&rdquo;. Your course has a goal for exactly this, ${ext(SITE + 'goals-map-15-18.html#two-kinds-of-you', 'Two kinds of you')}:
        a change in the DNA of a body cell stays with that body, and only a change that is in the egg or sperm cells can go to a child.
        (${ext(SITE + 'aimthescissors.html', 'Aim the Scissors')}, stage 4, is about who inherits an edit.)</p>
        <p>Your own answer 5 is the test case. The Berlin patient was not born with this mutation. He was given it as an adult, in the blood-forming cells of a donor.</p>`,
      ask: 'Write the middle line again so that it is true of every mutation. Then try it on your answer 5: after the transplant, could the Berlin patient pass the mutation on to a child? Why, or why not?',
      clue: 'A mutation is passed to the next generation only if it is in \nThe Berlin patient’s new mutation was in his \nSo he could ',
    },
    whichtest: {
      kind: 'disagree', stage: 'copy', title: 'One answer, two different tests',
      body: () => `<p>The question asked about the tests &ldquo;for this&rdquo;, and the answer before it was about a gene. Your list of methods, and the end of this answer, are about that gene:</p>
        ${sq(exact(A3, 'How to Check for the CCR5 Mutation'), 'Answer 3')}
        <p>But your own picture of PCR is about something else, the virus:</p>
        ${sq(cut(A3, 'If you are infected', 'no copying can happen.'), 'Answer 3')}
        <p>Both tests exist, both use PCR, and they read their result in opposite ways.</p>
        <p><b>The test for the mutation</b> copies a piece of the person&rsquo;s own CCR5 gene. Its primers sit on either side of the 32 letters, so they attach in <i>everyone</i>. What differs is the length of the copy: 32 letters shorter if the mutation is there, and both lengths at once in a person with one copy (${ext(EID_FIG, 'here is such a gel')}). Your &ldquo;if not, then primers do not attach&rdquo; never happens in this test.</p>
        <p><b>The test for the virus</b> is your copying machine with a condition: no virus, nothing for the primers to hold. But what it copies is the virus&rsquo;s sequence, not &ldquo;your DNA&rdquo;. And in the blood the virus carries its genes as RNA, as your own answer 1 says:</p>
        ${sq(exact(A1, 'Reverse transcripts RNA into viral DNA'), 'Answer 1')}
        <p>PCR copies DNA only. So the laboratory first does what the virus does: it turns the RNA into DNA, with a reverse transcriptase (${ext(MAYO_VL, 'the method is named on the test&rsquo;s own page')}). The test for HIV borrows HIV&rsquo;s own trick.</p>`,
      ask: 'Split the answer in two. Which of your lines belong to the test for the mutation, and which to the test for the virus? For each: what do the primers hold on to, and what tells the laboratory the result?',
      clue: 'The test for the mutation copies \nIts result is read from \nThe test for the virus copies \nBefore it can, the laboratory has to ',
    },
    copies: {
      kind: 'disagree', stage: 'freeze', title: 'The mutation answers a different question',
      body: () => `<p>Question 4 asks about people who <i>are</i> infected and do not get AIDS. Your second reason for them is the mutation:</p>
        ${sq(cut(A4, 'When this receptor does not work', 'into DNA of the cell.'), 'Answer 4')}
        <p>But a person the virus cannot get into is not infected at all. That is an answer to question 2, and a good one. It is not an answer to this question.</p>
        <p>There is a gene answer to question 4, and it is on your sheet &mdash; two answers back, and aimed at the wrong thing:</p>
        ${sq(ONE_COPY, 'Answer 2')}
        <p>In 1996 a ${ext(DEAN, 'study of 1,955 people')} found nobody with two copies among the 1,343 who were infected. And it found that infected people with <b>one</b> copy went on to AIDS more slowly than people with none. One copy is the &ldquo;infected, but&hellip;&rdquo; case.</p>`,
      ask: 'Sort your two lines: which belongs under question 2, and which under question 4? Then write the gene answer to question 4 in one sentence.',
      clue: 'Two copies: the person is \nOne copy: the person can be infected, but \nSo the gene answer to question 4 is ',
    },
    six: {
      kind: 'fact', stage: 'freeze', title: 'Six classes on the sheet, and none of them at the door',
      body: () => `<p>Your answer counts six:</p>
        ${sq(SIX, 'Answer 4')}
        <p>and gives six headings. You have just placed them. Four stop the virus. The other two do not touch it, and your own lines say what they do instead:</p>
        ${sq(MED[4].hint, 'Answer 4 · booster drugs')}
        ${sq(MED[5].hint, 'Answer 4 · single-tablet regimens')}
        <p>A helper drug and a way of packing pills are not classes. So two classes are missing &mdash; and the picture shows where to look: the door.</p>
        <p>The sentence about six classes stands, word for word, on ${ext(AIDSMAP_TYPES, 'aidsmap&rsquo;s page about the types of HIV medicine')}. Read on there, below the part you used. The two missing classes are near the bottom, and one of them blocks a receptor you have written a whole answer about.</p>`,
      ask: 'Find the two classes your list skips. Which one works at the door, and what has it to do with your answer 2? And what would you call the two headings that are not classes?',
      clue: 'The two missing classes are \nThe one at the door works by \nIt does with a medicine what ',
    },
    and: {
      kind: 'hole', stage: 'berlin', title: 'The story stops one sentence early',
      body: () => `<p>The last line of the story:</p>
        ${sq(EV[5], 'Answer 5')}
        <p>Tested &mdash; and? The paragraph ends before it says what the tests found, and that is the sentence the whole answer is waiting for.</p>
        <p>Two more things a visitor will look for: the year of the transplant, which the sheet does not give, and what &ldquo;first&rdquo; is counting:</p>
        ${sq(exact(A5, 'on the day of his first transplant'), 'Answer 5')}
        <p>His doctors&rsquo; own report is short and readable: ${ext(HUTTER, 'Hütter and colleagues, 2009')}.</p>`,
      ask: 'What did the tests find, then and in the years after? Add the missing sentence, the year of the transplant, and what “first” is the first of.',
      clue: 'The tests found \nThe transplant was in \nIt was the first of ',
    },
    repeat: {
      kind: 'fact', stage: 'berlin', title: 'Was it repeated? Your list has only the failures',
      body: () => `<p>The question asked whether anyone tried again. Your answer has the attempts that failed:</p>
        ${sq(FAILED, 'Answer 5')}
        <p>It does not have the ones that worked. By July 2026 the reports counted ${ext(POZ13, 'thirteen people')} who appear to be free of HIV after such transplants: the Berlin patient and twelve after him, in London, D&uuml;sseldorf, New York, Geneva and elsewhere.</p>
        <p>And two of the twelve are a problem for your own first line:</p>
        ${sq(FAMOUS, 'Answer 5')}
        <p>In Geneva the donor had <b>no</b> copy of the mutation (${ext(AIDSMAP_CURE, 'the cases, one by one')}). In Berlin, a second patient&rsquo;s donor had only <b>one</b>, and so had the patient himself. Both men stopped their medicines, and when their doctors reported it the virus had not come back. The doctors of the second Berlin patient call what they saw a change in how the cure is understood (${ext(BERLIN2, 'their report')}).</p>`,
      ask: 'Add the successes to your answer: how many, and where? Then the harder one. If a transplant with no missing door in it can also clear the virus, is your answer 2 the whole explanation? What else does a transplant do to the cells in which the virus hides?',
      clue: 'Since the Berlin patient, \nIf it also works without the mutation, then the mutation is \nWhat a transplant does, besides bringing new cells, is ',
    },
    sentence: {
      kind: 'hole', stage: 'lines', title: 'The one sentence is yours to write',
      body: () => `<p>The sheet of the project you were set ends with one row &mdash; &ldquo;the one sentence they should be able to say afterwards&rdquo; &mdash; and with a remark about it:
        <b>&ldquo;That last row is the whole point of the trainer. If you cannot write it, the trainer is not about anything yet.&rdquo;</b></p>
        <p>Your sheet has five answers and no such sentence. The builder cannot write it for you. But the table above shows what it can be made of: the lines the trainer could show, and the ones it could only repeat. One sentence that a player could say after all five answers &mdash; not a list of five facts, but the thing they add up to.</p>`,
      ask: 'Write the one sentence a player should be able to say after this trainer.',
      clue: 'After this trainer I can say: ',
    },
    trail: {
      kind: 'hole', stage: 'trail', title: 'Five answers are not yet a trail',
      body: () => `<p>The project you were set asks for a trail: four to six stations, each in the module it borrows from, at least three of them outside the trail&rsquo;s home module, and one station that becomes a trainer. Your sheet has five good answers instead, and all five stand under one heading: HIV.</p>
        <p>The answers already reach into other parts of the map; the list above shows where the builder thinks they do. And a station does not have to be a new dot on the map. It can be a stop at a goal that is already there, with one sentence of yours saying what your answer borrows from it.</p>
        <p>The sheet has no name either, and the project says of names: <b>&ldquo;Make them good &mdash; these are the words people will read.&rdquo;</b> The builder did not invent one. It borrowed the first thing you call the virus:</p>
        ${sq(exact(A1, 'HIV(King of infections just like Sukuna with mahoraga combined)'), 'Answer 1 · the first line')}`,
      ask: 'Name the trail: keep the borrowed name or give a better one. Then list its stations — four to six, each with its module — and say which one this trainer should grow out of.',
      clue: 'My trail is called \nIts stations, and the module of each: \n1. \n2. \n3. \n4. \nThe station that becomes the trainer is ',
    },
  },

  /* ---------------- one line from each answer: did the trainer show it? ---------------- */

  check: {
    key: 'lines', label: 'Five lines', title: 'One line from each answer — did the trainer show it?',
    note: 'A trainer is finished when the player can say its one sentence <b>because of what they did</b>, not because they were told. Your sheet has no such sentence yet. But every answer has a line that sums it up in your own words. Check those, one by one.',
    lead: 'One line from each answer, each of them yours. For each: did you <b>see</b> it happen in the trainer, or were you only told?',
    yes: 'I saw it', no: 'I did not', mineYes: 'I saw it', mineNo: 'I did not see it',
    compare: 'Compare with the builder', again: 'Mark them again',
    file: 'ONE LINE FROM EACH ANSWER',
    score: (n, of) => `The trainer showed ${n} of your ${of} lines in full.`,
  },
  cover: [
    { t: LINE1, from: A1, src: 'Answer 1', shown: 'half',
      why: 'Inside the cell, yes: in stage 1 you saw the copies made there, with the cell&rsquo;s own help, and the cell die. But the line says &ldquo;you&rdquo;. Between one dead cell and a person lie years and a whole immune system, and the trainer never showed that step. Your third paragraph has its name: AIDS.' },
    { t: TWO_COPIES, from: A2, src: 'Answer 2', shown: 'yes',
      why: 'Stage 2, with two copies: no dock on the cell, and the three viruses stayed outside.' },
    { t: exact(A3, 'Think of PCR as a copying machine with condition.'), from: A3, src: 'Answer 3', shown: 'yes',
      why: 'Stage 3: you ran the same cycle on two samples. In one the primers found their stretch and it was copied. In the other they found nothing, and nothing was built.' },
    { t: LINE4, from: A4, src: 'Answer 4', shown: 'half',
      why: 'Freeze, yes: in stage 4 each medicine you placed stops one step. &ldquo;Do not kill it fully&rdquo; was in the picture, and the trainer never pointed at it: the viral DNA in the nucleus is still there after all six headings are placed. No medicine on your list takes it out.' },
    { t: IMAGINE, from: A5, src: 'Answer 5', shown: 'no',
      why: 'Told, not shown. Stage 5 used this line as a hint and took your word for it. To show it, a stage would have to say what the treatment does to the old immune system before the new cells arrive &mdash; and where the twenty days come from.' },
  ],
  coverNote: 'Two shown, two half shown, one only told. This is not a mark on your sheet: it says where the trainer, as the builder made it, earns your lines and where it only repeats them. The half-shown and the told ones are where a next version of the trainer would grow.',
  coverSeams: ['sentence'],

  /* ---------------- the report ---------------- */

  fits: [
    `Five questions, five answers, and each one leans on a different part of the map (stage 7 has the builder&rsquo;s reading). The project asks for at least three stations outside the home module of a trail. Your answers reach four, without your having been told to look for them.`,
    `The order of answer 1 is right from the door to the nucleus: attach, copy the RNA into DNA, carry it to the nucleus, paste it in, make many copies. And naming the pasting protein by what it does &mdash; ${iq(exact(A1, 'a protein (that cuts and pastes viral dna into dna)'))} &mdash; is how a trainer should talk.`,
    `${iq(TWO_COPIES)} That is what the papers of 1996 found: with two copies of the deletion the protein cannot be detected at the cell surface. ${iq(exact(A2, '32 letters'))} is right too.`,
    `${iq(exact(A3, 'Think of PCR as a copying machine with condition.'))} The best line on the sheet about PCR: the primers are the condition. And ${iq(ANTS)} says why anyone copies anything.`,
    `For the third and the fourth medicine, your one-line summary says in plain words exactly what the long paragraph above it says: the viral DNA left unpasted, and the particles pushed out unfinished &mdash; ${iq(exact(A4, 'baby copies'))}.`,
    `${iq(exact(A4, 'medications freeze HIV but do not kill it fully.'))} Right, and it is why treatment is for life. So is the line after it, about what happens when someone stops.`,
    `Two of your comparisons explain each other, though they stand far apart on the sheet. ${iq(exact(A4, 'HIV like Mahoraga adapts'))} is the reason for ${iq(MED[5].own)}: a virus that can adapt to one medicine has to adapt to two or three at once.`,
    `The two reasons you give for why the transplant is not done for everyone are the ones doctors give: it is dangerous, and it is only done for people who need it for their cancer in any case.`,
  ],
  answerUse: [
    { use: 'yes', note: 'Stage 1: the six sentences, each put where it happens, and the lines about how the virus is passed on.' },
    { use: 'yes', note: 'Stage 2: the three cases of the mutation, and the lines about inheriting it. The first half of the answer, about what CCR5 does in a healthy body, is not in the trainer (see below).' },
    { use: 'yes', note: 'Stage 3: the three steps of the cycle with your temperatures, and your own picture of PCR.' },
    { use: 'yes', note: 'Stage 4: both reasons, all six headings, and one line of your own for each.' },
    { use: 'yes', note: 'Stage 5: the story in six lines, and the two reasons why it is not for everyone.' },
  ],
  gaps: [
    { text: exact(ASK(5), 'is it possible to repeat this?'), src: 'Question 5',
      why: 'The answer says why attempts failed and why the treatment is not for everyone. It never says yes or no. The second card of stage 5 has what you need to say it.' },
  ],
  leftover: [
    { text: cut(A2, 'Switching on:', 'to activate the immune cell.'), src: 'Answer 2 · how CCR5 works and gets turned off',
      why: 'True, and far beyond what a trainer about HIV needs. The virus does not care how CCR5 is switched on or off, only whether it is on the surface. A trainer gets lighter every time a true thing is left out.' },
    { text: cut(A2, 'The Distress Call:', 'tissue and bloodstream.'), src: 'Answer 2 · how chemokines work, and their two roles',
      why: 'One line of this part is in the trainer, and it is your own: that CCR5 is a guide for immune cells. The rest explains what the dock is for in a healthy body. It could be a station of its own; here it is a list to read past.' },
    { text: cut(A3, 'Common Inhibitors:', 'can disrupt reactions.'), src: 'Answer 3 · cycle limits, inhibitors and purification',
      why: 'Nothing a player does needs proteinase K or xylene cyanol, and a visitor can do nothing with the list.' },
    { text: exact(A3, 'https://www.youtube.com/watch?v=a5jmdh9AnS4&t=78s'), src: 'Answer 3',
      why: 'An address with no word about what is behind it. If the video is where your picture of PCR comes from, say so in one line, and the trainer can point to it.' },
    { text: cut(A3, 'As noted on Quora', 'a doctor or lab.'), src: 'Answer 3 · how to check for the mutation',
      why: 'This part answers another question: where a person could get the test. Its source for that is a question-and-answer forum. The laboratory&rsquo;s own page, which you also give, is the kind of source that can stay.' },
  ],

  exportExtra: () => {
    const x = S.x, say = (opts, i) => (i === null || i === undefined) ? 'not answered' : opts[i];
    return ['', 'WHAT I CHOSE ON THE WAY',
      ` - answer 1, sentences put in their place: ${Math.min(x.h, 6)} of 6`,
      ` - answer 2, one copy of the mutation: ${say(ONE_OPTS, x.g1)}`,
      ` - answer 3, copies after thirty cycles: ${say(MANY_OPTS, x.g3)}`,
      ` - answer 4, headings placed: ${x.m} of 6`,
      ` - answer 5, lines put in order: ${Math.min(x.t, 6)} of 6; would doctors offer the transplant: ${say(['Yes', 'No'], x.g5)}`,
      ' - the module each answer leans on (stage 7):'].concat(
      READING.map(r => `     answer ${r.n}: ${x.mods[r.n] || 'not chosen'} — the builder: ${r.mod}`));
  },
});
})();
