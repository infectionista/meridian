#!/usr/bin/env python3
"""Pull the learning goals out of the School Math mastery sheet.

    python3 tools/stem-map-11-14/extract_math_goals.py /path/to/School_Math_11_14.xlsx

Writes school-math-11-14.json next to this script. build.py reads that file.

The mastery sheet is the teacher's working table: next to every goal it holds
each student's name, scores, habits of work and attendance. NONE of that may
reach this repository, which is public. So the sheet itself is never committed,
and this script reads two columns only:

    A  the goal, or a section heading
    B  how the goal is checked (and the unit topic)

Columns C onwards (one per student) are not opened at all.

Layout the script expects, per unit:

    UNIT n                 | Trimester …
    Unit Topic             | <topic>
    KNOWLEDGE
    <goal>                 | <how it's checked>
    APPLICATION
    <goal>                 | …
    CREATION
    <goal>                 | …
                           | Unit Score          <- ends the goals of the unit

Codes are positional: M<unit>.<K|A|C><n>, counted inside each strand in sheet
order. If the teacher inserts or reorders goals the codes shift, and build.py
will stop and say which goal no longer matches the label written for it.
"""
import json
import re
import sys
from pathlib import Path

import openpyxl

HERE = Path(__file__).resolve().parent
OUT = HERE / 'school-math-11-14.json'
STRANDS = {'KNOWLEDGE': 'K', 'APPLICATION': 'A', 'CREATION': 'C'}


def clean(v):
    return re.sub(r'\s+', ' ', str(v)).strip() if v is not None else ''


def extract(path):
    wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
    ws = wb[wb.sheetnames[0]]
    units, unit, strand = [], None, None
    # max_col=2: the student columns are never read
    for a, b in ws.iter_rows(min_col=1, max_col=2, values_only=True):
        a, b = clean(a), clean(b)
        m = re.fullmatch(r'UNIT\s+(\d+)', a, flags=re.I)
        if m:
            unit = {'n': int(m.group(1)), 'term': b, 'topic': '', 'goals': []}
            units.append(unit)
            strand = None
            continue
        if unit is None:
            continue
        if a.lower() == 'unit topic':
            unit['topic'] = b
            continue
        if a.upper() in STRANDS:
            strand = STRANDS[a.upper()]
            continue
        if b.lower() == 'unit score' or a.upper() in ('HABITS OF WORK', 'ENGAGEMENT', 'ACADEMICS'):
            strand = None      # the goals of this unit are over; what follows is about students
            continue
        if strand and a:
            n = sum(1 for g in unit['goals'] if g['strand'] == strand) + 1
            unit['goals'].append({
                'code': f"M{unit['n']}.{strand}{n}",
                'strand': strand,
                'text': a,
                'evidence': b,
            })
    # a unit with neither a topic nor a goal is an empty template block: leave it out
    return [u for u in units if u['topic'] or u['goals']]


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    src = Path(sys.argv[1])
    units = extract(src)
    out = {
        'subject': 'School Math',
        'ages': '11–14',
        'note': 'Goals only, taken from the School Math mastery sheet. Student names, scores, '
                'habits of work and attendance are deliberately not copied: this repository is public.',
        'units': units,
    }
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    for u in units:
        print(f"Unit {u['n']} · {u['topic'] or '(no topic)'}: {len(u['goals'])} goals"
              + ('' if u['goals'] else '  <- topic only, no goals written yet'))
    print('written', OUT)


if __name__ == '__main__':
    main()
