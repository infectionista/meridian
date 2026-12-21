#!/usr/bin/env python3
"""Coordinates for the molecules of Beyond the Formula (beyondtheformula.html); Meet the Molecule draws four of them.

Heavy atoms are placed by hand (hexagon / pentagon geometry, bond length 1);
hydrogens are added from the valence rule H1 O2 N3 C4, into the free angle.
Screen coordinates: x right, y down, angles clockwise from east.
Every molecule is checked as it is built: its atoms must add up to the formula
PubChem gives for it, every atom must have its full number of bonds, and no two
atoms may sit on top of each other.

The page carries the result as one line, `const MOL = {...};`.

    python3 tools/beyondtheformula/gen_mols.py            # check: is the page's line what this file makes?
    python3 tools/beyondtheformula/gen_mols.py --patch    # write this file's molecules into the page
    python3 tools/beyondtheformula/gen_mols.py --print    # print the line

To move an atom or add a molecule: change it here, run with --patch, then run the
two tests (see README.md). Do not edit the line in the page by hand.
"""
import math, json, sys

VAL = {'H': 1, 'C': 4, 'N': 3, 'O': 2}

def u(deg, r=1.0):
    a = math.radians(deg)
    return (r * math.cos(a), r * math.sin(a))

def ang(dx, dy):
    return math.degrees(math.atan2(dy, dx)) % 360

class Mol:
    def __init__(self, name, formula, cid, hlen=0.76, cross=False):
        self.name, self.formula, self.cid = name, formula, cid
        self.atoms, self.bonds, self.rings = [], [], {}
        self.hlen, self.cross = hlen, cross
        self.hdirs = {}          # heavy atom index -> explicit list of H angles
        self.tags = {}           # name -> atom index, for the page to point at

    def add(self, el, x, y, tag=None):
        self.atoms.append({'el': el, 'x': x, 'y': y})
        i = len(self.atoms) - 1
        if tag: self.tags[tag] = i
        return i

    def at(self, i):
        a = self.atoms[i]; return (a['x'], a['y'])

    def off(self, i, deg, r=1.0, el='C', tag=None):
        x, y = self.at(i); dx, dy = u(deg, r)
        j = self.add(el, x + dx, y + dy, tag)
        return j

    def bond(self, i, j, o=1, ring=None):
        self.bonds.append([i, j, o] + ([ring] if ring else []))

    def order_sum(self, i):
        return sum(b[2] for b in self.bonds if i in b[:2])

    def nbr_dirs(self, i):
        out = []
        for b in self.bonds:
            if i in b[:2]:
                j = b[1] if b[0] == i else b[0]
                x, y = self.at(i); X, Y = self.at(j)
                out.append(ang(X - x, Y - y))
        return sorted(out)

    def add_h(self):
        heavy = [i for i, a in enumerate(self.atoms) if a['el'] != 'H']
        for i in heavy:
            n = VAL[self.atoms[i]['el']] - self.order_sum(i)
            assert n >= 0, (self.name, i, self.atoms[i], n)
            if n == 0: continue
            if i in self.hdirs:
                dirs = self.hdirs[i]
                assert len(dirs) == n, (self.name, i, dirs, n)
            else:
                d = self.nbr_dirs(i)
                if len(d) == 1:
                    a = d[0]
                    if n == 1: dirs = [a + 180]
                    elif n == 2: dirs = [a + 120, a - 120]
                    else: dirs = [a + 90, a + 180, a - 90] if self.cross else [a + 180, a + 105, a - 105]
                else:
                    gaps = []
                    for k in range(len(d)):
                        s = d[k]; e = d[(k + 1) % len(d)]
                        gaps.append(((e - s) % 360 or 360, s))
                    gaps.sort(reverse=True)
                    if n == 1:
                        g, s = gaps[0]; dirs = [s + g / 2]
                    elif n == 2 and len(gaps) == 2 and abs(gaps[0][0] - gaps[1][0]) < 1:
                        dirs = [gaps[0][1] + gaps[0][0] / 2, gaps[1][1] + gaps[1][0] / 2]
                    elif n == 2:
                        g, s = gaps[0]; dirs = [s + g / 3, s + 2 * g / 3]
                    else:
                        raise ValueError((self.name, i, n, d))
            for a in dirs:
                j = self.off(i, a, self.hlen, 'H')
                self.atoms[j]['p'] = i
                self.bond(i, j, 1)

    def check(self):
        cnt = {}
        for a in self.atoms: cnt[a['el']] = cnt.get(a['el'], 0) + 1
        keys = ([k for k in ('C', 'H') if k in cnt] + sorted(k for k in cnt if k not in ('C', 'H'))) if 'C' in cnt else sorted(cnt)
        hill = ''.join(k + (str(cnt[k]) if cnt[k] > 1 else '') for k in keys)
        assert hill == self.formula, (self.name, hill, self.formula)
        for i, a in enumerate(self.atoms):
            assert self.order_sum(i) == VAL[a['el']], (self.name, i, a, self.order_sum(i))
        # no two atoms on top of each other
        for i in range(len(self.atoms)):
            for j in range(i):
                d = math.dist(self.at(i), self.at(j))
                lim = 0.42 if 'H' in (self.atoms[i]['el'], self.atoms[j]['el']) else 0.8
                assert d > lim, (self.name, i, j, round(d, 3))

    def js(self):
        return {
            'name': self.name, 'f': self.formula, 'cid': self.cid,
            'a': [[a['el'], round(a['x'], 3), round(a['y'], 3)] + ([a['p']] if 'p' in a else []) for a in self.atoms],
            'b': self.bonds,
            'rings': {k: [round(v[0], 3), round(v[1], 3)] for k, v in self.rings.items()},
            'tags': self.tags,
        }

M = {}

# ---- water, carbon dioxide ------------------------------------------------------
m = Mol('water', 'H2O', 962, hlen=0.95)
o = m.add('O', 0, 0)
m.hdirs[o] = [142, 38]
m.add_h(); m.check(); M['water'] = m

m = Mol('carbon dioxide', 'CO2', 280)
c = m.add('C', 0, 0); o1 = m.add('O', -1.2, 0); o2 = m.add('O', 1.2, 0)
m.bond(c, o1, 2); m.bond(c, o2, 2)
m.check(); M['co2'] = m

# ---- ethanol: the displayed formula (right angles), and the zigzag -------------------
m = Mol('ethanol', 'C2H6O', 702, hlen=0.92, cross=True)
c1 = m.add('C', 0, 0, 'c1'); c2 = m.add('C', 1, 0, 'c2'); o = m.add('O', 2, 0, 'o')
m.bond(c1, c2); m.bond(c2, o)
m.add_h(); m.check(); M['ethanol'] = m
M['ethanol'].tags['ho'] = next(i for i, a in enumerate(m.atoms) if a.get('p') == o)

m = Mol('ethanol', 'C2H6O', 702)
c1 = m.add('C', 0, 0); c2 = m.off(c1, -30); o = m.off(c2, 30, el='O')
m.bond(c1, c2); m.bond(c2, o)
m.add_h(); m.check(); M['ethanolZ'] = m

m = Mol('dimethyl ether', 'C2H6O', 8254, hlen=0.92, cross=True)
c1 = m.add('C', 0, 0); o = m.add('O', 1, 0); c2 = m.add('C', 2, 0)
m.bond(c1, o); m.bond(o, c2)
m.add_h(); m.check(); M['dme'] = m

# ---- ethanol next to a water molecule (hydrogen bond finder) -------------------------
m = Mol('ethanol and water', 'C2H8O2', 0, hlen=0.92, cross=True)
c1 = m.add('C', 0, 0); c2 = m.add('C', 1, 0); o = m.add('O', 2, 0, 'eo')
m.bond(c1, c2); m.bond(c2, o)
w = m.add('O', 4.5, 0, 'wo')
m.hdirs[w] = [-42, 42]
m.add_h()
M['ethwater'] = m       # two molecules: not checked as one formula
for i, a in enumerate(m.atoms):
    assert m.order_sum(i) == VAL[a['el']]
m.tags['eh'] = next(i for i, a in enumerate(m.atoms) if a.get('p') == o)
m.tags['wh1'], m.tags['wh2'] = [i for i, a in enumerate(m.atoms) if a.get('p') == w]

# ---- glucose: flat ring, O-H straight out, H on carbon turned 60 degrees ----------------
m = Mol('glucose', 'C6H12O6', 79025, hlen=0.74)
ring = {}
for name, deg in (('c1', 0), ('c2', 60), ('c3', 120), ('c4', 180), ('c5', 240), ('o5', 300)):
    x, y = u(deg)
    ring[name] = m.add('O' if name == 'o5' else 'C', x, y, name)
order = ['c1', 'c2', 'c3', 'c4', 'c5', 'o5']
for k in range(6):
    m.bond(ring[order[k]], ring[order[(k + 1) % 6]])
m.rings['g'] = (0, 0)
for name, deg in (('c1', 0), ('c2', 60), ('c3', 120), ('c4', 180)):
    oh = m.off(ring[name], deg, 1.0, 'O', 'o' + name[1])
    m.bond(ring[name], oh)
    m.hdirs[ring[name]] = [deg - 60]
    m.hdirs[oh] = [deg]
c6 = m.off(ring['c5'], 240, 1.0, 'C', 'c6'); m.bond(ring['c5'], c6)
m.hdirs[ring['c5']] = [180]
o6 = m.off(c6, 180, 1.0, 'O', 'o6'); m.bond(c6, o6)
m.hdirs[o6] = [180]
m.hlen = 0.74
m.add_h(); m.check(); M['glucose'] = m

# ---- tryptophan, 5-HTP, serotonin: one indole frame -------------------------------------
def indole(name, formula, cid, oh5=False, acid=True):
    m = Mol(name, formula, cid, hlen=0.76)
    c3a = m.add('C', *u(-30), 'c3a'); c4 = m.add('C', *u(-90), 'c4'); c5 = m.add('C', *u(-150), 'c5')
    c6 = m.add('C', *u(150), 'c6'); c7 = m.add('C', *u(90), 'c7'); c7a = m.add('C', *u(30), 'c7a')
    m.rings['b'] = (0, 0)
    ap = 1 / (2 * math.tan(math.radians(36)))        # pentagon apothem
    r5 = 1 / (2 * math.sin(math.radians(36)))        # pentagon circumradius
    pc = (u(-30)[0] + ap, 0); m.rings['p'] = pc
    c3 = m.add('C', pc[0] + u(-72, r5)[0], pc[1] + u(-72, r5)[1], 'c3')
    c2 = m.add('C', pc[0] + r5, pc[1], 'c2')
    n1 = m.add('N', pc[0] + u(72, r5)[0], pc[1] + u(72, r5)[1], 'n1')
    m.bond(c3a, c4, 1, 'b'); m.bond(c4, c5, 2, 'b'); m.bond(c5, c6, 1, 'b')
    m.bond(c6, c7, 2, 'b'); m.bond(c7, c7a, 1, 'b'); m.bond(c7a, c3a, 2, 'b')
    m.bond(c3a, c3, 1, 'p'); m.bond(c3, c2, 2, 'p'); m.bond(c2, n1, 1, 'p'); m.bond(n1, c7a, 1, 'p')
    cb = m.off(c3, 288, 1.0, 'C', 'cb'); m.bond(c3, cb)
    ca = m.off(cb, 348, 1.0, 'C', 'ca'); m.bond(cb, ca)
    n = m.off(ca, 48, 1.0, 'N', 'n'); m.bond(ca, n)
    if acid:
        cc = m.off(ca, 288, 1.0, 'C', 'cc'); m.bond(ca, cc)
        od = m.off(cc, 228, 1.0, 'O', 'od'); m.bond(cc, od, 2)
        oh = m.off(cc, 348, 1.0, 'O', 'oh'); m.bond(cc, oh)
        m.hdirs[ca] = [348]                          # the free 120-degree gap that points right
        m.hdirs[oh] = [348]
    if oh5:
        o5 = m.off(c5, 210, 1.0, 'O', 'o5'); m.bond(c5, o5)
        m.hdirs[o5] = [210]
    m.hdirs[n] = [348, 108]
    m.add_h(); m.check()
    return m

M['trp'] = indole('tryptophan', 'C11H12N2O2', 6305)
M['htp'] = indole('5-HTP', 'C11H12N2O3', 439280, oh5=True)
M['ser'] = indole('serotonin', 'C10H12N2O', 5202, oh5=True, acid=False)

# ---- ethene -----------------------------------------------------------------
m = Mol('ethene', 'C2H4', 6325, hlen=0.8)
a = m.add('C', -0.6, 0); b = m.add('C', 0.6, 0); m.bond(a, b, 2)
m.add_h(); m.check(); M['ethene'] = m

out = {k: v.js() for k, v in M.items()}
LINE = 'const MOL = ' + json.dumps(out, separators=(',', ':')) + ';'

if __name__ == '__main__':
    import pathlib
    page = pathlib.Path(__file__).resolve().parents[2] / 'beyondtheformula.html'
    mode = sys.argv[1] if len(sys.argv) > 1 else '--check'
    if mode == '--print':
        print(LINE); sys.exit(0)
    lines = page.read_text(encoding='utf-8').split('\n')
    at = [i for i, l in enumerate(lines) if l.startswith('const MOL = ')]
    if len(at) != 1:
        sys.exit(f'{page.name}: expected one line that starts with "const MOL = ", found {len(at)}')
    for k, v in out.items():
        print(f"{k:9s} {v['f']:11s} {len(v['a']):2d} atoms {len(v['b']):2d} bonds")
    same = lines[at[0]] == LINE
    if mode == '--patch':
        if same:
            print('the page already carries these molecules; nothing written')
        else:
            lines[at[0]] = LINE
            page.write_text('\n'.join(lines), encoding='utf-8')
            print(f'wrote the molecules into {page.name} (line {at[0] + 1}); now run the two tests')
    elif mode == '--check':
        print('the page carries exactly these molecules' if same
              else 'DIFFERENT: the line in the page is not what this file makes (run with --patch, or bring this file into step)')
        sys.exit(0 if same else 1)
    else:
        sys.exit(__doc__)
