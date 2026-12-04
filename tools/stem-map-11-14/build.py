#!/usr/bin/env python3
"""STEM Map 11–14 = the Science Map 11–14 (Life Sciences) + School Math 11–14.

    python3 tools/stem-map-11-14/build.py        ->  stem-map-11-14.html in the repo root

Life Sciences is not copied here. This script imports tools/goals-map/build.py
and takes its goals, links, trails, attached trainers and student stations as
they are, so whatever changes on the Science Map shows up here on the next run.

School Math comes from school-math-11-14.json, which extract_math_goals.py
makes from the teacher's mastery sheet (goals only: see that script).

What this file adds by hand:
  * kid-facing names, formal names and emoji for the math goals   (MATH)
  * skill paths inside each math unit, bridges between math units (MATH_EDGES)
  * the bridges between School Math and Life Sciences             (STEM_BRIDGES)
  * the trails that walk through both subjects                    (STEM_TRAILS)
"""
import copy
import importlib.util
import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True     # importing the Science Map generator must not leave a __pycache__ in the repo

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
OUT = ROOT / 'stem-map-11-14.html'

# ---------------------------------------------------------------------------
# Life Sciences: straight from the Science Map generator.
# ---------------------------------------------------------------------------
_spec = importlib.util.spec_from_file_location('science_map_11_14', HERE.parent / 'goals-map' / 'build.py')
ls = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ls)          # prints its own summary; does not write the Science Map

# ---------------------------------------------------------------------------
# Canvas. The Science Map is drawn on 1600 x 1000 and keeps its shape here: it
# is only moved right and down to make room for School Math on the left. The
# page is wider than it is tall, so extra width costs no zoom; extra height would.
# ---------------------------------------------------------------------------
CANVAS = {'w': 2140, 'h': 1100}
LS_DX, LS_DY = 540, 60

SUBJECTS = {
    'ls':   {'name': 'Life Sciences'},
    'math': {'name': 'School Math'},
}

# ---------------------------------------------------------------------------
# School Math
# ---------------------------------------------------------------------------
MATH_SRC = json.loads((HERE / 'school-math-11-14.json').read_text(encoding='utf-8'))

# name: as shown on the map (sentence case, like the Life Sciences units). It is
# checked against the sheet's topic, so a renamed unit stops the build.
# M2 sits above M1 on purpose: Geometry bridges mostly to the top and middle of
# the Science Map, Numbers & Proportion mostly to its lower half.
MATH_UNITS = {
    1: {'name': 'Numbers, equations & proportion', 'deep': '#0E7490', 'soft': '#DFF5FA', 'ax': 300, 'ay': 830},
    2: {'name': 'Geometry & measure',              'deep': '#A21CAF', 'soft': '#FAE8FD', 'ax': 300, 'ay': 300},
    # A unit that has a topic but no goals yet gets no colour and no place on the
    # canvas: it is listed under "upcoming" and shown as a dashed chip in the legend.
    3: {'name': 'TRIZ + Mind break'},
}

# anchor: how the goal starts in the sheet. Codes are positional (M1.K2 is "the
# second Knowledge line of Unit 1"), so if the teacher inserts or reorders goals
# the labels below would silently land on the wrong goal. The anchor catches that.
MATH = {
 'M1.K1': dict(anchor='Rational numbers.',        formal='Rational numbers',
               kid='Slices, points & minus signs', emoji='🍕'),
 'M1.K2': dict(anchor='Equations & proportions.', formal='Equations & proportions',
               kid='Keep both sides balanced',     emoji='🏋️'),
 'M1.K3': dict(anchor='Systems & similarity.',    formal='Systems & similarity',
               kid='Where two lines meet',         emoji='📍'),
 'M1.A1': dict(anchor='Calculates multi-step',    formal='Multi-step calculations',
               kid="Don't drop the minus sign",    emoji='🧮'),
 'M1.A2': dict(anchor='Solves linear equations',  formal='Linear equations & proportion problems',
               kid='Hunt down the x',              emoji='🗺️'),
 'M1.C1': dict(anchor='Writes an original word problem', formal='Original word problem',
               kid='Write your own puzzle',        emoji='🧩'),
 'M1.C2': dict(anchor='Explains the algebra',     formal='Algebra ↔ geometry link',
               kid='Draw it or solve it?',         emoji='📈'),
 'M1.C3': dict(anchor='Mini-investigation with proportion', formal='Shadow investigation (Thales)',
               kid='Measure a tree by its shadow', emoji='📏'),
 'M2.K1': dict(anchor='Angles and lines.',        formal='Angles & lines',
               kid='The angle rulebook',           emoji='📐'),
 'M2.K2': dict(anchor='Polygons.',                formal='Polygons',
               kid='Every shape hides triangles',  emoji='🔺'),
 'M2.A1': dict(anchor='Finds missing angles',     formal='Missing angles, with reasons',
               kid='Crack the missing angle',      emoji='❓'),
 'M2.A2': dict(anchor='Calculates interior and exterior angles', formal='Polygon angle calculations',
               kid='How many sides?',              emoji='🛑'),
 'M2.C1': dict(anchor='Builds a proof chain',     formal='Proof chain',
               kid="Why measuring isn't proof",    emoji='🔗'),
 'M2.C2': dict(anchor='Investigates tessellations', formal='Tessellation investigation',
               kid='Tile a floor with no gaps',    emoji='🧱'),
}


def E(s, t, type_, reason, links=None):
    return {'s': s, 't': t, 'type': type_, 'reason': reason, 'links': links or []}


# 'unit'  = skill path inside one unit (solid)
# 'cross' = bridge between two units of the same subject (dashed violet, as on the Science Map)
MATH_EDGES = [
 # M1 · Numbers, equations & proportion
 E('M1.K1', 'M1.A1', 'unit', 'The sign and conversion rules, now used at speed in long calculations.'),
 E('M1.K1', 'M1.A2', 'unit', 'Fractional coefficients: every equation leans on your fraction skills.'),
 E('M1.K2', 'M1.A2', 'unit', 'The balance principle becomes a method: brackets, fractions, x on both sides.'),
 E('M1.A2', 'M1.C1', 'unit', 'From solving word problems to writing one that really works.'),
 E('M1.K3', 'M1.C2', 'unit', 'The intersection point is where the picture and the equations agree.'),
 E('M1.K3', 'M1.C3', 'unit', 'Similar triangles are what make the shadow method work.'),
 E('M1.K2', 'M1.C3', 'unit', 'The height of the tree comes out of a single proportion.'),
 # M2 · Geometry & measure
 E('M2.K1', 'M2.A1', 'unit', 'Angle facts become the reasons in a because… therefore… chain.'),
 E('M2.K1', 'M2.K2', 'unit', 'The polygon formula is built out of triangles and their 180°.'),
 E('M2.K2', 'M2.A2', 'unit', 'The angle-sum formula, run forwards and backwards.'),
 E('M2.A1', 'M2.C1', 'unit', 'Justifying every step is a proof in miniature.'),
 E('M2.K2', 'M2.C2', 'unit', 'Angles meeting at one vertex must add up to exactly 360° — that decides which shapes tile.'),
 E('M2.A2', 'M2.C2', 'unit', 'You need each interior angle before you can test a tiling.'),
 # between the two math units
 E('M1.A2', 'M2.A1', 'cross', 'When the angles are written with x, the geometry problem turns into an equation to solve.'),
 E('M1.K3', 'M2.K1', 'cross', 'Parallel lines make equal angles — and equal angles are what make triangles similar.'),
 E('M1.C2', 'M2.C1', 'cross', 'A graph only hints at the answer and a measurement only comes close. Algebra and proof make it exact.'),
]

# ---------------------------------------------------------------------------
# Bridges between School Math and Life Sciences ('stem', dotted dark).
#
# Always written math -> science. A bridge is here only if the science goal
# really uses the math: the quantity is named in the goal or in how it is
# checked (magnification, a weighed amount, a rate, a table and a graph, a
# Punnett square), or the two goals ask the same question (how do you know?).
# ---------------------------------------------------------------------------
STEM_BRIDGES = [
 # rational numbers
 E('M1.K1', 'U2.A1', 'stem', 'One in four = ¼ = 0.25 = 25%. A Punnett square gives its answers as fractions.'),
 E('M1.K1', 'U7.A1', 'stem', 'Salt and ice together drop below 0 °C: negative numbers on a real thermometer.'),
 E('M1.K1', 'U8.C1', 'stem', 'A cold pack ends up colder than it started, so its temperature change is a negative number.'),
 E('M1.A1', 'U9.A2', 'stem', 'An average is a multi-step calculation with decimals. One slip, and you have made your own anomaly.'),
 E('M1.A1', 'U6.K1', 'stem', 'Only about a tenth of the energy survives each step of a food chain: 1000 → 100 → 10. Fractions multiplied in a row.'),
 # equations & proportion
 E('M1.K2', 'U8.A1', 'stem', 'The sealed bag weighs the same before and after: what goes in equals what comes out. A reaction balances the way an equation does.'),
 E('M1.K2', 'U7.K2', 'stem', 'A formula is a ratio. H₂O means two hydrogen atoms for every oxygen — in a drop or in an ocean.'),
 E('M1.K2', 'U5.A2', 'stem', 'Twice the sugar, twice the gas? That is a proportion — and the yeast decides whether it holds.'),
 E('M1.A2', 'U1.A1', 'stem', 'Magnification is a scale: the size you see = the real size × the magnification. A map shrinks the world, a microscope enlarges it.'),
 E('M1.A2', 'U7.A3', 'stem', 'Grams of salt per 100 g of seawater: salinity is a proportion, so samples of any size can be compared.'),
 E('M1.A2', 'U4.A1', 'stem', 'Count the beats for 15 seconds and multiply by 4. Beats per minute is a proportion problem.'),
 E('M1.A2', 'U6.A2', 'stem', 'Count the plants in a few quadrats, then scale up to the whole meadow: sampling runs on proportion.'),
 # coordinates, pictures and similarity
 E('M1.K3', 'U9.A2', 'stem', 'Every point on your graph is a pair (x, y) — the coordinates you already read and plot.'),
 E('M1.C1', 'U3.C1', 'stem', 'Your drop-test table is full of real numbers. Turn them into a word problem a classmate has to solve.'),
 E('M1.C2', 'U9.C1', 'stem', 'A graph shows the pattern at a glance; the numbers give the exact answer. A good report uses both, and says how far each can be trusted.'),
 E('M1.C3', 'U6.C1', 'stem', 'How tall is that tree? Measure it from its shadow and put the height in your field guide. No climbing needed.'),
 # geometry
 E('M2.K1', 'U9.K1', 'stem', 'A postulate is accepted, a theorem is proved, a hypothesis is tested. Three different ways a statement earns trust.'),
 E('M2.K2', 'U1.A3', 'stem', 'Onion skin under the microscope is a tessellation: the cells fit together with no gaps and no overlaps.'),
 E('M2.A1', 'U9.A3', 'stem', 'Every step needs a reason. In geometry the reason is a rule; in science it is evidence. Because…, therefore… works in both.'),
 E('M2.A2', 'U3.A2', 'stem', 'Five petals around one centre: 360° ÷ 5 = 72° between neighbours — the exterior angle of a regular pentagon.'),
 E('M2.C1', 'U9.K2', 'stem', 'Your measured triangle sums came out close to 180°, never exactly. That is why scientists repeat measurements — and why mathematicians prove.'),
 E('M2.C2', 'U6.K3', 'stem', 'Only three regular polygons tile a plane on their own. Honeybees use the hexagon: the one that stores the most honey for the least wax.'),
]

# ---------------------------------------------------------------------------
# Trails through both subjects. The first three are the three settings the
# math goal M1.A2 itself names for proportion: scale, recipes, speed.
# ---------------------------------------------------------------------------
STEM_TRAILS = [
 {'id': 'scale', 'name': '📏 The Scale Trail',
  'desc': 'One proportion measures a cell under the microscope and a tree on the mountain',
  'steps': ['M1.K2', 'M1.A2', 'U1.A1', 'M1.K3', 'M1.C3', 'U6.C1']},
 {'id': 'recipe', 'name': '🧂 The Recipe Trail',
  'desc': 'Ratios run chemistry: H₂O, salty seas, hungry yeast — and nothing gets lost',
  'steps': ['M1.K2', 'U7.K2', 'M1.A2', 'U7.A3', 'U5.A2', 'U8.A1']},
 {'id': 'speed', 'name': '⏱️ The Speed Trail',
  'desc': 'Beats per minute, bubbles per minute, metres per second — then write your own problem',
  'steps': ['M1.A2', 'U4.A1', 'U5.A2', 'U3.C1', 'M1.C1']},
 {'id': 'number', 'name': '🔢 The Number Trail',
  'desc': 'Minus signs in salty ice, quarters in a family, tenths in a food chain',
  'steps': ['M1.K1', 'U7.A1', 'U8.C1', 'U2.A1', 'M1.A1', 'U6.K1']},
 {'id': 'data', 'name': '📊 The Data Trail',
  'desc': 'From a count in the meadow to a graph you can trust',
  'steps': ['U6.A2', 'M1.A2', 'M1.A1', 'U9.A2', 'M1.K3', 'M1.C2', 'U9.C1']},
 {'id': 'shape', 'name': '🐝 The Shape Trail',
  'desc': 'Why flowers count to five and bees build hexagons',
  'steps': ['M2.K1', 'U3.A2', 'M2.A2', 'M2.K2', 'U1.A3', 'M2.C2', 'U6.K3']},
 {'id': 'proof', 'name': '🔗 The Proof Trail',
  'desc': 'Math proves, science tests: how do you ever know?',
  'steps': ['M2.K1', 'M2.A1', 'M2.C1', 'U9.K2', 'U9.K1', 'U9.A3']},
]

TRAIL_GROUPS = [
    {'key': 'stem', 'label': 'Math ↔ science trails:'},
    {'key': 'ls',   'label': 'Life Sciences trails:'},
]

# The bridges between the two subjects are what this map is for, so they are
# drawn when it opens. Bridges between units of one subject stay behind their
# button, as on the Science Map 11–14.
STEM_ON_AT_START = True
CROSS_ON_AT_START = ls.BRIDGES_ON_AT_START

# ===========================================================================
# assemble
# ===========================================================================
units, upcoming = {}, []

for n, u in ls.UNITS.items():
    units[f'U{n}'] = {'code': f'U{n}', 'subject': 'ls', 'name': u['name'], 'deep': u['deep'], 'soft': u['soft'],
                      'ax': u['ax'] + LS_DX, 'ay': u['ay'] + LS_DY}

math_goals = []
for mu in MATH_SRC['units']:
    n = mu['n']
    assert n in MATH_UNITS, f"School Math Unit {n} ({mu['topic']!r}) is new in the sheet: give it an entry in MATH_UNITS"
    meta = MATH_UNITS[n]
    assert meta['name'].lower() == mu['topic'].lower(), \
        f"Unit {n} is called {mu['topic']!r} in the sheet but {meta['name']!r} here"
    if not mu['goals']:
        upcoming.append({'code': f'M{n}', 'subject': 'math', 'name': meta['name']})
        continue
    assert 'ax' in meta, f"Unit {n} now has goals: give it a colour and a place (deep, soft, ax, ay) in MATH_UNITS"
    units[f'M{n}'] = {'code': f'M{n}', 'subject': 'math', 'name': meta['name'], 'deep': meta['deep'],
                      'soft': meta['soft'], 'ax': meta['ax'], 'ay': meta['ay']}
    math_goals += [(f'M{n}', g) for g in mu['goals']]

sheet_codes = {g['code'] for _, g in math_goals}
assert sheet_codes == set(MATH), 'math labels do not match the goals in the sheet: ' + str(sorted(sheet_codes ^ set(MATH)))

# Life Sciences nodes first, in their own order: the force layout seeds every
# node from its index, so this keeps the Science Map's shape recognisable.
nodes = []
for n in copy.deepcopy(ls.nodes):
    n['unit'] = f"U{n['unit']}"
    nodes.append(n)
LS_GOALS = ls.GOAL_COUNT
LS_STATIONS = len(nodes) - LS_GOALS

for unit_code, g in math_goals:
    m = MATH[g['code']]
    assert g['text'].startswith(m['anchor']), \
        f"{g['code']} no longer starts with {m['anchor']!r} — the sheet was reordered or reworded. " \
        f"It now reads: {g['text'][:70]!r}. Fix MATH (and any bridge or trail that used this code)."
    nodes.append({
        'id': g['code'], 'unit': unit_code, 'strand': g['strand'],
        'label': m['kid'], 'formal': m['formal'], 'emoji': m['emoji'],
        'text': g['text'], 'evidence': g['evidence'], 'links': [],
    })
MATH_GOALS = len(math_goals)

edges = copy.deepcopy(ls.edges) + MATH_EDGES + STEM_BRIDGES

trails = [dict(t, group='stem') for t in STEM_TRAILS] + [dict(t, group='ls') for t in copy.deepcopy(ls.TRAILS)]

# ===========================================================================
# validation
# ===========================================================================
by_id = {n['id']: n for n in nodes}
assert len(by_id) == len(nodes), 'duplicate node id'
subj = lambda i: units[by_id[i]['unit']]['subject']

pairs = set()
for e in edges:
    assert e['s'] in by_id, 'unknown source ' + e['s']
    assert e['t'] in by_id, 'unknown target ' + e['t']
    assert e['s'] != e['t']
    key = tuple(sorted([e['s'], e['t']]))
    assert key not in pairs, 'duplicate edge ' + str(key)
    pairs.add(key)
    us, ut = by_id[e['s']]['unit'], by_id[e['t']]['unit']
    if e['type'] == 'unit':
        assert us == ut, f"{e['s']}–{e['t']} is marked as a skill path but joins two units"
    elif e['type'] == 'cross':
        assert us != ut and subj(e['s']) == subj(e['t']), f"{e['s']}–{e['t']}: a cross-unit bridge stays inside one subject"
    elif e['type'] == 'stem':
        assert (subj(e['s']), subj(e['t'])) == ('math', 'ls'), f"{e['s']}–{e['t']}: write subject bridges math -> science"
    else:
        raise AssertionError('unknown edge type ' + e['type'])

deg = {i: 0 for i in by_id}
for e in edges:
    deg[e['s']] += 1; deg[e['t']] += 1
isolated = sorted(i for i, d in deg.items() if d == 0)
assert not [i for i in isolated if i.startswith('M')], 'a math goal has no link at all: ' + str(isolated)

stem_deg = {i: 0 for i in by_id}
for e in edges:
    if e['type'] == 'stem':
        stem_deg[e['s']] += 1; stem_deg[e['t']] += 1
unbridged = sorted(c for c in MATH if stem_deg[c] == 0)

ls_emoji = {n['emoji'] for n in nodes if n['unit'].startswith('U')}
math_emoji = [m['emoji'] for m in MATH.values()]
assert len(set(math_emoji)) == len(math_emoji), 'two math goals share an emoji'
assert not (set(math_emoji) & ls_emoji), 'a math goal reuses a Life Sciences emoji: ' + str(set(math_emoji) & ls_emoji)

trail_ids = [t['id'] for t in trails]
assert len(set(trail_ids)) == len(trail_ids), 'two trails share an id (ids are progress keys)'
for t in trails:
    for s in t['steps']:
        assert s in by_id, f"trail {t['id']}: unknown step {s}"
    assert len(set(t['steps'])) == len(t['steps']), f"trail {t['id']}: a step is repeated"
    if t['group'] == 'stem':
        assert {subj(s) for s in t['steps']} == {'math', 'ls'}, f"trail {t['id']} must walk through both subjects"

count = lambda k: sum(1 for e in edges if e['type'] == k)
print(f"STEM map: {LS_GOALS} Life Sciences goals + {MATH_GOALS} School Math goals"
      f" (+ {LS_STATIONS} student stations) = {len(nodes)} nodes")
print(f"edges: {len(edges)} (skill paths {count('unit')}, cross-unit {count('cross')}, math<->science {count('stem')})")
print('isolated nodes:', isolated or 'none')
print('math goals without a bridge to Life Sciences:', unbridged or 'none')
print('upcoming math units (topic, no goals yet):', [u['code'] + ' ' + u['name'] for u in upcoming] or 'none')
print(f"trails: {sum(1 for t in trails if t['group'] == 'stem')} through both subjects"
      f" + {sum(1 for t in trails if t['group'] == 'ls')} Life Sciences")

# ===========================================================================
# write
# ===========================================================================
data = {
    'canvas': CANVAS, 'subjects': SUBJECTS, 'units': units, 'upcoming': upcoming,
    'nodes': nodes, 'edges': edges, 'trails': trails, 'trailGroups': TRAIL_GROUPS,
}
if __name__ == '__main__':
    tpl = (HERE / 'template.html').read_text(encoding='utf-8')
    html = (tpl.replace('__DATA__', json.dumps(data, ensure_ascii=False))
               .replace('__AGES__', '11–14')
               .replace('__CROSSLINK__', '<a class="ghost" style="text-decoration:none" href="goals-map-11-14.html" title="The Life Sciences map on its own">🧬 Science Map 11–14</a>')
               .replace('__CROSS_DEFAULT__', 'true' if CROSS_ON_AT_START else 'false')
               .replace('__STEM_DEFAULT__', 'true' if STEM_ON_AT_START else 'false'))
    for ph in ('__DATA__', '__AGES__', '__CROSSLINK__', '__CROSS_DEFAULT__', '__STEM_DEFAULT__'):
        assert ph not in html, f'template placeholder {ph} was left unfilled'
    OUT.write_text(html, encoding='utf-8')
    print('written', OUT, ',', len(html.encode('utf-8')), 'bytes')
