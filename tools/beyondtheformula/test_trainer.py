#!/usr/bin/env python3
"""Play Beyond the Formula through in a real browser, on a desktop and on a phone.

The walk goes through every stage twice over: once giving a wrong answer first wherever a
wrong answer is possible, and checking that the page then says something and does not move on;
then giving the right one. Along the way the test checks that
  - no stage is ticked before its task is done, and all six are ticked at the end,
  - the seven ideas are collected in order,
  - the two views of a molecule (all atoms / skeleton) really switch,
  - Core and Deeper differ as promised: the deeper layer, eleven questions instead of six,
  - what is sent to the Science Map is what the map expects (the requests are caught here,
    nothing reaches the real sheet),
  - every class used in the page has a rule in its style sheet,
  - nothing scrolls sideways on a phone, and the console stays clean,
and it saves a picture of every state to look at (the folder is printed at the end).

    node tools/beyondtheformula/check_page.js        # the chemistry, without a browser
    python3 tools/beyondtheformula/test_trainer.py

It also checks that the molecules the page carries are the ones gen_mols.py makes.

Needs: pip install playwright pillow; playwright install chromium.
"""
import pathlib
import subprocess
import sys
import tempfile
import urllib.parse

from playwright.sync_api import sync_playwright

REPO = pathlib.Path(__file__).resolve().parents[2]
PAGE = 'file://' + str(REPO / 'beyondtheformula.html')
SHOTS = pathlib.Path(tempfile.gettempdir()) / 'beyondtheformula-shots'
SHOTS.mkdir(parents=True, exist_ok=True)
fails = []
WORDS = []          # every line of text met on the way, once, in the order met: written out for proofreading


def check(cond, msg):
    print(('  ok: ' if cond else 'FAIL: ') + msg)
    if not cond:
        fails.append(msg)


class Walk:
    def __init__(self, browser, tag, width, height, deep=False, kid=True):
        self.tag, self.phone, self.deep = tag, width < 500, deep
        self.ctx = browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=2 if width < 500 else 1)
        self.pg = self.ctx.new_page()
        self.errors, self.sent, self.unruled, self.sideways = [], [], set(), []
        self.pg.on('console', lambda m: self.errors.append(m.text) if m.type == 'error' else None)
        self.pg.on('pageerror', lambda e: self.errors.append('page error: ' + str(e)))
        # the Science Map backend: catch every request, answer it here
        self.pg.route('https://script.google.com/**', self._backend)
        self.pg.goto(PAGE + ('#deeper' if deep else ''))
        if kid:
            self.pg.evaluate("localStorage.setItem('meridian-kid', JSON.stringify({name: 'Test Student', code: '0000'}))")
        self.pg.wait_for_timeout(700)

    def _backend(self, route):
        q = urllib.parse.parse_qs(urllib.parse.urlparse(route.request.url).query)
        self.sent.append({k: v[0] for k, v in q.items()})
        route.fulfill(status=200, content_type='application/json', body='{"ok":true}')

    # ---- small moves
    def js(self, expr): return self.pg.evaluate(expr)
    def state(self): return self.js('({stage: __S().stage, done: __S().done, logged: [...__S().logged]})')
    def btn(self, text): self.pg.get_by_role('button', name=text, exact=True).first.click()
    def atom(self, i): self.pg.locator(f'#scene .at[data-i="{i}"] .hit').click(force=True)
    def pick(self, i): self.pg.locator('.picks .pick').nth(i).click()
    def toast(self): return self.pg.locator('#stageHost .toast').first.inner_text().strip()
    def has_done(self): return self.pg.locator('#stageHost .donebar').count() > 0

    def look(self, name):
        """A picture of the state, and the two checks that hold in every state."""
        self.pg.wait_for_timeout(380)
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

    # ---- the stages
    def stage1(self):
        t = self.tag
        note = self.pg.locator('#stageNote').inner_text()
        check('FROM MEET THE MOLECULE' in note.upper() and 'NEW HERE' in note.upper() and 'Stage 1 · Balance' in note,
              f'{t} 1: the stage says what it takes from Meet the Molecule and what it adds')
        self.look('s1_big')
        self.pick(0)
        check('one molecule' in self.toast() and not self.has_done(), f'{t} 1: 6 hydrogens is one molecule of ethanol, not two')
        self.pick(1)
        check('Multiply' in self.toast() and not self.has_done(), f'{t} 1: 8 is refused, with the way to get it right')
        self.pick(2)
        check(self.has_done() and self.pg.locator('#ethA .at').count() == 9 and self.pg.locator('#ethB .at').count() == 9, f'{t} 1: 12 is accepted; two ethanol molecules of nine atoms each are drawn')
        self.look('s1_big_ok'); self.btn('Next →')
        self.pick(0)
        check('Oxygen: 2 went in and 4 came out' in self.toast() and self.pg.locator('#ledger tr.unbal').count() == 1, f'{t} 1: one O2 leaves the oxygen row unbalanced, and only that row')
        self.pick(2)
        check('Oxygen: 6 went in and only 4 came out' in self.toast() and not self.has_done(), f'{t} 1: three O2 is refused too')
        self.look('s1_burn_wrong')
        self.pick(1)
        check(self.pg.locator('#ledger tr.bal').count() == 3 and self.has_done() and not self.state()['done']['1'], f'{t} 1: two O2 balances methane burning; the stage is not done yet')
        self.look('s1_burn_ok'); self.btn('Next →')
        self.pick(0)
        check('only 4 came out' in self.toast() and self.pg.locator('#ledger tr.unbal').count() == 3, f'{t} 1: one ethanol leaves all three rows of the ledger unbalanced')
        self.pick(2)
        check('8 came out' in self.toast() and not self.state()['done']['1'], f'{t} 1: three ethanol is refused too')
        self.look('s1_yeast_wrong')
        self.pick(1)
        st = self.state()
        check(self.pg.locator('#ledger tr.bal').count() == 3 and st['done']['1'] and st['logged'] == ['parts'], f'{t} 1: two ethanol balances every row; stage ticked, first idea collected')
        self.look('s1_yeast_ok'); self.btn('Next stage →')

    def stage2(self):
        self.look('s2_h2')
        self.atom(0); self.atom(1)
        check(self.has_done() and self.pg.locator('#scene .fullring').count() == 2, f'{self.tag} 2: two hydrogens share a pair and both shells are full')
        self.btn('Next molecule →')
        self.atom(1); self.atom(2); self.atom(1); self.atom(0)             # the two H joined to each other: a dead end
        check('Hydrogen is full' in self.toast() and not self.has_done(), f'{self.tag} 2: H–H leaves nothing for oxygen, and the page says so')
        self.look('s2_h2o_deadend')
        self.pg.locator('#scene .bondhit').first.click(force=True)         # undo by tapping the bond
        check(self.js('Object.keys(__S().s2.bonds).length') == 0, f'{self.tag} 2: tapping a bond undoes it')
        self.atom(0); self.atom(1); self.atom(0); self.atom(2)
        check(self.has_done(), f'{self.tag} 2: water is built'); self.look('s2_h2o_ok'); self.btn('Next molecule →')
        for k in (1, 2, 3): self.atom(0); self.atom(k)
        check(self.has_done(), f'{self.tag} 2: ammonia is built'); self.look('s2_nh3_ok'); self.btn('Next molecule →')
        self.atom(1); self.atom(0); self.atom(1); self.atom(2)
        check(not self.has_done(), f'{self.tag} 2: O–C–O with single bonds is not accepted')
        self.look('s2_co2_single')
        self.atom(1); self.atom(0); self.atom(1); self.atom(2)
        st = self.state()
        check(self.has_done() and 'share' in st['logged'] and self.pg.locator('#covTable tr.on').count() == 4, f'{self.tag} 2: O=C=O is accepted and the table of bonds is complete')
        self.look('s2_co2_ok'); self.btn('Next molecule →')
        self.atom(0); self.atom(2)
        self.btn('Joined — now the hydrogens →')
        check('Not one piece' in self.toast(), f'{self.tag} 2: hydrogens wait until the three big atoms are one piece')
        self.atom(2); self.atom(1); self.btn('Joined — now the hydrogens →')
        for i in (0, 0, 0, 0): self.atom(i)
        check('full shell' in self.toast() and self.js('__S().s2.hs.length') == 3, f'{self.tag} 2: a fourth hydrogen on a full carbon is refused')
        self.look('s2_big_fill3')
        self.pg.locator('#scene .at[data-h="0"] .hit').click(force=True)
        check(self.js('__S().s2.hs.length') == 2, f'{self.tag} 2: tapping a hydrogen takes it back')
        for i in (0, 2, 2, 1): self.atom(i)
        st = self.state()
        check(self.js('__S().s2.built') == 'ethanol' and st['done']['2'] and st['logged'][-1] == 'isomer' and self.pg.locator('.isocard.mine .isoname').inner_text().startswith('ethanol'),
              f'{self.tag} 2: ethanol is recognised, shown beside dimethyl ether, stage ticked')
        self.look('s2_big_ok'); self.btn('Next stage →')

    def stage3(self):
        self.look('s3_hh'); self.pick(1)
        check('Neither can win' in self.toast() and not self.has_done(), f'{self.tag} 3: a lopsided H–H is refused')
        self.pick(0); check(self.has_done(), f'{self.tag} 3: H–H shares equally'); self.look('s3_hh_ok'); self.btn('Next pair →')
        self.pick(2); check('3.4' in self.toast(), f'{self.tag} 3: O–H the wrong way round is refused, with the numbers')
        self.pick(1); check(self.pg.locator('#scene .chg').count() == 2, f'{self.tag} 3: O–H gets its two partial charges')
        self.look('s3_oh_ok'); self.btn('Next pair →')
        self.pick(1); check('takes everything' in self.toast(), f'{self.tag} 3: "a little closer" is not enough for sodium and chlorine')
        self.pick(2); check(self.pg.locator('#tugRows li').count() == 3, f'{self.tag} 3: three kinds of bond listed'); self.look('s3_nacl_ok')
        if self.deep:
            check('2.23' in self.pg.locator('.deeper').inner_text(), f'{self.tag} 3: with the pairs found, the deeper layer shows the table of gaps')
        self.btn('Between molecules →')
        tg = self.js('MOL.ethwater.tags')
        self.atom(4); self.atom(tg['wo'])
        check('sits on a carbon' in self.toast(), f'{self.tag} 3: a hydrogen on carbon is refused as partner of a hydrogen bond')
        self.atom(tg['eo']); self.atom(tg['wo'])
        check('Like charges' in self.toast(), f'{self.tag} 3: two oxygens repel')
        self.atom(tg['eh']); self.atom(tg['eo'])
        check('same molecule' in self.toast(), f'{self.tag} 3: both atoms in one molecule is not an answer')
        self.look('s3_hb_wrong')
        self.atom(tg['eh']); self.atom(tg['wo'])
        st = self.state()
        check(self.pg.locator('#scene .hbond').count() == 1 and st['done']['3'] and st['logged'][-1] == 'pull', f'{self.tag} 3: the hydrogen bond is drawn; stage ticked')
        self.look('s3_hb_ok'); self.btn('Next stage →')

    def stage4(self):
        self.look('s4_eth_full')
        check(self.pg.locator('.picks').count() == 0, f'{self.tag} 4: the question waits for the skeleton view')
        self.btn('Groups'); self.look('s4_eth_groups'); self.btn('Skeleton')
        self.pick(2); check('no letter' in self.toast(), f'{self.tag} 4: three carbons for ethanol is refused')
        self.pick(1); self.look('s4_eth_ok'); self.btn('Next →')
        check(self.js("document.querySelector('#scene .mol').classList.contains('full')"), f'{self.tag} 4: glucose opens with every atom')
        self.btn('Skeleton')
        check(self.js("document.querySelector('#scene .mol').classList.contains('skel') && getComputedStyle(document.querySelector('#scene .only-full')).pointerEvents === 'none'"),
              f'{self.tag} 4: the skeleton view hides the balls without redrawing')
        self.look('s4_glc_skel')
        self.pick(2); check('letter' in self.toast(), f'{self.tag} 4: six carbons in the ring is refused')
        self.pick(1); self.btn('Next →')
        for k, a in enumerate(self.js('HIDDEN.map(q => q.ans)')):
            self.pick((a + 1) % 4)
            check('double line counts twice' in self.toast() and not self.has_done(), f'{self.tag} 4: hidden hydrogens, carbon {k + 1}: a wrong count is refused')
            self.look(f's4_hid{k}')
            self.pick(a); self.btn('Next carbon →' if k < 3 else 'Show every atom →')
        check(self.state()['logged'][-1] == 'skeleton' and self.pg.locator('#scene .glowp').count() == 4, f'{self.tag} 4: tryptophan with its three groups marked')
        self.look('s4_trp_full'); self.btn('Skeleton'); self.look('s4_trp_skel'); self.btn('Follow it to serotonin →')
        self.pick(0); check('stays at 12' in self.toast(), f'{self.tag} 4: C11H13N2O3 is refused, with the reason')
        self.pick(1); self.look('s4_step1_ok'); self.btn('Step 2 →')
        self.look('s4_step2')
        self.pick(0); check('two oxygens' in self.toast(), f'{self.tag} 4: C10H12N2O3 is refused, with the reason')
        self.pick(2); self.look('s4_step2_ok'); self.btn('One last question →')
        self.pick(0); check('both groups' in self.toast(), f'{self.tag} 4: serotonin is not an amino acid')
        self.pick(1); self.look('s4_amine'); self.btn('Finish →')
        st = self.state()
        check(st['done']['4'] and st['logged'][-1] == 'books' and self.pg.locator('#ledger4 tr.bal').count() == 4, f'{self.tag} 4: the ledger balances for C, H, N and O; stage ticked')
        self.look('s4_done'); self.btn('Next stage →')

    def stage5(self):
        self.look('s5_sugar1'); self.btn('Join the next glucose')
        check(self.pg.get_by_role('button', name='Join the next glucose').count() == 0, f'{self.tag} 5: the question comes before the next join')
        self.pick(0); check('nothing lost' in self.toast(), f'{self.tag} 5: C12H24O12 is refused')
        self.look('s5_sugar2'); self.pick(1); self.btn('Join the next glucose'); self.btn('Join the next glucose')
        check('C24H42O21' in self.pg.locator('#chainLedger').inner_text().replace('\n', ''), f'{self.tag} 5: four glucose joined are C24H42O21')
        self.look('s5_sugar4'); self.btn('Next chain →')
        self.btn('Join the next amino acid'); self.pick(3); check('backbone' in self.toast(), f'{self.tag} 5: the side chains do not make the link')
        self.look('s5_protein2'); self.pick(2); self.btn('Join the next amino acid'); self.btn('Join the next amino acid')
        check(self.pg.locator('#scene .pep').count() == 3, f'{self.tag} 5: four amino acids, three peptide bonds')
        self.look('s5_protein4'); self.btn('Next chain →')
        self.look('s5_plastic1'); self.btn('Join the next ethene'); self.pick(0); check('nothing was squeezed out' in self.toast(), f'{self.tag} 5: no water leaves in an addition')
        self.look('s5_plastic2'); self.pick(3)
        st = self.state()
        check(st['done']['5'] and st['logged'][-1] == 'chain' and len(st['logged']) == 7, f'{self.tag} 5: three chains done; all seven ideas collected')
        self.btn('Join the next ethene'); self.btn('Join the next ethene'); self.look('s5_plastic4')
        self.btn('To the quiz →')

    def quiz(self):
        n = 11 if self.deep else 6
        answers = self.js('quizList().map(q => q.a)')
        check(len(answers) == n and self.pg.locator('.q').count() == n, f'{self.tag} quiz: {n} questions')
        for qi, a in enumerate(answers):
            self.pg.locator(f'input[name="q{qi}"]').nth((a + 1) % 4 if qi == 2 else a).check()
        self.btn('Check my answers')
        check(f'{n - 1} / {n}' in self.pg.locator('#scoreBand').inner_text() and not self.state()['done']['6'], f'{self.tag} quiz: one wrong answer is not a pass')
        self.look('quiz_one_wrong')
        self.btn('Try again')
        for qi, a in enumerate(answers):
            self.pg.locator(f'input[name="q{qi}"]').nth(a).check()
        self.btn('Check my answers')
        self.pg.wait_for_timeout(400)
        st = self.state()
        check(all(st['done'].values()) and 'Saved to your Science Map' in self.pg.locator('#scoreBand').inner_text(), f'{self.tag} quiz: a full score ticks the last stage')
        self.look('quiz_all')
        slug = 'beyondtheformula-deep' if self.deep else 'beyondtheformula'
        quiz = [s['id'] for s in self.sent if s.get('type') == 'quiz']
        award = [s['id'] for s in self.sent if s.get('type') == 'trainer']
        check(quiz == [f'{slug}:{n - 1}/{n}:3', f'{slug}:{n}/{n}:ok'], f'{self.tag} quiz: both attempts logged as {slug}, the failed one naming question 3')
        check(award == ['beyondtheformula'] and all(s.get('name') == 'Test Student' and s.get('action') == 'mark' for s in self.sent), f'{self.tag} quiz: the trainer is awarded once, as "beyondtheformula"')

    def run(self):
        self.stage1(); self.stage2(); self.stage3(); self.stage4(); self.stage5(); self.quiz()
        self.pg.screenshot(path=str(SHOTS / f'{self.tag}_page_end.png'), full_page=True)
        check(not self.errors, f'{self.tag}: the console stays clean' + ('' if not self.errors else f' — {self.errors[:3]}'))
        check(not self.unruled, f'{self.tag}: every class on the page has a rule in the style sheet' + ('' if not self.unruled else f' — {sorted(self.unruled)}'))
        if self.phone:
            check(not self.sideways, f'{self.tag}: nothing scrolls sideways' + ('' if not self.sideways else f' — {self.sideways}'))


def extras(browser):
    """What the walks do not reach: the depth switch, Start over, the keyboard, a visitor who is not signed in."""
    w = Walk(browser, 'x', 1280, 900, kid=False)
    pg = w.pg
    check(w.js('__deep()') is False and pg.locator('.deeper').count() == 0, 'depth: a plain address opens on Core, with no deeper layer')
    w.btn('Deeper')
    check(w.js('__deep()') and pg.locator('.deeper').count() == 1 and w.js("localStorage.getItem('btf-depth')") == 'deeper', 'depth: the switch shows the deeper layer and is remembered')
    for n in range(2, 6):
        pg.locator('#segStages button').nth(n - 1).click()
        check(pg.locator('.deeper').count() == 1 and len(pg.locator('.deeper').inner_text()) > 250, f'depth: stage {n} has a deeper layer')
        w.look(f'deeper_s{n}')
    pg.locator('#segStages button').nth(2).click()
    check('0.35' not in pg.locator('.deeper').inner_text(), 'depth: the table of gaps is held back until the three pairs are found')
    pg.locator('#segStages button').nth(5).click()
    check(pg.locator('.q').count() == 11 and 'Eleven questions' in pg.locator('#stageNote').inner_text(), 'depth: the quiz grows to eleven questions')
    w.btn('Core')
    check(pg.locator('.q').count() == 6 and pg.locator('.deeper').count() == 0, 'depth: back to six')
    # not signed in: a full score sends nothing and says how to have it recorded
    for qi, a in enumerate(w.js('quizList().map(q => q.a)')):
        pg.locator(f'input[name="q{qi}"]').nth(a).check()
    w.btn('Check my answers')
    check(not w.sent and 'Sign in on the Science Map' in pg.locator('#scoreBand').inner_text(), 'a visitor who is not signed in: nothing is sent')
    w.btn('Now go deeper →')
    st = w.state()
    check(w.js('__deep()') and st['stage'] == 1, 'after a full core score the page offers the deeper layer, from stage 1')
    # Start over keeps the depth, forgets the progress
    pg.locator('#segStages button').nth(1).click(); w.atom(0); w.atom(1)
    w.btn('Start over')
    st = w.state()
    check(st['stage'] == 1 and not any(st['done'].values()) and not st['logged'] and w.js('__deep()'), 'Start over: progress gone, depth kept')
    # the keyboard: an atom can be reached and pressed, and focus stays on it
    pg.locator('#segStages button').nth(1).click()
    pg.locator('#scene .at[data-i="0"] .hit').focus(); pg.keyboard.press('Enter')
    check(w.js("document.activeElement && document.activeElement.closest('[data-i]') && document.activeElement.closest('[data-i]').getAttribute('data-i')") == '0'
          and w.js('__S().s2.sel') == 0, 'keyboard: Enter picks an atom and the focus stays on it')
    pg.locator('#scene .at[data-i="1"] .hit').focus(); pg.keyboard.press(' ')
    check(w.js('!!__S().s2.ok.h2'), 'keyboard: Space on the second atom makes the bond')
    # the address: #deeper switches the layer on (this is how the Science Map 15–18 links here)
    w2 = Walk(browser, 'x2', 1280, 900, deep=True, kid=False)
    check(w2.js('__deep()') and w2.pg.locator('.deeper').count() == 1, 'address: …#deeper opens with the deeper layer')
    check(not w.errors and not w2.errors, 'extras: the console stays clean')


def main():
    r = subprocess.run([sys.executable, str(REPO / 'tools/beyondtheformula/gen_mols.py'), '--check'], capture_output=True, text=True)
    check(r.returncode == 0, 'the molecules in the page are the ones gen_mols.py makes')
    with sync_playwright() as p:
        br = p.chromium.launch()
        Walk(br, 'desktop', 1280, 900).run()
        Walk(br, 'phone', 390, 844).run()
        Walk(br, 'deeper', 1280, 900, deep=True).run()
        extras(br)
        br.close()
    (SHOTS / 'alltext.txt').write_text('\n'.join(WORDS) + '\n', encoding='utf-8')
    print(f'\npictures and alltext.txt: {SHOTS}')
    print(f'{len(fails)} check(s) FAILED' if fails else 'all checks passed')
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
