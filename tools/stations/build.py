#!/usr/bin/env python3
"""Build the student-station trainers.

One page per sheet that names a `trainer` slug:  station-<name>.html  in the
repo root. Generated output — never edit the pages by hand, edit the sources
here and rerun.

    python3 tools/stations/build.py

Three kinds of sheet are built, by the same engine and into the same shape of
page:
- Build a Station (11-14, ecosystems), from ../goals-map/student-stations.json;
- the Invention Trail project (15-18, molecular genetics), from
  ../goals-map-15-18/invention-trails.json — a trail of four to six stations,
  one or two of which the author chose to become the trainer;
- a sheet of answered questions (15-18), from
  ../goals-map-15-18/student-answers.json — the teacher set numbered questions,
  the student wrote an answer under each, and the answers are built into a
  trainer as if they were its instruction: a stage per answer.

A page is: the shared trainer stylesheet (cut out of copycode.html, so the
look stays in step with the other trainers) + station.css + engine.js + the
station's own file (STATION_SRC below).

What this script guarantees:
- The sheet reaches the page as data, straight from the JSON. Station files
  quote it by reference (sq / iq / cut / exact / PIECE / ST in engine.js), so
  the students' wording, spelling included, cannot drift.
- On a Build a Station sheet, module choices never reach the page (see the note
  in goals-map/build.py). An Invention Trail is the other way about: a station
  per module is what the project asks for, so a trail sheet shows them.
- No names: a page is identified by the title its author chose.
- A trainer can be built again from the same sheet after the teacher's notes (a
  builder's edition, EDITIONS below). The sheet does not change. The page the
  author first saw stays on the site at an address of its own, stored whole in
  first-versions/ and written out with one line at its top that says what it is.
"""
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
SITE = 'https://meridian-one-jet.vercel.app/'
STATIONS = json.loads((HERE.parent / 'goals-map' / 'student-stations.json').read_text(encoding='utf-8'))
TRAILS_FILE = HERE.parent / 'goals-map-15-18' / 'invention-trails.json'
TRAILS = json.loads(TRAILS_FILE.read_text(encoding='utf-8')) if TRAILS_FILE.exists() else []
ANSWERS_FILE = HERE.parent / 'goals-map-15-18' / 'student-answers.json'
ANSWERS = json.loads(ANSWERS_FILE.read_text(encoding='utf-8')) if ANSWERS_FILE.exists() else []
# The ten modules of the 15-18 map, in the order of its units, read out of the map's own generator
# (importing it would build the map). A sheet of answers is asked which module each answer leans on.
MAP_MODULES = re.findall(r"^ *\d+: +\{'name':'([^']+)', *'deep'",
                         (HERE.parent / 'goals-map-15-18' / 'build.py').read_text(encoding='utf-8'), re.M)
assert len(MAP_MODULES) == 10 and len(set(MAP_MODULES)) == 10, f'the 15-18 map should name ten modules: {MAP_MODULES}'

# The station file that turns each sheet into stages.
STATION_SRC = {
    'U6.S1': 's1_clover.js',
    'U6.S2': 's2_lichen.js',
    'U6.S3': 's3_ants_tree.js',
    'U6.S4': 's4_rice.js',
    'U6.S5': 's5_ant_patrol.js',
    'U6.S6': 's6_rabbits.js',
    'crispr': 't1_crispr.js',
    'wolves': 'a1_wolves.js',
    'hiv': 'a2_hiv.js',
}

# A builder's edition: the same sheet built into the trainer again, after the teacher read the first one.
# `first` is the address the first edition keeps, `first_date` the day it was published. The page of that day
# is stored whole in first-versions/<trainer>.html and is never built again.
EDITIONS = {
    'wolves': {'edition': 2, 'first': 'station-yellowstone-wolf-project-v1', 'first_date': '2026-12-29'},
}
FIRST_DIR = HERE / 'first-versions'

# Light pages: a sheet of answers whose trainer opens with two sentences, not a paragraph, and keeps the sheet
# at its foot, folded, instead of printing it on the first stage. It goes with `light: true` in the station's
# own file, and the build checks that the two agree. A sheet that is not named here is built as before.
LIGHT = {'wolves'}

# How each author separated the things the player does. These only split the
# text into its lines; not one character is added, dropped or reworded.
SPLIT = {
    'U6.S1': r'\n',
    'U6.S2': r'\s+(?=\d\.)',
    'U6.S3': r'\n',
    'U6.S4': r'\n',
    'U6.S5': None,
    'U6.S6': r'\n\s*\n',
    'crispr': r'(?=\d/)',       # the author numbered the stages 0/… 1/… 2/… 3/…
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


def split_lines(sid, actions):
    """The instruction cut into the stages its author numbered. Splitting only."""
    rule = SPLIT[sid]
    lines = [x.strip() for x in re.split(rule, actions)] if rule else [actions]
    lines = [x for x in lines if x]
    for ln in lines:
        assert ln in actions, f'{sid}: a split line is not on the sheet: {ln!r}'
    return lines


def public_sheet(st):
    """What a page is given of one Build a Station sheet: all but the module choices.

    If the author has answered the cards of an earlier version, the answers come
    along word for word (`moves`, by card id), with the version number and date.
    The first sheet is not rewritten: the station file decides what each answer
    settles or replaces."""
    return {
        'id': st['id'],
        'kind': 'station',
        'invention': st['invention'],
        'purpose': st['purpose'],
        'pieces': [{'text': p['text'], 'chosen': p['chosen']} for p in st['pieces']],
        'A': {k: st['A'][k] for k in ('name', 'what', 'borrowed', 'know', 'away')},
        'B': {k: st['B'][k] for k in ('actions', 'wrong', 'sentence')},
        'lines': split_lines(st['id'], st['B']['actions']),
        **revision_of(st),
    }


def public_trail(tr):
    """What a page is given of one Invention Trail sheet.

    Which stations go into the trainer is read off table C mechanically: a
    station is marked when its name stands in the "Which station" cell word for
    word. Nothing is guessed — a name that is not there stays unmarked, and the
    station file can put a card on that.

    `A` and `B` carry the trail's name and the trainer spec under the names the
    engine already uses for a Build a Station sheet (the page title, the final
    sentence and the hand-in file), so one engine serves both kinds.
    """
    which, A, C = tr['C']['which'], tr['A'], tr['C']
    stations = [{'n': s['n'], 'chosen': s['name'] in which,
                 **{k: s[k] for k in ('name', 'what', 'borrowed', 'module', 'away', 'verdict')}}
                for s in tr['stations']]
    assert any(s['chosen'] for s in stations), \
        f"{tr['id']}: no station name stands in {which!r} — read table C by hand"
    return {
        'id': tr['id'],
        'kind': 'trail',
        'A': {k: A[k] for k in ('invention', 'name', 'sentence', 'module')},
        'stations': stations,
        'C': {k: C[k] for k in ('which', 'actions', 'wrong', 'sentence')},
        'B': {'actions': C['actions'], 'wrong': C['wrong'], 'sentence': C['sentence']},
        'lines': split_lines(tr['id'], C['actions']),
        'version': 1,
    }


def public_answers(an):
    """What a page is given of one sheet of answered questions: all of it.

    The sheet is the teacher's questions with the student's answers under them.
    Each answer is one line of the instruction (`lines`), so a stage is built
    from each, in the order of the questions.
    """
    # `blocks` is there when the sheet came with formatting: the paragraphs of the answer, each with its kind
    qa = [{k: x[k] for k in ('n', 'q', 'a', 'blocks') if k in x} for x in an['qa']]
    assert [x['n'] for x in qa] == list(range(1, len(qa) + 1)), f"{an['id']}: the questions are not numbered 1..n"
    for x in qa:
        assert 'blocks' not in x or '\n\n'.join(b['t'] for b in x['blocks']) == x['a'], f"{an['id']}: answer {x['n']} and its paragraphs differ"
    ed = EDITIONS.get(an['id'])
    return {
        'id': an['id'],
        'kind': 'answers',
        'title': an['title'],
        'intro': an['intro'],
        'qa': qa,
        'lines': [x['a'] for x in qa],
        'modules': MAP_MODULES,
        'version': 1,
        # the builder's edition of the trainer, and where the first one is kept (see EDITIONS)
        **({'edition': ed['edition'],
            'first': {'href': f"{SITE}{ed['first']}.html", 'date': long_date(ed['first_date'])}} if ed else {}),
    }


def title_of(raw):
    """The name a page goes by: its author's name for the station or the trail, or the title of a sheet of answers."""
    return raw['title'] if 'qa' in raw else raw['A']['name']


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
    <div class="eyebrow">Meridian Life Sciences &middot; __UNIT__</div>
    <h1><span class="vt">__TITLE__</span></h1>
    <span class="madeby">✏️ Student station &middot; __BADGE__</span>
    <p class="lede">__LEDE__</p>__REVNOTE__
    <div class="controls">
      <div class="seg" id="segStages" role="tablist" aria-label="Stages"></div>
      <button class="ghost" id="btnReset" type="button">Start over</button>
    </div>
    <p class="stagenote" id="stageNote"></p>
  </header>

  <main id="stageHost"></main>

  <section class="card" id="logCard">
    <h2>__LOGHEAD__ <span class="count" id="logCount"></span></h2>
    <table class="logtable" id="logTable"></table>
    <p class="logdone" id="logDone" hidden></p>
  </section>

  <section class="sheetfoot" id="sheetFoot" hidden></section>

  <footer class="foot">
    <div class="cur">
      <span class="chip con">__CHIP__</span>
      <span class="chip plain">student station</span>
    </div>
    __FOOTLINKS__<br>
    __OTHERSLABEL__: __OTHERS__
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


# Where each kind of sheet came from, and where its page points back to.
CHROME = {
    'station': {
        'unit': 'Ecosystems &amp; biodiversity',
        'chip': 'U6 &middot; ecosystems &amp; biodiversity',
        'lede': ('A student in the class wrote the instructions for this trainer in '
                 f'<a href="{SITE}buildastation.html">Build a Station</a>.'
                 ' It was built from that sheet <b>exactly as written</b>: nothing was corrected and nothing'
                 ' was added without saying so. Where the sheet did not fit together, the builder did not fix'
                 ' it &mdash; an <b>amber card</b> marks the spot. If this is your station, change it or defend it.'),
        'loghead': 'Where the builder got stuck',
        'footlinks': ('Part of the Meridian map: '
                      f'<a href="{SITE}goals-map-11-14.html">Science Map 11&ndash;14</a> &middot; '
                      f'<a href="{SITE}buildastation.html">Build a Station</a>'),
        'otherslabel': 'The other student stations',
    },
    'trail': {
        'unit': 'Molecular genetics',
        'chip': 'U3 &middot; molecular genetics',
        'lede': ('A student in the class took one invention apart into the borrowed pieces it stands on, '
                 'laid them out as a trail of stations, and wrote the instructions for the station that '
                 'was to become a trainer &mdash; the Invention Trail project. It was built from that sheet '
                 '<b>exactly as written</b>: nothing was corrected and nothing was added without saying so. '
                 'Where a question came up while building it, the builder did not answer it alone &mdash; it is '
                 'put to you on an <b>amber card</b>. The first stage says how many there are and what kind. '
                 'Changing a line and defending a line count the same.'),
        'loghead': 'The questions about your sheet',
        'footlinks': ('Part of the Meridian map: '
                      f'<a href="{SITE}goals-map-15-18.html">Science Map 15&ndash;18</a> &middot; '
                      f'<a href="{SITE}aimthescissors.html">Aim the Scissors</a>'),
        'otherslabel': 'The other trails',
    },
    'answers': {
        # the unit and the chip are those of the sheet's own station on the map: see answers_chrome()
        'lede': ('A student in the class was given a set of questions to explore and wrote down the answers. '
                 'This trainer was built from those answers <b>exactly as written</b>, as if they were the '
                 'instruction for a trainer: nothing was corrected and nothing was added without saying so. '
                 'Where a question came up while building it, the builder did not answer it alone &mdash; it is '
                 'put to you on an <b>amber card</b>. The first stage says how many there are and what kind. '
                 'Changing a line and defending a line count the same.'),
        # a light page (LIGHT) says the same in two sentences; __N__ is the number of questions
        'lede_light': ('Built from a student&rsquo;s answers to __N__ questions, <b>exactly as written</b>. '
                       'Play each stage. Where the builder had a question about the sheet, an <b>amber card</b> asks it.'),
        'loghead': 'The questions about your sheet',
        'otherslabel': 'Other student work on this map',
    },
}

# The trainers of the site that a sheet of answers leads on to, named in the foot of its page.
ANSWERS_NEXT = {
    'wolves': [('tracethetrait.html', 'Trace the Trait')],
    'hiv': [('changetheshape.html', 'Change the Shape'), ('copycode.html', 'Copy the Code')],
}


def answers_chrome(an):
    """The header and the foot of a page built from a sheet of answers: its unit is the one its station stands in."""
    unit = int(an['node'][1:an['node'].index('.')])
    module = MAP_MODULES[unit - 1]
    low = module[0].lower() + module[1:]
    light = an['id'] in LIGHT
    words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
    n = len(an['qa'])
    return dict(CHROME['answers'],
                lede=(CHROME['answers']['lede_light'].replace('__N__', words[n] if n < len(words) else str(n))
                      if light else CHROME['answers']['lede']),
                unit=esc(module),
                chip=f'U{unit} &middot; {esc(low)}',
                footlinks=('Part of the Meridian map: '
                           f'<a href="{SITE}goals-map-15-18.html">Science Map 15&ndash;18</a>'
                           + ''.join(f' &middot; <a href="{SITE}{page}">{esc(name)}</a>' for page, name in ANSWERS_NEXT[an['id']])))

# Which sheets a page names in its foot as "the others". A trail names the other trails, a station
# the other stations; a sheet of answers names all the student work of its map, trails included.
OTHERS_OF = {'station': ('station',), 'trail': ('trail',), 'answers': ('trail', 'answers')}


def build():
    built = []
    jobs = ([('station', st, public_sheet) for st in STATIONS if st.get('trainer')] +
            [('trail', tr, public_trail) for tr in TRAILS if tr.get('trainer')] +
            [('answers', an, public_answers) for an in ANSWERS if an.get('trainer')])
    titles = {}
    for kind, raw, _ in jobs:
        titles[raw['id']] = title_of(raw)
    for kind, raw, to_sheet in jobs:
        sid, slug = raw['id'], raw['trainer']
        assert re.fullmatch(r'station-[a-z0-9-]+', slug), f'{sid}: bad slug {slug!r}'
        src = HERE / STATION_SRC[sid]
        if not src.exists():
            print(f'  skipped {sid}: {src.name} is not written yet')
            continue
        others = ' &middot; '.join(
            f'<a href="{SITE}{o["trainer"]}.html">{esc(title_of(o))}</a>'
            for k, o, _ in jobs if k in OTHERS_OF[kind] and o['id'] != sid and (HERE / STATION_SRC[o['id']]).exists())
        sheet = to_sheet(raw)
        chrome = answers_chrome(raw) if kind == 'answers' else CHROME[kind]
        # a light page is switched on in two places, the station's file and LIGHT above: they must say the same
        is_light = bool(re.search(r'^\s*light:\s*true\b', src.read_text(encoding='utf-8'), re.M))
        assert is_light == (sid in LIGHT), f"{sid}: 'light: true' in {src.name} and LIGHT in build.py disagree"
        revised = sheet['version'] > 1
        badge = f"version {sheet['version']}, built exactly as written" if revised else 'built exactly as written'
        revnote = ('\n    <p class="lede rev">This is the <b>second version</b>. The author played the first one and answered every '
                   f"card in it on {sheet.get('revised')}. The answers are built in, word for word: a <b>green card</b> shows "
                   'each one at the place it changed, and the lines of the sheet that it overtook are shown in grey.</p>') if revised else ''
        page = (PAGE
                .replace('__BADGE__', badge)
                .replace('__REVNOTE__', revnote)
                .replace('__STYLE__', BASE_STYLE + EXTRA_STYLE)
                .replace('__TITLE__', esc(title_of(raw)))
                .replace('__UNIT__', chrome['unit'])
                .replace('__CHIP__', chrome['chip'])
                .replace('__LEDE__', chrome['lede'])
                .replace('__FOOTLINKS__', chrome['footlinks'])
                .replace('__OTHERSLABEL__', chrome['otherslabel'])
                .replace('__LOGHEAD__', chrome['loghead'])
                .replace('__SITE__', SITE)
                .replace('__OTHERS__', others or 'none yet')
                .replace('__ID__', js(sid))
                .replace('__SLUG__', js(slug))
                .replace('__SHEET__', js(sheet))
                .replace('__NAMES__', js(titles))
                .replace('__ENGINE__', ENGINE)
                .replace('__STATION__', src.read_text(encoding='utf-8')))

        assert page.startswith('<!DOCTYPE html>')
        assert page.count('<script>') == 1 and page.count('</script>') == 1, f'{sid}: script tags'
        assert not re.search(r'__[A-Z]+__', page), f'{sid}: a placeholder was left unfilled'
        if kind == 'station':
            # module choices are not shown for now: they must not reach a page in any form
            for st_piece in raw['pieces']:
                assert '"mod"' not in page
                assert not st_piece['mod'] or st_piece['mod'] not in page, f"{sid}: the module label of a piece leaked into the page ({st_piece['mod']})"
            assert raw['A']['modules'] not in page, f'{sid}: the claimed modules leaked into the page'
            assert 'Energy for life' not in page, f'{sid}: a module name leaked into the page'
        elif kind == 'answers':
            # every question and every answer reaches the page whole
            for x in raw['qa']:
                assert js(x['q'])[1:-1] in page and js(x['a'])[1:-1] in page, f"{sid}: question {x['n']} did not reach the page whole"
        else:
            # the other way about: the project asks for a station per module, so each one is named
            for s in sheet['stations']:
                assert s['module'] in page, f"{sid}: station {s['n']} lost its module ({s['module']})"

        out = ROOT / f'{slug}.html'
        out.write_text(page, encoding='utf-8')
        built.append(slug)
        n = len(sheet['lines'])
        print(f'  wrote {out.name}  ({len(page)} chars, {n} instruction lines'
              + (f", {len(sheet['stations'])} stations" if kind == 'trail' else '') + ')')
    return built


def build_first_versions():
    """The first edition of a trainer that has since been built again: the page as it was published, kept whole.

    The stored page is not built again and not edited. Two things are added when it is written out, both
    by this function and nothing else: the words "(first version)" in the title of the browser tab, and one
    line at the top of the page that says what it is and where the current trainer is.
    """
    raws = {r['id']: r for r in list(STATIONS) + list(TRAILS) + list(ANSWERS)}
    written = []
    for sid, ed in EDITIONS.items():
        raw = raws[sid]
        slug, first = raw['trainer'], ed['first']
        assert re.fullmatch(r'station-[a-z0-9-]+', first) and first != slug, f'{sid}: bad address for the first edition {first!r}'
        stored = (FIRST_DIR / f'{slug}.html').read_text(encoding='utf-8')
        title = esc(title_of(raw))
        tab = f'<title>{title} &middot; student station'
        top = '<div class="wrap">\n'
        assert stored.count(tab) == 1 and stored.count(top) == 1, f'{sid}: the stored first edition is not the page this script wrote'
        note = ('  <p style="margin:0 0 18px;padding:10px 14px;border-radius:12px;background:#FFF3C4;color:#7A5B00;'
                'font-size:14px;line-height:1.45">&#128204; This is the <b>first version</b> of this trainer, kept as it was on '
                f"{long_date(ed['first_date'])}. "
                f'<a href="{SITE}{slug}.html" style="color:#5B21B6;font-weight:700">Open the current version &rarr;</a></p>\n')
        page = stored.replace(tab, f'<title>{title} (first version) &middot; student station').replace(top, top + note)
        assert len(page) == len(stored) + len(' (first version)') + len(note)
        out = ROOT / f'{first}.html'
        out.write_text(page, encoding='utf-8')
        written.append(first)
        print(f'  wrote {out.name}  (the first edition of {slug}, as published on {ed["first_date"]})')
    return written


if __name__ == '__main__':
    print('student-station trainers:')
    build()
    build_first_versions()
