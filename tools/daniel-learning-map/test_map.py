#!/usr/bin/env python3
"""Checks on the learning map: counts, the opening state, every interactive state,
that no label sits on another, and that the page asks for nothing from outside
except the web font and d3.

    python3 tools/daniel-learning-map/test_map.py

Needs: pip install playwright; playwright install chromium. Pictures go to the temp folder.
Run build.py first: the test reads the page in the repo root.
"""
import pathlib
import re
import sys
import tempfile

from playwright.sync_api import sync_playwright

REPO = pathlib.Path(__file__).resolve().parents[2]
PAGE = next(REPO.glob('*learning-map.html'))
SHOTS = pathlib.Path(tempfile.gettempdir()) / 'learning-map-shots'
SHOTS.mkdir(parents=True, exist_ok=True)
fails = []


def check(cond, msg):
    print(('  ok: ' if cond else 'FAIL: ') + msg)
    if not cond:
        fails.append(msg)


# footprints (icon + label) of the stops and the unit names, in screen pixels
OVERLAPS = """() => {
  const rects = [...document.querySelectorAll('g.node')].map(g => {
    const a = g.querySelector('.shape').getBoundingClientRect(), b = g.querySelector('text.lbl').getBoundingClientRect();
    return {id: g.__data__.id, l: Math.min(a.left, b.left), r: Math.max(a.right, b.right), t: Math.min(a.top, b.top), b: Math.max(a.bottom, b.bottom)};
  });
  const caps = [...document.querySelectorAll('text.ucap')].map(t => { const b = t.getBoundingClientRect(); return {id: 'name:' + t.textContent, l: b.left, r: b.right, t: b.top, b: b.bottom}; });
  const hit = (p, q) => Math.min(p.r, q.r) - Math.max(p.l, q.l) > 1 && Math.min(p.b, q.b) - Math.max(p.t, q.t) > 1;
  const all = rects.concat(caps), out = [];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (hit(all[i], all[j])) out.push(all[i].id + ' x ' + all[j].id);
  const card = document.getElementById('graphCard').getBoundingClientRect();
  const outside = all.filter(r => r.l < card.left - 1 || r.r > card.right + 1 || r.t < card.top - 1 || r.b > card.bottom + 1).map(r => r.id);
  return {overlaps: out, outside};
}"""
VIS = "k => [...document.querySelectorAll('path.link.' + k)].filter(p => p.parentNode.style.display !== 'none').length"
DIM = "() => document.querySelectorAll('g.node.dim').length"


def open_page(br, w, h, **kw):
    pg = br.new_page(viewport={'width': w, 'height': h}, **kw)
    pg.errors, pg.asked = [], []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    pg.on('console', lambda m: pg.errors.append(m.text) if m.type == 'error' else None)
    pg.on('request', lambda r: pg.asked.append(r.url))
    pg.goto('file://' + str(PAGE))
    pg.wait_for_function('window.__S && window.__S().settled')
    pg.wait_for_timeout(700)    # the fit transition
    return pg


with sync_playwright() as p:
    br = p.chromium.launch()

    # ---------------- the opening state ----------------
    pg = open_page(br, 1440, 960)
    D = pg.evaluate("""() => ({n: DATA.nodes.length, u: DATA.edges.filter(e => e.type === 'unit').length,
        c: DATA.edges.filter(e => e.type === 'cross').length, t: DATA.trails.length,
        l: Object.keys(DATA.lessons).length, units: Object.keys(DATA.units).length,
        started: DATA.nodes.filter(n => n.status !== 'done').length,
        badged: DATA.nodes.filter(n => n.links.length).length})""")
    print('data:', D)
    check(pg.locator('meta[name="robots"]').get_attribute('content') == 'noindex, nofollow', 'the page asks not to be indexed')
    check(pg.locator('g.node').count() == D['n'], f"{D['n']} stops drawn")
    check(pg.locator('#legend .uchip').count() == D['units'], f"{D['units']} unit chips")
    check(pg.locator('text.ucap').count() == D['units'], 'every unit has its name on the map')
    check(pg.locator('#trails .ghost').count() == D['t'], f"{D['t']} trail buttons")
    check(pg.locator('#lessonSel option').count() == D['l'] + 1, 'the lesson picker lists every lesson')
    hint = pg.locator('#hint').inner_text()
    check(hint == f"{D['n']} stops · {D['u']} links · {D['c']} bridges", f'count line: "{hint}"')
    check(pg.locator('g.node a.badge-link').count() == D['badged'], f"{D['badged']} stops carry a badge")
    check(pg.locator('g.node .shape.started, g.node .shape.ahead').count() == D['started'], f"{D['started']} stops drawn as not finished")
    check(pg.locator('#btnCross').inner_text() == 'Cross-unit bridges: off', 'bridges start hidden')
    check(pg.evaluate(VIS, 'cross') == 0, 'no bridge is drawn when the map opens')
    check(pg.evaluate(VIS, 'unit') == D['u'], 'all solid links are drawn')
    ov = pg.evaluate(OVERLAPS)
    check(not ov['overlaps'], f"no stop or unit name sits on another: {ov['overlaps']}")
    check(not ov['outside'], f"the whole map fits inside the card: {ov['outside']}")
    # the school's maps are nowhere on the page
    links = pg.evaluate("() => [...document.querySelectorAll('a[href]')].map(a => a.href)")
    check(not [u for u in links if 'goals-map' in u], f"nothing links to a Science Map: {[u for u in links if 'goals-map' in u]}")
    check(pg.locator('.gchip').count() == 0, 'no goal chips in the unit cards')

    # the same layout on every visit
    pos1 = pg.evaluate("() => DATA.nodes.map(n => [Math.round(n.x), Math.round(n.y)])")
    pg.reload(); pg.wait_for_function('window.__S && window.__S().settled'); pg.wait_for_timeout(700)
    check(pg.evaluate("() => DATA.nodes.map(n => [Math.round(n.x), Math.round(n.y)])") == pos1, 'the layout is the same after a reload')
    pg.screenshot(path=str(SHOTS / 'map-overview.png'))
    # only the font and d3 come from outside
    outside = sorted({re.sub(r'^(https?://[^/]+).*', r'\1', u) for u in pg.asked if u.startswith('http')})
    check(set(outside) <= {'https://fonts.googleapis.com', 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com'},
          f'nothing is fetched or sent except the font and d3: {outside}')

    # ---------------- bridges ----------------
    pg.click('#btnCross')
    check(pg.evaluate(VIS, 'cross') == D['c'], f"the button shows all {D['c']} bridges")
    check(pg.locator('#btnCross').inner_text() == 'Cross-unit bridges: on', 'button then reads "on"')
    pg.screenshot(path=str(SHOTS / 'map-bridges-on.png'))

    # ---------------- panels ----------------
    pg.evaluate("select('node', 'U3.I1')")
    txt = pg.locator('#panelBody').inner_text()
    check('One cell = one factory' in txt and 'Lesson:' in txt and 'question 9 of 9' in txt,
          'a stop shows its text, its lesson and its review question')
    check('Nearest goal' not in txt, 'and no nearest goal: this map does not point at the school maps')
    href = pg.locator('#panelBody a.lnk').first.get_attribute('href')
    check(href.endswith('materials/dna-slides.pdf#page=2'), f'its badge opens the right slide: {href}')
    pg.screenshot(path=str(SHOTS / 'panel-stop.png'))
    pg.evaluate("select('node', 'U7.I5')")
    txt = pg.locator('#panelBody').inner_text()
    check('IN PROGRESS' in txt.upper() and 'screen 08' in txt, 'a simulator stop is marked in progress and names its screen')
    hrefs = pg.evaluate("() => [...document.querySelectorAll('#panelBody a.lnk')].map(a => a.getAttribute('href'))")
    check(hrefs[0].endswith('copycode-simulator.html#world-08'), f'and opens that screen: {hrefs[0]}')
    pg.evaluate("select('node', 'U6.I5')")
    check(pg.locator('#panelBody .slot').count() == 1, 'a stop whose deck is not on the site says so')
    eid = pg.evaluate("() => DATA.edges.find(e => e.s === 'U3.I1' && e.t === 'U6.I1').eid")
    pg.evaluate(f"select('edge', '{eid}')")
    txt = pg.locator('#panelBody').inner_text()
    check('CROSS-UNIT BRIDGE' in txt.upper() and 'Red blood cells' in txt, 'a bridge shows why it is there')
    pg.screenshot(path=str(SHOTS / 'panel-bridge.png'))
    pg.keyboard.press('Escape')
    check('open' not in (pg.locator('#panel').get_attribute('class') or ''), 'Escape closes the panel')

    # ---------------- trail, lesson, unit ----------------
    steps = pg.evaluate("() => DATA.trails[0].steps.length")
    pg.click('#trails .ghost >> nth=0')
    check(pg.locator('.trailnum').count() == steps, f'the first trail numbers its {steps} stops')
    check(pg.evaluate(DIM) == D['n'] - steps, 'the other stops dim on a trail')
    pg.screenshot(path=str(SHOTS / 'trail.png'))
    pg.select_option('#lessonSel', 'cosmic')
    n_cosmic = pg.evaluate("() => DATA.nodes.filter(n => n.lesson === 'cosmic').length")
    check(pg.evaluate("() => window.__S().activeTrail") is None, 'picking a lesson switches the trail off')
    check(pg.evaluate(DIM) == D['n'] - n_cosmic, f'the lesson lights up its {n_cosmic} stops')
    pg.screenshot(path=str(SHOTS / 'lesson.png'))
    pg.select_option('#lessonSel', '')
    n_u7 = pg.evaluate("() => DATA.nodes.filter(n => n.unit === 7).length")
    pg.click('#legend .uchip[data-unit="7"]')
    check(pg.evaluate(DIM) == n_u7, f'a unit chip switches off its {n_u7} stops')
    pg.click('#btnReset'); pg.wait_for_timeout(700)
    check(pg.evaluate(DIM) == 0 and pg.evaluate(VIS, 'cross') == 0 and pg.locator('#btnCross').inner_text() == 'Cross-unit bridges: off',
          'Reset view returns to the opening state')

    # ---------------- the text under the map ----------------
    check(pg.locator('.ucard').count() == D['units'], 'one card per unit under the map')
    check(pg.locator('.matrix tbody tr').count() == D['l'], 'one row per lesson in the table')
    total = pg.locator('.matrix tfoot td.mtot').last.inner_text()
    check(total == str(D['n']), f'the table adds up to all stops ({total})')
    n_u5 = pg.evaluate("() => DATA.nodes.filter(n => n.unit === 5).length")
    pg.evaluate("() => document.querySelector('.ushow[data-unit=\"5\"]').click()"); pg.wait_for_timeout(1300)
    check(pg.evaluate(DIM) == D['n'] - n_u5, '"Show on the map" leaves only that unit lit')
    check(pg.evaluate("() => Math.abs(document.getElementById('stage').getBoundingClientRect().top) < 40"), 'and scrolls back to the map')
    pg.screenshot(path=str(SHOTS / 'unit-shown.png'))
    pg.evaluate("() => document.querySelector('.mlesson[data-lesson=\"malaria\"]').click()"); pg.wait_for_timeout(1300)
    check(pg.evaluate("() => window.__S().activeLesson") == 'malaria' and pg.locator('#lessonSel').input_value() == 'malaria',
          'a row of the table lights up its lesson')
    pg.click('#btnReset'); pg.wait_for_timeout(500)
    pg.screenshot(path=str(SHOTS / 'page-full.png'), full_page=True)
    check(not pg.errors, f'no errors on the page: {pg.errors}')
    pg.close()

    # ---------------- tablet and phone ----------------
    for name, w, h in (('tablet-landscape', 1180, 820), ('tablet-portrait', 820, 1180), ('phone', 390, 844)):
        pg = open_page(br, w, h, is_mobile=True, has_touch=True, device_scale_factor=2)
        ov = pg.evaluate(OVERLAPS)
        check(not ov['outside'], f"{name}: the map fits inside its card: {ov['outside']}")
        check(pg.evaluate('() => document.documentElement.scrollWidth <= window.innerWidth + 1'), f'{name}: no sideways scroll')
        pg.evaluate("document.getElementById('stage').scrollIntoView()")
        pg.screenshot(path=str(SHOTS / f'{name}.png'))
        check(not pg.errors, f'{name}: no errors: {pg.errors}')
        pg.close()

    br.close()

print('\npictures:', SHOTS)
if fails:
    print(f'\n{len(fails)} FAILED')
    sys.exit(1)
print('\nall checks passed')
