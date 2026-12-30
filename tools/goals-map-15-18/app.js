'use strict';
/* Science Map — behaviour of the page. Two maps are built with this file: 15-18
   (tools/goals-map-15-18/build.py) and 11-14 (tools/goals-map/build.py). DATA and CFG are
   defined by the page; whatever differs between the maps is in them, not here.
   After a change to this file or to template.html, build both maps.
   CFG.tracks switches on the individual tracks of a signed-in student (the interest trail, the modules).
   Node positions are fixed (layout.json): nothing moves after the page opens.
   With ?layout=1 the page works out positions itself; layout.py reads them. */

const W = 1600, H = 1000;
const $ = id => document.getElementById(id);
const esc = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const STRAND = { K: 'Knowledge', A: 'Application', C: 'Creation' };
/* Besides goals the map carries student stations ('S') and Nobel Prizes in Chemistry ('N'):
   a prize is no goal, nothing is checked on it, and all prizes share one colour of their own. */
const NOBEL = CFG.nobel || null;
const isGoal = n => n.strand !== 'S' && n.strand !== 'N';
const STUDENT_WAYS = new Set(['artefact', 'problems', 'case', 'project']);
const BANDS = [[9, 'Completely independently'], [7, 'Doing well'], [5, 'Getting there'], [3, 'Just starting'], [0, 'No evidence yet']];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const svg = d3.select('#graph').attr('viewBox', [0, 0, W, H]);
const root = svg.append('g');
const nodeById = new Map(DATA.nodes.map(n => [n.id, n]));
/* A goal's address is its name, so that a link says where it leads: …#why-salt-snaps-metal-bends.
   The formal name opens it too (…#bonding-and-properties), and so does the code (…#U8.K2). */
function slugify(s) {
  return String(s == null ? '' : s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
const slugOf = new Map(), idBySlug = new Map();
DATA.nodes.forEach(n => {
  let sl = slugify(n.label) || slugify(n.id);
  if (idBySlug.has(sl)) sl += '-' + slugify(n.id);          // two goals with one name: the later one carries its code as well
  slugOf.set(n.id, sl); idBySlug.set(sl, n.id);
});
DATA.nodes.forEach(n => { const f = slugify(n.formal); if (f && !idBySlug.has(f)) idBySlug.set(f, n.id); });
DATA.nodes.forEach(n => { const c = slugify(n.id); if (c && !idBySlug.has(c)) idBySlug.set(c, n.id); });   // old links: #U8.K2, #u8.k2
function nodeFromAddress(p) {
  return nodeById.has(p) ? p : idBySlug.get(slugify(p)) || null;
}
const edgeById = new Map();
DATA.edges.forEach((e, i) => { e.eid = 'e' + i; e.a = nodeById.get(e.s); e.b = nodeById.get(e.t); edgeById.set(e.eid, e); });
const adj = new Map(DATA.nodes.map(n => [n.id, []]));
DATA.edges.forEach(e => { adj.get(e.s).push(e); adj.get(e.t).push(e); });
const unitIds = Object.keys(DATA.units);
/* Besides the trails of the map, a signed-in student has trails of their own (CFG.tracks): the interest trail
   and one per module. Their ids begin with "my:"; they are worked out from the student's own record, drawn in
   a colour of their own, and never written into the address of the page. */
let MYTRAILS = [];
const isMy = id => typeof id === 'string' && id.slice(0, 3) === 'my:';
const trailById = id => (isMy(id) ? MYTRAILS : DATA.trails).find(t => t.id === id);
const MODS_MAX = 5, MOD_NODES_MAX = 12, MOD_NAME_MAX = 40;          /* the limits the progress script keeps too */
const times = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const LAYOUT_MODE = /[?&]layout=/.test(location.search) || DATA.nodes.some(n => typeof n.x !== 'number');
const LAYOUT_ALL = /[?&]layout=all/.test(location.search);

/* what is on screen right now */
const S = { sel: null, hover: null, unit: null, hoverUnit: null, cross: !!CFG.bridgesOn, trail: null, hits: null, spot: null, bare: false, nobel: true };
const shown = n => n.strand !== 'N' || S.nobel;            /* the Nobel Prizes can be switched off */
let K = 1, TX = 0, TY = 0, FAR = false, userMoved = false;
/* While the view chosen for a set of lit goals (a trail, the class's current goals) stands, LITFREE is
   the part of the map that view leaves free: the names of the set are placed inside it. A move by
   hand, or any other flight, lets go of it. */
let LITFREE = null;

/* ---------- geometry ---------- */

function stageBox() { return $('stage').getBoundingClientRect(); }
function svgScale() { const b = stageBox(); return Math.min(b.width / W, b.height / H) || 1; }
function readK() { return 12.5 / (10.5 * svgScale()); }          /* the zoom at which goal names are 12.5 px */
/* The size (in map units) at which the name of a lit goal is drawn when one map unit is `sc` px.
   From 9.5 px on a name is readable as it stands, in the place the layout gave it, where no two
   names touch. Smaller than that, it is drawn large enough to be 11.5 px, and then needs a place. */
function bigFor(sc) { return 10.5 * sc >= 9.5 ? 10.5 : 11.5 / sc; }
function narrow() { return stageBox().width < 700; }

function insets() {
  const st = stageBox(), ins = { l: 16, r: 16, t: 14, b: 14 };
  const pn = $('panel'), tb = $('trailbar');
  if (pn.classList.contains('open')) {
    const r = pn.getBoundingClientRect();
    if (narrow()) ins.b = Math.min(st.height * .6, r.height) + 18; else ins.r = r.width + 26;
  }
  if (!tb.hidden) ins.t = tb.getBoundingClientRect().height + 24;      /* nothing the trail shows may sit under its own bar */
  return ins;
}

/* The view that shows a box of the map inside the free part of the canvas: its zoom and its transform. */
function fitView(minX, maxX, minY, maxY, maxK) {
  const st = stageBox(), s = Math.min(st.width / W, st.height / H) || 1;
  const vw = st.width / s, vh = st.height / s, ox = (W - vw) / 2, oy = (H - vh) / 2, ins = insets();
  const aw = Math.max(80, vw - (ins.l + ins.r) / s), ah = Math.max(80, vh - (ins.t + ins.b) / s);
  const bw = Math.max(1, maxX - minX), bh = Math.max(1, maxY - minY);
  const k = Math.min(aw / bw, ah / bh, maxK);
  return {
    k,
    t: d3.zoomIdentity
      .translate(ox + ins.l / s + (aw - bw * k) / 2 - minX * k, oy + ins.t / s + (ah - bh * k) / 2 - minY * k)
      .scale(k)
  };
}
function fitBox(minX, maxX, minY, maxY, maxK, dur) {
  const t = fitView(minX, maxX, minY, maxY, maxK).t;
  LITFREE = null;
  (dur ? svg.transition().duration(dur) : svg).call(zoom.transform, t);
}
/* What a view leaves free to draw in, in map units: the canvas without its margins and without
   what lies over it (the open panel, the trail's bar). */
function freeOf(t) {
  const st = stageBox(), s = Math.min(st.width / W, st.height / H) || 1;
  const vw = st.width / s, vh = st.height / s, ox = (W - vw) / 2, oy = (H - vh) / 2, ins = insets();
  return [(ox + ins.l / s - t.x) / t.k, (ox + vw - ins.r / s - t.x) / t.k, (oy + ins.t / s - t.y) / t.k, (oy + vh - ins.b / s - t.y) / t.k];
}
function boxOf(ids) {
  let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
  ids.forEach(id => {
    const n = nodeById.get(id), hw = Math.max(30, (n.lw || 60) / 2);
    a = Math.min(a, n.x - hw); b = Math.max(b, n.x + hw); c = Math.min(c, n.y - 30); d = Math.max(d, n.y + 46);
  });
  return [a - 18, b + 18, c - 14, d + 14];
}
/* Fit a set of lit goals (a trail, the class's current goals) with their names. While the map is
   zoomed out those names are drawn large and stand beside their marks: under a mark, over it or to
   a side, wherever no other lit mark or name is and the name stays inside the free part of the
   canvas. Zooming out makes room at the edges but pushes the marks together, so a few views are
   tried, each a little wider, and the one kept has the fewest names without a free place, then the
   fewest names outside; the view around the marks alone wins a tie. If even that view cannot hold
   every name whole and apart (a long trail on a phone), the set is shown bare: the marks and their
   numbers, no names, rather than names cut by the edge or lying on each other. */
function fitLit(ids, maxK, dur) {
  const lit = ids.map(id => nodeById.get(id)).sort(byPlace), box = boxOf(ids);
  let best = null;
  for (let i = 0; i < 6; i++) {
    const view = fitView(...box, maxK), big = bigFor(svgScale() * view.k);
    if (big <= 10.5) { if (!best) best = { box: box.slice(), stuck: 0, out: 0, free: null }; break; }       /* names at their usual size: the box holds them already */
    const free = freeOf(view.t), spot = placeNames(lit, big, free), wider = box.slice();
    spot.forEach(pl => {
      const r = pl[1];
      wider[0] = Math.min(wider[0], r[0] - 10); wider[1] = Math.max(wider[1], r[1] + 10);
      wider[2] = Math.min(wider[2], r[2] - 8); wider[3] = Math.max(wider[3], r[3] + 8);
    });
    if (!best || spot.stuck < best.stuck || (spot.stuck === best.stuck && spot.out < best.out)) best = { box: box.slice(), stuck: spot.stuck, out: spot.out, free };
    if (!spot.out && !spot.stuck) break;
    if (wider.every((v, j) => v === box[j])) break;                              /* nothing more to make room for */
    wider.forEach((v, j) => { box[j] = v; });
  }
  S.bare = best.stuck + best.out > 0;
  fitBox(...best.box, maxK, dur);
  LITFREE = best.free;
  applyState();
}
function fitAll(dur) { fitBox(...boxOf(DATA.nodes.filter(shown).map(n => n.id)), 1.5, dur); }
function flyTo(ids, dur) { fitBox(...boxOf(ids), readK() * (ids.length === 1 ? 1.05 : 1.15), dur == null ? 520 : dur); }

/* ---------- layers ---------- */

const terrG = root.append('g');
const classG = root.append('g').attr('class', 'classlayer');      /* where the class has been, and where it is now */
const linkG = root.append('g');
const trailG = root.append('g');
const nodeG = root.append('g');
const trailNumG = root.append('g');

/* territories: a pale blob behind each unit's cluster, in the unit's colour */
function hullPath(pts) {
  if (!pts.length) return '';
  if (pts.length < 3) return 'M' + pts.map(p => p.join(',')).join('L') + 'l.01,0';
  return 'M' + d3.polygonHull(pts).map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + 'Z';
}
const terrSel = terrG.selectAll('path').data(unitIds).join('path').attr('class', 'terr-blob')
  .style('fill', u => DATA.units[u].soft).style('stroke', u => DATA.units[u].soft)
  .on('pointerenter', (ev, u) => { if (ev.pointerType === 'mouse') hoverUnit(u, ev); })
  .on('pointermove', ev => { if (ev.pointerType === 'mouse') moveTip(ev); })
  .on('pointerleave', () => hoverUnit(null))
  .on('click', (ev, u) => {
    ev.stopPropagation();
    if (Object.keys(POPS).some(p => !$(p).hidden)) { closePops(); return; }
    if (S.sel) { select(null); return; }          /* a click beside a goal closes it, as on empty canvas */
    focusUnit(S.unit === u ? null : u);
  });

/* the shelves of Nobel Prizes: a plate in the unit's colour behind each */
const plateSel = terrG.selectAll('rect').data(DATA.plates || []).join('rect').attr('class', 'terr-plate')
  .attr('x', p => p.x).attr('y', p => p.y).attr('width', p => p.w).attr('height', p => p.h).attr('rx', 26)
  .style('fill', p => DATA.units[p.u].soft)
  .on('pointerenter', (ev, p) => { if (ev.pointerType === 'mouse') hoverUnit(String(p.u), ev, true); })
  .on('pointermove', ev => { if (ev.pointerType === 'mouse') moveTip(ev); })
  .on('pointerleave', () => hoverUnit(null))
  .on('click', ev => {
    ev.stopPropagation();
    if (Object.keys(POPS).some(p => !$(p).hidden)) { closePops(); return; }
    if (S.sel) { select(null); return; }
    if (K < readK() * .9) {                    /* too far to read the shelf: come closer, right where the click was */
      const m = d3.pointer(ev, root.node());
      userMoved = true;
      fitBox(m[0] - 1, m[0] + 1, m[1] - 1, m[1] + 1, readK() * 1.05, 520);
    }
  });

/* links */
const linkSel = linkG.selectAll('g').data(DATA.edges).join('g').attr('class', e => 'edge ' + e.type);
const linkLine = linkSel.append('path').attr('class', e => 'link ' + e.type)
  .attr('stroke', e => e.type === 'unit' ? DATA.units[e.a.unit].deep : null);
const linkHit = linkSel.append('path').attr('class', 'linkhit')
  .on('click', (ev, e) => { ev.stopPropagation(); select('edge', e.eid); });
const KIND_GLYPH = { trainer: '⚡', slides: '▶', reading: '≡', assignment: '✎', video: '▶' };
const kGlyph = l => KIND_GLYPH[l.k] || '⚡';
const kClass = l => 'badge-link k-' + (l.k || 'trainer');
const edgeBadge = linkSel.filter(e => e.links.length).append('a')
  .attr('href', e => e.links[0].u).attr('target', '_blank').attr('rel', 'noopener')
  .attr('class', e => kClass(e.links[0]))
  .on('click', (ev, e) => { ev.stopPropagation(); TRACK.material(e.t, e.links[0].t, e.links[0].k); });
edgeBadge.append('title').text(e => 'Open: ' + e.links[0].t);
edgeBadge.append('circle').attr('class', 'core').attr('r', 7.5);
edgeBadge.append('text').attr('y', 3.2).attr('text-anchor', 'middle').attr('font-size', '8.5px').attr('fill', '#fff').text(e => kGlyph(e.links[0]));

/* nodes */
function shapeFor(g, n) {
  if (n.strand === 'N') {          /* a Nobel Prize: a pill with its year, one colour in every unit */
    g.append('rect').attr('class', 'shape nobel').attr('x', -17).attr('y', -8.5).attr('width', 34).attr('height', 17).attr('rx', 8.5);
    return;
  }
  if (n.strand === 'S') {          /* student work, not a goal: amber and dashed */
    g.append('circle').attr('class', 'shape student').attr('r', 15).attr('fill', '#FFFBEA').attr('stroke', '#B8860B');
    return;
  }
  const u = DATA.units[n.unit];
  if (n.strand === 'K') g.append('circle').attr('class', 'shape').attr('r', 14).attr('fill', u.soft).attr('stroke', u.deep);
  else if (n.strand === 'A') g.append('rect').attr('class', 'shape').attr('x', -12).attr('y', -12)
    .attr('width', 24).attr('height', 24).attr('rx', 6).attr('fill', u.soft).attr('stroke', u.deep);
  else g.append('rect').attr('class', 'shape').attr('x', -11).attr('y', -11).attr('width', 22).attr('height', 22)
    .attr('rx', 4).attr('fill', u.soft).attr('stroke', u.deep).attr('transform', 'rotate(45)');
}
const nodeSel = nodeG.selectAll('g').data(DATA.nodes).join('g')
  .attr('class', n => n.strand === 'N' ? 'node nobel' : 'node').attr('tabindex', 0).attr('role', 'button')
  .attr('aria-label', n => n.label + (n.strand === 'S' ? ', student station' : ', ' + n.formal))
  .on('click', (ev, n) => { ev.stopPropagation(); select('node', n.id, FAR && !S.trail); })
  .on('keydown', (ev, n) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select('node', n.id, true); } })
  .on('pointerenter', (ev, n) => { if (ev.pointerType === 'mouse') { S.hover = n.id; applyState(); if (n.strand === 'N') nodeTip(n, ev); } })   /* a tap must not leave a hover behind */
  .on('pointermove', (ev, n) => { if (n.strand === 'N' && ev.pointerType === 'mouse') moveTip(ev); })
  .on('pointerleave', (ev, n) => { if (S.hover) { S.hover = null; applyState(); } if (n.strand === 'N') $('tip').hidden = true; });
nodeSel.append('circle').attr('class', 'hit').attr('r', 20);
nodeSel.append('circle').attr('class', 'ring').attr('r', 20);
nodeSel.each(function (n) { shapeFor(d3.select(this), n); });
nodeSel.append('text').attr('class', 'emoji').text(n => n.strand === 'N' ? '' : n.emoji);
/* A prize carries its year in the mark and its name on two lines: the part every prize shares, small, and its own. */
nodeSel.filter(n => n.strand === 'N').append('text').attr('class', 'yr').attr('y', 3.1).text(n => n.year);
nodeSel.filter(n => n.strand === 'N').append('text').attr('class', 'pre').attr('y', 19.5).text(NOBEL ? NOBEL.prefix : '');
nodeSel.append('text').attr('class', 'lbl').attr('y', 28).text(n => n.strand === 'N' ? n.short : n.label);
const tick = nodeSel.append('g').attr('class', 'tick').attr('transform', 'translate(-14,13)');
tick.append('circle').attr('r', 6);
tick.append('text').attr('y', 2.9).text('✓');
/* a station the student has put into one of their modules carries a star */
const modMark = nodeSel.append('g').attr('class', 'mm').attr('transform', 'translate(15,13)');
modMark.append('circle').attr('r', 6.5);
modMark.append('text').attr('y', 2.8).text('★');
/* What the badge of a mark opens: its first material; where a goal has only videos, the first of them
   (the simpler ones come first). The number beside it counts materials and videos together. */
const firstRes = n => n.links[0] || (n.watch && n.watch.length ? { u: n.watch[0].u, t: n.watch[0].t, k: 'video' } : null);
const resCount = n => n.links.length + (n.watch ? n.watch.length : 0);
const nodeBadge = nodeSel.filter(n => firstRes(n)).append('a')
  .attr('href', n => firstRes(n).u).attr('target', '_blank').attr('rel', 'noopener')
  .attr('class', n => kClass(firstRes(n))).attr('transform', 'translate(14,-14)')
  .on('click', (ev, n) => { ev.stopPropagation(); TRACK.material(n.id, firstRes(n).t, firstRes(n).k); });
nodeBadge.append('title').text(n => (n.links.length ? 'Open: ' : 'Watch: ') + firstRes(n).t + (resCount(n) > 1 ? ` (+${resCount(n) - 1} more: select the goal)` : ''));
nodeBadge.append('circle').attr('class', 'halo').attr('r', 12);
nodeBadge.append('circle').attr('class', 'core').attr('r', 9);
nodeBadge.append('text').attr('y', 3.6).attr('text-anchor', 'middle').attr('font-size', '10px').attr('fill', '#fff').text(n => kGlyph(firstRes(n)));
nodeBadge.filter(n => resCount(n) > 1).append('circle').attr('cx', 8).attr('cy', 7).attr('r', n => resCount(n) > 9 ? 6.5 : 5.5).attr('fill', '#fff').attr('stroke', 'var(--line)').attr('stroke-width', 1);
nodeBadge.filter(n => resCount(n) > 1).append('text').attr('x', 8).attr('y', 9.6).attr('text-anchor', 'middle')
  .attr('font-size', '7.5px').attr('font-weight', '700').attr('fill', 'var(--fg)').text(n => resCount(n));

function edgeCtl(e) {
  const sx = e.a.x, sy = e.a.y, tx = e.b.x, ty = e.b.y;
  return [(sx + tx) / 2 + (ty - sy) * .08, (sy + ty) / 2 + (sx - tx) * .08];
}
function edgePath(e) { const c = edgeCtl(e); return `M${e.a.x},${e.a.y} Q${c[0]},${c[1]} ${e.b.x},${e.b.y}`; }
function draw() {
  linkLine.attr('d', edgePath);
  linkHit.attr('d', edgePath);
  edgeBadge.attr('transform', e => { const c = edgeCtl(e); return `translate(${c[0]},${c[1]})`; });
  nodeSel.attr('transform', n => `translate(${n.x},${n.y})`);
  terrSel.attr('d', u => hullPath(DATA.nodes.filter(n => String(n.unit) === u && n.strand !== 'N')
    .reduce((a, n) => { a.push([n.x, n.y - 4], [n.x, n.y + 22]); return a; }, [])));
  drawTrail();
}

/* ---------- zoom ---------- */

const zoom = d3.zoom().scaleExtent([.3, 4]).on('zoom', ev => {
  if (ev.sourceEvent) { userMoved = true; LITFREE = null; }
  root.attr('transform', ev.transform);
  K = ev.transform.k; TX = ev.transform.x; TY = ev.transform.y;
  onZoom();
});
svg.call(zoom).on('dblclick.zoom', null);
svg.on('click', () => { const had = !!S.sel; closePops(); select(null); if (!had && S.spot) showNow(false); });

function onZoom() {
  const sc = svgScale() * K, far = 10.5 * sc < 8.4;
  if (far !== FAR) { FAR = far; root.classed('far', far); }
  styleLabels();
  placeTrailNums();
  nodeSel.select('circle.hit').attr('r', n => Math.min(n.strand === 'N' ? 26 : 34, Math.max(20, 15 / sc)));     /* prizes stand 54 apart */
  markHere();
}
/* Where the names of lit goals go when they are drawn large (font size `big`, in map units): below
   the mark, or above it, right or left of it, or below or above and running to one side, when the
   first place is taken by another lit mark or name or (if `free`, a box, is given) reaches outside it.
   Returns id -> [where, the box of the name], with .stuck = how many found no place clear of the
   others and .out = how many stand outside `free`. The order of `lit` decides who chooses first. */
const byPlace = (a, b) => a.y - b.y || a.x - b.x;
function placeNames(lit, big, free) {
  const placed = [], spot = new Map();
  spot.stuck = 0; spot.out = 0;
  const crowded = lit.length > 1 && lit.length <= 24;                              /* past that, names simply go below */
  const hits = r => placed.some(q => r[0] < q[1] && r[1] > q[0] && r[2] < q[3] && r[3] > q[2]);
  const inside = r => !free || (r[0] >= free[0] && r[1] <= free[1] && r[2] >= free[2] && r[3] <= free[3]);
  if (crowded) lit.forEach(n => placed.push([n.x - 22, n.x + 22, n.y - 20, n.y + 17]));      /* the lit marks themselves are in the way too */
  lit.forEach(n => {
    const w = (n.lw || 60) * big / 10.5 + 6, g = 24, e = 12;
    const below = [n.y + 18 + big * .1, n.y + 18 + big * 1.25], above = [n.y - 21 - big * 1.1, n.y - 21 + big * .2], mid = [n.y - big * .65, n.y + big * .65];
    const cand = [
      ['below', [n.x - w / 2, n.x + w / 2].concat(below)],
      ['above', [n.x - w / 2, n.x + w / 2].concat(above)],
      ['right', [n.x + g, n.x + g + w].concat(mid)],
      ['left', [n.x - g - w, n.x - g].concat(mid)],
      ['below-r', [n.x - e, n.x - e + w].concat(below)],
      ['below-l', [n.x + e - w, n.x + e].concat(below)],
      ['above-r', [n.x - e, n.x - e + w].concat(above)],
      ['above-l', [n.x + e - w, n.x + e].concat(above)]
    ];
    let pick = cand[0];
    if (crowded) {
      pick = cand.find(c => !hits(c[1]) && inside(c[1])) || cand.find(c => !hits(c[1]));
      if (!pick) { pick = cand[0]; spot.stuck++; }
      if (!inside(pick[1])) spot.out++;
    }
    spot.set(n.id, pick); placed.push(pick[1]);
  });
  return spot;
}
/* A name that must be read while the map is zoomed out is drawn at a readable size. */
function styleLabels() {
  const sc = svgScale() * K, big = bigFor(sc), grow = big > 10.5;
  const lit = grow ? DATA.nodes.filter(n => n._lit && n.strand !== 'N').sort(byPlace) : [];
  const spot = lit.length > 1 && lit.length <= 24 ? placeNames(lit, big, LITFREE) : new Map();
  nodeSel.select('text.lbl').each(function (n) {
    if (n.strand === 'N') {                    /* on its shelf a prize has no room for a large name: it is read by zooming in */
      if (n._sig !== 'N') { n._sig = 'N'; n._fs = 10.5; this.setAttribute('y', 31.5); }
      return;
    }
    const fs = n._lit ? big : 10.5, at = (spot.get(n.id) || ['below'])[0], sig = fs + at;
    if (n._sig === sig) return;
    n._sig = sig; n._fs = fs;
    const row = at.split('-')[0], run = at.split('-')[1] || (row === 'right' ? 'r' : row === 'left' ? 'l' : '');
    this.style.fontSize = fs + 'px';
    this.style.strokeWidth = (fs / 3) + 'px';
    this.style.textAnchor = run === 'r' ? 'start' : run === 'l' ? 'end' : 'middle';
    this.setAttribute('x', row === 'right' ? 24 : row === 'left' ? -24 : run === 'r' ? -12 : run === 'l' ? 12 : 0);
    this.setAttribute('y', row === 'above' ? -21 : row === 'below' ? 18 + fs * .95 : fs * .35);
  });
}
/* Which units are in view: a dot on their chips, once the map is zoomed in. */
function markHere() {
  const st = stageBox(), s = Math.min(st.width / W, st.height / H) || 1;
  const vw = st.width / s, vh = st.height / s, ox = (W - vw) / 2, oy = (H - vh) / 2;
  const x0 = (ox - TX) / K, x1 = (ox + vw - TX) / K, y0 = (oy - TY) / K, y1 = (oy + vh - TY) / K;
  const seen = new Set(); let inside = 0;
  const all = DATA.nodes.filter(shown);
  all.forEach(n => { if (n.x >= x0 && n.x <= x1 && n.y >= y0 && n.y <= y1) { inside++; seen.add(String(n.unit)); } });
  const few = inside < all.length * .6 && seen.size <= 3;
  unitIds.forEach(u => chips[u].classList.toggle('here', few && seen.has(u)));
}
function setExtent() { zoom.scaleExtent([.3, Math.max(2.6, 16 / (10.5 * svgScale()))]); }

$('zIn').addEventListener('click', () => { userMoved = true; svg.transition().duration(220).call(zoom.scaleBy, 1.5); });
$('zOut').addEventListener('click', () => { userMoved = true; svg.transition().duration(220).call(zoom.scaleBy, 1 / 1.5); });
$('zFit').addEventListener('click', () => { userMoved = false; fitAll(420); });

/* ---------- what is lit, what is dimmed ---------- */

function crossShown(e, focus) {
  if (e.type === 'nobel') return S.nobel && (!!(focus && (e.s === focus || e.t === focus)) || !!(S.sel && S.sel.kind === 'edge' && S.sel.id === e.eid));
  if (e.type !== 'cross' || S.cross) return true;
  if (focus && (e.s === focus || e.t === focus)) return true;
  return !!(S.sel && S.sel.kind === 'edge' && S.sel.id === e.eid);
}
function applyState() {
  const selNode = S.sel && S.sel.kind === 'node' ? S.sel.id : null;
  const focus = selNode || (S.trail || S.hits || S.spot ? null : S.hover);
  let lit = null, mode = '';
  if (S.trail) { lit = new Set(trailById(S.trail.id).steps); mode = 'trail'; }
  else if (S.hits) { lit = S.hits; mode = 'hits'; }
  else if (S.spot) { lit = S.spot; mode = 'spot'; }
  else if (focus) { lit = new Set([focus]); adj.get(focus).forEach(e => { lit.add(e.s); lit.add(e.t); }); mode = 'focus'; }
  else if (S.sel && S.sel.kind === 'edge') { const e = edgeById.get(S.sel.id); lit = new Set([e.s, e.t]); mode = 'edge'; }
  else if (S.unit != null) { lit = new Set(DATA.nodes.filter(n => String(n.unit) === S.unit).map(n => n.id)); mode = 'unit'; }

  nodeSel.each(n => { n._lit = lit ? lit.has(n.id) || n.id === S.hover || n.id === selNode : n.id === S.hover; })
    .classed('lit', n => n._lit)
    .classed('dim', n => !!lit && !n._lit)
    .classed('sel', n => n.id === selNode);
  linkSel.style('display', e => crossShown(e, focus) ? null : 'none')
    .classed('dim', e => {
      if (!lit) return false;
      if (mode === 'focus') return !(e.s === focus || e.t === focus);
      if (mode === 'edge') return e.eid !== S.sel.id;
      if (mode === 'unit') return !(lit.has(e.s) && lit.has(e.t));
      return true;
    })
    .classed('sel', e => !!S.sel && S.sel.kind === 'edge' && S.sel.id === e.eid);
  root.classed('bare', !!S.bare && ((mode === 'trail' && S.trail.i < 0 && !selNode) || mode === 'spot'));
  terrSel.classed('dim', u => (S.unit != null && u !== S.unit) || mode === 'trail' || mode === 'hits' || mode === 'spot')
    .classed('hl', u => u === S.hoverUnit || (S.unit != null && u === S.unit));
  plateSel.classed('dim', p => (S.unit != null && String(p.u) !== S.unit) || mode === 'trail' || mode === 'hits' || mode === 'spot')
    .classed('hl', p => String(p.u) === S.hoverUnit || (S.unit != null && String(p.u) === S.unit));
  /* the class layer steps back with everything else; the spotlight keeps its beacons */
  classG.selectAll('g.cl-unit').each(function () {
    const u = this.getAttribute('data-u');
    this.classList.toggle('dim', mode === 'unit' ? u !== S.unit : mode === 'trail' || mode === 'hits' || mode === 'focus' || mode === 'edge');
    this.classList.toggle('spot', mode === 'spot');
  });
  styleLabels();
}

/* ---------- units: chips are the legend and the navigator ---------- */

const chips = {};
unitIds.forEach(u => {
  const info = DATA.units[u], b = document.createElement('button');
  b.className = 'uchip'; b.type = 'button'; b.dataset.u = u;
  b.style.borderColor = info.deep; b.style.color = info.deep; b.style.background = info.soft;
  b.textContent = `U${u} · ${info.name}`;
  b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => focusUnit(S.unit === u ? null : u));
  b.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') hoverUnit(u); });
  b.addEventListener('pointerleave', () => hoverUnit(null));
  $('units').appendChild(b);
  chips[u] = b;
});
/* The Nobel Prizes have a chip of their own after the units: it is their legend, and it hides or shows them. */
function setNobel(on, quiet) {
  S.nobel = !!on;
  svg.classed('no-nobel', !S.nobel);
  const b = $('nchip');
  if (b) { b.setAttribute('aria-pressed', String(S.nobel)); b.classList.toggle('off', !S.nobel); }
  if (!S.nobel && S.sel && (S.sel.kind === 'node' ? nodeById.get(S.sel.id).strand === 'N' : edgeById.get(S.sel.id).type === 'nobel')) select(null);
  applyState();
  if (S.sel) renderPanel();
  if (!quiet && !userMoved) fitAll(420);
}
if (NOBEL) {
  const b = document.createElement('button');
  b.className = 'nchip'; b.id = 'nchip'; b.type = 'button';
  b.textContent = `🏅 Nobel Prizes · ${CFG.counts.nobel}`;
  b.title = 'Nobel Prizes in Chemistry: show or hide them';
  b.setAttribute('aria-pressed', 'true');
  b.addEventListener('click', () => setNobel(!S.nobel));
  $('units').appendChild(b);
}
function hoverUnit(u, ev, shelf) {
  S.hoverUnit = u;
  unitIds.forEach(x => chips[x].classList.toggle('hl', x === u));
  terrSel.classed('hl', x => x === u || (S.unit != null && x === S.unit));
  plateSel.classed('hl', p => String(p.u) === u || (S.unit != null && String(p.u) === S.unit));
  const tip = $('tip');
  if (u && ev) { tip.textContent = `U${u} · ${DATA.units[u].name}` + (shelf ? ' · its Nobel Prizes' : ''); tip.hidden = false; moveTip(ev); } else tip.hidden = true;
}
function nodeTip(n, ev) {
  const tip = $('tip');
  tip.textContent = `${n.label} · ${n.year}`; tip.hidden = false; moveTip(ev);
}
function moveTip(ev) {
  const st = stageBox(), tip = $('tip');
  if (tip.hidden) return;
  tip.style.left = Math.min(st.width - tip.offsetWidth - 6, ev.clientX - st.left + 12) + 'px';
  tip.style.top = (ev.clientY - st.top + 16) + 'px';
}
function focusUnit(u, quiet) {
  S.unit = u == null ? null : String(u);
  unitIds.forEach(x => {
    chips[x].classList.toggle('on', x === S.unit);
    chips[x].classList.toggle('off', S.unit != null && x !== S.unit);
    chips[x].setAttribute('aria-pressed', String(x === S.unit));
  });
  if (S.unit != null) {
    if (S.sel && !(S.sel.kind === 'node' && String(nodeById.get(S.sel.id).unit) === S.unit)) select(null, null, false, true);
    if (S.trail) endTrail(true);
    if (S.spot) showNow(false, true);
    userMoved = true;
    /* the unit's goals together with its shelf of prizes if both can be read at once; otherwise the goals */
    const mine = DATA.nodes.filter(n => String(n.unit) === S.unit && shown(n)).map(n => n.id);
    const core = mine.filter(id => nodeById.get(id).strand !== 'N');
    const roomy = mine.length > core.length && fitView(...boxOf(mine), readK() * 1.15).k * svgScale() * 10.5 >= 11.5;
    flyTo(roomy ? mine : core);
  } else if (!quiet) { userMoved = false; fitAll(420); }
  applyState(); setHash();
}

/* ---------- panel ---------- */

function unitChip(n) {
  const u = DATA.units[n.unit];
  return `<span class="chip" style="background:${u.soft};color:${u.deep}">Unit ${n.unit} · ${esc(u.name)}</span>`;
}
function fmtDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? `${+m[3]} ${MONTHS[+m[2] - 1]}` : '';
}
function statusText(c) {
  const d = fmtDate(c.when);
  if (c.status === 'planned') return 'Planned for you';
  if (c.status === 'redo') return 'Redo';
  if (c.status === 'checked') return 'Checked' + (d ? ' · ' + d : '');
  return 'Done' + (d ? ' · ' + d : '');
}
const okUrl = u => /^https?:\/\//i.test(u || '');          /* only a web address ever becomes a link */
/* What a material is called and what kind it is, on its link: the student's own trail notes it when the link is followed. */
const mat = (t, k) => ` data-mt="${esc(t)}" data-mk="${esc(k)}"`;
function wayRow(n, w, c, mine) {
  const st = c ? c.status : '';
  const title = okUrl(w.u) ? `<a href="${esc(w.u)}" target="_blank" rel="noopener"${mat(w.title, w.way)}>${esc(w.title)}</a>` : esc(w.title);
  const note = w.who === 'auto' ? 'Counts when you reach full score in the trainer.'
    : w.who === 'teacher' ? 'Checked by your teacher.' : 'You hand this one in.';
  let extra = '';
  if (c && c.score != null && c.score !== '') {
    const band = BANDS.find(b => Number(c.score) >= b[0]);
    extra += `<div class="wnote"><b>${esc(c.score)} of 10</b>${band ? ' · ' + band[1] : ''}</div>`;
  }
  if (c && okUrl(c.work)) extra += `<div class="wnote">Your work: <a href="${esc(c.work)}" target="_blank" rel="noopener">${esc(c.work.replace(/^https?:\/\//, '').slice(0, 44))}</a></div>`;
  if (c && c.note) extra += `<div class="wfb"><b>Teacher's note</b>${esc(c.note)}</div>`;
  let act = '';
  if (ME.on() && w.who === 'student') {
    if (!st || st === 'planned' || st === 'redo') {
      act = `<div class="wact"><input type="url" inputmode="url" placeholder="Link to your work (optional)" aria-label="Link to your work">
        <button class="go" type="button" data-done="${esc(w.id)}">Mark as done</button></div><div class="werr" hidden></div>`;
    } else if (st === 'done' && c.by === 'student') {
      act = `<div class="wact"><button class="undo" type="button" data-undo="${esc(w.id)}">Undo</button></div>`;
    }
  }
  return `<div class="way${mine ? ' mine' : ''}${st ? ' st-' + st : ''}" data-task="${esc(w.id)}">
    <div class="wtop"><span class="wk">${esc(w.way)}</span>${c ? `<span class="wst ${st}">${statusText(c)}</span>` : ''}</div>
    <div class="wtitle">${title}</div><div class="wnote">${note}</div>${extra}${act}</div>`;
}
function waysHtml(n) {
  const rows = ME.rows(n.id), byTask = new Map(rows.map(c => [c.task, c]));
  const own = rows.filter(c => !n.ways.some(w => w.id === c.task));       /* written by the teacher for this student */
  let h = '';
  if (own.length) {
    h += `<div class="rsec"><h4>Your check</h4>${own.map(c => wayRow(n, {
      id: c.task, way: c.way || 'task', who: STUDENT_WAYS.has(c.way) ? 'student' : 'teacher', title: c.title || 'A task from your teacher', u: c.link
    }, c, true)).join('')}</div>`;
  }
  h += `<div class="rsec"><h4>${own.length ? 'Other ways to show it' : 'How to show it'}</h4>${n.ways.map(w => wayRow(n, w, byTask.get(w.id), false)).join('')}</div>`;
  return h;
}
function connRow(e, other) {
  const o = nodeById.get(other), u = DATA.units[o.unit];
  return `<button class="conn" type="button" data-go="${o.id}"><span class="ce">${o.emoji}</span>
    <span class="ct">${esc(o.label)}${e && e.type === 'cross' ? '<span class="br">bridge</span>' : ''}${e ? `<span class="cr">${esc(e.reason)}</span>` : `<span class="cr">${esc(o.strand === 'S' ? 'Student station' : o.formal)}</span>`}</span>
    ${o.strand === 'N' ? `<span class="cu nob">${o.year}</span>` : `<span class="cu" style="background:${u.soft};color:${u.deep}">${o.strand === 'S' ? '✏️' : 'U' + o.unit}</span>`}</button>`;
}
function connHtml(n) {
  const order = (a, b) => (a.type === 'cross') - (b.type === 'cross');
  const mine = adj.get(n.id).filter(e => e.type !== 'nobel'), prizes = adj.get(n.id).filter(e => e.type === 'nobel' && e.s === n.id);
  const ins = mine.filter(e => e.t === n.id).sort(order), outs = mine.filter(e => e.s === n.id).sort(order);
  let h = '';
  if (ins.length) h += `<div class="rsec"><h4>Builds on</h4>${ins.map(e => connRow(e, e.s)).join('')}</div>`;
  if (outs.length) h += `<div class="rsec"><h4>Leads to</h4>${outs.map(e => connRow(e, e.t)).join('')}</div>`;
  if (prizes.length) h += `<div class="rsec"><h4>Nobel Prizes behind this goal</h4>${prizes.sort((a, b) => a.b.year - b.b.year).map(e => connRow(e, e.t)).join('')}</div>`;
  return h;
}
function resHtml(links, heading) {
  if (!links.length) return '';
  return `<div class="rsec"><h4>${heading}</h4>${links.map(l =>
    `<a class="lnk" href="${esc(l.u)}" target="_blank" rel="noopener"${mat(l.t, l.k)}>${esc(l.t)}<span class="k">${esc(l.k)}</span></a>`).join('')}</div>`;
}
/* Videos and courses. Each carries its level: "Simpler" is for a first look and needs no background, the place to start;
   "Deeper" is a university lecture, a long film or a full course. Simpler ones always come first. */
const LEVEL = { start: 'Simpler', deep: 'Deeper' };
function watchRow(w) {
  return okUrl(w.u) ? `<a class="lnk lv-${w.lv}" href="${esc(w.u)}" target="_blank" rel="noopener"${mat(w.t, w.k)}>${esc(w.t)}<span class="k"><b class="lv">${LEVEL[w.lv]}</b> · ${esc(w.k)}${w.m ? ' · ' + esc(w.m) : ''}</span>${w.n ? `<span class="nt">${esc(w.n)}</span>` : ''}</a>` : '';
}
/* what the materials of a whole unit are called: by what they are, so that one course is not "1 course or library" */
function wholeLabel(ws) {
  const lib = ws.filter(w => w.k === 'library').length, crs = ws.length - lib;
  const word = !lib ? (crs === 1 ? 'course' : 'courses') : !crs ? (lib === 1 ? 'library' : 'libraries') : 'courses and libraries';
  return `For the whole unit: ${ws.length} ${word}`;
}
/* how many of each level, in words: "7 simpler · 10 deeper" */
function tally(ws) {
  const a = ws.filter(w => w.lv === 'start').length, d = ws.length - a;
  return [a ? a + ' simpler' : '', d ? d + ' deeper' : ''].filter(Boolean).join(' · ');
}
/* what one unit has to watch: its goals that carry videos, each a row that opens the goal, then what is for the unit as a whole */
function unitWatchHtml(u) {
  const goals = DATA.nodes.filter(n => String(n.unit) === String(u) && n.watch), whole = DATA.units[u].watch || [];
  return goals.map(n => `<button class="trow" type="button" data-go="${n.id}">${n.emoji} ${esc(n.label)}<small>${esc(n.formal)} · ${tally(n.watch)}</small></button>`).join('') +
    (whole.length ? `<details class="more"><summary>${wholeLabel(whole)}</summary>${whole.map(watchRow).join('')}</details>` : '');
}
function watchHtml(n) {
  const mine = n.watch || [], unit = DATA.units[n.unit].watch || [];
  if (!mine.length && !unit.length) return '';
  const start = mine.filter(w => w.lv === 'start'), deep = mine.filter(w => w.lv === 'deep');
  let h = `<div class="rsec" id="watch"><h4>Videos</h4>`;
  if (start.length) h += `<p class="lvh">Start here: simpler</p>${start.map(watchRow).join('')}`;
  /* no folding: the build keeps the list of one goal short (MAX_WATCH in build.py) */
  if (deep.length) h += `<p class="lvh">Go deeper: a deeper level</p>${deep.map(watchRow).join('')}`;
  /* what serves the unit as a whole stands in the card of each of its goals, folded */
  if (unit.length) h += `<details class="more" id="wUnit"><summary>${wholeLabel(unit)}</summary>${unit.map(watchRow).join('')}</details>`;
  return h + `</div>`;
}
/* What the student's own trail holds on one station, in words. */
function visitLine(v) {
  if (!v.opens) return `You opened ${times(v.mats, 'material')} of this station, on ${times(v.days, 'day')}.`;
  return `You opened this ${times(v.opens, 'time')} on ${times(v.days, 'day')}` + (v.mats ? `, and ${times(v.mats, 'material')} from it` : '') + '.';
}
/* In the card of every station a signed-in student sees what is theirs on it: what their trail holds, and the modules
   it can go into. A module is a set of stations the student wants more of; the teacher reads it when forming groups. */
function mineHtml(n) {
  if (!ME.tracks()) return '';
  const v = ME.visits().find(x => x.node === n.id), mods = ME.modules(), on = ME.track().on;
  const chips = mods.map((m, i) => {
    const has = m.nodes.includes(n.id);
    return `<button class="mchip${has ? ' on' : ''}" type="button" data-mod="${i}" aria-pressed="${has}">${has ? '★ ' : '+ '}${esc(m.name)}</button>`;
  }).join('') + (mods.length < MODS_MAX ? '<button class="mchip new" type="button" data-modnew="1">+ New module</button>' : '');
  return `<div class="rsec" id="mine"><h4>Yours</h4>
    ${v ? `<p class="ev">${visitLine(v)}${on ? '' : ' Recording is paused.'}</p>` : on ? '<p class="ev">Your trail has nothing on this station yet.</p>' : ''}
    <p class="lvh">Add to a module</p>
    <div class="mods">${chips}</div>
    <div class="modnew" hidden><input type="text" maxlength="${MOD_NAME_MAX}" placeholder="Name your module" aria-label="Name of the new module"><button class="go" type="button" data-modmake="1">Create</button></div>
    <div class="merr" id="modErr" hidden></div>
    <p class="ev">A module is a set of stations you want more of next trimester. Your teacher sees your modules and uses them when forming the groups.</p></div>`;
}
function goalHtml(n) {
  const inWays = new Set(n.ways.filter(w => w.u).map(w => w.u));
  return `<div class="chips">${unitChip(n)}<span class="chip" style="background:var(--panel-2);color:var(--fg-dim)">${STRAND[n.strand]}</span>${CLASS.chip(n.id)}</div>
    <h3>${n.emoji} ${esc(n.label)}</h3>
    <p class="ev" style="margin-top:-2px">${n.id} · ${esc(n.formal)}</p>
    <p class="goal">${esc(n.text)}</p>
    ${waysHtml(n)}${resHtml(n.links.filter(l => !inWays.has(l.u)), 'Materials')}${watchHtml(n)}${mineHtml(n)}${connHtml(n)}`;
}
/* Student work on the map comes in three kinds of sheet. Whichever it is, the text is shown exactly as it was handed in. */
const sheetRow = (k, v) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`;
function stationHtml(n) {
  return n.sheet.kind === 'trail' ? trailStationHtml(n) : n.sheet.kind === 'answers' ? answersStationHtml(n) : builtStationHtml(n);
}
/* a station built from a student's answers to questions the teacher set (the 15-18 map). A sheet either shows its
   questions and answers here (s.qa), or keeps them inside its trainer, at the foot of that page: then the page is
   given none of them (no s.qa, no s.intro), and the card names the trainer and stops there */
function answersStationHtml(n) {
  const s = n.sheet, onMap = !!s.qa;
  /* a long sheet would run to many screens of the panel: then each answer is folded under its question */
  const count = t => t.split(/\s+/).filter(Boolean).length;
  const fold = onMap && s.qa.reduce((sum, x) => sum + count(x.a), 0) > 1200;
  const answer = x => fold
    ? `<details class="more"><summary>The answer, as handed in · ${count(x.a)} words</summary><p class="ans">${esc(x.a)}</p></details>`
    : `<p class="ans">${esc(x.a)}</p>`;
  const says = onMap
    ? `The text is exactly as it was handed in — nothing has been corrected.${fold ? ' The answers are long, so each is folded under its question; the trainer shows them with their headings and lists.' : ''}`
    : 'The answers are inside the trainer, exactly as they were handed in.';
  return `<div class="chips">${unitChip(n)}<span class="chip stu">✏️ Student work</span></div>
    <h3>${n.emoji} ${esc(s.title)}</h3>
    <p class="ev" style="margin-top:-2px">${n.id} · A station built from a student's answers to ${s.n} questions. ${says}</p>
    ${s.trainer ? `<div class="rsec"><h4>The trainer</h4>
      <a class="lnk" href="${esc(s.trainer.u)}" target="_blank" rel="noopener"${mat(s.trainer.t, 'trainer')}>⚡ ${esc(s.trainer.t)}<span class="k">amber cards put the builder's questions about the sheet</span></a></div>` : ''}
    ${onMap && s.intro ? `<div class="rsec"><h4>How the sheet begins</h4><p class="ans">${esc(s.intro)}</p></div>` : ''}
    ${onMap ? s.qa.map(x => `<div class="rsec"><h4>Question ${x.n}</h4><p class="goal">${esc(x.q)}</p>${answer(x)}</div>`).join('') : ''}
    ${mineHtml(n)}${connHtml(n)}${stationWatchHtml(n)}`;
}
/* a station made in Build a Station (the 11-14 map): the whole sheet */
function builtStationHtml(n) {
  const s = n.sheet, row = sheetRow;
  return `<div class="chips">${unitChip(n)}<span class="chip stu">✏️ Student work</span></div>
    <h3>${n.emoji} ${esc(n.label)}</h3>
    <p class="ev" style="margin-top:-2px">${n.id} · A station a student made in Build a Station. The text is exactly as it was handed in — nothing has been corrected.${s.modulesShown ? '' : ' Module choices are not shown for now.'}</p>
    ${n.links.length ? `<div class="rsec"><h4>The trainer</h4>${n.links.map(l =>
      `<a class="lnk" href="${esc(l.u)}" target="_blank" rel="noopener"${mat(l.t, 'trainer')}>⚡ ${esc(l.t)}<span class="k">${esc(l.note || 'amber cards mark where the sheet did not fit together')}</span></a>`).join('')}</div>` : ''}
    <div class="rsec"><h4>Invention</h4>
      <p class="goal">${esc(s.invention)}</p>
      <p class="ev"><b>What it is for:</b> ${esc(s.purpose)}</p></div>
    <div class="rsec"><h4>Pieces found</h4>
      <ol class="pcs">${s.pieces.map(p => `<li class="${p.chosen ? 'chosen' : ''}">${esc(p.text)}${p.mod ? ` <span class="mod">[${esc(p.mod)}]</span>` : ''}${p.chosen ? ' <b class="pick">← chosen as the station</b>' : ''}</li>`).join('')}</ol></div>
    <div class="rsec"><h4>Table A — the station</h4>
      <table class="sheet">${row('Station name', s.A.name)}${row('What it is', s.A.what)}${row('Borrowed from', s.A.borrowed)}${s.A.modules ? row('The two modules it joins', s.A.modules) : ''}${row('Did they know?', s.A.know)}${row('Take it away', s.A.away)}</table></div>
    <div class="rsec"><h4>Table B — the trainer instruction</h4>
      <table class="sheet">${row('What the learner does, in order', s.B.actions)}${row('What they should get wrong', s.B.wrong)}${row('The one sentence afterwards', s.B.sentence)}</table></div>
    ${mineHtml(n)}${connHtml(n)}`;
}
/* a station of a student's Invention Trail (the 15-18 map): one row of the stations table */
function trailStationHtml(n) {
  const s = n.sheet, st = s.station;
  const row = sheetRow;
  return `<div class="chips">${unitChip(n)}<span class="chip stu">✏️ Student work</span></div>
    <h3>${n.emoji} ${esc(st.name)}</h3>
    <p class="ev" style="margin-top:-2px">${n.id} · Station ${st.n} of ${s.of} on a student's Invention Trail. The text is exactly as it was handed in — nothing has been corrected.</p>
    <div class="rsec"><h4>The trail it belongs to</h4>
      <p class="goal">${esc(s.trail.name)}</p>
      <p class="ev"><b>The invention:</b> ${esc(s.trail.invention)} · <b>mainly in:</b> ${esc(s.trail.module)}</p>
      <p class="ev"><b>What a visitor can say after walking it:</b> ${esc(s.trail.sentence)}</p>
      <p class="ev">Open <b>Trails</b> above and choose <b>${esc(s.trail.name)}</b> to walk the whole trail.</p></div>
    <div class="rsec"><h4>This station</h4>
      <table class="sheet">${row('What it is', st.what)}${row('Borrowed from', st.borrowed)}${row('Module', st.module)}${row('Take it out — what breaks?', st.away)}${row('Load-bearing, or just usable?', st.verdict)}</table></div>
    <div class="rsec"><h4>The station that becomes a trainer</h4>
      <p class="ev">${esc(s.which)}</p>
      ${s.trainer ? `<a class="lnk" href="${esc(s.trainer.u)}" target="_blank" rel="noopener"${mat(s.trainer.t, 'trainer')}>⚡ ${esc(s.trainer.t)}<span class="k">${st.chosen ? 'this station is one of the two it is built from' : 'amber cards mark where the sheet did not fit together'}</span></a>` : ''}</div>
    ${mineHtml(n)}${connHtml(n)}${stationWatchHtml(n)}`;
}
/* A student station carries no videos of its own: its text is the student's. Under it, apart from the sheet,
   stand the videos of the unit the station was placed in, each list one step away. */
function stationWatchHtml(n) {
  const rows = unitWatchHtml(n.unit);
  return rows ? `<div class="rsec" id="stWatch"><h4>Videos in this unit</h4><p class="ev">What the map offers to watch for unit ${n.unit}, ${esc(DATA.units[n.unit].name)}. It is not part of the student's sheet. Pick a goal to see its list.</p>${rows}</div>` : '';
}
/* a Nobel Prize in Chemistry: the idea, a short video, the laureates' own lectures, and the goal it stands by */
function nobelHtml(n) {
  const hub = adj.get(n.id).find(e => e.type === 'nobel');
  const row = l => okUrl(l.u) ? `<a class="lnk${l.k === 'video' ? ' vid' : ''}" href="${esc(l.u)}" target="_blank" rel="noopener"${mat(l.t, l.k)}>${l.k === 'video' ? '▶ ' : ''}${esc(l.t)}<span class="k">${esc(l.k)}${l.m ? ' · ' + esc(l.m) : ''}</span></a>` : '';
  return `<div class="chips">${unitChip(n)}<span class="chip nob">🏅 Nobel Prize in Chemistry ${n.year}</span></div>
    <h3>${esc(n.label)}</h3>
    <p class="ev" style="margin-top:-2px">${n.id} · ${esc(n.who.join(' · '))}</p>
    <p class="goal">${esc(n.text)}</p>
    <p class="ev"><b>What it started:</b> ${esc(n.started)}</p>
    <div class="rsec"><h4>Watch and read</h4>${n.res.map(row).join('')}${n.notes.map(t => `<p class="ev">${esc(t)}</p>`).join('')}</div>
    ${hub ? `<div class="rsec"><h4>The goal it stands by</h4>${connRow(hub, hub.s)}</div>` : ''}${mineHtml(n)}`;
}
function edgeHtml(e) {
  return `<div class="chips"><span class="chip" style="background:var(--violet-soft);color:var(--violet)">${e.type === 'unit' ? 'Skill path' : e.type === 'nobel' ? 'A goal and its Nobel Prize' : 'Cross-unit bridge'}</span></div>
    <h3>${esc(e.a.label)} <span style="color:var(--violet)">→</span> ${esc(e.b.label)}</h3>
    <div class="why">${esc(e.reason)}</div>
    ${connRow(null, e.s)}${connRow(null, e.t)}${resHtml(e.links, 'On this link')}`;
}
/* The panel is drawn again whenever fresh data comes in. A link the student is typing must survive that. */
function keepInputs(body) {
  const kept = [], act = document.activeElement;
  body.querySelectorAll('.way').forEach(w => {
    const i = w.querySelector('.wact input');
    if (i && (i.value || i === act)) kept.push({ task: w.dataset.task, v: i.value, focus: i === act, a: i.selectionStart, b: i.selectionEnd });
  });
  const form = body.querySelector('.modnew'), name = form && !form.hidden ? form.querySelector('input') : null;
  const typed = name ? { v: name.value, focus: name === act } : null;          /* the name of a module being made */
  return () => {
    kept.forEach(k => {
      const w = [...body.querySelectorAll('.way')].find(x => x.dataset.task === k.task), i = w && w.querySelector('.wact input');
      if (!i) return;
      i.value = k.v;
      if (k.focus) { i.focus(); try { i.setSelectionRange(k.a, k.b); } catch (e) { /* not every input type has a caret to restore */ } }
    });
    const f = body.querySelector('.modnew');
    if (typed && f) { f.hidden = false; const i = f.querySelector('input'); i.value = typed.v; if (typed.focus) i.focus(); }
  };
}
function renderPanel() {
  const body = $('panelBody');
  if (!S.sel) { body.dataset.shows = ''; $('panel').classList.remove('open'); $('stage').classList.remove('has-panel'); return; }
  const shows = S.sel.kind + ':' + S.sel.id, restore = body.dataset.shows === shows ? keepInputs(body) : null;
  if (S.sel.kind === 'node') { const n = nodeById.get(S.sel.id); body.innerHTML = n.strand === 'S' ? stationHtml(n) : n.strand === 'N' ? nobelHtml(n) : goalHtml(n); }
  else body.innerHTML = edgeHtml(edgeById.get(S.sel.id));
  body.dataset.shows = shows;
  if (restore) restore();
  $('panel').classList.add('open'); $('stage').classList.add('has-panel');
}
/* Keep a goal picked on the map out from under the panel. */
function keepVisible(n) {
  const st = stageBox(), s = svgScale(), vw = st.width / s, vh = st.height / s, ox = (W - vw) / 2, oy = (H - vh) / 2, ins = insets();
  const px = (n.x * K + TX - ox) * s, py = (n.y * K + TY - oy) * s;
  let dx = 0, dy = 0;
  if (px > st.width - ins.r - 24) dx = st.width - ins.r - 60 - px;
  if (px < ins.l + 10) dx = ins.l + 50 - px;
  if (py > st.height - ins.b - 30) dy = st.height - ins.b - 70 - py;
  if (py < ins.t + 10) dy = ins.t + 50 - py;
  if (dx || dy) svg.transition().duration(320).call(zoom.translateBy, dx / (s * K), dy / (s * K));
}
function select(kind, id, fly, keepHash) {
  if (!kind || (kind === 'node' && !nodeById.has(id))) {
    S.sel = null; renderPanel(); applyState(); if (!keepHash) setHash(); return;
  }
  const fresh = kind === 'node' && !(S.sel && S.sel.kind === 'node' && S.sel.id === id);
  S.sel = { kind, id };
  if (fresh) TRACK.open(id);                    /* the student's own trail, if they keep one */
  if (!S.nobel && (kind === 'node' ? nodeById.get(id).strand === 'N' : edgeById.get(id).type === 'nobel')) setNobel(true, true);
  $('panelBody').scrollTop = 0; $('panel').scrollTop = 0;
  renderPanel(); applyState(); setHash();
  if (kind === 'node') {
    const n = nodeById.get(id);
    if (S.trail) { const i = trailById(S.trail.id).steps.indexOf(id); if (i >= 0) { S.trail.i = i; renderTrailBar(); drawTrail(); } }
    if (fly) { userMoved = true; flyTo([id].concat(adj.get(id).filter(e => e.type === 'unit').map(e => e.s === id ? e.t : e.s))); }
    else keepVisible(n);
  }
}
$('panelClose').addEventListener('click', () => select(null));
function saveMods(list, done) {
  ME.saveModules(list, d => { if (!d.ok) toast(d.error === 'bad request' ? 'That module could not be saved.' : ME.why(d)); if (done) done(d); });
}
const modName = v => String(v || '').replace(/[;~|]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[=+\-@\s]+/, '').trim().slice(0, MOD_NAME_MAX);
$('panelBody').addEventListener('click', ev => {
  const link = ev.target.closest('a[data-mt]');
  if (link && S.sel && !link.closest('.wnote')) TRACK.material(S.sel.kind === 'node' ? S.sel.id : edgeById.get(S.sel.id).t, link.dataset.mt, link.dataset.mk);
  const go = ev.target.closest('[data-go]');
  if (go) { select('node', go.dataset.go, true); return; }
  const chip = ev.target.closest('[data-mod]'), mnew = ev.target.closest('[data-modnew]'), make = ev.target.closest('[data-modmake]');
  if ((chip || mnew || make) && S.sel && S.sel.kind === 'node' && ME.tracks()) {
    const id = S.sel.id, form = $('mine').querySelector('.modnew'), err = $('modErr'), list = ME.modules().map(m => ({ name: m.name, nodes: m.nodes.slice() }));
    const fail = t => { err.textContent = t; err.hidden = false; };
    if (mnew) { form.hidden = false; form.querySelector('input').focus(); return; }
    if (chip) {
      const m = list[+chip.dataset.mod], at = m.nodes.indexOf(id);
      if (at >= 0) m.nodes.splice(at, 1);
      else if (m.nodes.length >= MOD_NODES_MAX) { fail(`A module holds up to ${MOD_NODES_MAX} stations.`); return; }
      else m.nodes.push(id);
      if (!m.nodes.length) toast(`“${m.name}” had no station left and was removed.`);
      chip.disabled = true;
      saveMods(list.filter(x => x.nodes.length), d => { if (!d.ok) chip.disabled = false; });
      return;
    }
    const input = form.querySelector('input'), name = modName(input.value);
    if (!name) { fail('Give the module a name.'); return; }
    if (list.some(m => m.name.toLowerCase() === name.toLowerCase())) { fail('You already have a module with this name.'); return; }
    list.push({ name, nodes: [id] });
    input.value = ''; form.hidden = true; err.hidden = true;
    saveMods(list);
    return;
  }
  const done = ev.target.closest('[data-done]'), undo = ev.target.closest('[data-undo]');
  if (!S.sel || S.sel.kind !== 'node') return;
  if (done) {
    const box = done.closest('.way'), link = box.querySelector('input').value.trim(), err = box.querySelector('.werr');
    if (link && !/^https?:\/\/\S{4,}$/.test(link)) { err.textContent = 'A link starts with https://. Leave the field empty if you have none.'; err.hidden = false; return; }
    done.disabled = true; done.textContent = 'Saving…';
    ME.done(S.sel.id, done.dataset.done, link, d => {
      if (!d.ok) { done.disabled = false; done.textContent = 'Mark as done'; err.textContent = ME.why(d); err.hidden = false; }
    });
  } else if (undo) {
    undo.disabled = true;
    ME.undo(S.sel.id, undo.dataset.undo, d => { if (!d.ok) { undo.disabled = false; toast(ME.why(d)); } });
  }
});

$('panelBody').addEventListener('keydown', ev => {
  if (ev.key === 'Enter' && ev.target.closest('.modnew')) { ev.preventDefault(); ev.target.closest('.modnew').querySelector('[data-modmake]').click(); }
});

/* ---------- trails: a walk, stop by stop ---------- */

function drawTrail() {
  trailG.selectAll('*').remove();
  trailNumG.selectAll('*').remove();
  if (!S.trail) return;
  const pts = trailById(S.trail.id).steps.map(c => nodeById.get(c)), mine = isMy(S.trail.id) ? ' mine' : '';
  trailG.append('path').attr('class', 'trailpath' + mine).attr('d', 'M' + pts.map(p => `${p.x},${p.y}`).join(' L '));
  pts.forEach((n, i) => {
    const g = trailNumG.append('g').datum(n).attr('class', 'trailnum' + mine + (i === S.trail.i ? ' cur' : ''));
    g.append('circle').attr('r', 9);
    g.append('text').attr('y', 3.5).text(i + 1);
  });
  placeTrailNums();
}
function placeTrailNums() {
  const f = Math.max(1, .9 / (svgScale() * K));
  trailNumG.selectAll('g').attr('transform', n => `translate(${n.x},${n.y}) scale(${f}) translate(-17,-17)`);
}
function renderTrailBar() {
  const bar = $('trailbar');
  if (!S.trail) { bar.hidden = true; return; }
  const t = trailById(S.trail.id), i = S.trail.i, n = t.steps.length;
  bar.hidden = false;
  bar.classList.toggle('mine', isMy(t.id));
  $('tbName').textContent = t.name;
  /* at a stop a line of its own takes the place of the trail's story: on the interest trail what the student's record
     holds on that stop, on a trail that carries notes (the tour of the map) the note for that stop */
  const seen = t.id === 'my:interest' && i >= 0 ? ME.visits().find(v => v.node === t.steps[i]) : null;
  $('tbDesc').textContent = seen ? visitLine(seen) : (i >= 0 && t.notes && t.notes[i]) || t.desc;
  $('tbPos').textContent = i < 0 ? times(n, 'stop') : `Stop ${i + 1} of ${n} · ${nodeById.get(t.steps[i]).label}`;
  $('tbPrev').disabled = i < 0;
  $('tbNext').disabled = i >= n - 1;
  $('tbNext').textContent = i < 0 ? 'Start ▶' : 'Next ▶';
}
function startTrail(id, stop) {
  const t = trailById(id);
  if (!t) return;
  closePops();
  if (S.unit != null) focusUnit(null, true);
  if (S.spot) showNow(false, true);
  S.hits = null; $('q').value = ''; $('qres').hidden = true;
  S.trail = { id, i: -1 };
  select(null, null, false, true);
  renderTrailBar(); drawTrail(); applyState();
  $('btnTrails').setAttribute('aria-pressed', 'true');
  userMoved = true;
  if (stop >= 1 && stop <= t.steps.length) stepTrail(stop - 1 - S.trail.i);
  else { fitLit(t.steps, readK() * 1.15, 520); setHash(); }
}
function stepTrail(d) {
  if (!S.trail) return;
  const t = trailById(S.trail.id), i = Math.max(-1, Math.min(t.steps.length - 1, S.trail.i + d));
  S.trail.i = i;
  if (i < 0) { select(null, null, false, true); renderTrailBar(); drawTrail(); fitLit(t.steps, readK() * 1.15, 520); setHash(); return; }
  select('node', t.steps[i], false);
  flyTo([t.steps[i]].concat(i > 0 ? [t.steps[i - 1]] : [], i < t.steps.length - 1 ? [t.steps[i + 1]] : []));
}
function endTrail(quiet) {
  S.trail = null;
  $('btnTrails').setAttribute('aria-pressed', 'false');
  renderTrailBar(); drawTrail();
  if (!quiet) { applyState(); setHash(); }
}
$('tbPrev').addEventListener('click', () => stepTrail(-1));
$('tbNext').addEventListener('click', () => stepTrail(1));
$('tbEnd').addEventListener('click', () => endTrail());

/* ---------- popovers: trails, help, my checks ---------- */

const POPS = { popTrails: 'btnTrails', popHelp: 'btnHelp', popMe: 'btnMe' };
function closePops() {
  Object.keys(POPS).forEach(p => { $(p).hidden = true; $(POPS[p]).setAttribute('aria-expanded', 'false'); });
}
function togglePop(p) {
  const open = $(p).hidden;
  closePops();
  if (open) { $(p).hidden = false; $(POPS[p]).setAttribute('aria-expanded', 'true'); }
}
const trailRow = t => `<button class="trow${t.mine ? ' mine' : ''}" type="button" data-trail="${esc(t.id)}">${esc(t.name)}<small>${esc(t.desc)} · ${times(t.steps.length, 'stop')}</small></button>`;
function renderTrails() {
  let own = '';
  if (ME.tracks()) {
    const hint = (MYTRAILS.some(t => t.id === 'my:interest') ? '' : ME.track().on ? 'Your interest trail appears here once you have come back to a few stations. '
      : 'Your interest trail is not being recorded: you can start it under your name. ') + (ME.modules().length ? '' : 'A module appears here when you add a station to one.');
    own = `<h4>Yours</h4>${MYTRAILS.map(trailRow).join('')}${hint ? `<p>${hint}</p>` : ''}<h4 style="margin-top:12px">Trails of the map</h4>`;
  }
  $('popTrails').innerHTML = (own || '<h4>Trails</h4>') + '<p>One story across the map, stop by stop.</p>' + DATA.trails.map(trailRow).join('');
}
$('popTrails').addEventListener('click', ev => { const b = ev.target.closest('[data-trail]'); if (b) startTrail(b.dataset.trail); });
$('btnTrails').addEventListener('click', ev => { ev.stopPropagation(); togglePop('popTrails'); });
$('btnHelp').addEventListener('click', ev => { ev.stopPropagation(); togglePop('popHelp'); });
/* a map that has a tour of itself offers it at the top of the "?" box */
if (trailById('tour')) { $('tourGo').hidden = false; $('tourGo').addEventListener('click', () => startTrail('tour')); }
$('btnMe').addEventListener('click', ev => { ev.stopPropagation(); renderMe(); togglePop('popMe'); });
/* The Videos chip, after the units and the prizes: the legend of the video badge and the index of what there is to watch,
   unit by unit and goal by goal, with the number of simpler and of deeper ones. A row opens the goal's card. */
if (CFG.counts.watch) {
  const b = document.createElement('button');
  b.className = 'vchip'; b.id = 'vchip'; b.type = 'button';
  b.textContent = `▶ Videos · ${CFG.counts.watch}`;
  b.title = 'Videos and courses: where they are on the map';
  b.setAttribute('aria-expanded', 'false');
  b.addEventListener('click', ev => { ev.stopPropagation(); togglePop('popVideos'); });
  $('units').appendChild(b);
  POPS.popVideos = 'vchip';
  $('popVideos').innerHTML = '<h4>Videos</h4><p>What there is to watch, unit by unit. <b>Simpler</b> is for a first look and needs no background: start there. <b>Deeper</b> is a university lecture, a long film or a full course. Pick a goal to see its list.</p>' +
    unitIds.map(u => {
      const U = DATA.units[u], rows = unitWatchHtml(u);
      return rows ? `<p class="vu"><span class="chip" style="background:${U.soft};color:${U.deep}">Unit ${u} · ${esc(U.name)}</span></p>${rows}` : '';
    }).join('');
  $('popVideos').addEventListener('click', ev => { const r = ev.target.closest('[data-go]'); if (r) { closePops(); select('node', r.dataset.go, true); } });
}
Object.keys(POPS).forEach(p => $(p).addEventListener('click', ev => ev.stopPropagation()));
document.addEventListener('click', ev => { if (!ev.target.closest('.pop') && !ev.target.closest('.tools')) closePops(); });

$('btnCross').addEventListener('click', () => {
  S.cross = !S.cross;
  $('btnCross').setAttribute('aria-pressed', String(S.cross));
  $('btnCross').textContent = S.cross ? 'Bridges: on' : 'Bridges';
  applyState();
});

let toastTm = 0;
function toast(msg, ms) {
  const t = $('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTm); toastTm = setTimeout(() => { t.hidden = true; }, ms || 3600);
}

/* ---------- search ---------- */

const HAY = DATA.nodes.map(n => ({
  n, head: (n.label + ' ' + (n.formal || '') + ' ' + n.id).toLowerCase(),
  vids: (n.watch || []).map(w => ({ t: w.t, s: (w.t + ' ' + w.m).toLowerCase() })),      /* a goal is also found by a video it carries: its title or who made it */
  body: ((n.text || '') + ' ' + (n.evidence || '') + ' ' +
    (n.strand === 'N' ? n.started + ' ' + n.who.join(' ') : n.strand !== 'S' ? ''
    : n.sheet.kind === 'trail' ? n.sheet.trail.name + ' ' + n.sheet.trail.invention
    : n.sheet.kind === 'answers' ? (n.sheet.qa || []).map(x => x.q + ' ' + x.a).join(' ')      /* a sheet that keeps its answers in its trainer is found by its title only */
    : n.sheet.invention + ' ' + n.sheet.purpose)).toLowerCase()
}));
let qPick = 0, qList = [];
function runSearch() {
  const q = $('q').value.trim().toLowerCase(), box = $('qres');
  if (!q) { S.hits = null; qList = []; box.hidden = true; applyState(); return; }
  if (S.trail) endTrail(true);
  if (S.spot) showNow(false, true);
  const words = q.split(/\s+/);
  const scored = [];
  HAY.forEach(h => {
    const inHead = words.every(w => h.head.includes(w)), inOwn = words.every(w => h.head.includes(w) || h.body.includes(w));
    if (inHead) scored.push([h.n.label.toLowerCase().startsWith(q) || h.n.id.toLowerCase() === q ? 0 : 1, h.n]);
    else if (inOwn) scored.push([2, h.n]);
    else if (h.vids.length && words.every(w => h.head.includes(w) || h.body.includes(w) || h.vids.some(v => v.s.includes(w)))) {
      /* found through a video: the row names the one that holds most of the words */
      const hit = v => words.filter(w => v.s.includes(w)).length;
      scored.push([3, h.n, h.vids.reduce((a, v) => hit(v) > hit(a) ? v : a).t]);
    }
  });
  scored.sort((a, b) => a[0] - b[0]);
  qList = scored.map(x => x[1]);
  S.hits = new Set(qList.map(n => n.id));
  qPick = 0;
  box.innerHTML = qList.length
    ? scored.slice(0, 8).map(([, n, via], i) => `<button class="qr${i === 0 ? ' on' : ''}" type="button" data-go="${n.id}">${n.emoji} ${esc(n.label)}<small>${n.id} · ${esc(n.strand === 'S' ? 'Student station' : n.formal)}</small>${via ? `<small class="via">▶ ${esc(via)}</small>` : ''}</button>`).join('') +
      (qList.length > 8 ? `<div class="qnone">${qList.length - 8} more are lit on the map.</div>` : '')
    : '<div class="qnone">No goal matches. Try another word.</div>';
  box.hidden = false;
  applyState();
}
function pickSearch(id) {
  $('q').value = ''; $('qres').hidden = true; S.hits = null; qList = [];
  $('q').blur();
  select('node', id, true);
}
$('q').addEventListener('input', runSearch);
$('q').addEventListener('focus', () => { closePops(); if ($('q').value.trim()) runSearch(); });
$('q').addEventListener('keydown', ev => {
  const rows = [...$('qres').querySelectorAll('.qr')];
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
    if (!rows.length) return;
    ev.preventDefault();
    qPick = (qPick + (ev.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length;
    rows.forEach((r, i) => r.classList.toggle('on', i === qPick));
  } else if (ev.key === 'Enter') { if (rows[qPick]) pickSearch(rows[qPick].dataset.go); }
  else if (ev.key === 'Escape') { $('q').value = ''; runSearch(); $('q').blur(); }
});
$('qres').addEventListener('click', ev => { const b = ev.target.closest('[data-go]'); if (b) pickSearch(b.dataset.go); });
document.addEventListener('click', ev => { if (!ev.target.closest('.search')) $('qres').hidden = true; });

/* ---------- the address: #read-copy-build (a goal, by its name), #trail=sickle&stop=2, #unit=3, #me=KEY ---------- */

function setHash() {
  let h = '';
  if (S.trail && !isMy(S.trail.id)) h = 'trail=' + S.trail.id + (S.trail.i >= 0 ? '&stop=' + (S.trail.i + 1) : '');
  else if (S.trail) h = '';                                 /* a trail of the student's own is not written into the address */
  else if (S.sel && S.sel.kind === 'node') h = slugOf.get(S.sel.id) || S.sel.id;
  else if (S.unit != null) h = 'unit=' + S.unit;
  const url = location.pathname + location.search + (h ? '#' + h : '');
  try { history.replaceState(null, '', url); } catch (e) { /* file:// in some browsers */ }
}
function readHash() {
  let raw = location.hash.replace(/^#/, '');
  try { raw = decodeURIComponent(raw); } catch (e) {}
  if (!raw) return;
  const got = {};
  raw.split('&').forEach(p => { const i = p.indexOf('='); if (i < 0) got.node = p; else got[p.slice(0, i)] = p.slice(i + 1); });
  if (got.me) { ME.use(got.me); delete got.me; if (!got.node && !got.trail && !got.unit) { setHash(); return; } }
  const goal = got.node ? nodeFromAddress(got.node) : null;
  if (got.trail && trailById(got.trail)) startTrail(got.trail, Number(got.stop) || 0);
  else if (goal) select('node', goal, true);
  else if (got.unit && DATA.units[got.unit]) focusUnit(got.unit);
  else setHash();
}
window.addEventListener('hashchange', readHash);

document.addEventListener('keydown', ev => {
  const typing = /^(INPUT|TEXTAREA)$/.test((ev.target.tagName || ''));
  if (ev.key === 'Escape') {
    if (typing) return;
    if (Object.keys(POPS).some(p => !$(p).hidden)) closePops();
    else if (S.sel) select(null);
    else if (S.trail) endTrail();
    else if (S.spot) showNow(false);
    else if (S.unit != null) focusUnit(null);
  } else if (ev.key === '/' && !typing) { ev.preventDefault(); $('q').focus(); }
  else if (S.trail && !typing && ev.key === 'ArrowRight') stepTrail(1);
  else if (S.trail && !typing && ev.key === 'ArrowLeft') stepTrail(-1);
});

/* ---------- talking to the progress script (a Google Apps Script web app) ---------- */

const qs = o => Object.entries(o).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
function viaTag(params, cb) {
  const fn = '__p' + Math.random().toString(36).slice(2), s = document.createElement('script');
  let settled = false, tm = 0;
  const finish = d => { if (settled) return; settled = true; clearTimeout(tm); delete window[fn]; s.remove(); cb(d); };
  window[fn] = finish;
  s.onerror = () => finish({ ok: false, error: 'network' });
  tm = setTimeout(() => finish({ ok: false, error: 'network' }), 12000);
  s.src = CFG.progressUrl + '?' + qs(Object.assign({}, params, { callback: fn, t: Date.now() }));
  document.head.appendChild(s);
}
/* fetch without cookies first (it dodges Google's multi-account pages), a script tag as the fallback */
function call(params, cb) {
  let settled = false;
  const tm = setTimeout(() => { if (!settled) { settled = true; viaTag(params, cb); } }, 12000);
  fetch(CFG.progressUrl + '?' + qs(Object.assign({}, params, { t: Date.now() })), { credentials: 'omit', redirect: 'follow' })
    .then(r => r.json())
    .then(d => { if (!settled) { settled = true; clearTimeout(tm); cb(d); } })
    .catch(() => { if (!settled) { settled = true; clearTimeout(tm); viaTag(params, cb); } });
}

/* ---------- personal layer: a personal link, the checks of one student ---------- */

const ME = (() => {
  /* One record per map: both maps live at one web address, and a key belongs to one map's sheet.
     Kept under one name for all maps, a key would be offered to the other map's sheet, refused
     there, and forgotten on both. CFG.legacyMe is the name the 15-18 map used before 21 Dec 2026. */
  const LS = 'meridian-me-' + CFG.map;
  let key = null, name = '', checks = [], state = 'off';          /* off | loading | on | old | down */
  /* The student's own trail and modules (CFG.tracks). track stays null until the script behind the map says it keeps them. */
  let track = null, visits = [], modules = [];
  const stored = k => { try { return (JSON.parse(localStorage.getItem(k) || 'null') || {}).key || null; } catch (e) { return null; } };
  key = stored(LS);
  if (!key && CFG.legacyMe) {
    key = stored(CFG.legacyMe);
    try { if (key) { localStorage.setItem(LS, JSON.stringify({ key })); localStorage.removeItem(CFG.legacyMe); } } catch (e) {}
  }

  function take(d) {
    if (d.checks) checks = d.checks.filter(c => nodeById.has(c.goal));
    if (d.name) name = d.name;
    if (CFG.tracks) {
      if (d.track) track = d.track;
      if (d.visits) visits = d.visits.filter(v => nodeById.has(v.node));
      if (d.modules) modules = d.modules.map(m => ({ name: String(m.name), nodes: m.nodes.filter(id => nodeById.has(id)) })).filter(m => m.nodes.length);
    }
    render();
  }
  function load(first) {
    if (!key) { state = 'off'; render(); return; }
    const had = state === 'on';               /* a refresh that fails keeps what is already shown */
    if (!had) state = 'loading';
    render();
    call({ key, map: CFG.map }, d => {
      if (d.ok && d.checks) {
        state = 'on';
        try { if (d.name && d.code) localStorage.setItem('meridian-kid', JSON.stringify({ name: d.name, code: d.code, api: CFG.progressUrl })); } catch (e) {}
        take(d);
        if (first) toast('Signed in as ' + d.name + '. Your checks are on the map.');
      } else if (!d.ok && d.error === 'auth' && d.v >= 2) {
        signOut(true);
        toast('This personal link is not valid any more. Ask your teacher for a new one.', 7000);
      } else if (had) {
        /* keep the checks already on the map; the next refresh tries again */
      } else if (d.error === 'network') {
        state = 'down'; render();
        if (first) toast('The progress server does not answer. The map works; your checks will show when it is back.', 7000);
      } else {                                  /* an answer without a version: the script behind the map is still the old one */
        state = 'old'; render();
        if (first) toast('Personal checks are not switched on yet. The map itself works as usual.', 7000);
      }
    });
  }
  function use(k) {
    k = String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (k.length < 10) return;
    key = k;
    try { localStorage.setItem(LS, JSON.stringify({ key })); } catch (e) {}
    state = 'off';
    load(true);
  }
  function signOut(quiet) {
    key = null; name = ''; checks = []; state = 'off'; track = null; visits = []; modules = [];
    try {
      localStorage.removeItem(LS);
      if (CFG.legacyMe) localStorage.removeItem(CFG.legacyMe);
      /* the identity the trainers use goes too, unless the other map wrote it */
      const kid = JSON.parse(localStorage.getItem('meridian-kid') || 'null');
      if (kid && (!kid.api || kid.api === CFG.progressUrl)) localStorage.removeItem('meridian-kid');
    } catch (e) {}
    render();
    if (!quiet) toast('Signed out on this device.');
  }
  function write(action, goal, task, link, cb) {
    const p = { key, map: CFG.map, action, goal, task };
    if (link) p.link = link;
    call(p, d => { if (d.ok) { take(d); CLASS.refresh(true); } cb && cb(d); });
  }
  function why(d) {
    if (d.error === 'network') return 'The progress server does not answer. Try again in a minute.';
    if (d.error === 'teacher') return 'This one is recorded by your teacher.';
    if (d.error === 'auth') return 'Your personal link is not valid any more.';
    if (d.error === 'bad link') return 'That does not look like a link.';
    return 'It was not saved. Try again in a few minutes.';
  }
  function statusOf(goal) {
    const cs = checks.filter(c => c.goal === goal);
    if (!cs.length) return '';
    const has = s => cs.some(c => c.status === s);
    return has('redo') ? 'redo' : has('checked') ? 'checked' : has('done') ? 'done' : has('planned') ? 'planned' : '';
  }
  const tracks = () => !!CFG.tracks && state === 'on' && !!track;
  /* The interest trail: the stations the student came back to, strongest first. Coming back on another day counts
     most, then a material opened, then the card opened again; a station opened once, with nothing opened from it,
     is not on the trail. The teacher's table is ranked by the same rule (rankVisits_ in Code.gs). */
  function interestSteps() {
    return visits.filter(v => v.days >= 2 || v.mats >= 1 || v.opens >= 2)
      .sort((a, b) => b.days - a.days || b.mats - a.mats || b.opens - a.opens || (a.last < b.last ? 1 : a.last > b.last ? -1 : 0))
      .slice(0, 7).map(v => v.node);
  }
  function myTrails() {
    if (!tracks()) return [];
    const out = [], steps = interestSteps();
    if (steps.length >= 2) out.push({ id: 'my:interest', mine: true, name: '🧭 My interest trail', desc: 'The stations you came back to most, strongest first. Only you and your teacher see it', steps });
    modules.forEach(m => out.push({ id: 'my:m:' + m.name, mine: true, name: '★ ' + m.name, desc: 'A module you put together', steps: m.nodes }));
    return out;
  }
  function ask(params, cb) {
    call(Object.assign({ key, map: CFG.map }, params), d => { d = d || { ok: false, error: 'network' }; if (d.ok) take(d); if (cb) cb(d); });
  }
  function render() {
    MYTRAILS = myTrails();
    if (S.trail && isMy(S.trail.id)) {                    /* a trail of the student's own that changed while it was being walked */
      const t = trailById(S.trail.id);
      if (!t) endTrail(true);
      else { S.trail.i = Math.min(S.trail.i, t.steps.length - 1); renderTrailBar(); drawTrail(); }
      applyState();
    }
    const b = $('btnMe'), rec = tracks() && track.on, mine = new Set();
    b.hidden = !key;
    b.textContent = state === 'on' ? '👤 ' + name + (rec ? ' ●' : '') : state === 'loading' ? '👤 …' : '👤 My checks';
    b.title = rec ? 'Your trail is on' : '';
    $('meKey').hidden = state !== 'on';
    $('trkKey').hidden = !tracks();
    if (tracks()) modules.forEach(m => m.nodes.forEach(id => mine.add(id)));
    nodeSel.each(function (n) {
      const st = state === 'on' ? statusOf(n.id) : '';
      ['planned', 'done', 'checked', 'redo'].forEach(x => this.classList.toggle('st-' + x, st === x));
      this.classList.toggle('in-mod', mine.has(n.id));
    });
    renderTrails();
    $('popAsk').hidden = !(tracks() && !track.on && !track.seen);        /* asked once: keep a trail of my own, or not */
    if (S.sel) renderPanel();
    if (!$('popMe').hidden) renderMe();
  }
  let lastLoad = 0;
  function refresh() { if (key && Date.now() - lastLoad > 20000) { lastLoad = Date.now(); load(false); } }
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

  return {
    use, signOut, why, refresh,
    init: () => { if (state === 'off') { lastLoad = Date.now(); load(false); } },
    on: () => state === 'on',
    state: () => state,
    name: () => name,
    all: () => checks,
    rows: goal => state === 'on' ? checks.filter(c => c.goal === goal) : [],
    done: (goal, task, link, cb) => write('done', goal, task, link, cb),
    undo: (goal, task, cb) => write('undo', goal, task, '', cb),
    tracks, track: () => track, visits: () => (tracks() ? visits : []), modules: () => (tracks() ? modules : []),
    /* a pause, or erasing the record, also drops what was noted in the last seconds and not yet sent */
    setTrack: (on, erase, cb) => { if (!on || erase) TRACK.drop(); ask(Object.assign({ action: 'track', on: on ? 1 : 0 }, erase ? { erase: 1 } : {}), cb); },
    saveModules: (list, cb) => ask({ action: 'modules', mods: list.map(m => m.name + '~' + m.nodes.join(',')).join(';') }, cb),
    seen: (ev, cb) => ask({ action: 'seen', ev }, d => { if (d.error === 'off' && d.track) { track = d.track; render(); } if (cb) cb(d); }),
    /* on the way out of the page no answer is waited for */
    leave: ev => {
      try {
        fetch(CFG.progressUrl + '?' + qs({ key, map: CFG.map, action: 'seen', ev, t: Date.now() }), { credentials: 'omit', mode: 'no-cors', keepalive: true }).catch(() => {});
      } catch (e) {}
    }
  };
})();

/* ---------- the student's own trail: what is noted, and when it is sent ----------
   Only for a student who is signed in and has switched recording on. A card opened is noted once in ten
   minutes; a material followed from a card or from a badge is noted with its title and kind. The cards that
   open while a student walks their own trail or module are not noted: that would only feed the trail back
   into itself. A material they open from one of those cards is still noted, because that is a choice. What is noted goes to
   the progress script every twenty seconds, and once more when the page is left. Nothing else is noted:
   no time spent, no search, no movement over the map. */
const TRACK = (() => {
  const queue = [], opened = new Map(), followed = new Map();
  let timer = 0, busy = false;
  const live = () => ME.tracks() && ME.track().on;
  const txt = (v, n) => String(v == null ? '' : v).replace(/[;~|\s]+/g, ' ').trim().slice(0, n);
  function plan() { if (!timer) timer = setTimeout(flush, 20000); }
  function open(id) {
    if (!live() || (S.trail && isMy(S.trail.id)) || !nodeById.has(id)) return;
    const now = Date.now();
    if (now - (opened.get(id) || 0) < 6e5) return;
    opened.set(id, now);
    queue.push(id + '~o'); plan();
  }
  function material(id, title, kind) {
    if (!live() || !nodeById.has(id)) return;
    /* "Build the Protein - transcription, translation…": the name is what stands before the dash */
    const t = txt(String(title == null ? '' : title).split(' - ')[0].split(' — ')[0], 60), k = txt(kind, 16).toLowerCase().replace(/[^a-z ]/g, '').trim() || 'link', now = Date.now();
    if (!t || now - (followed.get(id + '|' + t) || 0) < 12e4) return;
    followed.set(id + '|' + t, now);
    queue.push(id + '~m~' + k + '~' + t); plan();
  }
  function flush(done) {
    clearTimeout(timer); timer = 0;
    if (!live()) queue.length = 0;
    if (!queue.length || busy) { if (typeof done === 'function') done(); return; }
    busy = true;
    ME.seen(queue.splice(0, 12).join(';'), d => {
      busy = false;
      if (d.error === 'off') queue.length = 0;
      if (queue.length) plan();
      if (typeof done === 'function') done();
    });
  }
  function leave() { if (queue.length && live()) ME.leave(queue.splice(0, 24).join(';')); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
  window.addEventListener('pagehide', leave);
  return { open, material, flush, drop: () => { queue.length = 0; }, pending: () => queue.length, busy: () => busy };
})();

/* asked once, in plain words, before anything is noted */
function answerAsk(on) {
  const y = $('askYes'), n = $('askNo');
  y.disabled = n.disabled = true;
  ME.setTrack(on, false, d => {
    y.disabled = n.disabled = false;
    toast(!d.ok ? ME.why(d) : on ? 'Your trail is on. It shows under Trails once you have come back to a few stations.'
      : 'Your trail stays off. You can start it any time under your name.', 6500);
  });
}
$('askYes').addEventListener('click', () => answerAsk(true));
$('askNo').addEventListener('click', () => answerAsk(false));
$('popAsk').addEventListener('click', ev => ev.stopPropagation());

let renameAt = -1;                              /* the module whose name is being changed in the list under the student's name */
function trackHtml() {
  if (!ME.tracks()) return '';
  const tr = ME.track(), n = ME.visits().length, mods = ME.modules(), it = MYTRAILS.find(t => t.id === 'my:interest');
  const what = 'It notes which stations you open on this map and which materials you open from them, and on which days. It does not note how long you stay, and nothing outside this map. You and your teacher see it; other students do not.';
  let h = `<h4 style="margin-top:14px">My trail</h4>
    <p><b>${tr.on ? 'Recording is on' + (tr.since ? ' since ' + fmtDate(tr.since) : '') : 'Recording is off'}.</b> ${what}</p>
    <div class="trkact">${tr.on ? '<button class="ghost" type="button" data-track="0">Pause</button>' : '<button class="go" type="button" data-track="1">Start my trail</button>'}${
      n ? `<button class="undo" type="button" data-erase="1">Erase what is recorded (${times(n, 'station')})</button>` : ''}</div>`;
  if (it) h += trailRow(it);
  h += '<h4 style="margin-top:14px">My modules</h4>' + (mods.length ? mods.map((m, i) => renameAt === i
    ? `<div class="modrow"><div class="modnew"><input type="text" maxlength="${MOD_NAME_MAX}" value="${esc(m.name)}" aria-label="New name of the module"><button class="go" type="button" data-renok="${i}">Save</button><button class="undo" type="button" data-rencancel="1">Cancel</button></div></div>`
    : `<div class="modrow"><b>★ ${esc(m.name)}</b><small>${m.nodes.map(id => esc(nodeById.get(id).label)).join(' · ')}</small>
        <span class="modact"><button class="undo" type="button" data-trail="${esc('my:m:' + m.name)}">Walk it</button><button class="undo" type="button" data-rename="${i}">Rename</button><button class="undo" type="button" data-delmod="${i}">Delete</button></span></div>`).join('')
    : '<p>None yet. Open a station and press <b>+ New module</b> in its card: put together the stations you want more of next trimester.</p>');
  return h;
}
function renderMe() {
  const box = $('popMe'), st = ME.state();
  const head = `<div class="mehead"><b>${st === 'on' ? esc(ME.name()) : 'My checks'}</b><button class="ghost" id="meOut" type="button">Sign out</button></div>`;
  if (st !== 'on') {
    box.innerHTML = head + `<p>${st === 'loading' ? 'Loading your checks…'
      : st === 'old' ? 'Personal checks are not switched on yet. The map itself works as usual.'
      : 'The progress server does not answer right now. The map works; your checks will show when it is back.'}</p>`;
  } else {
    const cs = ME.all(), todo = cs.filter(c => c.status === 'planned' || c.status === 'redo'), done = cs.filter(c => c.status === 'done' || c.status === 'checked');
    const row = c => {
      const n = nodeById.get(c.goal);
      return `<button class="mrow" type="button" data-go="${n.id}"><span>${n.emoji}</span><span>${esc(n.label)}<small>${esc(c.way || 'task')}${c.task !== 'e' && c.title ? ' · ' + esc(c.title.split(' - ')[0].slice(0, 46)) : ''}</small></span><span class="wst ${c.status}">${statusText(c)}</span></button>`;
    };
    box.innerHTML = head +
      `<h4>To do</h4>${todo.length ? todo.map(row).join('') : '<p>Nothing is waiting for you.</p>'}
       <h4 style="margin-top:12px">Done</h4>${done.length ? done.map(row).join('') : '<p>Nothing yet. A trainer finished with a full score shows up here by itself.</p>'}` + trackHtml();
  }
}
$('popMe').addEventListener('click', ev => {
  if (ev.target.closest('#meOut')) { closePops(); ME.signOut(); return; }
  const go = ev.target.closest('[data-go]');
  if (go) { closePops(); select('node', go.dataset.go, true); return; }
  const hit = sel => ev.target.closest(sel);
  const walk = hit('[data-trail]'), sw = hit('[data-track]'), er = hit('[data-erase]'), del = hit('[data-delmod]'), ren = hit('[data-rename]'), ok = hit('[data-renok]');
  const list = () => ME.modules().map(m => ({ name: m.name, nodes: m.nodes.slice() }));
  if (walk) { startTrail(walk.dataset.trail); return; }
  if (sw) { sw.disabled = true; ME.setTrack(sw.dataset.track === '1', false, d => { if (!d.ok) { sw.disabled = false; toast(ME.why(d)); } }); return; }
  if (er) {                                       /* asked twice: what is erased does not come back */
    if (er.dataset.erase === '1') { er.dataset.erase = '2'; er.textContent = 'Erase it for good? Press again'; return; }
    er.disabled = true;
    ME.setTrack(ME.track().on, true, d => { if (d.ok) toast('What was recorded is erased.'); else { er.disabled = false; toast(ME.why(d)); } });
    return;
  }
  if (del) {
    if (del.dataset.armed !== '1') { del.dataset.armed = '1'; del.textContent = 'Delete it? Press again'; return; }
    del.disabled = true;
    const l = list(); l.splice(+del.dataset.delmod, 1);
    saveMods(l);
    return;
  }
  if (ren) { renameAt = +ren.dataset.rename; renderMe(); const i = $('popMe').querySelector('.modnew input'); i.focus(); i.select(); return; }
  if (hit('[data-rencancel]')) { renameAt = -1; renderMe(); return; }
  if (ok) {
    const l = list(), at = +ok.dataset.renok, name = modName($('popMe').querySelector('.modnew input').value);
    if (!name) { toast('Give the module a name.'); return; }
    if (l.some((m, j) => j !== at && m.name.toLowerCase() === name.toLowerCase())) { toast('You already have a module with this name.'); return; }
    l[at].name = name; renameAt = -1; ok.disabled = true;
    saveMods(l, d => { if (!d.ok) renderMe(); });
  }
});
$('popMe').addEventListener('keydown', ev => {
  if (ev.key === 'Enter' && ev.target.closest('.modnew')) { ev.preventDefault(); $('popMe').querySelector('[data-renok]').click(); }
});

/* ---------- class layer: what the class has covered, and what it is working on now ----------
   The progress script answers with goal codes only, no names and no numbers, and every visitor
   gets the same picture. Covered goals stand on tinted ground; the current ones carry a beacon.
   Goals still ahead look as they always did. */

const CLASS = (() => {
  const LS = 'meridian-class-' + CFG.map, KEEP = 14 * 864e5;
  const goals = new Set(DATA.nodes.filter(isGoal).map(n => n.id));
  let covered = new Set(), now = new Set(), sig = '|', asked = 0, started = false;

  function take(d, fresh) {
    const c = (d.covered || []).filter(id => goals.has(id));
    const w = (d.now || []).filter(id => goals.has(id) && c.indexOf(id) < 0);
    if (fresh) {
      try {
        if (c.length || w.length) localStorage.setItem(LS, JSON.stringify({ t: Date.now(), covered: c, now: w }));
        else localStorage.removeItem(LS);
      } catch (e) {}
    }
    const s = c.slice().sort().join() + '|' + w.slice().sort().join();
    if (s === sig) return;                          /* nothing changed: the picture is left alone */
    sig = s; covered = new Set(c); now = new Set(w);
    render();
  }
  function load() {
    asked = Date.now();
    call({ action: 'class', map: CFG.map }, d => {
      if (d && d.ok && Array.isArray(d.covered) && Array.isArray(d.now)) take(d, true);
      else if (!d || d.error !== 'network') take({}, true);        /* the script has no class view (yet): nothing to show */
      /* no answer at all: what is already on the map stays */
    });
  }
  function render() {
    nodeSel.classed('cl-covered', n => covered.has(n.id)).classed('cl-now', n => now.has(n.id))
      .attr('aria-label', n => n.label + (n.strand === 'S' ? ', student station' : ', ' + n.formal) +
        (covered.has(n.id) ? ', covered in class' : now.has(n.id) ? ', in class now' : ''));
    classG.selectAll('*').remove();
    unitIds.forEach(u => {
      const cov = DATA.nodes.filter(n => String(n.unit) === u && covered.has(n.id));
      const cur = DATA.nodes.filter(n => String(n.unit) === u && now.has(n.id));
      if (!cov.length && !cur.length) return;
      const g = classG.append('g').attr('class', 'cl-unit').attr('data-u', u).style('color', DATA.units[u].deep);
      const ground = g.append('g').attr('class', 'cl-ground');
      cov.forEach(n => ground.append('circle').attr('cx', n.x).attr('cy', n.y).attr('r', 29));
      DATA.edges.forEach(e => {                     /* two covered goals joined by a skill path: the path is covered ground too */
        if (e.type === 'unit' && String(e.a.unit) === u && covered.has(e.s) && covered.has(e.t)) ground.append('path').attr('d', edgePath(e));
      });
      cur.forEach(n => {
        const b = g.append('g').attr('class', 'cl-beacon').attr('transform', `translate(${n.x},${n.y})`);
        b.append('circle').attr('class', 'disc').attr('r', 25);
        b.append('circle').attr('class', 'pulse').attr('r', 25);
      });
    });
    $('clKey').hidden = !(covered.size || now.size);
    $('zNow').hidden = !now.size;
    if (S.spot) {
      if (now.size) S.spot = new Set(now);
      else { S.spot = null; $('zNow').setAttribute('aria-pressed', 'false'); }
    }
    applyState();
    if (S.sel) renderPanel();
  }
  function refresh(force) { if (started && (force || Date.now() - asked > 60000)) load(); }
  window.addEventListener('focus', () => refresh(false));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(false); });

  return {
    refresh,
    init: () => {
      started = true;
      try {                                         /* the last picture at once; the fresh one replaces it a second later */
        const c = JSON.parse(localStorage.getItem(LS) || 'null');
        if (c && Date.now() - c.t < KEEP) take(c, false);
      } catch (e) {}
      load();
    },
    now: () => [...now],
    covered: () => [...covered],
    chip: id => covered.has(id) ? '<span class="chip cls">Covered in class</span>'
      : now.has(id) ? '<span class="chip cls now">In class now</span>' : ''
  };
})();

/* The Now button: a spotlight on what the class is working on, with the names readable. */
function showNow(on, quiet) {
  const ids = on ? CLASS.now() : [];
  $('zNow').setAttribute('aria-pressed', String(ids.length > 0));
  if (!ids.length) { S.spot = null; if (!quiet) applyState(); return; }
  closePops();
  if (S.trail) endTrail(true);
  if (S.unit != null) focusUnit(null, true);
  S.hits = null; qList = []; $('q').value = ''; $('qres').hidden = true;
  S.spot = new Set(ids);
  select(null);
  userMoved = true;
  fitLit(ids, readK() * (ids.length === 1 ? 1.05 : 1.15), 520);
}
$('zNow').addEventListener('click', ev => { ev.stopPropagation(); showNow(!S.spot); });

/* ---------- page furniture ---------- */

if (CFG.searchHint) $('q').placeholder = CFG.searchHint;
if (CFG.sibling) {
  const a = $('sibling');
  a.href = CFG.sibling.href; a.hidden = false;
  a.querySelector('.long').textContent = CFG.sibling.long;
  a.querySelector('.short').textContent = CFG.sibling.short;
}
$('counts').textContent = `${CFG.counts.goals} goals · ${CFG.counts.links} links` + (CFG.counts.stations ? ` · ${CFG.counts.stations} student stations` : '') +
  (CFG.counts.nobel ? ` · ${CFG.counts.nobel} Nobel Prizes` : '') + (CFG.counts.watch ? ` · ${CFG.counts.watch} videos and courses` : '');
$('stuKey').hidden = !CFG.counts.stations;
$('nobKey').hidden = !CFG.counts.nobel;
$('vidKey').hidden = !CFG.counts.watch;

/* How wide a name is: for a prize, the wider of its two lines. */
function nameWidth(el, n) {
  const w = el.getComputedTextLength();
  if (n.strand !== 'N') return w;
  const pre = el.parentNode.querySelector('text.pre');
  return Math.max(w, pre ? pre.getComputedTextLength() : 0);
}
/* Name widths at their normal size. A hidden text measures 0, so the names are shown for the moment of measuring. */
function measureLabels() {
  root.classed('far', false);
  nodeSel.select('text.lbl').each(function (n) {
    if (n._fs && n._fs !== 10.5) return;
    const w = nameWidth(this, n);
    if (w > 0) n.lw = w;
  });
  root.classed('far', FAR);
}

/* What must not touch in the layout: a mark, and the name under it. For two nodes, how much
   more distance they need along x, or else along y; null when they are clear of each other. */
function tooClose(a, b) {
  const up = a.y <= b.y ? a : b, lo = up === a ? b : a;
  const hu = Math.max(14, (up.lw || 54) / 2) + 3, hl = Math.max(14, (lo.lw || 54) / 2) + 3;
  const dx = Math.abs(a.x - b.x), dy = lo.y - up.y;
  let X = 0;
  if (dx < 38 && dy < 36) X = Math.max(X, 38);                          /* mark on mark */
  if (dx < hu + 19 && dy > 1 && dy < 53) X = Math.max(X, hu + 19);      /* the upper name on the lower mark */
  if (dx < hu + hl && dy < 17) X = Math.max(X, hu + hl);                /* name on name */
  if (!X) return null;
  return [X - dx, (dx < Math.max(hu, hl) + 19 ? 53 : 17) - dy];
}
function clashes() {
  const out = [];
  for (let i = 0; i < DATA.nodes.length; i++) for (let j = i + 1; j < DATA.nodes.length; j++) {
    if (tooClose(DATA.nodes[i], DATA.nodes[j])) out.push(DATA.nodes[i].id + '/' + DATA.nodes[j].id);
  }
  return out;
}

window.__map = {
  S, select, startTrail, stepTrail, endTrail, focusUnit, fitAll, flyTo, toast, ME, CLASS, TRACK, showNow, clashes, setNobel,
  myTrails: () => MYTRAILS,
  slugOf: id => slugOf.get(id), nodeFromAddress,
  scale: () => svgScale() * K, k: () => K, far: () => FAR
};

/* ---------- start ---------- */

function start() {
  renderTrails();
  draw();
  setExtent();
  measureLabels();
  applyState();
  fitAll(0);
  onZoom();
  const plain = !location.hash;
  readHash();
  ME.init();
  if (!LAYOUT_MODE) CLASS.init();              /* working out a layout asks the server nothing */
  try {                                    /* once per device: say where the names went */
    if (plain && !localStorage.getItem('meridian-map-hint')) {
      localStorage.setItem('meridian-map-hint', '1');
      toast('Zoom in, or press a unit above, to read the names of the goals.', 6000);
    }
  } catch (e) {}
  window.addEventListener('resize', () => { setExtent(); if (!userMoved) fitAll(0); onZoom(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measureLabels(); if (!userMoved) fitAll(0); });
}

if (!LAYOUT_MODE) start();
else {
  /* Working out positions (layout.py in the map's folder). A node that already has
     a place keeps it, unless the address says layout=all; the rest find theirs around it. */
  const PADX = 8, TOP = 26, BOT = 44;
  const pinned = n => typeof n.x === 'number' && (!LAYOUT_ALL || n.strand === 'N');      /* a prize keeps its cell on the shelf */
  function rectCollide() {
    let nodes = [];
    function force(alpha) {
      const k = alpha * .8;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i], ahw = Math.max(27, (a.lw || 54) / 2) + PADX;
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j], bhw = Math.max(27, (b.lw || 54) / 2) + PADX;
          const dx = b.x - a.x, ox = ahw + bhw - Math.abs(dx);
          if (ox <= 0) continue;
          const oy = Math.min(a.y + BOT, b.y + BOT) - Math.max(a.y - TOP, b.y - TOP);
          if (oy <= 0) continue;
          const aFree = a.fx == null, bFree = b.fx == null;
          if (!aFree && !bFree) continue;
          const share = (aFree && bFree) ? .5 : 1;
          if (ox < oy) {
            const s = Math.min(ox, 40) * k * share * (dx > 0 || (dx === 0 && i % 2) ? 1 : -1);
            if (aFree) a.vx -= s;
            if (bFree) b.vx += s;
          } else {
            const dy = b.y - a.y, s = Math.min(oy, 40) * k * share * (dy > 0 || (dy === 0 && i % 2) ? 1 : -1);
            if (aFree) a.vy -= s;
            if (bFree) b.vy += s;
          }
        }
      }
    }
    force.initialize = n => { nodes = n; };
    return force;
  }
  function separate() {
    for (let it = 0; it < 800; it++) {
      let moved = false;
      for (let i = 0; i < DATA.nodes.length; i++) {
        const a = DATA.nodes[i];
        for (let j = i + 1; j < DATA.nodes.length; j++) {
          const b = DATA.nodes[j], aFree = !a._pin, bFree = !b._pin;
          if (!aFree && !bFree) continue;
          const t = tooClose(a, b);
          if (!t) continue;
          moved = true;
          const share = (aFree && bFree) ? .5 : 1;
          if (t[0] <= t[1]) { const d = (a.x <= b.x ? 1 : -1) * (t[0] * share + .5); if (aFree) a.x -= d; if (bFree) b.x += d; }
          else { const d = (a.y <= b.y ? 1 : -1) * (t[1] * share + .5); if (aFree) a.y -= d; if (bFree) b.y += d; }
        }
      }
      DATA.nodes.forEach(n => { if (!n._pin) { n.x = Math.max(40, Math.min(W - 40, n.x)); n.y = Math.max(40, Math.min(H - 40, n.y)); } });
      if (!moved) break;
    }
    return clashes();
  }
  /* A cluster can be too full for the forces to seat a new node: the old nodes do not move for it,
     and pushing it off one neighbour pushes it onto the next. Such a node (and one left in a
     misleading spot, see below) is put instead in a free spot near the goal it hangs from.
     What a spot must be: clear of every mark, name and Nobel shelf; not on a link of a unit; no
     mark under its own link; and it must not pull its unit's territory over a node of another
     unit. What it should be, and pays for in distance if it is not: off the bridges between
     units (they are hidden until asked for), with no name under its own link (its own least of
     all), none of its own under another, and a clear line between its name and the next. The
     cheapest spot wins. If there is none, the node stays where it was and layout.py reports
     the clash as before. */
  const toLine = (px, py, a, b) => {                  /* how far a point is from the stretch a-b */
    const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy;
    const t = l2 ? Math.max(0, Math.min(1, ((px - a.x) * vx + (py - a.y) * vy) / l2)) : 0;
    return Math.hypot(px - a.x - t * vx, py - a.y - t * vy);
  };
  const nameUnder = (o, a, b, lw) => {                /* does the stretch a-b run through the name of o? */
    const half = (lw || o.lw || 54) / 2;
    for (let k = -4; k <= 4; k++) if (toLine(o.x + half * k / 4, o.y + 29, a, b) < 9) return true;
    return false;
  };
  const hubOf = n => {                                /* the goal a node with one link hangs from */
    const mine = DATA.edges.filter(l => l.type !== 'nobel' && (l.s === n.id || l.t === n.id));
    return mine.length === 1 ? [nodeById.get(mine[0].s === n.id ? mine[0].t : mine[0].s), mine[0]] : [null, null];
  };
  /* The forces can also leave a new node in a spot that is free and still reads wrong: its link runs
     under the mark of another goal (it then looks hung from that one), or through its own name. */
  const misleading = n => {
    const [hub] = hubOf(n);
    return !!hub && (nameUnder(n, hub, n) || DATA.nodes.some(o => o !== n && o !== hub && toLine(o.x, o.y, hub, n) < 24));
  };
  function reseat(stuck) {
    const waiting = new Set(stuck);
    stuck.forEach(n => {
      const [hub, e] = hubOf(n);
      waiting.delete(n);
      if (!hub) return;
      const others = DATA.nodes.filter(o => o !== n && !waiting.has(o));
      const mine = others.filter(o => o.unit === n.unit && o.strand !== 'N').map(o => [o.x, o.y]);
      const theirs = others.filter(o => o.unit !== n.unit && o.strand !== 'N');
      const lines = DATA.edges.filter(l => l.type !== 'nobel' && l !== e).map(l => [nodeById.get(l.s), nodeById.get(l.t), l.type === 'cross'])
        .filter(([a, b]) => !waiting.has(a) && !waiting.has(b));
      const lw = (n.lw || 54) + 10, half = lw / 2;
      let best = null;
      for (let r = 60; r <= 320; r += 4) for (let deg = 0; deg < 360; deg += 4) {
        const c = { x: hub.x + r * Math.cos(deg * Math.PI / 180), y: hub.y + r * Math.sin(deg * Math.PI / 180), lw };
        if (c.x - half < 8 || c.x + half > W - 8 || c.y < 40 || c.y > H - 60) continue;
        if (others.some(o => tooClose(c, o))) continue;
        if ((DATA.plates || []).some(p => c.x + half > p.x - 12 && c.x - half < p.x + p.w + 12 && c.y + 42 > p.y - 12 && c.y - 22 < p.y + p.h + 12)) continue;
        if (lines.some(([a, b, bridge]) => !bridge && toLine(c.x, c.y, a, b) < 24)) continue;
        if (others.some(o => o !== hub && toLine(o.x, o.y, hub, c) < 24)) continue;
        const hull = mine.length > 1 ? d3.polygonHull(mine.concat([[c.x, c.y]])) : null;
        if (hull && theirs.some(o => d3.polygonContains(hull, [o.x, o.y]))) continue;
        let cost = r;
        lines.forEach(([a, b, bridge]) => {
          if (bridge && toLine(c.x, c.y, a, b) < 24) cost += 25;
          if (nameUnder(c, a, b, lw)) cost += bridge ? 15 : 50;
        });
        others.forEach(o => { if (o.strand !== 'N' && nameUnder(o, hub, c)) cost += o === hub ? 40 : 50; });
        if (nameUnder(c, hub, c, lw)) cost += 60;                    /* a spot above its goal: the link would run through its own name */
        others.forEach(o => {                                        /* two names one above the other, a line apart, read as one */
          if (o.strand !== 'N' && Math.abs(c.x - o.x) < half + (o.lw || 54) / 2 && Math.abs(c.y - o.y) < 30) cost += 30;
        });
        if (!best || cost < best.cost) best = { x: c.x, y: c.y, cost };
      }
      if (best) { n.x = best.x; n.y = best.y; }
    });
    return clashes();
  }
  const go = () => {
    nodeSel.select('text.lbl').each(function (n) { n.lw = nameWidth(this, n); });
    DATA.nodes.forEach(n => { n._pin = pinned(n); if (n._pin) { n.fx = n.x; n.fy = n.y; } else { delete n.x; delete n.y; } });
    DATA.edges.forEach(e => { e.source = e.s; e.target = e.t; });
    const sim = d3.forceSimulation(DATA.nodes)
      .force('link', d3.forceLink(DATA.edges.filter(e => e.type !== 'nobel')).id(d => d.id)
        .distance(e => e.type === 'unit' ? 74 : 150).strength(e => e.type === 'unit' ? .55 : .12))
      .force('charge', d3.forceManyBody().strength(-190))
      .force('x', d3.forceX(d => DATA.units[d.unit].ax).strength(.14))
      .force('y', d3.forceY(d => DATA.units[d.unit].ay).strength(.14))
      .force('collide', d3.forceCollide(34))
      .force('rect', rectCollide())
      .stop();
    for (let i = 0; i < 600; i++) {
      sim.tick();
      DATA.nodes.forEach(n => { if (!n._pin) { n.x = Math.max(40, Math.min(W - 40, n.x)); n.y = Math.max(40, Math.min(H - 40, n.y)); } });
    }
    let clash = separate();
    const stuck = DATA.nodes.filter(n => !n._pin && (clash.some(c => c.split('/').includes(n.id)) || misleading(n)));
    if (stuck.length) clash = reseat(stuck);
    window.__layoutClash = clash;                /* [] when nothing touches; layout.py will not save anything else */
    DATA.nodes.forEach(n => { delete n.fx; delete n.fy; });
    window.__layout = {};
    DATA.nodes.forEach(n => { if (n.strand !== 'N') window.__layout[n.id] = [Math.round(n.x * 10) / 10, Math.round(n.y * 10) / 10]; });
    window.__layoutFont = document.fonts ? document.fonts.check('600 10.5px Inter') : false;
    start();
    window.__layoutDone = true;
  };
  (document.fonts && document.fonts.load
    ? Promise.race([document.fonts.load('600 10.5px Inter').then(() => document.fonts.ready), new Promise(r => setTimeout(r, 8000))])
    : Promise.resolve()).then(go, go);
}
