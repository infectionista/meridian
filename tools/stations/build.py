#!/usr/bin/env python3
"""Build the student-station trainers.

One page per sheet in ../goals-map/student-stations.json that names a `trainer`
slug:  station-<name>.html  in the repo root. Generated output — never edit the
pages by hand, edit the sources here and rerun.

    python3 tools/stations/build.py

A page is: the shared trainer stylesheet (cut out of copycode.html, so the
look stays in step with the other trainers) + station.css + engine.js + the
station's own file (STATION_SRC below).

What this script guarantees:
- The sheet reaches the page as data, straight from the JSON. Station files
  quote it by reference (sq / iq / cut / exact in engine.js), so the students'
  wording, spelling included, cannot drift.
- Module choices never reach the page (see the note in goals-map/build.py).
- No names: a page is identified by the station title its author chose.
"""
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
SITE = 'https://meridian-one-jet.vercel.app/'
SHEETS = json.loads((HERE.parent / 'goals-map' / 'student-stations.json').read_text(encoding='utf-8'))

# The station file that turns each sheet into stages.
STATION_SRC = {
    'U6.S1': 's1_clover.js',
    'U6.S2': 's2_lichen.js',
    'U6.S3': 's3_ants_tree.js',
    'U6.S4': 's4_rice.js',
    'U6.S5': 's5_ant_patrol.js',
    'U6.S6': 's6_rabbits.js',
}

# How each author separated the things the player does. These only split the
# text into its lines; not one character is added, dropped or reworded.
SPLIT = {
    'U6.S1': r'\n',
    'U6.S2': r'\s+(?=\d\.)',
    'U6.S3': r'\n',
    'U6.S4': r'\n',
    'U6.S5': None,
    'U6.S6': r'\n\s*\n',
}


def cut(text, start, end, label):
    assert text.count(start) == 1, f'{label}: start anchor not unique ({text.count(start)})'
    assert text.count(end) == 1, f'{label}: end anchor not unique ({text.count(end)})'
    a = text.index(start)
    b = text.index(end, a + len(start))
    piece = text[a + len(start):b]
    assert piece.strip(), f'{label}: empty slice'
    return piece


MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
          'September', 'October', 'November', 'December']


def long_date(iso):
    y, m, d = (int(x) for x in iso.split('-'))
    return f'{d} {MONTHS[m - 1]} {y}'


def public_sheet(st):
    """What a page is given of one sheet: everything except the module choices.

    If the author has answered the cards of an earlier version, the answers come
    along word for word (`moves`, by card id), with the version number and date.
    The first sheet is not rewritten: the station file decides what each answer
    settles or replaces."""
    actions = st['B']['actions']
    rule = SPLIT[st['id']]
    lines = [x.strip() for x in re.split(rule, actions)] if rule else [actions]
    lines = [x for x in lines if x]
    for ln in lines:
        assert ln in actions, f"{st['id']}: a split line is not on the sheet: {ln!r}"
    return {
        'id': st['id'],
        'invention': st['invention'],
        'purpose': st['purpose'],
        'pieces': [{'text': p['text'], 'chosen': p['chosen']} for p in st['pieces']],
        'A': {k: st['A'][k] for k in ('name', 'what', 'borrowed', 'know', 'away')},
        'B': {k: st['B'][k] for k in ('actions', 'wrong', 'sentence')},
        'lines': lines,
        **revision_of(st),
    }


def revision_of(st):
    revs = st.get('revisions') or []
    if not revs:
        return {'version': 1}
    assert len(revs) == 1, f"{st['id']}: a third version needs the moves of both rounds kept apart — extend this first"
    rev = revs[-1]
    return {
        'version': 1 + len(revs),
        'revised': long_date(rev['date']),
        'moves': {m['card']: m['text'] for m in rev['moves']},
    }


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')


BASE_STYLE = cut((ROOT / 'copycode.html').read_text(encoding='utf-8'), '<style>', '</style>', 'base style')
EXTRA_STYLE = (HERE / 'station.css').read_text(encoding='utf-8')
ENGINE = (HERE / 'engine.js').read_text(encoding='utf-8')

PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>__TITLE__ &middot; student station &middot; Meridian Learning World</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<style>
__STYLE__
</style>
</head>
<body>
<div class="wrap">

  <header>
    <div class="eyebrow">Meridian Life Sciences &middot; Ecosystems &amp; biodiversity</div>
    <h1><span class="vt">__TITLE__</span></h1>
    <span class="madeby">✏️ Student station &middot; __BADGE__</span>
    <p class="lede">A student in the class wrote the instructions for this trainer in
      <a href="__SITE__buildastation.html">Build a Station</a>. It was built from that sheet <b>exactly as written</b>:
      nothing was corrected and nothing was added without saying so. Where the sheet did not fit together, the
      builder did not fix it &mdash; an <b>amber card</b> marks the spot. If this is your station, change it or defend it.</p>__REVNOTE__
    <div class="controls">
      <div class="seg" id="segStages" role="tablist" aria-label="Stages"></div>
      <button class="ghost" id="btnReset" type="button">Start over</button>
    </div>
    <p class="stagenote" id="stageNote"></p>
  </header>

  <main id="stageHost"></main>

  <section class="card" id="logCard">
    <h2>Where the builder got stuck <span class="count" id="logCount"></span></h2>
    <table class="logtable" id="logTable"></table>
    <p class="logdone" id="logDone" hidden></p>
  </section>

  <footer class="foot">
    <div class="cur">
      <span class="chip con">U6 &middot; ecosystems &amp; biodiversity</span>
      <span class="chip plain">student station</span>
    </div>
    Part of the Meridian map:
    <a href="__SITE__goals-map-11-14.html">Science Map 11&ndash;14</a> &middot;
    <a href="__SITE__buildastation.html">Build a Station</a><br>
    The other student stations: __OTHERS__
  </footer>

</div>

<script>
'use strict';
const STATION_ID = __ID__;
const SLUG = __SLUG__;
const SHEET = __SHEET__;
const NAMES = __NAMES__;
__ENGINE__
__STATION__
</script>
</body>
</html>
"""


def js(value):
    """JSON that is safe inside a <script> element."""
    return json.dumps(value, ensure_ascii=False).replace('</', '<\\/')


def build():
    built = []
    with_trainer = [st for st in SHEETS if st.get('trainer')]
    for st in with_trainer:
        sid, slug = st['id'], st['trainer']
        assert re.fullmatch(r'station-[a-z0-9-]+', slug), f'{sid}: bad slug {slug!r}'
        src = HERE / STATION_SRC[sid]
        if not src.exists():
            print(f'  skipped {sid}: {src.name} is not written yet')
            continue
        others = ' &middot; '.join(
            f'<a href="{SITE}{o["trainer"]}.html">{esc(o["A"]["name"])}</a>'
            for o in with_trainer if o['id'] != sid and (HERE / STATION_SRC[o['id']]).exists())
        sheet = public_sheet(st)
        revised = sheet['version'] > 1
        badge = f"version {sheet['version']}, built exactly as written" if revised else 'built exactly as written'
        revnote = ('\n    <p class="lede rev">This is the <b>second version</b>. The author played the first one and answered every '
                   f"card in it on {sheet['revised']}. The answers are built in, word for word: a <b>green card</b> shows "
                   'each one at the place it changed, and the lines of the sheet that it overtook are shown in grey.</p>') if revised else ''
        page = (PAGE
                .replace('__BADGE__', badge)
                .replace('__REVNOTE__', revnote)
                .replace('__STYLE__', BASE_STYLE + EXTRA_STYLE)
                .replace('__TITLE__', esc(st['A']['name']))
                .replace('__SITE__', SITE)
                .replace('__OTHERS__', others or 'none yet')
                .replace('__ID__', js(sid))
                .replace('__SLUG__', js(slug))
                .replace('__SHEET__', js(sheet))
                .replace('__NAMES__', js({o['id']: o['A']['name'] for o in SHEETS}))
                .replace('__ENGINE__', ENGINE)
                .replace('__STATION__', src.read_text(encoding='utf-8')))

        assert page.startswith('<!DOCTYPE html>')
        assert page.count('<script>') == 1 and page.count('</script>') == 1, f'{sid}: script tags'
        assert not re.search(r'__[A-Z]+__', page), f'{sid}: a placeholder was left unfilled'
        # module choices are not shown for now: they must not reach a page in any form
        for st_piece in st['pieces']:
            assert '"mod"' not in page
            assert not st_piece['mod'] or st_piece['mod'] not in page, f"{sid}: the module label of a piece leaked into the page ({st_piece['mod']})"
        assert st['A']['modules'] not in page, f'{sid}: the claimed modules leaked into the page'
        assert 'Energy for life' not in page, f'{sid}: a module name leaked into the page'

        out = ROOT / f'{slug}.html'
        out.write_text(page, encoding='utf-8')
        built.append(slug)
        print(f'  wrote {out.name}  ({len(page)} chars, {len(sheet["lines"])} instruction lines)')
    return built


if __name__ == '__main__':
    print('student-station trainers:')
    build()
