#!/usr/bin/env python3
"""Add one sheet of answered questions to student-answers.json — parsed, never retyped.

    python3 tools/goals-map-15-18/add_answers.py <sheet.md> <id> <node> <anchor-goal> <trainer-slug> "<title>" [--title-from-answer=N]
    python3 tools/goals-map-15-18/add_answers.py Yellowstone_wolf_project_life_science.md wolves U6.S6 U6.K4 \\
        station-yellowstone-wolf-project "Yellowstone wolf project"
    python3 tools/goals-map-15-18/add_answers.py Untitled_document.md hiv U7.S7 U7.K2 \\
        station-king-of-infections "King of infections" --title-from-answer=1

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

A file that was never named ("Untitled document") gives no title. Then the
builder borrows one from the author: --title-from-answer=N says that the title
is a phrase standing in answer N, the script checks that it does, and the
record says where the title came from (`title_from`), so that the page can.

A sheet with formatting. Some sheets come with more of the export's markup:
the questions are bold paragraphs ("**1\\. What is …?**") and the answers carry
bold words, headings, bulleted and numbered lists and links. The script sees
this by the first question and reads such a sheet another way. What it takes
off then, and nothing else:

  - the emphasis markers ** and * (the author pressed bold, not asterisks);
  - the # of a heading, the "* " of a bullet and the "1. " of a numbered item;
  - the backslash before a character Markdown would read as its own syntax;
  - the [text](address) of a link: the text stays in the line;
  - the two spaces at the end of a line (a line break inside a paragraph: kept
    as a newline) and the empty lines around a paragraph;
  - a heading with no words in it, which the export writes for an empty
    paragraph styled as a heading.

What was taken off is kept beside the words, so that the page can show the
answer as its author laid it out: each answer is stored twice, as its words
(`a`: the paragraphs in order, an empty line between two) and as its paragraphs
(`blocks`: the kind of each, `k` = p, h, li or oli; the number of a numbered
item; and where bold, italic and links stood, `r`). The check does not trust
that reading: it takes the markup off every line of the file a second, simpler
way and compares the two readings line for line, in order.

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

# a sheet with formatting: the question is a bold paragraph that begins with its number
BOLD_QUESTION = re.compile(r'^\*\*(\d+)\\?\.\s*(.+?)\*\*$')
LINK = re.compile(r'\[((?:\\.|[^\]\\])+)\]\((https?://[^)\s]+)\)')
HEADING = re.compile(r'^(#{1,6})(?:\s+(.*))?$')
BULLET = re.compile(r'^[*-]\s+(.*)$')
NUMBERED = re.compile(r'^(\d+)\.\s+(.*)$')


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


# ---- a sheet with formatting ------------------------------------------------------

def inline(s):
    """One line of the export: its words, and where the bold, italic and links were."""
    out, ranges = [], []
    bold = ital = None
    i = 0
    while i < len(s):
        c = s[i]
        if c == '\\' and i + 1 < len(s):
            out.append(s[i + 1])
            i += 2
        elif s.startswith('**', i):
            if bold is None:
                bold = len(out)
            else:
                if len(out) > bold:
                    ranges.append([bold, len(out), 'b'])
                bold = None
            i += 2
        elif c == '*':
            if ital is None:
                ital = len(out)
            else:
                if len(out) > ital:
                    ranges.append([ital, len(out), 'i'])
                ital = None
            i += 1
        elif c == '[' and LINK.match(s, i):
            m = LINK.match(s, i)
            text, inner = inline(m.group(1))
            assert not inner, f'markup inside the text of a link: {s!r}'
            ranges.append([len(out), len(out) + len(text), 'a', m.group(2)])
            out.extend(text)
            i = m.end()
        else:
            out.append(c)
            i += 1
    assert bold is None and ital is None, f'an emphasis marker is left open in: {s!r}'
    return ''.join(out), ranges


def flat(line):
    """The same line with the export's markup taken off the simple way. Used only for the check."""
    s = line.strip()
    s = re.sub(r'^#{1,6}(\s+|$)', '', s)
    s = re.sub(r'^[*-]\s+', '', s)
    kept = []

    def hide(m):
        kept.append(m.group(1))
        return f'\ue000{len(kept) - 1}\ue001'
    s = re.sub(r'\\(.)', hide, s)
    s = re.sub(r'\[([^\]]*)\]\([^)]*\)', r'\1', s)
    s = s.replace('*', '')
    s = re.sub(r'\ue000(\d+)\ue001', lambda m: kept[int(m.group(1))], s)
    return s.strip()


def blocks_of(lines):
    """The paragraphs of one answer, in order."""
    out, para = [], []

    def close():
        if not para:
            return
        text, ranges, at = '', [], 0
        for i, (t, r) in enumerate(para):
            if i:
                text += '\n'
                at += 1
            ranges += [[a + at, b + at, *rest] for a, b, *rest in r]
            text += t
            at += len(t)
        out.append({'k': 'p', 't': text, **({'r': ranges} if ranges else {})})
        para.clear()

    for line in lines:
        s = line.strip()
        if not s:
            close()
            continue
        h, b, n = HEADING.match(s), BULLET.match(s), NUMBERED.match(s)
        if h:
            close()
            text, ranges = inline((h.group(2) or '').strip())
            if not text.strip():
                continue                      # a heading with no words: the export's own, nothing to keep
            links = [r for r in ranges if r[2] == 'a']       # a heading is bold as a whole: that is its style, not a mark in it
            out.append({'k': 'h', 'lv': len(h.group(1)), 't': text, **({'r': links} if links else {})})
        elif b:
            close()
            text, ranges = inline(b.group(1).strip())
            out.append({'k': 'li', 't': text, **({'r': ranges} if ranges else {})})
        elif n:
            close()
            text, ranges = inline(n.group(2).strip())
            out.append({'k': 'oli', 'n': int(n.group(1)), 't': text, **({'r': ranges} if ranges else {})})
        else:
            para.append(inline(s))
    close()
    return out


def lines_of(block):
    """What a stored paragraph reads as, line by line: the other side of the check."""
    if block['k'] == 'oli':
        return [f"{block['n']}. {block['t']}"]
    return block['t'].split('\n')


def parse_marked(raw):
    """A sheet whose questions are bold numbered paragraphs. Parsed and checked in one go."""
    assert '***' not in raw, 'a run of three asterisks: read that line by hand first'
    lines = raw.replace('\r\n', '\n').split('\n')
    heads = [(i, BOLD_QUESTION.match(ln.strip())) for i, ln in enumerate(lines)]
    heads = [(i, m) for i, m in heads if m]
    assert [int(m.group(1)) for _, m in heads] == list(range(1, len(heads) + 1)), \
        'the questions are not numbered 1..n: ' + str([m.group(1) for _, m in heads])
    before = [ln for ln in lines[:heads[0][0]] if ln.strip()]
    assert not before, f'there is text before the first question — decide by hand what it is: {before[:2]}'
    qa = []
    for k, (i, m) in enumerate(heads):
        end = heads[k + 1][0] if k + 1 < len(heads) else len(lines)
        q, marks = inline(m.group(2).strip())
        assert not marks, f'markup inside question {k + 1}'
        blocks = blocks_of(lines[i + 1:end])
        assert blocks, f'question {k + 1} has no answer under it'
        # the check: both readings of the file, line for line and in order
        want = [w for w in (flat(ln) for ln in lines[i + 1:end]) if w]
        got = [x for b in blocks for x in lines_of(b)]
        assert got == want, (f'question {k + 1}: the stored answer does not read as the file does\n'
                             + '\n'.join(f'  file:   {w!r}\n  stored: {g!r}' for w, g in zip(want, got) if w != g)[:1200]
                             + f'\n  ({len(want)} lines in the file, {len(got)} stored)')
        assert flat(lines[i]) == f'{k + 1}. {q}', f'question {k + 1}: the stored question does not read as the file does'
        qa.append({'n': k + 1, 'q': q, 'a': '\n\n'.join(b['t'] for b in blocks), 'blocks': blocks})
    name_line = re.search(r'^\s*\**\s*(?:Name|Student|Author)\s*\**\s*[:|]', raw, re.M | re.I)
    assert not name_line, 'the sheet carries a name line — take it out of what is stored, by hand, before adding'
    return {'intro': '', 'qa': qa}


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    flags = [a for a in sys.argv[1:] if a.startswith('--')]
    from_answer = None
    for f in flags:
        m = re.fullmatch(r'--title-from-answer=(\d+)', f)
        if not m:
            sys.exit(f'unknown option {f}\n\n' + __doc__)
        from_answer = int(m.group(1))
    if len(args) != 6:
        sys.exit(__doc__)
    path, sid, node, anchor, slug, title = Path(args[0]), *args[1:6]
    assert re.fullmatch(r'[a-z0-9-]+', sid), f'bad id {sid!r}'
    assert re.fullmatch(r'U\d+\.S\d+', node), f'bad node {node!r}: a station is U<unit>.S<number>'
    assert re.fullmatch(r'U\d+\.[KAC]\d+', anchor), f'bad anchor {anchor!r}: a goal of the map'
    assert node.split('.')[0] == anchor.split('.')[0], 'a station hangs from a goal of its own unit'
    assert re.fullmatch(r'station-[a-z0-9-]+', slug), f'bad slug {slug!r}'
    assert slug == 'station-' + re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-'), \
        'the slug must be made from the title'
    raw = path.read_text(encoding='utf-8')
    marked = any(BOLD_QUESTION.match(ln.strip()) for ln in raw.split('\n'))
    if marked:
        sheet = parse_marked(raw)
    else:
        sheet = parse(raw)
        verify(sheet, raw)
    stem = path.stem.replace('_', ' ')
    if from_answer is None:
        assert stem.lower().startswith(title.lower()) and title == stem[:len(title)], \
            f'the title must be the beginning of the file name as its author wrote it: {stem!r}'
        title_from = 'the name of the file'
    else:
        assert stem.lower().startswith('untitled'), \
            f'the file has a name of its own ({stem!r}): the title is the beginning of that name, not a phrase of an answer'
        answer = next((x['a'] for x in sheet['qa'] if x['n'] == from_answer), None)
        assert answer is not None, f'there is no answer {from_answer}'
        assert title in answer, f'the title is not a phrase of answer {from_answer}: {title!r}'
        title_from = f'a phrase of answer {from_answer}'

    store = json.loads(STORE.read_text(encoding='utf-8')) if STORE.exists() else []
    assert all(t['id'] != sid for t in store), f'{sid} is already in the store'
    assert all(t['node'] != node for t in store), f'{node} is already taken'
    assert all(t.get('trainer') != slug for t in store), f'{slug} is already taken'
    store.append({'id': sid, 'node': node, 'anchor': anchor, 'trainer': slug,
                  'title': title, 'title_from': title_from, **sheet})
    STORE.write_text(json.dumps(store, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

    print(f"added {sid} · {title} → {slug}.html, node {node} hung from {anchor}")
    print('  intro:', (repr(sheet['intro'][:70]) + '…') if sheet['intro'] else 'none')
    for x in sheet['qa']:
        print(f"  {x['n']}. {x['q'][:60]}…  ({len(x['a'])} characters of answer"
              + (f", {len(x['blocks'])} paragraphs, {len(x['a'].split())} words)" if 'blocks' in x else ')'))
    print(f'  title: {title!r}, from {title_from}')
    print('  name on the sheet: none given')


if __name__ == '__main__':
    main()
