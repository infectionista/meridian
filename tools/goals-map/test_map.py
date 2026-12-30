#!/usr/bin/env python3
"""Checks on the Science Map 11-14 page.

    python3 tools/goals-map/test_map.py

Since 21 Dec 2026 this map is drawn by the page it shares with the 15-18 map
(tools/goals-map-15-18/template.html + app.js). What that page does in general is tested
there (tools/goals-map-15-18/test_map.py). Here is what is this map's own: its goals, word
for word from the table; how each goal is checked; the student stations made in Build a
Station, exactly as handed in; its fixed layout; and the personal layer and the class
layer against the sheet of the 11-14 group.

Part A opens the built page as any visitor does. Part B gives it a personal link and lets
it talk to the real progress script, Code.gs, run locally by Node behind a stand-in for
Google's services (tools/progress/mock_server.js): nothing leaves this machine and no
Google account is involved. The last part puts both maps on one device.

Needs: pip install playwright openpyxl; playwright install chromium; node.
Pictures go to the temp folder.
"""
import json
import pathlib
import re
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request

import openpyxl
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parent.parent
PAGE = 'file://' + str(REPO / 'goals-map-11-14.html')
SENIOR = 'file://' + str(REPO / 'goals-map-15-18.html')
SHOTS = pathlib.Path(tempfile.gettempdir()) / 'goals-map-11-14-shots'
SHOTS.mkdir(parents=True, exist_ok=True)
LAYOUT = json.loads((HERE / 'layout.json').read_text(encoding='utf-8'))
STU = json.loads((HERE / 'student-stations.json').read_text(encoding='utf-8'))
CAT = json.loads((REPO / 'tasks-11-14.json').read_text(encoding='utf-8'))
PORT, PORT_SENIOR = 8793, 8794          # the sheet of an 11-14 group, and of a 15-18 group
fails = []


def check(cond, msg):
    print(('  ok: ' if cond else 'FAIL: ') + msg)
    if not cond:
        fails.append(msg)


wb = openpyxl.load_workbook(HERE / 'Learning_goals_11-14_classroom_v2.xlsx', data_only=True)
GOALS = {str(r[0]).strip(): (str(r[4]).strip(), str(r[5]).strip())
         for r in list(wb['Learning goals'].iter_rows(values_only=True))[1:]
         if re.match(r'^U\d+\.[KAC]\d+$', str(r[0]).strip())}

VIS = "k => [...document.querySelectorAll('g.edge.' + k)].filter(g => g.style.display !== 'none').length"
HAS = "c => [...document.querySelectorAll('.node.' + c)].map(g => g.__data__.id).sort()"
NAMES = """() => { const s = document.getElementById('stage').getBoundingClientRect();
  const r = [...document.querySelectorAll('.node.lit text.lbl')].filter(t => getComputedStyle(t).display !== 'none').map(t => t.getBoundingClientRect());
  let cut = 0, over = 0;
  r.forEach(q => { if (q.left < s.left - 1 || q.right > s.right + 1 || q.top < s.top - 1 || q.bottom > s.bottom + 1) cut++; });
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++)
    if (r[i].left < r[j].right - 1 && r[i].right > r[j].left + 1 && r[i].top < r[j].bottom - 1 && r[i].bottom > r[j].top + 1) over++;
  return [r.length, cut, over, r.length ? Math.min(...r.map(q => q.height)) : 0]; }"""


def ask(port, q):
    with urllib.request.urlopen(f'http://127.0.0.1:{port}/?{q}') as resp:
        return resp.read().decode('utf-8')


def open_page(br, url=PAGE, w=1440, h=900, backend=None, **kw):
    """backend: None = the progress script answers as version 1 does (the sheet before its script is replaced);
    a dict = the class view to answer with; 'mock' = Code.gs run locally as the sheet of an 11-14 group."""
    pg = br.new_page(viewport={'width': w, 'height': h}, **kw)
    pg.errors, pg.calls = [], []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    pg.on('console', lambda m: pg.errors.append(m.text) if m.type == 'error' else None)

    def route(r):
        q = r.request.url.split('?', 1)[1] if '?' in r.request.url else ''
        pg.calls.append(q)
        if backend == 'mock':
            r.fulfill(status=200, content_type='application/json', body=ask(PORT, q))
        elif isinstance(backend, dict):
            r.fulfill(status=200, content_type='application/json',
                      body=json.dumps(backend) if 'action=class' in q else '{"ok":false,"error":"auth","v":2}')
        else:
            r.fulfill(status=200, content_type='application/json',
                      body='{"ok":true,"v":1}' if 'mode=ping' in q else '{"ok":false,"error":"auth"}')
    pg.route('https://script.google.com/**', route)
    pg.goto(url)
    pg.wait_for_function('window.__map !== undefined')
    pg.wait_for_timeout(700)
    return pg


def sheet(port, name):
    """The rows of a tab of the stand-in sheet."""
    with urllib.request.urlopen(f'http://127.0.0.1:{port}/__rows?name=' + urllib.parse.quote(name)) as resp:
        return json.loads(resp.read().decode('utf-8'))


def panel(pg, kind, ident):
    pg.evaluate('([k, i]) => __map.select(k, i)', [kind, ident])
    pg.wait_for_timeout(60)
    return pg.locator('#panelBody').inner_text()


# ------------------------------------------------------------------------------------------
# 0. the committed page and task list are what the generator makes
# ------------------------------------------------------------------------------------------
before = {f: (REPO / f).read_bytes() for f in ('goals-map-11-14.html', 'tasks-11-14.json')}
subprocess.run([sys.executable, '-B', str(HERE / 'build.py')], check=True, stdout=subprocess.DEVNULL)
check(all((REPO / f).read_bytes() == b for f, b in before.items()), 'building again changes neither the page nor the task list')
html = before['goals-map-11-14.html'].decode('utf-8')
check(html.startswith('<!DOCTYPE html>') and html.count('<script') == html.count('</script>') == 3, 'the page starts with its doctype and its script tags match')
check('<title>Science Map 11–14</title>' in html, 'it is titled Science Map 11–14')

with sync_playwright() as p:
    br = p.chromium.launch()

    # =========================== A. the map for any visitor ===========================
    pg = open_page(br)
    check(pg.evaluate('DATA.nodes.length') == 66 and pg.locator('.node').count() == 66, '66 marks on the map: 60 goals and 6 student stations')
    check(pg.locator('#counts').text_content() == '60 goals · 75 links · 6 student stations', 'the count line keeps the curriculum numbers')
    check(pg.evaluate("DATA.nodes.every(n => !n.watch) && Object.values(DATA.units).every(u => !u.watch)") and pg.locator('#vchip').count() == 0
          and pg.locator('#popVideos .trow').count() == 0 and pg.locator('#vidKey').is_hidden() and pg.locator('.badge-link.k-video').count() == 0,
          'the videos of the 15-18 map are not here: no chip, no list, no video badge, no line about levels behind the "?"')
    check(pg.locator('#tourGo').is_hidden() and pg.evaluate("DATA.trails.every(t => !t.notes)"), 'nor its tour: this map has none yet, so the "?" box offers none')
    check(pg.locator('.node .shape.student').count() == 6, 'six dashed student shapes are drawn')
    check(pg.evaluate("document.getElementById('q').placeholder") == 'Find a goal: osmosis, U3.K1, malaria…', 'the search field gives this map’s own examples')
    check(pg.locator('#sibling').is_hidden(), 'no link to another map in the toolbar, as before')

    pos = "() => Object.fromEntries([...document.querySelectorAll('.node')].map(g => [g.__data__.id, g.getAttribute('transform')]))"
    first = pg.evaluate(pos)
    check(set(first) == set(LAYOUT) and all([float(x) for x in re.findall(r'-?[\d.]+', first[k])] == [float(v[0]), float(v[1])] for k, v in LAYOUT.items()),
          'every mark sits exactly where layout.json puts it, and layout.json has nothing else')
    pg.wait_for_timeout(1500)
    check(pg.evaluate(pos) == first, 'and nothing has moved a moment later')
    clash = pg.evaluate('__map.clashes()')
    check(not clash, f'no two marks or names overlap in the fixed layout ({clash[:4]})')

    box = pg.evaluate("(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.top, r.height, document.documentElement.scrollHeight, innerHeight]; })()")
    check(box[0] < 150 and box[1] > 720 and box[2] <= box[3], f'the map is the page: the canvas starts {box[0]:.0f}px from the top, is {box[1]:.0f}px tall, and the page does not scroll')
    terr = pg.evaluate("[...document.querySelectorAll('.terr-blob')].map(p => (p.getAttribute('d') || '').length)")
    check(len(terr) == 9 and all(x > 20 for x in terr) and pg.locator('.uchip').count() == 9, 'nine territories and nine unit chips')
    check(pg.evaluate("document.querySelectorAll('#graph text').length - document.querySelectorAll('.node text, .trailnum text, .badge-link text, .edge text').length") == 0,
          'no unit name is written on the map')
    far = pg.evaluate("({far: __map.far(), shown: [...document.querySelectorAll('.node text.lbl')].filter(t => getComputedStyle(t).display !== 'none').length})")
    check(far['far'] and far['shown'] == 0, 'at the overview no goal name is drawn')
    pg.click('#btnHelp')
    check(pg.locator('#popHelp').is_visible() and pg.locator('#stuKey').is_visible() and pg.locator('#meKey').is_hidden() and pg.locator('#clKey').is_hidden(),
          '"?" explains the map and the student-station mark; nothing personal and no class layer is shown to a plain visitor')
    pg.keyboard.press('Escape')
    pg.screenshot(path=str(SHOTS / 'a1-overview.png'))

    # the visitor asks the sheet one thing only, and the sheet (still version 1) has no class view
    check(len(pg.calls) == 1 and pg.calls[0].startswith('action=class&map=11-14&t='), f'a visitor without a link asks the progress script one question: where the class is ({pg.calls})')
    check(pg.evaluate("document.querySelectorAll('.classlayer *').length") == 0 and pg.locator('#zNow').is_hidden() and pg.locator('#btnMe').is_hidden(),
          'while the sheet runs the old script: no class layer, no Now button, no sign-in button, and the map works')

    # bridges
    check(pg.evaluate(VIS, 'cross') == 0 and pg.evaluate(VIS, 'unit') == 55, 'no bridge is drawn when the map opens; all 55 in-unit links are (49 of the curriculum, one to each station)')
    pg.click('#btnCross')
    check(pg.evaluate(VIS, 'cross') == 26 and pg.locator('#btnCross').inner_text() == 'Bridges: on', 'the Bridges button brings back all 26')
    pg.click('#btnCross')
    pg.evaluate("__map.select('node', 'U1.K3')")
    own = pg.evaluate("DATA.edges.filter(e => e.type === 'cross' && (e.s === 'U1.K3' || e.t === 'U1.K3')).length")
    check(own > 0 and pg.evaluate(VIS, 'cross') == own, f'a selected goal shows its own bridges and no others ({own})')
    pg.evaluate("__map.select(null)")

    # every goal: the table's wording, and how it is shown
    bad_text, bad_ev = [], []
    for code, (text, ev) in GOALS.items():
        body = panel(pg, 'node', code)
        if text not in body:
            bad_text.append(code)
        if ev not in body:
            bad_ev.append(code)
    check(len(GOALS) == 60 and not bad_text, f'all 60 goals read exactly as in the table ({bad_text[:3]})')
    check(not bad_ev, f'and each shows its Evidence line, word for word, under “How to show it” ({bad_ev[:3]})')
    ways = pg.evaluate("Object.fromEntries(DATA.nodes.filter(n => n.strand !== 'S').map(n => [n.id, n.ways]))")
    kinds = {'test', 'artefact', 'oral', 'practical', 'problems', 'case', 'project', 'trainer'}
    check(all(w[0]['id'] == 'e' and w[0]['who'] == 'teacher' and w[0]['title'] == GOALS[c][1] and all(x['way'] in kinds for x in w) for c, w in ways.items()),
          'the first way of every goal is its Evidence line, recorded by the teacher; every way is one of the eight kinds')
    check(all(w[0]['way'] == 'project' for c, w in ways.items() if '.C' in c), 'every Creation goal is shown by a project')
    check([x['id'] for x in ways['U6.K2']] == ['e', 't:buildatree', 't:readthetree'] and [x['id'] for x in ways['U9.A3']] == ['e', 'a:medical-detective-workbook']
          and ways['U9.A3'][1]['who'] == 'student' and ways['U6.K2'][1]['who'] == 'auto',
          'trainers attached to a goal record themselves; the one assignment file (U9.A3) is handed in by the student')
    check(CAT['map'] == '11-14' and CAT['page'] == 'goals-map-11-14.html' and len(CAT['goals']) == 60
          and all([{k: v for k, v in zip(('id', 'way', 'who', 'title'), (t['id'], t['way'], t['who'], t['title']))} for t in g['tasks']]
                  == [{k: w[k] for k in ('id', 'way', 'who', 'title')} for w in ways[g['id']]] for g in CAT['goals']),
          'tasks-11-14.json, which the sheet’s script reads, lists the same ways for the same 60 goals')
    stations_text = [s['A']['name'] for s in STU] + [s['invention'] for s in STU]
    check(not any(g['strand'] == 'S' for g in CAT['goals']) and set(CAT) == {'map', 'page', 'v', 'ways', 'goals'}
          and all(set(g) == {'id', 'unit', 'unitName', 'strand', 'label', 'formal', 'row', 'tasks'} for g in CAT['goals'])
          and not any(x in json.dumps(CAT, ensure_ascii=False) for x in stations_text),
          'the task list holds goals only: no student station, and nothing in it besides goals and their tasks')
    body = panel(pg, 'node', 'U6.K1')
    check('KNOWLEDGE' in body.upper() and 'student work' not in body.lower() and 'How to show it'.upper() in body.upper() and 'Leads to'.upper() in body.upper(),
          'an ordinary goal opens the ordinary card: how to show it, what it leads to')
    check('Counts when you reach full score in the trainer.' in body and pg.locator('#panelBody .wact').count() == 0, 'its trainer is named as a way; nothing can be handed in without a personal link')
    pg.screenshot(path=str(SHOTS / 'a2-goal.png'))

    # student stations: the whole sheet, exactly as handed in
    for s in STU:
        body = panel(pg, 'node', s['id'])
        chosen = [pc for pc in s['pieces'] if pc.get('chosen')][0]
        ok = ('student work' in body.lower() and s['A']['name'] in body and s['A']['what'] in body and chosen['text'] in body
              and 'chosen as the station' in body and s['B']['sentence'] in body and s['invention'] in body and s['purpose'] in body
              and 'nothing has been corrected' in body and 'Module choices are not shown for now.' in body)
        check(ok, f"{s['id']}: the card is marked as student work and carries the sheet: invention, the ticked piece, table A, the closing sentence")
        check(pg.locator('#panelBody ol.pcs li').count() == len(s['pieces']) and pg.locator('#panelBody ol.pcs li.chosen').count() == 1
              and pg.locator('#panelBody .mod').count() == 0 and 'The two modules it joins' not in body and 'Energy for life' not in body,
              f"{s['id']}: every piece is listed, one is highlighted, and no module choice is shown anywhere")
        want = 'https://meridian-one-jet.vercel.app/' + s['trainer'] + '.html'
        links = pg.evaluate("id => DATA.nodes.find(n => n.id === id).links", s['id'])
        a = pg.locator('#panelBody a.lnk')
        second = bool(s.get('revisions'))
        label = 'Play the trainer — second version, with the author’s answers built in' if second else 'Play the trainer built from this sheet, exactly as written'
        note = pg.locator('#panelBody a.lnk .k').first.text_content()
        check(len(links) == 1 and links[0]['u'] == want and (REPO / (s['trainer'] + '.html')).exists() and a.count() == 1
              and a.get_attribute('href') == want and a.get_attribute('target') == '_blank' and label in body
              and note == ('green cards show what the author settled · amber cards mark what is still open' if second else 'amber cards mark where the sheet did not fit together'),
              f"{s['id']}: the card opens its trainer ({s['trainer']}, {'second' if second else 'first'} version) in a new tab")
        edges = pg.evaluate("id => DATA.edges.filter(e => e.s === id || e.t === id).map(e => [e.type, e.s])", s['id'])
        check(edges == [['unit', 'U6.A2']] and 'Count a meadow' in body, f"{s['id']}: its one link comes from the assignment goal U6.A2, and the card says so under “Builds on”")
        pg.screenshot(path=str(SHOTS / f"station-{s['id']}.png"))
    for sid, typos in {'U6.S3': ['othe insects', 'thirst you read', 'matirials', "Ant's and tree"],
                       'U6.S2': ['fungui', 'you breath the bad oxygen', 'lichen will be gone'],
                       'U6.S6': ['littarly', 'New South Whales, Aastralia', 'labatory', 'all thies rabbits', 'inbalance', 'The 1859 Rabbit Escape.']}.items():
        body = panel(pg, 'node', sid)
        check(all(t in body for t in typos), f'{sid} keeps its spelling as handed in ({typos[0]}, …)')
    check(all(w not in panel(pg, 'node', 'U6.S6') for w in ['Thinking like a scientist', 'Reproduction', 'Genes & evolution']), 'U6.S6: none of its module labels is on the card')
    panel(pg, 'node', 'U6.S4')
    h = pg.evaluate("""() => { const td = [...document.querySelectorAll('#panelBody table.sheet td')].find(x => x.textContent.includes('Look at the picture'));
      return td ? td.getBoundingClientRect().height : 0; }""")
    check(h > 60, f'numbered actions keep their line breaks (cell height {h:.0f}px)')
    check(not pg.evaluate("DATA.nodes.filter(n => n.strand === 'S').some(n => 'modules' in n.sheet.A || n.sheet.pieces.some(p => 'mod' in p))"),
          'no module labels are shipped in the page data for student sheets')
    k3 = pg.evaluate("DATA.edges.filter(e => e.s === 'U5.K3' || e.t === 'U5.K3').map(e => [e.s, e.t])")
    check(len(k3) == 3 and not any('.S' in a_ or '.S' in b_ for a_, b_ in k3), 'nothing student-made is tied to Solar panels & power plants (U5.K3)')
    eb = panel(pg, 'edge', pg.evaluate("DATA.edges.find(e => e.t === 'U6.S5').eid"))
    check('Made in Build a Station' in eb and 'Energy for life' not in eb, 'the link to a station says where the station came from and claims no module')
    check(pg.evaluate("document.querySelectorAll('.node .shape.student').length") == 6
          and pg.evaluate("DATA.nodes.filter(n => n.strand === 'S').every(n => !('ways' in n))"), 'a station is not a goal: it has no ways of being checked')
    pg.evaluate("__map.select(null)")

    # search and addresses
    pg.fill('#q', 'osmosis')
    pg.wait_for_timeout(120)
    hits = pg.evaluate("[...document.querySelectorAll('#qres .qr')].map(b => b.dataset.go)")
    check(hits[:1] == ['U1.K3'] or 'U1.K3' in hits, f'the search finds the osmosis goal ({hits[:4]})')
    pg.fill('#q', 'lichen')
    pg.wait_for_timeout(120)
    check('U6.S2' in pg.evaluate("[...document.querySelectorAll('#qres .qr')].map(b => b.dataset.go)"), 'and a student station, by the words of its sheet')
    pg.keyboard.press('Enter')
    pg.wait_for_timeout(700)
    check(pg.evaluate('__map.S.sel && __map.S.sel.id') in ('U6.S2',) and pg.evaluate('location.hash') == '#lichen', 'Enter opens it; the address becomes the station’s name')
    pg.close()
    for addr, want in (('#U1.K3', 'U1.K3'), ('#u6.k2', 'U6.K2'), ('#why-do-raisins-swell', 'U1.K3')):
        pg = open_page(br, PAGE + addr)
        check(pg.evaluate('__map.S.sel && __map.S.sel.id') == want, f'the address {addr} opens {want} (links from the other maps use the code)')
        pg.close()

    # trails
    pg = open_page(br)
    trails = pg.evaluate('DATA.trails.map(t => [t.id, t.steps.length])')
    check([t[0] for t in trails] == ['malaria', 'water', 'energy', 'dna', 'detective', 'eatsun'], f'the six trails keep their ids ({[t[0] for t in trails]})')
    pg.click('#btnTrails')
    check(pg.locator('#popTrails .trow').count() == 6, 'all six are in the Trails list')
    pg.click('#popTrails .trow[data-trail="water"]')
    pg.wait_for_timeout(900)
    nm = pg.evaluate(NAMES)
    check(pg.locator('#trailbar').is_visible() and 'From particles to the sea' in pg.locator('#tbDesc').inner_text() and pg.locator('path.trailpath').count() == 1
          and nm[0] == 6 and nm[2] == 0, f'the Water Trail opens as a walk: its story, its path, six named stops, no two names on each other ({nm})')
    pg.click('#tbNext')
    pg.wait_for_timeout(700)
    pg.click('#tbNext')
    pg.wait_for_timeout(700)
    check(pg.evaluate('location.hash') == '#trail=water&stop=2' and pg.evaluate('__map.S.sel.id') == 'U1.K3' and 'Stop 2 of 6' in pg.locator('#tbPos').inner_text(),
          'Next walks it stop by stop, and the address follows')
    pg.screenshot(path=str(SHOTS / 'a3-trail.png'))
    pg.click('#tbEnd')
    seen = {}
    for tid, _ in trails:
        pg.evaluate('id => __map.startTrail(id)', tid)
        pg.wait_for_timeout(800)
        seen[tid] = pg.evaluate(NAMES)
        pg.evaluate('__map.endTrail()')
    check(all(v[1] == 0 and v[2] == 0 and v[3] >= 11 for v in seen.values()), f'every trail shows the names of its stops whole, apart and readable ({seen})')
    check(not pg.errors, f'no console errors ({pg.errors[:2]})')
    pg.close()

    # the class layer, drawn from a class view
    CLS = {'ok': True, 'v': 2, 'map': '11-14', 'covered': ['U1.K1', 'U1.K3', 'U1.A2'], 'now': ['U2.K1', 'U2.K2']}
    pg = open_page(br, backend=CLS)
    pg.wait_for_function("document.querySelector('.node.cl-now') !== null")
    check(pg.evaluate(HAS, 'cl-covered') == ['U1.A2', 'U1.K1', 'U1.K3'] and pg.evaluate(HAS, 'cl-now') == ['U2.K1', 'U2.K2'] and pg.locator('#zNow').is_visible(),
          'with a class view the covered goals stand on tinted ground, the current ones carry a beacon, and the Now button appears')
    pg.click('#zNow')
    pg.wait_for_timeout(900)
    nm = pg.evaluate(NAMES)
    check(nm[0] == 2 and nm[1] == 0 and nm[2] == 0, f'Now flies to the two current goals and shows their names ({nm})')
    check('IN CLASS NOW' in panel(pg, 'node', 'U2.K1').upper() and 'COVERED IN CLASS' in panel(pg, 'node', 'U1.K3').upper(), 'and a goal’s card says where the class is with it')
    check(json.loads(pg.evaluate("localStorage.getItem('meridian-class-11-14')"))['now'] == ['U2.K1', 'U2.K2'] and pg.evaluate("localStorage.getItem('meridian-class-15-18')") is None,
          'the picture is kept on the device under this map’s own name')
    pg.screenshot(path=str(SHOTS / 'a4-class.png'))
    check(not pg.errors, f'no console errors with the class layer ({pg.errors[:2]})')
    pg.close()

    # phone
    ph = open_page(br, w=390, h=844, device_scale_factor=2, is_mobile=True, has_touch=True)
    ph.evaluate("__map.select('node', 'U6.S1', true)")
    ph.wait_for_timeout(700)
    over = ph.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
    pb = ph.evaluate("(() => { const r = document.getElementById('panel').getBoundingClientRect(); return [r.left, r.right, innerWidth]; })()")
    check(over <= 0 and pb[0] >= 0 and pb[1] <= pb[2], f'on a phone a station card causes no sideways scroll and stays inside the screen ({over}px)')
    ph.screenshot(path=str(SHOTS / 'a5-phone-station.png'))
    ph.evaluate("__map.select(null)")
    seen = {}
    for tid, n in trails:
        ph.evaluate('id => __map.startTrail(id)', tid)
        ph.wait_for_timeout(900)
        seen[tid] = ph.evaluate(NAMES) + [n, ph.evaluate("document.querySelector('#graph > g').classList.contains('bare')"), ph.locator('.trailnum').count()]
        ph.evaluate('__map.endTrail()')
    check(all(v[1] == 0 and v[2] == 0 for v in seen.values()), f'on a phone no stop name of any trail is cut by the edge or lies on another ({ {k: v[:3] for k, v in seen.items()} })')
    check(all((v[0] == v[4] and not v[5]) or (v[0] == 0 and v[5]) for v in seen.values()) and all(v[6] == v[4] for v in seen.values()),
          'a trail shows either all the names of its stops or, where they cannot fit, its numbered stops alone')
    bare = sorted(k for k, v in seen.items() if v[5])
    check(bare == ['energy'], f'only the Energy Trail, seven stops with three in one corner, is shown without names on a phone ({bare})')
    ph.evaluate("__map.startTrail('energy')")
    ph.wait_for_timeout(900)
    ph.tap('#tbNext')
    ph.wait_for_timeout(900)
    nm = ph.evaluate(NAMES)
    check(ph.evaluate('__map.S.sel.id') == 'U7.K2' and nm[0] >= 1 and nm[2] == 0 and not ph.evaluate("document.querySelector('#graph > g').classList.contains('bare')"),
          f'and once the walk starts, the stop it stands on is named ({nm})')
    ph.screenshot(path=str(SHOTS / 'a6-phone-trail-stop.png'))
    ph.evaluate('__map.endTrail()')
    check(not ph.errors, f'no console errors on the phone ({ph.errors[:2]})')
    ph.close()

    # =========================== B. the personal layer and the 11-14 sheet ===========================
    node = subprocess.Popen(['node', str(REPO / 'tools/progress/mock_server.js'), str(PORT), '11-14'], stdout=subprocess.PIPE, text=True)
    senior = subprocess.Popen(['node', str(REPO / 'tools/progress/mock_server.js'), str(PORT_SENIOR)], stdout=subprocess.PIPE, text=True)
    try:
        assert 'listening' in node.stdout.readline() and 'listening' in senior.stdout.readline()
        API = re.search(r'"progressUrl": ?"([^"]+)"', html).group(1)
        API_SENIOR = re.search(r'"progressUrl": ?"([^"]+)"', (REPO / 'goals-map-15-18.html').read_text(encoding='utf-8')).group(1)
        check(API != API_SENIOR and all(re.fullmatch(r'https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec', a) for a in (API, API_SENIOR)),
              'the two maps talk to two different scripts: each group has its own sheet')
        # every trainer page was built with the 11-14 sheet's address as the one it uses by default
        check(API in (REPO / 'eatsun.html').read_text(encoding='utf-8'), 'the address of this map’s script is the one the trainers already carry')

        ctx = br.new_context(viewport={'width': 1280, 'height': 800})
        sent = []

        def to_sheets(r):
            base, q = r.request.url.split('?', 1)
            if 'type=trainer' in q:
                sent.append(base)
            r.fulfill(status=200, content_type='application/json', body=ask(PORT if base == API else PORT_SENIOR, q))
        ctx.route('https://script.google.com/**', to_sheets)
        mp = ctx.new_page()
        errs = []
        mp.on('pageerror', lambda e: errs.append(str(e)))
        mp.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        mp.goto(PAGE + '#me=mlak-eyml-akey')
        mp.wait_for_function('window.__map !== undefined')
        mp.wait_for_function("__map.ME.state() === 'on'")
        check(mp.locator('#btnMe').inner_text() == '👤 Mila' and 'Signed in as Mila' in mp.locator('#toast').inner_text() and 'MLAKEY' not in mp.evaluate('location.href').upper(),
              'a personal link signs an 11-14 student in, and the key is taken out of the address')
        ls = mp.evaluate("[localStorage.getItem('meridian-me-11-14'), localStorage.getItem('meridian-me'), localStorage.getItem('meridian-me-15-18'), localStorage.getItem('meridian-kid')]")
        kid = json.loads(ls[3])
        # the individual tracks (a student's own trail, modules) are switched on for the 15-18 map only
        mp.evaluate("__map.select('node', 'U2.K1')")
        check(mp.evaluate('__map.ME.track()') is None and not mp.evaluate('__map.ME.tracks()') and mp.locator('#popAsk').is_hidden() and mp.locator('#mine').count() == 0
              and mp.evaluate('__map.TRACK.pending()') == 0 and mp.locator('#trkKey').is_hidden(),
              'on this map a signed-in student is not asked about a trail of their own, the card offers no modules and nothing is noted, though the script would keep them')
        mp.evaluate("__map.select(null)")
        check(json.loads(ls[0]) == {'key': 'MLAKEYMLAKEY'} and ls[1] is None and ls[2] is None and kid == {'name': 'Mila', 'code': kid['code'], 'api': API} and str(kid['code']) == '4821',
              'the key is kept under this map’s own name; name, code and this sheet’s address are set for the trainers')

        # a trainer of this map, opened on the same device
        tp = ctx.new_page()
        tp.goto('file://' + str(REPO / 'eatsun.html'))
        tp.wait_for_load_state('load')
        tp.evaluate('awardTrainer()')
        tp.wait_for_timeout(800)
        ck = sheet(PORT, 'Checks')
        head = ck[0]
        mine = [r for r in ck[1:] if r[head.index('Student')] == 'Mila']
        want = sorted(g['id'] for g in CAT['goals'] if any(t['id'] == 't:eatsun' for t in g['tasks']))
        check(sent == [API] and sorted(r[head.index('Goal')] for r in mine) == want == ['U1.A3', 'U5.K1', 'U5.K3']
              and all(r[head.index('Map')] == '11-14' and r[head.index('Status')] == 'done' and r[head.index('By')] == 'trainer' for r in mine),
              f'Eat the Sun passed on that device is written to the 11-14 sheet, on its three goals ({want})')
        tp.close()
        mp.reload()
        mp.wait_for_function('window.__map !== undefined')
        mp.wait_for_function("__map.ME.state() === 'on'")
        check(mp.evaluate(HAS, 'st-done') == want, 'back on the map, those three goals carry her “done” ring')
        body = panel(mp, 'node', 'U5.K1')
        check('Done' in body and 'Eat the Sun' in body, 'and the goal’s card shows the trainer as done')
        mp.screenshot(path=str(SHOTS / 'b1-signed-in.png'))

        # the one hand-in of this map, and the teacher's check
        panel(mp, 'node', 'U9.A3')
        mp.fill('#panelBody .way[data-task="a:medical-detective-workbook"] input', 'https://docs.example.org/my-workbook')
        mp.click('#panelBody [data-done="a:medical-detective-workbook"]')
        mp.wait_for_function("document.querySelector('.node.st-done') && [...document.querySelectorAll('.node.st-done')].some(g => g.__data__.id === 'U9.A3')")
        ck = sheet(PORT, 'Checks')
        row = [r for r in ck[1:] if r[head.index('Goal')] == 'U9.A3'][0]
        check(row[head.index('By')] == 'student' and row[head.index('Handed in')] == 'https://docs.example.org/my-workbook' and row[head.index('Map')] == '11-14',
              'the student hands in the Medical Detective workbook with a link; the sheet has the row')
        r_ = ck.index(row) + 1
        for c_, v in (('Status', 'checked'), ('Score', '8'), ('Note', 'Clear claim; the evidence could be stronger.')):
            urllib.request.urlopen(f"http://127.0.0.1:{PORT}/__set?sheet=Checks&r={r_}&c={head.index(c_) + 1}&v={urllib.parse.quote(v)}").read()
        mp.reload()
        mp.wait_for_function('window.__map !== undefined')
        mp.wait_for_function("__map.ME.state() === 'on'")
        body = panel(mp, 'node', 'U9.A3')
        check('Checked' in body and '8 of 10' in body and 'Clear claim; the evidence could be stronger.' in body and mp.evaluate(HAS, 'st-checked') == ['U9.A3'],
              'after the teacher checks it, the student sees “Checked”, the score out of 10 and the note')

        # where the class is: one of two students is half of the group
        cls = json.loads(ask(PORT, 'action=class&map=11-14'))
        check(sorted(cls) == ['covered', 'map', 'now', 'ok', 'v'] and sorted(cls['covered']) == sorted(want + ['U9.A3']) and 'Mila' not in json.dumps(cls) and 'Noam' not in json.dumps(cls),
              'the class view the sheet gives out is goal codes only')
        done = sheet(PORT, 'Completed 11–14')
        check(done[0][:8] == ['Goal', 'Unit', 'Strand', 'Name', 'Mastery row', 'Done by', 'Taught?', 'On the map'] and done[0][8:] == ['Mila', 'Noam'] and len(done) == 61,
              '“Completed 11–14” in the sheet: the 60 goals down, the two students across')

        # ---------------- both maps on one device ----------------
        sp = ctx.new_page()
        sp.goto(SENIOR)
        sp.wait_for_function('window.__map !== undefined')
        sp.wait_for_timeout(900)
        check(sp.evaluate("__map.ME.state()") == 'off' and sp.locator('#btnMe').is_hidden(),
              'the 15-18 map opened on the same device is not signed in: the 11-14 key is not offered to another group’s sheet')
        mp.reload()
        mp.wait_for_function('window.__map !== undefined')
        mp.wait_for_function("__map.ME.state() === 'on'")
        check(mp.locator('#btnMe').inner_text() == '👤 Mila', 'and visiting the other map did not sign her out here')
        sp.goto(SENIOR + '#me=adak-eyad-akey')
        sp.reload()
        sp.wait_for_function('window.__map !== undefined')
        sp.wait_for_function("__map.ME.state() === 'on'")
        both = sp.evaluate("[localStorage.getItem('meridian-me-11-14'), localStorage.getItem('meridian-me-15-18'), JSON.parse(localStorage.getItem('meridian-kid')).api]")
        check(json.loads(both[0]) == {'key': 'MLAKEYMLAKEY'} and json.loads(both[1]) == {'key': 'ADAKEYADAKEY'} and both[2] == API_SENIOR,
              'a second link, for the 15-18 map, is kept beside the first; the trainers now report for the one signed in last')
        sp.click('#btnMe')
        sp.click('#meOut')
        sp.wait_for_timeout(300)
        left = sp.evaluate("[localStorage.getItem('meridian-me-11-14'), localStorage.getItem('meridian-me-15-18'), localStorage.getItem('meridian-kid')]")
        check(json.loads(left[0]) == {'key': 'MLAKEYMLAKEY'} and left[1] is None and left[2] is None, 'signing out on one map leaves the other map’s link alone')
        mp.reload()
        mp.wait_for_function('window.__map !== undefined')
        mp.wait_for_function("__map.ME.state() === 'on'")
        check(json.loads(mp.evaluate("localStorage.getItem('meridian-kid')")) == {'name': 'Mila', 'code': kid['code'], 'api': API},
              'and the next visit to the 11-14 map sets the trainers back to this student and this sheet')
        check(not errs, f'no console errors while signed in ({errs[:2]})')
        ctx.close()

        # a key the sheet does not know
        pg = open_page(br, PAGE + '#me=WRONGWRONGWRONG', backend='mock')
        pg.wait_for_function("document.getElementById('toast').textContent.includes('not valid')")
        check(pg.locator('#btnMe').is_hidden() and pg.evaluate("localStorage.getItem('meridian-me-11-14')") is None, 'a key the sheet does not know is refused and forgotten')
        pg.close()
    finally:
        node.terminate()
        senior.terminate()

    # the sheet still runs version 1 (until the teacher replaces its script): a link is kept for later
    pg = open_page(br, PAGE + '#me=MLAKEYMLAKEY')
    pg.wait_for_function("__map.ME.state() === 'old'")
    check('not switched on yet' in pg.locator('#toast').inner_text() and pg.evaluate("localStorage.getItem('meridian-me-11-14')") is not None and not pg.errors,
          'with the old script the map says personal checks are not switched on yet, keeps the key for later, and works as for any visitor')
    pg.close()
    br.close()

print('\nFAILURES:', len(fails))
for f in fails:
    print(' -', f)
print('pictures in', SHOTS)
sys.exit(1 if fails else 0)
