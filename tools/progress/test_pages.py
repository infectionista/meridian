#!/usr/bin/env python3
"""Every page of the site that reports to the progress script: where does it send a result?

A student's identity on a device is the record `meridian-kid` in localStorage: {name, code}
and, since 21 Dec 2026, `api` — the address of the script behind the sheet where this
student's records are kept. The map the student signed in on writes it. A trainer sends its
result to that address. Without `api`, or with anything that is not the address of a Google
Apps Script web app, it sends the result to the address built into the page.

This is what lets one set of trainers serve classes whose records are kept in different
sheets (the 11-14 group and the 15-18 group each have their own).

Run:  python3 tools/progress/test_pages.py        (needs Playwright with Chromium)

Nothing leaves this machine for Google: every request to its script hosts is answered here.
"""
import json
import pathlib
import re
import sys
import urllib.parse

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OTHER = 'https://script.google.com/macros/s/AKfycbOTHER_sheet-0123456789/exec'
BAD = [
    'https://evil.example/macros/s/AKfycbOTHER/exec',                 # another host
    'http://script.google.com/macros/s/AKfycbOTHER/exec',             # not https
    'https://script.google.com.evil.example/macros/s/AKfycbOTHER/exec',
    'https://script.google.com/macros/s/AKfycbOTHER/exec?to=elsewhere',
    'https://script.google.com/macros/s/AKfycbOTHER/dev',
    'https://script.google.com/a/macros/school/s/AKfycbOTHER/exec/..',
    'javascript:alert(1)',
    '',
    123,
    None,
]

fails = []
count = 0


def check(cond, msg):
    global count
    count += 1
    print(('  ok: ' if cond else 'FAIL: ') + msg)
    if not cond:
        fails.append(msg)


def pages():
    """The pages that report: every page of the site with an awardTrainer()."""
    return sorted(p for p in ROOT.glob('*.html') if 'function awardTrainer()' in p.read_text(encoding='utf-8'))


def catalogue_slugs():
    """file name -> the slug under which the task lists of the two maps expect that trainer.
    A trainer can hang on both maps; the lists must then call it by one name."""
    out = {}
    for name in ('tasks-15-18.json', 'tasks-11-14.json'):
        cat = json.loads((ROOT / name).read_text(encoding='utf-8'))
        for g in cat['goals']:
            for t in g['tasks']:
                if not t['id'].startswith('t:') or 'url' not in t:
                    continue
                path = urllib.parse.urlparse(t['url']).path.strip('/') or 'index.html'
                assert out.get(path, t['id'][2:]) == t['id'][2:], f'{path}: the two task lists call this trainer by different names'
                out[path] = t['id'][2:]
    return out


def main():
    want = catalogue_slugs()
    listed = pages()
    check(len(listed) >= 17, f'{len(listed)} pages of the site report to the progress script')
    with sync_playwright() as p:
        br = p.chromium.launch()
        for path in listed:
            name = path.name
            src = path.read_text(encoding='utf-8')
            m = re.search(r"^const PROGRESS_URL = '(https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec)';$", src, re.M)
            if not m:
                check(False, f'{name}: the address of the progress script is declared as in every other page')
                continue
            builtin = m.group(1)
            ctx = br.new_context()
            pg = ctx.new_page()
            seen, errors, how = [], [], {'fetch': 'ok'}
            pg.on('pageerror', lambda e: errors.append(str(e)))

            def route(r):
                req = r.request
                seen.append((req.resource_type, req.url))
                if req.resource_type == 'script':
                    cb = urllib.parse.parse_qs(urllib.parse.urlparse(req.url).query).get('callback', ['x'])[0]
                    r.fulfill(status=200, content_type='text/javascript', body=cb + '({"ok":true});')
                elif how['fetch'] == 'fail':
                    r.abort()
                else:
                    r.fulfill(status=200, content_type='application/json', body='{"ok":true}')

            pg.route(re.compile(r'^https://script\.google(usercontent)?\.com/'), route)
            pg.goto('file://' + str(path))
            pg.wait_for_load_state('load')
            ready = pg.evaluate("typeof awardTrainer === 'function' && typeof __pUrl === 'function' && typeof __kid === 'function'")
            if not ready:
                check(False, f'{name}: the page has its progress functions')
                ctx.close()
                continue

            def send(kid):
                seen.clear()
                pg.evaluate("""k => {
                  if (k === false) localStorage.removeItem('meridian-kid'); else localStorage.setItem('meridian-kid', JSON.stringify(k));
                  __awardSent = false;
                  awardTrainer();
                  if (typeof reportQuiz === 'function') reportQuiz(1, 2, ['q1']);
                }""", kid)
                pg.wait_for_timeout(200)
                return [u for _, u in seen], [k for k, _ in seen]

            base = lambda u: u.split('?')[0]
            q = lambda u: urllib.parse.parse_qs(urllib.parse.urlparse(u).query)

            urls, _ = send(False)
            ok_none = not urls

            urls, _ = send({'name': 'Ada', 'code': '7342'})
            first = q(urls[0]) if urls else {}
            slug = first.get('id', [''])[0]
            ok_plain = (len(urls) >= 1 and all(base(u) == builtin for u in urls) and first.get('name') == ['Ada'] and first.get('code') == ['7342']
                        and first.get('action') == ['mark'] and first.get('type') == ['trainer'] and re.fullmatch(r'[a-z]+', slug or '') is not None)

            urls, _ = send({'name': 'Ada', 'code': '7342', 'api': OTHER})
            ok_other = len(urls) >= 1 and all(base(u) == OTHER for u in urls) and q(urls[0]).get('name') == ['Ada'] and q(urls[0]).get('id') == [slug]

            bad = []
            for b in BAD:
                urls, _ = send({'name': 'Ada', 'code': '7342', 'api': b})
                if not urls or any(base(u) != builtin for u in urls):
                    bad.append(b)

            how['fetch'] = 'fail'
            urls, kinds = send({'name': 'Ada', 'code': '7342', 'api': OTHER})
            pg.wait_for_timeout(300)
            urls, kinds = [u for _, u in seen], [k for k, _ in seen]
            tags = [u for k, u in zip(kinds, urls) if k == 'script']
            ok_tag = bool(tags) and all(base(u) == OTHER and 'callback=' in u for u in tags) and all(base(u) == OTHER for u in urls)
            how['fetch'] = 'ok'

            good = ok_none and ok_plain and ok_other and not bad and ok_tag and not errors
            detail = '' if good else f' [nothing without identity: {ok_none}; built-in address: {ok_plain}; own sheet: {ok_other}; refused addresses that got through: {bad}; fallback: {ok_tag}; errors: {errors[:1]}]'
            check(good, f'{name} ("{slug}"): no identity, nothing sent; a plain identity goes to the built-in address; an identity with its own sheet goes to that sheet, also by the script-tag fallback; {len(BAD)} improper addresses are ignored' + detail)
            if name in want:
                check(slug == want[name], f'{name}: it reports as "{slug}", the name under which the task lists of the maps expect it ("{want[name]}")')
            ctx.close()
        br.close()
    missing = sorted(set(want) - {p.name for p in listed})
    check(not missing, f'every trainer in the task lists of the 15-18 and 11-14 maps is a page that reports ({missing or "all " + str(len(want))})')
    print(f'\n{count} checks, failures: {len(fails)}')
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
