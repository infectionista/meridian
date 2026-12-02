#!/usr/bin/env python3
"""Daniel Learning Map: the generator.

A map of what has been covered in the lessons, built on the same principle as the
Science Maps (tools/goals-map) with one difference: the units are not taken from
a table of learning goals. They are formed from the covered material itself.

Every slide of the lesson decks and every screen of the Copy the Code Simulator
became a stop (one idea, one story or one task). The stops were then grouped by
the question they answer, and those groups are the units.

    python3 tools/daniel-learning-map/build.py

writes daniel-learning-map.html into the repo root. Never edit that page by hand.
No third-party packages are needed.
"""
import ast
import html
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent

# ---------------------------------------------------------------------------
# Page identity. To rename the map, change these three and rerun.
# ---------------------------------------------------------------------------
TITLE_LEAD = 'Daniel'            # plain part of the heading
TITLE_HI = 'Learning Map'        # violet part of the heading
SLUG = 'daniel-learning-map'     # file name of the page, without .html

SITE = 'https://meridian-one-jet.vercel.app/'
MAT = SITE + 'materials/'

# Bridges between units are hidden when the page opens, as on the 11-14 map:
# the units are read first. The toolbar button shows them.
BRIDGES_ON_AT_START = False

# The nearest goal on the school's Science Maps is NOT shown (Oksana, 2 Dec 2026):
# this map belongs to one student taught one-on-one, and it has no business
# sending him off to the maps of the Meridian classroom courses. Which goal each
# stop sits nearest to is still recorded in the data below, because it is useful
# for planning; setting this to True puts it back on the page, in the stop panel
# and in the unit cards, with links to those maps.
SHOW_NEAREST_GOALS = False

# The Copy the Code Simulator was started and not finished. Put here the number
# of the last screen reached in class (3..15) and the stops up to it are drawn
# as covered, the rest as still ahead. None = not known: the whole unit is drawn
# with a dashed outline, "in progress".
COPYCODE_REACHED = None


def L(t, u, k):
    """A resource: title, address, kind (slides | trainer | sim | reading)."""
    return {'t': t, 'u': u, 'k': k}


# ---------------------------------------------------------------------------
# Lessons: the covered material, in the order it was taught as far as the decks
# themselves show it (Soho ends with "choose the next case", the review quiz
# looks back at the first five, the simulator opens with "last time you read DNA").
# pdf  = the deck as hosted in materials/ (None: the deck is not on the site)
# ---------------------------------------------------------------------------
LESSONS = {
 'soho':    {'name': 'Epidemic Forensics, Case 1: Soho, London, 1854', 'short': 'Soho 1854',
             'pdf': 'soho-1854-slides.pdf', 'unitword': 'slide'},
 'cosmic':  {'name': 'Cosmic Epidemics: Is It Real?', 'short': 'Cosmic Epidemics',
             'pdf': 'cosmic-epidemics-slides.pdf', 'unitword': 'slide'},
 'rabies':  {'name': 'Rabies 1885: Can a Boy Be Saved?', 'short': 'Rabies 1885',
             'pdf': 'rabies-slides.pdf', 'unitword': 'slide'},
 'malaria': {'name': 'Inner Space: Malaria', 'short': 'Inner Space: Malaria',
             'pdf': 'malaria-slides.pdf', 'unitword': 'slide'},
 'code':    {'name': 'The Code of Life: Who Wrote You?', 'short': 'The Code of Life',
             'pdf': 'dna-slides.pdf', 'unitword': 'slide'},
 'review':  {'name': 'What Has Been Learned: the review quiz', 'short': 'Review quiz',
             'pdf': None, 'unitword': 'slide'},
 'tree':    {'name': 'Tree of Life', 'short': 'Tree of Life',
             'pdf': 'tree-of-life-slides.pdf', 'unitword': 'slide'},
 'reading': {'name': 'What DNA Remembers', 'short': 'What DNA Remembers',
             'pdf': None, 'unitword': 'slide'},
 'copy':    {'name': 'Copy the Code Simulator', 'short': 'Copy the Code Simulator',
             'pdf': None, 'unitword': 'screen', 'page': 'copycode-simulator.html'},
}

# ---------------------------------------------------------------------------
# Units: formed from the stops, not from a goals table.
# name   = the hook the student sees          formal = the plain subject name
# q      = the question every stop in the unit helps to answer
# sum    = what the unit adds up to
# ax, ay = anchor of the cluster on the 1600 x 1000 canvas
# ---------------------------------------------------------------------------
UNITS = {
 1: {'name': 'Catch an invisible killer', 'formal': 'Evidence and investigation',
     'q': 'How do you find a cause you cannot see, and how do you know you are not fooling yourself?',
     'sum': 'A way of working. Map where, who and when. Test a theory exactly where it should break. '
            'Change one thing and compare. Never take a good story for proof.',
     'deep': '#64748B', 'soft': '#EEF2F6', 'ax': 410, 'ay': 190},
 2: {'name': 'How a germ travels', 'formal': 'Germs, their routes and vaccines',
     'q': 'How does a germ get in, where does it go, and where can it be stopped?',
     'sum': 'Every germ has a route. Rabies climbs the nerves. Malaria goes from mosquito to liver to blood. '
            'Salmonella waits for the calm of the gut. Knowing the route shows where to cut it: '
            'drain the water, or vaccinate in time.',
     'deep': '#C2374B', 'soft': '#FDEDEF', 'ax': 235, 'ay': 505},
 3: {'name': 'The recipe book in every cell', 'formal': 'Cells, genes and inheritance',
     'q': 'What is written inside a cell, what happens when one letter changes, and how is it handed on?',
     'sum': 'A cell is a factory run from a book of recipes. One changed letter can break a machine, '
            'or, in the right place, protect you. Recipes are dealt like cards, one from each parent.',
     'deep': '#B05684', 'soft': '#FBEFF5', 'ax': 790, 'ay': 500},
 4: {'name': 'Rewriting life: where is the line?', 'formal': 'Reproductive and gene technology',
     'q': 'What can people already change at the start of a life, and what should they?',
     'sum': 'Four things that get mixed up: where an embryo starts (IVF), whose genes it carries (cloning), '
            'what the genes say (editing) and which batteries power it (mitochondrial donation). '
            'The line that matters: does the change stay in one person, or pass to every generation?',
     'deep': '#E8590C', 'soft': '#FFEFE3', 'ax': 510, 'ay': 815},
 5: {'name': 'One tree for all life', 'formal': 'Classification and the tree of life',
     'q': 'How can a bacterium, a worm and you be put on one family tree?',
     'sum': 'Looks do not work: these organisms share no parts. But every cell carries the same '
            'protein-building machine, and it was built only once. Read its letters, count the differences, '
            'and a tree comes out. A virus has no machine, so it has no place on the tree.',
     'deep': '#5B9E22', 'soft': '#E2FDC7', 'ax': 1140, 'ay': 190},
 6: {'name': 'Reading DNA', 'formal': 'DNA sequencing',
     'q': 'How is a DNA text read, and what can it tell about someone who died centuries ago?',
     'sum': 'Old DNA survives as broken pieces. A machine reads the fragments, the text is put back in order, '
            'and it gives clues such as eye colour and ancestry. Reading one genome once took 13 years; '
            'now millions of pieces are read at once.',
     'deep': '#7733FF', 'soft': '#F1EAFF', 'ax': 1370, 'ay': 505},
 7: {'name': 'Copying DNA', 'formal': 'DNA replication, mutation and PCR',
     'q': 'How does a cell copy six billion letters in hours, and what happens when the copier slips?',
     'sum': 'Every copy is half old, half new. A team of machines unzips, pairs, welds and proofreads. '
            'The rare mistake that escapes is a mutation, mutations tick like a clock, and the same copier '
            'run in a test tube is PCR.',
     'deep': '#2563EB', 'soft': '#E7EFFD', 'ax': 1150, 'ay': 805},
}

# ---------------------------------------------------------------------------
# Trainers and other pages that are already on the site
# ---------------------------------------------------------------------------
T_BT = L('Build a Tree: count differences, build the tree', SITE, 'trainer')
T_FJ = L('What DNA Remembers: the king in the jar, the barcode, the tree', SITE + 'fourjars.html', 'trainer')
T_RTT = L('Read the Tree: three domains, LUCA and where viruses go', SITE + 'readthetree.html', 'trainer')
T_ES = L('Eat the Sun: plant cells, animal cells and their energy', SITE + 'eatsun.html', 'trainer')
T_CC = L('Copy the Code: the copying machine, reaction by reaction', SITE + 'copycode.html', 'trainer')
R_MITO_NEWS = L('Newcastle University: eight babies born after mitochondrial donation',
                'https://www.ncl.ac.uk/press/articles/archive/2025/07/mitochondrialdonationtreatment/', 'reading')
R_MITO_PAPER = L('McFarland et al. 2025, New England Journal of Medicine (free copy)',
                 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7617939', 'reading')
R_OLALDE = L('Olalde et al. 2014: the blood attributed to Louis XVI',
             'https://pmc.ncbi.nlm.nih.gov/articles/PMC3998215', 'reading')

# ---------------------------------------------------------------------------
# Goal names are read from the two Science Map generators, so a "nearest goal"
# carries the name that map shows. While the goals are hidden the names are not
# needed, and a missing generator is then not an error: the codes are still
# checked for their shape.
# ---------------------------------------------------------------------------


def kid_labels(path):
    if not path.exists() and not SHOW_NEAREST_GOALS:
        return {}
    src = path.read_text(encoding='utf-8')
    m = re.search(r'^KID = (\{.*?^\})', src, re.S | re.M)
    return ast.literal_eval(m.group(1))


GOAL_NAMES = {
    '11–14': kid_labels(ROOT / 'tools/goals-map/build.py'),
    '15–18': kid_labels(ROOT / 'tools/goals-map-15-18/build.py'),
}
GOAL_PAGES = {'11–14': SITE + 'goals-map-11-14.html', '15–18': SITE + 'goals-map-15-18.html'}
J, S_ = '11–14', '15–18'     # the two maps a nearest goal can sit on

# ---------------------------------------------------------------------------
# Stops.
# id     = U<unit>.<I|S|M><n>   I = idea, S = story, M = move (a task in the lesson)
# at     = slide (or simulator screen) where it was covered; (first, last) for a run
# goal   = the nearest goal on a Science Map, or None. A note for planning: it is
#          not a claim that the goal has been reached, and it is not on the page
#          unless SHOW_NEAREST_GOALS is on.
# review = number of the review-quiz question that came back to this stop
# ---------------------------------------------------------------------------
nodes = []


def N(id_, emoji, label, formal, lesson, at, text, goal=None, review=None, extra=None):
    unit = int(id_[1:id_.index('.')])
    kind = id_.split('.')[1][0]
    first, last = (at, at) if isinstance(at, int) else at
    les = LESSONS[lesson]
    word = les['unitword']
    where = f'{word} {first}' if first == last else f'{word}s {first}–{last}'
    if lesson == 'copy':
        where = f'screen {first:02d}'
    links = []
    if les.get('pdf'):
        links.append(L(f"{les['short']}: open {where}", f"{MAT}{les['pdf']}#page={first}", 'slides'))
    if lesson == 'copy':
        links.append(L(f'Copy the Code Simulator: open screen {first:02d}',
                       f"{SITE}{les['page']}#world-{first:02d}", 'sim'))
    links += extra or []
    status = 'done'
    if lesson == 'copy':
        status = 'started' if COPYCODE_REACHED is None else ('done' if first <= COPYCODE_REACHED else 'ahead')
    g = None
    if goal:
        gmap, code = goal
        names = GOAL_NAMES[gmap]
        assert re.match(r'^U\d+\.[KAC]\d+$', code), f'{id_}: bad goal code {code}'
        assert not names or code in names, f'{id_}: no goal {code} on the {gmap} map'
        if SHOW_NEAREST_GOALS:
            g = {'map': gmap, 'code': code, 'name': names[code].replace("'", '’'), 'u': GOAL_PAGES[gmap]}
    nodes.append({'id': id_, 'unit': unit, 'kind': kind, 'emoji': emoji, 'label': label, 'formal': formal,
                  'lesson': lesson, 'where': where, 'text': text, 'goal': g, 'review': review,
                  'status': status, 'links': links})


# ---- Unit 1 · Catch an invisible killer ------------------------------------
N('U1.S1', '🕵️', 'The killer nobody saw', 'The Broad Street cholera outbreak, 1854', 'soho', (2, 4),
  'Soho, London, 1854. More than 500 people die in ten days. No weapon, no fingerprints, no witnesses. '
  'The question of the whole case: how do you catch a killer you cannot see?',
  goal=(J, 'U9.K1'))
N('U1.M1', '🗺️', 'One bar per death', 'Reading John Snow’s map', 'soho', (5, 7),
  'John Snow’s map of the outbreak. Each small black bar is one death; each dot marked PUMP is a water pump. '
  'The task: circle the cluster, then mark the pump, the workhouse and the brewery. '
  'The deaths crowd around one pump, in Broad Street.',
  goal=(J, 'U9.K1'), review=2)
N('U1.I1', '🧩', 'Anomaly: your theory’s exam', 'Testing a theory against its exceptions', 'soho', (8, 9),
  'Go where your theory should break. The brewery beside the pump: the men drank beer, not pump water. '
  'The workhouse: it had its own well. The widow who died miles away: she had Broad Street water delivered. '
  'Three cases that looked like exceptions, and each one ended up backing the pump theory.',
  goal=(J, 'U9.K1'), review=1)
N('U1.I2', '💨', 'A whole era had the wrong map', 'Miasma, the bad-air theory', 'soho', 10,
  'What everyone believed at the time: disease comes from bad smells. The word malaria still says it: '
  'mala aria, bad air. A whole era was reading the wrong map.',
  goal=(J, 'U9.K1'))
N('U1.I3', '🚰', 'A good story isn’t proof', 'The pump handle and the fading outbreak', 'soho', 10,
  'The famous ending: the handle is taken off the pump and the deaths stop. '
  'But the outbreak was already fading before that. A good story is not proof.',
  goal=(J, 'U9.K2'))
N('U1.I4', '🔎', 'Where? Who? When?', 'Place, person, time', 'soho', 11,
  'The detective’s three questions, no microscope needed: where, who, when. '
  'And the rule that goes with them: don’t ask what your map says, ask how it could fool you.',
  goal=(J, 'U9.A3'))
N('U1.I5', '🐭', 'The mice never went to space', 'A fair test and the half-sick dose', 'cosmic', 4,
  'How to test whether space germs are meaner. The same bacteria are grown in space and on the ground, '
  'and both are brought back. Mice on Earth get 1, 10, 100 or 1,000 germs and are watched for 30 days. '
  'The measure is the dose that makes half the group sick: the lower it is, the scarier the germ. '
  'The mice never went to space. Only the bacteria did.',
  goal=(J, 'U9.A1'), review=5)
N('U1.I6', '🧪', 'Not space magic', 'Finding the cause: the surroundings', 'cosmic', 3,
  'Is it space itself? Two checks say no. Copy the calm, still liquid on Earth, and the bacteria change '
  'in the same way. Add phosphate ions to the liquid, and the effect is blocked. '
  'The trigger is the environment, not space magic.',
  goal=(J, 'U9.K2'))

# ---- Unit 2 · How a germ travels -------------------------------------------
N('U2.I1', '🧠', 'The slow climb to the brain', 'How rabies travels in the body', 'rabies', 2,
  'Rabies does not use the blood. It crawls up the nerves from the bite to the brain, and that takes weeks '
  'to months: the head start. A bite near the head means a shorter trip and less time. Once the virus '
  'reaches the brain, the disease is almost always deadly. That is why a vaccine can still work after the bite.',
  goal=(J, 'U4.A3'), review=7)
N('U2.I2', '🐇', 'Weaken the monster first', 'How Pasteur made the rabies vaccine', 'rabies', 3,
  'How Pasteur built the vaccine. Step 1: grow the virus in rabbits, so it becomes predictable. '
  'Step 2: dry a piece of spinal cord in a flask. The longer it dries, the weaker the virus. '
  'Step 3: vaccinate about 50 dogs, then expose them to rabies. They did not get sick. '
  'Weaken the monster first, then show it to the body.',
  goal=(J, 'U4.K2'))
N('U2.S1', '💉', 'The boy with 14 bites', 'Joseph Meister, 6 July 1885', 'rabies', 4,
  '6 July 1885. Joseph Meister, nine years old, had been bitten 14 times two days earlier. '
  'He got a series of shots over ten days, each stronger than the last, starting with cord dried for 15 days. '
  'Pasteur was not a doctor and could not inject, so Dr Grancher gave the shots. Roux thought it too risky '
  'and refused. The boy never got rabies.',
  goal=(J, 'U4.K2'))
N('U2.S2', '📰', 'Two boys = a method', 'Jean-Baptiste Jupille and the Institut Pasteur', 'rabies', 5,
  'October 1885. Jean-Baptiste Jupille, 15, is badly bitten while saving his friends, gets the same treatment '
  'and lives. Pasteur had kept the first case quiet; this one he told the world. Bitten people came from '
  'everywhere, and the Institut Pasteur opened in 1888. One boy is an experiment. Two boys are a method.',
  goal=(J, 'U9.K2'))
N('U2.I3', '🛡️', 'The shields every kid gets', 'Childhood vaccines', 'rabies', 6,
  'The vaccines every child now gets: measles (MMR), polio, DTaP (diphtheria, tetanus, whooping cough), Hib, '
  'pneumococcus, hepatitis B, chickenpox, and HPV for teenagers, which blocks a cancer later in life. '
  'Vaccines account for 40% of the drop in baby deaths over 50 years. Smallpox is gone. Polio is almost gone.',
  goal=(J, 'U4.K2'))
N('U2.I4', '🦟', 'The mosquito’s four lives', 'The Anopheles life cycle', 'malaria', 2,
  'Egg, larva, pupa, adult. Three of the four lives are spent in still water: no water, no mosquitoes. '
  'Only the female bites, because she needs blood to make eggs. The parasite needs 10 to 18 days inside her '
  'before she can infect anyone. Worked out by Ronald Ross in India in 1897 and by Grassi’s team in Italy in 1898.',
  goal=(J, 'U3.K1'))
N('U2.I5', '🩸', 'Four stages inside you', 'The malaria parasite in the body', 'malaria', (3, 6),
  'The malaria parasite’s trip through the body. Stage 1: injected with the mosquito’s bite. '
  'Stage 2: the factory, where it multiplies in the liver. Stage 3: the red raft, where it moves into '
  'red blood cells and feeds. Stage 4: the burst, when the cell breaks open and releases a new wave of parasites.',
  goal=(J, 'U4.A3'))
N('U2.I6', '🛰️', 'Salmonella’s space switch', 'Salmonella virulence in microgravity', 'cosmic', (2, 3),
  'Salmonella grown in orbit came back about three times more deadly to mice. On Earth, gravity keeps the liquid '
  'around a bacterium moving. In space the liquid is calm and still, and to the bacterium that feels like the gut. '
  'A switch called Hfq flips, and the genes that make the germ dangerous turn on.',
  goal=(S_, 'U7.K1'), review=4)
N('U2.I7', '🧫', 'Stowaway microbes', 'Microbes and biofilm on space stations', 'cosmic', (5, 6),
  'On the Mir station (1986–2001) the moulds Penicillium and Aspergillus and the bacterium Bacillus ate a '
  'window seal, cables and a communications unit. In the water system of the ISS live Ralstonia, Burkholderia '
  'and Cupriavidus. They build biofilm: a city of microbes in slime, hard to clean, able to eat into metal. '
  'It is not life from space. Inside a station there is air, warmth and water, so microbes thrive just as on Earth.',
  goal=(S_, 'U7.K1'), review=6)

# ---- Unit 3 · The recipe book in every cell --------------------------------
N('U3.I1', '🏭', 'One cell = one factory', 'The parts of a cell', 'code', 2,
  'A cell as a factory. The membrane is the fence with security gates: it decides who gets in. '
  'The nucleus is where the blueprints live and never leave. Mitochondria are the power plants, and they keep '
  'their own small set of blueprints. Ribosomes print the proteins. The lysosome recycles. '
  'The DNA from one cell, stretched out, is 2 metres long, and almost every cell carries the whole blueprint.',
  goal=(J, 'U1.K1'), review=9)
N('U3.I2', '🌱', 'Plant cell vs animal cell', 'Plant and animal cells compared', 'code', 3,
  'A plant cell has a cell wall (a stiff box), chloroplasts (solar panels) and one big vacuole (a water tank). '
  'An animal cell has no wall and no chloroplasts, so it eats instead, and only tiny vacuoles. '
  'Both have a nucleus, mitochondria, a membrane and cytoplasm. Plants build their own food. Animals go and get it.',
  goal=(J, 'U1.K1'), extra=[T_ES])
N('U3.I3', '📖', 'A gene = one recipe', 'Genome, gene, DNA, protein', 'code', 4,
  'The genome is the entire cookbook: about 20,000 recipes. A gene is a single recipe. DNA is the alphabet '
  'it is written in, and it has just four letters. A protein is the machine the recipe builds. '
  'A typo in the recipe can mean a broken machine, and a broken machine can mean disease. '
  'Most typos do nothing. Some break a machine.',
  goal=(J, 'U2.K1'))
N('U3.I4', '🌙', 'Why it sickles', 'Sickle haemoglobin and malaria', 'malaria', 7,
  'A normal red blood cell next to a sickle one. When the malaria parasite burns the oxygen inside a cell '
  'with sickle haemoglobin (HbS), the haemoglobin forms stiff rods and the cell bends into a sickle. '
  'The parasite is stuck and cannot grow, its sticky anchors break so it cannot hide, and the spleen filter '
  'traps and destroys the cell. Result: up to 90% less severe malaria. One sickle gene is a malaria shield.',
  goal=(J, 'U2.K2'))
N('U3.I5', '⚖️', 'The gene that won’t die', 'Why the sickle gene stays common', 'malaria', 8,
  'Why doesn’t a harmful gene disappear? With no sickle gene, malaria wins. With one, a person is shielded '
  'and healthy. With two, the person has sickle cell disease. So where malaria lives, the gene stays common. '
  'Same gene: one copy shields you, two copies make you sick.',
  goal=(J, 'U2.K2'), review=3)
N('U3.I6', '🃏', 'Two cards, one shows', 'Dominant and recessive', 'code', 9,
  'Mendel’s rule as a card game. You get one card from each parent. One loud card is enough to show; '
  'a quiet card shows only when you hold two. So a card can hide for a whole generation and still be dealt: '
  'two purple-flowered parents can have a white-flowered child, about one time in four.',
  goal=(J, 'U2.K3'))
N('U3.S1', '🫛', '28,000 pea plants', 'Gregor Mendel and his three rules', 'code', 10,
  'Gregor Mendel, a monk, worked in a monastery garden in Brno from 1856 to 1863. He pollinated about '
  '28,000 pea plants by hand, counted the results and published in 1866. His three rules: pure parents matter; '
  'the hidden trait returns in the next generation, three to one; and different traits, such as flower colour '
  'and seed shape, are dealt separately. Nobody noticed for 34 years.',
  goal=(J, 'U2.K3'))

# ---- Unit 4 · Rewriting life: where is the line? ----------------------------
N('U4.I1', '❓', 'Where? Whose? What?', 'IVF, cloning and gene editing', 'code', 5,
  'Three things people always mix up. IVF changes WHERE a new life starts: egg and sperm meet in a dish, '
  'and the genes are not changed. Cloning changes WHOSE genes it carries: the nucleus of a body cell goes into '
  'an empty egg, and the genes are copied, not changed. Gene editing changes WHAT the genes say: molecular '
  'scissors with a small GPS find one address in the DNA and cut there. The genes are rewritten.',
  goal=(S_, 'U3.K4'), review=8)
N('U4.S1', '📅', 'It already happened', '1978, 1996, 2018, 2023', 'code', 6,
  'Four stops on a timeline. 1978: the first baby conceived in a dish; more than 12 million IVF children since. '
  '1996: the copied lamb, cloned from an adult cell after 277 tries. 2018: embryos were edited in secret; '
  'the rules were broken and the work was condemned. 2023: the first approved CRISPR medicine, for sickle cell '
  'disease. Same tool, very different choices.',
  goal=(S_, 'U3.K4'))
N('U4.I2', '🚧', 'Where’s the line?', 'Somatic and germline editing', 'code', 7,
  'Somatic editing fixes one person: blood stem cells are taken out, edited and put back. The change is not '
  'passed on, and this is allowed in medicine today. Germline editing changes an embryo, and with it every '
  'future descendant: passed on forever, and banned in most countries. '
  'The question on the slide: who asks permission from people not born yet?',
  goal=(S_, 'U3.K4'))
N('U4.M1', '✋', 'Hands up: is this OK?', 'Four cases, one vote each', 'code', 8,
  'A vote on four cases. Edit a 14-year-old’s blood stem cells to treat sickle cell disease. '
  'Edit an embryo to remove a gene that kills children before the age of five. Edit an embryo to protect it '
  'from HIV (the 2018 case). Edit an embryo so the child grows taller. Then the real question: '
  'where did this room draw the line?',
  goal=(S_, 'U3.A3'))
N('U4.I3', '🔋', 'Swap the batteries', 'Mitochondrial donation', 'review', 10,
  'A fourth option next to where, whose and what. Mitochondrial donation changes the batteries. '
  'Same book, new power supply: the text of the recipes is not rewritten.',
  goal=(S_, 'U3.K4'))
N('U4.S2', '🏥', 'The battery clinic', 'Newcastle Fertility Centre', 'review', (11, 13),
  'Newcastle, UK. The problem: faulty batteries (mitochondria) passed down from the mother. What it causes: '
  'the organs that need the most energy fail. What the clinic does: swap the batteries and keep the book. '
  'Legal in the UK since 2015. Eight babies have been born, none showing signs of the disease; '
  'the results were published in 2025 in the New England Journal of Medicine.',
  goal=(S_, 'U3.A3'), extra=[R_MITO_NEWS, R_MITO_PAPER])

# ---- Unit 5 · One tree for all life ----------------------------------------
N('U5.M1', '🫙', 'Four mystery organisms', 'A bacterium, a virus and two parasites', 'tree', (1, 7),
  'Four jars, four mystery organisms. First question: which ones are alive? '
  'Opened one by one, they turn out to be a bacterium, a virus and two parasites.',
  goal=(J, 'U4.K4'))
N('U5.I1', '🧰', 'Parasite: a job, not a family', 'Way of life is not relationship', 'tree', 8,
  'Two of the four are parasites: the malaria parasite, a single cell, and the tapeworm, an animal that can '
  'grow metres long. They do the same job, living off a host, and they are not relatives. '
  'Parasite is a job, not a family.',
  goal=(J, 'U6.K1'))
N('U5.I2', '⚙️', 'Every cell, the same machine', 'The ribosome', 'tree', (9, 10),
  'The four share no parts, so there is nothing to measure on the outside. But inside every living cell, '
  'whether bacterium, parasite, plant or animal, sits the same machine: the ribosome, the one that builds proteins.',
  goal=(J, 'U6.K2'))
N('U5.I3', '🌳', 'Built only once: LUCA', 'The last universal common ancestor', 'tree', (11, 12),
  'Wings were invented many times: bird, bat, insect. Separate inventions never come out identical. '
  'The machine is the same everywhere, so it was built only once. That means every living thing shares '
  'one ancestor, LUCA.',
  goal=(J, 'U6.K2'), extra=[T_RTT])
N('U5.S1', '🔍', 'Read the machine', 'Carl Woese, 1977', 'tree', 13,
  'Carl Woese, 1977: stop looking at bodies, read the machine. He compared the letters of the machine’s code '
  'from one organism to the next and drew the tree from the differences.',
  goal=(J, 'U6.K2'), extra=[T_FJ])
N('U5.I4', '🚫', 'No machine, no place', 'Why viruses sit outside the tree', 'tree', 14,
  'A virus has no machine of its own, so there is nothing to read and nothing to compare. '
  'No machine, no place on the tree.',
  goal=(J, 'U6.K2'), extra=[T_RTT])
N('U5.M2', '🔢', 'Count the differences', 'Building a tree from sequence differences', 'tree', (15, 16),
  'Build a tree in seven minutes, no software. Four organisms, twenty letters each: the cholera bacterium, '
  'a seawater cousin, a gut bacterium and the malaria parasite. Count the differences for all six pairs: '
  '2, 6, 6, 12, 12, 12. The smallest number marks the closest pair (1 and 2). The one that is far from '
  'everybody is the odd one out (4). The tree: ((1, 2), 3), 4.',
  goal=(S_, 'U6.A2'), extra=[T_BT, T_FJ])
N('U5.I5', '🪱', 'Your cousin the tapeworm', 'Where you sit on the tree', 'tree', 17,
  'A tapeworm is a closer relative of yours than cholera is of malaria. You and the tapeworm are both animals. '
  'Cholera is a bacterium, and the malaria parasite is a cell with a nucleus: they sit on different main '
  'branches of the tree.',
  goal=(J, 'U6.K2'), extra=[T_FJ])

# ---- Unit 6 · Reading DNA ----------------------------------------------------
N('U6.S1', '🏺', 'The blood in the gourd', 'Paris, 1793: the handkerchief', 'reading', (1, 2),
  'Paris, 1793. At the execution of King Louis XVI a witness dips a handkerchief in the blood. '
  'It is kept in a decorated gourd, sealed in 1793; scientists first took DNA from it in 2010. '
  'Can DNA say whose blood it is?',
  extra=[T_FJ])
N('U6.I1', '🔴', 'Red cells: no DNA', 'Which blood cells carry DNA', 'reading', 3,
  'What was inside the dried blood. Red blood cells carry no DNA: they have no nucleus. '
  'The DNA comes from the white cells.',
  goal=(J, 'U1.K2'))
N('U6.I2', '🧤', 'Broken pieces, stray DNA', 'Extracting old DNA', 'reading', 4,
  'Extraction. After two hundred years the DNA comes out as short broken pieces. Mixed in with it is '
  'contamination: DNA from everything and everyone that has touched the sample since.',
  goal=(J, 'U2.A3'))
N('U6.I3', '🖨️', 'Fragments in, letters out', 'Sequencing and assembly', 'reading', (5, 6),
  'Sequencing: fragments go in, letters come out. Then the pieces have to be put back in the right order. '
  'Every stretch is read several times over, so the overlaps show where each piece belongs and mistakes '
  'can be spotted.',
  goal=(S_, 'U3.K3'))
N('U6.I4', '👁️', 'What the letters said', 'Traits and ancestry from a genome', 'reading', 7,
  'What the finished text can tell about a person nobody alive has seen: eye colour, height, '
  'where the family came from, and the father’s line.',
  goal=(J, 'U2.K1'))
N('U6.S2', '🖼️', 'Photofit vs portrait', 'The result: no match', 'reading', 8,
  'The verdict. The genome works like a photofit, and held next to the king’s portrait it did not match. '
  'It pointed to brown eyes; the king’s were blue. The famous relic most likely does not hold the king’s blood.',
  goal=(J, 'U9.A3'), extra=[R_OLALDE])
N('U6.S3', '⏱️', 'From 13 years to millions', 'From 1977 to modern sequencers', 'reading', (9, 11),
  '1977: DNA is read by hand, one letter at a time. Reading one human genome, 3 billion letters, took 13 years. '
  'Today machines read millions of pieces at once, and the cost has fallen off a cliff.',
  goal=(S_, 'U3.K3'))
N('U6.I5', '🗝️', 'What reading unlocked', 'What sequencing is used for', 'reading', 12,
  'Four doors that cheap, fast reading opened: ancient DNA, tracking outbreaks, '
  'the microbes that live in and on you, and cancer.')
N('U6.I6', '✍️', 'Reading it, writing it', 'From reading to writing', 'reading', (13, 14),
  'Reading DNA and writing DNA use the same four letters. The lesson ends at an arcade with three machines: '
  'Sequence It, Copy the Code, Build a Tree.')

# ---- Unit 7 · Copying DNA (the simulator, in progress) -----------------------
N('U7.I1', '🥚', 'You were one cell', 'Why cells copy their DNA', 'copy', 3,
  'You began as a single cell. An adult body has about 30 trillion. Before every split a cell copies its whole '
  'DNA book, 6 billion letters, in about 8 hours. Reading that book for the first time took people 13 years.',
  goal=(S_, 'U3.K2'))
N('U7.I2', '🎭', 'Three suspects', 'Three models of DNA copying', 'copy', 4,
  '1953: DNA is two paired strands, and the shape hints at how it copies. Nobody had proof. Three ideas were '
  'on the table. Keep the original: the old double strand stays whole. Half and half: each old strand gets '
  'a new partner. Patchwork: every strand ends up a mix of old and new pieces.',
  goal=(J, 'U9.K1'))
N('U7.S1', '🌀', 'Pasadena, 1958', 'The Meselson–Stahl experiment', 'copy', 5,
  'Caltech, 1958. Matthew Meselson and Franklin Stahl fed bacteria heavy nitrogen, then switched them to '
  'normal food. After each generation they spun the DNA in a centrifuge. Heavy DNA settles lower than light DNA, '
  'so the height of a band shows what the DNA is made of.',
  goal=(S_, 'U3.K2'))
N('U7.I3', '🧬', 'Half old, half new', 'Semi-conservative replication', 'copy', 6,
  'Generation 1: one band, exactly in the middle. Generation 2: two bands, middle and light. '
  'Only “half and half” predicts both. Every DNA double helix is one old strand plus one new strand.',
  goal=(S_, 'U3.K2'))
N('U7.I4', '🤐', 'Unzip', 'Helicase', 'copy', 7,
  'Copying starts by opening the ladder. Helicase, a wedge-shaped motor, forces the two strands apart and '
  'burns ATP to keep moving. The rungs are weak hydrogen bonds: two between A and T, three between G and C.',
  goal=(S_, 'U3.K2'))
N('U7.I5', '🔗', 'Pair', 'Base pairing', 'copy', 8,
  'Each open strand is a template. Only the right partner fits: A with T, G with C. '
  'So one strand holds everything needed to rebuild the other.',
  goal=(S_, 'U3.A1'), extra=[T_FJ])
N('U7.I6', '🔥', 'Weld', 'DNA polymerase and ligase', 'copy', 9,
  'DNA polymerase welds each letter into the new strand with a strong bond. It can build in one direction only, '
  'so one new strand is made in pieces, and ligase stitches them together. One fork copies about 50 letters '
  'a second in a human cell, which is why thousands of forks work at once.',
  goal=(S_, 'U3.K2'))
N('U7.I7', '✅', 'Proofread', 'Proofreading and repair', 'copy', 10,
  'The welder checks every letter it has just added. If the pair sits crooked, it backs up one step, cuts the '
  'wrong letter out and tries again. After proofreading and a second repair crew, fewer than 1 letter '
  'in a billion is wrong.',
  goal=(S_, 'U3.K2'))
N('U7.I8', '🐞', 'The typo that got away', 'Mutation', 'copy', 11,
  'A few mistakes slip past every check. At the next round of copying the wrong letter gets a matching partner, '
  'and nothing looks wrong any more. That is a mutation. Each baby carries about 70 that neither parent has. '
  'Most have no visible effect.',
  goal=(J, 'U2.K2'))
N('U7.I9', '⏰', 'Typos tick like a clock', 'The molecular clock', 'copy', 12,
  'Two groups split and stop mixing. Each collects its own typos, generation after generation. '
  'Count the differences today and you can estimate how long ago they split. '
  'Human and chimpanzee DNA differ at about 1 letter in 100.',
  goal=(S_, 'U6.A2'), extra=[T_BT])
N('U7.I10', '♨️', 'Copier in a tube', 'PCR', 'copy', 13,
  'PCR is the cell’s copier run in a test tube, the idea of the chemist Kary Mullis in the 1980s. '
  'Heat separates the strands. Cooling lets short starter pieces find the stretch you want. '
  'A heat-proof polymerase copies it. Every round doubles the copies: 30 rounds give about a billion.',
  goal=(S_, 'U3.K3'))
N('U7.I11', '🚪', 'What the copier unlocked', 'What PCR is used for', 'copy', 14,
  'What a billion copies made possible: virus tests such as the COVID-19 PCR test, DNA fingerprints from a '
  'tiny trace, checking one gene for a harmful change, and the first tests on the king’s 1793 handkerchief.',
  goal=(S_, 'U3.K3'))
N('U7.M1', '🎯', 'Exit quiz: six questions', 'The simulator’s exit quiz', 'copy', 15,
  'The way out of the simulator: six questions, on the verdict, pairing, the unzipping motor, proofreading, '
  'the clock and PCR. After each answer the quiz shows the screen it comes from.',
  extra=[T_CC])


# ---------------------------------------------------------------------------
# Links. 'unit' = solid, inside a unit: how one stop leads to the next.
#        'cross' = dashed bridge between units: the same idea, germ or person
#                  turning up in another lesson.
# ---------------------------------------------------------------------------
def E(s, t, type_, reason, links=None):
    return {'s': s, 't': t, 'type': type_, 'reason': reason, 'links': links or []}


edges = [
 # U1
 E('U1.S1', 'U1.M1', 'unit', 'No weapon and no witness, so every death goes on a map.'),
 E('U1.M1', 'U1.I1', 'unit', 'The cluster points at one pump. Now check the places where that should fail.'),
 E('U1.S1', 'U1.I2', 'unit', 'Why nobody could catch it: everyone was chasing a smell.'),
 E('U1.I1', 'U1.I3', 'unit', 'The pump theory passed its exam. Its famous ending still proves nothing.'),
 E('U1.I3', 'U1.I4', 'unit', 'So the habit is to ask how your own evidence could fool you.'),
 E('U1.I4', 'U1.I5', 'unit', 'The same habit, used on a claim from orbit: what exactly was tested?'),
 E('U1.I5', 'U1.I6', 'unit', 'The mice showed a real difference. The next test finds what causes it.'),
 # U2
 E('U2.I1', 'U2.I2', 'unit', 'Weeks of warning are enough time for a vaccine, if the virus is weakened first.'),
 E('U2.I2', 'U2.S1', 'unit', 'It worked on dogs. Then a boy with 14 bites arrived.'),
 E('U2.S1', 'U2.S2', 'unit', 'One saved boy could be luck. The second made it a method.'),
 E('U2.S2', 'U2.I3', 'unit', 'From two boys in 1885 to the shields every child gets today.'),
 E('U2.I4', 'U2.I5', 'unit', 'Her bite is how the parasite gets in. Then its four stages begin.'),
 E('U2.I1', 'U2.I5', 'unit', 'Two routes into the body: along the nerves, or through the liver and the blood.'),
 E('U2.I5', 'U2.I6', 'unit', 'Germs sense where they are. For Salmonella, calm liquid means: you have reached the gut.'),
 E('U2.I6', 'U2.I7', 'unit', 'In orbit microbes do more than change their behaviour. Some move in.'),
 # U3
 E('U3.I1', 'U3.I2', 'unit', 'One factory plan, two builds: one makes its own food, one goes and gets it.'),
 E('U3.I1', 'U3.I3', 'unit', 'The nucleus keeps the blueprints. Open one, and it is a recipe.'),
 E('U3.I3', 'U3.I4', 'unit', 'One typo in one recipe, and the haemoglobin machine comes out stiff.'),
 E('U3.I4', 'U3.I5', 'unit', 'A typo that harms and protects. Does it disappear or stay?'),
 E('U3.I5', 'U3.I6', 'unit', 'Zero, one or two copies: Mendel’s cards explain the counting.'),
 E('U3.I6', 'U3.S1', 'unit', 'The rule came from one monk, one garden and a great deal of counting.'),
 # U4
 E('U4.I1', 'U4.S1', 'unit', 'Three ideas that sound like science fiction. All three have already been done.'),
 E('U4.S1', 'U4.I2', 'unit', '2018 and 2023 used the same scissors. What made one a scandal and the other a medicine?'),
 E('U4.I2', 'U4.M1', 'unit', 'Now you draw the line: four cases, one vote each.'),
 E('U4.I1', 'U4.I3', 'unit', 'Where, whose, what, and a fourth answer: the batteries.'),
 E('U4.I3', 'U4.S2', 'unit', 'Not a thought experiment: a clinic in Newcastle does it.'),
 E('U4.I2', 'U4.I3', 'unit', 'A new case for the line: the book is not rewritten, but the batteries are swapped in the very first cell.'),
 # U5
 E('U5.M1', 'U5.I1', 'unit', 'Two of the four jars hold parasites, and they look nothing alike.'),
 E('U5.M1', 'U5.I2', 'unit', 'Four organisms with no parts in common. So what can you compare?'),
 E('U5.I2', 'U5.I3', 'unit', 'The same machine everywhere means it was built once and inherited.'),
 E('U5.I2', 'U5.I4', 'unit', 'The virus jar holds no machine at all.'),
 E('U5.I3', 'U5.S1', 'unit', 'If every cell inherited it, compare it. That was Woese’s move in 1977.'),
 E('U5.S1', 'U5.M2', 'unit', 'Now read it yourself: twenty letters each, and count.'),
 E('U5.M2', 'U5.I5', 'unit', 'The count puts the malaria parasite far from the bacteria, on your side of the tree.'),
 E('U5.I1', 'U5.I5', 'unit', 'Job or family? The tapeworm does a parasite’s job, and it is family.'),
 # U6
 E('U6.S1', 'U6.I1', 'unit', 'A handkerchief dipped in blood. Which blood cells still hold any DNA?'),
 E('U6.I1', 'U6.I2', 'unit', 'The DNA is there, but it is two centuries old: in pieces, and mixed with other DNA.'),
 E('U6.I2', 'U6.I3', 'unit', 'Broken pieces go into the sequencer. Letters come out.'),
 E('U6.I3', 'U6.I4', 'unit', 'Once the text is back in order, it can be read for clues.'),
 E('U6.I4', 'U6.S2', 'unit', 'Put the clues together as a photofit and hold it next to the portrait.'),
 E('U6.I3', 'U6.S3', 'unit', 'Reading used to be handwork. Then it became a machine’s job.'),
 E('U6.S3', 'U6.I5', 'unit', 'Cheap, fast reading opened four doors.'),
 E('U6.I5', 'U6.I6', 'unit', 'After reading comes writing, with the same four letters.'),
 # U7
 E('U7.I1', 'U7.I2', 'unit', 'Every split needs a copy. In 1953 nobody knew how the copy is made.'),
 E('U7.I2', 'U7.S1', 'unit', 'Three ideas, three different predictions. One experiment to tell them apart.'),
 E('U7.S1', 'U7.I3', 'unit', 'The bands gave the verdict.'),
 E('U7.I3', 'U7.I4', 'unit', 'Half old, half new means the two strands have to come apart first.'),
 E('U7.I4', 'U7.I5', 'unit', 'Each open strand is a template for its partner.'),
 E('U7.I5', 'U7.I6', 'unit', 'Pairing only holds a letter in place. Welding makes it stay.'),
 E('U7.I6', 'U7.I7', 'unit', 'The welder checks its own work, letter by letter.'),
 E('U7.I7', 'U7.I8', 'unit', 'Almost every mistake is caught. A few are not.'),
 E('U7.I8', 'U7.I9', 'unit', 'Missed typos pile up with time, so they can be counted like ticks.'),
 E('U7.I6', 'U7.I10', 'unit', 'Take the welder out of the cell and run it in a tube.'),
 E('U7.I10', 'U7.I11', 'unit', 'A billion copies from one piece: what that made possible.'),
 E('U7.I11', 'U7.M1', 'unit', 'Four worlds done. Six questions at the exit.'),

 # bridges
 E('U1.S1', 'U5.M1', 'cross', 'The Soho killer sits in the first jar: the cholera bacterium.'),
 E('U1.I2', 'U2.I4', 'cross', '“Mala aria” means bad air. In 1897 Ronald Ross found the real carrier: a mosquito.'),
 E('U1.I3', 'U2.S2', 'cross', 'One saved boy makes a good story. It took a second before anyone could call it a method.'),
 E('U1.I5', 'U2.I2', 'cross', 'Animals first, and a comparison: Pasteur’s 50 dogs, and the mice that got the space germs.'),
 E('U1.I6', 'U2.I6', 'cross', 'What the tests found, and the switch behind it.'),
 E('U1.I3', 'U6.S2', 'cross', 'A relic with a wonderful story. The DNA said: no match.'),
 E('U1.I4', 'U6.I5', 'cross', 'Tracking outbreaks today asks the same three questions, with DNA letters as the clues.'),
 E('U1.I1', 'U7.I2', 'cross', 'The same move again: find the place where each theory should fail.'),
 E('U2.I5', 'U3.I4', 'cross', 'Stage 3, the red raft, is exactly where a sickle cell traps the parasite.'),
 E('U2.I5', 'U5.M2', 'cross', 'The malaria parasite is organism 4 in your tree: twelve letters from every bacterium.'),
 E('U2.I1', 'U5.I4', 'cross', 'Rabies is a virus: no machine of its own, so no place on the tree.'),
 E('U2.I6', 'U3.I3', 'cross', 'Same recipe book, different recipes switched on: the surroundings decide which genes a microbe uses.'),
 E('U3.I5', 'U4.S1', 'cross', '2023: the first approved gene-editing medicine treats sickle cell disease.'),
 E('U3.I4', 'U4.M1', 'cross', 'Vote 1 is about this very gene: editing a 14-year-old’s blood stem cells to treat sickle cell disease.'),
 E('U3.I1', 'U4.I3', 'cross', 'Mitochondria keep their own small blueprints. That is why swapping them changes the batteries and not the book.'),
 E('U3.I1', 'U5.I2', 'cross', 'The ribosome, the factory’s protein printer, is the machine every cell shares.'),
 E('U3.I1', 'U6.I1', 'cross', 'Almost every cell carries the whole blueprint. Red blood cells are the “almost”.'),
 E('U3.I3', 'U6.I3', 'cross', 'An alphabet of four letters, and a machine that reads it.'),
 E('U3.I3', 'U7.I8', 'cross', 'Where typos come from: a copying mistake that slipped past every check.'),
 E('U4.I1', 'U6.I6', 'cross', 'Writing DNA is what gene editing does: it changes WHAT.'),
 E('U4.I3', 'U7.I4', 'cross', 'Helicase runs on ATP. Most of it is made in the mitochondria, the batteries the clinic swaps.'),
 E('U5.S1', 'U6.S3', 'cross', 'Both stories start in 1977: Woese reads the machine, and DNA is first read letter by letter.'),
 E('U5.M2', 'U7.I9', 'cross', 'Why counting differences works: typos pile up with time.'),
 E('U6.I6', 'U7.I1', 'cross', 'You have read DNA. Next: how a cell copies it.'),
 E('U6.I1', 'U7.I1', 'cross', 'Thirty trillion cells with one book each, except the red cells, which threw theirs away.'),
 E('U6.S1', 'U7.I11', 'cross', 'The first tests on the king’s handkerchief copied small pieces of its DNA by PCR.'),
]

# ---------------------------------------------------------------------------
# Trails: one story followed across several units
# ---------------------------------------------------------------------------
TRAILS = [
 {'id': 'review', 'name': '🧩 The review quiz',
  'desc': 'The nine questions of the review quiz in order, then the new case it ended with',
  'steps': ['U1.I1', 'U1.M1', 'U3.I5', 'U2.I6', 'U1.I5', 'U2.I7', 'U2.I1', 'U4.I1', 'U3.I1', 'U4.I3', 'U4.S2']},
 {'id': 'sickle', 'name': '🩸 The sickle-cell thread',
  'desc': 'One changed letter, followed through four lessons',
  'steps': ['U3.I3', 'U3.I4', 'U3.I5', 'U4.S1', 'U4.I2', 'U4.M1', 'U7.I8']},
 {'id': 'detective', 'name': '🕵️ The detective thread',
  'desc': 'Every time a theory was put on trial',
  'steps': ['U1.S1', 'U1.M1', 'U1.I1', 'U1.I3', 'U1.I5', 'U1.I6', 'U2.S2', 'U6.S2', 'U7.I2', 'U7.I3']},
 {'id': 'dna', 'name': '🧬 The DNA road',
  'desc': 'Read it, compare it, copy it',
  'steps': ['U3.I3', 'U6.I1', 'U6.I3', 'U6.I4', 'U5.M2', 'U7.I9', 'U7.I5', 'U7.I10', 'U7.I11']},
 {'id': 'germs', 'name': '🦠 Four germs, one tree',
  'desc': 'Meet each germ in its own lesson, then find it on the tree',
  'steps': ['U1.S1', 'U2.I1', 'U2.I5', 'U2.I6', 'U5.M1', 'U5.I4', 'U5.M2', 'U5.I5']},
]

# ---------------------------------------------------------------------------
# Validation
# ---------------------------------------------------------------------------
ids = [n['id'] for n in nodes]
assert len(ids) == len(set(ids)), 'duplicate stop id'
idset = set(ids)
by_id = {n['id']: n for n in nodes}
for n in nodes:
    assert re.match(r'^U[1-7]\.[ISM]\d+$', n['id']), 'bad id ' + n['id']
    assert n['unit'] in UNITS and n['lesson'] in LESSONS
    assert len(n['label']) <= 30, f"label too long ({len(n['label'])}): {n['label']}"
    assert n['text'].strip() and n['formal'].strip()
labels = [n['label'] for n in nodes]
assert len(labels) == len(set(labels)), 'two stops share a label'
emojis = Counter(n['emoji'] for n in nodes)
assert max(emojis.values()) == 1, 'emoji used twice: ' + str([e for e, c in emojis.items() if c > 1])

pairs = set()
for e in edges:
    assert e['s'] in idset, 'unknown source ' + e['s']
    assert e['t'] in idset, 'unknown target ' + e['t']
    assert e['s'] != e['t']
    key = tuple(sorted([e['s'], e['t']]))
    assert key not in pairs, 'duplicate link ' + str(key)
    pairs.add(key)
    same = by_id[e['s']]['unit'] == by_id[e['t']]['unit']
    assert (e['type'] == 'unit') == same, f"{e['s']} → {e['t']}: a solid link must stay inside a unit, a bridge must leave it"

# every unit holds together through its own solid links
for u in UNITS:
    members = [n['id'] for n in nodes if n['unit'] == u]
    adj = defaultdict(set)
    for e in edges:
        if e['type'] == 'unit' and by_id[e['s']]['unit'] == u:
            adj[e['s']].add(e['t']); adj[e['t']].add(e['s'])
    seen, todo = set(), [members[0]]
    while todo:
        x = todo.pop()
        if x in seen:
            continue
        seen.add(x); todo += list(adj[x] - seen)
    assert seen == set(members), f'unit {u} falls apart: {sorted(set(members) - seen)} not reached'

for t in TRAILS:
    assert len(t['steps']) == len(set(t['steps'])), f"trail {t['id']}: a stop is visited twice"
    for s in t['steps']:
        assert s in idset, f"trail {t['id']}: unknown stop {s}"

rev = sorted(n['review'] for n in nodes if n['review'])
assert rev == list(range(1, 10)), 'the review quiz has nine questions, one stop each: ' + str(rev)
assert [by_id[s]['review'] for s in TRAILS[0]['steps'][:9]] == list(range(1, 10)), 'review trail is out of question order'
assert {n['lesson'] for n in nodes} == set(LESSONS), 'a lesson has no stops'

n_unit = sum(1 for e in edges if e['type'] == 'unit')
n_cross = len(edges) - n_unit
print(f'stops: {len(nodes)}  links: {n_unit}  bridges: {n_cross}  trails: {len(TRAILS)}')

# ---------------------------------------------------------------------------
# The text under the map: what it shows, the units, lessons by units
# ---------------------------------------------------------------------------
esc = html.escape
KIND_WORD = {'I': ('idea', 'ideas'), 'S': ('story', 'stories'), 'M': ('move', 'moves')}
NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
       'eleven', 'twelve']


def plural(n, one, many):
    return f'{n} {one if n == 1 else many}'


def word(n):
    return NUM[n] if n < len(NUM) else str(n)


def quoted_list(items):
    items = [f'“{esc(i)}”' for i in items]
    return items[0] if len(items) == 1 else ', '.join(items[:-1]) + ' and ' + items[-1]


kinds = Counter(n['kind'] for n in nodes)
lesson_units = defaultdict(Counter)          # lesson -> unit -> stops
for n in nodes:
    lesson_units[n['lesson']][n['unit']] += 1
split_lessons = [LESSONS[k]['short'] for k in LESSONS if len(lesson_units[k]) > 1]
bridge_cnt = Counter()
for e in edges:
    if e['type'] == 'cross':
        bridge_cnt[e['s']] += 1; bridge_cnt[e['t']] += 1
hub_n = max(bridge_cnt.values())
hubs = [n['label'] for n in nodes if bridge_cnt[n['id']] == hub_n]
hub_line = (f'The busiest crossroads is {quoted_list(hubs)}, with {word(hub_n)} bridges to other units.'
            if len(hubs) == 1 else
            f'The busiest crossroads are {quoted_list(hubs)}, with {word(hub_n)} bridges each.')
assert {len(lesson_units[k]) for k in LESSONS} <= {1, 2}, 'a lesson now feeds three units: reword the paragraph below'
started = sorted({n['unit'] for n in nodes if n['status'] != 'done'})
review_units = sorted({n['unit'] for n in nodes if n['review']})

about = f'''
<section class="sec" id="about">
  <h2>What this map shows</h2>
  <p>A map of what has actually been covered so far, not of what a syllabus says should be covered.
  It was built backwards. The eight lesson decks and the Copy the Code Simulator were read slide by slide,
  and every idea, story and task in them became a <b>stop</b>. The stops were then grouped by the question they answer.
  {word(len(UNITS)).capitalize()} groups came out, and those are the <b>units</b>.</p>
  <ul class="facts">
    <li><b>{len(nodes)} stops.</b> A circle is an idea: how something works. A rounded square is a story:
      a real case, person or experiment. A diamond is a move: a task done by hand in the lesson.
      {plural(kinds['I'], 'idea', 'ideas')}, {plural(kinds['S'], 'story', 'stories')}, {plural(kinds['M'], 'move', 'moves')}.</li>
    <li><b>{n_unit} solid links</b> stay inside a unit and show how one stop leads to the next.</li>
    <li><b>{n_cross} dashed bridges</b> join stops from different units: the same idea, germ or person
      turning up again in another lesson.</li>
    <li><b>{len(TRAILS)} trails</b> each follow one story across several units.</li>
    <li><b>Badges</b> open the material itself: <b class="g-slides">▶</b> the slide,
      <b class="g-trainer">⚡</b> a trainer, <b class="g-sim">▦</b> the simulator screen, <b class="g-reading">≡</b> something to read.</li>
    <li><b>A dashed outline</b> marks a lesson that has been started and not finished.</li>
  </ul>
  <p>Units and lessons are not the same thing. {word(len(split_lessons)).capitalize()} lessons
  ({esc(', '.join(split_lessons))}) each feed two units, and the review quiz went back to
  {word(len(rev))} stops in {word(len(review_units))} units. {hub_line}</p>
</section>'''


def goal_row(u):
    """The nearest goals of a unit, as chips linking to the Science Map they sit on.
    Nothing at all while SHOW_NEAREST_GOALS is off."""
    if not SHOW_NEAREST_GOALS:
        return ''
    return f'\n        <dt>Nearest goals</dt><dd class="gchips">{goal_chips(u)}</dd>'


def goal_chips(u):
    seen, out = set(), []
    for n in nodes:
        if n['unit'] != u or not n['goal']:
            continue
        g = n['goal']
        key = (g['map'], g['code'])
        if key in seen:
            continue
        seen.add(key)
        out.append((g['map'], int(g['code'][1:g['code'].index('.')]), g['code'], g['name'], g['u']))
    out.sort()
    return ''.join(f'<a class="gchip" href="{esc(u_)}" target="_blank" rel="noopener" '
                   f'title="{esc(name)}">{esc(m)} · {esc(code)}</a>' for m, _, code, name, u_ in out)


cards = []
for u, info in UNITS.items():
    mine = [n for n in nodes if n['unit'] == u]
    kc = Counter(n['kind'] for n in mine)
    parts = [plural(kc[k], *KIND_WORD[k]) for k in 'ISM' if kc[k]]
    src = Counter(n['lesson'] for n in mine)
    built = ' · '.join(f"{esc(LESSONS[k]['short'])} ({src[k]})" for k in LESSONS if src[k])
    state = '<span class="ustate">in progress</span>' if u in started else ''
    cards.append(f'''
    <article class="ucard" style="--deep:{info['deep']};--soft:{info['soft']}">
      <div class="uhead"><span class="unum">Unit {u}</span>{state}</div>
      <h3>{esc(info['name'])}</h3>
      <p class="uformal">{esc(info['formal'])}</p>
      <p class="uq">{esc(info['q'])}</p>
      <p class="usum">{esc(info['sum'])}</p>
      <dl class="umeta">
        <dt>Stops</dt><dd>{len(mine)}: {', '.join(parts)}</dd>
        <dt>Built from</dt><dd>{built}</dd>{goal_row(u)}
      </dl>
      <button class="ghost ushow" type="button" data-unit="{u}">Show on the map</button>
    </article>''')

goals_note = ('' if not SHOW_NEAREST_GOALS else
              ' “Nearest goals” point to the closest learning goal on the Science Maps. They are signposts,'
              ' not a checklist: they show where a unit sits next to the school’s own goals.')

units_html = f'''
<section class="sec" id="unitsSec">
  <h2>{word(len(UNITS)).capitalize()} units, formed from what was covered</h2>
  <p class="sub">Each unit has a question, and every stop in it helps to answer that question.{goals_note}</p>
  <div class="ucards">{''.join(cards)}
  </div>
</section>'''

head = ''.join(f'<th scope="col"><span class="mhead" style="--deep:{UNITS[u]["deep"]};--soft:{UNITS[u]["soft"]}" '
               f'title="{esc(UNITS[u]["name"])}">U{u}</span></th>' for u in UNITS)
rows = []
for k, les in LESSONS.items():
    cells = []
    for u in UNITS:
        c = lesson_units[k][u]
        cells.append(f'<td><span class="mcell" style="--deep:{UNITS[u]["deep"]};--soft:{UNITS[u]["soft"]}">{c}</span></td>'
                     if c else '<td><span class="mnone">·</span></td>')
    total = sum(lesson_units[k].values())
    rows.append(f'<tr><th scope="row"><button class="mlesson" type="button" data-lesson="{k}">{esc(les["short"])}</button></th>'
                f'{"".join(cells)}<td class="mtot">{total}</td></tr>')
totals = ''.join(f'<td class="mtot">{sum(1 for n in nodes if n["unit"] == u)}</td>' for u in UNITS)
matrix = f'''
<section class="sec" id="matrixSec">
  <h2>Which lesson fed which unit</h2>
  <p class="sub">Rows are lessons, columns are units, numbers are stops. Press a lesson to light up its stops on the map.</p>
  <div class="mwrap"><table class="matrix">
    <thead><tr><th scope="col" class="mcorner">Lesson</th>{head}<th scope="col" class="mtot">Stops</th></tr></thead>
    <tbody>{''.join(rows)}</tbody>
    <tfoot><tr><th scope="row">All lessons</th>{totals}<td class="mtot">{len(nodes)}</td></tr></tfoot>
  </table></div>
  <p class="foot">Stops from What DNA Remembers and from the review quiz carry no slide badge: those two decks are not on this site.</p>
</section>'''

# ---------------------------------------------------------------------------
# Write the page
# ---------------------------------------------------------------------------
units_out = {u: {k: v for k, v in info.items()} for u, info in UNITS.items()}
for u in units_out:
    units_out[u]['started'] = u in started
lessons_out = {k: {'name': v['name'], 'short': v['short']} for k, v in LESSONS.items()}
data = {'units': units_out, 'lessons': lessons_out, 'nodes': nodes, 'edges': edges, 'trails': TRAILS}

lede = (f'Everything covered in the lessons so far, as one connected map: {len(nodes)} stops from '
        f'{word(len(LESSONS))} lessons, grouped into {word(len(UNITS))} units by the question they answer.')

tpl = (HERE / 'template.html').read_text(encoding='utf-8')
page = (tpl.replace('__DATA__', json.dumps(data, ensure_ascii=False).replace('</', '<\\/'))
           .replace('__TITLE__', esc(f'{TITLE_LEAD} {TITLE_HI}'))
           .replace('__TITLE_LEAD__', esc(TITLE_LEAD))
           .replace('__TITLE_HI__', esc(TITLE_HI))
           .replace('__LEDE__', esc(lede))
           .replace('__CROSS_DEFAULT__', 'true' if BRIDGES_ON_AT_START else 'false')
           .replace('__ABOUT__', about)
           .replace('__UNITS__', units_html)
           .replace('__MATRIX__', matrix))
left = re.findall(r'__[A-Z_]+__', page)
assert not left, 'template placeholders left unfilled: ' + str(left)
out = ROOT / f'{SLUG}.html'
out.write_text(page, encoding='utf-8')
print('written', out, ',', len(page.encode('utf-8')), 'bytes')
