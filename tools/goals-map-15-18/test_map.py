#!/usr/bin/env python3
"""Checks on the Science Map 15-18 page (its own template since 17 Dec 2026).

    python3 tools/goals-map-15-18/test_map.py

Part A opens the built page as any visitor does, first with the progress script as it
is in the sheet today (version 1, which has no class view), then with a class view to
draw. It also walks the layer of Nobel Prizes in Chemistry: 118 marks in one colour
of their own, on shelves beside the units, each with its video and lectures; and the layer of
videos and courses from the doc on classes of substances: 59 of them on goals and on whole units,
each marked Simpler or Deeper. Part B gives the page a personal link and lets it talk to the real progress
script, Code.gs, run locally by Node behind a stand-in for Google's services
(tools/progress/mock_server.js): nothing leaves this machine and no Google account is
involved.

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
PRIZES = json.loads((HERE / 'nobel-prizes.json').read_text(encoding='utf-8'))
ANSWERS = json.loads((HERE / 'student-answers.json').read_text(encoding='utf-8'))     # sheets of answered questions: one station each
PRIZE_ID = {p['year']: f"U{p['unit']}.N{p['year']}" for p in PRIZES}
VIDEOS = json.loads((HERE / 'videos.json').read_text(encoding='utf-8'))
LEVEL = {'start': 'Simpler', 'deep': 'Deeper'}
PREFIX = 'Nobel Prize for the Idea How To'
N_STATIONS = 5 + len(ANSWERS)                   # five stations of a trail, and one for each sheet of answers
# sheets whose answers are not shown on the map: the card names the trainer, where they are kept (ANSWERS_IN_TRAINER in build.py)
IN_TRAINER = set(re.search(r'^ANSWERS_IN_TRAINER = \{([^}]*)\}', (HERE / 'build.py').read_text(encoding='utf-8'), re.M).group(1).replace("'", '').replace(' ', '').split(',')) - {''}
N_ALL = 68 + N_STATIONS + len(PRIZES)           # goals, student stations, Nobel Prizes
IN_UNIT = lambda u: sum(1 for p in PRIZES if p['unit'] == u)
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
HAS = "c => [...document.querySelectorAll('.node.' + c)].map(g => g.__data__.id).sort()"
# the names of the lit goals: [how many, cut by the edge of the canvas, pairs lying on each other, the smallest height in px]
NAMES = """() => { const s = document.getElementById('stage').getBoundingClientRect();
  const r = [...document.querySelectorAll('.node.lit text.lbl')].filter(t => getComputedStyle(t).display !== 'none').map(t => t.getBoundingClientRect());
  let cut = 0, over = 0;
  r.forEach(q => { if (q.left < s.left - 1 || q.right > s.right + 1 || q.top < s.top - 1 || q.bottom > s.bottom + 1) cut++; });
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++)
    if (r[i].left < r[j].right - 1 && r[i].right > r[j].left + 1 && r[i].top < r[j].bottom - 1 && r[i].bottom > r[j].top + 1) over++;
  return [r.length, cut, over, Math.min(...r.map(q => q.height))]; }"""


def open_page(br, url=PAGE, w=1440, h=900, backend=None, **kw):
    """backend: None = any call to the progress server is counted and answered as the old script would;
    a dict = the class view to answer with (anything else is answered as "not signed in")."""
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
        elif isinstance(backend, dict):
            r.fulfill(status=200, content_type='application/json',
                      body=json.dumps(backend) if 'action=class' in q else '{"ok":false,"error":"auth","v":2}')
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


DONE = urllib.parse.quote('Completed 15–18')


def teach(goal, word):
    """The teacher writes a word in the Taught? column of "Completed 15–18" (the sheet then runs onEdit)."""
    rows = json.loads(server('/__rows?name=' + DONE))
    r = next(i for i, row in enumerate(rows) if row[0] == goal) + 1
    server(f"/__set?sheet={DONE}&r={r}&c={rows[0].index('Taught?') + 1}&v={urllib.parse.quote(word)}")


with sync_playwright() as p:
    br = p.chromium.launch()

    # =========================== A. the map for any visitor ===========================
    pg = open_page(br)
    n_nodes = pg.evaluate('DATA.nodes.length')
    check(len(PRIZES) == 118 and N_STATIONS == 7 and n_nodes == N_ALL == 193 and pg.locator('.node').count() == 193,
          f'193 marks on the map: 68 goals, 7 student stations and 118 Nobel Prizes ({n_nodes})')
    check(pg.locator('#counts').text_content() == '68 goals · 83 links · 7 student stations · 118 Nobel Prizes · 59 videos and courses',
          'the count line keeps the curriculum numbers and counts the prizes and the videos apart from the goals')

    # nothing moves: every node sits where layout.json says, at once and two seconds later
    pos = "() => Object.fromEntries([...document.querySelectorAll('.node')].map(g => [g.__data__.id, g.getAttribute('transform')]))"
    first = pg.evaluate(pos)
    check(all(first[k] == f'translate({v[0]},{v[1]})'.replace('.0,', ',').replace('.0)', ')') or
              [float(x) for x in re.findall(r'-?[\d.]+', first[k])] == [float(v[0]), float(v[1])] for k, v in LAYOUT.items()),
          'every mark sits exactly where layout.json puts it')
    pg.wait_for_timeout(2000)
    check(pg.evaluate(pos) == first, 'and nothing has moved two seconds later')
    check(set(first) == set(LAYOUT) | set(PRIZE_ID.values()) and not set(LAYOUT) & set(PRIZE_ID.values()),
          'layout.json has a place for every goal and station and nothing else; the prizes are not in it')
    # the prizes stand on shelves: a grid beside each unit, filled in order of years, left to right and top to bottom
    shelf = pg.evaluate("DATA.nodes.filter(n => n.strand === 'N').map(n => [n.unit, n.year, n.x, n.y])")
    grid_ok = len(shelf) == 118 and all(first[PRIZE_ID[y]] == f'translate({x},{yy})' for u, y, x, yy in shelf)
    for u in {r[0] for r in shelf}:
        mine = sorted(r for r in shelf if r[0] == u)
        xs, ys = sorted({r[2] for r in mine}), sorted({r[3] for r in mine})
        grid_ok = grid_ok and all(b - a == 150 for a, b in zip(xs, xs[1:])) and all(b - a == 54 for a, b in zip(ys, ys[1:])) \
            and [(r[3], r[2]) for r in mine] == sorted((r[3], r[2]) for r in mine) and len({(r[2], r[3]) for r in mine}) == len(mine)
    check(grid_ok, 'every prize sits in its own cell of its unit’s shelf, columns 150 apart and rows 54 apart, in order of years')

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
    check(pg.locator('#nobKey').is_visible() and 'Nobel Prize in Chemistry' in pg.locator('#nobKey').inner_text(), 'and it explains the pill of a Nobel Prize')
    pg.keyboard.press('Escape')
    check(pg.locator('#popHelp').is_hidden(), 'Escape closes it')
    check('Resource slot' not in pg.content(), 'no "Resource slot" text anywhere on the page')
    pg.screenshot(path=str(SHOTS / 'a1-overview.png'))

    # names appear when you zoom in
    far = pg.evaluate("({far: __map.far(), shown: [...document.querySelectorAll('.node text.lbl')].filter(t => getComputedStyle(t).display !== 'none').length})")
    check(far['far'] and far['shown'] == 0, 'at the overview no goal name is drawn')
    check(pg.evaluate("[...document.querySelectorAll('.node text.pre')].filter(t => getComputedStyle(t).display !== 'none').length") == 0
          and pg.evaluate("[...document.querySelectorAll('.node text.yr')].filter(t => getComputedStyle(t).display !== 'none').length") == 118,
          'nor the name of any prize: a prize shows as a pill with its year')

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
    check(st['on'] == ['3'] and st['hash'] == '#unit=3' and st['dim'] == N_ALL - 10 - IN_UNIT(3) and IN_UNIT(3) == 10,
          'a chip flies to its unit and dims the rest (U3: 8 goals, 2 stations and its 10 Nobel Prizes stay lit)')
    seen = pg.evaluate("""(() => { const s = document.getElementById('stage').getBoundingClientRect();
      return [...document.querySelectorAll('.node.lit')].filter(g => { const r = g.querySelector('.shape').getBoundingClientRect();
        return r.left > s.left && r.right < s.right && r.top > s.top && r.bottom < s.bottom; }).length; })()""")
    check(seen == 20, f'on a laptop the unit and its shelf of prizes are in view together ({seen} of 20 marks)')
    check(not st['far'] and st['px'] >= 11, f"there the names are drawn, at {st['px']} px")
    pg.screenshot(path=str(SHOTS / 'a2-unit.png'))
    pg.click('.uchip[data-u="3"]')
    pg.wait_for_timeout(700)
    check(pg.evaluate("document.querySelectorAll('.node.dim').length") == 0 and pg.evaluate('location.hash') == '', 'pressing it again returns to the whole map')

    # bridges: off when the page opens, shown for the goal you select, all of them on demand
    check(pg.evaluate(VIS, 'cross') == 0 and pg.evaluate(VIS, 'unit') == 55 + N_STATIONS == 62, 'no bridge is drawn when the map opens; all 62 in-unit links are (55 between goals, 7 to student stations)')
    check(pg.evaluate(VIS, 'nobel') == 0 and pg.evaluate("document.querySelectorAll('g.edge.nobel').length") == 118,
          'the 118 links between a goal and its prize are not drawn until one of the two is picked')
    check(pg.locator('#btnCross').get_attribute('aria-pressed') == 'false', 'the Bridges button starts unpressed')
    pg.click('#btnCross')
    check(pg.evaluate(VIS, 'cross') == 28 and pg.locator('#btnCross').inner_text() == 'Bridges: on', 'the button shows all 28')
    pg.click('#btnCross')
    check(pg.evaluate(VIS, 'cross') == 0 and pg.evaluate(VIS, 'nobel') == 0, 'and hides them again; the Bridges button never draws a link to a prize')

    pg.evaluate("[...document.querySelectorAll('.node')].find(g => g.__data__.id === 'U3.A1').dispatchEvent(new MouseEvent('click', {bubbles: true}))")
    pg.wait_for_timeout(800)
    body = pg.evaluate(PANEL)
    check(pg.locator('#panel').is_visible() and 'One letter from disaster' in body and GOALS['U3.A1'][0] in body, 'a click on a goal opens its panel with the goal text')
    check(pg.evaluate(VIS, 'cross') == 1, 'and draws that goal’s own bridge (U3.A1 has one)')
    check(pg.evaluate('location.hash') == '#one-letter-from-disaster', 'the address carries the goal by its name: #one-letter-from-disaster')
    check(not pg.evaluate('__map.far()'), 'picked from the overview, the map flies in so the names can be read')
    check('HOW TO SHOW IT' in body and GOALS['U3.A1'][1] in body and 'Build the Protein' in body, 'how to show it: the Evidence line and the trainer')
    check('BUILDS ON' in body and 'Read, copy, build' in body and 'Typos, fixes and bookmarks' in body, '"Builds on" lists what comes first')
    check('LEADS TO' in body and 'An arms race in your blood' in body and 'BRIDGE' in body, '"Leads to" lists what follows, the bridge marked as one')
    check('GAG to GTG: the typo behind the whole sickle story.' in body, 'each with its reason sentence')
    pg.screenshot(path=str(SHOTS / 'a3-goal.png'))
    pg.click('#panelBody .conn[data-go="U6.K2"]')
    pg.wait_for_timeout(700)
    check(pg.evaluate('__map.S.sel.id') == 'U6.K2' and pg.evaluate('location.hash') == '#an-arms-race-in-your-blood', 'a row in the list jumps to that goal')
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
    one_way = pg.evaluate("DATA.nodes.filter(n => 'KAC'.includes(n.strand)).every(n => n.ways.length >= 1 && n.ways[0].id === 'e' && n.ways[0].title === n.evidence)")
    check(one_way, 'the first way of every goal is its Evidence line')
    check(pg.evaluate("document.querySelectorAll('#panelBody .wact').length") == 0, 'a visitor without a personal link gets no hand-in controls')

    # student stations keep their panel
    for sid in pg.evaluate("DATA.nodes.filter(n => n.strand === 'S').map(n => n.id)"):
        pg.evaluate("id => __map.select('node', id)", sid)
        txt = pg.evaluate(PANEL)
        sheet = pg.evaluate('id => DATA.nodes.find(n => n.id === id).sheet', sid)
        if sheet['kind'] == 'answers':
            stored = next(a for a in ANSWERS if a['node'] == sid)
            links = [h.rsplit('/', 1)[-1] for h in pg.evaluate("[...document.querySelectorAll('#panelBody a.lnk')].filter(a => !a.closest('#stWatch')).map(a => a.getAttribute('href'))")]
            trainer = REPO / (stored['trainer'] + '.html')
            heads = pg.evaluate("[...document.querySelectorAll('#panelBody .rsec h4')].map(e => e.textContent)")
            shown = pg.evaluate("[...document.querySelectorAll('#panelBody .ans')].map(e => e.textContent)")
            asked = pg.evaluate("[...document.querySelectorAll('#panelBody .rsec p.goal')].map(e => e.textContent)")
            common = ('STUDENT WORK' in txt and f"answers to {len(stored['qa'])} questions" in txt and 'BUILDS ON' in txt
                      and pg.locator('#panelBody h3').inner_text().endswith(stored['title'])
                      and links == [stored['trainer'] + '.html'] and trainer.exists() and heads[0] == 'The trainer')
            html = (REPO / 'goals-map-15-18.html').read_text(encoding='utf-8')
            lines = [ln.strip() for x in stored['qa'] for ln in (x['q'] + '\n' + x['a']).split('\n') if len(ln.strip()) > 25]
            lines += [ln.strip() for ln in stored['intro'].split('\n') if len(ln.strip()) > 25]
            if stored['id'] in IN_TRAINER:
                # this sheet keeps its answers inside its trainer (the teacher's note of 30 December 2026): the card names the
                # trainer and the goal the station hangs from, and nothing of the sheet
                ok = (common and 'inside the trainer' in txt and 'nothing has been corrected' not in txt and shown == [] and asked == []
                      and not any(h.startswith('Question') or 'sheet begins' in h for h in heads))
                check(ok, f'{sid}: the station card names the trainer and the goal it hangs from, and shows nothing of the answers ({heads})')
                # not one answer, and no question, is anywhere in the page: neither on the card nor in its data
                leaked = [ln[:40] for ln in lines if ln in html or json.dumps(ln, ensure_ascii=False)[1:-1] in html]
                check(len(lines) >= 15 and not leaked and 'qa' not in sheet and 'intro' not in sheet,
                      f'{sid}: nothing of the sheet is on the map: none of its {len(lines)} lines is in the page ({leaked[:2]})')
                # they are where the card says they are: every question and every answer stands in the trainer's page, whole
                there = trainer.read_text(encoding='utf-8')
                inside = lambda t: json.dumps(t, ensure_ascii=False)[1:-1].replace('</', '<\\/') in there
                check(all(inside(x['q']) and inside(x['a']) for x in stored['qa']) and (not stored['intro'] or inside(stored['intro']))
                      and 'id="sheetFoot"' in there and re.search(r'^\s*light:\s*true\b', there, re.M) is not None,
                      f'{sid}: the trainer it names carries the whole sheet, and is a page that keeps it at its foot')
            else:
                # the whole sheet, word for word as it is stored, and its trainer
                ok = (common and 'nothing has been corrected' in txt
                      and shown == ([stored['intro']] if stored['intro'] else []) + [x['a'] for x in stored['qa']] and asked == [x['q'] for x in stored['qa']])
                check(ok, f'{sid}: the station panel carries the whole sheet of answers character for character, the trainer link and the goal it hangs from')
            check(('qa' in sheet) == (stored['id'] not in IN_TRAINER), f"{sid}: the page was given the answers only if this sheet shows them on the map")
            hub = pg.evaluate("id => DATA.edges.filter(e => e.t === id || e.s === id).map(e => [e.s, e.type])", sid)
            check(hub == [[stored['anchor'], 'unit']] and not any(sid in t['steps'] for t in pg.evaluate('DATA.trails')),
                  f"{sid}: it hangs from {stored['anchor']} inside its own unit, has no bridge, and stands on no trail")
            # a long sheet is folded, answer by answer, so that the panel stays a panel; a short one is shown open as before
            words = [len(x['a'].split()) for x in stored['qa']]
            folds = pg.evaluate("[...document.querySelectorAll('#panelBody .rsec details.more')].filter(d => d.querySelector('.ans')).map(d => [d.open, d.querySelector('summary').textContent])")
            if stored['id'] in IN_TRAINER:
                check(folds == [] and 'folded' not in txt, f'{sid}: with no answer on the card, nothing is folded there')
            elif sum(words) > 1200:
                check(folds == [[False, f'The answer, as handed in · {w} words'] for w in words] and 'each is folded under its question' in txt,
                      f'{sid}: its {sum(words)} words are folded, answer by answer, and each fold says how long the answer is')
                pg.click('#panelBody .rsec details.more >> nth=0')
                one = lambda t: re.sub(r'\s+', ' ', t).strip()
                check(one(stored['qa'][0]['a'])[:120] in one(pg.evaluate(PANEL)), f'{sid}: a tap opens an answer in the panel')
            else:
                check(folds == [] and 'folded' not in txt, f'{sid}: its {sum(words)} words are shown open')
            continue
        ok = ('STUDENT WORK' in txt and sheet['trail']['name'] in txt and sheet['station']['what'] in txt
              and sheet['station']['module'] in txt and 'nothing has been corrected' in txt
              and pg.evaluate("[...document.querySelectorAll('#panelBody a.lnk')].filter(a => !a.closest('#stWatch')).length") == 1 and 'BUILDS ON' in txt)
        check(ok, f'{sid}: the station panel carries the trail, the station row, the trainer link and the goal it hangs from')
    pg.evaluate("__map.select(null)")

    # ---- the Nobel Prizes in Chemistry: one colour of their own, a shelf beside each unit
    rgb = lambda h: 'rgb(%d, %d, %d)' % tuple(int(h.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4))
    nob = pg.evaluate("""(() => { const N = DATA.nodes.filter(n => n.strand === 'N'), chip = document.getElementById('nchip');
      return { ids: N.map(n => n.id), labels: N.map(n => n.label), shorts: N.map(n => n.short),
        fills: [...new Set([...document.querySelectorAll('.node.nobel .shape')].map(e => getComputedStyle(e).fill))],
        strokes: [...new Set([...document.querySelectorAll('.node.nobel .shape')].map(e => getComputedStyle(e).stroke))],
        years: [...document.querySelectorAll('.node.nobel text.yr')].map(t => +t.textContent),
        others: [...new Set([...document.querySelectorAll('.node:not(.nobel) .shape')].flatMap(e => [getComputedStyle(e).fill, getComputedStyle(e).stroke]))],
        units: Object.entries(DATA.units).map(([u, v]) => [u, v.deep, v.soft]),
        plates: [...document.querySelectorAll('.terr-plate')].map(e => [String(e.__data__.u), getComputedStyle(e).fill]),
        chip: [chip.textContent, chip.getAttribute('aria-pressed'), getComputedStyle(chip).backgroundColor, chip.previousElementSibling.dataset.u] }; })()""")
    check(sorted(nob['ids']) == sorted(PRIZE_ID.values()) and sorted(nob['years']) == sorted(PRIZE_ID) and min(PRIZE_ID) == 1901,
          'every Nobel Prize in Chemistry of the data file, from 1901 on, is one mark with its year written on it')
    check(all(l == f'{PREFIX} {x}' and 0 < len(x) <= 26 for l, x in zip(nob['labels'], nob['shorts'])) and len(set(nob['labels'])) == 118,
          'every prize is named "Nobel Prize for the Idea How To" plus its own short name, and no two names are alike')
    taken = {rgb(c) for u in nob['units'] for c in u[1:]} | set(nob['others'])
    check(len(nob['fills']) == 1 and nob['strokes'] == nob['fills'] and nob['fills'][0] not in taken and nob['chip'][2] == nob['fills'][0],
          f"all 118 are drawn in one colour, {nob['fills'][0]}, which no unit, goal or student station uses, and their chip has it too")
    check(nob['chip'][0] == '🏅 Nobel Prizes · 118' and nob['chip'][1] == 'true' and nob['chip'][3] == '10', 'after the ten unit chips stands the chip of the prizes, pressed')
    soft = {u[0]: rgb(u[2]) for u in nob['units']}
    check(sorted(nob['plates']) == sorted([str(u), soft[str(u)]] for u in {p['unit'] for p in PRIZES}) and len(nob['plates']) == 9,
          'behind each shelf lies a plate in its unit’s colour: nine units have prizes, "Thinking like a scientist" has none')
    check(all(p['goal'].startswith(f"U{p['unit']}.") for p in PRIZES) and
          pg.evaluate("DATA.edges.filter(e => e.type === 'nobel').every(e => e.a.unit === e.b.unit && 'KAC'.includes(e.a.strand) && e.b.strand === 'N' && e.reason.length > 20)"),
          'every prize hangs from one goal of its own unit, with a sentence that says why')
    check(all(re.fullmatch(r'https://www\.youtube\.com/watch\?v=[\w-]{11}', v['u']) for p in PRIZES for v in p['videos'])
          and all(re.fullmatch(rf"https://www\.nobelprize\.org/prizes/chemistry/{p['year']}/[a-z-]+/lecture/", w['lecture']) for p in PRIZES for w in p['laureates'] if w.get('lecture'))
          and all(p['page'] == f"https://www.nobelprize.org/prizes/chemistry/{p['year']}/summary/" for p in PRIZES)
          and sum(len(p['videos']) for p in PRIZES) == 119 and sum(1 for p in PRIZES for w in p['laureates'] if w.get('lecture')) == 198
          and sum(len(p['laureates']) for p in PRIZES) == 202,
          'the data file carries 119 videos on YouTube, 198 lecture pages and 118 prize pages on nobelprize.org for 202 laureates')

    # a shelf, far away: its plate names the unit, and a click comes close enough to read
    pg.click('#zFit')
    pg.wait_for_timeout(600)
    plate = pg.evaluate("(() => { const r = [...document.querySelectorAll('.terr-plate')].find(e => e.__data__.u === 9).getBoundingClientRect(); return [r.left + 14, r.top + r.height / 2]; })()")
    pg.mouse.move(*plate)
    pg.wait_for_timeout(200)
    check(pg.locator('#tip').is_visible() and pg.locator('#tip').inner_text() == 'U9 · Reactions & energy · its Nobel Prizes' and pg.evaluate("document.querySelectorAll('.terr-blob.hl').length") == 1,
          'a mouse over a shelf says whose it is and lights that unit')
    pg.mouse.click(*plate)
    pg.wait_for_timeout(800)
    near = pg.evaluate("(() => { const g = [...document.querySelectorAll('.node')].find(g => g.__data__.id === 'U9.N1967'), t = g.querySelector('text.lbl'); return [getComputedStyle(t).display, t.getBoundingClientRect().height]; })()")
    check(not pg.evaluate('__map.far()') and near[0] != 'none' and near[1] >= 11 and pg.evaluate('__map.S.sel') is None and pg.evaluate('__map.S.unit') is None,
          f'a click on a shelf seen from afar comes close enough to read it ({near[1]:.0f} px), and selects nothing')
    pg.mouse.move(5, 5)
    pg.click('#zFit')
    pg.wait_for_timeout(600)

    # a prize: its panel, its link to a goal, its name on the map
    pg.evaluate("[...document.querySelectorAll('.node')].find(g => g.__data__.id === 'U3.N1993').dispatchEvent(new MouseEvent('click', {bubbles: true}))")
    pg.wait_for_timeout(800)
    body = pg.evaluate(PANEL)
    links = pg.evaluate("[...document.querySelectorAll('#panelBody a.lnk')].map(a => [a.getAttribute('href'), a.className, a.innerText, a.target, a.rel])")
    check(pg.locator('#panel').is_visible() and f'{PREFIX} Copy DNA in a Test Tube' in body and 'NOBEL PRIZE IN CHEMISTRY 1993' in body and 'Kary B. Mullis · Michael Smith' in body,
          'a click on a prize opens its panel: the name, the year, the laureates')
    check('WATCH AND READ' in body and re.fullmatch(r'https://www\.youtube\.com/watch\?v=[\w-]{11}', links[0][0]) is not None and 'vid' in links[0][1] and 'PCR' in links[0][2] and 'AMOEBA SISTERS' in links[0][2],
          'first comes the short video, with its channel and length')
    check([l[0] for l in links[1:]] == ['https://www.nobelprize.org/prizes/chemistry/1993/mullis/lecture/', 'https://www.nobelprize.org/prizes/chemistry/1993/smith/lecture/',
                                       'https://www.nobelprize.org/prizes/chemistry/1993/summary/'] and all(l[3] == '_blank' and l[4] == 'noopener' for l in links),
          'then the Nobel lecture of each laureate and the page of the prize; every link opens in a new tab')
    check('THE GOAL IT STANDS BY' in body and 'Switches, scissors, photocopiers' in body and 'PCR is the photocopier' in body and 'HOW TO SHOW IT' not in body,
          'and the goal it stands by, with the reason; a prize is no goal, so there is nothing to show or hand in')
    check(pg.evaluate(VIS, 'nobel') == 1 and pg.evaluate('location.hash') == '#nobel-prize-for-the-idea-how-to-copy-dna-in-a-test-tube' and not pg.evaluate('__map.far()'),
          'its link to that goal is drawn, the address carries the name of the prize, and the map has flown in')
    two = pg.evaluate("""(() => { const g = document.querySelector('.node.sel'), a = g.querySelector('text.pre'), b = g.querySelector('text.lbl');
      return [a.textContent, b.textContent, getComputedStyle(a).display, a.getBoundingClientRect().top < b.getBoundingClientRect().top, b.getBoundingClientRect().height, a.getBoundingClientRect().height]; })()""")
    check(two[0] == PREFIX and two[1] == 'Copy DNA in a Test Tube' and two[2] != 'none' and two[3] and two[4] >= 11 and two[5] >= 9,
          f'on the map the name stands on two lines under the pill, first the part all prizes share, then its own ({two[5]:.0f} and {two[4]:.0f} px)')
    pg.screenshot(path=str(SHOTS / 'a9-prize.png'))
    spot = pg.evaluate("(() => { const r = [...document.querySelectorAll('.node')].find(g => g.__data__.id === 'U3.N1957').querySelector('.shape').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
    pg.mouse.move(*spot)
    pg.wait_for_timeout(200)
    check(pg.locator('#tip').is_visible() and pg.locator('#tip').inner_text() == f'{PREFIX} Link the Units of DNA · 1957', 'a mouse over a pill shows the whole name of that prize and its year')
    pg.mouse.move(5, 5)
    pg.wait_for_timeout(150)
    check(pg.locator('#tip').is_hidden(), 'and takes it away again')

    # from the prize to its goal, and from the goal to its prizes
    pg.click('#panelBody .conn[data-go="U3.K3"]')
    pg.wait_for_timeout(700)
    body = pg.evaluate(PANEL)
    rows = pg.evaluate("[...document.querySelectorAll('#panelBody .conn')].map(b => b.dataset.go).filter(id => id.includes('.N'))")
    lit = pg.evaluate(HAS, 'lit')
    check(pg.evaluate('__map.S.sel.id') == 'U3.K3' and 'NOBEL PRIZES BEHIND THIS GOAL' in body and rows == ['U3.N1980', 'U3.N1993', 'U3.N2020'],
          f'the goal lists the prizes behind it, in order of years ({rows})')
    check(pg.evaluate(VIS, 'nobel') == 3 and all(r in lit for r in rows) and 'LEADS TO' in body and body.index('LEADS TO') < body.index('NOBEL PRIZES BEHIND'),
          'on the map its three prizes are lit, each with its link; in the panel they come after what the goal leads to')
    pg.click('#panelBody .conn[data-go="U3.N2020"]')
    pg.wait_for_timeout(700)
    check(pg.evaluate('__map.S.sel.id') == 'U3.N2020' and f'{PREFIX} Edit Genes with Scissors' in pg.evaluate(PANEL), 'a row there jumps to that prize')

    # every prize: what its panel shows is what the data file says
    bad = []
    for pz in PRIZES:
        pg.evaluate("id => __map.select('node', id)", PRIZE_ID[pz['year']])
        b = pg.evaluate(PANEL)
        got = pg.evaluate("[[...document.querySelectorAll('#panelBody a.lnk')].map(a => a.getAttribute('href')), [...document.querySelectorAll('#panelBody .conn')].map(b => b.dataset.go)]")
        want = [v['u'] for v in pz['videos']] + [w['lecture'] for w in pz['laureates'] if w.get('lecture')] + [pz['page']] + [x['u'] for x in pz.get('sources', [])]
        if not (f"{PREFIX} {pz['name']}" in b and all(w['name'] in b for w in pz['laureates']) and pz['what'] in b and pz['started'] in b
                and pz['why'] in b and got == [want, [pz['goal']]]):
            bad.append(pz['year'])
    check(not bad, f'all 118 prizes show their name, laureates, both texts, video, lectures, prize page and the goal they stand by, as the data file has them ({bad[:6]})')
    pg.evaluate("__map.select('node', 'U9.N1905')")
    check('Adolf von Baeyer gave no Nobel lecture.' in pg.evaluate(PANEL) and pg.evaluate("[...document.querySelectorAll('#panelBody a.lnk')].filter(a => a.href.includes('/lecture/')).length") == 0,
          'where a laureate gave no lecture the panel says so and links none')
    pg.evaluate("__map.select(null)")

    # a unit with its shelf: both lines of every name can be read
    pg.click('.uchip[data-u="8"]')
    pg.wait_for_timeout(800)
    r = pg.evaluate("""(() => { const s = document.getElementById('stage').getBoundingClientRect(), t = [];
      document.querySelectorAll('.node.nobel.lit').forEach((g, i) => ['text.pre', 'text.lbl'].forEach(q => { const e = g.querySelector(q);
        if (getComputedStyle(e).display !== 'none') t.push([i, e.getBoundingClientRect()]); }));
      let over = 0;
      for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { const a = t[i][1], b = t[j][1];
        if (t[i][0] !== t[j][0] && a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) over++; }
      return [t.length, over, Math.min(...t.map(q => q[1].height)), t.filter(q => q[1].left > s.left && q[1].right < s.right && q[1].top > s.top && q[1].bottom < s.bottom).length]; })()""")
    check(r[0] == 72 and r[1] == 0 and r[2] >= 9 and r[3] == 72 and pg.evaluate("document.querySelectorAll('.node.dim').length") == N_ALL - 8 - 36,
          f'the chip of unit 8 shows its 36 prizes beside its goals: both lines of every name drawn, inside the canvas and clear of each other ({r})')
    pg.screenshot(path=str(SHOTS / 'a10-shelf.png'))
    pg.click('.uchip[data-u="8"]')
    pg.wait_for_timeout(700)

    # the chip hides the prizes and brings them back
    wide = pg.evaluate('__map.scale()')
    pg.click('#nchip')
    pg.wait_for_timeout(700)
    off = pg.evaluate("""({ pressed: document.getElementById('nchip').getAttribute('aria-pressed'),
      marks: [...document.querySelectorAll('.node')].filter(g => getComputedStyle(g).display !== 'none').length,
      plates: [...document.querySelectorAll('.terr-plate')].filter(g => getComputedStyle(g).display !== 'none').length, scale: __map.scale() })""")
    check(off['pressed'] == 'false' and off['marks'] == 68 + N_STATIONS == 75 and off['plates'] == 0 and off['scale'] > wide * 1.2,
          f"the chip hides the prizes and their shelves: 75 marks stay, and the map of goals fills the canvas as it did before ({wide:.2f} → {off['scale']:.2f})")
    pg.click('.uchip[data-u="8"]')
    pg.wait_for_timeout(700)
    check(pg.evaluate("document.querySelectorAll('.node.lit').length") == 8 + 36 and not pg.evaluate('__map.far()'), 'a unit chip then flies to the goals alone')
    pg.click('.uchip[data-u="8"]')
    pg.wait_for_timeout(700)
    pg.evaluate("__map.select('node', 'U3.K3')")
    check('NOBEL PRIZES BEHIND THIS GOAL' in pg.evaluate(PANEL) and pg.evaluate(VIS, 'nobel') == 0, 'a goal still lists its prizes, but no link is drawn to a hidden shelf')
    pg.click('#panelBody .conn[data-go="U3.N1980"]')
    pg.wait_for_timeout(700)
    check(pg.locator('#nchip').get_attribute('aria-pressed') == 'true' and pg.evaluate('__map.S.sel.id') == 'U3.N1980'
          and pg.evaluate("[...document.querySelectorAll('.node.nobel')].every(g => getComputedStyle(g).display !== 'none')"), 'opening a prize from that list brings the prizes back')
    pg.evaluate("__map.select(null)")
    pg.click('#zFit')
    pg.wait_for_timeout(600)
    check(abs(pg.evaluate('__map.scale()') - wide) < .01, 'and Fit shows the whole map with its shelves again')

    # ---- videos and courses: what the doc on classes of substances lists, laid on goals and on whole units,
    # ---- each marked with its level, the simpler ones first
    by_level = lambda vs: sorted(vs, key=lambda v: v['level'] != 'start')          # simpler first, the order of the file kept
    item = lambda v: dict({'t': v['t'], 'u': v['u'], 'k': v['kind'], 'lv': v['level'], 'm': ' · '.join(x for x in (v['by'], v.get('len')) if x)},
                          **({'n': v['note']} if v.get('note') else {}))
    ON_GOAL, ON_UNIT = {}, {}
    for v in VIDEOS:
        for g in v.get('goals', []):
            ON_GOAL.setdefault(g, []).append(v)
        for u in v.get('units', []):
            ON_UNIT.setdefault(str(u), []).append(v)
    ON_GOAL = {g: by_level(vs) for g, vs in ON_GOAL.items()}
    ON_UNIT = {u: by_level(vs) for u, vs in ON_UNIT.items()}
    count = lambda vs, lv: sum(v['level'] == lv for v in vs)
    tally = lambda vs: ' · '.join(f"{count(vs, lv)} {word}" for lv, word in (('start', 'simpler'), ('deep', 'deeper')) if count(vs, lv))
    whole = lambda vs: 'For the whole unit: %d %s' % (len(vs), (
        ('course' if len(vs) == 1 else 'courses') if all(v['kind'] != 'library' for v in vs)
        else ('library' if len(vs) == 1 else 'libraries') if all(v['kind'] == 'library' for v in vs) else 'courses and libraries'))
    check(len(VIDEOS) == 59 and count(VIDEOS, 'start') == 29 and count(VIDEOS, 'deep') == 30 and len({v['u'] for v in VIDEOS}) == 59
          and all(v.get('goals') or v.get('units') for v in VIDEOS),
          'the file holds 59 videos and courses, each address once, each laid on a goal or on a unit, each with its level: 29 simpler and 30 deeper')
    yt = re.compile(r'^https://www\.youtube\.com/watch\?v=[\w-]{11}$')
    check(all(bool(yt.match(v['u'])) == (v['kind'] in ('video', 'lecture')) == ('len' in v) and v['u'].startswith('https://') for v in VIDEOS),
          'every video and lecture is a YouTube address and says how long it runs; the courses and libraries are pages of their own')
    got = pg.evaluate("""({ goals: Object.fromEntries(DATA.nodes.filter(n => n.watch).map(n => [n.id, n.watch])),
      units: Object.fromEntries(Object.entries(DATA.units).filter(([u, v]) => v.watch).map(([u, v]) => [u, v.watch])),
      order: DATA.nodes.filter(n => n.watch).map(n => [String(n.unit), n.id, n.formal]), strands: [...new Set(DATA.nodes.filter(n => n.watch).map(n => n.strand))],
      names: Object.fromEntries(Object.entries(DATA.units).map(([u, v]) => [u, v.name])), all: DATA.nodes.filter(n => 'KAC'.includes(n.strand)).map(n => [n.id, String(n.unit)]) })""")
    check(got['goals'] == {g: [item(v) for v in vs] for g, vs in ON_GOAL.items()} and len(ON_GOAL) == 17,
          'the page carries them on 17 goals exactly as the file says, with the simpler ones first')
    check(got['units'] == {u: [item(v) for v in vs] for u, vs in ON_UNIT.items()} and sorted(ON_UNIT) == ['1', '2', '3', '5', '7'],
          'and the full courses and the libraries on five units as wholes')
    check(set(got['strands']) <= set('KAC'), 'no student station and no prize carries a video of this layer')
    FORMAL = {g: f for _, g, f in got['order']}
    IN_ORDER = [g for u in got['names'] for uu, g, _ in got['order'] if uu == u]          # as the list shows them: unit by unit

    # the chip and its list
    chip = pg.evaluate("""(() => { const c = document.getElementById('vchip');
      return [c.textContent, c.previousElementSibling.id, c.getAttribute('aria-expanded'), getComputedStyle(c).color,
        [...new Set([...document.querySelectorAll('.badge-link.k-video .core')].map(e => getComputedStyle(e).fill))]]; })()""")
    check(chip[:3] == ['▶ Videos · 59', 'nchip', 'false'], 'after the chip of the prizes stands the chip of the videos, with their number')
    check(chip[3] not in taken and chip[3] != nob['fills'][0] and chip[4] == [chip[3]],
          f'it has a colour that no unit, goal, station or prize uses, {chip[3]}, and the video badge on a goal has the same')
    pg.click('#vchip')
    pop = pg.locator('#popVideos')
    heads = [h.upper() for h in pop.locator('p.vu').all_inner_texts()]
    rows = pg.evaluate("[...document.querySelectorAll('#popVideos .trow')].map(b => [b.dataset.go, b.querySelector('small').textContent])")
    check(pop.is_visible() and pg.locator('#vchip').get_attribute('aria-expanded') == 'true'
          and heads == [f"UNIT {u} · {got['names'][u]}".upper() for u in ('1', '2', '3', '5', '7', '8')],
          f'the chip opens a list with the six units that have something to watch ({len(heads)})')
    check([r[0] for r in rows] == IN_ORDER and all(t == f'{FORMAL[g]} · {tally(ON_GOAL[g])}' for g, t in rows) and ['U1.K2', 'Biomolecules & protein structure · 3 simpler · 4 deeper'] in rows,
          'under each unit stand its goals that have videos, each saying how many are simpler and how many deeper')
    check('Simpler' in pop.inner_text() and 'Deeper' in pop.inner_text() and 'start there' in pop.inner_text(), 'the list begins by saying what the two levels mean')
    folds = pop.locator('details.more > summary').all_inner_texts()
    check(folds == [whole(ON_UNIT[u]) for u in ('1', '2', '3', '5', '7')] == ['For the whole unit: 8 courses and libraries', 'For the whole unit: 1 library',
          'For the whole unit: 4 courses and libraries', 'For the whole unit: 1 course', 'For the whole unit: 1 course'],
          'and, folded, what serves the unit as a whole, called by what it is')
    pop.locator('details.more > summary').first.click()
    ROWS = """sel => [...document.querySelectorAll(sel)].map(a => ({ u: a.getAttribute('href'), t: a.childNodes[0].textContent, k: a.querySelector('.k').textContent,
      lv: a.querySelector('b.lv').textContent, cls: a.className, nt: (a.querySelector('.nt') || {}).textContent || '', out: a.target === '_blank' && a.rel === 'noopener',
      seen: a.checkVisibility() }))"""
    same = lambda rows, vs: len(rows) == len(vs) and all(
        r['u'] == v['u'] and r['t'] == v['t'] and r['k'] == f"{LEVEL[v['level']]} · {v['kind']} · {item(v)['m']}" and r['lv'] == LEVEL[v['level']]
        and f"lv-{v['level']}" in r['cls'].split() and r['nt'] == v.get('note', '') and r['out'] for r, v in zip(rows, vs))
    urows = pg.evaluate(ROWS, '#popVideos details.more:first-of-type a.lnk')
    check(same(urows, ON_UNIT['1']) and all(r['seen'] for r in urows) and urows[0]['lv'] == 'Simpler' and urows[-1]['lv'] == 'Deeper' and urows[1]['nt'].startswith('Lectures 2–6'),
          'unfolded, the eight of unit 1: the simpler library first, each row with its level, its kind, who made it and a line on what it is')
    pg.screenshot(path=str(SHOTS / 'a11-videos-list.png'))
    pg.keyboard.press('Escape')
    check(pop.is_hidden() and pg.locator('#vchip').get_attribute('aria-expanded') == 'false', 'Escape closes the list')
    pg.click('#vchip')
    pg.click('#popVideos .trow[data-go="U5.K1"]')
    pg.wait_for_timeout(700)
    check(pg.evaluate('__map.S.sel.id') == 'U5.K1' and pop.is_hidden() and pg.locator('#watch').is_visible(), 'a row of the list opens the card of its goal and closes the list')

    # the card of a goal: its videos under "Videos", simpler first, a long tail of deeper ones folded
    CARD = """() => { const rows = """ + ROWS + """, w = document.getElementById('watch'), d = document.getElementById('wDeep'), un = document.getElementById('wUnit');
      return { own: rows('#watch > a.lnk, #wDeep a.lnk'), unit: rows('#wUnit a.lnk'), heads: w ? [...w.querySelectorAll(':scope > p.lvh, #wDeep > summary')].map(e => e.textContent) : [],
        fold: d ? d.open : null, usum: un ? un.querySelector('summary').textContent : '', uopen: un ? un.open : null,
        h4: [...document.querySelectorAll('#panelBody h4')].map(h => h.textContent) }; }"""
    pg.evaluate("__map.select('node', 'U1.K2')")
    c = pg.evaluate(CARD)
    check(same(c['own'], ON_GOAL['U1.K2']) and [r['lv'] for r in c['own']] == ['Simpler'] * 3 + ['Deeper'] * 4,
          'The same four moves lists seven: three simpler ones, then four deeper ones (it had seventeen until 29 Dec 2026, which was too many)')
    check({g: len(ON_GOAL[g]) for g in ('U1.A2', 'U2.K2', 'U8.K3', 'U8.C1')} == {'U1.A2': 3, 'U2.K2': 5, 'U8.K3': 3, 'U8.C1': 5} and max(len(vs) for vs in ON_GOAL.values()) == 7,
          'the other ten stand on the goals next to it, and no goal carries more than seven')
    check(c['heads'] == ['Start here: simpler', 'Go deeper: a deeper level'] and c['fold'] is None and all(r['seen'] for r in c['own']),
          'the simpler ones stand under "Start here", the deeper ones under "Go deeper", and nothing is folded away')
    check(c['h4'].index('Videos') == c['h4'].index('Materials') + 1 and c['h4'].index('Videos') < c['h4'].index('Builds on'),
          f"the videos come after the checks and the materials and before the links to other goals ({c['h4']})")
    pills = pg.evaluate("""[...document.querySelectorAll('#watch > a.lnk b.lv, #wDeep a.lnk b.lv')].map(b => [b.textContent, getComputedStyle(b).backgroundColor, getComputedStyle(b.closest('a')).backgroundColor])""")
    look = {w: {(bg, card) for t, bg, card in pills if t == w} for w in ('Simpler', 'Deeper')}
    check(len(look['Simpler']) == len(look['Deeper']) == 1 and look['Simpler'] != look['Deeper'],
          'the level is written on every row as a word, Simpler or Deeper, and the two also differ in colour')
    pg.screenshot(path=str(SHOTS / 'a12-videos-card.png'))
    bad = []
    for g, u in got['all']:                                    # every goal of the map, with or without videos
        pg.evaluate(f"__map.select('node', '{g}')")
        c = pg.evaluate(CARD)
        vs, us = ON_GOAL.get(g, []), ON_UNIT.get(u, [])
        a, d = count(vs, 'start'), count(vs, 'deep')
        heads = (['Start here: simpler'] if a else []) + (['Go deeper: a deeper level'] if d else [])
        if not (same(c['own'], vs) and same(c['unit'], us) and c['heads'] == heads and c['fold'] is None
                and c['usum'] == (whole(us) if us else '') and c['uopen'] == (False if us else None) and ('Videos' in c['h4']) == bool(vs or us)):
            bad.append(g)
    check(not bad and len(got['all']) == 68, f'every one of the 68 goals shows exactly its own videos and, folded, those of its unit; a goal with neither has no "Videos" heading ({bad})')
    pg.evaluate("__map.select('node', 'U8.K3')")
    c = pg.evaluate(CARD)
    check(c['heads'] == ['Go deeper: a deeper level'] and [r['lv'] for r in c['own']] == ['Deeper'] * 3 and all(r['seen'] for r in c['own']) and c['usum'] == '',
          'a goal with three deeper ones and no simpler one says so')
    pg.evaluate("__map.select('node', 'U1.A3')")
    c = pg.evaluate(CARD)
    check(c['own'] == [] and c['heads'] == [] and c['usum'] == 'For the whole unit: 8 courses and libraries' and c['h4'].count('Videos') == 1,
          'a goal with no video of its own still offers the courses and libraries of its unit')

    # the badge on the map
    badges = pg.evaluate("""[...document.querySelectorAll('.node')].filter(g => g.querySelector('a.badge-link')).map(g => { const a = g.querySelector('a.badge-link'), n = g.__data__, t = a.querySelectorAll('text');
      return { id: n.id, cls: a.getAttribute('class'), href: a.getAttribute('href'), shown: t.length > 1 ? +t[1].textContent : 1, links: n.links.map(l => l.u), tip: a.querySelector('title').textContent }; })""")
    B = {b['id']: b for b in badges}
    only = sorted(g for g in ON_GOAL if not B[g]['links'])
    check(only == ['U1.A1', 'U1.A2', 'U1.K1', 'U2.K1', 'U5.K3', 'U7.A3', 'U7.K3', 'U8.C1', 'U8.K3']
          and all('k-video' in B[g]['cls'] and B[g]['href'] == ON_GOAL[g][0]['u'] and B[g]['tip'].startswith('Watch: ' + ON_GOAL[g][0]['t']) for g in only),
          'nine goals that had nothing to open now have a video badge; it opens their first video, a simpler one where there is one')
    check(all('k-video' not in B[g]['cls'] and B[g]['href'] == B[g]['links'][0] for g in ON_GOAL if B[g]['links']) and sum('k-video' in b['cls'] for b in badges) == 9,
          'a goal that already had a trainer, slides or a reading keeps its own badge')
    check(all(B[g]['shown'] == len(B[g]['links']) + len(vs) for g, vs in ON_GOAL.items()) and B['U1.K2']['shown'] == 11,
          'the small number on a badge counts the videos together with the other materials (11 on The same four moves)')

    # a student station: its text stays the student's; under it stand the videos of the unit it was placed in
    STW = """(() => { const w = document.getElementById('stWatch'); return w ? { text: w.innerText, rows: [...w.querySelectorAll('.trow')].map(b => b.dataset.go),
      fold: [...w.querySelectorAll('summary')].map(s => s.textContent), last: w === document.getElementById('panelBody').lastElementChild, h4: w.querySelector('h4').textContent } : null; })()"""
    pg.evaluate("__map.select('node', 'U1.S2')")
    st = pg.evaluate(STW)
    check(st and st['h4'] == 'Videos in this unit' and st['rows'] == [g for g in IN_ORDER if g.startswith('U1.')] and st['fold'] == ['For the whole unit: 8 courses and libraries'] and st['last'],
          'the station in unit 1 ends with "Videos in this unit": the five goals of the unit that have videos, and the unit’s courses, folded')
    check("not part of the student's sheet" in st['text'] and 'What the map offers to watch for unit 1, Biomolecules & enzymes' in st['text']
          and 'nothing has been corrected' in pg.evaluate(PANEL),
          'said to be the map’s offer and no part of the sheet, which is still shown as it was handed in')
    pg.click('#stWatch .trow[data-go="U1.K3"]')
    pg.wait_for_timeout(700)
    check(pg.evaluate('__map.S.sel.id') == 'U1.K3' and pg.locator('#watch').is_visible(), 'a row there opens the goal with its videos')
    st = {}
    for sid in ('U8.S3', 'U3.S4', 'U3.S5', 'U6.S1', 'U6.S6'):
        pg.evaluate(f"__map.select('node', '{sid}')")
        st[sid] = pg.evaluate(STW)
    check(st['U8.S3']['rows'] == ['U8.K3', 'U8.C1'] and st['U8.S3']['fold'] == [] and st['U3.S4']['rows'] == st['U3.S5']['rows'] == ['U3.K1', 'U3.K2', 'U3.K3']
          and st['U3.S4']['fold'] == ['For the whole unit: 4 courses and libraries'] and st['U6.S1'] is None and st['U6.S6'] is None,
          'the other stations likewise, each by its own unit; the two stations in unit 6, which has no videos, show no such section')
    pg.evaluate("__map.select('node', 'U8.N1911')")
    check(pg.locator('#watch').count() == 0 and pg.locator('#stWatch').count() == 0, 'a prize keeps its own "Watch and read" and gets nothing from this layer')
    pg.evaluate("__map.select(null)")
    pg.click('#btnHelp')
    key = pg.locator('#vidKey')
    check(key.is_visible() and all(w in key.inner_text() for w in ('Simpler', 'Deeper', 'Videos')), 'the "?" explains the video badge and the two levels')
    pg.keyboard.press('Escape')

    # on a phone: the chip is in the row of chips, the list fits the canvas, the card keeps the level words
    ph = open_page(br, w=390, h=844, device_scale_factor=2, is_mobile=True, has_touch=True)
    ph.evaluate("document.getElementById('vchip').scrollIntoView({ inline: 'end' })")
    ph.tap('#vchip')
    ph.wait_for_timeout(300)
    fit = ph.evaluate("""(() => { const p = document.getElementById('popVideos').getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect();
      return [p.left >= s.left && p.right <= s.right && p.top >= s.top && p.bottom <= s.bottom + 1, document.documentElement.scrollWidth - document.documentElement.clientWidth]; })()""")
    check(ph.locator('#popVideos').is_visible() and fit[0] and fit[1] <= 0, 'on a phone the chip opens the list inside the canvas, with no sideways scroll')
    ph.tap('#popVideos .trow[data-go="U7.K3"]')
    ph.wait_for_timeout(800)
    ph.evaluate("document.getElementById('watch').scrollIntoView({ block: 'start' })")
    c = ph.evaluate(CARD)
    check(ph.evaluate('__map.S.sel.id') == 'U7.K3' and same(c['own'], ON_GOAL['U7.K3']) and c['heads'] == ['Start here: simpler', 'Go deeper: a deeper level']
          and all(r['seen'] for r in c['own']) and c['usum'] == 'For the whole unit: 1 course',
          'and a tap on a goal opens its card: two simpler, two deeper, each with its level in words, and the course for the unit')
    ph.screenshot(path=str(SHOTS / 'a13-videos-phone.png'))
    check(ph.errors == [], f'no console errors on the phone ({ph.errors})')
    ph.close()

    # search
    pg.fill('#q', 'osmo')
    pg.wait_for_timeout(250)
    res = pg.evaluate("[...document.querySelectorAll('#qres .qr')].map(b => b.dataset.go)")
    check(res == ['U2.A2', 'U2.N1901', 'U2.K2', 'U5.N1978'],
          f'"osmo" finds the two osmosis goals by formal name and goal text, and with them the prizes for osmotic pressure and for chemiosmosis ({res})')
    check(pg.evaluate("document.querySelectorAll('.node.lit').length") == 4 and pg.evaluate("document.querySelectorAll('.node.dim').length") == N_ALL - 4, 'and lights them on the map')
    pg.keyboard.press('Enter')
    pg.wait_for_timeout(700)
    check(pg.evaluate('__map.S.sel.id') == 'U2.A2' and pg.input_value('#q') == '', 'Enter opens the first one and clears the field')
    pg.fill('#q', 'u10.c1')
    pg.wait_for_timeout(200)
    check(pg.evaluate("[...document.querySelectorAll('#qres .qr')].map(b => b.dataset.go)") == ['U10.C1'], 'a code finds its goal')
    pg.fill('#q', 'crispr')
    pg.wait_for_timeout(200)
    check(len(pg.evaluate("[...document.querySelectorAll('#qres .qr')].map(b => b.dataset.go)")) >= 5, 'student stations are found too')
    pg.fill('#q', 'yellowstone')
    pg.wait_for_timeout(200)
    check(pg.evaluate("[...document.querySelectorAll('#qres .qr')].map(b => b.dataset.go)") == ['U6.S6'], 'the station built from a sheet of answers is found by its title')
    pg.fill('#q', 'coyote')
    pg.wait_for_timeout(200)
    check(pg.evaluate("[...document.querySelectorAll('#qres .qr')].length") == 0, 'and not by a word that stands only in its answers: this sheet keeps them inside its trainer, not on the map')
    pg.fill('#q', 'pcr')
    pg.wait_for_timeout(200)
    found = pg.evaluate("[...document.querySelectorAll('#qres .qr')].map(b => b.dataset.go)")
    check(found == ['U3.K3', 'U7.S7', 'U3.N1993'], f'a word of a discovery finds the goal, the student station whose answers explain it, and the prize for it ({found})')
    for word in ('king of infections', 'berlin'):
        pg.fill('#q', word)
        pg.wait_for_timeout(200)
        check(pg.evaluate("[...document.querySelectorAll('#qres .qr')].map(b => b.dataset.go)") == ['U7.S7'],
              f'“{word}” finds the station of the second sheet of answers: by its title, and by a word that stands only in a folded answer')
    pg.fill('#q', 'curie')
    pg.wait_for_timeout(200)
    check(pg.evaluate("[...document.querySelectorAll('#qres .qr')].map(b => b.dataset.go)") == ['U8.N1911', 'U8.N1935'], 'the name of a laureate finds the prizes: Marie Curie in 1911, Irène Joliot-Curie in 1935')
    pg.fill('#q', 'nobel')
    pg.wait_for_timeout(200)
    top8 = pg.evaluate("[...document.querySelectorAll('#qres .qr')].map(b => b.dataset.go)")
    check(len(top8) == 8 and all('.N' in g for g in top8) and '112 more are lit on the map' in pg.locator('#qres').inner_text() and pg.locator('.node.nobel.lit').count() == 118,
          '"nobel" lights all 118 prizes and lists eight of them first')
    check(sorted(pg.evaluate("[...__map.S.hits].filter(id => !id.includes('.N'))")) == ['U3.K3', 'U8.C1'],
          'and with them the two goals that carry a video made by the Nobel Prize itself')
    VIA = "[...document.querySelectorAll('#qres .qr')].map(b => [b.dataset.go, (b.querySelector('.via') || {}).textContent || ''])"
    pg.fill('#q', 'amoeba')
    pg.wait_for_timeout(200)
    check(pg.evaluate(VIA) == [['U1.K1', '▶ Properties of Water'], ['U1.K2', '▶ Biomolecules (Updated 2023)'], ['U1.K3', '▶ Enzymes (Updated)'], ['U1.A1', '▶ Enzymes (Updated)'], ['U2.K2', '▶ Inside the Cell Membrane']]
          and pg.evaluate('__map.S.hits.size') == 5, 'who made a video finds the goals that carry it, and each row names the video')
    pg.fill('#q', 'alphafold')
    pg.wait_for_timeout(200)
    check(pg.evaluate(VIA) == [['U8.C1', '▶ AlphaFold: The making of a scientific breakthrough']], 'a word of a video’s title finds its goal')
    pg.fill('#q', 'glycolysis')
    pg.wait_for_timeout(200)
    check(pg.evaluate(VIA) == [['U5.K1', ''], ['U5.N1907', ''], ['U5.N1929', ''], ['U5.K3', '▶ Glycolysis']],
          'a goal found by its own words comes first and names no video; one found only through a video comes after')
    pg.fill('#q', 'zzzz')
    pg.wait_for_timeout(200)
    check('No goal matches' in pg.locator('#qres').inner_text(), 'nothing found is said in words')
    pg.fill('#q', '')
    pg.evaluate("__map.select(null)")

    # trails: a walk
    pg.click('#btnTrails')
    check(pg.locator('#popTrails .trow').count() == 8 and 'One letter, one parasite, one equation' in pg.locator('#popTrails').inner_text(), 'the Trails list names all eight, each with its story line')
    check(pg.locator('#popTrails .trow').first.get_attribute('data-trail') == 'tour' and 'How to use this map' in pg.locator('#popTrails .trow').first.inner_text(),
          'the first of them is the tour of the map itself')
    pg.click('#popTrails [data-trail="sickle"]')
    pg.wait_for_timeout(800)
    tb = pg.locator('#trailbar')
    check(tb.is_visible() and 'The Sickle Trail' in tb.inner_text() and 'One letter, one parasite, one equation' in tb.inner_text() and '5 stops' in tb.inner_text(),
          'choosing a trail shows its name and story on the page')
    check(pg.locator('path.trailpath').count() == 1 and pg.locator('.trailnum').count() == 5 and pg.evaluate("document.querySelectorAll('.node.dim').length") == N_ALL - 5, 'its five stops are numbered and the rest is dimmed')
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
    check(len(pg.calls) >= 1 and all(c.startswith('action=class&map=15-18&t=') for c in pg.calls),
          f'a visitor without a personal link asks the progress server one thing only, where the class is, and sends nothing about themselves ({pg.calls[:2]})')
    check(pg.evaluate("document.querySelectorAll('.classlayer *').length") == 0 and pg.locator('#zNow').is_hidden()
          and pg.evaluate("document.querySelectorAll('.node.cl-covered, .node.cl-now').length") == 0 and pg.evaluate("localStorage.getItem('meridian-class-15-18')") is None,
          'the script in the sheet today has no class view: no class layer is drawn and no Now button is shown')
    # the tour of the map: a trail that has a line of its own for every stop
    tour = pg.evaluate("DATA.trails.find(t => t.id === 'tour')")
    pg.click('#btnHelp')
    check(pg.locator('#tourGo').is_visible() and 'tour' in pg.locator('#tourGo').inner_text(), 'the "?" box begins with an offer of the tour')
    pg.click('#tourGo')
    pg.wait_for_timeout(800)
    check(pg.evaluate('__map.S.trail && __map.S.trail.id') == 'tour' and pg.locator('#popHelp').is_hidden() and pg.locator('#tbDesc').text_content() == tour['desc']
          and pg.locator('#tbPos').text_content() == '6 stops', 'a press starts it: the bar names the tour and says what it will show')
    said = []
    for _ in tour['steps']:
        pg.click('#tbNext')
        pg.wait_for_timeout(700)
        said.append([pg.evaluate('__map.S.sel.id'), pg.locator('#tbDesc').text_content()])
    check(said == [[s, n] for s, n in zip(tour['steps'], tour['notes'])] and len(set(tour['notes'])) == len(tour['steps']) == 6 and pg.locator('#tbNext').is_disabled(),
          'at each of the six stops the card of the stop opens and the bar says that stop’s own line')
    kinds = pg.evaluate("ids => ids.map(id => { const n = DATA.nodes.find(n => n.id === id); return [n.strand, n.links.map(l => l.k).join(), (n.watch || []).length, DATA.edges.filter(e => e.t === id && e.type !== 'nobel').length, DATA.edges.filter(e => e.s === id && e.type !== 'nobel').length]; })", tour['steps'])
    check([k[0] for k in kinds] == ['K', 'K', 'K', 'A', 'C', 'S'] and 'trainer' in kinds[1][1] and kinds[2][1] == '' and kinds[2][2] > 0 and kinds[3][3] > 0 and kinds[3][4] > 0
          and {pg.evaluate("id => DATA.nodes.find(n => n.id === id).unit", s) for s in tour['steps']} == {1},
          'and the stops are what their lines say: a circle, a mark with a trainer badge, one with a video badge alone, a square with a goal before and after it, a diamond, a student station, all in unit 1')
    pg.evaluate('__map.endTrail()')
    pg.evaluate("__map.startTrail('sickle')")
    pg.wait_for_timeout(700)
    pg.click('#tbNext')
    pg.wait_for_timeout(700)
    check(pg.locator('#tbDesc').text_content() == pg.evaluate("DATA.trails.find(t => t.id === 'sickle').desc"), 'a trail without such lines keeps its story on the bar at every stop')
    pg.evaluate('__map.endTrail()')
    pg.evaluate("__map.select(null)")
    check(not pg.errors, f'no console errors ({pg.errors[:2]})')
    pg.close()

    # ---- the class layer: covered / now / ahead, the same for every visitor
    CLS = {'ok': True, 'v': 2, 'map': '15-18',
           'covered': ['U1.K1', 'U1.K2', 'U1.K3', 'U1.A1', 'U2.K1', 'U2.K2', 'U3.K1', 'U10.K1', 'U99.K9', 'U6.S1', 'U3.N1993'],
           'now': ['U3.A1', 'U3.K3', 'U2.C1', 'U1.K1', 'nonsense', 'U8.N1944']}
    pg = open_page(br, backend=CLS)
    pg.wait_for_function("document.querySelector('.node.cl-now') !== null")
    cov, cur = pg.evaluate(HAS, 'cl-covered'), pg.evaluate(HAS, 'cl-now')
    check(cov == sorted(['U1.K1', 'U1.K2', 'U1.K3', 'U1.A1', 'U2.K1', 'U2.K2', 'U3.K1', 'U10.K1']) and cur == ['U2.C1', 'U3.A1', 'U3.K3'],
          'the page takes the class view: eight goals covered, three in class now; a code that is no goal of this map is ignored (a station, a Nobel Prize, nonsense), and a goal named twice counts as covered')
    drawn = pg.evaluate("""(() => { const cov = new Set(__map.CLASS.covered());
      return { discs: document.querySelectorAll('.cl-ground circle').length, paths: document.querySelectorAll('.cl-ground path').length,
        want: DATA.edges.filter(e => e.type === 'unit' && cov.has(e.s) && cov.has(e.t)).length,
        beacons: document.querySelectorAll('.cl-beacon').length, units: [...document.querySelectorAll('.cl-unit')].map(g => g.dataset.u).sort(),
        text: document.querySelectorAll('.classlayer text').length, events: getComputedStyle(document.querySelector('.classlayer')).pointerEvents,
        tint: [...document.querySelectorAll('.cl-unit')].every(g => g.style.color && getComputedStyle(g.querySelector('circle')).fill !== 'none') }; })()""")
    check(drawn['discs'] == 8 and drawn['beacons'] == 3 and drawn['paths'] == drawn['want'] and drawn['paths'] >= 3 and drawn['units'] == ['1', '10', '2', '3'],
          f"covered goals stand on tinted ground, with the skill path between two covered goals tinted too; goals in class now carry a beacon ({drawn['discs']} discs, {drawn['paths']} paths, {drawn['beacons']} beacons)")
    check(drawn['text'] == 0 and drawn['events'] == 'none' and drawn['tint'], 'the layer is colour only, in each unit’s own colour: it adds no text to the map and takes no clicks')
    check(pg.evaluate("document.querySelectorAll('.node').length") == N_ALL and pg.evaluate(pos) == first, 'no mark has moved and none was added')
    al = pg.evaluate("Object.fromEntries(['U1.K1', 'U3.A1', 'U5.K1'].map(id => [id, [...document.querySelectorAll('.node')].find(g => g.__data__.id === id).getAttribute('aria-label')]))")
    check(al['U1.K1'].endswith(', covered in class') and al['U3.A1'].endswith(', in class now') and 'class' not in al['U5.K1'], 'a screen reader hears the same: "covered in class", "in class now", and nothing for a goal still ahead')
    pg.click('#btnHelp')
    check(pg.locator('#clKey').is_visible() and 'covered in class' in pg.locator('#clKey').inner_text() and 'in class now' in pg.locator('#clKey').inner_text(), '"?" explains the tinted ground and the pulsing ring')
    pg.keyboard.press('Escape')
    pg.screenshot(path=str(SHOTS / 'a6-class.png'))

    # the goal card says it in words
    pg.evaluate("__map.select('node', 'U1.K1')")
    check('COVERED IN CLASS' in pg.evaluate(PANEL) and pg.locator('#panelBody .chip.cls').count() == 1, 'the card of a covered goal says "Covered in class"')
    check(pg.evaluate("document.querySelectorAll('.cl-unit.dim').length") == 4, 'while a goal is selected the class layer steps back with the rest of the map')
    pg.evaluate("__map.select('node', 'U3.A1')")
    check('IN CLASS NOW' in pg.evaluate(PANEL), 'the card of a current goal says "In class now"')
    pg.evaluate("__map.select('node', 'U5.K1')")
    check(pg.locator('#panelBody .chip.cls').count() == 0, 'and the card of a goal still ahead says nothing about the class')
    pg.evaluate("__map.select(null)")
    check(pg.evaluate("document.querySelectorAll('.cl-unit.dim').length") == 0, 'closing the card brings the layer back')
    pg.click('.uchip[data-u="1"]')
    pg.wait_for_timeout(700)
    check(pg.evaluate("[...document.querySelectorAll('.cl-unit.dim')].map(g => g.dataset.u).sort()") == ['10', '2', '3'], 'in a unit, that unit keeps its tinted ground and the others fade')
    pg.click('.uchip[data-u="1"]')
    pg.wait_for_timeout(600)

    # Now: a spotlight on what the class is working on
    check(pg.locator('#zNow').is_visible() and pg.locator('#zNow').get_attribute('aria-pressed') == 'false', 'a Now button stands with the zoom buttons')
    pg.click('#zNow')
    pg.wait_for_timeout(900)
    lit = pg.evaluate(HAS, 'lit')
    nm = pg.evaluate(NAMES)
    check(lit == ['U2.C1', 'U3.A1', 'U3.K3'] and pg.evaluate("document.querySelectorAll('.node.dim').length") == N_ALL - 3 and pg.locator('#zNow').get_attribute('aria-pressed') == 'true',
          'Now lights the three current goals and dims everything else')
    check(nm[0] == 3 and nm[1] == 0 and nm[2] == 0 and nm[3] >= 11, f'their names are drawn at a readable size, inside the canvas and clear of each other ({nm})')
    check(pg.evaluate("document.querySelectorAll('.cl-beacon').length") == 3 and pg.evaluate("document.querySelectorAll('.cl-unit.dim').length") == 0, 'the beacons stay bright in the spotlight')
    pg.screenshot(path=str(SHOTS / 'a7-now.png'))
    pg.evaluate("[...document.querySelectorAll('.node')].find(g => g.__data__.id === 'U3.K3').dispatchEvent(new MouseEvent('click', {bubbles: true}))")
    pg.wait_for_timeout(500)
    check(pg.evaluate('__map.S.sel.id') == 'U3.K3' and pg.evaluate(HAS, 'lit') == ['U2.C1', 'U3.A1', 'U3.K3'], 'a goal picked in the spotlight opens its card and the spotlight stays')
    # a point of bare canvas: nothing but the svg itself under it
    bare = pg.evaluate("""(() => { const s = document.getElementById('stage').getBoundingClientRect();
      for (let y = s.top + 30; y < s.bottom - 30; y += 20) for (let x = s.left + 80; x < s.right - 420; x += 20)
        if (document.elementFromPoint(x, y).id === 'graph') return [x, y];
      return null; })()""")
    pg.mouse.click(*bare)
    check(pg.evaluate('__map.S.sel') is None and pg.evaluate('!!__map.S.spot'), 'a click on empty canvas closes the card first')
    pg.mouse.click(*bare)
    check(pg.evaluate('__map.S.spot') is None and pg.evaluate("document.querySelectorAll('.node.dim').length") == 0 and pg.locator('#zNow').get_attribute('aria-pressed') == 'false', 'a second click leaves the spotlight')
    pg.click('#zNow')
    pg.keyboard.press('Escape')
    check(pg.evaluate('__map.S.spot') is None, 'Escape leaves it too')
    pg.click('#zNow')
    pg.click('#zNow')
    check(pg.evaluate('__map.S.spot') is None, 'and so does the button itself')
    for what, act in (('a unit chip', "document.querySelector('.uchip[data-u=\"4\"]').click()"), ('a trail', "__map.startTrail('sickle')"),
                      ('a search', "(() => { const q = document.getElementById('q'); q.value = 'osmo'; q.dispatchEvent(new Event('input')); })()")):
        pg.click('#zNow')
        pg.evaluate(act)
        pg.wait_for_timeout(300)
        check(pg.evaluate('__map.S.spot') is None and pg.locator('#zNow').get_attribute('aria-pressed') == 'false', f'{what} takes over from the spotlight')
        pg.evaluate("(() => { __map.endTrail(); __map.focusUnit(null); const q = document.getElementById('q'); q.value = ''; q.dispatchEvent(new Event('input')); })()")
        pg.wait_for_timeout(500)
    check(not pg.errors, f'no console errors with the class layer ({pg.errors[:2]})')

    # the last picture is kept on the device: it is there at once on the next visit, and follows the server after that
    kept = json.loads(pg.evaluate("localStorage.getItem('meridian-class-15-18')"))
    check(sorted(kept['covered']) == cov and sorted(kept['now']) == cur and 'U99.K9' not in json.dumps(kept), 'the picture is kept on the device, goal codes only')
    ctx = br.new_context(viewport={'width': 1280, 'height': 800})
    pg2 = ctx.new_page()
    hold = {'answer': None}
    def later(r):
        if hold['answer'] is None:
            r.abort()
        else:
            r.fulfill(status=200, content_type='application/json', body=hold['answer'])
    pg2.route('https://script.google.com/**', later)
    pg2.goto(PAGE)
    pg2.wait_for_function('window.__map !== undefined')
    pg2.evaluate("k => localStorage.setItem('meridian-class-15-18', k)", json.dumps({**kept, 't': kept['t']}))
    pg2.goto(PAGE)
    pg2.wait_for_function('window.__map !== undefined')
    check(pg2.evaluate(HAS, 'cl-covered') == cov and pg2.evaluate(HAS, 'cl-now') == cur, 'on the next visit the last picture is drawn at once, even while the server does not answer')
    hold['answer'] = json.dumps({'ok': True, 'v': 2, 'map': '15-18', 'covered': ['U1.K1'], 'now': []})
    pg2.evaluate('__map.CLASS.refresh(true)')
    pg2.wait_for_function("document.querySelectorAll('.node.cl-covered').length === 1")
    check(pg2.evaluate(HAS, 'cl-now') == [] and pg2.locator('#zNow').is_hidden(), 'a fresh answer replaces it; with no goal in class now, the Now button goes')
    hold['answer'] = json.dumps({'ok': True, 'v': 2, 'map': '15-18', 'students': 4, 'goals': {'U1.K1': 2}, 'open': {}})
    pg2.evaluate('__map.CLASS.refresh(true)')
    pg2.wait_for_function("document.querySelectorAll('.node.cl-covered').length === 0")
    check(pg2.evaluate("localStorage.getItem('meridian-class-15-18')") is None and pg2.evaluate("document.querySelectorAll('.classlayer *').length") == 0,
          'an answer without a class view (the first edition of the new script) clears the layer and the kept picture')
    old = dict(kept)
    old['t'] = kept['t'] - 15 * 86400 * 1000
    pg2.evaluate("k => localStorage.setItem('meridian-class-15-18', k)", json.dumps(old))
    hold['answer'] = None
    pg2.goto(PAGE)
    pg2.wait_for_function('window.__map !== undefined')
    pg2.wait_for_timeout(400)
    check(pg2.evaluate("document.querySelectorAll('.node.cl-covered').length") == 0, 'a picture older than two weeks is not shown')
    ctx.close()
    pg.close()

    # the address opens the right thing
    pg = open_page(br, PAGE + '#an-arms-race-in-your-blood')
    check(pg.evaluate('__map.S.sel && __map.S.sel.id') == 'U6.K2' and pg.locator('#panel').is_visible(), '…#an-arms-race-in-your-blood opens that goal: the address is the name of the goal')
    slugs = pg.evaluate("[...document.querySelectorAll('.node')].map(g => [g.__data__.id, __map.slugOf(g.__data__.id)])")
    check(len(slugs) >= 68 and len({s for _, s in slugs}) == len(slugs) and all(re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', s) for _, s in slugs),
          'every goal and station has an address of its own, made of plain words')
    check(not [i for i, s in slugs if s.endswith('-' + i.lower().replace('.', '-'))],
          'no two goals share a name, so no address had to borrow its code')
    check(all(pg.evaluate('__map.nodeFromAddress(%s)' % json.dumps(s)) == i for i, s in slugs), 'and every such address leads back to its goal')
    pg.close()
    pg = open_page(br, PAGE + '#U6.K2')
    check(pg.evaluate('__map.S.sel && __map.S.sel.id') == 'U6.K2' and pg.evaluate('location.hash') == '#an-arms-race-in-your-blood',
          'an old link with the code (…#U6.K2) still opens the goal, and the address turns into its name')
    check(pg.evaluate("['u6.k2', 'U6.K2', 'An arms race in your blood', 'no-such-goal', ''].map(a => __map.nodeFromAddress(a))") == ['U6.K2', 'U6.K2', 'U6.K2', None, None],
          'the code in small letters is understood as well, and an unknown name leads nowhere')
    pg.close()
    pg = open_page(br, PAGE + '#bonding-and-properties')
    check(pg.evaluate('__map.S.sel && __map.S.sel.id') == 'U8.K2', 'the formal name opens the goal too (…#bonding-and-properties)')
    pg.close()
    pg = open_page(br, PAGE + '#Why%20salt%20snaps,%20metal%20bends')
    check(pg.evaluate('__map.S.sel && __map.S.sel.id') == 'U8.K2' and pg.evaluate('location.hash') == '#why-salt-snaps-metal-bends',
          'a name typed as it is written, with spaces and capitals, is understood')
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
    pg = open_page(br, PAGE + '#U8.N1944')
    check(pg.evaluate('__map.S.sel && __map.S.sel.id') == 'U8.N1944' and f'{PREFIX} Split the Atom' in pg.evaluate(PANEL) and not pg.evaluate('__map.far()') and not pg.errors,
          '…#U8.N1944 opens that prize, close enough to read')
    pg.close()
    for addr in ('#nobel-prize-for-the-idea-how-to-split-the-atom', '#nobel-prize-in-chemistry-1944'):
        pg = open_page(br, PAGE + addr)
        check(pg.evaluate('__map.S.sel && __map.S.sel.id') == 'U8.N1944' and not pg.errors, f'…{addr} opens it too: a prize answers to its name and to "Nobel Prize in Chemistry" with its year')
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
    names = ph.evaluate("[...document.querySelectorAll('.node.lit:not(.nobel) text.lbl')].map(t => [getComputedStyle(t).display, t.getBoundingClientRect().height])")
    check(len(names) == 10 and all(d != 'none' and h >= 11 for d, h in names), 'a chip tap flies to the unit and draws the names of its goals and its two stations at a readable size')
    check(ph.locator('.node.nobel.lit').count() == IN_UNIT(6) == 3, 'the three prizes of the unit are lit with it')
    ph.evaluate("__map.select('node', 'U6.K2', true)")
    ph.wait_for_timeout(800)
    sheet = ph.evaluate("""(() => { const p = document.getElementById('panel').getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(),
      g = [...document.querySelectorAll('.node')].find(g => g.__data__.id === 'U6.K2').getBoundingClientRect();
      return [p.top > s.top + s.height * .35, g.bottom < p.top, document.documentElement.scrollWidth - document.documentElement.clientWidth]; })()""")
    check(sheet[0] and sheet[1] and sheet[2] <= 0, 'the panel is a bottom sheet and the selected goal stays visible above it')
    ph.screenshot(path=str(SHOTS / 'a5-phone.png'))
    # a trail on a phone: the names of its stops are drawn large; they must not lie on each other,
    # and they stay inside the canvas wherever the stops leave room for that
    ph.evaluate("__map.select(null)")
    ph.evaluate("__map.focusUnit(null)")
    ph.wait_for_timeout(600)
    seen = {}
    for tid in ph.evaluate('DATA.trails.map(t => t.id)'):
        ph.evaluate('id => __map.startTrail(id)', tid)
        ph.wait_for_timeout(800)
        seen[tid] = ph.evaluate(NAMES)
        ph.evaluate('__map.endTrail()')
    check(all(v[2] == 0 for v in seen.values()), f'on a phone no two stop names of any trail lie on each other ({ {k: v[2] for k, v in seen.items()} })')
    cut = {k: v[1] for k, v in seen.items() if v[1]}
    check(not cut, f'and the names stay inside the canvas: since 21 Dec 2026 a name may run to one side of its mark, and a trail whose names cannot all fit is shown with its numbered stops alone ({cut})')
    check(all(v[0] > 0 for v in seen.values()), f'on this map every trail has room for its names even on a phone ({ {k: v[0] for k, v in seen.items()} })')
    check(not ph.errors, f'no console errors on the phone ({ph.errors[:2]})')
    ph.close()
    ph = open_page(br, w=390, h=844, backend=CLS, device_scale_factor=2, is_mobile=True, has_touch=True)
    ph.wait_for_function("document.querySelector('.node.cl-now') !== null")
    zb = ph.evaluate("(() => { const b = document.getElementById('zNow').getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(); return [b.width, b.height, b.left >= s.left, b.bottom <= s.bottom]; })()")
    check(zb[0] >= 36 and zb[1] >= 36 and zb[2] and zb[3], 'on a phone the Now button is a full-size button inside the canvas')
    ph.tap('#zNow')
    ph.wait_for_timeout(900)
    nm = ph.evaluate(NAMES)
    check(nm[0] == 3 and nm[1] == 0 and nm[2] == 0 and nm[3] >= 11, f'and Now shows the three current goals with their names whole and apart ({nm})')
    ph.screenshot(path=str(SHOTS / 'a8-phone-now.png'))
    check(not ph.errors, f'no console errors on the phone with the class layer ({ph.errors[:2]})')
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
        ls = pg.evaluate("[localStorage.getItem('meridian-me-15-18'), localStorage.getItem('meridian-kid')]")
        kid, api = json.loads(ls[1]), pg.evaluate('CFG.progressUrl')
        check(json.loads(ls[0]) == {'key': 'ADAKEYADAKEY'} and set(kid) == {'name', 'code', 'api'} and kid['name'] == 'Ada' and str(kid['code']) == '7342',
              'the key is kept on this device, and name + code are set for the trainers')
        check(kid['api'] == api and re.fullmatch(r'https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec', api) is not None,
              'with them goes the address of the script behind this map’s sheet: the trainers will send her results there')
        check('Signed in as Ada' in pg.locator('#toast').inner_text(), 'she is told she is signed in')
        rings = pg.evaluate("[...document.querySelectorAll('.node.st-done')].map(g => g.__data__.id).sort()")
        check(rings == ['U3.A1', 'U3.K1'], f'the trainer she passed shows as a done ring on both of its goals ({rings})')
        pg.wait_for_function("document.querySelector('.node.cl-covered') !== null")
        check(pg.evaluate(HAS, 'cl-covered') == ['U3.A1', 'U3.K1'] and pg.evaluate(HAS, 'cl-now') == [],
              'the class layer comes from the same sheet: in a group of two, a goal one of them has done is covered')
        check(any(c.startswith('action=class&map=15-18&t=') for c in pg.calls) and not any('action=class' in c and ('key=' in c or 'name=' in c) for c in pg.calls),
              'and the question about the class carries no key and no name, even from a signed-in student')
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
        # while she is typing, the teacher marks a goal as taught and the map hears of it: the card is drawn again
        teach('U1.K1', 'yes')
        pg.evaluate("document.querySelector('#panelBody').dataset.probe = 'old'")
        pg.evaluate('__map.CLASS.refresh(true)')
        pg.wait_for_function("document.querySelectorAll('.node.cl-covered').length === 3")
        keep = pg.evaluate("""(() => { const i = document.querySelector('#panelBody .way[data-task="a:family-genealogical-chart"] input');
          return [i.value, document.activeElement === i, document.querySelectorAll('#panelBody .way').length]; })()""")
        check(pg.evaluate(HAS, 'cl-covered') == ['U1.K1', 'U3.A1', 'U3.K1'] and keep[0] == 'https://docs.google.com/document/d/abc/edit' and keep[1],
              f'a word in Taught? reaches the map, and the link she was typing is still in its field, with the cursor in it ({keep})')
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
        pg.wait_for_function("document.querySelectorAll('.node.cl-covered').length === 4")
        check(pg.evaluate(HAS, 'cl-covered') == ['U1.K1', 'U3.A1', 'U3.K1', 'U6.A2'] and 'COVERED IN CLASS' in pg.evaluate(PANEL),
              'her hand-in makes the goal covered for the class (1 of 2), and the map shows it without a reload')
        done = json.loads(server('/__rows?name=' + DONE))
        r6 = next(r for r in done if r[0] == 'U6.A2')
        check(r6[done[0].index('On the map')] == 'covered' and r6[done[0].index('Done by')] == '1 of 2' and next(r for r in done if r[0] == 'U1.K1')[done[0].index('On the map')] == 'covered',
              'the teacher sees the same in "Completed": the column "On the map" says covered')
        pg.screenshot(path=str(SHOTS / 'b1-handed-in.png'))
        pg.click('#panelBody .undo')
        pg.wait_for_function("document.querySelector('#panelBody .way.st-done') === null")
        check(len(json.loads(server('/__rows?name=Checks'))) == len(rows) - 1, 'Undo takes the row out again')
        pg.wait_for_function("document.querySelectorAll('.node.cl-covered').length === 3")
        check('U6.A2' not in pg.evaluate(HAS, 'cl-covered'), 'and the goal is no longer covered for the class')

        # the teacher gives her a task of her own, then checks it
        row = ['', 'Ada', '', 'U2.A2', 'artefact', 'Home version: photo of the set-up and your graph', '', '', 'https://classroom.google.com/c/xyz', '', '', '', '']
        server('/__append?sheet=Checks&row=' + urllib.parse.quote(json.dumps(row)))
        pg.evaluate("__map.ME.use('ADAKEYADAKEY')")          # what a reload of the map does
        pg.wait_for_function("document.querySelector('.node.st-planned') !== null")
        check(pg.evaluate("[...document.querySelectorAll('.node.st-planned')].map(g => g.__data__.id)") == ['U2.A2'], 'a task the teacher planned for her puts a dashed ring on its goal')
        pg.evaluate('__map.CLASS.refresh(true)')
        pg.wait_for_function("document.querySelector('.node.cl-now') !== null")
        check(pg.evaluate(HAS, 'cl-now') == ['U2.A2'] and pg.locator('#zNow').is_visible(), 'a planned task makes its goal "in class now": a beacon on the map and the Now button')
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

        # the teacher's word is stronger than the count, in both directions
        check(pg.evaluate(HAS, 'cl-covered') == ['U1.K1', 'U2.A2', 'U3.A1', 'U3.K1'], 'checked by the teacher, the goal is covered')
        teach('U3.K1', 'no')
        teach('U4.K1', 'now')
        teach('U4.K2', 'now')
        pg.evaluate('__map.CLASS.refresh(true)')
        pg.wait_for_function("document.querySelectorAll('.node.cl-now').length === 2")
        check(pg.evaluate(HAS, 'cl-covered') == ['U1.K1', 'U2.A2', 'U3.A1'] and pg.evaluate(HAS, 'cl-now') == ['U4.K1', 'U4.K2'],
              '"no" takes a goal off the covered ground whatever the count says; "now" puts a beacon where nothing was recorded yet')
        pg.evaluate("__map.select(null)")
        pg.click('#zNow')
        pg.wait_for_timeout(900)
        nm = pg.evaluate(NAMES)
        check(pg.evaluate(HAS, 'lit') == ['U4.K1', 'U4.K2'] and nm[1] == 0 and nm[2] == 0, f'Now flies to the two goals the teacher marked ({nm})')
        pg.screenshot(path=str(SHOTS / 'b4-now.png'))
        pg.click('#zNow')

        # sign out
        pg.click('#btnMe')
        pg.click('#meOut')
        check(pg.locator('#btnMe').is_hidden() and pg.evaluate("localStorage.getItem('meridian-me-15-18') === null && localStorage.getItem('meridian-kid') === null")
              and pg.evaluate("document.querySelectorAll('.node.st-done, .node.st-checked, .node.st-planned').length") == 0, 'Sign out removes the key, the name and every ring from this device')
        check(pg.evaluate(HAS, 'cl-covered') == ['U1.K1', 'U2.A2', 'U3.A1'] and pg.evaluate(HAS, 'cl-now') == ['U4.K1', 'U4.K2'], 'the class layer stays: it is the same for everyone')
        check(not pg.errors, f'no console errors with the personal layer ({pg.errors[:2]})')
        pg.close()

        # the key stays on the device: the next visit needs no link
        ctx = br.new_context(viewport={'width': 1280, 'height': 800})
        pg = ctx.new_page()
        pg.route('https://script.google.com/**', lambda r: r.fulfill(status=200, content_type='application/json',
                 body=server('/?' + r.request.url.split('?', 1)[1])))
        pg.goto(PAGE + '#me=BRSKEYBRSKEY&U3.K1')
        pg.wait_for_function("window.__map && __map.ME.state() === 'on'")
        check(pg.evaluate('location.hash') == '#read-copy-build' and pg.evaluate('__map.S.sel.id') == 'U3.K1', 'a link with a key and a goal opens the goal and drops the key')
        pg.goto(PAGE)
        pg.wait_for_function("window.__map && __map.ME.state() === 'on'")
        check(pg.locator('#btnMe').inner_text() == '👤 Boris' and 'Signed in' not in pg.locator('#toast').text_content(), 'on the next visit he is still signed in, without a link and without a greeting')
        check('Zoom in' in pg.locator('#toast').text_content(), 'a first plain visit on a device says once where the names are')
        pg.goto(PAGE)
        pg.wait_for_function("window.__map && __map.ME.state() === 'on'")
        check(pg.locator('#toast').is_hidden(), 'and does not say it again')
        ctx.close()

        # a visitor without any link sees the same class layer and nothing personal
        pg = open_page(br, backend='mock')
        pg.wait_for_function("document.querySelector('.node.cl-now') !== null")
        check(pg.evaluate(HAS, 'cl-covered') == ['U1.K1', 'U2.A2', 'U3.A1'] and pg.evaluate(HAS, 'cl-now') == ['U4.K1', 'U4.K2'] and pg.locator('#btnMe').is_hidden()
              and pg.evaluate("document.querySelectorAll('.node.st-done, .node.st-checked, .node.st-planned').length") == 0,
              'a visitor without a link sees where the class is, and no ring, name or check of any student')
        check(all(c.startswith('action=class&map=15-18&t=') for c in pg.calls), 'and has asked the server for nothing else')
        got = json.loads(server('/?action=class&map=15-18'))
        check(sorted(got) == ['covered', 'map', 'now', 'ok', 'v'] and 'Ada' not in json.dumps(got) and 'Boris' not in json.dumps(got), 'what the server sends for that is goal codes only')
        pg.close()

        # a trainer opened on the same device reports to the address the map left there, and the result lands on its goal in her sheet
        ctx = br.new_context(viewport={'width': 1280, 'height': 800})
        sent = []

        def to_sheet(r):
            q = r.request.url.split('?', 1)[1]
            if 'type=trainer' in q:
                sent.append(r.request.url)
            with urllib.request.urlopen(f'http://127.0.0.1:{PORT}/?{q}') as resp:
                r.fulfill(status=200, content_type='application/json', body=resp.read().decode('utf-8'))
        ctx.route('https://script.google.com/**', to_sheet)
        mp = ctx.new_page()
        mp.goto(PAGE + '#me=adak-eyad-akey')
        mp.wait_for_function('window.__map !== undefined')
        mp.wait_for_function("__map.ME.state() === 'on'")
        api = mp.evaluate('CFG.progressUrl')
        tp = ctx.new_page()
        tp.goto('file://' + str(REPO / 'readthemirror.html'))
        tp.wait_for_load_state('load')
        there = json.loads(tp.evaluate("localStorage.getItem('meridian-kid')") or '{}')
        tp.evaluate('awardTrainer()')
        tp.wait_for_timeout(700)
        rows = json.loads(server('/__rows?name=Checks'))
        head = rows[0]
        mine = [r for r in rows[1:] if r[head.index('Student')] == 'Ada' and r[head.index('Goal')] == 'U3.A2']
        check(there.get('api') == api and len(sent) == 1 and sent[0].split('?')[0] == api and len(mine) == 1
              and mine[0][head.index('By')] == 'trainer' and mine[0][head.index('Status')] == 'done',
              f'a trainer passed on the same device is written to her sheet, on its goal U3.A2, with no sign-in of its own ({len(sent)} call, {len(mine)} row)')
        ctx.close()

        # a device that signed in before 21 Dec 2026 holds the key under the old name, shared by all maps: it is moved, not lost
        ctx = br.new_context(viewport={'width': 1280, 'height': 800})
        ctx.add_init_script("if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('meridian-me', JSON.stringify({ key: 'ADAKEYADAKEY' })); }")
        ctx.route('https://script.google.com/**', lambda r: r.fulfill(status=200, content_type='application/json',
                  body=urllib.request.urlopen(f"http://127.0.0.1:{PORT}/?{r.request.url.split('?', 1)[1]}").read().decode('utf-8')))
        op = ctx.new_page()
        op.goto(PAGE)
        op.wait_for_function('window.__map !== undefined')
        op.wait_for_function("__map.ME.state() === 'on'")
        check(op.evaluate("[localStorage.getItem('meridian-me'), localStorage.getItem('meridian-me-15-18')]") == [None, '{"key":"ADAKEYADAKEY"}']
              and op.locator('#btnMe').inner_text() == '👤 Ada', 'a key kept under the old name (one for all maps) is moved to this map’s own record, and the student stays signed in')
        ctx.close()

        # a wrong key
        pg = open_page(br, PAGE + '#me=WRONGWRONGWRONG', backend='mock')
        pg.wait_for_function("document.getElementById('toast').textContent.includes('not valid')")
        check(pg.locator('#btnMe').is_hidden() and pg.evaluate("localStorage.getItem('meridian-me-15-18')") is None, 'a key the sheet does not know is refused and forgotten')
        pg.close()

        # =========================== C. a student's own trail and modules ===========================
        # A material is "opened" here without leaving the page: the click is noted, the new tab is not opened.
        STAY = "document.addEventListener('click', e => { if (e.target.closest('a[target=_blank]')) e.preventDefault(); }, true)"
        tab = lambda name: json.loads(server('/__rows?name=' + urllib.parse.quote(name)))

        def sent(page):
            """What the page has noted goes to the script now (it would go by itself every twenty seconds)."""
            page.evaluate('__map.TRACK.flush()')
            page.wait_for_function('!__map.TRACK.busy() && __map.TRACK.pending() === 0')
            page.wait_for_timeout(250)

        def visits(who='Ada'):
            v = tab('Visits')
            if not v:
                return {}
            h = v[0]
            return {r[h.index('Node')]: {k: r[h.index(k)] for k in ('Opens', 'Days', 'Materials', 'Materials opened', 'Kind', 'Name')} for r in v[1:] if r[0] == who}

        pg = open_page(br, PAGE + '#me=ADAKEYADAKEY', backend='mock')
        pg.wait_for_function("__map.ME.state() === 'on'")
        pg.evaluate(STAY)
        ask = pg.locator('#popAsk').inner_text()
        check(pg.locator('#popAsk').is_visible() and 'Nothing is noted until you say so' in ask and 'Other students do not see it' in ask and 'Your teacher sees it too' in ask
              and pg.locator('#btnMe').inner_text() == '👤 Ada', 'a signed-in student is asked once, in plain words, whether to keep a trail of their own: what is noted, who sees it, how to stop it')
        pg.evaluate("__map.select('node', 'U3.K1')")
        pg.locator('#panelBody .way a[data-mt]').first.click()
        check(pg.evaluate('__map.TRACK.pending()') == 0 and tab('Visits') is None and not any('action=seen' in c for c in pg.calls),
              'until she answers, nothing is noted and nothing is sent: not a card opened, not a material followed')
        check(pg.locator('#mine').count() == 1 and pg.locator('#mine [data-modnew]').is_visible() and 'You opened' not in pg.locator('#mine').inner_text(),
              'the card offers modules all the same (a module is her own statement), and says nothing about visits')
        pg.evaluate("__map.select('node', 'U6.S6')")
        wolf = pg.locator('#panelBody a.lnk[data-mt]').first
        check(pg.locator('#mine').count() == 1 and pg.locator('#mine [data-modnew]').is_visible() and wolf.get_attribute('data-mk') == 'trainer'
              and wolf.get_attribute('data-mt').startswith('Yellowstone wolf project'),
              'a station built from a student’s answers has the same block, and its trainer counts as a material like any other')
        pg.evaluate("__map.select('node', 'U3.K1')")
        pg.screenshot(path=str(SHOTS / 'c1-asked-once.png'))
        pg.click('#askYes')
        pg.wait_for_function('__map.ME.track().on === true')
        check(pg.locator('#popAsk').is_hidden() and pg.locator('#btnMe').inner_text() == '👤 Ada ●' and 'Your trail is on' in pg.locator('#toast').inner_text(),
              '“Start my trail” switches it on: the question goes away, and a dot beside her name says it is on')

        pg.evaluate("__map.select(null)")
        for nid in ('U3.K1', 'U3.K3', 'U6.S1'):
            pg.evaluate(f"__map.select('node', '{nid}')")
            pg.wait_for_timeout(120)
        pg.evaluate("__map.select('node', 'U3.K1')")                      # the same card again within ten minutes: one visit, not two
        way = pg.locator('#panelBody .way a[data-mt]').first
        way.click()
        way.click()                                                        # the same material twice in a row: once
        vid = pg.locator('#watch a[data-mt]').first
        vid_name, vid_kind = vid.get_attribute('data-mt'), vid.get_attribute('data-mk')
        vid.click()
        check(pg.evaluate('__map.TRACK.pending()') == 5 and not any('action=seen' in c for c in pg.calls), 'three cards and two materials are noted, and wait to be sent together')
        sent(pg)
        got = visits()
        check(sorted(got) == ['U3.K1', 'U3.K3', 'U6.S1'] and got['U3.K1']['Opens'] == 1 and got['U3.K1']['Days'] == 1 and got['U3.K1']['Materials'] == 2
              and got['U3.K3']['Materials'] == 0 and got['U6.S1']['Kind'] == 'station' and got['U6.S1']['Name'] == "Bacteria's Defense",
              f"the sheet has one row per station she opened, a student station among them ({ {k: (v['Opens'], v['Materials']) for k, v in got.items()} })")
        check(got['U3.K1']['Materials opened'] == f'Build the Protein (trainer); {vid_name} ({vid_kind})',
              f"with the materials by name and kind, a trainer and a video: {got['U3.K1']['Materials opened']}")
        check(sum('action=seen' in c for c in pg.calls) == 1 and all('ADAKEYADAKEY' in c for c in pg.calls if 'action=seen' in c), 'all of it went in one request, under her own key')
        check('You opened this 1 time on 1 day, and 2 materials from it.' in pg.locator('#mine').inner_text(), 'her card of that station now says what her trail holds on it')
        check(pg.evaluate("__map.myTrails().length") == 0, 'one station with materials is no trail yet')
        pg.evaluate("__map.select('node', 'U3.K3')")
        pg.locator('#panelBody .way a[data-mt]').first.click()
        sent(pg)
        check(pg.evaluate("__map.myTrails().map(t => [t.id, t.steps])") == [['my:interest', ['U3.K1', 'U3.K3']]],
              'two stations she did more on than open once make her interest trail, the one with more materials first; a station only opened is not on it')
        pg.evaluate("__map.select(null)")
        pg.click('#btnTrails')
        pop = pg.locator('#popTrails').inner_text()
        check(pop.upper().startswith('YOURS') and '🧭 My interest trail' in pop and 'Only you and your teacher see it · 2 stops' in pop and 'TRAILS OF THE MAP' in pop.upper()
              and pg.locator('#popTrails .trow').count() == 1 + pg.evaluate('DATA.trails.length'), 'her own trail stands first in the list of trails, above the trails of the map')
        pg.screenshot(path=str(SHOTS / 'c2-trails-list.png'))
        pg.click('#popTrails [data-trail="my:interest"]')
        pg.wait_for_timeout(900)
        check(pg.locator('#trailbar.mine').is_visible() and pg.locator('#tbName').inner_text() == '🧭 My interest trail' and pg.locator('#tbPos').inner_text() == '2 stops'
              and pg.locator('path.trailpath.mine').count() == 1 and pg.locator('g.trailnum.mine').count() == 2, 'walking it draws it in its own colour, with numbered stops')
        check(pg.evaluate('location.hash') == '', 'and the address of the page does not name it')
        pg.screenshot(path=str(SHOTS / 'c3-interest-trail.png'))
        pg.click('#tbNext')
        pg.wait_for_timeout(700)
        pg.click('#tbNext')
        pg.wait_for_timeout(700)
        check(pg.locator('#tbPos').inner_text().startswith('Stop 2 of 2') and pg.locator('#tbDesc').inner_text() == 'You opened this 1 time on 1 day, and 1 material from it.'
              and pg.evaluate('location.hash') == '' and pg.evaluate('__map.TRACK.pending()') == 0,
              'each stop says what her record holds on it; walking her own trail notes nothing and still leaves the address bare')
        pg.click('#tbEnd')
        pg.evaluate("__map.select(null)")
        pg.close()

        # coming back on another day counts most: the teacher's sheet is told the last visit was two days ago, and she opens the station again
        v = tab('Visits')
        row = next(i for i, r in enumerate(v) if r[0] == 'Ada' and r[v[0].index('Node')] == 'U3.K3') + 1
        server(f"/__set?sheet=Visits&r={row}&c={v[0].index('Last') + 1}&v=2026-12-01")
        pg = open_page(br, PAGE + '#me=ADAKEYADAKEY', backend='mock')          # another device: nothing is kept there from before
        pg.wait_for_function("__map.ME.state() === 'on'")
        pg.evaluate(STAY)
        check(pg.locator('#popAsk').is_hidden() and pg.locator('#btnMe').inner_text() == '👤 Ada ●', 'on her next visit, from another device, she is not asked again and her trail is still on')
        pg.evaluate("__map.select('node', 'U3.K3')")
        sent(pg)
        check(visits()['U3.K3']['Days'] == 2 and visits()['U3.K3']['Opens'] == 2 and pg.evaluate("__map.myTrails()[0].steps") == ['U3.K3', 'U3.K1'],
              'a station opened again on another day has two days, and now leads her interest trail')

        # modules: stations she wants more of, put together by hand
        pg.click('#mine [data-modnew]')
        pg.fill('#mine .modnew input', '=Genes; and ~medicine')
        pg.press('#mine .modnew input', 'Enter')
        pg.wait_for_function('__map.ME.modules().length === 1')
        mo = tab('Modules')
        check(mo[1][:4] == ['Ada', '15-18', 'Genes and medicine', 'U3.K3'] and pg.evaluate(HAS, 'in-mod') == ['U3.K3'],
              'a module is made from the card of a station: it is in the sheet under the name she gave (without the signs a sheet could misread), and the station carries a star')
        pg.evaluate("__map.select('node', 'U6.S1')")
        chip = pg.locator('#mine [data-mod="0"]')
        check(chip.inner_text() == '+ Genes and medicine' and chip.get_attribute('aria-pressed') == 'false', 'on another station the module is offered as a chip')
        chip.click()
        pg.wait_for_function('__map.ME.modules()[0].nodes.length === 2')
        check(pg.locator('#mine [data-mod="0"]').inner_text() == '★ Genes and medicine' and pg.evaluate(HAS, 'in-mod') == ['U3.K3', 'U6.S1'] and tab('Modules')[1][3] == 'U3.K3, U6.S1',
              'pressing it adds the station: a goal and a student station now sit in one module')
        pg.click('#mine [data-modnew]')
        pg.fill('#mine .modnew input', 'genes AND medicine')
        pg.click('#mine [data-modmake]')
        check('already have a module with this name' in pg.locator('#modErr').inner_text() and len(tab('Modules')) == 2, 'a second module of the same name is refused, in words')
        pg.screenshot(path=str(SHOTS / 'c4-card-with-module.png'))
        pg.evaluate("__map.select(null)")
        pg.click('#btnTrails')
        check('★ Genes and medicine' in pg.locator('#popTrails').inner_text() and pg.locator('#popTrails .trow.mine').count() == 2, 'the module stands with her own trails')
        pg.click('#popTrails [data-trail="my:m:Genes and medicine"]')
        pg.wait_for_timeout(800)
        check(pg.locator('#tbName').inner_text() == '★ Genes and medicine' and pg.locator('g.trailnum.mine').count() == 2 and pg.evaluate('location.hash') == '', 'and can be walked like a trail')
        pg.click('#tbEnd')
        before = pg.evaluate('__map.TRACK.pending()')
        pg.evaluate("__map.startTrail('my:interest', 2)")                # its second stop is a station whose card was not opened on this device yet
        pg.wait_for_timeout(700)
        check(pg.evaluate('__map.S.sel.id') == 'U3.K1' and pg.evaluate('__map.TRACK.pending()') == before,
              'a card opened by walking her own trail is not noted as a visit: the trail does not feed itself')
        pg.evaluate('__map.endTrail()')
        pg.evaluate("__map.select(null)")
        tr = tab('Tracks 15–18')
        ada = next(r for r in tr if r[0] == 'Ada')
        check(tr[0] == ['Student', 'Trail recording', 'Last visit', 'Interest trail (most returned-to first)', 'Materials opened most', 'Modules'] and ada[1].startswith('on (since ')
              and ada[3].split('\n')[0].startswith('1. Switches, scissors, photocopiers [U3.K3] · 2 days') and 'Build the Protein (trainer)' in ada[4]
              and ada[5] == "★ Genes and medicine: Switches, scissors, photocopiers [U3.K3]; Bacteria's Defense [U6.S1]",
              'the teacher’s table has her row: recording on, her interest trail strongest first, the materials, and the module')
        it = tab('Interest 15–18')
        check(it[0] == ['Node', 'Unit', 'Kind', 'Name', 'Returned to by', 'In modules of', 'Ada', 'Boris'] and it[1][0] == 'U3.K3' and it[1][4] == 1 and it[1][5] == 1 and '★ Genes and medicine' in it[1][6] and it[1][7] == '',
              'and the table by station puts first the one she came back to and put into a module')

        # under her name: the module can be renamed and deleted, the trail paused and erased
        pg.click('#btnMe')
        me = pg.locator('#popMe').inner_text()
        check('Recording is on since' in me and 'It does not note how long you stay' in me and '★ Genes and medicine' in me and "Switches, scissors, photocopiers · Bacteria's Defense" in me,
              'under her name she finds what is noted and who sees it, and her modules with their stations')
        pg.screenshot(path=str(SHOTS / 'c5-under-her-name.png'))
        pg.click('#popMe [data-rename="0"]')
        pg.fill('#popMe .modnew input', 'Editing genes')
        pg.press('#popMe .modnew input', 'Enter')
        pg.wait_for_function("__map.ME.modules()[0].name === 'Editing genes'")
        check(tab('Modules')[1][2] == 'Editing genes' and tab('Modules')[1][3] == 'U3.K3, U6.S1', 'a module can be renamed; its stations stay')
        waiting = pg.evaluate('__map.TRACK.pending()')              # the station she opened a moment ago, noted and not yet sent
        pg.click('#popMe [data-track="0"]')
        pg.wait_for_function('__map.ME.track().on === false')
        check(pg.locator('#btnMe').inner_text() == '👤 Ada' and 'Recording is off' in pg.locator('#popMe').inner_text(), 'Pause switches recording off: the dot is gone')
        check(waiting == 1 and pg.evaluate('__map.TRACK.pending()') == 0 and 'U6.S1' in visits() and visits()['U6.S1']['Opens'] == 1,
              'what was noted in the last seconds and not yet sent is dropped with the pause, not sent after it')
        pg.evaluate("__map.select('node', 'U1.K1')")
        mine = pg.locator('#mine').inner_text()
        check(pg.evaluate('__map.TRACK.pending()') == 0 and 'U1.K1' not in visits() and 'Add to a module' in mine and 'You opened' not in mine and 'paused' not in mine,
              'while paused a card opened is not noted, and its card says nothing about visits')
        pg.evaluate("__map.select('node', 'U3.K3')")
        check('You opened this 2 times on 2 days' in pg.locator('#mine').inner_text() and 'Recording is paused.' in pg.locator('#mine').inner_text()
              and next(r for r in tab('Tracks 15–18') if r[0] == 'Ada')[1] == 'paused', 'what was noted before stays, she still sees it, and the teacher’s table says “paused”')
        pg.evaluate("__map.select(null)")
        if pg.locator('#popMe').is_hidden():
            pg.click('#btnMe')
        er = pg.locator('#popMe [data-erase]')
        er.click()
        check('Press again' in er.inner_text() and len(visits()) == 3, 'erasing asks twice')
        er.click()
        pg.wait_for_function('__map.ME.visits().length === 0')
        check(visits() == {} and pg.evaluate("__map.myTrails().map(t => t.id)") == ['my:m:Editing genes'] and len(tab('Modules')) == 2,
              'then her record is gone from the sheet and her interest trail from the map; the module stays')
        d = pg.locator('#popMe [data-delmod="0"]')
        d.click()
        d.click()
        pg.wait_for_function('__map.ME.modules().length === 0')
        check(len(tab('Modules')) == 1 and pg.evaluate(HAS, 'in-mod') == [] and 'None yet' in pg.locator('#popMe').inner_text(), 'a module is deleted after a second press: its row and its stars go')
        check(not pg.errors, f'no console errors through all of this ({pg.errors[:2]})')
        pg.close()

        # the other student of the group never answered: nothing of his is noted, and nothing of hers is his to see
        pg = open_page(br, PAGE + '#me=BRSKEYBRSKEY', backend='mock')
        pg.wait_for_function("__map.ME.state() === 'on'")
        pg.click('#askNo')
        pg.wait_for_function('__map.ME.track().seen === true')
        pg.evaluate("__map.select('node', 'U3.K3')")
        check(pg.locator('#popAsk').is_hidden() and pg.locator('#btnMe').inner_text() == '👤 Boris' and pg.evaluate('__map.TRACK.pending()') == 0 and visits('Boris') == {}
              and 'You opened' not in pg.locator('#mine').inner_text() and pg.evaluate('__map.ME.visits().length') == 0,
              '“Not now” is an answer too: he is not asked again, nothing is noted, and his card shows nothing of another student’s trail')
        check(next(r for r in tab('Tracks 15–18') if r[0] == 'Boris')[1] == 'off (said “not now”)', 'the teacher’s table says he chose not to')
        pg.close()

        # on a phone the question fits the screen
        ph = br.new_page(viewport={'width': 390, 'height': 780}, has_touch=True, is_mobile=True)
        ph.route('https://script.google.com/**', lambda r: r.fulfill(status=200, content_type='application/json',
                 body=urllib.request.urlopen(f"http://127.0.0.1:{PORT}/?{r.request.url.split('?', 1)[1]}").read().decode('utf-8')))
        server('/?key=ADAKEYADAKEY&map=15-18&action=track&on=0')
        ph.add_init_script("localStorage.setItem('meridian-me-15-18', JSON.stringify({ key: 'ADAKEYADAKEY' }))")
        ph.goto(PAGE)
        ph.wait_for_function("window.__map && __map.ME.state() === 'on'")
        ph.evaluate("__map.select('node', 'U3.K3')")
        ph.wait_for_timeout(500)
        box = ph.evaluate("(() => { const r = document.getElementById('mine').getBoundingClientRect(), p = document.getElementById('panel').getBoundingClientRect(); return [r.left >= p.left, r.right <= p.right + 1]; })()")
        check(box == [True, True] and ph.locator('#mine [data-modnew]').count() == 1, 'on a phone the student’s block sits inside the card')
        ph.close()
    finally:
        node.terminate()

    # a script of version 2 that knows nothing of tracks yet (the one in the sheet until the teacher installs this edition)
    pg = br.new_page(viewport={'width': 1440, 'height': 900})
    pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    pg.route('https://script.google.com/**', lambda r: r.fulfill(status=200, content_type='application/json',
             body='{"ok":true,"v":2,"map":"15-18","covered":[],"now":[]}' if 'action=class' in r.request.url
             else '{"ok":true,"v":2,"name":"Ada","code":"7342","group":"15-18","map":"15-18","keys":[],"checks":[]}'))
    pg.goto(PAGE + '#me=ADAKEYADAKEY')
    pg.wait_for_function("window.__map && __map.ME.state() === 'on'")
    pg.evaluate("__map.select('node', 'U3.K1')")
    pg.click('#btnTrails')
    check(pg.locator('#popAsk').is_hidden() and pg.locator('#mine').count() == 0 and pg.evaluate('__map.TRACK.pending()') == 0 and not pg.evaluate('__map.ME.tracks()')
          and pg.locator('#popTrails').inner_text().upper().startswith('TRAILS') and pg.locator('#trkKey').is_hidden() and not pg.errors,
          'while the script behind the map is the earlier edition, nothing of this shows: no question, no block in the card, no trails of her own, nothing noted')
    pg.close()

    # the script behind the map is still version 1 (until the teacher updates it)
    pg = open_page(br, PAGE + '#me=ADAKEYADAKEY')
    pg.wait_for_function("__map.ME.state() === 'old'")
    check('not switched on yet' in pg.locator('#toast').inner_text() and pg.evaluate("localStorage.getItem('meridian-me-15-18')") is not None,
          'with the old script the map says personal checks are not switched on yet, and keeps the key for later')
    check(pg.evaluate("document.querySelectorAll('.node.st-done').length") == 0 and not pg.errors, 'and the map itself works as for any visitor')
    check(pg.evaluate("document.querySelectorAll('.classlayer *').length") == 0 and pg.locator('#zNow').is_hidden(), 'without a class layer')
    pg.evaluate("__map.select('node', 'U6.A2')")
    check(pg.locator('#panelBody .wact').count() == 0, 'no hand-in control is offered that could not be saved')
    pg.close()

    # the progress server does not answer at all
    pg = open_page(br, PAGE + '#me=ADAKEYADAKEY', backend='down')
    pg.wait_for_function("__map.ME.state() === 'down'", timeout=20000)
    check('does not answer' in pg.locator('#toast').inner_text() and pg.evaluate("localStorage.getItem('meridian-me-15-18')") is not None, 'with no server at all the map says so and still works')
    pg.close()

    br.close()

print('\nFAILURES:', len(fails))
for f in fails:
    print(' -', f)
print('pictures in', SHOTS)
sys.exit(1 if fails else 0)
