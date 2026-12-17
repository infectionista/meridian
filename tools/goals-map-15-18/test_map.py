#!/usr/bin/env python3
"""Checks on the Science Map 15-18 page (its own template since 17 Dec 2026).

    python3 tools/goals-map-15-18/test_map.py

Part A opens the built page as any visitor does. Part B gives it a personal link and
lets it talk to the real progress script, Code.gs, run locally by Node behind a
stand-in for Google's services (tools/progress/mock_server.js): nothing leaves this
machine and no Google account is involved.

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
PAGE = 'file://' + str(REPO / 'goals-map-15-18.html')
SHOTS = pathlib.Path(tempfile.gettempdir()) / 'goals-map-15-18-shots'
SHOTS.mkdir(parents=True, exist_ok=True)
LAYOUT = json.loads((HERE / 'layout.json').read_text(encoding='utf-8'))
PORT = 8791
fails = []


def check(cond, msg):
    print(('  ok: ' if cond else 'FAIL: ') + msg)
    if not cond:
        fails.append(msg)


wb = openpyxl.load_workbook(HERE / 'Learning_goals_15-18_classroom.xlsx', data_only=True)
GOALS = {str(r[0]).strip(): (str(r[4]).strip(), str(r[5]).strip())
         for r in list(wb['Learning goals'].iter_rows(values_only=True))[1:]
         if re.match(r'^U\d+\.[KAC]\d+$', str(r[0]).strip())}

VIS = "k => [...document.querySelectorAll('g.edge.' + k)].filter(g => g.style.display !== 'none').length"
PANEL = "document.getElementById('panelBody').innerText"


def open_page(br, url=PAGE, w=1440, h=900, backend=None, **kw):
    """backend: None = any call to the progress server is counted and answered as the old script would."""
    pg = br.new_page(viewport={'width': w, 'height': h}, **kw)
    pg.errors, pg.calls = [], []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    pg.on('console', lambda m: pg.errors.append(m.text) if m.type == 'error' else None)

    def route(r):
        q = r.request.url.split('?', 1)[1] if '?' in r.request.url else ''
        pg.calls.append(q)
        if backend == 'mock':
            with urllib.request.urlopen(f'http://127.0.0.1:{PORT}/?{q}') as resp:
                r.fulfill(status=200, content_type='application/json', body=resp.read().decode('utf-8'))
        elif backend == 'down':
            r.abort()
        else:                         # the script of version 1: it knows nothing about keys
            r.fulfill(status=200, content_type='application/json',
                      body='{"ok":true,"v":1}' if 'mode=ping' in q else '{"ok":false,"error":"auth"}')
    pg.route('https://script.google.com/**', route)
    pg.goto(url)
    pg.wait_for_function('window.__map !== undefined')
    pg.wait_for_timeout(700)
    return pg


def server(path):
    with urllib.request.urlopen(f'http://127.0.0.1:{PORT}{path}') as resp:
        return resp.read().decode('utf-8')


with sync_playwright() as p:
    br = p.chromium.launch()

    # =========================== A. the map for any visitor ===========================
    pg = open_page(br)
    n_nodes = pg.evaluate('DATA.nodes.length')
    check(n_nodes == 73 and pg.locator('.node').count() == 73, f'73 marks on the map: 68 goals and 5 student stations ({n_nodes})')
    check(pg.locator('#counts').text_content() == '68 goals · 83 links · 5 student stations', 'the count line keeps the curriculum numbers')

    # nothing moves: every node sits where layout.json says, at once and two seconds later
    pos = "() => Object.fromEntries([...document.querySelectorAll('.node')].map(g => [g.__data__.id, g.getAttribute('transform')]))"
    first = pg.evaluate(pos)
    check(all(first[k] == f'translate({v[0]},{v[1]})'.replace('.0,', ',').replace('.0)', ')') or
              [float(x) for x in re.findall(r'-?[\d.]+', first[k])] == [float(v[0]), float(v[1])] for k, v in LAYOUT.items()),
          'every mark sits exactly where layout.json puts it')
    pg.wait_for_timeout(2000)
    check(pg.evaluate(pos) == first, 'and nothing has moved two seconds later')
    check(set(first) == set(LAYOUT), 'layout.json has a place for every mark and nothing else')

    # no two names sit on each other at their normal size
    clash = pg.evaluate('__map.clashes()')
    check(not clash, f'no two marks or names overlap in the fixed layout ({clash[:4]})')
    check(pg.evaluate('DATA.nodes.every(n => n.lw > 20)'), 'name widths are measured (not zero)')

    # the map is the page
    box = pg.evaluate("(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.top, r.height, document.documentElement.scrollHeight, innerHeight]; })()")
    check(box[0] < 150 and box[1] > 720, f'the canvas starts {box[0]:.0f}px from the top and is {box[1]:.0f}px tall at 1440×900')
    check(box[2] <= box[3], 'the page itself does not scroll')
    check(pg.locator('#popHelp').is_hidden() and 'Every learning goal' in pg.locator('#popHelp').text_content(), 'the explanation is behind the "?" button, not on the page')
    pg.click('#btnHelp')
    check(pg.locator('#popHelp').is_visible() and pg.locator('#stuKey').is_visible() and pg.locator('#meKey').is_hidden(), '"?" opens it; the student-station key is there, the personal key is not')
    pg.keyboard.press('Escape')
    check(pg.locator('#popHelp').is_hidden(), 'Escape closes it')
    check('Resource slot' not in pg.content(), 'no "Resource slot" text anywhere on the page')
    pg.screenshot(path=str(SHOTS / 'a1-overview.png'))

    # names appear when you zoom in
    far = pg.evaluate("({far: __map.far(), shown: [...document.querySelectorAll('.node text.lbl')].filter(t => getComputedStyle(t).display !== 'none').length})")
    check(far['far'] and far['shown'] == 0, 'at the overview no goal name is drawn')

    # units: territories and chips
    terr = pg.evaluate("[...document.querySelectorAll('.terr-blob')].map(p => (p.getAttribute('d') || '').length)")
    check(len(terr) == 10 and all(x > 20 for x in terr), 'ten territories, one behind each unit')
    check(pg.locator('.uchip').count() == 10, 'ten unit chips')
    check(pg.evaluate("document.querySelectorAll('#graph text').length - document.querySelectorAll('.node text, .trailnum text, .badge-link text, .edge text').length") == 0, 'no unit name is written on the map')
    pg.hover('.uchip[data-u="5"]')
    check(pg.evaluate("document.querySelectorAll('.terr-blob.hl').length") == 1, 'hovering a chip lights its territory')
    pg.mouse.move(5, 5)
    pg.click('.uchip[data-u="3"]')
    pg.wait_for_timeout(800)
    st = pg.evaluate("({far: __map.far(), on: [...document.querySelectorAll('.uchip.on')].map(b => b.dataset.u), dim: document.querySelectorAll('.node.dim').length, hash: location.hash, px: +(10.5 * __map.scale()).toFixed(1)})")
    check(st['on'] == ['3'] and st['hash'] == '#unit=3' and st['dim'] == 73 - 10, 'a chip flies to its unit and dims the rest (U3: 8 goals and 2 stations)')
    check(not st['far'] and st['px'] >= 11, f"there the names are drawn, at {st['px']} px")
    pg.screenshot(path=str(SHOTS / 'a2-unit.png'))
    pg.click('.uchip[data-u="3"]')
    pg.wait_for_timeout(700)
    check(pg.evaluate("document.querySelectorAll('.node.dim').length") == 0 and pg.evaluate('location.hash') == '', 'pressing it again returns to the whole map')

    # bridges: off when the page opens, shown for the goal you select, all of them on demand
    check(pg.evaluate(VIS, 'cross') == 0 and pg.evaluate(VIS, 'unit') == 60, 'no bridge is drawn when the map opens; all 60 in-unit links are')
    check(pg.locator('#btnCross').get_attribute('aria-pressed') == 'false', 'the Bridges button starts unpressed')
    pg.click('#btnCross')
    check(pg.evaluate(VIS, 'cross') == 28 and pg.locator('#btnCross').inner_text() == 'Bridges: on', 'the button shows all 28')
    pg.click('#btnCross')
    check(pg.evaluate(VIS, 'cross') == 0, 'and hides them again')

    pg.evaluate("[...document.querySelectorAll('.node')].find(g => g.__data__.id === 'U3.A1').dispatchEvent(new MouseEvent('click', {bubbles: true}))")
    pg.wait_for_timeout(800)
    body = pg.evaluate(PANEL)
    check(pg.locator('#panel').is_visible() and 'One letter from disaster' in body and GOALS['U3.A1'][0] in body, 'a click on a goal opens its panel with the goal text')
    check(pg.evaluate(VIS, 'cross') == 1, 'and draws that goal’s own bridge (U3.A1 has one)')
    check(pg.evaluate('location.hash') == '#U3.A1', 'the address carries the goal: #U3.A1')
    check(not pg.evaluate('__map.far()'), 'picked from the overview, the map flies in so the names can be read')
    check('HOW TO SHOW IT' in body and GOALS['U3.A1'][1] in body and 'Build the Protein' in body, 'how to show it: the Evidence line and the trainer')
    check('BUILDS ON' in body and 'Read, copy, build' in body and 'Typos, fixes and bookmarks' in body, '"Builds on" lists what comes first')
    check('LEADS TO' in body and 'An arms race in your blood' in body and 'BRIDGE' in body, '"Leads to" lists what follows, the bridge marked as one')
    check('GAG to GTG: the typo behind the whole sickle story.' in body, 'each with its reason sentence')
    pg.screenshot(path=str(SHOTS / 'a3-goal.png'))
    pg.click('#panelBody .conn[data-go="U6.K2"]')
    pg.wait_for_timeout(700)
    check(pg.evaluate('__map.S.sel.id') == 'U6.K2' and pg.evaluate('location.hash') == '#U6.K2', 'a row in the list jumps to that goal')
    body = pg.evaluate(PANEL)
    check('MATERIALS' in body and 'Inner Space: Malaria' in body, 'slides and readings are listed as Materials')
    pg.click('#panelClose')
    check(pg.locator('#panel').is_hidden() and pg.evaluate('location.hash') == '', 'closing the panel clears the address')

    # every goal: text and evidence word for word, as in the goals table
    bad = []
    for code, (text, evidence) in GOALS.items():
        pg.evaluate("id => __map.select('node', id)", code)
        b = pg.evaluate(PANEL)
        if text not in b or evidence not in b:
            bad.append(code)
    check(len(GOALS) == 68 and not bad, f'all 68 goals show their text and their Evidence line word for word ({bad[:5]})')
    one_way = pg.evaluate("DATA.nodes.filter(n => n.strand !== 'S').every(n => n.ways.length >= 1 && n.ways[0].id === 'e' && n.ways[0].title === n.evidence)")
    check(one_way, 'the first way of every goal is its Evidence line')
    check(pg.evaluate("document.querySelectorAll('#panelBody .wact').length") == 0, 'a visitor without a personal link gets no hand-in controls')

    # student stations keep their panel
    for sid in pg.evaluate("DATA.nodes.filter(n => n.strand === 'S').map(n => n.id)"):
        pg.evaluate("id => __map.select('node', id)", sid)
        txt = pg.evaluate(PANEL)
        sheet = pg.evaluate('id => DATA.nodes.find(n => n.id === id).sheet', sid)
        ok = ('STUDENT WORK' in txt and sheet['trail']['name'] in txt and sheet['station']['what'] in txt
              and sheet['station']['module'] in txt and 'nothing has been corrected' in txt
              and pg.locator('#panelBody a.lnk').count() == 1 and 'BUILDS ON' in txt)
        check(ok, f'{sid}: the station panel carries the trail, the station row, the trainer link and the goal it hangs from')
    pg.evaluate("__map.select(null)")

    # search
    pg.fill('#q', 'osmo')
    pg.wait_for_timeout(250)
    res = pg.evaluate("[...document.querySelectorAll('#qres .qr')].map(b => b.dataset.go)")
    check(res == ['U2.A2', 'U2.K2'], f'"osmo" finds the two osmosis goals by formal name and goal text ({res})')
    check(pg.evaluate("document.querySelectorAll('.node.lit').length") == 2 and pg.evaluate("document.querySelectorAll('.node.dim').length") == 71, 'and lights them on the map')
    pg.keyboard.press('Enter')
    pg.wait_for_timeout(700)
    check(pg.evaluate('__map.S.sel.id') == 'U2.A2' and pg.input_value('#q') == '', 'Enter opens the first one and clears the field')
    pg.fill('#q', 'u10.c1')
    pg.wait_for_timeout(200)
    check(pg.evaluate("[...document.querySelectorAll('#qres .qr')].map(b => b.dataset.go)") == ['U10.C1'], 'a code finds its goal')
    pg.fill('#q', 'crispr')
    pg.wait_for_timeout(200)
    check(len(pg.evaluate("[...document.querySelectorAll('#qres .qr')].map(b => b.dataset.go)")) >= 5, 'student stations are found too')
    pg.fill('#q', 'zzzz')
    pg.wait_for_timeout(200)
    check('No goal matches' in pg.locator('#qres').inner_text(), 'nothing found is said in words')
    pg.fill('#q', '')
    pg.evaluate("__map.select(null)")

    # trails: a walk
    pg.click('#btnTrails')
    check(pg.locator('#popTrails .trow').count() == 7 and 'One letter, one parasite, one equation' in pg.locator('#popTrails').inner_text(), 'the Trails list names all seven, each with its story line')
    pg.click('#popTrails [data-trail="sickle"]')
    pg.wait_for_timeout(800)
    tb = pg.locator('#trailbar')
    check(tb.is_visible() and 'The Sickle Trail' in tb.inner_text() and 'One letter, one parasite, one equation' in tb.inner_text() and '5 stops' in tb.inner_text(),
          'choosing a trail shows its name and story on the page')
    check(pg.locator('path.trailpath').count() == 1 and pg.locator('.trailnum').count() == 5 and pg.evaluate("document.querySelectorAll('.node.dim').length") == 68, 'its five stops are numbered and the rest is dimmed')
    check(pg.evaluate('location.hash') == '#trail=sickle', 'the address carries the trail')
    over = pg.evaluate("""() => { const r = [...document.querySelectorAll('.node.lit text.lbl')].map(t => t.getBoundingClientRect()); let n = 0;
      for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++)
        if (r[i].left < r[j].right && r[i].right > r[j].left && r[i].top < r[j].bottom && r[i].bottom > r[j].top) n++; return n; }""")
    check(over == 0, 'the names of the stops do not sit on each other')
    pg.screenshot(path=str(SHOTS / 'a4-trail.png'))
    pg.click('#tbNext')
    pg.wait_for_timeout(300)
    pg.click('#tbNext')
    pg.wait_for_timeout(800)
    check('Stop 2 of 5 · One letter from disaster' in tb.inner_text() and pg.evaluate('__map.S.sel.id') == 'U3.A1' and pg.evaluate('location.hash') == '#trail=sickle&stop=2',
          'Next walks to stop 2 and opens it')
    cur = pg.evaluate("""() => { const g = [...document.querySelectorAll('.node')].find(g => g.__data__.id === 'U3.A1').getBoundingClientRect(),
      b = document.getElementById('trailbar').getBoundingClientRect(), p = document.getElementById('panel').getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect();
      const cx = g.left + g.width / 2, cy = g.top + g.height / 2;
      return cx > s.left && cx < p.left && cy > s.top && cy < s.bottom && !(cx < b.right && cy < b.bottom); }""")
    check(cur, 'the stop is in view: not under the trail bar and not under the panel')
    pg.click('#tbPrev')
    pg.wait_for_timeout(500)
    check('Stop 1 of 5' in tb.inner_text(), 'Back goes back')
    pg.keyboard.press('ArrowRight')
    pg.wait_for_timeout(500)
    check('Stop 2 of 5' in tb.inner_text(), 'the arrow keys walk the trail too')
    pg.click('#tbEnd')
    check(tb.is_hidden() and pg.locator('path.trailpath').count() == 0, '× leaves the trail')
    pg.evaluate("__map.select(null)")
    check(not pg.calls, f'a visitor without a personal link makes no call to the progress server ({len(pg.calls)})')
    check(not pg.errors, f'no console errors ({pg.errors[:2]})')
    pg.close()

    # the address opens the right thing
    pg = open_page(br, PAGE + '#U6.K2')
    check(pg.evaluate('__map.S.sel && __map.S.sel.id') == 'U6.K2' and pg.locator('#panel').is_visible(), '…#U6.K2 opens that goal')
    pg.close()
    pg = open_page(br, PAGE + '#trail=code&stop=3')
    check('Stop 3 of 5' in pg.locator('#trailbar').inner_text() and pg.evaluate('__map.S.sel.id') == 'U3.K2', '…#trail=code&stop=3 opens the trail at its third stop')
    pg.close()
    pg = open_page(br, PAGE + '#unit=10')
    check(pg.evaluate("[...document.querySelectorAll('.uchip.on')].map(b => b.dataset.u)") == ['10'], '…#unit=10 opens that unit')
    pg.evaluate("location.hash = '#U1.K1'")
    pg.wait_for_timeout(700)
    check(pg.evaluate('__map.S.sel && __map.S.sel.id') == 'U1.K1', 'a link to another goal clicked on the page is followed')
    pg.close()
    pg = open_page(br, PAGE + '#U99.K9')
    check(pg.evaluate('__map.S.sel') is None and not pg.errors, 'an unknown code in the address does nothing')
    pg.close()

    # laptop and phone
    pg = open_page(br, w=1024, h=768)
    box = pg.evaluate("(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.top, r.height]; })()")
    check(box[0] < 160 and box[1] > 590, f'at 1024×768 the canvas starts {box[0]:.0f}px down and is {box[1]:.0f}px tall (it used to start at 417 and show 351)')
    pg.close()
    ph = open_page(br, w=390, h=844, device_scale_factor=2, is_mobile=True, has_touch=True)
    box = ph.evaluate("(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.top, r.height, document.documentElement.scrollWidth - document.documentElement.clientWidth]; })()")
    check(box[0] < 180 and box[1] > 600, f'on a phone the canvas starts {box[0]:.0f}px down (it used to start on the second screen)')
    check(box[2] <= 0, 'no sideways scroll on a phone')
    ph.tap('.uchip[data-u="6"]')
    ph.wait_for_timeout(800)
    names = ph.evaluate("[...document.querySelectorAll('.node.lit text.lbl')].map(t => [getComputedStyle(t).display, t.getBoundingClientRect().height])")
    check(len(names) == 9 and all(d != 'none' and h >= 11 for d, h in names), 'a chip tap flies to the unit and draws its names at a readable size')
    ph.evaluate("__map.select('node', 'U6.K2', true)")
    ph.wait_for_timeout(800)
    sheet = ph.evaluate("""(() => { const p = document.getElementById('panel').getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(),
      g = [...document.querySelectorAll('.node')].find(g => g.__data__.id === 'U6.K2').getBoundingClientRect();
      return [p.top > s.top + s.height * .35, g.bottom < p.top, document.documentElement.scrollWidth - document.documentElement.clientWidth]; })()""")
    check(sheet[0] and sheet[1] and sheet[2] <= 0, 'the panel is a bottom sheet and the selected goal stays visible above it')
    ph.screenshot(path=str(SHOTS / 'a5-phone.png'))
    check(not ph.errors, f'no console errors on the phone ({ph.errors[:2]})')
    ph.close()

    # =========================== B. the personal layer ===========================
    node = subprocess.Popen(['node', str(REPO / 'tools/progress/mock_server.js'), str(PORT)], stdout=subprocess.PIPE, text=True)
    try:
        assert 'listening' in node.stdout.readline()
        # Ada passed a trainer earlier (a trainer page reports with name + code, as before)
        server('/?name=Ada&code=7342&action=mark&type=trainer&id=buildtheprotein')

        pg = open_page(br, PAGE + '#me=adak-eyad-akey', backend='mock')
        pg.wait_for_function("__map.ME.state() === 'on'")
        check(pg.locator('#btnMe').is_visible() and pg.locator('#btnMe').inner_text() == '👤 Ada', 'a personal link signs the student in: the button shows her name')
        check('ADAKEY' not in pg.evaluate('location.href').upper(), 'the key is taken out of the address at once')
        ls = pg.evaluate("[localStorage.getItem('meridian-me'), localStorage.getItem('meridian-kid')]")
        check(json.loads(ls[0]) == {'key': 'ADAKEYADAKEY'} and json.loads(ls[1]) == {'name': 'Ada', 'code': 7342} or json.loads(ls[1]) == {'name': 'Ada', 'code': '7342'},
              'the key is kept on this device, and name + code are set for the trainers')
        check('Signed in as Ada' in pg.locator('#toast').inner_text(), 'she is told she is signed in')
        rings = pg.evaluate("[...document.querySelectorAll('.node.st-done')].map(g => g.__data__.id).sort()")
        check(rings == ['U3.A1', 'U3.K1'], f'the trainer she passed shows as a done ring on both of its goals ({rings})')
        pg.evaluate("__map.select('node', 'U3.K1')")
        body = pg.evaluate(PANEL)
        check(re.search(r'Done · \d{1,2} [A-Z][a-z]{2}', body) is not None and pg.locator('#panelBody .way.st-done').count() == 1, 'the panel says "Done" with the date on that trainer, and on nothing else')
        check(pg.locator('#panelBody .wact').count() == 0, 'no hand-in control on a goal that has only teacher and trainer checks')

        # hand in an assignment
        pg.evaluate("__map.select('node', 'U6.A2')")
        check(pg.locator('#panelBody .way[data-task="a:family-genealogical-chart"] .go').count() == 1, 'the assignment on U6.A2 can be handed in')
        pg.fill('#panelBody .way[data-task="a:family-genealogical-chart"] input', 'not a link')
        pg.click('#panelBody .way[data-task="a:family-genealogical-chart"] .go')
        check('A link starts with https://' in pg.locator('#panelBody .werr').inner_text(), 'a bad link is caught before anything is sent')
        pg.fill('#panelBody .way[data-task="a:family-genealogical-chart"] input', 'https://docs.google.com/document/d/abc/edit')
        pg.click('#panelBody .way[data-task="a:family-genealogical-chart"] .go')
        pg.wait_for_function("document.querySelector('#panelBody .way[data-task=\"a:family-genealogical-chart\"].st-done') !== null")
        rows = json.loads(server('/__rows?name=Checks'))
        head = rows[0]
        mine = [r for r in rows[1:] if r[head.index('Goal')] == 'U6.A2']
        check(len(mine) == 1 and mine[0][head.index('Status')] == 'done' and mine[0][head.index('By')] == 'student'
              and mine[0][head.index('Handed in')] == 'https://docs.google.com/document/d/abc/edit', 'the teacher’s Checks sheet has the row: done, by the student, with her link')
        done = json.loads(server('/__rows?name=' + urllib.parse.quote('Completed 15–18')))
        cell = next(r for r in done if r[0] == 'U6.A2')[done[0].index('Ada')]
        check(cell.startswith('✓ artefact: Family genealogical chart · '), f'"Completed 15–18" shows it in her column: "{cell}"')
        check(pg.evaluate("[...document.querySelectorAll('.node.st-done')].map(g => g.__data__.id).sort()") == ['U3.A1', 'U3.K1', 'U6.A2'], 'the goal gets its ring')
        check('Your work:' in pg.evaluate(PANEL), 'her link is shown back to her')
        pg.screenshot(path=str(SHOTS / 'b1-handed-in.png'))
        pg.click('#panelBody .undo')
        pg.wait_for_function("document.querySelector('#panelBody .way.st-done') === null")
        check(len(json.loads(server('/__rows?name=Checks'))) == len(rows) - 1, 'Undo takes the row out again')

        # the teacher gives her a task of her own, then checks it
        row = ['', 'Ada', '', 'U2.A2', 'artefact', 'Home version: photo of the set-up and your graph', '', '', 'https://classroom.google.com/c/xyz', '', '', '', '']
        server('/__append?sheet=Checks&row=' + urllib.parse.quote(json.dumps(row)))
        pg.evaluate("__map.ME.use('ADAKEYADAKEY')")          # what a reload of the map does
        pg.wait_for_function("document.querySelector('.node.st-planned') !== null")
        check(pg.evaluate("[...document.querySelectorAll('.node.st-planned')].map(g => g.__data__.id)") == ['U2.A2'], 'a task the teacher planned for her puts a dashed ring on its goal')
        pg.evaluate("__map.select('node', 'U2.A2')")
        body = pg.evaluate(PANEL)
        check('YOUR CHECK' in body and 'Home version: photo of the set-up and your graph' in body and 'Planned for you' in body and 'OTHER WAYS TO SHOW IT' in body,
              'the panel puts her own task first, as "Your check", above the usual way')
        check(pg.locator('#panelBody .way.mine a[href="https://classroom.google.com/c/xyz"]').count() == 1, 'with the teacher’s link to the task')
        pg.click('#btnMe')
        me = pg.locator('#popMe').inner_text()
        check('Ada' in me and 'TO DO' in me and "Find the potato's secret number" in me and 'Planned for you' in me and 'One letter from disaster' in me, '"My checks" lists what is to do and what is done')
        pg.screenshot(path=str(SHOTS / 'b2-my-checks.png'))
        pg.click('#popMe .mrow[data-go="U3.A1"]')
        pg.wait_for_timeout(600)
        check(pg.evaluate('__map.S.sel.id') == 'U3.A1' and pg.locator('#popMe').is_hidden(), 'a row there jumps to its goal')
        pg.evaluate("__map.select('node', 'U2.A2')")
        pg.click('#panelBody .way.mine .go')
        pg.wait_for_function("document.querySelector('#panelBody .way.mine.st-done') !== null")
        rows = json.loads(server('/__rows?name=Checks'))
        at = next(i for i, r in enumerate(rows) if r[head.index('Goal')] == 'U2.A2') + 1
        server(f"/__set?sheet=Checks&r={at}&c={head.index('Status') + 1}&v=checked")
        server(f"/__set?sheet=Checks&r={at}&c={head.index('Score') + 1}&v=7")
        server(f"/__set?sheet=Checks&r={at}&c={head.index('Note') + 1}&v=" + urllib.parse.quote('Clear graph. Name the sources of error.'))
        pg.evaluate("__map.ME.use('ADAKEYADAKEY')")
        pg.wait_for_function("document.querySelector('.node.st-checked') !== null")
        pg.evaluate("__map.select('node', 'U2.A2')")
        body = pg.evaluate(PANEL)
        check('Checked · ' in body and '7 of 10 · Doing well' in body and "TEACHER'S NOTE" in body and 'Clear graph. Name the sources of error.' in body,
              'once the teacher marks it checked, she sees: Checked, the score with its band, and the note')
        check(pg.locator('#panelBody .way.mine .go').count() == 0 and pg.locator('#panelBody .way.mine .undo').count() == 0, 'and can no longer change it')
        pg.click('#btnHelp')
        check(pg.locator('#meKey').is_visible(), 'the "?" now explains the rings')
        pg.keyboard.press('Escape')
        pg.screenshot(path=str(SHOTS / 'b3-checked.png'))

        # sign out
        pg.click('#btnMe')
        pg.click('#meOut')
        check(pg.locator('#btnMe').is_hidden() and pg.evaluate("localStorage.getItem('meridian-me') === null && localStorage.getItem('meridian-kid') === null")
              and pg.evaluate("document.querySelectorAll('.node.st-done, .node.st-checked, .node.st-planned').length") == 0, 'Sign out removes the key, the name and every ring from this device')
        check(not pg.errors, f'no console errors with the personal layer ({pg.errors[:2]})')
        pg.close()

        # the key stays on the device: the next visit needs no link
        ctx = br.new_context(viewport={'width': 1280, 'height': 800})
        pg = ctx.new_page()
        pg.route('https://script.google.com/**', lambda r: r.fulfill(status=200, content_type='application/json',
                 body=server('/?' + r.request.url.split('?', 1)[1])))
        pg.goto(PAGE + '#me=BRSKEYBRSKEY&U3.K1')
        pg.wait_for_function("window.__map && __map.ME.state() === 'on'")
        check(pg.evaluate('location.hash') == '#U3.K1' and pg.evaluate('__map.S.sel.id') == 'U3.K1', 'a link with a key and a goal opens the goal and drops the key')
        pg.goto(PAGE)
        pg.wait_for_function("window.__map && __map.ME.state() === 'on'")
        check(pg.locator('#btnMe').inner_text() == '👤 Boris' and 'Signed in' not in pg.locator('#toast').text_content(), 'on the next visit he is still signed in, without a link and without a greeting')
        check('Zoom in' in pg.locator('#toast').text_content(), 'a first plain visit on a device says once where the names are')
        pg.goto(PAGE)
        pg.wait_for_function("window.__map && __map.ME.state() === 'on'")
        check(pg.locator('#toast').is_hidden(), 'and does not say it again')
        ctx.close()

        # a wrong key
        pg = open_page(br, PAGE + '#me=WRONGWRONGWRONG', backend='mock')
        pg.wait_for_function("document.getElementById('toast').textContent.includes('not valid')")
        check(pg.locator('#btnMe').is_hidden() and pg.evaluate("localStorage.getItem('meridian-me')") is None, 'a key the sheet does not know is refused and forgotten')
        pg.close()
    finally:
        node.terminate()

    # the script behind the map is still version 1 (until the teacher updates it)
    pg = open_page(br, PAGE + '#me=ADAKEYADAKEY')
    pg.wait_for_function("__map.ME.state() === 'old'")
    check('not switched on yet' in pg.locator('#toast').inner_text() and pg.evaluate("localStorage.getItem('meridian-me')") is not None,
          'with the old script the map says personal checks are not switched on yet, and keeps the key for later')
    check(pg.evaluate("document.querySelectorAll('.node.st-done').length") == 0 and not pg.errors, 'and the map itself works as for any visitor')
    pg.evaluate("__map.select('node', 'U6.A2')")
    check(pg.locator('#panelBody .wact').count() == 0, 'no hand-in control is offered that could not be saved')
    pg.close()

    # the progress server does not answer at all
    pg = open_page(br, PAGE + '#me=ADAKEYADAKEY', backend='down')
    pg.wait_for_function("__map.ME.state() === 'down'", timeout=20000)
    check('does not answer' in pg.locator('#toast').inner_text() and pg.evaluate("localStorage.getItem('meridian-me')") is not None, 'with no server at all the map says so and still works')
    pg.close()

    br.close()

print('\nFAILURES:', len(fails))
for f in fails:
    print(' -', f)
print('pictures in', SHOTS)
sys.exit(1 if fails else 0)
