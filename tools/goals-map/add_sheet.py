#!/usr/bin/env python3
"""Add one Build a Station sheet to student-stations.json — parsed, never retyped.

    python3 tools/goals-map/add_sheet.py <sheet.txt> <id> <trainer-slug>
    python3 tools/goals-map/add_sheet.py sheet.txt U6.S6 station-rabbit-escape

The sheet is the text file that buildastation.html hands out ("Download as a
file"). Every field is cut out of that file as it stands: spelling, grammar,
line breaks and stray spaces included. After parsing, the script checks that
each stored field is a stretch of the file, character for character, and only
then writes.

What is NOT stored: the "Name:" line (the site is public; a station is known by
the title its author gave it) and the date. Give the page a slug made from the
station's title, never from a person's name.

The module labels ("[...]" after a piece, "The two modules it joins") are kept
in the JSON but are not shown anywhere for now — see build.py next to this file.
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
STORE = HERE / 'student-stations.json'

TABLE_A = [('name', 'Station name: '), ('what', 'What it is: '), ('borrowed', 'Borrowed from: '),
           ('modules', 'The two modules it joins: '), ('know', 'Did they know? '), ('away', 'Take it away: ')]
TABLE_B = [('which', 'Which station: '), ('actions', 'What the learner does, in order: '),
           ('wrong', 'What they should get wrong: '), ('sentence', 'The one sentence afterwards: ')]
MINE = '  ← my station'


def fields(block, labels):
    """Cut a table into its fields. A field runs from its label to the next label of the
    same table, so an answer may run over several lines and keep its blank lines."""
    at = []
    for key, label in labels:
        marks = [m.start() for m in re.finditer(r'^  ' + re.escape(label), block, re.M)]
        assert len(marks) == 1, f'label {label!r} found {len(marks)} times'
        at.append((marks[0], key, label))
    assert at == sorted(at), 'the labels of a table are out of order'
    out = {}
    for i, (pos, key, label) in enumerate(at):
        end = at[i + 1][0] if i + 1 < len(at) else len(block)
        value = block[pos + 2 + len(label):end]
        out[key] = value[:-1] if value.endswith('\n') else value   # the line break before the next label is not the author's
    return out


def parse(raw):
    assert raw.startswith('BUILD A STATION'), 'this is not a Build a Station sheet'
    head, rest = raw.split('\nPIECES I FOUND\n', 1)
    pieces_block, rest = rest.split('\nTABLE A — THE STATION\n', 1)
    a_block, b_block = rest.split('\nTABLE B — THE TRAINER INSTRUCTION\n', 1)

    invention = re.search(r'^Invention: (.*)$', head, re.M).group(1)
    purpose_at = head.index('\nWhat it is for: ') + len('\nWhat it is for: ')
    purpose = head[purpose_at:].rstrip('\n')

    pieces = []
    for line in pieces_block.split('\n'):
        if not line.strip():
            continue
        m = re.match(r'^  (\d+)\. (.*)$', line)
        assert m, f'not a piece line: {line!r}'
        body = m.group(2)
        chosen = body.endswith(MINE)
        if chosen:
            body = body[:-len(MINE)]
        mod = ''
        tag = re.search(r'  \[([^\[\]]*)\]$', body)
        if tag:
            mod, body = tag.group(1), body[:tag.start()]
        pieces.append({'text': body, 'mod': mod, 'chosen': chosen})
    assert pieces and sum(p['chosen'] for p in pieces) == 1, 'a sheet has exactly one piece marked as the station'

    A = fields(a_block.rstrip('\n') + '\n', TABLE_A)
    B = fields(b_block.rstrip('\n') + '\n', TABLE_B)
    which = B.pop('which')
    assert which == A['name'], f'Table B is about another station: {which!r}'
    return {'invention': invention, 'purpose': purpose, 'pieces': pieces, 'A': A, 'B': B}


def verify(sheet, raw):
    """Every stored word must stand in the file exactly as stored."""
    stored = [sheet['invention'], sheet['purpose']] + [p['text'] for p in sheet['pieces']]
    stored += [p['mod'] for p in sheet['pieces'] if p['mod']] + list(sheet['A'].values()) + list(sheet['B'].values())
    for value in stored:
        assert value and value in raw, f'not in the file as stored: {value!r}'
    name_line = re.search(r'^Name: (.*)$', raw, re.M)
    who = name_line.group(1).strip('_ ').strip() if name_line else ''
    if who:
        for value in stored:
            assert who.lower() not in value.lower(), 'the name on the sheet also stands inside a field — decide by hand'
    return who


def main():
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    path, sid, slug = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
    assert re.fullmatch(r'U\d+\.S\d+', sid), f'bad id {sid!r}'
    assert re.fullmatch(r'station-[a-z0-9-]+', slug), f'bad slug {slug!r}'
    raw = path.read_text(encoding='utf-8')
    sheet = parse(raw)
    who = verify(sheet, raw)
    if who:
        assert who.lower().split()[0] not in slug, 'the slug must come from the station title, not from the name on the sheet'

    store = json.loads(STORE.read_text(encoding='utf-8'))
    assert all(s['id'] != sid for s in store), f'{sid} is already in the store'
    assert all(s.get('trainer') != slug for s in store), f'{slug} is already taken'
    entry = {'id': sid, 'trainer': slug, **sheet}
    store.append(entry)
    STORE.write_text(json.dumps(store, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f"added {sid} · {sheet['A']['name']} → {slug}.html")
    print(f"  {len(sheet['pieces'])} pieces, chosen: {next(p['text'] for p in sheet['pieces'] if p['chosen'])!r}")
    print('  name on the sheet:', 'left out' if who else 'none given')


if __name__ == '__main__':
    main()
