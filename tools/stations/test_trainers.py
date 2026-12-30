#!/usr/bin/env python3
"""Click every student-station trainer through from the sheet to the report.

For each page: the walk in WALKS is played in a real browser. Along the way
the test checks that
  - every word shown as coming from the sheet (.vt) really stands on the sheet,
    or, for a second version, in the answers its author handed in,
  - Next stays locked until the stage's task is done,
  - every seam listed for the station is met on the walk,
  - a card's answer field starts with the typed start the station gives it (or empty), and
    a field that holds only the typed start is not counted as an answer,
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
# the Invention Trail sheets (15-18) are built by the same engine into the same shape of page
TRAILS_FILE = REPO / 'tools/goals-map-15-18/invention-trails.json'
if TRAILS_FILE.exists():
    SHEETS.update({t['id']: dict(t, is_trail=True) for t in json.loads(TRAILS_FILE.read_text(encoding='utf-8'))})
# and so are the sheets of answered questions (15-18): a stage per answer
ANSWERS_FILE = REPO / 'tools/goals-map-15-18/student-answers.json'
if ANSWERS_FILE.exists():
    SHEETS.update({a['id']: dict(a, is_answers=True) for a in json.loads(ANSWERS_FILE.read_text(encoding='utf-8'))})
# the 15-18 map as its generator has it: the ten modules in the order of the units, and the name of every goal
MAP_SRC = (REPO / 'tools/goals-map-15-18/build.py').read_text(encoding='utf-8')
MAP_MODULES = re.findall(r"^ *\d+: +\{'name':'([^']+)', *'deep'", MAP_SRC, re.M)
MAP_GOALS = {c: a or b for c, a, b in re.findall(r"'(U\d+\.[KAC]\d+)':(?:'([^']*)'|\"([^\"]*)\")",
                                                 MAP_SRC[MAP_SRC.index('KID = {'):MAP_SRC.index('EMOJI = {')])}
MODULE_WORDS = ['Energy for life', 'Matter & particles', 'Chemical reactions', 'Cells & microscopy',
                'Ecosystems — food webs', 'Ecosystems — tree of life', 'Ecosystems — pollinators',
                'Genes & evolution', 'Human body & health', 'Reproduction', 'Thinking like a scientist']
# What the builder says about each part of the sentence, where a station's history depends on it.
# U6.S1 part 2 was 'shown' until a student's check on 6 Dec 2026 showed that it was not.
# U6.S2 is a second version: the trainer is checked against the author's answer of 6 Dec 2026,
# and stage 4 shows all three parts of it. (The sheet's own sentence was shown / not shown.)
VERDICTS = {
    'U6.S1': ['shown', 'half shown', 'half shown', 'not shown'],
    'U6.S2': ['shown', 'shown', 'shown'],
    'U6.S4': ['shown', 'shown', 'shown', 'shown'],
    'U6.S6': ['shown', 'shown'],
    # everything in the CRISPR sentence is on the screen in plain words before the player moves
    'crispr': ['half shown', 'half shown'],
    # a sheet of answers has no sentence: the same stage sets the twelve numbers of the sheet against the counts
    'wolves': ['close', 'does not match', 'matches the count', 'matches the count', 'close', 'matches the count',
               'close', 'matches the count', 'matches the count', 'no count found', 'close', 'matches the count'],
    # this sheet of answers has no sentence either: the stage checks one line of the author's own from each answer
    'hiv': ['half shown', 'shown', 'shown', 'half shown', 'not shown'],
}
# A trainer that was built again from the same sheet after the teacher's notes (EDITIONS in build.py) says which
# edition it is, in its saved state and in the hand-in. A sheet that is not named here has only its first.
EDITION = {'wolves': 2}
# What the hand-in of a fresh page lists under "WHAT I CHOSE ON THE WAY", where a page has choices of its own.
FRESH_CHOICES = {
    'wolves': [' - kills I gave to the bear (stage 3): 0 of 10', ' - the head of the pack (stage 4): not chosen',
               ' - answers that stay in the home unit, my guess (stage 7): not chosen — the builder: one'],
}
fails = []


def check(cond, msg):
    print(('  ok: ' if cond else 'FAIL: ') + msg)
    if not cond:
        fails.append(msg)


def norm(s):
    return re.sub(r'\s+', ' ', s).strip()


def moves_of(sheet):
    """The author's answers to the cards of the version before, by card id (empty for a first version)."""
    revs = sheet.get('revisions') or []
    return {m['card']: m['text'] for m in revs[-1]['moves']} if revs else {}


def title_of(sheet):
    """The name a page goes by: the author's name for the station or the trail, or the title of a sheet of answers."""
    return sheet['title'] if sheet.get('is_answers') else sheet['A']['name']


def corpus(sheet):
    if sheet.get('is_answers'):
        parts = [sheet['title'], sheet['intro']]
        for x in sheet['qa']:
            parts += [f"{x['n']}. {x['q']}", x['a']]
        return [norm(x) for x in parts if x]
    if sheet.get('is_trail'):
        parts = list(sheet['A'].values()) + list(sheet['C'].values())
        for st in sheet['stations']:
            parts += [f"{st['n']}. {st['name']}"] + [st[k] for k in ('name', 'what', 'borrowed', 'module', 'away', 'verdict')]
        return [norm(x) for x in parts]
    parts = [sheet['invention'], sheet['purpose']] + [p['text'] for p in sheet['pieces']]
    parts += [sheet['A'][k] for k in ('name', 'what', 'borrowed', 'know', 'away')]
    parts += [sheet['B'][k] for k in ('actions', 'wrong', 'sentence')]
    parts += list(moves_of(sheet).values())
    return [norm(x) for x in parts]


# ---- one walk per station: what a player does, stage by stage ----
# ('act', name[, nth]) clicks a tappable thing; 'next' goes on; ('seam', id) expects that card on screen;
# ('text', s) expects s in the stage; ('type', selector, text) fills a field; ('shot', name) keeps a picture.
# Second versions: ('settled', id) expects the green card of an answered card, ('nosettled', id) its absence;
# ('held', True/False) says whether the stage is holding its sheet line back; ('noact', name) that a thing cannot be tapped yet.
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
    # second version (6 Dec 2026): both guesses are made the wrong way, as the author planned
    'U6.S2': [
        ('text', 'answered every card'), ('notext', 'Trebouxia'), ('notext', 'partnership'), ('shot', 'sheet'), 'next',
        'locked', ('held', True), ('noact', 'open'), ('shot', 'built-0'),
        ('act', 'idea', 0), ('held', False), ('text', 'tap the lichen'), 'locked',
        ('act', 'open'), ('text', 'Not one plant'), ('text', 'threads are the fungus'), ('settled', 'wrong'), ('settled', 'plants'),
        ('text', 'Trebouxia'), ('shot', 'built', 'full'), 'next',
        'locked', ('act', 'lichen', 0), ('act', 'lichen', 1), 'locked', ('act', 'lichen', 2), ('text', 'Looked at: 3 / 3'), ('shot', 'look'), 'next',
        'locked', ('nosettled', 'gas'), ('shot', 'gas-0'), ('act', 'gas', 0), ('text', 'In the light'), ('shot', 'gas-day'), 'locked',
        ('act', 'gas', 1), ('text', 'In the dark'), ('settled', 'gas'), ('seam', 'day'), ('shot', 'gas-night', 'full'), 'next',
        'locked', ('noact', 'run'), ('act', 'water', 0), ('text', 'No roots, and no soil'), ('text', 'like a sponge'), ('shot', 'dirt-0'),
        ('act', 'run'), ('text', 'over its whole surface'), ('shot', 'dirt-1'), ('act', 'run'), ('act', 'run'), 'locked',
        ('act', 'run'), ('text', 'As dirty as before'), ('settled', 'clean'), ('shot', 'dirt-4'), 'locked',
        ('act', 'cmp', 0), ('text', 'Look again'), 'locked', ('act', 'cmp', 1), ('text', 'measured the air with a lichen'), ('seam', 'lines'),
        ('shot', 'walls', 'last'), ('shot', 'dirt-end', 'full'), 'next',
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
    # the planned wrong guess of stage 4 is made the wrong way, as the sheet plans
    'U6.S6': [
        ('notext', 'The builder got stuck'), ('shot', 'sheet'), 'next',
        'locked', ('shot', 'out-before'), ('act', 'gate'), ('text', 'twenty-four rabbits are out'), ('seam', 'moves'), ('seam', 'accident'),
        ('shot', 'out-after'), 'next',
        'locked', ('shot', 'boom-0'), ('noact', 'on'), ('act', 'years'), ('text', 'Twenty years on'), ('act', 'years'), ('act', 'years'),
        ('text', 'coast to coast'), 'locked', ('shot', 'boom-3'), ('act', 'on'), ('text', 'reach the beach'), ('seam', 'sea'), ('shot', 'boom-sea'), 'next',
        'locked', ('noact', 'after'), ('shot', 'virus-before'), ('act', 'lab'), ('text', 'nine dots in ten are gone'), 'locked', ('shot', 'virus-hit'),
        ('act', 'after'), ('text', 'Half the food is gone again'), ('seam', 'restore'), ('act', 'after'), ('text', 'As many rabbits as before'),
        ('shot', 'virus-after'), 'next',
        'locked', ('act', 'wi', 0), ('text', 'how stage 2 ended'), ('seam', 'away'), ('shot', 'whatif-virus'), 'locked',
        ('act', 'wi', 1), ('noact', 'lab'), 'locked', ('act', 'guess', 0), ('text', 'and you made it'), ('seam', 'local'),
        ('shot', 'whatif-release'), 'next',
    ],
    # the Invention Trail (15-18): both planned mistakes are made, then put right
    'crispr': [
        ('seam', 'defense'), ('text', 'They are not eight mistakes'),
        ('text', 'One real slip'), ('text', 'Not a problem at all'), ('shot', 'sheet'), 'next',
        'locked', ('act', 's', 0), ('act', 's', 1), ('act', 's', 2), 'locked',
        ('act', 's', 3), ('text', '4 / 4 tapped'), ('seam', 'told'), ('shot', 'intro'), 'next',
        'locked', ('act', 'q1', 0), ('text', 'Some bases do not match'), ('text', 'The sheet plans for this'),
        ('seam', 'tee'), ('seam', 'twelve'), ('shot', 'match-wrong', 'full'), 'locked',
        ('act', 'q1', 2), ('text', 'Move on!'), ('shot', 'match-right'), 'next',
        'locked', ('act', 'q2', 3), ('text', 'Guide RNA identifies the target'), ('seam', 'pam'), 'locked',
        ('act', 'q2', 1), ('text', 'they work together'), ('shot', 'parts'), 'next',
        'locked', ('noact', 'q3'), ('shot', 'missing-start'), ('act', 'run'),
        ('text', 'Cas9 cutting the DNA'), ('shot', 'missing-cut'), 'locked',
        ('act', 'q3', 0), ('text', 'Not quite'), ('seam', 'already'), 'locked',
        ('act', 'q3', 1), ('text', 'that cuts DNA'), 'locked',
        ('act', 'after'), ('text', 'stays in one piece'), ('seam', 'strand'), ('shot', 'missing-after'), 'next',
    ],
    # a sheet of answered questions (15-18), second edition of the trainer: a stage per answer, then the numbers;
    # the stage after the numbers is walked in AFTER_CHECK. The page is light: no answer is printed whole on a stage.
    'wolves': [
        ('text', 'not eight mistakes'), ('text', 'One real slip'), ('text', 'Yours to name'),
        ('notext', 'Wolves in Yellowstone are gray wolves'), ('notext', 'How the sheet begins'), ('shot', 'sheet'), 'next',
        # 1 · the pack: four sizes, then the two questions (each answered wrong first)
        'locked', ('notext', 'These two groups came from Canada'), ('act', 'size', 0), ('text', 'With 2 wolves, 50% of a kill each'), ('act', 'size', 1), ('act', 'size', 2), 'locked', ('noact', 'qa'),
        ('act', 'size', 3), ('text', '4 / 4 tried'), ('text', '3.3% of a kill each'), ('shot', 'pack-30'), 'locked',
        ('act', 'qa', 2), ('text', 'Look at the bar'), ('noact', 'qb'), 'locked', ('act', 'qa', 0), ('text', 'half a kill each'),
        ('act', 'qb', 3), ('text', 'one of them says it'), 'locked', ('act', 'qb', 1), ('seam', 'four'), ('shot', 'pack-done', 'full'), 'next',
        # 2 · the count: the three numbers over the chart, then how long a wolf lives, shown beside its own button
        'locked', ('noact', 'life'), ('act', 'start'), ('text', '14 wolves in 1995'), ('act', 'peak'), ('text', '174, in 2003'), 'locked',
        ('act', 'band'), ('text', '80 to 124 since 2009'), ('text', 'That is 17 years'), ('shot', 'count-three'), 'locked',
        ('notext', 'none of them is left'), ('act', 'life'), ('text', 'twelve and a half'), ('text', 'none of them is left'),
        ('seam', 'fear'), ('shot', 'count-life', 'full'), 'next',
        # 3 · the food web: the wolves out and back; ten kills that are tapped, one given back and taken again; who taught them;
        #     and the way back to the card of stage 1
        'locked', ('noact', 'kill'), ('shot', 'web-start'), ('act', 'out'), ('text', 'four dots became eight'), ('noact', 'kill'), ('shot', 'web-out'), 'locked',
        ('act', 'out'), ('noact', 'met'), ('kills', 0, 10), ('act', 'kill', 0), ('act', 'kill', 2), ('act', 'kill', 3), ('kills', 3, 7), ('text', 'tap 3 more'), 'locked', ('noact', 'met'),
        ('act', 'kill', 3), ('kills', 2, 8), ('text', 'tap 4 more'), ('act', 'kill', 3),
        ('act', 'kill', 5), ('act', 'kill', 7), 'locked', ('noact', 'met'), ('act', 'kill', 8), ('kills', 6, 4), ('text', 'That is more than half'),
        ('text', '2.5 kills each'), ('text', '1 kill each'), 'locked', ('act', 'kill', 9), ('text', '0.75 kills each'), ('act', 'kill', 9), ('shot', 'web-kills', 'full'),
        ('act', 'met', 0), ('text', 'Fewer than that'), 'locked', ('act', 'met', 2), ('text', 'Only 2.'), ('seam', 'taught'), ('shot', 'web-done', 'full'),
        ('act', 'go'), ('text', 'Why four, and not two?'), 'next', 'next', ('text', 'A kill is only worth what the pack can keep'), 'next',
        # 4 · the pair: either choice of head meets the other answer; then two questions, each with its picture beside it
        'locked', ('noact', 'last'), ('act', 'head', 2), ('text', 'Answer 1 agrees'), ('seam', 'head'), ('act', 'head', 0), ('text', 'Answer 4 agrees'), ('shot', 'pair-head'), 'locked',
        ('noact', 'only'), ('line', False), ('act', 'last', 1), ('text', 'Count on from the pair'), ('line', False), 'locked',
        ('act', 'last', 2), ('line', True), ('text', 'the line runs on to 8'), 'locked',
        ('years', False), ('act', 'only', 3), ('text', '90% of ten years'), ('years', False), 'locked',
        ('act', 'only', 2), ('years', True), ('text', 'here, year 7'), ('shot', 'pair-done', 'full'), 'next',
        # 5 · males and females: the rule tried on 26 collared wolves, the scales, the two notebooks
        'locked', ('noact', 'weigh'), ('shot', 'sex-blank'), ('act', 'coat1'), ('text', 'thirteen grey males, thirteen black females'), ('shot', 'sex-sheet'), 'locked',
        ('act', 'coat2'), ('text', 'The rule fits 10 of the 26'), ('seam', 'coat'), ('shot', 'sex-real'), 'locked',
        ('act', 'weigh'), ('text', '22% heavier'), 'locked', ('act', 'def'), ('text', 'it matches'), 'locked',
        ('act', 'hunt'), ('text', 'it does not match'), ('seam', 'hunt'), ('shot', 'sex-done', 'full'), 'next',
    ],
    # the second sheet of answers (15-18): five long answers that came with headings, lists and links; the trail stage is in AFTER_CHECK
    'hiv': [
        ('text', 'They are not eleven mistakes'), ('text', 'Fix in a minute'), ('text', 'Yours to decide'),
        ('text', 'The sheet has no title'), ('text', 'exactly as handed in · 1046 words'), ('shot', 'sheet'), 'next',
        # 1 · where each sentence happens
        'locked', ('tap', '[data-z="nuc"]'), ('text', 'Not there'), ('shot', 'inside-miss'),
        ('tap', '[data-z="dock"]'), ('seam', 'cd4t'), ('tap', '[data-z="ribo"]'), ('tap', '[data-z="cyto"]'), ('seam', 'ribosome'), 'locked',
        ('tap', '[data-z="nuc"]'), ('tap', '[data-z="out"]'), 'locked', ('shot', 'inside-5'),
        ('act', 'kill'), ('text', 'It is the whole cell'), ('seam', 'routes'), ('shot', 'inside-done', 'full'), 'next',
        # 2 · no copy, one copy, two copies
        'locked', ('act', 'copies', 0), ('text', 'The virus only borrows them'), ('shot', 'door-none'), 'locked',
        ('act', 'copies', 2), ('text', 'No dock, no way in'), ('shot', 'door-two'), 'locked',
        ('act', 'copies', 1), ('shot', 'door-one-ask'), ('act', 'g1', 0), ('text', 'Read your own line once more'), 'locked',
        ('act', 'g1', 1), ('text', 'Your own line'), ('seam', 'anymut'), ('shot', 'door-one', 'full'), 'next',
        # 3 · the cycle, on a sample without the stretch and then on one with it
        'locked', ('act', 'sample', 1), ('act', 'step'), ('act', 'step'), ('text', 'The condition is not met'), ('shot', 'copy-none-cool'),
        ('act', 'step'), ('text', 'Still no copy'), 'locked',
        ('act', 'sample', 0), ('act', 'step'), ('shot', 'copy-heat'), ('act', 'step'), ('shot', 'copy-cool'),
        ('act', 'step'), ('shot', 'copy-build'), ('seam', 'whichtest'), 'locked',
        ('act', 'step'), ('act', 'step'), ('act', 'step'), ('act', 'step'), ('text', 'After thirty cycles'), 'locked',
        ('act', 'g3', 0), ('text', 'does not add one copy'), 'locked',
        ('act', 'g3', 3), ('text', '1,073,741,824'), ('shot', 'copy-done', 'full'), 'next',
        # 4 · two reasons, then six headings
        'locked', ('act', 'reason', 1), ('seam', 'copies'), 'locked', ('act', 'reason', 0), ('shot', 'freeze-start'),
        ('tap', '[data-z="dock"]'), ('text', 'Not there. The sheet says where'), ('shot', 'freeze-miss'),
        ('tap', '[data-z="cyto"]'), ('tap', '[data-z="cyto"]'), ('tap', '[data-z="nuc"]'), ('tap', '[data-z="out"]'), 'locked',
        ('tap', '[data-z="none"]'), ('tap', '[data-z="none"]'), ('text', 'Six headings placed'), ('seam', 'six'),
        ('shot', 'freeze-done', 'full'), 'next',
        # 5 · the story in order, then who would be offered the same
        'locked', ('tap', '[data-k="3"]'), ('text', 'Not yet'), ('tap', '[data-k="0"]'), ('tap', '[data-k="1"]'), ('tap', '[data-k="2"]'),
        ('shot', 'berlin-3'), ('tap', '[data-k="3"]'), ('tap', '[data-k="4"]'), 'locked',
        ('tap', '[data-k="5"]'), ('text', 'stops here'), ('seam', 'and'), 'locked',
        ('act', 'g5', 0), ('text', 'The sheet says what the treatment costs'), 'locked',
        ('act', 'g5', 1), ('seam', 'repeat'), ('shot', 'berlin-done', 'full'), 'next',
    ],
}

# What comes between the part-by-part stage and the report, where a station file puts a stage of its own there.
# Modules are tapped by their place in the list of the map: 2 Molecular genetics, 3 Division & inheritance,
# 5 Evolution & ecology, 6 Microbes & body systems, 9 Thinking like a scientist.
# The second edition of the wolves trainer does not ask for a module per answer: it is one guess (how many of the
# five answers stay in the home unit), then the five answers, each with the unit it leans on and a goal of the map there.
AFTER_CHECK = {
    'wolves': [
        'locked', ('notext', 'The builder’s reading'), ('shot', 'map-start', 'full'), ('act', 'stay', 1),
        ('text', '1 of 5 stays in this unit'), ('text', 'One topic, five units'), ('units',), ('goals',), ('seam', 'trail'),
        ('shot', 'map-done', 'full'), 'next',
    ],
    # 0 Biomolecules & enzymes, 1 Cells & membranes. Answer 2 is given to Division & inheritance, which its last lines lean on:
    # a different module from the builder's, and the page says so without calling it wrong.
    'hiv': [
        'locked', ('noact', 'tagain'), ('act', 'tmod', 6), ('act', 'tmod', 3), ('act', 'tmod', 2), 'locked', ('act', 'tmod', 0), ('act', 'tmod', 9),
        ('shot', 'trail-picked', 'full'), ('act', 'tcmp'), ('text', 'SAME AS YOURS'), ('text', 'DIFFERENT FROM YOURS'),
        ('text', 'You put 4 of your five answers outside Microbes & body systems; the builder, 4.'), ('goals',), ('seam', 'trail'),
        ('shot', 'trail-done', 'full'), 'next',
    ],
}


# the author's answer as a settled card or a report entry shows it: the text of the quote headed "The author's answer"
ANSWER_IN = """el => {
  const q = [...el.querySelectorAll('.sq')].find(b => b.querySelector('.src').textContent.startsWith('The author’s answer'));
  return q ? q.querySelector('.vt').textContent : null;
}"""


def second_version_checks(pg, sid, sheet, stages):
    """What only a second version has. Called on the report stage, after the walk."""
    moves = moves_of(sheet)
    check(pg.evaluate('SHEET.version') == 2 and 'version 2' in pg.locator('.madeby').text_content(), f'{sid}: the page says it is version 2')
    check(pg.evaluate('window.__T.settled()') == list(moves), f'{sid}: every card the author answered is settled, in the order of the first version ({list(moves)})')
    got = pg.locator('#stageBody ul.settledlist li').evaluate_all(f'els => els.map({ANSWER_IN})')
    check(got == list(moves.values()), f'{sid}: the report carries all {len(moves)} answers, character for character')
    check('Version 2' in pg.locator('#sheetOut').input_value().splitlines()[1], f'{sid}: the hand-in says on its second line which version was played')
    keys = pg.evaluate('Object.keys(localStorage)')
    check(keys == [f'meridian-station-{sid}-v2'], f'{sid}: the second version keeps its own saved state ({keys})')
    # the sheet stage lists the answered cards but keeps the answers for the stages: a guess must stay a guess
    pg.evaluate('window.__T.go(0)')
    body = norm(pg.locator('#stageBody').inner_text())
    check(pg.locator('#stageBody ul.settledlist li').count() == len(moves), f'{sid}: the sheet stage lists the {len(moves)} answered cards')
    spoiled = [k for k, v in moves.items() if norm(v)[:40] in body]
    check(not spoiled, f'{sid}: the sheet stage does not print the answers ahead of the stages ({spoiled})')
    check(pg.locator('#stageBody .sq.old').count() == len(pg.evaluate('Object.keys(DEF.replaced || {})')), f'{sid}: each line an answer overtook is greyed on the sheet')
    pg.evaluate('n => window.__T.go(n)', len(stages) - 1)


def lichen_extras(pg, sid, stages):
    """U6.S2 from a fresh start: both guesses made the right way, and the page with no open card."""
    pg.evaluate('window.__T.go(1)')
    click_act(pg, 'idea', 1)
    click_act(pg, 'open')
    check('Yes, two' in pg.locator('#stageBody').inner_text(), f'{sid}: the right first guess is told so')
    pg.evaluate('window.__T.go(4)')
    click_act(pg, 'water', 1)
    check('Yes.' in pg.locator('#stageBody .cap.good').first.inner_text(), f'{sid}: the right guess about water is told so')
    pg.evaluate('n => window.__T.go(n)', len(stages) - 1)
    out = pg.locator('#sheetOut').input_value()
    check('MY GUESSES' in out and 'two living things' in out and 'from rain and fog' in out, f'{sid}: the hand-in carries both guesses')
    # a version with no card left (what a third version may be): the page has to say so everywhere
    pg.evaluate('() => { DEF.seams = {}; S.seen = {}; S.notes = {}; go(STAGES.length - 1); }')
    check(pg.locator('#logCount').text_content() == 'nothing open', f'{sid}: with no card left, the log says "nothing open"')
    check('Nowhere in this version' in pg.locator('#stageBody').inner_text(), f'{sid}: with no card left, the report says the builder got stuck nowhere')
    check('No card is waiting' in pg.locator('#handState').inner_text(), f'{sid}: with no card left, the hand-in notice says so')
    check(pg.locator('#sheetOut').input_value().splitlines()[2] == 'No stuck points in this version.', f'{sid}: with no card left, the hand-in says so on its third line')


def answers_extras(pg, sid, sheet, stages):
    """What only a sheet of answered questions has. Called on the report stage of a page that was started over."""
    out = pg.locator('#sheetOut').input_value().splitlines()
    ed = EDITION.get(sid)
    check(out[0] == f"ANSWERS CHECK — {sheet['title']} ({sid})"
          and out[1] == f"The trainer was built from the answers to {len(sheet['qa'])} questions, exactly as written." + (f' Edition {ed} of the trainer.' if ed else ''),
          f"{sid}: the hand-in says in its first two lines what the page was built from{', and which edition of the trainer it was made on' if ed else ''}")
    marks = [ln for ln in out if ln.startswith(' - "')]
    check(len(marks) == len(VERDICTS[sid]) and all('me: not marked; builder: ' + v in ln for ln, v in zip(marks, VERDICTS[sid])),
          f'{sid}: an unmarked hand-in lists all {len(VERDICTS[sid])} checked parts with the builder’s verdict on each')
    if sid in FRESH_CHOICES:
        chose = out[out.index('WHAT I CHOSE ON THE WAY') + 1:] if 'WHAT I CHOSE ON THE WAY' in out else []
        check(chose == FRESH_CHOICES[sid], f'{sid}: the hand-in of a fresh page lists the {len(FRESH_CHOICES[sid])} choices of the way, none of them made yet ({chose})')
    else:
        check('WHAT I CHOSE ON THE WAY' in out and sum(1 for ln in out if ' — the builder: ' in ln) == len(sheet['qa']),
              f'{sid}: the hand-in carries the choices made on the way, one line per answer for the modules')
    # the stage before the report is locked until its own task is done, and the part-by-part stage keeps its place among the others
    last = len(stages) - 1
    pg.evaluate('n => window.__T.go(n)', last - 1)
    check(not pg.locator('#btnNext').is_enabled(), f'{sid}: the stage before the report is locked on a fresh page')
    pg.evaluate('n => window.__T.go(n)', stages.index(pg.evaluate('CHECK().key')))
    rows = pg.evaluate("() => [...document.querySelectorAll('.covtable tr')].map(tr => [tr.querySelector('.cpart .vt').textContent, tr.querySelector('.csrc').textContent])")
    answers = {f"Answer {x['n']}": x['a'] for x in sheet['qa']}
    check(len(rows) == len(VERDICTS[sid]) and all(t in answers[src] for t, src in rows),
          f'{sid}: every checked part stands in the answer it says it was cut from')
    order = [(int(src.split()[1]), answers[src].index(t)) for t, src in rows]
    check(order == sorted(order), f'{sid}: the checked parts come in the order they stand on the sheet')
    pg.evaluate('n => window.__T.go(n)', last)


def typed_start_check(pg, sid, seam):
    """An untouched answer field holds the typed start of its card and nothing else — and that is not an answer yet."""
    clue = pg.evaluate("id => DEF.seams[id].clue || ''", seam)
    field = pg.locator(f'#note-{seam}')
    marked = 'isclue' in (field.get_attribute('class') or '')
    check(field.input_value() == clue and marked == bool(clue) and not pg.evaluate('id => answered(id)', seam),
          f'{sid}: the field of "{seam}" starts ' + ('with its typed start, marked as the builder\'s words, and not yet an answer' if clue else 'empty'))


def typed_start_extras(pg, sid, stages, walk, seam):
    """From a fresh start: reach one card, then check what counts as an answer when the field comes with a typed start."""
    last = len(stages) - 1
    for kind, *args in walk:
        if kind == 'go':
            pg.evaluate('n => window.__T.go(n)', args[0])
        else:
            click_act(pg, *args)
    clue = pg.evaluate("id => DEF.seams[id].clue", seam)
    field = f'#note-{seam}'
    n = len(pg.evaluate('window.__T.seams()'))

    def hand_in():
        pg.evaluate('n => window.__T.go(n)', last)
        out = pg.locator('#sheetOut').input_value()
        pg.evaluate('n => window.__T.go(n)', walk[0][1])
        return out

    out = hand_in()
    one_line = ' / '.join(x.strip() for x in clue.split('\n') if x.strip())
    check(out.splitlines()[2].startswith(f'Stuck points answered: 0 of {n}'), f'{sid}: a typed start left as it is counts as no answer ("{out.splitlines()[2]}")')
    check(f'   Typed to start the player off: {one_line}' in out and '   My move: (no answer yet)' in out, f'{sid}: the hand-in names the typed start on its own line and no answer under it')
    pg.fill(field, clue + 'lets the rabbits out.')
    check('isclue' not in (pg.locator(field).get_attribute('class') or ''), f'{sid}: once the player adds words, the field stops being marked as a clue')
    out = hand_in()
    check(out.splitlines()[2].startswith(f'Stuck points answered: 1 of {n}') and 'lets the rabbits out.' in out, f'{sid}: a typed start that was carried on counts as an answer')
    check(pg.locator(field).input_value() == clue + 'lets the rabbits out.', f'{sid}: the carried-on answer is still in the field after leaving the stage and coming back')
    pg.fill(field, clue)
    check('isclue' in (pg.locator(field).get_attribute('class') or '') and not pg.evaluate('id => answered(id)', seam), f'{sid}: back to the bare typed start is back to no answer')
    pg.fill(field, '')
    pg.evaluate('n => window.__T.go(n)', walk[0][1])
    check(pg.locator(field).input_value() == '', f'{sid}: a field the player has emptied stays empty — the typed start does not come back')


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
            print(f"== {sid} · {title_of(sheet)} ==")
            pg = br.new_page(viewport={'width': 1180, 'height': 900})
            errors = []
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            pg.on('dialog', lambda d: d.accept())
            pg.goto('file://' + str(page_file))
            pg.wait_for_selector('#stageBody')

            check(pg.locator('h1').inner_text().strip() == norm(title_of(sheet)), f'{sid}: the page title is the station name, verbatim')
            data = pg.evaluate('SHEET')
            if sheet.get('is_answers'):
                check(data['kind'] == 'answers' and [(x['n'], x['q'], x['a']) for x in data['qa']] == [(x['n'], x['q'], x['a']) for x in sheet['qa']]
                      and data['intro'] == sheet['intro'], f"{sid}: the page carries the {len(sheet['qa'])} questions and answers exactly as stored")
                # where the sheet stands: on the first stage, or, on a light page, in a drop-down at the foot of the page
                light = pg.evaluate('!!DEF.light')
                root = '#sheetFoot' if light else '#stageHost'
                where = 'the drop-down at the foot' if light else 'the sheet stage'
                # an answer that came with formatting is shown paragraph by paragraph, folded under its question; any other, whole
                shown = pg.evaluate("""root => [...document.querySelectorAll(root + ' ol.qas > li')].map(li => {
                    const box = li.querySelector('details.ans'), paras = box ? [...box.querySelectorAll('.ansbody .vt')] : [];
                    const kind = e => e.tagName === 'H5' ? 'h' : e.parentElement.tagName !== 'LI' ? 'p'
                      : e.parentElement.parentElement.tagName === 'OL' ? 'oli' + e.parentElement.value : 'li';
                    return [li.querySelector('h4 .vt').textContent,
                            box ? paras.map(e => e.textContent).join('\\n\\n') : li.querySelector('.sq .vt').textContent,
                            box ? paras.map(kind) : null]; })""", root)
                check([x[:2] for x in shown] == [[f"{x['n']}. {x['q']}", x['a']] for x in sheet['qa']], f'{sid}: {where} shows every question and every answer whole, character for character')
                laid = [[b['k'] + (str(b['n']) if b['k'] == 'oli' else '') for b in x['blocks']] if 'blocks' in x else None for x in sheet['qa']]
                check([x[2] for x in shown] == laid and [x.get('blocks') for x in data['qa']] == [x.get('blocks') for x in sheet['qa']],
                      f"{sid}: {sum(1 for x in laid if x)} of the answers came with formatting and are laid out as their author laid them out (paragraphs, headings, lists, numbers)")
                check(all('\n\n'.join(b['t'] for b in x['blocks']) == x['a'] for x in sheet['qa'] if 'blocks' in x), f'{sid}: the stored paragraphs of an answer are its stored words')
                if light:
                    # a light page keeps the sheet in a drop-down at its foot, in small print, and prints none of it on a stage
                    check(pg.evaluate("document.querySelector('#sheetFoot details > .sq .vt').textContent") == sheet['intro'],
                          f'{sid}: the drop-down at the foot begins as the sheet begins, character for character')
                    fold = pg.evaluate("""() => { const d = document.querySelector('#sheetFoot details');
                        return [d.open, d.querySelector('summary').textContent, document.querySelectorAll('#stageHost ol.qas, #stageHost .sq').length,
                                parseFloat(getComputedStyle(document.querySelector('#sheetFoot')).fontSize) < parseFloat(getComputedStyle(document.querySelector('#stageHost')).fontSize),
                                document.querySelector('#sheetFoot ol.qas').checkVisibility()]; }""")
                    check(fold == [False, 'The student’s sheet content', 0, True, False],
                          f'{sid}: it is closed when the page opens, named "The student’s sheet content", in smaller print than the stage, and the first stage prints nothing of the sheet ({fold})')
                    pg.click('#sheetFoot summary')
                    check(pg.evaluate("document.querySelector('#sheetFoot ol.qas').checkVisibility()") and pg.locator('#sheetFoot ol.qas li').first.is_visible(),
                          f'{sid}: a tap on its name opens the sheet')
                    pg.click('#sheetFoot summary')
                else:
                    foot = pg.evaluate("(() => { const f = document.querySelector('#sheetFoot'); return [f.hidden, f.innerHTML.trim(), f.checkVisibility()]; })()")
                    check(foot == [True, '', False], f'{sid}: not a light page: the sheet is on its first stage and nothing stands at the foot ({foot[0]}, {len(foot[1])} chars)')
                # the two-sentence opening goes with a light page, the paragraph with any other (two switches that must agree: see build.py)
                lede = pg.locator('p.lede').first.inner_text()
                check(lede.startswith('Built from a student’s answers to') == light and ('was given a set of questions to explore' in lede) != light,
                      f"{sid}: the page opens with {'two sentences' if light else 'the paragraph that says what a sheet of answers is'}")
                if data.get('first'):
                    # the first edition of the trainer: a working link at the foot, to a page that is the stored one and says what it is
                    first = REPO / 'tools/stations/first-versions' / f"{sheet['trainer']}.html"
                    link = pg.evaluate("(() => { const a = document.querySelector('#sheetFoot .firstv a'); return a ? [a.getAttribute('href'), a.textContent] : null; })()")
                    v1 = REPO / (link[0].rsplit('/', 1)[-1] if link else 'missing')
                    check(bool(link) and link[1] == 'The first version of this trainer' and v1.exists() and first.exists() and v1.name != page_file.name,
                          f'{sid}: the foot links to the first version of the trainer, and that page is on the site ({link})')
                    if v1.exists() and first.exists():
                        old, kept = first.read_text(encoding='utf-8'), v1.read_text(encoding='utf-8')
                        i = kept.index('<div class="wrap">\n') + len('<div class="wrap">\n')
                        j = kept.index('</p>\n', i) + len('</p>\n')
                        check(kept[:i].replace(' (first version) &middot;', ' &middot;', 1) + kept[j:] == old and 'first version' in kept[i:j]
                              and f'href="{data["first"]["href"].rsplit("/", 1)[0]}/{sheet["trainer"]}.html"' in kept[i:j],
                              f'{sid}: the first version is the page as it was published, with one line on top that says so and leads to the current one')
                        check(all(json.dumps(x['a'], ensure_ascii=False)[1:-1].replace('</', '<\\/') in old for x in sheet['qa']) and 'const SAVE_KEY' in old and "'-e'" not in old,
                              f'{sid}: the first version carries the sheet whole and keeps its saved state under its own name')
                else:
                    check(pg.locator('#sheetFoot .firstv').count() == 0, f'{sid}: the page names no earlier version of itself')
                ed = EDITION.get(sid)
                check(data.get('edition') == ed and pg.evaluate('SAVE_KEY') == f'meridian-station-{sid}' + (f'-e{ed}' if ed else ''),
                      f"{sid}: {f'this is edition {ed} of the trainer, with saved state of its own' if ed else 'the first edition of the trainer, and its saved state is under the plain name'}")
                check(data['modules'] == MAP_MODULES and len(MAP_MODULES) == 10, f'{sid}: the modules a player can choose are the ten of the map, in its order')
            elif sheet.get('is_trail'):
                shown = [st['module'] for st in sheet['stations']]
                check(all(m in pg.content() for m in shown), f'{sid}: every station names its module ({sorted(set(shown))})')
            else:
                check('modules' not in json.dumps(data) and '"mod"' not in json.dumps(data), f'{sid}: no module choice in the page data')
            stages = pg.evaluate('window.__T.stages()')
            seams = pg.evaluate('window.__T.seams()')
            ck = pg.evaluate('CHECK().key')         # the part-by-part stage: the sentence, or what the station file checks instead
            if sid in AFTER_CHECK:
                check(stages[0] == 'sheet' and stages[-1] == 'report' and ck in stages[1:-2], f'{sid}: stages run sheet … {ck} … report ({len(stages)})')
            else:
                check(ck == 'sentence' and stages[0] == 'sheet' and stages[-2:] == ['sentence', 'report'], f'{sid}: stages run sheet … sentence, report ({len(stages)})')
            # a page that sorts its cards into groups must sort every one of them, exactly once
            groups = pg.evaluate('window.__T.groups()')
            if groups:
                listed = [c for g in groups for c in g['cards']]
                check(sorted(listed) == sorted(seams) and len(listed) == len(set(listed)),
                      f'{sid}: every card is in exactly one group ({sorted(set(listed) ^ set(seams)) or "all"})')
                key = pg.locator('.gkey').inner_text().lower()
                check(f'the {len(seams)} questions' in key, f'{sid}: the key counts the cards it has ({len(seams)})')
                for g in groups:
                    check(f"{g['key']} · {g['name']}".lower() in key, f"{sid}: the key names group {g['key']}")
                check('got stuck' not in pg.locator('body').inner_text().lower(),
                      f'{sid}: a grouped page never says the builder got stuck')

            shots, met = [], set()
            vt_check(pg, sid, 'sheet stage')

            def walk(ops):
                for op in ops:
                    kind = op if isinstance(op, str) else op[0]
                    if kind == 'next':
                        vt_check(pg, sid, f"stage {pg.evaluate('window.__S().stage')}")
                        check(pg.locator('#btnNext').is_enabled(), f"{sid}: Next opens once stage {pg.evaluate('window.__S().stage')} is done")
                        pg.click('#btnNext')
                    elif kind == 'locked':
                        check(not pg.locator('#btnNext').is_enabled(), f"{sid}: Next is locked at this point of stage {pg.evaluate('window.__S().stage')}")
                    elif kind == 'act':
                        click_act(pg, op[1], op[2] if len(op) > 2 else 0)
                    elif kind == 'tap':
                        # a place in a picture, or one of several buttons that share an action: found by its own mark
                        loc = pg.locator('#stageBody ' + op[1]).first
                        try:
                            loc.click(timeout=1200)
                        except Exception:
                            loc.dispatch_event('click')
                        pg.wait_for_timeout(60)
                    elif kind == 'seam':
                        ok = pg.locator(f'#stageBody [data-seam="{op[1]}"]').count() == 1
                        check(ok, f'{sid}: seam "{op[1]}" is on screen')
                        met.add(op[1])
                        typed_start_check(pg, sid, op[1])
                        pg.fill(f'#note-{op[1]}', f'Test answer for {op[1]}.')
                    elif kind == 'settled':
                        card = pg.locator(f'#stageBody [data-settled="{op[1]}"]')
                        got = card.evaluate(ANSWER_IN) if card.count() == 1 else None
                        check(got == moves_of(sheet)[op[1]], f'{sid}: the settled card "{op[1]}" is on screen and carries the author\'s answer, character for character')
                    elif kind == 'nosettled':
                        check(pg.locator(f'#stageBody [data-settled="{op[1]}"]').count() == 0, f'{sid}: the settled card "{op[1]}" is not shown yet')
                    elif kind == 'held':
                        held = pg.locator('#stageHost .held').count() == 1
                        strip = pg.locator('#stageHost .card.stage > .sq').count() == 1
                        check(held == op[1] and strip != op[1], f"{sid}: the sheet line of this stage is {'held back' if op[1] else 'shown'}")
                    elif kind == 'noact':
                        check(pg.locator(f'#stageBody [data-act="{op[1]}"]').count() == 0, f'{sid}: "{op[1]}" cannot be tapped yet')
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
                    elif kind == 'kills':
                        # the ten kills are buttons, and the page counts what the player gave to the bear
                        got = pg.evaluate("() => [...document.querySelectorAll('#stageBody button.kill')].map(b => b.classList.contains('bear'))")
                        said = pg.locator('#stageBody .kills + .cap').inner_text()
                        check(len(got) == 10 and sum(got) == op[1] and f'Bear: {op[1]} · Wolves: {op[2]}.' in said,
                              f'{sid}: ten kills to tap, {op[1]} with the bear and {op[2]} with the wolves ("{said[:40]}")')
                    elif kind == 'line':
                        # the pack of eight stands right under its question: the pair are 1 and 2, the rest numbered only once the answer is right
                        got = pg.evaluate("() => [...document.querySelectorAll('#stageBody .packbox.line .pk b')].map(b => b.textContent)")
                        check(got == (['1', '2', '3', '4', '5', '6', '7', '8'] if op[1] else ['1', '2'] + ['?'] * 6),
                              f"{sid}: the line of the pack is {'numbered 1 to 8' if op[1] else 'not numbered yet'} ({got})")
                    elif kind == 'years':
                        # ten years under their question: empty until the answer is right, then nine years with one litter and one with two
                        got = pg.evaluate("() => [...document.querySelectorAll('#stageBody .years .yr')].map(y => y.querySelector('.yp').textContent.trim())")
                        want = ['🐾' if i != 6 else '🐾🐾' for i in range(10)] if op[1] else ['?'] * 10
                        check(got == want, f"{sid}: the ten years are {'filled in: nine with one litter, one with two' if op[1] else 'empty'} ({got[:3]}…)")
                    elif kind == 'units':
                        # the five answers and the unit each leans on: every unit is one of the map, one answer stays at home
                        rows = pg.evaluate("() => [...document.querySelectorAll('#stageBody ol.trailrows li')].map(li => [li.querySelector('.tq').textContent, li.querySelector('.tu').textContent])")
                        strip = pg.evaluate("() => [...document.querySelectorAll('#stageBody .unitstrip span')].map(e => e.className)")
                        check(len(rows) == len(sheet['qa']) and all(u in MAP_MODULES for _, u in rows) and len({u for _, u in rows}) == len(rows)
                              and strip.count('home') == 1 and strip.count('away') == len(rows) - 1,
                              f'{sid}: five answers, five different units of the map, one of them the home unit ({[u for _, u in rows]})')
                    elif kind == 'goals':
                        # the goals of the map that the page points to: each link carries the goal's code and its name on the map
                        links = pg.evaluate("() => [...document.querySelectorAll('#stageBody ol.trailrows a')].map(a => [a.getAttribute('href').split('#')[1], a.textContent])")
                        check(len(links) == len(sheet['qa']) and all(MAP_GOALS.get(c) == t for c, t in links),
                              f'{sid}: every goal the page points to is a goal of the map, under the name the map gives it ({links})')
                    else:
                        raise SystemExit(f'unknown op {op}')

            walk(WALKS[sid])

            # ---- the sentence stage ----
            check(pg.evaluate('window.__T.stages()[window.__S().stage]') == ck, f'{sid}: the walk ends at the {ck} stage')
            n = pg.locator('.covtable tr').count()
            check(not pg.locator('[data-act="compare"]').is_enabled(), f'{sid}: Compare is locked until every part is marked')
            for i in range(n):
                pg.locator(f'.covtable tr >> nth={i}').locator('button[data-v="y"]').click()
            pg.click('[data-act="compare"]')
            check(pg.locator('.covtable .chip').count() == n, f'{sid}: the builder gives a verdict on each of the {n} parts')
            if sid in VERDICTS:
                got = [x.strip().lower() for x in pg.locator('.covtable .chip').all_inner_texts()]
                check(got == VERDICTS[sid], f'{sid}: the verdicts on the sentence are {got}')
            for sm in pg.evaluate("() => [...document.querySelectorAll('#stageBody [data-seam]')].map(e => e.dataset.seam)"):
                met.add(sm)
                typed_start_check(pg, sid, sm)
                pg.fill(f'#note-{sm}', f'Test answer for {sm}.')
            vt_check(pg, sid, f'{ck} stage')
            pg.locator('#stageHost').screenshot(path=str(SHOTS / f'{sid}-{ck}.png'))
            pg.click('#btnNext')
            if sid in AFTER_CHECK:
                walk(AFTER_CHECK[sid])

            # ---- the report ----
            body = pg.locator('#stageBody').inner_text()
            check(set(seams) == met, f'{sid}: every seam was met on the walk ({sorted(met)} of {sorted(seams)})')
            check(pg.locator('#logCount').inner_text() == f'{len(seams)} / {len(seams)}', f"{sid}: the log counts {pg.locator('#logCount').inner_text()}")
            check(pg.locator('ul.seamlist li.unseen').count() == 0, f'{sid}: the report lists no unseen seam')
            check('Test answer for' in body, f'{sid}: the report shows the answers typed on the way')
            out = pg.locator('#sheetOut').input_value()
            check(title_of(sheet) in out and 'Test answer for' in out, f'{sid}: the hand-in text carries the station name and the answers')
            n_items = len(sheet['qa'] if sheet.get('is_answers') else sheet['stations'] if sheet.get('is_trail') else sheet['pieces'])
            check(pg.locator('ol.pcs.rep li').count() == n_items,
                  f"{sid}: the report lists every {'question' if sheet.get('is_answers') else 'station' if sheet.get('is_trail') else 'piece'}")
            counted = 'Questions answered' if groups else 'Stuck points answered'
            check(out.splitlines()[2] == f'{counted}: {len(seams)} of {len(seams)}', f'{sid}: the hand-in says on its third line that every card was answered')
            check('Ready to hand in' in pg.locator('#handState').inner_text(), f'{sid}: the report says the hand-in is complete')
            vt_check(pg, sid, 'report stage')
            pg.locator('#stageHost').screenshot(path=str(SHOTS / f'{sid}-report.png'))
            if sheet.get('revisions'):
                second_version_checks(pg, sid, sheet, stages)
            else:
                check(pg.evaluate('SHEET.version') == 1 and 'version' not in pg.locator('.madeby').text_content(), f'{sid}: a first version, and the page does not claim otherwise')
                check(pg.evaluate('window.__T.settled()') == [] and pg.locator('.seam.done, .sq.old, .held').count() == 0, f'{sid}: nothing on the page is marked as settled or overtaken')

            # ---- what must never be on the page ----
            everything = pg.content()
            # (a sheet of answers is asked which module of its own map each answer leans on: those ten names are meant to be there)
            leaked = [w for w in MODULE_WORDS if w in everything and not (sheet.get('is_answers') and w in MAP_MODULES)]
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
            check(empty.splitlines()[2].startswith(f'{counted}: 0 of {len(seams)}'), f'{sid}: an empty hand-in says so on its third line ("{empty.splitlines()[2]}")')
            check('no answer yet' in pg.locator('#handState').inner_text(), f'{sid}: the report warns that cards are unanswered')
            if sid == 'U6.S2':
                lichen_extras(pg, sid, stages)
            if sid == 'U6.S6':
                typed_start_extras(pg, sid, stages, [('go', 1), ('act', 'gate')], 'moves')
            if sheet.get('is_answers'):
                answers_extras(pg, sid, sheet, stages)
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
