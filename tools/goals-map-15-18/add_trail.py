#!/usr/bin/env python3
"""Add one Invention Trail sheet to invention-trails.json — parsed, never retyped.

    python3 tools/goals-map-15-18/add_trail.py <sheet.md> <trail-id> <trainer-slug>
    python3 tools/goals-map-15-18/add_trail.py sheet.md crispr station-perfect-match-scissors

The sheet is the filled-in copy of the project template "The Invention Trail"
(15-18, molecular genetics), handed in as Markdown exported from Google Docs.
Every cell is cut out of that file as it stands: spelling, grammar, stray
double spaces and all. After parsing, each stored field is checked back against
the file, character for character, and only then written.

The export wraps cells in Markdown it added itself, and that wrapping is the
only thing this script removes. Exactly four things, nothing else:

  - the table pipes, and the whitespace the export puts around a cell;
  - the emphasis markers *** ** * and the code backticks ` that the export
    writes around a run of text (the author pressed bold, not asterisks);
  - the backslashes the export puts before . - + ! ( ) [ ] and \\ so that
    Markdown will not read them as its own syntax;
  - the vertical tab (U+000B) that Google Docs writes for a line break inside
    a cell, stored as a newline so that it shows as the line break it is.

A station's row number ("1\\. Bacteria's Defense") is stored apart from its
name, so the name is the words the author chose; the check puts the two back
together and looks for that.

What is NOT stored: any name of a person. The site and the repo are public, and
a trail is known by the name its author gave it. Give the trainer page a slug
made from the station title, never from a person's name.
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
STORE = HERE / 'invention-trails.json'

# "A. The trail" and "C. The station that becomes a trainer": two-column tables,
# read by the label in the first column.
TABLE_A = [('invention', 'The invention'),
           ('name', 'Your name for the trail'),
           ('sentence', 'What a visitor can say after walking it (one sentence)'),
           ('module', 'Which module it mainly belongs to')]
TABLE_C = [('which', 'Which station'),
           ('actions', 'What the learner does there, in order (3–5 actions)'),
           ('wrong', 'What they should get wrong at least once — and what they see when they do'),
           ('sentence', 'The one sentence they should be able to say afterwards')]
# "B. The stations": one row per station, the template's six columns in order.
TABLE_B = ['name', 'what', 'borrowed', 'module', 'away', 'verdict']

ESCAPED = re.compile(r'\\([.\-+!()\[\]\\])')
MARKUP = re.compile(r'(\*\*\*|\*\*|\*|`)')


def plain(cell):
    """One cell as the author typed it: the export's own markup taken off."""
    return ESCAPED.sub(r'\1', MARKUP.sub('', cell)).replace('\v', '\n').strip()


def rows(text):
    """Every table row of the file, as lists of raw cells."""
    out = []
    for line in text.split('\n'):
        line = line.strip()
        if not line.startswith('|'):
            continue
        cells = line.strip('|').split('|')
        if all(re.fullmatch(r'\s*:?-{2,}:?\s*', c) for c in cells):
            continue        # the ---- line under a header
        out.append(cells)
    return out


def two_col(all_rows, labels, what):
    """A table whose first column is a fixed set of labels."""
    found = {}
    for cells in all_rows:
        if len(cells) != 2:
            continue
        label = plain(cells[0])
        for key, want in labels:
            if label == want:
                assert key not in found, f'{what}: the label {want!r} is in the file twice'
                found[key] = plain(cells[1])
    missing = [k for k, _ in labels if k not in found]
    assert not missing, f'{what}: no row for {missing}'
    assert all(found.values()), f'{what}: an empty cell: {[k for k, v in found.items() if not v]}'
    return found


def stations(all_rows):
    """The rows of table B: six cells, the first one numbered."""
    out = []
    for cells in all_rows:
        if len(cells) != 6:
            continue
        first = plain(cells[0])
        m = re.fullmatch(r'(\d+)\.\s*(.+)', first)
        if not m:
            continue        # the header row, and the worked example of the template
        n, name = int(m.group(1)), m.group(2).strip()
        row = {'n': n, 'name': name}
        row.update({k: plain(c) for k, c in zip(TABLE_B[1:], cells[1:])})
        out.append(row)
    assert out, 'no station row found in table B'
    assert [s['n'] for s in out] == list(range(1, len(out) + 1)), \
        'the station rows are not numbered 1..n: ' + str([s['n'] for s in out])
    assert 4 <= len(out) <= 6, f'the template asks for four to six stations, not {len(out)}'
    return out


def parse(raw):
    all_rows = rows(raw)
    A = two_col(all_rows, TABLE_A, 'table A')
    C = two_col(all_rows, TABLE_C, 'table C')
    B = stations(all_rows)
    return {'A': A, 'stations': B, 'C': C}


def verify(sheet, raw):
    """Every stored word must stand in the file, with only the export's markup taken off."""
    flat = plain(raw.replace('|', '\n'))
    stored = list(sheet['A'].values()) + list(sheet['C'].values())
    for st in sheet['stations']:
        stored.append(f"{st['n']}. {st['name']}")
        stored += [st[k] for k in TABLE_B[1:]]
    for value in stored:
        assert value, 'an empty field'
        assert value in flat, f'not in the file as stored: {value[:80]!r}'
    name_line = re.search(r'^\s*(?:Name|Student)\s*[:|]\s*(.*)$', raw, re.M | re.I)
    who = name_line.group(1).strip('_| ').strip() if name_line else ''
    if who:
        for value in stored:
            assert who.lower() not in value.lower(), \
                'the name on the sheet also stands inside a field — decide by hand'
    return who


def main():
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    path, tid, slug = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
    assert re.fullmatch(r'[a-z0-9-]+', tid), f'bad trail id {tid!r}'
    assert re.fullmatch(r'station-[a-z0-9-]+', slug), f'bad slug {slug!r}'
    raw = path.read_text(encoding='utf-8')
    sheet = parse(raw)
    who = verify(sheet, raw)
    if who:
        assert who.lower().split()[0] not in slug, \
            'the slug must come from the station title, not from the name on the sheet'

    store = json.loads(STORE.read_text(encoding='utf-8')) if STORE.exists() else []
    assert all(t['id'] != tid for t in store), f'{tid} is already in the store'
    assert all(t.get('trainer') != slug for t in store), f'{slug} is already taken'
    store.append({'id': tid, 'trainer': slug, **sheet})
    STORE.write_text(json.dumps(store, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

    print(f"added trail {tid} · {sheet['A']['name']} → {slug}.html")
    for st in sheet['stations']:
        print(f"  {st['n']}. {st['name']}  [{st['module']}]")
    print('  the station that becomes a trainer:', repr(sheet['C']['which']))
    print('  name on the sheet:', 'left out' if who else 'none given')


if __name__ == '__main__':
    main()
