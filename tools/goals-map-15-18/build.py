import hashlib, json, os, re
from pathlib import Path
import openpyxl

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
# Since 17 Dec 2026 this map has its own page: template.html holds the markup and
# the styles, app.js the behaviour. The 11-14 map keeps tools/goals-map/template.html.
TEMPLATE = HERE / 'template.html'
APP = HERE / 'app.js'
# Where every node sits. Written by layout.py and committed, so the map looks the
# same on every device and old nodes never move when a new one is added.
LAYOUT = HERE / 'layout.json'
# The progress backend (Google Apps Script web app); the script is tools/progress/Code.gs.
# Since 21 Dec 2026 this is the script behind the 15-18 group's own sheet. The 11-14 maps and the
# address built into the trainers still belong to the 11-14 group's sheet; a student who signs in
# on this map carries this address in their identity (meridian-kid.api), and the trainers send
# that student's results here (tools/progress/test_pages.py).
PROGRESS_URL = 'https://script.google.com/macros/s/AKfycbyNF2zJYg-aFS1cEbyBkyEXUt2LFf1eVMiswr0-u39vRB_5CRWRy-I86r7eDD_HlIXj/exec'
MAP_ID = '15-18'

# Invention Trail sheets handed in by students (add_trail.py puts them here).
TRAILS_FILE = HERE / 'invention-trails.json'
STUDENT_TRAILS = json.loads(TRAILS_FILE.read_text(encoding='utf-8')) if TRAILS_FILE.exists() else []
# Sheets of answered questions (add_answers.py puts them here): the teacher set numbered questions, the
# student wrote an answer under each. Such a sheet stands on the map as one station, with its trainer.
ANSWERS_FILE = HERE / 'student-answers.json'
STUDENT_ANSWERS = json.loads(ANSWERS_FILE.read_text(encoding='utf-8')) if ANSWERS_FILE.exists() else []

# Cross-unit bridges are hidden when this map opens (Oksana, 17 Dec 2026), as on
# the 11-14 map: the ten units read as ten clusters first. The button in the
# toolbar still shows them, and Reset view returns to this setting.
BRIDGES_ON_AT_START = False

# Which unit each module of the project's list is, and the goal inside that unit
# that a station of it hangs from. A station gets exactly one link, and it stays
# inside its own unit: the trail itself is what crosses the map, and it is drawn
# as a trail, not as curriculum bridges nobody wrote.
MODULE_UNIT = {
    'Biomolecules & enzymes':    (1, 'U1.K2', 'A protein doing a job because of the shape it holds.'),
    'Cells & membranes':         (2, 'U2.K2', 'The station rests on what a cell lets in and keeps out.'),
    'Molecular genetics':        (3, 'U3.K3', 'The station rests on the switches, scissors and photocopiers of this goal.'),
    'Division & inheritance':    (4, 'U4.K1', 'The station rests on the two kinds of cell.'),
    'Energy in cells':           (5, 'U5.K1', 'The station rests on where a cell gets its energy.'),
    'Evolution & ecology':       (6, 'U6.K1', 'The station rests on something that evolved for its own reasons.'),
    'Microbes & body systems':   (7, 'U7.K2', 'The station rests on how a body, or a microbe, defends itself.'),
    'Atoms, bonding & the mole': (8, 'U8.K3', 'The station rests on what makes molecules stick to each other.'),
    'Reactions & energy':        (9, 'U9.K2', 'The station rests on how fast a reaction goes, and over what hill.'),
    'Thinking like a scientist': (10, 'U10.K2', 'The station rests on how the claim behind it was tested.'),
}
# A few stations will want a goal of their own rather than their unit's hub.
STATION_ANCHOR = {
    ('crispr', 5): ('U3.K2', 'Repair is this goal: typos, fixes and the mending that follows a break.'),
}

# A sheet of answers is one station. Which goal it hangs from is in its record (add_answers.py);
# the sentence that says why is the builder's, and stands here.
ANSWERS_WHY = {
    'wolves': 'The station rests on who eats whom in an ecosystem, and on what people did to it.',
    'hiv': 'The station rests on a virus that lives in the cells of the body’s own defence.',
}
# The answers of such a sheet are never shown on the map. Two notes of the teacher, both of 30 December 2026. On the
# first sheet: when the node is opened, nothing of the answers after "The trainer"; they are inside the trainer. On
# the second, whose card then showed each answer folded under the words "The answer, as handed in": no answers here,
# least of all under that caption, the student may not like it; just the list of the questions. So the card of every
# such station names its trainer and lists the questions that were set, and the page is given no line of an answer:
# not on the card, not in its data, not in its search. The answers are inside the trainer, which every such sheet
# must therefore have.

wb = openpyxl.load_workbook(HERE / 'Learning_goals_15-18_classroom.xlsx', data_only=True)
ws = wb['Learning goals']
rows = list(ws.iter_rows(values_only=True))[1:]

FORMAL = {
 'U1.K1':'Water & hydrogen bonds','U1.K2':'Biomolecules & protein structure','U1.K3':'Enzyme kinetics & inhibition',
 'U1.A1':'Catalase practical','U1.A2':'Food tests','U1.A3':'Enzyme case transfer','U1.C1':'Enzyme investigation design',
 'U2.K1':'Prokaryotes, eukaryotes & endosymbiosis','U2.K2':'Membranes & transport',
 'U2.A1':'SA:V & diffusion practical','U2.A2':'Potato osmolarity','U2.C1':'Transport model & cholera case',
 'U3.K1':'Transcription & translation','U3.K2':'Chromatin, repair & mutation','U3.K3':'Gene regulation & DNA tech',
 'U3.K4':'Somatic vs germline','U3.A1':'Codon problems & point mutations','U3.A2':'Gel electrophoresis case',
 'U3.A3':'Biotech case judgement','U3.C1':'Clinic rulebook',
 'U4.K1':'Somatic vs germ cells','U4.K2':'Mitosis, checkpoints & cancer','U4.K3':'Meiosis & inheritance patterns',
 'U4.A1':'Root-tip mitosis practical','U4.A2':'Genetics problems & chi-square','U4.C1':'Invent-an-organism problem',
 'U5.K1':'ATP & aerobic respiration','U5.K2':'Photosynthesis in depth','U5.K3':'Respiration vs fermentation',
 'U5.A1':'Leaf-disc photosynthesis','U5.A2':'Yeast rate practical','U5.C1':'Carbon-energy cycle model',
 'U6.K1':'Natural vs artificial selection','U6.K2':'Sickle-malaria co-evolution','U6.K3':'Hardy-Weinberg, speciation & cladograms',
 'U6.K4':'Ecosystems & climate impact','U6.A1':'Hardy-Weinberg calculation','U6.A2':'Build & read cladograms',
 'U6.A3':'Alpine fieldwork & Simpson index','U6.C1':'Breeding plan or policy brief',
 'U7.K1':'Microbes in space & biofilms','U7.K2':'Immunity & resistance','U7.K3':'Coordination & homeostasis',
 'U7.K4':'Gas exchange & circulation','U7.A1':'Biofilm case transfer','U7.A2':'Exercise physiology practical',
 'U7.A3':'Reaction-time t-test','U7.C1':'Space-mission briefing',
 'U8.K1':'Atoms & periodic trends','U8.K2':'Bonding & properties','U8.K3':'Shape, polarity & IMFs',
 'U8.A1':'Mole calculations','U8.A2':'Solubility practical','U8.A3':'Solution preparation','U8.C1':'3D molecular models',
 'U9.K1':'Reaction types & redox','U9.K2':'Energetics & rates','U9.K3':'Equilibrium & buffers',
 'U9.A1':'Rate practical','U9.A2':'Vinegar titration','U9.A3':'Buffer practical','U9.C1':'Consumer fair test',
 'U10.K1':'Bradford Hill guidelines','U10.K2':'Study designs','U10.A1':'Research design',
 'U10.A2':'Statistics toolkit','U10.A3':'Causality verdict','U10.C1':'Independent investigation (IA)',
}

KID = {
 'U1.K1':'Why ice floats','U1.K2':'The same four moves','U1.K3':'Locks, keys and saboteurs',
 'U1.A1':'Push catalase to the edge','U1.A2':'Interrogate a mystery food','U1.A3':'Milk, fever and poison',
 'U1.C1':'Plan the perfect experiment',
 'U2.K1':'Your cells have tenants','U2.K2':'Customs at the cell border',
 'U2.A1':'Why cells stay small','U2.A2':"Find the potato's secret number",'U2.C1':'When a gate jams open',
 'U3.K1':'Read, copy, build','U3.K2':'Typos, fixes and bookmarks','U3.K3':'Switches, scissors, photocopiers',
 'U3.K4':'Edits that outlive you','U3.A1':'One letter from disaster','U3.A2':'DNA on the witness stand',
 'U3.A3':'Judge the edit','U3.C1':'Run your own gene clinic',
 'U4.K1':'Two kinds of you','U4.K2':'The brakes that stop cancer','U4.K3':'The deck gets shuffled',
 'U4.A1':'Catch cells dividing','U4.A2':'Beat the odds (with a test)','U4.C1':'Breed your own monster',
 'U5.K1':'Three rooms, one fire','U5.K2':'Sunlight, split and stored','U5.K3':'The emergency generator',
 'U5.A1':'Make leaves float on light','U5.A2':'How hot does yeast like it?','U5.C1':'One cycle to run it all',
 'U6.K1':'Evolution under management','U6.K2':'An arms race in your blood','U6.K3':'The algebra of evolution',
 'U6.K4':"The planet's balance sheet",'U6.A1':'Count hidden alleles','U6.A2':'Draw the family tree of life',
 'U6.A3':'Audit an alpine meadow','U6.C1':'Brief the decision-makers',
 'U7.K1':'Salmonella goes to space','U7.K2':"Your body's standing army",'U7.K3':"The body's thermostat",
 'U7.K4':'Breathing at altitude','U7.A1':'Microbes on a Mars base','U7.A2':'Your heart vs the Alps',
 'U7.A3':'How fast are your nerves?','U7.C1':'Protect the crew',
 'U8.K1':"The periodic table's logic",'U8.K2':'Why salt snaps, metal bends','U8.K3':'The geometry of stickiness',
 'U8.A1':'Count atoms by weighing them','U8.A2':'Like dissolves like - prove it','U8.A3':'Mix a life-saving drink',
 'U8.C1':'Build life in 3D',
 'U9.K1':'Who stole the electrons?','U9.K2':'The hill reactions must climb','U9.K3':'Push it - it pushes back',
 'U9.A1':'Race the fizz','U9.A2':'How sour, exactly?','U9.A3':"Why your blood won't turn acid",
 'U9.C1':'Test what the ad claims',
 'U10.K1':'Nine clues to a cause','U10.K2':'Every study has a blind spot','U10.A1':'Ask nature the right way',
 'U10.A2':'Is the difference real?','U10.A3':'Headline on trial','U10.C1':'Your first real paper',
}

EMOJI = {
 'U1.K1':'🧊','U1.K2':'🧱','U1.K3':'🔐','U1.A1':'🫧','U1.A2':'🍱','U1.A3':'💊','U1.C1':'📐',
 'U2.K1':'🏠','U2.K2':'🛂','U2.A1':'📦','U2.A2':'🥔','U2.C1':'🧨',
 'U3.K1':'🏭','U3.K2':'🔖','U3.K3':'🖨️','U3.K4':'⏳','U3.A1':'✍️','U3.A2':'⚖️','U3.A3':'🧑‍⚖️','U3.C1':'🏥',
 'U4.K1':'🪞','U4.K2':'🛑','U4.K3':'🃏','U4.A1':'🔬','U4.A2':'🎲','U4.C1':'🐉',
 'U5.K1':'🔥','U5.K2':'☀️','U5.K3':'🔌','U5.A1':'🍃','U5.A2':'🫙','U5.C1':'♻️',
 'U6.K1':'🐄','U6.K2':'🩸','U6.K3':'🧮','U6.K4':'🌍','U6.A1':'🔢','U6.A2':'🌲','U6.A3':'⛰️','U6.C1':'🏛️',
 'U7.K1':'🚀','U7.K2':'🛡️','U7.K3':'🌡️','U7.K4':'🏔️','U7.A1':'👾','U7.A2':'🫀','U7.A3':'⏱️','U7.C1':'🧑‍🚀',
 'U8.K1':'⚛️','U8.K2':'🧂','U8.K3':'📏','U8.A1':'⚗️','U8.A2':'💧','U8.A3':'🥤','U8.C1':'🧩',
 'U9.K1':'🔋','U9.K2':'🎢','U9.K3':'🪃','U9.A1':'💨','U9.A2':'🍶','U9.A3':'🧪','U9.C1':'🛒',
 'U10.K1':'🕵️','U10.K2':'🗂️','U10.A1':'📝','U10.A2':'📉','U10.A3':'📰','U10.C1':'🏆',
}

TRAILS = [
 # The tour of the map itself: not a story of the course but a walk through one unit that says, stop by stop,
 # what the signs mean and where things are. 'notes' holds one line per stop; the trail bar shows it at that stop
 # in place of the story. The stops are chosen for what they show: a circle, a trainer badge, a video badge,
 # a square with a goal before and after it, a diamond, a student station.
 {'id':'tour','name':'🧭 How to use this map','desc':'A two-minute tour of one unit: what a mark is, how you show a goal, where the videos are',
  'steps':['U1.K2','U1.K3','U1.K1','U1.A1','U1.C1','U1.S2'],
  'notes':[
   'Every mark is one goal of the course. Its card says what you will be able to do: “I can…”. A circle is a Knowledge goal.',
   '“How to show it” lists the ways to prove a goal. A badge opens what is attached to it: ⚡ is a trainer to work through.',
   'A red ▶ means videos. In the card, start with one marked Simpler; go on to Deeper when you want more.',
   'A square is an Application goal: something you do. “Builds on” and “Leads to” take you to the goals around it.',
   'A diamond is a Creation goal: something you make yourself. A unit runs from knowing to doing to making.',
   'A dashed circle is a student’s own work, shown as it was handed in. That is the tour: press × and explore.',
  ]},
 {'id':'molecule','name':'🧱 The Molecule Trail','desc':'Chemistry becomes biology: from atoms to the four families of life',
  'steps':['U8.K1','U8.K2','U8.K3','U1.K1','U1.K2','U8.C1']},
 {'id':'code','name':'🧬 The Code Trail','desc':'From a strand of DNA to a courtroom gel',
  'steps':['U3.K1','U3.A1','U3.K2','U3.K3','U3.A2']},
 {'id':'sickle','name':'🩸 The Sickle Trail','desc':'One letter, one parasite, one equation - the best story in biology',
  'steps':['U4.K3','U3.A1','U6.K2','U6.K3','U6.A1']},
 {'id':'atp','name':'⚡ The ATP Trail','desc':'From enzymes to your own pulse in the Alps',
  'steps':['U1.K3','U5.K1','U5.K3','U7.K4','U7.A2']},
 {'id':'space','name':'🚀 The Space Microbes Trail','desc':'Salmonella in orbit to a briefing for the crew',
  'steps':['U7.K1','U3.K3','U7.K2','U7.A1','U7.C1']},
 {'id':'causality','name':'🕵️ The Causality Trail','desc':'From Bradford Hill to your own investigation',
  'steps':['U10.K1','U10.K2','U10.A2','U10.A3','U10.C1']},
]

UNITS = {
 1:  {'name':'Biomolecules & enzymes',      'deep':'#7733FF','soft':'#F1EAFF','ax':330, 'ay':250},
 2:  {'name':'Cells & membranes',           'deep':'#B05684','soft':'#FBEFF5','ax':625, 'ay':165},
 3:  {'name':'Molecular genetics',          'deep':'#E8590C','soft':'#FFEFE3','ax':950, 'ay':160},
 4:  {'name':'Division & inheritance',      'deep':'#C2374B','soft':'#FDEDEF','ax':1265,'ay':295},
 5:  {'name':'Energy in cells',             'deep':'#0B8A75','soft':'#CBF7ED','ax':1290,'ay':625},
 6:  {'name':'Evolution & ecology',         'deep':'#5B9E22','soft':'#E2FDC7','ax':1000,'ay':830},
 7:  {'name':'Microbes & body systems',     'deep':'#0E7490','soft':'#E0F4FA','ax':655, 'ay':865},
 8:  {'name':'Atoms, bonding & the mole',   'deep':'#2563EB','soft':'#E7EFFD','ax':340, 'ay':770},
 9:  {'name':'Reactions & energy',          'deep':'#B8860B','soft':'#FFF6DC','ax':300, 'ay':505},
 10: {'name':'Thinking like a scientist',   'deep':'#64748B','soft':'#EEF2F6','ax':800, 'ay':485},
}

SITE = 'https://meridian-one-jet.vercel.app/'

def L(t, u, k):
    return {'t': t, 'u': u, 'k': k}

TRAINER_BT = L('Build a Tree - phylogenetics trainer', SITE, 'trainer')
TRAINER_MB = L('Make and Break - reactions & ATP trainer', SITE + 'makebreak.html', 'trainer')
TRAINER_CC = L('Copy the Code - DNA replication trainer', SITE + 'copycode.html', 'trainer')
TRAINER_TTT = L('Trace the Trait - pedigrees & medical genetics trainer', SITE + 'tracethetrait.html', 'trainer')
TRAINER_RTT = L('Read the Tree - classifying life, three domains & LUCA trainer', SITE + 'readthetree.html', 'trainer')
TRAINER_RTM = L('Read the Mirror - DNA sequencing trainer', SITE + 'readthemirror.html', 'trainer')
TRAINER_BTP = L('Build the Protein - transcription, translation & point mutations trainer', SITE + 'buildtheprotein.html', 'trainer')
TRAINER_ATS = L('Aim the Scissors - restriction enzymes, CRISPR, PCR & germline trainer', SITE + 'aimthescissors.html', 'trainer')
TRAINER_FTS = L('Flip the Switch - chromatin packing, what is readable & the lac operon trainer', SITE + 'fliptheswitch.html', 'trainer')
# two steps over the same ground: Meet the Molecule first, then Beyond the Formula (until 21 Dec 2026: Read the Molecule)
TRAINER_MMOL = L('Meet the Molecule - step 1: formulas, bonds & chains trainer', SITE + 'meetthemolecule.html', 'trainer')
TRAINER_BTF = L('Beyond the Formula - step 2: electrons, polar bonds & skeletons trainer', SITE + 'beyondtheformula.html', 'trainer')
TRAINER_CTS = L('Change the Shape - receptors, transmitters & the shape change trainer', SITE + 'changetheshape.html', 'trainer')

MAT = SITE + 'materials/'
SLIDES_MR = L('Molecules & Reactions - lesson slides', MAT + 'molecules-reactions-slides.pdf', 'slides')
READ_4M = L('The Same Four Moves - background reading', MAT + 'same-four-moves-reading.pdf', 'reading')

SLIDES_DNA  = L('The Code of Life - DNA slides', MAT + 'dna-slides.pdf', 'slides')
SLIDES_MAL  = L('Inner Space: Malaria - lesson slides', MAT + 'malaria-slides.pdf', 'slides')
SLIDES_SOHO = L('Epidemic Forensics: Soho 1854 - lesson slides', MAT + 'soho-1854-slides.pdf', 'slides')
SLIDES_RAB  = L('Rabies 1885 - lesson slides', MAT + 'rabies-slides.pdf', 'slides')
SLIDES_COS  = L('Cosmic Epidemics: Is It Real? - lesson slides', MAT + 'cosmic-epidemics-slides.pdf', 'slides')
SLIDES_TREE = L('Tree of Life - lesson slides (senior)', MAT + 'tree-of-life-senior-slides.pdf', 'slides')
READ_TREE   = L('Tree of Life - background reading', MAT + 'tree-of-life-reading.pdf', 'reading')
READ_PLAGUE = L('Plague 1910, Manchuria - student reading', MAT + 'plague-1910-reading.pdf', 'reading')
ASSIGN_BAT  = L('Build a Tree - student assignment', MAT + 'build-a-tree-assignment.pdf', 'assignment')
ASSIGN_CER  = L('Medical Detective - CER workbook (.docx)', MAT + 'medical-detective-workbook.docx', 'assignment')
READ_CER    = L('Medical Detective - how to solve the workbook', MAT + 'medical-detective-instructions.pdf', 'reading')

ASSIGN_PED  = L('Family genealogical chart - pedigree task', MAT + 'family-genealogical-chart.pdf', 'assignment')
ASSIGN_PEDT = L('Pedigree answer sheet - template (.docx)', MAT + 'pedigree-answer-sheet.docx', 'assignment')

NODE_LINKS = {
 'U1.K2': [TRAINER_MB, TRAINER_CTS, SLIDES_MR, READ_4M],
 'U1.K3': [TRAINER_CTS],
 'U2.K2': [TRAINER_CTS],
 'U5.K1': [TRAINER_MB, SLIDES_MR, READ_4M],
 'U3.K1': [TRAINER_BTP, TRAINER_CC, SLIDES_DNA],
 'U3.K2': [TRAINER_FTS, TRAINER_CC, SLIDES_DNA],
 'U3.K3': [TRAINER_ATS, TRAINER_FTS, TRAINER_RTM],
 'U3.K4': [TRAINER_ATS],
 'U3.A1': [TRAINER_BTP],
 'U3.A2': [TRAINER_RTM],
 'U6.A2': [TRAINER_TTT, ASSIGN_PED, ASSIGN_PEDT],
 'U6.K3': [TRAINER_BT, TRAINER_RTT, ASSIGN_BAT, SLIDES_TREE, READ_TREE],
 'U8.K2': [TRAINER_MMOL, TRAINER_BTF],
 'U6.K2': [SLIDES_MAL],
 'U7.K2': [SLIDES_RAB],
 'U7.K1': [SLIDES_COS],
 'U10.K1': [SLIDES_SOHO, READ_PLAGUE],
 'U10.A3': [ASSIGN_CER, READ_CER, SLIDES_COS],
}

# ---- how a goal is shown: the catalogue of checks ------------------------------
# Eight kinds of check. Seven come from sorting the 68 Evidence lines of the goals
# table; the eighth, 'trainer', is what the site records by itself.
WAYS = ('test', 'artefact', 'oral', 'practical', 'problems', 'case', 'project', 'trainer')
# Who writes "done" into the teacher's sheet. A goal's standard check (its Evidence
# line) is always recorded by the teacher, whatever its kind; a trainer records
# itself; an assignment attached to a goal is handed in by the student on the map.
STUDENT_WAYS = ('artefact', 'problems', 'case', 'project')
# The kind of a goal's standard check is the first thing its Evidence line names.
WAY_WORDS = [
    ('practical', r'on-site|fieldwork'),
    ('test',      r'quiz|short-answer test|\btest\b'),
    ('artefact',  r'diagram|comparison table|concept map|sorting task|card sort|matching task|planning sheet'),
    ('oral',      r'\boral\b'),
    ('problems',  r'problem set|worksheet|calculation problems|data-analysis tasks'),
    ('case',      r'case task|case analysis|debate'),
]

def evidence_way(code, evidence):
    if code.split('.')[1][0] == 'C':
        return 'project'          # every Creation line is a product scored on a rubric or IB criteria
    hits = [(m.start(), i, way) for i, (way, pat) in enumerate(WAY_WORDS)
            for m in [re.search(pat, evidence, re.I)] if m]
    assert hits, f'{code}: cannot tell the kind of check from its Evidence line: {evidence!r}'
    return min(hits)[2]

# Assignment files a student hands in on the map: file name without extension -> kind.
# An assignment file that is not a task of its own (a template for another one) goes
# into NOT_A_TASK, so that a new assignment cannot slip in without this decision.
HAND_IN = {
    'build-a-tree-assignment': 'problems',
    'family-genealogical-chart': 'artefact',
    'medical-detective-workbook': 'case',
}
NOT_A_TASK = {'pedigree-answer-sheet'}

def trainer_slug(url):
    m = re.search(r'/([\w-]+)\.html(?:#[\w-]*)?$', url)     # a link may open the page in a given state: page.html#deeper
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

nodes = []
MASTERY_ROW = {}
for r in rows:
    code = str(r[0]).strip()
    if not re.match(r'^U\d+\.[KAC]\d+$', code): continue
    unit = int(code[1:code.index('.')])
    strand = code.split('.')[1][0]
    evidence = str(r[5]).strip()
    links = NODE_LINKS.get(code, [])
    if r[6] is not None:
        MASTERY_ROW[code] = int(r[6])
    nodes.append({
        'id': code, 'unit': unit, 'strand': strand,
        'label': KID[code], 'formal': FORMAL[code], 'emoji': EMOJI[code],
        'text': str(r[4]).strip(),
        'evidence': evidence,
        'ways': ways_of(code, evidence, links),
        'links': links,
    })

def E(s, t, type_, reason, links=None):
    return {'s': s, 't': t, 'type': type_, 'reason': reason, 'links': links or []}

edges = [
 # U1 Biomolecules & enzymes
 E('U1.K1','U1.K2','unit','Condensation releases a water molecule with every brick it lays.', links=[TRAINER_MMOL, TRAINER_BTF]),
 E('U1.K2','U1.K3','unit','Enzymes are proteins - their shape is their job.'),
 E('U1.K3','U1.A1','unit','Temperature and pH theory, tested on real catalase.'),
 E('U1.K2','U1.A2','unit','The molecules you described, detected in an unknown sample.'),
 E('U1.K3','U1.A3','unit','Same enzyme logic, case you have never seen.'),
 E('U1.K3','U1.C1','unit','Your investigation needs a mechanism worth asking about.'),
 E('U1.A1','U1.C1','unit','The catalase practical is the rehearsal for your own design.'),
 # U2 Cells & membranes
 E('U2.K1','U2.K2','unit','Every cell type you compared is wrapped in this membrane.'),
 E('U2.K2','U2.A1','unit','Diffusion has a speed limit - the cubes make it visible.'),
 E('U2.K2','U2.A2','unit','Osmosis theory becomes a number you can read off a graph.'),
 E('U2.K2','U2.C1','unit','Model one transport process - then break it.'),
 # U3 Molecular genetics
 E('U3.K1','U3.K2','unit','The text you can read is packed, copied and repaired.', links=[TRAINER_FTS]),
 E('U3.K1','U3.A1','unit','Base pairing and codons, now with pencil and paper.', links=[TRAINER_BTP]),
 E('U3.K2','U3.A1','unit','Predict what one typo does to the protein.', links=[TRAINER_BTP]),
 E('U3.K3','U3.A2','unit','PCR and gels in theory, then a gel in your hands.', links=[TRAINER_RTM]),
 E('U3.K3','U3.C1','unit','The clinic menu is built from these technologies.', links=[TRAINER_ATS]),
 E('U3.K4','U3.A3','unit','Somatic or germline - the distinction that decides the case.', links=[TRAINER_ATS]),
 E('U3.K4','U3.C1','unit','Every clinic rule stands on this distinction.'),
 # U4 Division & inheritance
 E('U4.K1','U4.K3','unit','Germ cells are where meiosis happens.'),
 E('U4.K1','U4.K2','unit','Somatic cells divide by mitosis - and must be policed.'),
 E('U4.K2','U4.A1','unit','The stages you memorised, found in a real root tip.'),
 E('U4.K3','U4.A2','unit','Inheritance patterns become solvable problems.'),
 E('U4.A2','U4.C1','unit','Solve enough problems and you can write one.'),
 # U5 Energy in cells
 E('U5.K1','U5.K3','unit','Take away the oxygen and see what the cell does.'),
 E('U5.K2','U5.A1','unit','Limiting factors, measured with floating leaf discs.'),
 E('U5.K3','U5.A2','unit','Fermentation theory, counted in bubbles of CO2.'),
 E('U5.K1','U5.C1','unit','Respiration is one half of the cycle you will build.'),
 E('U5.K2','U5.C1','unit','Photosynthesis is the other half.'),
 # U6 Evolution & ecology
 E('U6.K1','U6.K2','unit','The sharpest natural-selection case study there is.'),
 E('U6.K1','U6.C1','unit','A breeding plan is artificial selection with a budget.'),
 E('U6.K2','U6.A1','unit','The sickle allele, counted with the equation.'),
 E('U6.K3','U6.A1','unit','Hardy-Weinberg, loaded with real data.'),
 E('U6.K3','U6.A2','unit','Cladograms read in theory, then built from data.'),
 E('U6.K4','U6.A3','unit','Biodiversity claims need field numbers.'),
 E('U6.K4','U6.C1','unit','The policy brief defends what the diagrams describe.'),
 # U7 Microbes & body systems
 E('U7.K1','U7.A1','unit','Biofilm logic, moved to an environment nobody taught you.'),
 E('U7.K1','U7.C1','unit','The briefing starts with what space does to microbes.'),
 E('U7.K2','U7.C1','unit','Resistance and weakened immunity go in the briefing too.'),
 E('U7.K3','U7.A3','unit','Reaction time is the nervous system, measured.'),
 E('U7.K4','U7.A2','unit','Gas exchange and circulation, under load and at altitude.'),
 # U8 Atoms, bonding & the mole
 E('U8.K1','U8.K2','unit','Electron configurations decide who bonds with whom.'),
 E('U8.K2','U8.K3','unit','Bonds set the shape; shape sets the stickiness.', links=[TRAINER_MMOL, TRAINER_BTF]),
 E('U8.K1','U8.A1','unit','Atomic masses are what the mole counts.'),
 E('U8.K3','U8.A2','unit','Predict solubility from forces, then test it.'),
 E('U8.A1','U8.A3','unit','The calculation becomes a solution you can drink.'),
 E('U8.K3','U8.C1','unit','Shapes and bonds, now in your hands as models.'),
 # U9 Reactions & energy
 E('U9.K1','U9.A2','unit','Acid-base chemistry, measured drop by drop.'),
 E('U9.K2','U9.A1','unit','Collision theory predicts the fizz race.'),
 E('U9.K3','U9.A3','unit','Buffer theory against real pH meters.'),
 E('U9.K2','U9.C1','unit','Hand warmers are enthalpy you can sell.'),
 E('U9.K1','U9.C1','unit','Antacids are acid-base chemistry with marketing.'),
 # U10 Thinking like a scientist
 E('U10.K1','U10.A3','unit','The nine clues, applied to a headline you have never seen.'),
 E('U10.K2','U10.A3','unit','First ask: what design produced this claim?'),
 E('U10.A1','U10.C1','unit','The IA starts with a question asked properly.'),
 E('U10.A2','U10.C1','unit','The IA stands on honest statistics.'),
 # cross-unit bridges
 E('U8.K3','U1.K1','cross','Hydrogen bonding: explained by chemistry, exploited by water.'),
 E('U1.K2','U3.K1','cross','Proteins are what genes are for.'),
 E('U1.K3','U5.K1','cross','Respiration is a relay race run by enzymes.'),
 E('U2.K1','U5.K1','cross','Mitochondria: the tenants that pay rent in ATP.'),
 E('U2.C1','U8.A3','cross','The cure for cholera is a solution you can now mix yourself.'),
 E('U3.A1','U6.K2','cross','GAG to GTG: the typo behind the whole sickle story.', links=[TRAINER_BTP]),
 E('U4.K3','U6.K3','cross','Meiosis makes the variation Hardy-Weinberg counts.'),
 E('U4.K1','U3.K4','cross','Somatic versus germline, met twice: in cells and in consequences.', links=[TRAINER_ATS]),
 E('U5.K2','U6.K4','cross','Photosynthesis is the planet’s carbon intake.'),
 E('U5.K1','U7.K4','cross','Why you breathe: the electron transport chain wants that oxygen.'),
 E('U5.K3','U7.A2','cross','Uphill at Hochrindl, your muscles switch to the emergency generator.'),
 E('U6.K1','U7.K2','cross','Antibiotic resistance is natural selection on fast-forward.'),
 E('U8.K1','U9.K1','cross','Electron bookkeeping starts with the shell structure.'),
 E('U9.K2','U1.K3','cross','Enzymes are catalysts - the same energy hill, lowered.'),
 E('U9.A3','U7.K3','cross','The blood buffer is homeostasis written in pure chemistry.'),
 E('U4.A2','U10.A2','cross','Chi-square learned on crosses, reused on any data you collect.'),
 E('U7.A3','U10.A2','cross','The t-test twice: your reaction times are data too.'),
 E('U7.K2','U10.A3','cross','Health headlines are causality cases in the wild.'),
 E('U10.K2','U1.C1','cross','A good investigation plan is a study design in miniature.'),
 E('U10.A1','U5.A1','cross','Leaf discs behave only for a well-planned design.'),
 E('U10.A1','U9.C1','cross','The fair test is where design meets the shopping aisle.'),
 E('U7.K1','U3.K3','cross','Gene switches flipped by the environment - the operon logic, in orbit.', links=[TRAINER_FTS]),
 E('U4.K2','U3.K2','cross','Checkpoints read the damage reports that repair enzymes write.'),
 E('U6.A3','U10.A2','cross','Simpson’s index is statistics with mud on its boots.'),
 E('U9.A2','U10.A2','cross','Uncertainty: where titration meets statistics.'),
 E('U8.A2','U2.K2','cross','Membranes exist because like dissolves like.'),
 E('U2.A1','U7.K4','cross','Alveoli: the surface-area lesson, built into your lungs.'),
 E('U1.A2','U4.A2','cross','Results against expectations - the chi-square habit starts early.'),
]

GOAL_COUNT = len(nodes)

# ---- the Invention Trail sheets students handed in ----------------------------
# A station goes on the map in the unit of the module its author put it in. That
# is the opposite of the rule for the 11-14 Build a Station sheets, where the
# module claims were dropped: there every sheet named the same module and the
# claims meant nothing, while this project asks for a station per module and the
# trail is the path between them. The text is shown exactly as handed in.
for tr in STUDENT_TRAILS:
    C, A, slug = tr['C'], tr['A'], tr.get('trainer')
    page = {'t': f"{A['name']} — the trail’s trainer", 'u': SITE + slug + '.html', 'k': 'trainer'} if slug else None
    steps = []
    for st in tr['stations']:
        assert st['module'] in MODULE_UNIT, f"{tr['id']}: unknown module {st['module']!r}"
        unit, hub, why = MODULE_UNIT[st['module']]
        hub, why = STATION_ANCHOR.get((tr['id'], st['n']), (hub, why))
        sid = f"U{unit}.S{st['n']}"
        chosen = st['name'] in C['which']
        steps.append(sid)
        nodes.append({
            'id': sid, 'unit': unit, 'strand': 'S', 'emoji': '✏️',
            'label': st['name'], 'formal': f"{A['name']} · station {st['n']}", 'text': st['what'],
            'evidence': st['away'],
            'sheet': {'kind': 'trail', 'of': len(tr['stations']), 'which': C['which'],
                      'trail': {k: A[k] for k in ('invention', 'name', 'sentence', 'module')},
                      'station': {**{k: st[k] for k in ('n', 'name', 'what', 'borrowed', 'module', 'away', 'verdict')},
                                  'chosen': chosen},
                      'trainer': page},
            # the badge on the map goes on the stations the trainer was built from
            'links': [page] if (page and chosen) else [],
        })
        edges.append(E(hub, sid, 'unit', f'Student station, made in the Invention Trail project. {why}'))
    if len(steps) > 1:
        TRAILS.append({'id': tr['id'], 'name': '✏️ ' + A['name'],
                       'desc': f"A student's Invention Trail: {A['invention']} taken apart into the "
                               f"{len(steps)} borrowed pieces it stands on, one per module",
                       'steps': steps})

# ---- sheets of answered questions ---------------------------------------------------
# One station per sheet, in the unit its record names, hung from one goal of that unit. It is
# not on any trail: the answers stand under one heading, and laying them out as a trail across
# the map is the part of the project its author has still to do. The node is given the questions
# and none of the answers (the note under ANSWERS_WHY says why): those are inside the trainer. Station numbers
# run on across all student work of this map (S1-S5 are the first trail).
for an in STUDENT_ANSWERS:
    sid, hub, slug = an['node'], an['anchor'], an.get('trainer')
    unit = int(sid[1:sid.index('.')])
    assert any(n['id'] == hub and n['unit'] == unit and n['strand'] in 'KAC' for n in nodes), f"{an['id']}: {hub} is not a goal of unit {unit}"
    assert all(n['id'] != sid for n in nodes), f"{an['id']}: the node {sid} is taken"
    assert an['id'] in ANSWERS_WHY, f"{an['id']}: say in ANSWERS_WHY why the station hangs from {hub}"
    assert an['title'].strip() and an['qa'] and all(x['q'].strip() and x['a'].strip() for x in an['qa']), f"{an['id']}: an empty field"
    assert slug, f"{an['id']}: the answers are kept inside a trainer and nowhere on the map, and this sheet has no trainer"
    page = {'t': f"{an['title']} — the trainer built from the answers", 'u': SITE + slug + '.html', 'k': 'trainer'}
    nodes.append({
        'id': sid, 'unit': unit, 'strand': 'S', 'emoji': '✏️',
        'label': an['title'], 'formal': f"A student's answers to {len(an['qa'])} questions", 'text': '',
        'evidence': '',
        # the questions, and nothing the student wrote: no answer and no opening paragraph
        'sheet': {'kind': 'answers', 'title': an['title'], 'n': len(an['qa']), 'trainer': page,
                  'qs': [{'n': x['n'], 'q': x['q']} for x in an['qa']]},
        'links': [page],
    })
    edges.append(E(hub, sid, 'unit', f"Student station, built from a student's answers to the questions that were set. {ANSWERS_WHY[an['id']]}"))

# ---- Nobel Prizes in Chemistry ---------------------------------------------------
# One node per prize (nobel-prizes.json), in the unit where the discovery changed the
# most, hung from one goal of that unit with a sentence that says why. A prize is not
# a goal: nothing is checked or handed in on it, it is not counted with the goals and
# it is not in the catalogue of checks. All prizes share one colour of their own
# (--nobel in template.html), whatever the unit. Their names follow one pattern:
# "Nobel Prize for the Idea How To" + a simplified name of the discovery.
#
# They stand on a shelf beside their unit, in order of years. A shelf is a grid:
# columns at xs, rows SHELF_DY apart starting at y0; each prize takes the next cell,
# left to right, top to bottom. So a new prize goes to the end of its shelf and no
# other node moves. These positions are worked out here, not in layout.json.
NOBEL_FILE = HERE / 'nobel-prizes.json'
NOBEL = sorted(json.loads(NOBEL_FILE.read_text(encoding='utf-8')), key=lambda p: p['year']) if NOBEL_FILE.exists() else []
NOBEL_PREFIX = 'Nobel Prize for the Idea How To'
NOBEL_NAME_MAX = 26            # letters in the simplified name: a longer one would touch its neighbour on the shelf
SHELF_DX, SHELF_DY = 150, 54
SHELVES = {
    1: {'xs': [-450, -300, -150, 0], 'y0': -104},
    9: {'xs': [-450, -300, -150, 0], 'y0': 220},
    8: {'xs': [-450, -300, -150, 0], 'y0': 652},
    2: {'xs': [540, 690], 'y0': -104},
    3: {'xs': [870, 1020, 1170, 1320, 1470], 'y0': -104},
    4: {'xs': [1530, 1680], 'y0': 250},
    5: {'xs': [1530, 1680], 'y0': 500},
    6: {'xs': [1080, 1230, 1380], 'y0': 1030},
    7: {'xs': [430, 580, 730, 880], 'y0': 1030},
}
goal_by_id = {n['id']: n for n in nodes if n['strand'] in 'KAC'}
shelf_fill = {}
plates = []
for p in NOBEL:
    unit, hub = p['unit'], p['goal']
    assert hub in goal_by_id and goal_by_id[hub]['unit'] == unit, f"{p['year']}: {hub} is not a goal of unit {unit}"
    assert unit in SHELVES, f"{p['year']}: unit {unit} has no shelf yet (SHELVES)"
    assert 0 < len(p['name']) <= NOBEL_NAME_MAX, f"{p['year']}: the name must be 1-{NOBEL_NAME_MAX} letters long: {p['name']!r}"
    assert p['why'].strip() and p['what'].strip() and p['started'].strip() and p['laureates'] and p['videos'], f"{p['year']}: a field is empty"
    res = [{'t': v['t'], 'u': v['u'], 'k': 'video',
            'm': ' · '.join(x for x in (v['by'], v['len'], v.get('note')) if x)} for v in p['videos']]
    res += [{'t': 'Nobel lecture: ' + w['name'], 'u': w['lecture'], 'k': 'Nobel lecture', **({'m': w['note']} if w.get('note') else {})}
            for w in p['laureates'] if w.get('lecture')]
    res.append({'t': f"The {p['year']} prize on nobelprize.org", 'u': p['page'], 'k': 'prize page'})
    res += [{'t': s_['t'], 'u': s_['u'], 'k': 'source'} for s_ in p.get('sources', [])]
    assert all(re.match(r'^https://', r['u']) for r in res), f"{p['year']}: a link is not https"
    sh = SHELVES[unit]
    i = shelf_fill.get(unit, 0)
    shelf_fill[unit] = i + 1
    nid = f"U{unit}.N{p['year']}"
    nodes.append({
        'id': nid, 'unit': unit, 'strand': 'N', 'year': p['year'], 'emoji': '🏅',
        'label': f"{NOBEL_PREFIX} {p['name']}", 'short': p['name'], 'formal': f"Nobel Prize in Chemistry {p['year']}",
        'who': [w['name'] for w in p['laureates']],
        'notes': [f"{w['name']} {w['note']}." for w in p['laureates'] if not w.get('lecture')],
        'text': p['what'], 'started': p['started'], 'evidence': '',
        'res': res, 'links': [],
        'x': sh['xs'][i % len(sh['xs'])], 'y': sh['y0'] + (i // len(sh['xs'])) * SHELF_DY,
    })
    edges.append(E(hub, nid, 'nobel', p['why']))
for unit, sh in SHELVES.items():
    assert all(b - a == SHELF_DX for a, b in zip(sh['xs'], sh['xs'][1:])), f'shelf {unit}: columns are {SHELF_DX} apart'
    n = shelf_fill.get(unit, 0)
    if n:                         # the plate behind the shelf, in the unit's colour: whole rows, so the next prize has its place
        rows_ = -(-n // len(sh['xs']))
        plates.append({'u': unit, 'x': sh['xs'][0] - SHELF_DX / 2, 'y': sh['y0'] - 26,
                       'w': SHELF_DX * len(sh['xs']), 'h': (rows_ - 1) * SHELF_DY + 72})

# ---- videos and courses ----------------------------------------------------------
# videos.json: what to watch for a goal, or for a whole unit. Each one carries its level:
#   'start'  simpler: for a first look, needs no background; the place to begin
#   'deep'   a deeper level: a university lecture, a long film, a full course
# A goal shows its own videos, simpler ones first; every goal of a unit also offers what
# is there for the whole unit (courses, libraries). A video is not a check and not a task:
# nothing is recorded on it, and it is not in the catalogue of checks.
VIDEO_FILE = HERE / 'videos.json'
VIDEOS = json.loads(VIDEO_FILE.read_text(encoding='utf-8')) if VIDEO_FILE.exists() else []
WATCH_LEVELS = ('start', 'deep')
WATCH_KINDS = ('video', 'lecture', 'course', 'library')
watch_goal, watch_unit = {}, {}
assert len({v['u'] for v in VIDEOS}) == len(VIDEOS), 'videos.json: one address twice'
for v in VIDEOS:
    assert v['level'] in WATCH_LEVELS, f"{v['t']}: level is 'start' (simpler) or 'deep' (a deeper level)"
    assert v['kind'] in WATCH_KINDS, f"{v['t']}: kind is one of {WATCH_KINDS}"
    assert v['t'].strip() and v['by'].strip() and re.match(r'^https://', v['u']), f"{v['t']}: a title, a source and an https address"
    assert v.get('goals') or v.get('units'), f"{v['t']}: name the goals or the units it is for"
    item = {'t': v['t'], 'u': v['u'], 'k': v['kind'], 'lv': v['level'], 'm': ' · '.join(x for x in (v['by'], v.get('len')) if x)}
    if v.get('note'):
        item['n'] = v['note']
    for g in v.get('goals', []):
        assert g in goal_by_id, f"{v['t']}: {g} is not a goal of this map"
        watch_goal.setdefault(g, []).append(item)
    for u in v.get('units', []):
        assert u in UNITS, f"{v['t']}: there is no unit {u}"
        watch_unit.setdefault(u, []).append(item)
by_level = lambda items: sorted(items, key=lambda w: WATCH_LEVELS.index(w['lv']))      # simpler first; the order of the file within a level
# Oksana, 29 Dec 2026: seventeen on one goal was too many. A longer list is split between the goals it serves.
MAX_WATCH = 8
for g, items in watch_goal.items():
    assert len(items) <= MAX_WATCH, f'{g}: {len(items)} videos on one goal; keep it to {MAX_WATCH} and move the rest to the goals next to it'
for n in nodes:
    if n['id'] in watch_goal:
        n['watch'] = by_level(watch_goal[n['id']])
for u, items in watch_unit.items():
    UNITS[u]['watch'] = by_level(items)

# validation
ids = {n['id'] for n in nodes}
assert GOAL_COUNT == 68, f'expected 68 goals, got {GOAL_COUNT}'
student_ids = {n['id'] for n in nodes if n['strand'] == 'S'}
nobel_ids = {n['id'] for n in nodes if n['strand'] == 'N'}
assert len(nobel_ids) == len(NOBEL) == len({p['year'] for p in NOBEL}), 'two prizes of one year'
assert len({n['short'] for n in nodes if n['strand'] == 'N'}) == len(nobel_ids), 'two prizes with one name'
assert len(nodes) == 68 + len(student_ids) + len(nobel_ids), f'expected {68 + len(student_ids) + len(nobel_ids)} nodes, got {len(nodes)}'
assert len(ids) == len(nodes)
# a station never invents a bridge between units: the trail is the path across the map
assert not any(e['type'] == 'cross' and (e['s'] in student_ids or e['t'] in student_ids) for e in edges), \
    'a student station has a cross-unit bridge'
for n in nodes:
    if n['strand'] == 'S':
        assert sum(1 for e in edges if n['id'] in (e['s'], e['t'])) == 1, f"{n['id']}: a station has exactly one link"
    if n['strand'] == 'N':
        mine = [e for e in edges if n['id'] in (e['s'], e['t'])]
        assert len(mine) == 1 and mine[0]['type'] == 'nobel' and mine[0]['t'] == n['id'], f"{n['id']}: a prize hangs from exactly one goal"
assert all((e['type'] == 'nobel') == (e['t'] in nobel_ids) and e['s'] not in nobel_ids for e in edges), 'a Nobel link runs from a goal to a prize, and nothing else touches a prize'
pairs = set()
for e in edges:
    assert e['s'] in ids, 'unknown source ' + e['s']
    assert e['t'] in ids, 'unknown target ' + e['t']
    assert e['s'] != e['t']
    key = tuple(sorted([e['s'], e['t']]))
    assert key not in pairs, 'duplicate edge ' + str(key)
    pairs.add(key)
deg = {i: 0 for i in ids}
for e in edges:
    deg[e['s']] += 1; deg[e['t']] += 1
isolated = [i for i, d in deg.items() if d == 0]
print('nodes:', len(nodes), 'edges:', len(edges),
      f"(unit {sum(1 for e in edges if e['type']=='unit')}, cross {sum(1 for e in edges if e['type']=='cross')}, nobel {sum(1 for e in edges if e['type']=='nobel')})")
print('isolated nodes:', isolated or 'none')
assert not isolated, 'isolated: ' + str(isolated)

goal_ids = ids - student_ids - nobel_ids
assert set(KID) == goal_ids, 'KID mismatch: ' + str(set(KID) ^ goal_ids)
assert set(EMOJI) == goal_ids, 'EMOJI mismatch: ' + str(set(EMOJI) ^ goal_ids)
assert set(FORMAL) == goal_ids, 'FORMAL mismatch: ' + str(set(FORMAL) ^ goal_ids)
assert len(set(EMOJI.values())) == len(EMOJI), 'duplicate emoji'
units_used = {n['unit'] for n in nodes}
assert units_used == set(UNITS), 'unit mismatch: ' + str(units_used ^ set(UNITS))
for t in TRAILS:
    for s in t['steps']:
        assert s in ids, f"trail {t['id']}: unknown step {s}"
    assert 'notes' not in t or len(t['notes']) == len(t['steps']), f"trail {t['id']}: one note for each stop"
print('trails:', len(TRAILS))

# every station on this map is a station of an Invention Trail or a sheet of answered questions;
# the page draws no other kind here
assert all(n['sheet']['kind'] in ('trail', 'answers') for n in nodes if n['strand'] == 'S')

# ---- the catalogue of checks, published next to the map -------------------------
# No student data in it. The progress script (tools/progress/Code.gs) reads this
# file to know which goal a trainer belongs to and what each task is called.
cat_goals = [{
    'id': n['id'], 'unit': n['unit'], 'unitName': UNITS[n['unit']]['name'], 'strand': n['strand'],
    'label': n['label'], 'formal': n['formal'], 'row': MASTERY_ROW.get(n['id'], ''),
    'tasks': [{'id': w['id'], 'way': w['way'], 'who': w['who'], 'title': w['title'], **({'url': w['u']} if 'u' in w else {})}
              for w in n['ways']],
} for n in nodes if n['strand'] not in ('S', 'N')]
cat_v = hashlib.sha1(json.dumps(cat_goals, ensure_ascii=False, sort_keys=True).encode('utf-8')).hexdigest()[:10]
# The nodes that are no goals (student stations, Nobel Prizes), by code and name. Nothing is checked on them:
# the script needs them to know every node of the map, for the individual tracks (what a student opened,
# the modules a student put together). They are no part of the catalogue's version: the checks did not change.
cat_others = [{'id': n['id'], 'unit': n['unit'], 'kind': 'station' if n['strand'] == 'S' else 'prize',
               'label': n['label'] if n['strand'] == 'S' else f"Nobel Prize {n['year']}: {n['short']}"}
              for n in nodes if n['strand'] in ('S', 'N')]
catalogue = {'map': MAP_ID, 'page': 'goals-map-15-18.html', 'v': cat_v, 'ways': list(WAYS), 'goals': cat_goals, 'others': cat_others}
(ROOT / 'tasks-15-18.json').write_text(json.dumps(catalogue, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
print('catalogue:', sum(len(g['tasks']) for g in cat_goals), 'tasks on', len(cat_goals), 'goals, version', cat_v)

# ---- where every node sits -------------------------------------------------------
layout = json.loads(LAYOUT.read_text(encoding='utf-8')) if LAYOUT.exists() else {}
assert not (set(layout) & nobel_ids), 'a Nobel Prize has no line in layout.json: its place is its cell on the shelf (SHELVES)'
unplaced = [n['id'] for n in nodes if n['id'] not in layout and n['strand'] != 'N']
if unplaced and not os.environ.get('MAP_LAYOUT_PENDING'):
    raise SystemExit('no position yet for: ' + ', '.join(unplaced) +
                     '\nrun  python3 tools/goals-map-15-18/layout.py  (it places new nodes and leaves the old ones where they are)')
for n in nodes:
    if n['id'] in layout:
        n['x'], n['y'] = layout[n['id']]

def js(obj):
    # JSON that is safe inside a <script> block: student text could contain "</script>"
    return json.dumps(obj, ensure_ascii=False).replace('</', '<\\/')

data = {'units': UNITS, 'nodes': nodes, 'edges': edges, 'trails': TRAILS, 'plates': plates}
cfg = {
    'map': MAP_ID, 'ages': '15–18', 'bridgesOn': BRIDGES_ON_AT_START, 'progressUrl': PROGRESS_URL,
    # Until 21 Dec 2026 this map kept a student's personal link under this name; since then every
    # map keeps its own (meridian-me-<map>). A device that still has the old record is moved over.
    'legacyMe': 'meridian-me',
    'sibling': {'href': 'goals-map-11-14.html', 'long': '🧭 Need the basics? Science Map 11–14', 'short': '🧭 Map 11–14'},
    'counts': {'goals': GOAL_COUNT, 'stations': len(student_ids), 'nobel': len(nobel_ids), 'watch': len(VIDEOS),
               'links': sum(1 for e in edges if e['type'] != 'nobel' and e['s'] not in student_ids and e['t'] not in student_ids)},
    'nobel': {'prefix': NOBEL_PREFIX} if nobel_ids else None,
    # Individual tracks: a signed-in student may keep a trail of the stations they come back to, and put stations
    # together into modules. The page offers it only when the progress script behind the map knows about it.
    'tracks': True,
}
tpl = TEMPLATE.read_text(encoding='utf-8')
app = APP.read_text(encoding='utf-8')
assert '</script' not in app, 'app.js must not contain a closing script tag'
for ph in ('__APP__', '__DATA__', '__CFG__', '__AGES__'):
    assert ph in tpl, ph + ' is missing from the template'
html = tpl.replace('__APP__', app).replace('__DATA__', js(data)).replace('__CFG__', js(cfg)).replace('__AGES__', '15–18')
assert not re.search(r'__[A-Z]+__', html), 'a template placeholder was left unfilled'
open(ROOT / 'goals-map-15-18.html', 'w', encoding='utf-8').write(html)
print('written', ROOT / 'goals-map-15-18.html', ',', len(html), 'bytes')
