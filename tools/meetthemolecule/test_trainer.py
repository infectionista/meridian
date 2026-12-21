#!/usr/bin/env python3
"""Checks on Meet the Molecule (meetthemolecule.html), in a real browser.

    python3 tools/meetthemolecule/test_trainer.py

The page is walked from the first screen to a full score, on a computer and on a phone,
with a wrong answer before every right one. Checked on the way:
  - the chemistry the page carries: every formula against the atoms drawn, every atom's
    number of bonds, the count of weak bonds in ice, water and steam;
  - every stage can be finished, and says what was wrong when it is not;
  - what goes to the Science Map backend (the requests are caught here and never leave);
  - every class on the page has a rule, nothing scrolls sideways on a phone, the console is clean.
Pictures of each state are saved to the temp folder. Needs: pip install playwright; playwright install chromium.
"""
import json
import pathlib
import subprocess
import sys
import tempfile
import urllib.parse

from playwright.sync_api import sync_playwright

REPO = pathlib.Path(__file__).resolve().parents[2]
PAGE = 'file://' + str(REPO / 'meetthemolecule.html')
SHOTS = pathlib.Path(tempfile.gettempdir()) / 'meetthemolecule-shots'
SHOTS.mkdir(parents=True, exist_ok=True)
fails = []
WORDS = []          # every line of text met on the way, once, in the order met: written out for proofreading
RIGHT = [1, 2, 0, 1, 0, 2]


def check(cond, msg):
    print(('  ok: ' if cond else 'FAIL: ') + msg)
    if not cond:
        fails.append(msg)


class Walk:
    def __init__(self, browser, tag, width, height, kid=True):
        self.tag, self.phone = tag, width < 500
        self.ctx = browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=2 if width < 500 else 1)
        self.pg = self.ctx.new_page()
        self.errors, self.sent, self.unruled, self.sideways = [], [], set(), []
        self.pg.on('console', lambda m: self.errors.append(m.text) if m.type == 'error' else None)
        self.pg.on('pageerror', lambda e: self.errors.append('page error: ' + str(e)))
        self.pg.route('https://script.google.com/**', self._backend)      # the Science Map backend: answered here
        self.pg.goto(PAGE)
        if kid:
            self.pg.evaluate("localStorage.setItem('meridian-kid', JSON.stringify({name: 'Test Student', code: '0000'}))")
        self.pg.wait_for_timeout(600)

    def _backend(self, route):
        q = urllib.parse.parse_qs(urllib.parse.urlparse(route.request.url).query)
        self.sent.append({k: v[0] for k, v in q.items()})
        route.fulfill(status=200, content_type='application/json', body='{"ok":true}')

    def js(self, expr): return self.pg.evaluate(expr)
    def state(self): return self.js('({stage: __S().stage, done: __S().done, logged: [...__S().logged]})')
    def btn(self, text): self.pg.get_by_role('button', name=text, exact=True).first.click()
    def atom(self, i): self.pg.locator(f'#scene .at[data-i="{i}"] .hit').click(force=True)
    def pick(self, i): self.pg.locator('.picks .pick').nth(i).click()
    def toast(self): return self.pg.locator('#stageHost .toast').first.inner_text().strip()
    def text(self, sel): return self.pg.locator(sel).first.inner_text().replace('\n', '').strip()
    def n(self, sel): return self.pg.locator(sel).count()

    def look(self, name, wait=380):
        """A picture of the state, and the two checks that hold in every state."""
        self.pg.wait_for_timeout(wait)
        self.pg.locator('#stageHost').screenshot(path=str(SHOTS / f'{self.tag}_{name}.png'))
        for line in (self.pg.locator('#stageNote').inner_text() + '\n' + self.pg.locator('#stageHost').inner_text()).split('\n'):
            line = ' '.join(line.split())
            if line and line not in WORDS:
                WORDS.append(line)
        missing = self.js("""(() => {
            const sel = [];
            for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) sel.push(r.selectorText || (r.cssRules ? [...r.cssRules].map(x => x.selectorText).join(',') : '')); } catch (e) {} }
            const all = sel.join(' ');
            const used = new Set();
            document.querySelectorAll('.wrap *').forEach(el => el.classList.forEach(c => used.add(c)));
            return [...used].filter(c => !new RegExp('\\\\.' + c.replace(/[-]/g, '\\\\-') + '(?![\\\\w-])').test(all));
        })()""")
        self.unruled.update(missing)
        if self.phone and self.js('document.documentElement.scrollWidth > document.documentElement.clientWidth + 1'):
            self.sideways.append(name)

    def stage1(self):
        t = self.tag
        self.look('s1_water')
        self.pick(1)
        check('hydrogen' in self.toast() and self.n('.bigfml') == 0, f'{t} 1: HO2 for water is refused, and the hydrogens are named')
        self.pick(0)
        check(self.text('.bigfml') == 'H2O' and self.n('.good') == 1, f'{t} 1: H2O is accepted')
        self.look('s1_water_ok'); self.btn('Next molecule →')
        self.pick(2); check(self.text('.bigfml') == 'CO2', f'{t} 1: CO2 is accepted'); self.btn('Next molecule →')
        self.pick(0)
        check('carbon' in self.toast(), f'{t} 1: C6H2O for ethanol is refused, and the carbons are named')
        self.pick(1); check(self.text('.bigfml') == 'C2H6O', f'{t} 1: C2H6O is accepted'); self.look('s1_ethanol_ok'); self.btn('Next molecule →')
        self.pg.locator('.lightbtn').nth(1).click()
        check(self.n('#scene .at.lit') == 12 and self.n('#scene .at.dim') == 12, f'{t} 1: lighting up H in glucose marks twelve atoms and dims twelve')
        self.look('s1_glucose_lit')
        self.pick(2)
        st = self.state()
        check(self.text('.bigfml') == 'C6H12O6' and st['done']['1'] and 'parts' in st['logged'], f'{t} 1: C6H12O6 is accepted, the stage is done and the idea is logged')
        self.look('s1_glucose_ok'); self.btn('Stage 2 →')

    def stage2(self):
        t = self.tag
        self.look('s2_water')
        self.atom(0); self.look('s2_water_sel'); self.atom(2)
        check('left alone' in self.toast() and self.n('#scene .cb.made') == 0, f'{t} 2: H cannot hold H in water, and the page says why')
        self.atom(0); self.atom(1)
        check(self.n('#scene .cb.made') == 1 and self.text('#handsLeft') == '2', f'{t} 2: H and O join; two hands are left')
        self.atom(0)
        check('no free hand' in self.toast(), f'{t} 2: an atom with no free hand cannot be picked')
        self.atom(1); self.atom(2)
        check(self.text('.bigfml') == 'H2O' and self.n('#scene .hand') == 0, f'{t} 2: water is built, no hand is left free')
        self.look('s2_water_ok'); self.btn('Next molecule →')
        for i in (1, 2, 3, 4):
            self.atom(0); self.atom(i)
        check(self.text('.bigfml') == 'CH4' and self.n('#scene .cb.made') == 4, f'{t} 2: methane is built with four bonds')
        self.look('s2_methane_ok'); self.btn('Next molecule →')
        self.atom(0); self.atom(2)
        check('left alone' in self.toast(), f'{t} 2: O cannot hold O in carbon dioxide')
        self.atom(0); self.atom(1)
        check('once more' in self.toast() and self.n('#scene .cb.made') == 1, f'{t} 2: after one shared pair the page asks for the second')
        self.look('s2_co2_half')
        self.atom(1); self.atom(0); self.atom(1); self.atom(2); self.atom(2); self.atom(1)
        st = self.state()
        check(self.text('.bigfml') == 'CO2' and self.n('#scene .cb.made') == 4 and st['done']['2'] and 'share' in st['logged'],
              f'{t} 2: carbon dioxide has two double bonds; the stage is done')
        self.look('s2_co2_ok'); self.btn('Stage 3 →')

    def stage3(self):
        t = self.tag
        self.look('s3_one')
        self.atom('aH0')
        check('weakly' in self.toast() and self.n('#scene .pm') == 0, f'{t} 3: hydrogen is not the atom that pulls harder')
        self.atom('aO')
        check(self.n('#scene .pm.neg') == 1 and self.n('#scene .pm.pos') == 2, f'{t} 3: oxygen gets the minus, both hydrogens a plus')
        self.look('s3_one_ok'); self.btn('Next →')
        self.look('s3_two')
        self.atom('bO')
        check('push' in self.toast() and self.n('#weakBond') == 0, f'{t} 3: minus does not stick to minus')
        self.atom('bH0' if self.phone else 'bH1')
        check(self.n('#weakBond') == 1, f'{t} 3: an H of one molecule sticks to the O of the other')
        self.look('s3_two_ok', 1500); self.btn('Next →')
        check(self.text('#nWeak') == '8' and self.text('#nCov') == '14' and self.n('.picks') == 0, f'{t} 3: ice has 8 weak bonds and 14 covalent ones; no question yet')
        self.look('s3_ice')
        self.pg.locator('#heat-water').click()
        check(self.text('#nWeak') == '4' and self.text('#nCov') == '14', f'{t} 3: water keeps 4 weak bonds and all 14 covalent ones')
        self.look('s3_water', 1500)
        self.pg.locator('#heat-steam').click()
        check(self.text('#nWeak') == '0' and self.text('#nCov') == '14' and self.n('#scene .hbond') == 0, f'{t} 3: steam has no weak bonds and still 14 covalent ones')
        self.look('s3_steam', 1500)
        self.pick(1)
        check('H–O–H' in self.toast() and not self.state()['done']['3'], f'{t} 3: "the strong bonds break" is refused')
        self.pick(0)
        st = self.state()
        check(st['done']['3'] and 'stick' in st['logged'], f'{t} 3: the stage is done and the idea is logged')
        self.pg.locator('#heat-ice').click()
        check(self.text('#nWeak') == '8', f'{t} 3: cooled again, the 8 weak bonds are back')
        self.look('s3_done', 1500); self.btn('Stage 4 →')

    def stage4(self):
        t = self.tag
        self.look('s4_start')
        self.atom('O1'); self.atom('O2')
        check('Only one O' in self.toast() and self.text('#nWater') == '0', f'{t} 4: two O cannot leave')
        self.look('s4_sel')
        self.atom('H1'); self.atom('H2')
        check(self.text('#nWater') == '1' and self.text('#nBlocks') == '2' and self.n('#scene .hx') == 2, f'{t} 4: H + OH leave, one water, two blocks joined')
        self.look('s4_joined', 1500)
        self.btn('Add another block'); self.look('s4_added', 700)
        check(self.n('#scene .hit') == 0, f'{t} 4: after the first join the atoms are no longer buttons')
        self.btn('Join them'); self.btn('Add another block'); self.btn('Join them')
        check(self.text('#nWater') == '3' and self.text('#nBlocks') == '4' and self.n('#scene .wat') == 3, f'{t} 4: four blocks, three waters')
        self.look('s4_four', 1500)
        self.pick(0)
        check('Count the joins' in self.toast() and not self.state()['done']['4'], f'{t} 4: "10 waters for 10 blocks" is refused')
        self.pick(1)
        st = self.state()
        check(st['done']['4'] and 'chain' in st['logged'], f'{t} 4: 9 is accepted; the stage is done')
        self.look('s4_done')
        self.btn('Run it backwards: put one water back')
        check(self.text('#nWater') == '2' and self.text('#nBlocks') == '3', f'{t} 4: putting a water back breaks one link')
        self.look('s4_back', 1500)
        self.btn('Join them again')
        check(self.text('#nWater') == '3' and self.state()['done']['4'], f'{t} 4: joined again')
        self.btn('Quiz →')

    def quiz(self):
        t = self.tag
        self.look('s5_quiz')
        for qi in range(6):
            self.pg.locator(f'input[name="q{qi}"]').nth(0).check()
        self.btn('Check my answers')
        check(self.text('#scoreBand').startswith('2 / 6'), f'{t} quiz: all first answers score 2 of 6')
        check(self.sent[-1].get('type') == 'quiz' and self.sent[-1].get('id') == 'meetthemolecule:2/6:1,2,4,6', f'{t} quiz: the attempt is reported with the questions missed — {self.sent[-1].get("id")}')
        check(not any(s.get('type') == 'trainer' for s in self.sent), f'{t} quiz: nothing is awarded for 2 of 6')
        self.look('s5_wrong'); self.btn('Try again')
        for qi, a in enumerate(RIGHT):
            self.pg.locator(f'input[name="q{qi}"]').nth(a).check()
        self.btn('Check my answers')
        self.pg.wait_for_timeout(300)
        st = self.state()
        check(self.text('#scoreBand').startswith('6 / 6') and all(st['done'].values()) and len(st['logged']) == 4, f'{t} quiz: 6 of 6, every stage ticked, four ideas logged')
        marks = [s for s in self.sent if s.get('type') == 'trainer']
        check(len(marks) == 1 and marks[0]['id'] == 'meetthemolecule' and marks[0]['name'] == 'Test Student', f'{t} quiz: the trainer is marked once, as meetthemolecule')
        check(self.pg.locator('#logDone').is_visible(), f'{t}: the closing line under the ideas is shown')
        self.look('s5_done')

    def finish(self):
        check(not self.errors, f'{self.tag}: the console is clean' + ('' if not self.errors else f' — {self.errors[:3]}'))
        check(not self.unruled, f'{self.tag}: every class on the page has a rule in the style sheet' + ('' if not self.unruled else f' — {sorted(self.unruled)}'))
        if self.phone:
            check(not self.sideways, f'{self.tag}: nothing scrolls sideways' + ('' if not self.sideways else f' — {self.sideways}'))
        self.ctx.close()


def chemistry(browser):
    """What the page claims, recounted from what it draws."""
    w = Walk(browser, 'chem', 1100, 800)
    js = w.js
    counts = js("""S1.map(t => { const c = {}; MOL[t.mol].a.forEach(a => c[a[0]] = (c[a[0]] || 0) + 1);
        return [t.opts[t.a], MOL[t.mol].f, JSON.stringify(c) === JSON.stringify(parseF(t.opts[t.a])) || Object.keys(c).every(k => c[k] === parseF(t.opts[t.a])[k])]; })""")
    check(all(a == f and ok for a, f, ok in counts) and len(counts) == 4, f'stage 1: each right answer is the formula of the molecule drawn, atom for atom — {[c[0] for c in counts]}')
    check(js("S1.every(t => new Set(t.opts).size === 3 && t.opts.every(o => /^[CHON0-9]+$/.test(o)))"), 'stage 1: three different formulas to choose from each time')
    hands = js("""S2.map(t => t.at.every((a, i) => Object.entries(t.want).reduce((s, [k, n]) => s + (k.split('-').map(Number).includes(i) ? n : 0), 0) === ELS[a[0]].hands)
        && JSON.stringify(parseF(t.f)) === JSON.stringify(t.at.reduce((c, a) => (c[a[0]] = (c[a[0]] || 0) + 1, c), {}) ) || Object.keys(parseF(t.f)).every(k => parseF(t.f)[k] === t.at.filter(a => a[0] === k).length))""")
    check(all(hands) and len(hands) == 3, 'stage 2: in every molecule to build, each atom uses exactly its number of hands (H 1, O 2, C 4)')
    check(js("[ELS.H.hands, ELS.O.hands, ELS.N.hands, ELS.C.hands].join()") == '1,2,3,4', 'the hands of H, O, N, C are 1, 2, 3, 4')
    check(js("['ice','water','steam'].map(k => heatBonds(HEAT[k]).length).join()") == '8,4,0', 'stage 3: 8 weak bonds in the ice, 4 in the water, none in the steam')
    check(js("Object.values(HEAT).every(l => l.length === 7)"), 'stage 3: the same seven molecules in all three pictures')
    check(js("QUIZ.length") == 6 and js("QUIZ.map(q => q.a)") == RIGHT and js("QUIZ.every(q => q.opts.length === 3 && q.why.length > 20)"), 'quiz: six questions, three answers each, an explanation for every one')
    line = subprocess.run([sys.executable, str(REPO / 'tools/beyondtheformula/gen_mols.py'), '--print'], capture_output=True, text=True).stdout.strip()
    made = json.loads(line[len('const MOL = '):-1])
    mine = js("MOL")
    check(sorted(mine) == ['co2', 'ethanol', 'glucose', 'water'] and all(mine[k] == made[k] for k in mine), 'the four molecules drawn are the ones tools/beyondtheformula/gen_mols.py makes')
    links = js("[...document.querySelectorAll('a[href^=\"https://meridian-one-jet.vercel.app/\"]')].map(a => a.getAttribute('href').split('/').pop())")
    check(links and all((REPO / l).exists() for l in links), f'every link to the site points at a page in the repository — {sorted(set(links))}')
    w.ctx.close()


def extras(browser):
    # not signed in: the quiz works and nothing is sent
    w = Walk(browser, 'anon', 1100, 800, kid=False)
    w.pg.locator('#segStages button').nth(4).click()
    for qi, a in enumerate(RIGHT):
        w.pg.locator(f'input[name="q{qi}"]').nth(a).check()
    w.btn('Check my answers')
    w.pg.wait_for_timeout(300)
    check(w.text('#scoreBand').startswith('6 / 6') and 'Sign in' in w.text('#scoreBand') and not w.sent, 'not signed in: a full score is shown, and nothing is sent')
    # the keyboard reaches the atoms
    w.pg.locator('#segStages button').nth(1).click()
    w.pg.locator('#scene .at[data-i="0"] .hit').focus()
    w.pg.keyboard.press('Enter')
    check(w.n('#scene .at.sel') == 1 and w.js("document.activeElement.closest('[data-i]').getAttribute('data-i')") == '0', 'keyboard: Enter picks an atom, and the focus stays on it')
    w.pg.locator('#scene .at[data-i="1"] .hit').focus()
    w.pg.keyboard.press(' ')
    check(w.n('#scene .cb.made') == 1, 'keyboard: Space on a second atom joins the two')
    # Start over
    w.btn('Start over')
    st = w.state()
    check(st['stage'] == 1 and not any(st['done'].values()) and not st['logged'], 'Start over: back to stage 1, nothing ticked')
    w.finish()


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        chemistry(browser)
        for tag, wd, ht in (('desktop', 1280, 900), ('phone', 390, 844)):
            w = Walk(browser, tag, wd, ht)
            w.stage1(); w.stage2(); w.stage3(); w.stage4(); w.quiz(); w.finish()
        extras(browser)
        browser.close()
    (SHOTS / 'alltext.txt').write_text('\n'.join(WORDS) + '\n', encoding='utf-8')
    print(f'\npictures and alltext.txt: {SHOTS}')
    print('all checks passed' if not fails else f'FAILURES: {len(fails)}')
    for f in fails:
        print(' -', f)
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
