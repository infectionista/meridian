#!/usr/bin/env python3
"""Checks on the STEM Map 11-14: both subjects are on it, the Life Sciences half is the
Science Map unchanged, the math goals are the sheet's wording, the three kinds of link
behave, trails and module pairs work, and nothing about students came along.

    python3 tools/stem-map-11-14/test_map.py

Needs: pip install playwright; playwright install chromium. Pictures go to the temp folder.
"""
import json
import pathlib
import re
import subprocess
import sys
import tempfile

from playwright.sync_api import sync_playwright

REPO = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent
PAGE = REPO / 'stem-map-11-14.html'
SHOTS = pathlib.Path(tempfile.gettempdir()) / 'stem-map-shots'
SHOTS.mkdir(parents=True, exist_ok=True)
MATH = json.loads((HERE / 'school-math-11-14.json').read_text(encoding='utf-8'))
MATH_GOALS = [g for u in MATH['units'] for g in u['goals']]
fails = []


def check(cond, msg):
    print(('  ok: ' if cond else 'FAIL: ') + msg)
    if not cond:
        fails.append(msg)


def settle(pg):
    pg.wait_for_function('window.__S && window.__S().nodes > 0')
    for _ in range(60):
        pg.wait_for_timeout(500)
        if pg.evaluate('sim.alpha() < sim.alphaMin()'):
            break
    pg.wait_for_timeout(1200)


VIS = "k => [...document.querySelectorAll('path.link.' + k)].filter(p => p.parentNode.style.display !== 'none').length"

# ---------------- before any browser: the file itself ----------------
html = PAGE.read_text(encoding='utf-8')
check(html.startswith('<!DOCTYPE html>'), 'page starts with its doctype (nothing was prepended)')
check(html.count('<script') == 2 and html.count('</script>') == 2, 'two script tags, both closed')
check(not re.search(r'__[A-Z_]+__', html), 'no template placeholder left in the page')
# The mastery sheet carries student names and scores. None of that may be on a public page.
for word in ('Unit Score', 'HABITS OF WORK', 'GOALSETTING', 'ATTENDANCE', 'CLASS PARTICIPATION', 'Getting there', 'Just starting'):
    check(word not in html, f'nothing from the student part of the mastery sheet: no "{word}"')
src = json.dumps(MATH, ensure_ascii=False)
check(set(MATH.keys()) == {'subject', 'ages', 'note', 'units'}, 'the math data file holds goals and nothing else at the top level')
check(all(set(g.keys()) == {'code', 'strand', 'text', 'evidence'} for g in MATH_GOALS), 'each math goal is code + strand + text + evidence, no scores')
check(not re.search(r'\b\d+(\.\d+)?\s*/\s*10\b', src), 'no score-like values in the math data file')

with sync_playwright() as p:
    br = p.chromium.launch()

    # ---------------- the Science Map, to compare the Life Sciences half against ----------------
    ref = br.new_page(viewport={'width': 1440, 'height': 960})
    ref.goto('file://' + str(REPO / 'goals-map-11-14.html'))
    ref.wait_for_function('window.__map !== undefined')        # since 21 Dec 2026 the Science Map 11-14 is drawn by the page it shares with 15-18
    LS = ref.evaluate("""() => ({
        nodes: DATA.nodes.map(n => ({id: n.id, unit: n.unit, strand: n.strand, label: n.label, formal: n.formal,
                                      emoji: n.emoji, text: n.text, evidence: n.evidence, links: n.links, sheet: n.sheet || null})),
        edges: DATA.edges.map(e => ({s: e.s, t: e.t, type: e.type, reason: e.reason, links: e.links})),
        trails: DATA.trails.map(t => ({id: t.id, name: t.name, desc: t.desc, steps: t.steps})),
        units: DATA.units })""")
    ref.close()

    # ---------------- desktop ----------------
    pg = br.new_page(viewport={'width': 1440, 'height': 960})
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.goto('file://' + str(PAGE))
    settle(pg)
    D = pg.evaluate("""() => ({
        nodes: DATA.nodes.map(n => ({id: n.id, unit: n.unit, strand: n.strand, label: n.label, formal: n.formal,
                                      emoji: n.emoji, text: n.text, evidence: n.evidence, links: n.links, sheet: n.sheet || null})),
        edges: DATA.edges.map(e => ({s: e.s, t: e.t, type: e.type, reason: e.reason, links: e.links})),
        trails: DATA.trails.map(t => ({id: t.id, name: t.name, desc: t.desc, steps: t.steps, group: t.group})),
        units: DATA.units, upcoming: DATA.upcoming, subjects: DATA.subjects })""")
    by_id = {n['id']: n for n in D['nodes']}
    subj = lambda i: D['units'][by_id[i]['unit']]['subject']
    pg.screenshot(path=str(SHOTS / 'overview.png'))

    check(pg.title() == 'STEM Map 11–14', f'page title ({pg.title()})')
    check(pg.locator('h1').inner_text() == 'STEM Map 11–14', 'heading reads STEM Map 11–14')

    # ---- the Life Sciences half is the Science Map, nothing added or lost ----
    ls_nodes = [n for n in D['nodes'] if n['unit'].startswith('U')]
    same = [dict(n, unit=None) for n in ls_nodes] == [dict(n, unit=None) for n in LS['nodes']]
    check(same, f"every Life Sciences goal and student station is as on the Science Map ({len(ls_nodes)} of {len(LS['nodes'])})")
    check(all(n['unit'] == 'U' + str(r['unit']) for n, r in zip(ls_nodes, LS['nodes'])), 'each sits in the same unit as there')
    ls_edges = [e for e in D['edges'] if e['type'] != 'stem' and e['s'].startswith('U')]
    check(ls_edges == LS['edges'], f"every Life Sciences link is as on the Science Map ({len(ls_edges)} of {len(LS['edges'])})")
    ls_trails = [{k: t[k] for k in ('id', 'name', 'desc', 'steps')} for t in D['trails'] if t['group'] == 'ls']
    check(ls_trails == LS['trails'], f"all {len(LS['trails'])} Life Sciences trails are carried over unchanged")
    for k, u in LS['units'].items():
        m = D['units']['U' + k]
        check((m['name'], m['deep'], m['soft']) == (u['name'], u['deep'], u['soft']), f'U{k} keeps its name and colours')
    dx = {D['units']['U' + k]['ax'] - u['ax'] for k, u in LS['units'].items()}
    dy = {D['units']['U' + k]['ay'] - u['ay'] for k, u in LS['units'].items()}
    check(len(dx) == 1 and len(dy) == 1, f'the Science Map is moved as one piece, not rearranged (shift {dx}, {dy})')

    # ---- School Math: the sheet's goals, word for word ----
    math_nodes = [n for n in D['nodes'] if n['unit'].startswith('M')]
    check(len(math_nodes) == len(MATH_GOALS) == 14, f'14 math goals on the map ({len(math_nodes)})')
    for g in MATH_GOALS:
        n = by_id.get(g['code'])
        check(bool(n) and n['text'] == g['text'] and n['evidence'] == g['evidence'] and n['strand'] == g['strand'],
              f"{g['code']}: wording, strand and checking method are the sheet's own")
    emoji = [n['emoji'] for n in D['nodes'] if n['strand'] != 'S']
    check(len(set(emoji)) == len(emoji), 'no two goals share an emoji across the two subjects')
    check([u['code'] + ' ' + u['name'] for u in D['upcoming']] == ['M3 TRIZ + Mind break'],
          f"the unit with a topic but no goals is listed as upcoming ({D['upcoming']})")
    check('M3' not in D['units'], 'and it has no place on the canvas until it has goals')

    # ---- counts and the three kinds of link ----
    st = pg.evaluate('window.__S()')
    check(st['nodes'] == 80, f"80 nodes: 60 + 14 goals + 6 student stations ({st['nodes']})")
    hint = pg.locator('#hint').inner_text()
    check(hint == '74 goals: 60 Life Sciences + 14 School Math · 22 math ↔ science bridges · 6 student stations', f'count line: "{hint}"')
    kinds = {k: sum(1 for e in D['edges'] if e['type'] == k) for k in ('unit', 'cross', 'stem')}
    check(kinds == {'unit': 68, 'cross': 29, 'stem': 22}, f'links by kind {kinds} (the unit links include one to each of the 6 student stations)')
    check(all(subj(e['s']) == 'math' and subj(e['t']) == 'ls' for e in D['edges'] if e['type'] == 'stem'),
          'every dotted bridge joins a math goal to a science goal')
    check(all(subj(e['s']) == subj(e['t']) for e in D['edges'] if e['type'] != 'stem'), 'no other link crosses between subjects')
    bridged = {e['s'] for e in D['edges'] if e['type'] == 'stem'}
    check(bridged == {g['code'] for g in MATH_GOALS}, 'every math goal has at least one bridge into Life Sciences')
    check(len({D['units'][by_id[e['t']]['unit']]['code'] for e in D['edges'] if e['type'] == 'stem'}) == 9,
          'the bridges reach all nine Life Sciences units')
    check(not any(e['s'].split('.')[1][0] == 'S' or e['t'].split('.')[1][0] == 'S' for e in D['edges'] if e['type'] == 'stem'),
          'no bridge lands on a student station')

    check(pg.locator('#btnStem').inner_text() == 'Math ↔ science bridges: on', 'subject bridges are drawn when the page opens')
    check(pg.evaluate(VIS, 'stem') == 22, f"all 22 are drawn ({pg.evaluate(VIS, 'stem')})")
    check(pg.locator('#btnCross').inner_text() == 'Cross-unit bridges: off', 'cross-unit bridges start hidden, as on the Science Map')
    check(pg.evaluate(VIS, 'cross') == 0, 'none of them is drawn at the start')
    check(pg.evaluate(VIS, 'unit') == 68, f"all skill paths are drawn ({pg.evaluate(VIS, 'unit')})")
    pg.click('#btnCross')
    check(pg.evaluate(VIS, 'cross') == 29, f"the button shows the 26 + 3 cross-unit bridges ({pg.evaluate(VIS, 'cross')})")
    pg.click('#btnStem')
    check(pg.evaluate(VIS, 'stem') == 0 and pg.locator('#btnStem').inner_text() == 'Math ↔ science bridges: off', 'subject bridges can be hidden')
    pg.screenshot(path=str(SHOTS / 'cross-on-stem-off.png'))
    pg.click('#btnReset'); pg.wait_for_timeout(700)
    check(pg.evaluate(VIS, 'stem') == 22 and pg.evaluate(VIS, 'cross') == 0, 'Reset view goes back to the opening state')

    # ---- legend: one row per subject ----
    check(pg.locator('#legend-ls .uchip:not(.soon)').count() == 9, 'nine Life Sciences unit chips')
    check(pg.locator('#legend-math .uchip:not(.soon)').count() == 2, 'two School Math unit chips')
    soon = pg.locator('#legend-math .uchip.soon')
    check(soon.count() == 1 and 'TRIZ + Mind break' in soon.inner_text() and 'goals coming' in soon.inner_text(), 'the upcoming unit is a dashed chip')
    check([x.strip().upper() for x in pg.locator('.subj').all_inner_texts()] == ['LIFE SCIENCES', 'SCHOOL MATH'], 'rows are named after the subjects')
    pg.click('#legend-math .subj')
    dim = pg.evaluate("() => DATA.nodes.filter((n, i) => document.querySelectorAll('.node')[i].classList.contains('dim')).map(n => n.id)")
    check(sorted(dim) == sorted(n['id'] for n in math_nodes), 'pressing a subject name steps the whole subject back')
    check(pg.evaluate(VIS, 'stem') == 0, 'and its bridges go with it')
    pg.click('#legend-math .subj')
    check(pg.locator('.node.dim').count() == 0 and pg.evaluate(VIS, 'stem') == 22, 'pressing it again brings the subject back')
    plates = pg.evaluate("() => [...document.querySelectorAll('.plate text')].map(t => t.textContent)")
    check(plates == ['LIFE SCIENCES', 'SCHOOL MATH'], f'each subject has its plate on the canvas {plates}')
    geo = pg.evaluate("() => plates.map(p => [p.key, p.x0, p.x1])")
    g = {k: (a, b) for k, a, b in geo}
    check(g['math'][1] < g['ls'][0], f"the two plates do not overlap (math ends {g['math'][1]:.0f}, science starts {g['ls'][0]:.0f})")

    # ---- panels ----
    for gl in MATH_GOALS:
        pg.evaluate("id => select('node', id)", gl['code'])
        pg.wait_for_timeout(60)
        body = pg.locator('#panelBody').inner_text()
        n = by_id[gl['code']]
        ok = gl['text'] in body and n['label'] in body and 'SCHOOL MATH' in body.upper()
        ok = ok and (('Evidence:' in body) == bool(gl['evidence']))
        want = sum(1 for e in D['edges'] if e['type'] == 'stem' and e['s'] == gl['code'])
        got = pg.locator('#panelBody .meet .xlink').count()
        check(ok and got == want, f"{gl['code']}: panel shows the goal as written and its {want} meeting point(s) with Life Sciences")
    pg.evaluate("select('node', 'M1.C1')")
    check('Evidence:' not in pg.locator('#panelBody').inner_text(), 'a goal the sheet gives no checking method for shows no empty Evidence line')
    check('Resource slot' in pg.locator('#panelBody').inner_text(), 'math goals have a resource slot waiting')
    pg.screenshot(path=str(SHOTS / 'panel-math.png'))

    pg.evaluate("select('node', 'U9.A2')")
    body = pg.locator('#panelBody').inner_text()
    check('WHERE IT MEETS SCHOOL MATH' in body.upper() and pg.locator('#panelBody .meet .xlink').count() == 2, 'a science goal lists the math goals it is bridged to')
    check('Evidence:' in body and 'I can record data in a table' in body, 'and still shows its own goal and evidence')
    pg.evaluate("select('node', 'U3.K3')")
    check(pg.locator('#panelBody .meet').count() == 0, 'a goal with no bridge has no meeting-points section')

    # jump along a bridge
    pg.evaluate("select('node', 'M2.C2')")
    before = pg.evaluate("d3.zoomTransform(document.getElementById('graph')).toString()")
    pg.click('#panelBody .meet .xlink')
    pg.wait_for_timeout(700)
    sel = pg.evaluate('window.__S().selected')
    check(sel == {'kind': 'node', 'id': 'U6.K3'}, f'pressing a meeting point opens the goal on the other side ({sel})')
    check(pg.evaluate("d3.zoomTransform(document.getElementById('graph')).toString()") != before, 'and the map moves to it')
    lit = pg.evaluate("() => DATA.nodes.filter((n, i) => !document.querySelectorAll('.node')[i].classList.contains('dim')).map(n => n.id)")
    check('M2.C2' in lit and 'U6.K3' in lit and len(lit) < 12, f'the open goal keeps its neighbours lit and the rest steps back ({len(lit)} lit)')
    pg.screenshot(path=str(SHOTS / 'after-jump.png'))
    pg.click('#panelClose')
    check(pg.locator('.node.dim').count() == 0, 'closing the panel lights the whole map again')

    # a bridge's own panel
    eid = pg.evaluate("DATA.edges.find(e => e.s === 'M2.C1' && e.t === 'U9.K2').eid")
    pg.evaluate("id => select('edge', id)", eid)
    eb = pg.locator('#panelBody').inner_text()
    check('MATH ↔ SCIENCE BRIDGE' in eb.upper() and 'never exactly' in eb, 'a dotted bridge opens with its kind and its reason')
    eid = pg.evaluate("DATA.edges.find(e => e.s === 'M1.A2' && e.t === 'M2.A1').eid")
    pg.evaluate("id => select('edge', id)", eid)
    check('CROSS-UNIT BRIDGE' in pg.locator('#panelBody').inner_text().upper(), 'a bridge between the two math units is a cross-unit bridge')
    pg.evaluate('select(null)')

    # student stations are untouched
    check(pg.locator('.node .shape.student').count() == 6, 'the six student stations are on the map')
    pg.evaluate("select('node', 'U6.S3')")
    b3 = pg.locator('#panelBody').inner_text()
    check('student work' in b3.lower() and all(t in b3 for t in ['othe insects', 'matirials']), 'a student sheet is still shown exactly as handed in')
    pg.evaluate('select(null)')

    # ---- trails ----
    check(pg.locator('#trails-stem .ghost').count() == 7 and pg.locator('#trails-ls .ghost').count() == 6, 'seven trails through both subjects, six Life Sciences trails')
    for t in D['trails']:
        if t['group'] != 'stem':
            continue
        pg.click(f"#trails .ghost[data-trail='{t['id']}']")
        pg.wait_for_timeout(120)
        nums = pg.locator('.trailnum').count()
        cap = pg.locator('#hint').inner_text()
        both = {subj(s) for s in t['steps']} == {'math', 'ls'}
        check(nums == len(t['steps']) and t['desc'] in cap and f"{len(t['steps'])} stops" in cap and both,
              f"{t['name']}: {nums} numbered stops in both subjects, its story written under the buttons")
        if t['id'] == 'shape':
            pg.screenshot(path=str(SHOTS / 'trail-shape.png'))
        pg.click(f"#trails .ghost[data-trail='{t['id']}']")
    check(pg.locator('#hint').inner_text() == hint, 'leaving a trail brings the count line back')
    pg.click("#trails .ghost[data-trail='malaria']")
    check(pg.locator('.trailnum').count() == 5, 'a Life Sciences trail still draws')
    pg.click("#trails .ghost[data-trail='malaria']")

    # ---- module bridges ----
    rows = pg.locator('#modrows .mrow')
    check(rows.count() == 2, 'module bridges: one row per math module')
    cnt = pg.evaluate("() => [...document.querySelectorAll('#modrows .pair')].map(b => [b.dataset.a, b.dataset.b, +b.querySelector('.cnt').textContent.slice(1)])")
    check(sum(c[2] for c in cnt) == 22, f'the pair counts add up to the 22 bridges ({sum(c[2] for c in cnt)})')
    truth = {}
    for e in D['edges']:
        if e['type'] == 'stem':
            k = (by_id[e['s']]['unit'], by_id[e['t']]['unit'])
            truth[k] = truth.get(k, 0) + 1
    check({(a, b): n for a, b, n in cnt} == truth, 'each pair shows its own number of bridges')
    pg.click("#modrows .pair[data-a='M1'][data-b='U7']")
    pg.wait_for_timeout(800)
    lit = set(pg.evaluate("() => DATA.nodes.filter((n, i) => !document.querySelectorAll('.node')[i].classList.contains('dim')).map(n => n.unit)"))
    check(lit == {'M1', 'U7'}, f'pressing a pair leaves just those two modules lit ({sorted(lit)})')
    check(pg.evaluate(VIS, 'stem') == 3 and pg.locator('#pairlist .xlink').count() == 3, 'with the three bridges between them drawn and listed')
    check('M1 · Numbers, equations & proportion ↔ U7 · Matter & particles' in pg.locator('#hint').inner_text(), 'the line under the buttons names the pair')
    pg.screenshot(path=str(SHOTS / 'pair-M1-U7.png'), full_page=True)
    pg.click('#pairlist .xlink >> nth=0')
    pg.wait_for_timeout(500)
    check(pg.evaluate('window.__S().selected.kind') == 'edge', 'pressing a listed bridge opens it on the map')
    pg.click("#trails .ghost[data-trail='scale']")
    check(pg.evaluate('window.__S().pairShown') is None and pg.locator('#pairlist .xlink').count() == 0, 'choosing a trail leaves the pair view')
    pg.click("#trails .ghost[data-trail='scale']")
    pg.click("#modrows .pair[data-a='M2'][data-b='U9']")
    pg.wait_for_timeout(500)
    pg.click('#btnReset'); pg.wait_for_timeout(700)
    check(pg.locator('.node.dim').count() == 0 and pg.evaluate('window.__S().pairShown') is None and pg.evaluate(VIS, 'stem') == 22,
          'Reset view brings the whole map back')

    # ---- layout ----
    ov = pg.evaluate("""() => { let n = 0; const N = DATA.nodes;
      for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) {
        const a = N[i], b = N[j];
        const ox = Math.max(27, (a.lw||54)/2) + Math.max(27, (b.lw||54)/2) - Math.abs(b.x - a.x);
        const oy = Math.min(a.y + 38, b.y + 38) - Math.max(a.y - 20, b.y - 20);
        if (ox > 6 && oy > 6) n++; }
      return n; }""")
    check(ov == 0, f'no goal sits on another goal or its label ({ov} overlaps)')
    unstyled = pg.evaluate("""() => {
      const sel = []; for (const s of document.styleSheets) { try { for (const r of s.cssRules) if (r.selectorText) sel.push(r.selectorText); } catch (e) {} }
      const all = sel.join(' ');
      const used = new Set(); document.querySelectorAll('[class]').forEach(el => el.classList.forEach(c => used.add(c)));
      return [...used].filter(c => !all.includes('.' + c)); }""")
    # classes that are only hooks for scripts and tests, and carry no styling on purpose
    HOOKS = {'res', 'meet', 'plate', 'stage', 'mfrom', 'pair', 'static', 'mdl', 'k-trainer'}   # k-trainer: the default badge colour
    check(set(unstyled) <= HOOKS, f'every class in the page has a rule (without one: {sorted(set(unstyled) - HOOKS)})')
    check(not errors, f'no console errors ({errors[:2]})')
    pg.close()

    # ---------------- tablet upright, phone ----------------
    for name, w, h in (('tablet', 820, 1180), ('phone', 390, 844)):
        ph = br.new_page(viewport={'width': w, 'height': h})
        perr = []
        ph.on('pageerror', lambda e: perr.append(str(e)))
        ph.goto('file://' + str(PAGE))
        settle(ph)
        over = ph.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
        check(over <= 0, f'{name}: no sideways scroll ({over}px)')
        ph.evaluate("select('node', 'M1.A2')")
        ph.wait_for_timeout(250)
        over = ph.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
        check(over <= 0, f'{name}: none with a panel open either ({over}px)')
        ph.evaluate('select(null)')
        ph.click("#modrows .pair[data-a='M2'][data-b='U9']")
        ph.wait_for_timeout(500)
        over = ph.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
        check(over <= 0 and ph.locator('#pairlist .xlink').count() == 3, f'{name}: the module pair list fits ({over}px)')
        px = ph.evaluate("""() => { const t = d3.zoomTransform(document.getElementById('graph'));
            const b = document.getElementById('graphCard').getBoundingClientRect();
            return [t.k * Math.min(b.width / W, b.height / H), zoom.scaleExtent()[1] * Math.min(b.width / W, b.height / H)] }""")
        check(px[1] >= 1.6, f'{name}: the map can be zoomed until labels are readable (up to {10.5 * px[1]:.0f}px)')
        check(not perr, f'{name}: no script errors ({perr[:1]})')
        ph.screenshot(path=str(SHOTS / f'{name}.png'), full_page=True)
        ph.close()
    br.close()

# ---------------- the two Science Maps must not have moved ----------------
for page in ('goals-map-11-14.html', 'goals-map-15-18.html'):
    r = subprocess.run(['git', '-C', str(REPO), 'diff', '--quiet', 'HEAD', '--', page])
    check(r.returncode == 0, f'{page} is byte-for-byte what is committed')

print('\nFAILURES:', len(fails))
for f in fails:
    print(' -', f)
print('pictures in', SHOTS)
sys.exit(1 if fails else 0)
