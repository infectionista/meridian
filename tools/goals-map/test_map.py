#!/usr/bin/env python3
"""Checks on the two Science Maps: the student stations on 11-14 (verbatim text, no module labels,
one link each, the trainer attached), the bridges' starting state on both maps (hidden until the
button is pressed), and that the 15-18 goals are untouched.

    python3 tools/goals-map/test_map.py

Needs: pip install playwright; playwright install chromium. Pictures go to the temp folder.
"""
import json
import pathlib
import sys
import tempfile

from playwright.sync_api import sync_playwright

REPO = pathlib.Path(__file__).resolve().parents[2]
SHOTS = pathlib.Path(tempfile.gettempdir()) / 'goals-map-shots'
SHOTS.mkdir(parents=True, exist_ok=True)
STU = json.loads((REPO / 'tools/goals-map/student-stations.json').read_text(encoding='utf-8'))
fails = []


def check(cond, msg):
    print(('  ok: ' if cond else 'FAIL: ') + msg)
    if not cond:
        fails.append(msg)


with sync_playwright() as p:
    br = p.chromium.launch()

    # ---------------- 11-14: the map that carries the stations ----------------
    pg = br.new_page(viewport={'width': 1440, 'height': 960})
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.goto('file://' + str(REPO / 'goals-map-11-14.html'))
    pg.wait_for_function('window.__S && window.__S().nodes > 0')
    pg.wait_for_timeout(2500)   # let the force layout settle

    st = pg.evaluate('window.__S()')
    check(st['nodes'] == 66, f"66 nodes on the map: 60 goals and 6 student stations (got {st['nodes']})")
    hint = pg.locator('#hint').inner_text()
    check(hint == '60 goals · 75 links · 6 student stations', f'count line keeps the curriculum numbers: "{hint}"')
    check(pg.locator('#stuKey').is_visible(), 'legend explains the student-station mark')
    check(pg.locator('.node .shape.student').count() == 6, 'six dashed student shapes drawn')
    badged = pg.evaluate("() => [...document.querySelectorAll('.node')].filter(g => g.querySelector('.shape.student') && g.querySelector('a.badge-link')).length")
    check(badged == 6, f'every student station shows the trainer badge on the map ({badged})')
    pg.screenshot(path=str(SHOTS / 'map-overview.png'))

    # ---- bridges: hidden when the page opens, shown on demand, hidden again on reset ----
    VIS = "k => [...document.querySelectorAll('path.link.' + k)].filter(p => p.parentNode.style.display !== 'none').length"
    check(pg.locator('#btnCross').inner_text() == 'Cross-unit bridges: off', 'bridge button starts as "off"')
    check(pg.locator('#btnCross').get_attribute('aria-pressed') == 'false', 'bridge button starts unpressed')
    check(pg.evaluate(VIS, 'cross') == 0, 'no bridge is drawn when the 11-14 map opens')
    check(pg.evaluate(VIS, 'unit') == 55, f"all in-unit links are still drawn: 49 of the curriculum and one to each of the 6 stations ({pg.evaluate(VIS, 'unit')})")
    pg.click('#btnCross')
    check(pg.evaluate(VIS, 'cross') == 26, f"the button brings back all 26 bridges ({pg.evaluate(VIS, 'cross')})")
    check(pg.locator('#btnCross').inner_text() == 'Cross-unit bridges: on', 'button then reads "on"')
    pg.screenshot(path=str(SHOTS / 'map-bridges-on.png'))
    pg.click('#btnReset')
    pg.wait_for_timeout(600)
    check(pg.evaluate(VIS, 'cross') == 0, 'Reset view hides the bridges again')
    check(pg.locator('#btnCross').inner_text() == 'Cross-unit bridges: off', 'after reset the button reads "off"')
    pg.click('#trails .ghost >> nth=0')
    check(pg.locator('path.trailpath').count() == 1, 'a trail still draws its own path with bridges off')
    pg.screenshot(path=str(SHOTS / 'map-trail-bridges-off.png'))
    pg.click('#trails .ghost >> nth=0')
    lede = pg.locator('.lede').inner_text()
    check('button shows or hides them' in lede, 'the intro says where the bridges went')

    for s in STU:
        pg.evaluate("id => select('node', id)", s['id'])
        pg.wait_for_timeout(120)
        body = pg.locator('#panelBody').inner_text()
        chosen = next(x for x in s['pieces'] if x['chosen'])
        check('student work' in body.lower(), f"{s['id']}: panel is marked as student work")
        check(s['A']['name'] in body, f"{s['id']}: station name verbatim")
        check(s['A']['what'] in body, f"{s['id']}: 'what it is' verbatim")
        check(chosen['text'] in body, f"{s['id']}: the ticked piece is shown")
        check('chosen as the station' in body, f"{s['id']}: the ticked piece is flagged")
        check(s['B']['sentence'] in body, f"{s['id']}: closing sentence verbatim")
        check(pg.locator('#panelBody ol.pcs li').count() == len(s['pieces']), f"{s['id']}: every piece listed")
        check(pg.locator('#panelBody ol.pcs li.chosen').count() == 1, f"{s['id']}: exactly one piece highlighted")
        check(pg.locator('#panelBody .mod').count() == 0, f"{s['id']}: no module tag on any piece")
        check('The two modules it joins' not in body, f"{s['id']}: no claimed-modules row in table A")
        check('Energy for life' not in body, f"{s['id']}: the claimed module is nowhere in the panel")
        check('Module choices are not shown for now.' in body, f"{s['id']}: panel says the module choices are left out")
        # the trainer built from the sheet: one link, to this station's own page, which exists
        links = pg.evaluate("id => DATA.nodes.find(n => n.id === id).links", s['id'])
        want = 'https://meridian-one-jet.vercel.app/' + s['trainer'] + '.html'
        check(len(links) == 1 and links[0]['k'] == 'trainer' and links[0]['u'] == want, f"{s['id']}: carries its trainer ({want.rsplit('/', 1)[1]})")
        check((REPO / (s['trainer'] + '.html')).exists(), f"{s['id']}: the trainer page is in the repo")
        a = pg.locator('#panelBody a.lnk')
        check(a.count() == 1 and a.get_attribute('href') == want and a.get_attribute('target') == '_blank', f"{s['id']}: the panel opens the trainer in a new tab")
        second = bool(s.get('revisions'))   # the author answered the cards of the first version; the trainer was built again
        label = 'Play the trainer — second version' if second else 'Play the trainer built from this sheet'
        check(label in body, f"{s['id']}: the panel says what the link is ({'second version' if second else 'first version'})")
        note = pg.locator('#panelBody a.lnk .k').text_content()   # shown in capitals; the text itself is not
        check(note == ('green cards show what the author settled · amber cards mark what is still open' if second
                       else 'amber cards mark where the sheet did not fit together'), f"{s['id']}: the note under the link fits the version")
        check('nothing has been corrected' in body, f"{s['id']}: the sheet on the map is still the sheet as handed in")
        pg.screenshot(path=str(SHOTS / f"panel-{s['id']}.png"))

    # the mistakes must survive untouched
    pg.evaluate("select('node', 'U6.S3')")
    b3 = pg.locator('#panelBody').inner_text()
    for typo in ['othe insects', 'thirst you read', 'matirials', "Ant's and tree"]:
        check(typo in b3, f'U6.S3 keeps "{typo}"')
    pg.evaluate("select('node', 'U6.S2')")
    b2 = pg.locator('#panelBody').inner_text()
    for typo in ['fungui', 'you breath the bad oxygen', 'lichen will be gone']:
        check(typo in b2, f'U6.S2 keeps "{typo}"')
    pg.evaluate("select('node', 'U6.S6')")
    b6 = pg.locator('#panelBody').inner_text()
    for typo in ['littarly', 'New South Whales, Aastralia', 'labatory', 'all thies rabbits', 'inbalance', 'The 1859 Rabbit Escape.']:
        check(typo in b6, f'U6.S6 keeps "{typo}"')
    check(all(w not in b6 for w in ['Thinking like a scientist', 'Reproduction', 'Genes & evolution']), 'U6.S6: none of its module labels is in the panel')

    # multi-line actions keep their line breaks
    pg.evaluate("select('node', 'U6.S4')")
    h = pg.evaluate("""() => {
      const td = [...document.querySelectorAll('#panelBody table.sheet td')].find(x => x.textContent.includes('Look at the picture'));
      return td ? td.getBoundingClientRect().height : 0;
    }""")
    check(h > 60, f'numbered actions render on separate lines (cell height {h:.0f}px)')

    # an ordinary goal still opens the ordinary panel
    pg.evaluate("select('node', 'U6.K1')")
    bk = pg.locator('#panelBody').inner_text()
    check('knowledge' in bk.lower() and 'Evidence:' in bk, 'a real goal still shows its normal panel')
    check('student work' not in bk.lower(), 'a real goal is not marked as student work')

    # one link per station, back to the assignment; no bridges anywhere
    for st_ in STU:
        links = pg.evaluate("id => DATA.edges.filter(e => e.s === id || e.t === id).map(e => [e.eid, e.type, e.s, e.t])", st_['id'])
        check(len(links) == 1, f"{st_['id']}: exactly one link")
        check(links[0][1] == 'unit' and links[0][2] == 'U6.A2', f"{st_['id']}: its link comes from the assignment goal U6.A2")
    k3 = pg.evaluate("DATA.edges.filter(e => e.s === 'U5.K3' || e.t === 'U5.K3').map(e => [e.s, e.t])")
    check(not any('.S' in a_ or '.S' in b_ for a_, b_ in k3), 'nothing student-made is tied to Solar panels & power plants (U5.K3)')
    check(len(k3) == 3, f'U5.K3 is back to its own three links (got {len(k3)})')
    stray = pg.evaluate("DATA.nodes.filter(n => n.strand === 'S').some(n => 'modules' in n.sheet.A || n.sheet.pieces.some(p => 'mod' in p))")
    check(not stray, 'no module labels are shipped in the page data for student sheets')
    eid = pg.evaluate("DATA.edges.find(e => e.t === 'U6.S5').eid")
    pg.evaluate("id => select('edge', id)", eid)
    pg.wait_for_timeout(80)
    eb = pg.locator('#panelBody').inner_text()
    check('Made in Build a Station' in eb, 'the remaining link says where the station came from')
    check('Energy for life' not in eb, 'the remaining link claims no module')

    check(not errors, f'no console errors on 11-14 ({errors[:2]})')
    pg.close()

    # ---------------- 15-18: shares the template; its goals must be untouched ----------------
    pg = br.new_page(viewport={'width': 1440, 'height': 960})
    errors2 = []
    pg.on('pageerror', lambda e: errors2.append(str(e)))
    pg.on('console', lambda m: errors2.append(m.text) if m.type == 'error' else None)
    pg.goto('file://' + str(REPO / 'goals-map-15-18.html'))
    pg.wait_for_function('window.__S && window.__S().nodes > 0')
    pg.wait_for_timeout(1500)
    hint2 = pg.locator('#hint').inner_text()
    n_stu = pg.evaluate("DATA.nodes.filter(n => n.strand === 'S').length")
    want = '68 goals · 83 links' + (f' · {n_stu} student stations' if n_stu else '')
    check(hint2 == want, f'15-18 count line unchanged: "{hint2}"')
    # bridges on 15-18: hidden when the page opens (since 17 Dec 2026), shown on demand, hidden again on reset
    check(pg.locator('#btnCross').inner_text() == 'Cross-unit bridges: off', '15-18 bridge button starts as "off"')
    check(pg.locator('#btnCross').get_attribute('aria-pressed') == 'false', '15-18 bridge button starts unpressed')
    check(pg.evaluate(VIS, 'cross') == 0, f"no bridge is drawn when the 15-18 map opens ({pg.evaluate(VIS, 'cross')})")
    check(pg.evaluate(VIS, 'unit') == 55 + n_stu, f"15-18 in-unit links are all still drawn: 55 of the curriculum and one to each station ({pg.evaluate(VIS, 'unit')})")
    pg.screenshot(path=str(SHOTS / 'map-15-18-opens.png'))
    pg.click('#btnCross')
    check(pg.evaluate(VIS, 'cross') == 28, f"the 15-18 button brings back all 28 bridges ({pg.evaluate(VIS, 'cross')})")
    check(pg.locator('#btnCross').inner_text() == 'Cross-unit bridges: on', '15-18 button then reads "on"')
    pg.screenshot(path=str(SHOTS / 'map-15-18-bridges-on.png'))
    pg.click('#btnReset')
    pg.wait_for_timeout(600)
    check(pg.evaluate(VIS, 'cross') == 0, '15-18 Reset view hides the bridges again')
    check(pg.locator('#btnCross').inner_text() == 'Cross-unit bridges: off', '15-18 after reset the button reads "off"')
    pg.click('#trails .ghost >> nth=0')
    check(pg.locator('path.trailpath').count() == 1, '15-18: a trail still draws its own path with bridges off')
    pg.click('#trails .ghost >> nth=0')
    check(pg.locator('#stuKey').is_visible() == bool(n_stu), f'15-18 legend has a student entry when it has stations ({n_stu})')
    check(pg.locator('.node .shape.student').count() == n_stu, f'15-18 draws its {n_stu} student stations as student shapes')
    pg.evaluate("select('node', DATA.nodes[0].id)")
    check('Evidence:' in pg.locator('#panelBody').inner_text(), '15-18 goal panel still works')
    # a station of an Invention Trail: its own row, the trail it sits on, and the trainer
    for sid in pg.evaluate("DATA.nodes.filter(n => n.strand === 'S').map(n => n.id)"):
        pg.evaluate('id => select("node", id)', sid)
        txt = pg.locator('#panelBody').inner_text()
        sheet = pg.evaluate('id => nodeById.get(id).sheet', sid)
        ok = (sheet['kind'] == 'trail' and sheet['trail']['name'] in txt
              and sheet['station']['what'] in txt and sheet['station']['module'] in txt
              and pg.locator('#panelBody a.lnk').count() == 1)
        check(ok, f'15-18 {sid}: the panel carries the trail, the station row and the trainer link')
    n_tr = pg.evaluate("DATA.trails.filter(t => t.steps.every(s => nodeById.get(s).strand === 'S')).length")
    check(n_tr == (1 if n_stu else 0), f'15-18 has {n_tr} student trail(s) in the Trails row')
    check(not errors2, f'no console errors on 15-18 ({errors2[:2]})')
    pg.close()

    # ---------------- phone ----------------
    ph = br.new_page(viewport={'width': 390, 'height': 844})
    ph.goto('file://' + str(REPO / 'goals-map-11-14.html'))
    ph.wait_for_function('window.__S && window.__S().nodes > 0')
    ph.wait_for_timeout(1500)
    ph.evaluate("select('node', 'U6.S1')")
    ph.wait_for_timeout(200)
    over = ph.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
    check(over <= 0, f'student panel does not cause sideways scroll at 390px ({over}px)')
    ph.screenshot(path=str(SHOTS / 'phone-panel.png'), full_page=True)
    ph.close()
    br.close()

print('\nFAILURES:', len(fails))
for f in fails:
    print(' -', f)
sys.exit(1 if fails else 0)
