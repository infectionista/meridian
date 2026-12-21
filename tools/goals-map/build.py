import hashlib, json, os, re
from pathlib import Path
import openpyxl

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
# Since 21 Dec 2026 this map is drawn by the same page as the 15-18 map: the markup and the
# styles are tools/goals-map-15-18/template.html, the behaviour is tools/goals-map-15-18/app.js.
# What is this map's own stays in this folder: the goals table, names, links, trails, resources,
# the student stations, how each goal is checked and, in layout.json, where each node sits.
# (template.html in this folder is the page this map had before; nothing is built from it now.)
ENGINE = HERE.parent / 'goals-map-15-18'
TEMPLATE = ENGINE / 'template.html'
APP = ENGINE / 'app.js'
# Where every node sits. Written by layout.py and committed, so the map looks the same on
# every device and old nodes never move when a new one is added.
LAYOUT = HERE / 'layout.json'
# The progress backend of the 11-14 group: the script behind its own sheet (tools/progress/Code.gs).
# The trainers carry this address too, as the one they use for a student who has no sheet of their own.
PROGRESS_URL = 'https://script.google.com/macros/s/AKfycbzEGga-Lv5Bc5JPVD6EH6LTHwFjn9fng-BrmLSqsUWnqwaLjxoPAzXnQjt9VzAtv6RecA/exec'
MAP_ID = '11-14'

wb = openpyxl.load_workbook(HERE / 'Learning_goals_11-14_classroom_v2.xlsx', data_only=True)
ws = wb['Learning goals']
rows = list(ws.iter_rows(values_only=True))[1:]

FORMAL = {
 'U1.K1':'Cell parts','U1.K2':'Specialised cells','U1.K3':'Diffusion & osmosis',
 'U1.K4':'Cell → tissue → organism','U1.A3':'Chloroplast hunt',
 'U1.A1':'Microscope & slides','U1.A2':'Potato osmosis','U1.C1':'Cell model',
 'U2.K1':'DNA & chromosomes','U2.K2':'Mutation: sickle & malaria','U2.K3':'Variation & selection',
 'U2.A1':'Punnett squares','U2.A2':'Selection on a new case','U2.A3':'Strawberry DNA','U2.C1':'Gene comic',
 'U3.K1':'Mosquito life cycle','U3.K2':'Flowers & pollination','U3.K3':'Human reproduction',
 'U3.A1':'Break the cycle','U3.A2':'Flower dissection','U3.C1':'Seed dispersal design',
 'U4.K1':'Body organisation','U4.K2':'Vaccines vs antibiotics','U4.K3':'Digestion & organs','U4.K4':'Microbes & health risks',
 'U4.A1':'Exercise physiology','U4.A2':'Food tests','U4.A3':'Pathogen journey','U4.C1':'Health campaign',
 'U5.K1':'Photosynthesis','U5.K2':'Respiration & fermentation','U5.K3':'Chloroplasts & mitochondria','U5.A1':'Leaf chromatography','U5.A2':'Yeast experiment','U5.C1':'Design an experiment',
 'U6.K1':'Food webs','U6.K2':'Tree of life','U6.K3':'Pollinators & toxins','U6.A1':'Identification keys','U6.A2':'Fieldwork survey','U6.C1':'Hochrindl field guide',
 'U7.K1':'Particle model','U7.K2':'Atoms & formulas','U7.K3':'Separating mixtures','U7.A1':'Particle explanations','U7.A2':'Separate a mixture','U7.A3':'Seawater salinity','U7.C1':'Water filter',
 'U8.K1':'Reactions & equations','U8.K2':'Acids, pH & energy','U8.A1':'Conservation of mass','U8.A2':'Cabbage indicator','U8.A3':'Rust investigation','U8.C1':'Hot & cold reactions',
 'U9.K1':'Snow & cholera','U9.K2':'Variables & causation','U9.A1':'Plan a fair test','U9.A2':'Data & graphs','U9.A3':'Claim vs evidence','U9.C1':'Full lab report',
}

KID = {
 'U1.K1':"What's inside a cell?",'U1.K2':'Cells with superpowers','U1.K3':'Why do raisins swell?',
 'U1.K4':'Is bark a different animal?','U1.A1':'Drive a microscope','U1.A2':'The potato experiment',
 'U1.A3':'The chloroplast hunt','U1.C1':'Build your own cell',
 'U2.K1':'The book written inside you','U2.K2':'The gene that fights malaria','U2.K3':'Why are we all different?',
 'U2.A1':'Predict the babies','U2.A2':'Evolution before your eyes','U2.A3':'Extract DNA in the kitchen','U2.C1':'Diary of a gene',
 'U3.K1':"A mosquito's four lives",'U3.K2':'What flowers are really for','U3.K3':'How humans begin',
 'U3.A1':"Break the mosquito's cycle",'U3.A2':'Take a flower apart','U3.C1':'Invent a flying seed',
 'U4.K1':'From cell to body','U4.K2':'Vaccine or antibiotic?','U4.K3':'The journey of your lunch','U4.K4':'Meet the microbes',
 'U4.A1':'Make your heart race','U4.A2':"What's really in your food?",'U4.A3':'Ride along with a germ','U4.C1':'Launch a health campaign',
 'U5.K1':'How plants eat sunlight','U5.K2':'Burning fuel without fire','U5.K3':'Solar panels & power plants',
 'U5.A1':'The hidden colours of leaves','U5.A2':'Make yeast burp','U5.C1':'Design your own experiment',
 'U6.K1':'Who eats whom?','U6.K2':'The tree of all life','U6.K3':'No bees, no breakfast?',
 'U6.A1':'Name that creature','U6.A2':'Count a meadow','U6.C1':'Your Hochrindl field guide',
 'U7.K1':'What everything is made of','U7.K2':'The alphabet of matter','U7.K3':'Unmix the mixture',
 'U7.A1':'Why salt melts ice','U7.A2':'Rescue the salt','U7.A3':'How salty is your sea?','U7.C1':'Build a water filter',
 'U8.K1':'When stuff transforms','U8.K2':'Acid or alkali?','U8.A1':'Nothing ever disappears',
 'U8.A2':'The cabbage detector','U8.A3':'Make iron rust on purpose','U8.C1':'Hot packs & cold packs',
 'U9.K1':'The detective of Broad Street','U9.K2':'Does it really cause it?','U9.A1':'Plan a fair test',
 'U9.A2':'Turn numbers into pictures','U9.A3':"Don't get fooled",'U9.C1':'Your first real paper',
}

EMOJI = {
 'U1.K1':'🧫','U1.K2':'🩸','U1.K3':'🍇','U1.K4':'🌳','U1.A1':'🔬','U1.A2':'🥔','U1.A3':'🧅','U1.C1':'🏗️',
 'U2.K1':'🧬','U2.K2':'🌙','U2.K3':'🌈','U2.A1':'🎲','U2.A2':'🐛','U2.A3':'🍓','U2.C1':'💬',
 'U3.K1':'🦟','U3.K2':'🌼','U3.K3':'👶','U3.A1':'⛔','U3.A2':'🌷','U3.C1':'🪂',
 'U4.K1':'🫀','U4.K2':'💉','U4.K3':'🍽️','U4.K4':'🦠','U4.A1':'🏃','U4.A2':'🧪','U4.A3':'🚂','U4.C1':'📢',
 'U5.K1':'☀️','U5.K2':'🔥','U5.K3':'🔋','U5.A1':'🍃','U5.A2':'🍞','U5.C1':'💡',
 'U6.K1':'🕸️','U6.K2':'🌲','U6.K3':'🐝','U6.A1':'🔑','U6.A2':'🧭','U6.C1':'📔',
 'U7.K1':'⚛️','U7.K2':'🔤','U7.K3':'🔀','U7.A1':'❄️','U7.A2':'🧊','U7.A3':'🧂','U7.C1':'🚰',
 'U8.K1':'💥','U8.K2':'🍋','U8.A1':'⚖️','U8.A2':'🥬','U8.A3':'🔩','U8.C1':'🌡️',
 'U9.K1':'🕵️','U9.K2':'🎯','U9.A1':'📋','U9.A2':'📊','U9.A3':'🔍','U9.C1':'🏆',
}

TRAILS = [
 {'id':'malaria','name':'🦟 The Malaria Trail','desc':'Follow malaria from a gene to the fight against it',
  'steps':['U2.K2','U3.K1','U3.A1','U4.A3','U4.K2']},
 {'id':'water','name':'💧 The Water Trail','desc':'From particles to the sea — and one famous pump',
  'steps':['U7.K1','U1.K3','U1.A2','U7.C1','U9.K1','U7.A3']},
 {'id':'energy','name':'☀️ The Energy Trail','desc':'Sunlight to a racing heart',
  'steps':['U7.K2','U5.K1','U1.A3','U5.K3','U5.K2','U4.A1','U6.K1']},
 {'id':'dna','name':'🧬 The DNA Trail','desc':'From the nucleus to the tree of all life',
  'steps':['U1.K1','U2.K1','U2.A3','U2.K2','U2.K3','U6.K2']},
 {'id':'detective','name':'🕵️ The Detective Trail','desc':'Think like a scientist, start to finish',
  'steps':['U9.K1','U9.K2','U9.A1','U9.A2','U9.A3','U9.C1']},
 {'id':'eatsun','name':'🌿 The Eat the Sun Trail','desc':'From cell parts to the two energy machines — the route of the Eat the Sun trainer',
  'steps':['U1.K1','U1.K4','U1.A3','U5.K1','U5.K2','U5.K3']},
]

UNITS = {
 1: {'name':'Cells & microscopy',        'deep':'#7733FF','soft':'#F1EAFF','ax':330,'ay':300},
 2: {'name':'Genes & evolution',         'deep':'#B05684','soft':'#FBEFF5','ax':640,'ay':195},
 3: {'name':'Reproduction & life cycles','deep':'#E8590C','soft':'#FFEFE3','ax':950,'ay':175},
 4: {'name':'Human body & health',       'deep':'#C2374B','soft':'#FDEDEF','ax':1265,'ay':330},
 5: {'name':'Energy for life',           'deep':'#0B8A75','soft':'#CBF7ED','ax':955,'ay':795},
 6: {'name':'Ecosystems & biodiversity', 'deep':'#5B9E22','soft':'#E2FDC7','ax':1270,'ay':665},
 7: {'name':'Matter & particles',        'deep':'#2563EB','soft':'#E7EFFD','ax':330,'ay':700},
 8: {'name':'Chemical reactions',        'deep':'#B8860B','soft':'#FFF6DC','ax':620,'ay':860},
 9: {'name':'Thinking like a scientist', 'deep':'#64748B','soft':'#EEF2F6','ax':800,'ay':490},
}

BT = 'https://meridian-one-jet.vercel.app/'
ES = 'https://meridian-one-jet.vercel.app/eatsun.html'
MAT = 'https://meridian-one-jet.vercel.app/materials/'

def L(t, u, k):
    return {'t': t, 'u': u, 'k': k}

TRAINER_ES = L('Eat the Sun — cells & photosynthesis trainer', ES, 'trainer')
PTS = 'https://meridian-one-jet.vercel.app/passthesun.html'
TRAINER_PTS = L('Pass the Sun — food webs & energy flow trainer', PTS, 'trainer')
BTW = 'https://meridian-one-jet.vercel.app/breaktheweb.html'
TRAINER_BTW = L('Break the Web — pollinators, toxins & biodiversity trainer', BTW, 'trainer')
FJ = 'https://meridian-one-jet.vercel.app/fourjars.html'
TRAINER_FJ = L('What DNA remembers — ancient DNA, barcodes & building a tree trainer', FJ, 'trainer')
RTT = 'https://meridian-one-jet.vercel.app/readthetree.html'
TRAINER_RTT = L('Read the Tree — classifying life, three domains & LUCA trainer', RTT, 'trainer')
BAS = 'https://meridian-one-jet.vercel.app/buildastation.html'
TRAINER_BAS = L('Build a Station — take an invention apart and spec a trainer for the piece that crosses units', BAS, 'trainer')
MMOL = 'https://meridian-one-jet.vercel.app/meetthemolecule.html'
TRAINER_MMOL = L('Meet the Molecule — atoms, bonds & chains trainer', MMOL, 'trainer')

NODE_LINKS = {
 'U6.A2': [TRAINER_BAS],
 'U6.K2': [L('Build a Tree — phylogenetics trainer', BT, 'trainer'),
           TRAINER_RTT,
           L('Tree of Life — lesson slides', MAT + 'tree-of-life-slides.pdf', 'slides'),
           L('Tree of Life — background reading', MAT + 'tree-of-life-reading.pdf', 'reading')],
 'U1.A3': [TRAINER_ES],
 'U5.K1': [TRAINER_ES],
 'U5.K3': [TRAINER_ES],
 'U2.K1': [L('The Code of Life — DNA slides', MAT + 'dna-slides.pdf', 'slides'), TRAINER_FJ],
 'U2.K2': [TRAINER_FJ],
 'U4.A3': [L('Inner Space: Malaria — lesson slides', MAT + 'malaria-slides.pdf', 'slides')],
 'U3.K1': [L('Inner Space: Malaria — lesson slides', MAT + 'malaria-slides.pdf', 'slides')],
 'U9.K1': [L('Epidemic Forensics: Soho 1854 — lesson slides', MAT + 'soho-1854-slides.pdf', 'slides')],
 'U4.K2': [L('Rabies 1885 — lesson slides', MAT + 'rabies-slides.pdf', 'slides')],
 'U6.K1': [TRAINER_PTS],
 'U6.K3': [TRAINER_BTW],
 'U7.K2': [TRAINER_MMOL],
 'U9.A3': [L('Medical Detective — CER workbook (.docx)', MAT + 'medical-detective-workbook.docx', 'assignment'),
           L('Medical Detective — how to solve the workbook', MAT + 'medical-detective-instructions.pdf', 'reading'),
           L('Cosmic Epidemics: Is It Real? — lesson slides', MAT + 'cosmic-epidemics-slides.pdf', 'slides')],
}

# ---- how a goal is shown: the checks of every goal --------------------------------
# The same eight kinds as on the 15-18 map. Seven come from sorting the 60 Evidence lines
# of the goals table; the eighth, 'trainer', is what the site records by itself.
WAYS = ('test', 'artefact', 'oral', 'practical', 'problems', 'case', 'project', 'trainer')
# Who writes "done" into the teacher's sheet. A goal's standard check (its Evidence line) is
# always recorded by the teacher, whatever its kind; a trainer records itself; an assignment
# attached to a goal is handed in by the student on the map.
STUDENT_WAYS = ('artefact', 'problems', 'case', 'project')
# The kind of a goal's standard check is the first thing its Evidence line names.
# This is a sorting by the words of the table; the teacher can correct any line.
WAY_WORDS = [
    ('practical', r'on-site|fieldwork|practical write-ups'),
    ('test',      r'quiz|short written answers|\btest\b'),
    ('artefact',  r'diagram|comparison table|sorting task|matching task|planning sheet|ordering cards'),
    ('oral',      r'\boral\b'),
    ('problems',  r'worksheet'),
    ('case',      r'case task'),
]

def evidence_way(code, evidence):
    if code.split('.')[1][0] == 'C':
        return 'project'          # every Creation line is a product: a model, a design, a report, scored on criteria
    hits = [(m.start(), i, way) for i, (way, pat) in enumerate(WAY_WORDS)
            for m in [re.search(pat, evidence, re.I)] if m]
    assert hits, f'{code}: cannot tell the kind of check from its Evidence line: {evidence!r}'
    return min(hits)[2]

# Assignment files a student hands in on the map: file name without extension -> kind.
# An assignment file that is not a task of its own goes into NOT_A_TASK, so that a new
# assignment cannot slip in without this decision.
HAND_IN = {
    'medical-detective-workbook': 'case',
}
NOT_A_TASK = set()

def trainer_slug(url):
    m = re.search(r'/([\w-]+)\.html(?:#[\w-]*)?$', url)
    return m.group(1) if m else 'buildatree'       # the site root is Build a Tree

def ways_of(code, evidence, links):
    ways = [{'id': 'e', 'way': evidence_way(code, evidence), 'who': 'teacher', 'title': evidence}]
    for l in links:
        if l['k'] == 'trainer':
            ways.append({'id': 't:' + trainer_slug(l['u']), 'way': 'trainer', 'who': 'auto', 'title': l['t'], 'u': l['u']})
        elif l['k'] == 'assignment':
            stem = l['u'].rsplit('/', 1)[1].rsplit('.', 1)[0]
            assert stem in HAND_IN or stem in NOT_A_TASK, f'{code}: is the assignment {stem!r} handed in? add it to HAND_IN or NOT_A_TASK'
            if stem in HAND_IN:
                assert HAND_IN[stem] in STUDENT_WAYS
                ways.append({'id': 'a:' + stem, 'way': HAND_IN[stem], 'who': 'student', 'title': l['t'], 'u': l['u']})
    assert len({w['id'] for w in ways}) == len(ways), f'{code}: two checks with one id'
    return ways

# The checks are kept beside the nodes, not inside them: the STEM map imports `nodes`
# as they are, and its page must not change because this map learned something new.
GOAL_WAYS = {}
MASTERY_ROW = {}

nodes = []
for r in rows:
    code = str(r[0]).strip()
    if not re.match(r'^U\d+\.[KAC]\d+$', code): continue
    unit = int(code[1:code.index('.')])
    strand = code.split('.')[1][0]
    GOAL_WAYS[code] = ways_of(code, str(r[5]).strip(), NODE_LINKS.get(code, []))
    if len(r) > 6 and r[6] is not None:
        MASTERY_ROW[code] = int(r[6])
    nodes.append({
        'id': code, 'unit': unit, 'strand': strand,
        'label': KID[code], 'formal': FORMAL[code], 'emoji': EMOJI[code],
        'text': str(r[4]).strip(),
        'evidence': str(r[5]).strip(),
        'links': NODE_LINKS.get(code, []),
    })

# ---------------------------------------------------------------------------
# Student stations.
#
# Sheets handed in from Build a Station, placed on the map VERBATIM: spelling,
# grammar and all. Nothing here is to be tidied up. The class is meant to open
# their own station and see where the piece they ticked and the station they
# then wrote about are not the same thing.
#
# Module choices are NOT shown for now (Oksana, 29 Nov 2026). All five first
# stations chose "Energy for life" — the first entry after the Ecosystems ones
# in the trainer's dropdown, and two authors put it on every piece — so the
# choice says more about the list than about the station. The labels stay in
# student-stations.json; SHOW_STUDENT_MODULES brings them back in the panel.
# There are no bridges to other units either: a bridge to U5.K3 was tried and
# dropped, because it tied every station to a goal nobody had named. If bridges
# return, the goal each one lands on has to be decided with Oksana first.
#
# They are not goals. They carry strand 'S', which the template draws as a
# dashed amber circle with its own panel, and they are counted separately.
#
# Each sheet is also built into a trainer, exactly as written (tools/stations):
# the `trainer` field in the JSON is that page's name, and the node links to it
# as soon as the page exists. Run tools/stations/build.py before this script.
# No names: each author recognises the station by the title they gave it.
# ---------------------------------------------------------------------------
STUDENT = json.loads((HERE / 'student-stations.json').read_text(encoding='utf-8'))
GOAL_COUNT = len(nodes)
SHOW_STUDENT_MODULES = False

# Cross-unit bridges are hidden when this map opens (Oksana, 29 Nov 2026): the
# class should see the units first. The button in the toolbar still shows them,
# and Reset view returns to this setting. The 15-18 map has its own switch of
# the same name in its build.py; since 17 Dec 2026 it is off there too.
BRIDGES_ON_AT_START = False

def student_sheet(st):
    """What the map is given of one sheet. Without module labels unless switched on."""
    keep = SHOW_STUDENT_MODULES
    return {
        'invention': st['invention'],
        'purpose': st['purpose'],
        'pieces': [{k: v for k, v in pc.items() if keep or k != 'mod'} for pc in st['pieces']],
        'A': {k: v for k, v in st['A'].items() if keep or k != 'modules'},
        'B': st['B'],
        'modulesShown': keep,
    }

SITE = 'https://meridian-one-jet.vercel.app/'

def station_links(st):
    """The trainer built from this sheet (tools/stations), once its page exists."""
    slug = st.get('trainer')
    if not slug or not (ROOT / f'{slug}.html').exists():
        return []
    link = L('Play the trainer built from this sheet, exactly as written', SITE + slug + '.html', 'trainer')
    if st.get('revisions'):
        # The author has played the first version and answered its cards; the trainer was built
        # again with the answers in it (tools/stations/README.md). The sheet shown on the map
        # stays the sheet as handed in — the answers live in the trainer.
        link['t'] = 'Play the trainer — second version, with the author’s answers built in'
        link['note'] = 'green cards show what the author settled · amber cards mark what is still open'
    return [link]

for st in STUDENT:
    sid = st['id']
    FORMAL[sid] = 'Student station'
    KID[sid] = st['A']['name']
    EMOJI[sid] = '✏️'
    nodes.append({
        'id': sid, 'unit': 6, 'strand': 'S',
        'label': KID[sid], 'formal': FORMAL[sid], 'emoji': EMOJI[sid],
        'text': '', 'evidence': '', 'links': station_links(st),
        'sheet': student_sheet(st),
    })

def E(s, t, type_, reason, links=None):
    return {'s': s, 't': t, 'type': type_, 'reason': reason, 'links': links or []}

edges = [
 # U1
 E('U1.K1','U1.K2','unit','Cell types build on knowing the parts.'),
 E('U1.K1','U1.A1','unit','Draw and label what you see down the microscope.'),
 E('U1.K3','U1.A2','unit','Osmosis predicted on paper, then tested in a potato.'),
 E('U1.K2','U1.C1','unit','The model must include one specialised cell.'),
 E('U1.K1','U1.A3','unit','Know the organelles, then hunt for chloroplasts.'),
 E('U1.K2','U1.K4','unit','Specialised cells team up into tissues and organs.'),
 E('U1.K1','U1.C1','unit','The model shows every organelle doing its job.'),
 # U2
 E('U2.K1','U2.K2','unit','A mutation is a change in the DNA you can now describe.', links=[TRAINER_FJ]),
 E('U2.K2','U2.K3','unit','Harmful or useful depending on environment — that is what selection acts on.'),
 E('U2.K3','U2.A1','unit','Alleles become predictions in a Punnett square.'),
 E('U2.K3','U2.A2','unit','Selection logic applied to a case you were never taught.'),
 E('U2.K1','U2.A3','unit','Extract and actually see the DNA you learned about.'),
 E('U2.K2','U2.C1','unit','The comic must show mutation correctly.'),
 E('U2.K3','U2.C1','unit','The comic must show inheritance and selection correctly.'),
 # U3
 E('U3.K1','U3.A1','unit','Know the cycle to know where to break it.'),
 E('U3.K2','U3.A2','unit','Parts named on the diagram, then found in a real flower.'),
 E('U3.K2','U3.C1','unit','Dispersal is the last chapter of the flower story.'),
 # U4
 E('U4.K1','U4.A3','unit','The pathogen is traced through the systems you mapped.'),
 E('U4.K2','U4.A3','unit','On its way the pathogen meets the defences.'),
 E('U4.K4','U4.A3','unit','Know your microbe before you trace it.'),
 E('U4.K3','U4.A1','unit','Heart, lungs and circulation measured under load.'),
 E('U4.K3','U4.A2','unit','Nutrients named, then detected in real food.'),
 E('U4.K2','U4.C1','unit','A vaccination campaign needs the immunology.'),
 E('U4.K3','U4.C1','unit','A diet campaign needs the nutrition.'),
 E('U4.K4','U4.C1','unit','A smoking campaign needs the health effects.'),
 # U5
 E('U5.K1','U5.A1','unit','The pigments behind the photosynthesis equation, separated.'),
 E('U5.K2','U5.A2','unit','Fermentation from the comparison table, measured in yeast.'),
 E('U5.K1','U5.C1','unit','Design an experiment around photosynthesis.'),
 E('U5.K2','U5.C1','unit','…or around respiration.'),
 E('U5.K1','U5.K3','unit','Photosynthesis makes the sugar this goal follows.'),
 E('U5.K2','U5.K3','unit','Respiration burns it — in plants too.'),
 # U6
 E('U6.K1','U6.K3','unit','Toxins travel along the web you drew.', links=[TRAINER_BTW]),
 E('U6.K2','U6.A1','unit','Classification in theory, identification keys in the field.'),
 E('U6.K1','U6.A2','unit','Webs and biodiversity need real field data.'),
 E('U6.K1','U6.C1','unit','Build the food web from your own observations.'),
 E('U6.K3','U6.C1','unit','Predict what one species loss does to the system.'),
 # U7
 E('U7.K1','U7.A1','unit','The particle model explains what you observed.'),
 E('U7.K3','U7.A2','unit','Choose the separation method, then run it.'),
 E('U7.K3','U7.C1','unit','Filtration scaled up into a working water filter.'),
 E('U7.K3','U7.A3','unit','Evaporation, now used to weigh the salt in the sea.'),
 # U8
 E('U8.K1','U8.A1','unit','The word equation predicts the sealed-bag masses.'),
 E('U8.K2','U8.A2','unit','pH theory tested with your own indicator.'),
 E('U8.K1','U8.A3','unit','Signs of a slow reaction, watched for a week.'),
 E('U8.K2','U8.C1','unit','Exothermic and endothermic, compared by experiment.'),
 # U9
 E('U9.K2','U9.A1','unit','Variables and controls become a written plan.'),
 E('U9.A1','U9.A2','unit','A planned test produces data worth recording.'),
 E('U9.A2','U9.C1','unit','Tables and graphs become a full report.'),
 E('U9.K2','U9.A3','unit','Correlation vs causation is the judging rule.'),
 E('U9.K1','U9.A3','unit',"Snow's 1854 logic applied to today's headlines."),
 # cross
 E('U7.K1','U1.K3','cross','The particle model is what makes diffusion and osmosis make sense.'),
 E('U7.K2','U5.K1','cross','H2O, CO2 and O2 — the formulas reappear in the photosynthesis equation.'),
 E('U8.K1','U5.K2','cross','Word equations are the grammar of the respiration equations.'),
 E('U7.K3','U5.A1','cross','Chromatography learned on ink, reused on leaf pigments.'),
 E('U1.K1','U2.K1','cross','DNA lives in the nucleus you labelled.'),
 E('U2.K2','U3.K1','cross','The sickle-cell story meets the mosquito that spreads malaria.'),
 E('U3.K1','U4.A3','cross','The life cycle delivers the pathogen into the body.'),
 E('U2.K3','U6.K2','cross','Variation and selection are what grow the tree of life.',
   [{'t':'Build a Tree — build the tree from differences','u':BT,'k':'trainer'}]),
 E('U3.K2','U6.K3','cross','Pollination is exactly why pollinators matter for food.'),
 E('U5.K2','U4.A1','cross','Respiration explains the racing heart and faster breathing.'),
 E('U4.K3','U5.K2','cross','Digested glucose is the fuel respiration burns.'),
 E('U8.K2','U4.K3','cross','Stomach acid: pH chemistry inside digestion.'),
 E('U7.C1','U4.A3','cross','Filtered is not safe to drink — the cholera lesson.'),
 E('U1.K2','U4.K1','cross','Specialised cells are what tissues and organs are made of.'),
 E('U3.K3','U2.K3','cross','Sexual reproduction is where variation comes from.'),
 E('U5.K1','U6.K1','cross','Photosynthesis feeds every food chain.'),
 E('U4.K4','U6.K2','cross','The microbe types each sit on their own branch of the tree.', links=[TRAINER_RTT]),
 E('U9.A3','U4.C1','cross','Every claim in the campaign must survive the evidence test.'),
 E('U9.K1','U4.A3','cross','Cholera twice: as an epidemiological case and as a pathogen.'),
 E('U6.A2','U9.A2','cross','Field counts become tables, graphs and averages.'),
 E('U9.A1','U5.C1','cross','An experiment design is a fair test by another name.'),
 E('U1.A3','U5.K1','cross','Green parts have chloroplasts — and that is exactly where photosynthesis happens.',
   links=[{'t':'Eat the Sun — cells & photosynthesis trainer','u':ES,'k':'trainer'}]),
 E('U1.K4','U4.K1','cross','The same level ladder — cell, tissue, organ, organism — runs through the human body.'),
 E('U5.K3','U6.K1','cross','Squirrels cannot photosynthesise — that is why food chains exist.',
   links=[TRAINER_PTS]),
 E('U9.K1','U6.K1','cross','The pine-cone hypotheses: lovable, testable — and checkable.'),
 E('U7.A3','U9.A2','cross','Salinity measurements become tables, averages and a world map.'),
]

# Every station was made in the assignment hanging on U6.A2. That is its only
# link: see the note on bridges above.
for st in STUDENT:
    edges.append(E('U6.A2', st['id'], 'unit',
                   'Made in Build a Station. The text is exactly as it was handed in.'))

# validation
ids = {n['id'] for n in nodes}
assert GOAL_COUNT == 60, f'expected 60 goals, got {GOAL_COUNT}'
assert len(nodes) == 60 + len(STUDENT), f'expected {60 + len(STUDENT)} nodes, got {len(nodes)}'
assert len(ids) == len(nodes)
student_ids = {st['id'] for st in STUDENT}
assert not any(e['type'] == 'cross' and (e['s'] in student_ids or e['t'] in student_ids) for e in edges), \
    'a student station has a cross-unit bridge: those were removed on purpose'
pairs = set()
for e in edges:
    assert e['s'] in ids, 'unknown source ' + e['s']
    assert e['t'] in ids, 'unknown target ' + e['t']
    assert e['s'] != e['t']
    key = tuple(sorted([e['s'], e['t']]))
    assert key not in pairs, 'duplicate edge ' + str(key)
    pairs.add(key)
# every node connected?
deg = {i: 0 for i in ids}
for e in edges:
    deg[e['s']] += 1; deg[e['t']] += 1
isolated = [i for i, d in deg.items() if d == 0]
print('nodes:', len(nodes), 'edges:', len(edges),
      f"(unit {sum(1 for e in edges if e['type']=='unit')}, cross {sum(1 for e in edges if e['type']=='cross')})")
print('isolated nodes:', isolated or 'none')

assert set(KID) == ids, 'KID labels do not match goal codes: ' + str(set(KID) ^ ids)
assert set(EMOJI) == ids, 'EMOJI set does not match goal codes: ' + str(set(EMOJI) ^ ids)
assert set(FORMAL) == ids, 'FORMAL set does not match goal codes: ' + str(set(FORMAL) ^ ids)
for t in TRAILS:
    for s in t['steps']:
        assert s in ids, f"trail {t['id']}: unknown step {s}"
print('trails:', len(TRAILS))

data = {'units': UNITS, 'nodes': nodes, 'edges': edges, 'trails': TRAILS}

# The page and the list of checks are written only when this file is run as a script. The STEM
# map (tools/stem-map-11-14/build.py) imports this module to reuse the Life Sciences goals,
# links, trails and attached resources, and must not rewrite this map.
if __name__ == '__main__':
    goal_nodes = [n for n in nodes if n['strand'] != 'S']
    assert set(GOAL_WAYS) == {n['id'] for n in goal_nodes}

    # ---- the catalogue of checks, published next to the map ------------------------
    # No student data in it. The progress script (tools/progress/Code.gs) reads this file
    # to know which goal a trainer belongs to and what each task is called.
    cat_goals = [{
        'id': n['id'], 'unit': n['unit'], 'unitName': UNITS[n['unit']]['name'], 'strand': n['strand'],
        'label': n['label'], 'formal': n['formal'], 'row': MASTERY_ROW.get(n['id'], ''),
        'tasks': [{'id': w['id'], 'way': w['way'], 'who': w['who'], 'title': w['title'], **({'url': w['u']} if 'u' in w else {})}
                  for w in GOAL_WAYS[n['id']]],
    } for n in goal_nodes]
    cat_v = hashlib.sha1(json.dumps(cat_goals, ensure_ascii=False, sort_keys=True).encode('utf-8')).hexdigest()[:10]
    catalogue = {'map': MAP_ID, 'page': 'goals-map-11-14.html', 'v': cat_v, 'ways': list(WAYS), 'goals': cat_goals}
    (ROOT / 'tasks-11-14.json').write_text(json.dumps(catalogue, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print('catalogue:', sum(len(g['tasks']) for g in cat_goals), 'tasks on', len(cat_goals), 'goals, version', cat_v)

    # ---- where every node sits -----------------------------------------------------
    layout = json.loads(LAYOUT.read_text(encoding='utf-8')) if LAYOUT.exists() else {}
    unplaced = [n['id'] for n in nodes if n['id'] not in layout]
    if unplaced and not os.environ.get('MAP_LAYOUT_PENDING'):
        raise SystemExit('no position yet for: ' + ', '.join(unplaced) +
                         '\nrun  python3 tools/goals-map/layout.py  (it places new nodes and leaves the old ones where they are)')

    # What the page is given: the nodes as the STEM map also reads them, plus this page's own
    # two things, the checks of a goal and the place of a node.
    page_nodes = []
    for n in nodes:
        m = dict(n)
        if n['id'] in GOAL_WAYS:
            m['ways'] = GOAL_WAYS[n['id']]
        if n['id'] in layout:
            m['x'], m['y'] = layout[n['id']]
        page_nodes.append(m)

    def js(obj):
        # JSON that is safe inside a <script> block: student text could contain "</script>"
        return json.dumps(obj, ensure_ascii=False).replace('</', '<\\/')

    page_data = {'units': UNITS, 'nodes': page_nodes, 'edges': edges, 'trails': TRAILS}
    cfg = {
        'map': MAP_ID, 'ages': '11–14', 'bridgesOn': BRIDGES_ON_AT_START, 'progressUrl': PROGRESS_URL,
        'searchHint': 'Find a goal: osmosis, U3.K1, malaria…',
        'counts': {'goals': GOAL_COUNT, 'stations': len(student_ids),
                   'links': sum(1 for e in edges if e['s'] not in student_ids and e['t'] not in student_ids)},
    }
    tpl = TEMPLATE.read_text(encoding='utf-8')
    app = APP.read_text(encoding='utf-8')
    assert '</script' not in app, 'app.js must not contain a closing script tag'
    for ph in ('__APP__', '__DATA__', '__CFG__', '__AGES__'):
        assert ph in tpl, ph + ' is missing from the template'
    html = tpl.replace('__APP__', app).replace('__DATA__', js(page_data)).replace('__CFG__', js(cfg)).replace('__AGES__', '11–14')
    assert not re.search(r'__[A-Z]+__', html), 'a template placeholder was left unfilled'
    open(ROOT / 'goals-map-11-14.html', 'w', encoding='utf-8').write(html)
    print('written', ROOT / 'goals-map-11-14.html', ',', len(html), 'bytes')
