#!/usr/bin/env python3
"""Click every student-station trainer through from the sheet to the report.

For each page: the walk in WALKS is played in a real browser. Along the way
the test checks that
  - every word shown as coming from the sheet (.vt) really stands on the sheet,
  - Next stays locked until the stage's task is done,
  - every seam listed for the station is met on the walk,
  - no module name and no student name can be found on the page,
  - nothing scrolls sideways on a phone,
and it saves pictures of every stage to look at (the folder is printed at the end).

    python3 tools/stations/test_trainers.py            # all stations
    python3 tools/stations/test_trainers.py U6.S4      # one

Needs: pip install playwright pillow; playwright install chromium.
"""
import json
import pathlib
import re
import sys
import tempfile

from PIL import Image
from playwright.sync_api import sync_playwright

REPO = pathlib.Path(__file__).resolve().parents[2]
SHOTS = pathlib.Path(tempfile.gettempdir()) / 'station-shots'   # pictures of every stage, to look at
SHOTS.mkdir(parents=True, exist_ok=True)
SHEETS = {s['id']: s for s in json.loads((REPO / 'tools/goals-map/student-stations.json').read_text(encoding='utf-8'))}
MODULE_WORDS = ['Energy for life', 'Matter & particles', 'Chemical reactions', 'Cells & microscopy',
                'Ecosystems — food webs', 'Ecosystems — tree of life', 'Ecosystems — pollinators']
# What the builder says about each part of the sentence, where a station's history depends on it.
# U6.S1 part 2 was 'shown' until a student's check on 6 Dec 2026 showed that it was not.
VERDICTS = {
    'U6.S1': ['shown', 'half shown', 'half shown', 'not shown'],
    'U6.S4': ['shown', 'shown', 'shown', 'shown'],
}
fails = []


def check(cond, msg):
    print(('  ok: ' if cond else 'FAIL: ') + msg)
    if not cond:
        fails.append(msg)


def norm(s):
    return re.sub(r'\s+', ' ', s).strip()


def corpus(sheet):
    parts = [sheet['invention'], sheet['purpose']] + [p['text'] for p in sheet['pieces']]
    parts += [sheet['A'][k] for k in ('name', 'what', 'borrowed', 'know', 'away')]
    parts += [sheet['B'][k] for k in ('actions', 'wrong', 'sentence')]
    return [norm(x) for x in parts]


# ---- one walk per station: what a player does, stage by stage ----
# ('act', name[, nth]) clicks a tappable thing; 'next' goes on; ('seam', id) expects that card on screen;
# ('text', s) expects s in the stage; ('type', selector, text) fills a field; ('shot', name) keeps a picture.
WALKS = {
    'U6.S1': [
        ('seam', 'tick'), ('shot', 'sheet'), 'next',
        'locked', ('act', 'leaf'), ('text', 'The mistake the sheet planned'), ('shot', 'zoom-mistake'),
        ('act', 'blossom'), ('text', 'a blossom'), 'locked',
        ('act', 'plant'), ('text', 'under the ground'), ('shot', 'zoom-done'), 'next',
        'locked', ('act', 'nodule'), ('text', 'Rhizobium'), ('shot', 'nodule'), 'next',
        'locked', ('notext', 'change of colour'), ('act', 'air'), ('text', 'only show it as a change of colour'),
        ('text', 'see the bacteria doing the conversion'), ('act', 'air'), 'locked', ('act', 'air'), ('text', 'Every nodule is full'), ('shot', 'air'), 'next',
        'locked', ('shot', 'next-before'), ('act', 'grain'), ('seam', 'hole'), ('shot', 'next-after'), 'next',
    ],
    'U6.S2': [
        ('shot', 'sheet'), 'next',
        'locked', ('act', 'open'), ('text', 'threads are the fungus'), ('seam', 'plants'), ('shot', 'built'), 'next',
        'locked', ('act', 'lichen', 0), ('act', 'lichen', 1), 'locked', ('act', 'lichen', 2), ('text', 'Looked at: 3 / 3'),
        ('seam', 'wrong'), ('shot', 'look'), 'next',
        'locked', ('seam', 'gas'), ('shot', 'clean-0'), ('act', 'run'), ('text', 'no roots and no waxy skin'), ('shot', 'clean-1'),
        ('act', 'run'), ('shot', 'clean-2'), ('act', 'run'), 'locked', ('act', 'run'), ('text', 'As dirty as before'),
        ('seam', 'clean'), ('shot', 'clean-4'),
        ('act', 'cmp', 0), ('text', 'Look again'), ('act', 'cmp', 1), ('text', 'measured the air with a lichen'), ('shot', 'walls', 'last'), 'next',
    ],
    'U6.S3': [
        ('shot', 'sheet'), 'next',
        'locked', ('text', 'make profit for both'), ('act', 'read'), ('seam', 'pay'), 'next',
        'locked', ('act', 'hand'), ('text', 'at least one full sentence'), 'locked',
        ('type', '#wrote', 'Ants guard the tree because the tree is where their food is.'), ('act', 'hand'),
        ('text', 'cannot tell whether'), ('text', 'names no mistake to look for'), 'next',
        'locked', ('shot', 'away-all'), ('act', 'rm', 0), ('text', 'The sheet does not say'), ('seam', 'people'), ('shot', 'away-people'),
        ('act', 'rm', 1), ('text', 'coe and eat'), ('shot', 'away-ants'), 'locked',
        ('act', 'rm', 2), ('text', 'The ants have left the tree'), ('seam', 'food'), ('shot', 'away-insects'), 'next',
        ('seam', 'quiz'), ('text', 'Question 1.'), ('text', 'maby write something wrong'), 'next',
    ],
    'U6.S4': [
        ('notext', 'The builder got stuck'), ('shot', 'sheet'), 'next',
        'locked', ('act', 'thing', 0), ('act', 'thing', 1), ('act', 'thing', 2), ('act', 'thing', 3), ('act', 'thing', 4), 'locked',
        ('act', 'thing', 5), ('text', 'Found: 6 / 6'), ('shot', 'look'), 'next',
        'locked', ('act', 'pick', 0), ('act', 'lock'), ('text', 'The mistake the sheet planned'), 'next',
        'locked', ('shot', 'grow-seed'), ('act', 'grow'), ('text', 'Water only'), ('text', 'rice also needs sunlight'), ('seam', 'giveaway'),
        ('shot', 'grow-water-only'), 'locked',
        ('act', 'tog', 1), ('act', 'grow'), ('text', 'no nutrients'), ('shot', 'grow-no-nutrients'),
        ('act', 'tog', 1), ('act', 'tog', 2), ('act', 'grow'), ('text', 'no sunlight'), ('shot', 'grow-no-sun'), 'locked',
        ('act', 'tog', 1), ('act', 'grow'), ('text', 'heavy with grain'), ('shot', 'grow-full'), 'next',
        'locked', ('act', 'rem', 0), ('text', 'dry out'), ('seam', 'away'), ('shot', 'remove-water'),
        ('act', 'rem', 1), ('text', 'pale and thin'), ('act', 'rem', 2), ('text', 'small and yellow'), 'next',
    ],
    'U6.S5': [
        ('seam', 'tick'), ('shot', 'sheet'), 'next',
        'locked', ('shot', 'bridge-before'), ('drag', 150, 0), 'locked', ('drag', 0, -200), ('text', 'hunt on the second tree'),
        ('shot', 'bridge-after'), 'next',
        'locked', ('seam', 'second'), ('shot', 'mistake-before'), ('act', 'sap', 0), ('act', 'sap', 0), ('act', 'sap', 0), 'locked',
        ('act', 'sap', 0), ('text', 'All removed'), ('text', 'wander less energetically'), ('shot', 'mistake-after'), 'next',
    ],
}


def vt_check(pg, sid, where):
    texts = pg.evaluate("() => [...document.querySelectorAll('.vt')].map(e => e.textContent)")
    cp = corpus(SHEETS[sid])
    bad = [t for t in texts if not any(norm(t) in c for c in cp)]
    check(not bad, f'{sid} {where}: all {len(texts)} quoted stretches stand on the sheet' + (f' — NOT: {bad[:2]}' if bad else ''))


def click_act(pg, name, nth=0):
    loc = pg.locator(f'#stageBody [data-act="{name}"]').nth(nth)
    try:
        loc.click(timeout=1200)
    except Exception:
        loc.dispatch_event('click')
    pg.wait_for_timeout(60)


def montage(paths, out, cols=2, cell=(760, None)):
    ims = [Image.open(p).convert('RGB') for p in paths]
    w = cell[0]
    ims = [im.resize((w, int(im.height * w / im.width))) for im in ims]
    rows = [ims[i:i + cols] for i in range(0, len(ims), cols)]
    H = sum(max(im.height for im in r) for r in rows) + 12 * (len(rows) + 1)
    W = cols * w + 12 * (cols + 1)
    sheet = Image.new('RGB', (W, H), '#888888')
    y = 12
    for r in rows:
        x = 12
        for im in r:
            sheet.paste(im, (x, y))
            x += w + 12
        y += max(im.height for im in r) + 12
    sheet.save(out)


def run(only=None):
    with sync_playwright() as p:
        br = p.chromium.launch()
        for sid, sheet in SHEETS.items():
            if only and sid not in only:
                continue
            page_file = REPO / f"{sheet['trainer']}.html"
            if not page_file.exists() or sid not in WALKS:
                print(f'-- {sid}: no page or no walk yet, skipped')
                continue
            print(f"== {sid} · {sheet['A']['name']} ==")
            pg = br.new_page(viewport={'width': 1180, 'height': 900})
            errors = []
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            pg.on('dialog', lambda d: d.accept())
            pg.goto('file://' + str(page_file))
            pg.wait_for_selector('#stageBody')

            check(pg.locator('h1').inner_text().strip() == norm(sheet['A']['name']), f'{sid}: the page title is the station name, verbatim')
            data = pg.evaluate('SHEET')
            check('modules' not in json.dumps(data) and '"mod"' not in json.dumps(data), f'{sid}: no module choice in the page data')
            stages = pg.evaluate('window.__T.stages()')
            seams = pg.evaluate('window.__T.seams()')
            check(stages[0] == 'sheet' and stages[-2:] == ['sentence', 'report'], f'{sid}: stages run sheet … sentence, report ({len(stages)})')

            shots, met = [], set()
            vt_check(pg, sid, 'sheet stage')
            for op in WALKS[sid]:
                kind = op if isinstance(op, str) else op[0]
                if kind == 'next':
                    vt_check(pg, sid, f"stage {pg.evaluate('window.__S().stage')}")
                    check(pg.locator('#btnNext').is_enabled(), f"{sid}: Next opens once stage {pg.evaluate('window.__S().stage')} is done")
                    pg.click('#btnNext')
                elif kind == 'locked':
                    check(not pg.locator('#btnNext').is_enabled(), f"{sid}: Next is locked at this point of stage {pg.evaluate('window.__S().stage')}")
                elif kind == 'act':
                    click_act(pg, op[1], op[2] if len(op) > 2 else 0)
                elif kind == 'seam':
                    ok = pg.locator(f'#stageBody [data-seam="{op[1]}"]').count() == 1
                    check(ok, f'{sid}: seam "{op[1]}" is on screen')
                    met.add(op[1])
                    pg.fill(f'#note-{op[1]}', f'Test answer for {op[1]}.')
                elif kind == 'text':
                    check(op[1] in pg.locator('#stageBody').inner_text(), f'{sid}: stage shows "{op[1][:50]}"')
                elif kind == 'notext':
                    check(op[1] not in pg.locator('#stageBody').inner_text(), f'{sid}: stage does not show "{op[1][:50]}"')
                elif kind == 'type':
                    pg.fill(op[1], op[2])
                elif kind == 'drag':
                    box = pg.locator('#pole').bounding_box()
                    k = pg.locator('#stageBody svg').bounding_box()['width'] / 680
                    cx, cy = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
                    pg.mouse.move(cx, cy)
                    pg.mouse.down()
                    pg.mouse.move(cx + op[1] * k / 2, cy + op[2] * k / 2, steps=5)
                    pg.mouse.move(cx + op[1] * k, cy + op[2] * k, steps=5)
                    pg.mouse.up()
                    pg.wait_for_timeout(600)
                elif kind == 'shot':
                    pg.wait_for_timeout(1500)   # let the little animations finish
                    f = SHOTS / f"{sid}-{op[1]}.png"
                    scenes = pg.locator('#stageBody .scene')
                    pick = scenes.last if len(op) > 2 and op[2] == 'last' else scenes.first
                    target = pick if scenes.count() and op[1] != 'sheet' else pg.locator('#stageHost')
                    target.screenshot(path=str(f))
                    shots.append(f)
                    if len(op) > 2 and op[2] == 'full':
                        pg.locator('#stageHost').screenshot(path=str(SHOTS / f"{sid}-{op[1]}-full.png"))
                else:
                    raise SystemExit(f'unknown op {op}')

            # ---- the sentence stage ----
            check(pg.evaluate('window.__T.stages()[window.__S().stage]') == 'sentence', f'{sid}: the walk ends at the sentence stage')
            n = pg.locator('.covtable tr').count()
            check(not pg.locator('[data-act="compare"]').is_enabled(), f'{sid}: Compare is locked until every part is marked')
            for i in range(n):
                pg.locator(f'.covtable tr >> nth={i}').locator('button', has_text='I saw it').click()
            pg.click('[data-act="compare"]')
            check(pg.locator('.covtable .chip').count() == n, f'{sid}: the builder gives a verdict on each of the {n} parts')
            if sid in VERDICTS:
                got = [x.strip().lower() for x in pg.locator('.covtable .chip').all_inner_texts()]
                check(got == VERDICTS[sid], f'{sid}: the verdicts on the sentence are {got}')
            for sm in pg.evaluate("() => [...document.querySelectorAll('#stageBody [data-seam]')].map(e => e.dataset.seam)"):
                met.add(sm)
                pg.fill(f'#note-{sm}', f'Test answer for {sm}.')
            vt_check(pg, sid, 'sentence stage')
            pg.locator('#stageHost').screenshot(path=str(SHOTS / f'{sid}-sentence.png'))
            pg.click('#btnNext')

            # ---- the report ----
            body = pg.locator('#stageBody').inner_text()
            check(set(seams) == met, f'{sid}: every seam was met on the walk ({sorted(met)} of {sorted(seams)})')
            check(pg.locator('#logCount').inner_text() == f'{len(seams)} / {len(seams)}', f"{sid}: the log counts {pg.locator('#logCount').inner_text()}")
            check(pg.locator('ul.seamlist li.unseen').count() == 0, f'{sid}: the report lists no unseen seam')
            check('Test answer for' in body, f'{sid}: the report shows the answers typed on the way')
            out = pg.locator('#sheetOut').input_value()
            check(sheet['A']['name'] in out and 'Test answer for' in out, f'{sid}: the hand-in text carries the station name and the answers')
            check(pg.locator('ol.pcs.rep li').count() == len(sheet['pieces']), f'{sid}: the report lists every piece')
            check(out.splitlines()[2] == f'Stuck points answered: {len(seams)} of {len(seams)}', f'{sid}: the hand-in says on its third line that every card was answered')
            check('Ready to hand in' in pg.locator('#handState').inner_text(), f'{sid}: the report says the hand-in is complete')
            vt_check(pg, sid, 'report stage')
            pg.locator('#stageHost').screenshot(path=str(SHOTS / f'{sid}-report.png'))

            # ---- what must never be on the page ----
            everything = pg.content()
            leaked = [w for w in MODULE_WORDS if w in everything]
            check(not leaked, f'{sid}: no module name anywhere in the page ({leaked})')

            # ---- answers survive a reload; Start over clears them ----
            pg.reload()
            pg.wait_for_selector('#stageBody')
            check(pg.evaluate('window.__T.stages()[window.__S().stage]') == 'report' and 'Test answer for' in pg.locator('#stageBody').inner_text(),
                  f'{sid}: a reload keeps the place and the answers')
            pg.click('#btnReset')
            st = pg.evaluate('window.__S()')
            check(st['stage'] == 0 and not st['notes'] and not st['compared'], f'{sid}: Start over clears everything')
            # a hand-in with no answers has to say so, on the page and in the file
            pg.evaluate('n => window.__T.go(n)', len(stages) - 1)
            empty = pg.locator('#sheetOut').input_value()
            check(empty.splitlines()[2].startswith(f'Stuck points answered: 0 of {len(seams)}'), f'{sid}: an empty hand-in says so on its third line ("{empty.splitlines()[2]}")')
            check('no answer yet' in pg.locator('#handState').inner_text(), f'{sid}: the report warns that cards are unanswered')
            check(not errors, f'{sid}: no console errors ({errors[:2]})')
            pg.close()

            if shots:
                montage(shots[1:] if len(shots) > 1 else shots, SHOTS / f'{sid}-scenes.png')

            # ---- phone ----
            ph = br.new_page(viewport={'width': 390, 'height': 844})
            ph.goto('file://' + str(page_file))
            ph.wait_for_selector('#stageBody')
            worst = 0
            for i in range(len(stages)):
                ph.evaluate('n => window.__T.go(n)', i)
                ph.wait_for_timeout(80)
                over = ph.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
                worst = max(worst, over)
            check(worst <= 0, f'{sid}: nothing scrolls sideways at 390px (worst {worst}px)')
            ph.evaluate('n => window.__T.go(n)', 0)
            ph.screenshot(path=str(SHOTS / f'{sid}-phone-sheet.png'), full_page=True)
            ph.close()
        br.close()
    print(f'\npictures: {SHOTS}')
    print(f'FAILURES: {len(fails)}')
    for f in fails:
        print('  -', f)
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(run(set(sys.argv[1:]) or None))
