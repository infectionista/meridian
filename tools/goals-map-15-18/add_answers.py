#!/usr/bin/env python3
"""Add one sheet of answered questions to student-answers.json — parsed, never retyped.

    python3 tools/goals-map-15-18/add_answers.py <sheet.md> <id> <node> <anchor-goal> <trainer-slug> "<title>"
    python3 tools/goals-map-15-18/add_answers.py Yellowstone_wolf_project_life_science.md wolves U6.S6 U6.K4 \\
        station-yellowstone-wolf-project "Yellowstone wolf project"

This is the other way a student's project reaches the 15-18 map. An Invention
Trail sheet (add_trail.py) is the filled-in template: a trail, its stations and
the instruction for a trainer. This kind of sheet has none of that. The teacher
gave the student numbered questions to explore, and the sheet is the questions
with the student's answers under them, handed in as Markdown exported from
Google Docs. The answers are then built into a trainer as if they were its
instruction, and the sheet stands on the map as ONE station.

Every answer is cut out of the file as it stands: spelling, grammar, stray
double spaces and all. After parsing, each stored field is checked back against
the file, character for character, and only then written.

What the export added, and what this script therefore takes off. Exactly three
things, nothing else:

  - the backslash the export puts before . - + ! ( ) [ ] and \\ so that
    Markdown will not read them as its own syntax ("1\\." and "1995\\.");
  - the spaces at the end of a line: two of them are how the export writes a
    line break inside a paragraph. The line break itself is kept, as a newline;
  - the empty lines around a paragraph. A paragraph break is kept as one empty
    line between two paragraphs of the same answer.

A question's number ("1\\. Who are the wolves…") is stored apart from its words;
the check puts the two back together and looks for that.

The title. A sheet of this kind has no title line. The page and the node are
called by the words of the file's own name, which its author chose: the title
given on the command line must be the beginning of the file name, with the
underscores read as spaces. The author can rename it; naming the trail is part
of the project.

What is NOT stored: any name of a person. The site and the repo are public. Give
the trainer page a slug made from the title, never from a person's name, and
give this script the file under its own name, without anything a chat or a mail
program put in front of it.
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
STORE = HERE / 'student-answers.json'

ESCAPED = re.compile(r'\\([.\-+!()\[\]\\])')
QUESTION = re.compile(r'^(\d+)\.\s+(\S.*)$')


def plain(raw):
    """The file as its author typed it: the export's own markup taken off."""
    lines = [ESCAPED.sub(r'\1', ln).rstrip(' ') for ln in raw.replace('\r\n', '\n').split('\n')]
    return '\n'.join(lines)


def paragraphs(lines):
    """Lines joined back into text: a line break stays a newline, a run of empty lines is one empty line."""
    text = '\n'.join(lines)
    return re.sub(r'\n{3,}', '\n\n', text).strip('\n')


def parse(raw):
    lines = plain(raw).split('\n')
    heads = [(i, QUESTION.match(ln)) for i, ln in enumerate(lines)]
    heads = [(i, int(m.group(1)), m.group(2)) for i, m in heads if m]
    assert heads, 'no numbered question found (a line like "1. Who are …?")'
    assert [n for _, n, _ in heads] == list(range(1, len(heads) + 1)), \
        'the questions are not numbered 1..n: ' + str([n for _, n, _ in heads])
    intro = paragraphs(lines[:heads[0][0]])
    qa = []
    for k, (i, n, q) in enumerate(heads):
        end = heads[k + 1][0] if k + 1 < len(heads) else len(lines)
        a = paragraphs(lines[i + 1:end])
        assert a, f'question {n} has no answer under it'
        qa.append({'n': n, 'q': q, 'a': a})
    return {'intro': intro, 'qa': qa}


def verify(sheet, raw):
    """Every stored word must stand in the file, with only the export's markup taken off."""
    flat = re.sub(r'\n{3,}', '\n\n', plain(raw))
    stored = ([sheet['intro']] if sheet['intro'] else []) + \
             [f"{x['n']}. {x['q']}" for x in sheet['qa']] + [x['a'] for x in sheet['qa']]
    for value in stored:
        assert value, 'an empty field'
        assert value in flat, f'not in the file as stored: {value[:80]!r}'
    # and nothing of the file is left out: what is stored, put back in order, is the file
    in_order = ([sheet['intro']] if sheet['intro'] else [])
    for x in sheet['qa']:
        in_order += [f"{x['n']}. {x['q']}", x['a']]
    rebuilt = '\n\n'.join(in_order)
    assert re.sub(r'\s+', ' ', rebuilt).strip() == re.sub(r'\s+', ' ', flat).strip(), \
        'some text of the file is in no field — read the sheet by hand'
    name_line = re.search(r'^\s*(?:Name|Student)\s*[:|]\s*(.*)$', raw, re.M | re.I)
    who = name_line.group(1).strip('_| ').strip() if name_line else ''
    assert not who, 'the sheet carries a name line — take it out of what is stored, by hand, before adding'
    return who


def main():
    if len(sys.argv) != 7:
        sys.exit(__doc__)
    path, sid, node, anchor, slug, title = Path(sys.argv[1]), *sys.argv[2:7]
    assert re.fullmatch(r'[a-z0-9-]+', sid), f'bad id {sid!r}'
    assert re.fullmatch(r'U\d+\.S\d+', node), f'bad node {node!r}: a station is U<unit>.S<number>'
    assert re.fullmatch(r'U\d+\.[KAC]\d+', anchor), f'bad anchor {anchor!r}: a goal of the map'
    assert node.split('.')[0] == anchor.split('.')[0], 'a station hangs from a goal of its own unit'
    assert re.fullmatch(r'station-[a-z0-9-]+', slug), f'bad slug {slug!r}'
    stem = path.stem.replace('_', ' ')
    assert stem.lower().startswith(title.lower()) and title == stem[:len(title)], \
        f'the title must be the beginning of the file name as its author wrote it: {stem!r}'
    assert slug == 'station-' + re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-'), \
        'the slug must be made from the title'
    raw = path.read_text(encoding='utf-8')
    sheet = parse(raw)
    verify(sheet, raw)

    store = json.loads(STORE.read_text(encoding='utf-8')) if STORE.exists() else []
    assert all(t['id'] != sid for t in store), f'{sid} is already in the store'
    assert all(t['node'] != node for t in store), f'{node} is already taken'
    assert all(t.get('trainer') != slug for t in store), f'{slug} is already taken'
    store.append({'id': sid, 'node': node, 'anchor': anchor, 'trainer': slug,
                  'title': title, 'title_from': 'the name of the file', **sheet})
    STORE.write_text(json.dumps(store, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

    print(f"added {sid} · {title} → {slug}.html, node {node} hung from {anchor}")
    print('  intro:', repr(sheet['intro'][:70]) + '…')
    for x in sheet['qa']:
        print(f"  {x['n']}. {x['q'][:60]}…  ({len(x['a'])} characters of answer)")
    print('  name on the sheet: none given')


if __name__ == '__main__':
    main()
