#!/usr/bin/env python3
"""Works out where every node of a Science Map sits and writes that map's layout.json.

    python3 tools/goals-map-15-18/layout.py          # the 15-18 map: place new nodes; old ones stay where they are
    python3 tools/goals-map-15-18/layout.py --all    # lay the whole map out again (every node moves)
    python3 tools/goals-map/layout.py                # the 11-14 map (a few lines that call this script)

The page itself has no moving layout any more: build.py puts the positions from
layout.json into it, so the map is the same on every device and on every visit.
This script is the only place where positions of goals and student stations are
computed. It opens the page in a headless browser with ?layout=1, lets the page's own
forces run with real text widths (it waits for the Inter font), and saves the result.
Nobel Prizes are not its business: they stand in the cells of their shelves, which
build.py works out (SHELVES); here they only take up room that new nodes must avoid.

Needs: pip install playwright; playwright install chromium. Commit layout.json.
"""
import json
import os
import pathlib
import subprocess
import sys

from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent


def arg(name):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else None


# --dir: the folder of the map (its build.py and layout.json); --page: the page that build.py writes.
MAPDIR = pathlib.Path(arg('--dir') or HERE).resolve()
LAYOUT = MAPDIR / 'layout.json'
PAGE = ROOT / (arg('--page') or 'goals-map-15-18.html')
ALL = '--all' in sys.argv


def build(pending):
    env = dict(os.environ)
    if pending:
        env['MAP_LAYOUT_PENDING'] = '1'
    else:
        env.pop('MAP_LAYOUT_PENDING', None)
    subprocess.run([sys.executable, '-B', str(MAPDIR / 'build.py')], check=True, env=env)


old = json.loads(LAYOUT.read_text(encoding='utf-8')) if LAYOUT.exists() else {}
build(pending=True)

with sync_playwright() as p:
    br = p.chromium.launch()
    pg = br.new_page(viewport={'width': 1440, 'height': 900})
    pg.goto('file://' + str(PAGE) + ('?layout=all' if ALL else '?layout=1'))
    pg.wait_for_function('window.__layoutDone === true', timeout=60000)
    got = pg.evaluate('window.__layout')
    font_ok = pg.evaluate('window.__layoutFont')
    clash = pg.evaluate('window.__layoutClash')
    br.close()

if not font_ok:
    sys.exit('the Inter font did not load, so text widths would be wrong: nothing written. Check the network and run again.')
if clash:
    sys.exit('marks or names still touch after the layout: ' + ', '.join(clash[:8]) +
             '\nnothing written. Move a unit anchor (ax, ay in UNITS in build.py) to give that cluster more room.')

moved = [k for k in got if k in old and (abs(got[k][0] - old[k][0]) > .05 or abs(got[k][1] - old[k][1]) > .05)]
new = [k for k in got if k not in old]
gone = [k for k in old if k not in got]
if not ALL:
    assert not moved, 'nodes that already had a place moved: ' + ', '.join(moved)

LAYOUT.write_text(json.dumps(got, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', ' ').replace('], "', '],\n"').replace('{ "', '{\n"').replace(' }', '\n}') + '\n', encoding='utf-8')
print(f'{LAYOUT.relative_to(ROOT)}: {len(got)} nodes; new {len(new)}: {", ".join(new) or "none"}; removed {len(gone)}: {", ".join(gone) or "none"}; moved {len(moved)}')
build(pending=False)
