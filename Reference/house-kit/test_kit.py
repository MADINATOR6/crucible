"""Puts faults into small houses and sees whether the kit complains.  python test_kit.py"""
import contextlib, io, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import House
R = [(1.45, 6, 'path'), (1.45, 2, 'in')]; wrong = []


def fresh():
    h = House('x'); h.box('Slab', 'FLOORS', 'concrete', 0, 0, 4, 4, -.3, 0)
    h.wall('Front', 'x', 3.85, 4, 0, 4, 0, 2.5, [('D1', 1, 1.9, 0, 2.1), ('W1', 2.5, 3.5, .9, 2.1)]); h.floor(0, 0, 4, 4, 0); h.floor(-2, 3.9, 6, 9, -.3); return h


def t(name, fault, build):
    h = fresh(); o = io.StringIO()
    with contextlib.redirect_stdout(o): build(h)
    ok = bool(h.bad) == fault; print('ok   ' if ok else 'WRONG', name, *[l for l in o.getvalue().split('\n') if l.startswith('BAD')][:1]); ok or wrong.append(name)


t('good house', False, lambda h: (h.walk(R), h.windows_free(), h.closed()))
t('table in the doorway', True, lambda h: (h.furn('Table', 1.2, 3, 1.8, 3.6, .75), h.walk(R)))
t('ladder before a window', True, lambda h: (h.box('Ladder', 'S', 'black', 2.9, 4.05, 3.1, 4.15, 0, 4), h.windows_free()))
t('downpipe before a window', True, lambda h: (h.box('Downpipe', 'ROOF', 'black', 2.9, 4.05, 3.1, 4.15, 0, 4), h.windows_free()))
t('part twice', True, lambda h: (h.box('Slab', 'FLOORS', 'concrete', 0, 0, 4, 4, -.3, 0), h.closed()))
t('open solid', True, lambda h: (h.S.append(('bad', 'X', 'white', [(0, 0, 0), (1, 0, 0), (1, 1, 0)], [(0, 1, 2)])), h.closed()))
t('column in the kitchen', True, lambda h: (h.box('Column', 'COLUMNS', 'black', .5, .5, .7, .7, 0, 2), h.furn('Kitchen', .6, .6, 1.2, 2, .9), h.apart('k', ['Kitchen'], ['Column'])))
t('steep stair', True, lambda h: h.stair(1, 1.9, .4, 3.0, 0, 2.4)); t('rail', False, lambda h: (h.rail((0, 0, 1), (2, 1, 2)), h.closed()))
t('flat box', True, lambda h: (h.box('Flat', 'X', 'white', 0, 0, 1, 1, 0, 0), h.closed()))
t('wall close behind a window', True, lambda h: (h.wall('Partition', 'x', 3.7, 3.8, 2.4, 3.6, 0, 2.5), h.windows_free()))
t('low loft slab', True, lambda h: (h.box('Loft slab', 'FLOORS', 'wood', 0, 0, 4, 3, 1.8, 2.1), h.floor(0, 0, 4, 3, 2.1), h.walk(R)))
t('sloping ceiling too low', True, lambda h: (h.prism('Roof', 'ROOF', 'roof', [(0, 0), (4, 0), (4, 3.8), (0, 3.8)], lambda x, y: 1.4 + .3 * y, lambda x, y: 1.6 + .3 * y), h.walk([(1, 3.5, 'a'), (1, 1, 'b')])))
t('beam over the first step', True, lambda h: (h.stair(1, 2, 0, 1, 0, .54), h.floor(-2, -2, 4, 0, 0), h.box('Beam', 'FRAME', 'white', .5, -.2, 2.5, .05, 2.15, 2.4), h.walk([(1.5, -1, 'foot'), (1.5, .9, 'top')])))
t('wall upstairs', True, lambda h: (h.floor(0, 0, 4, 3.8, 3), h.box('Upstairs wall', 'WALLS', 'white', 0, 1.9, 4, 2, 3, 5), h.walk([(1, 1, 'a'), (1, 3, 'b')], z=3)))
t('corridor of 0.50', True, lambda h: (h.furn('A', .5, 1, 1, 3, 2), h.furn('B', 1.5, 1, 2, 3, 2), h.walk([(1.25, .5, 'a'), (1.25, 3.3, 'b')], r=.3)))
t('large site', False, lambda h: (h.box('Site', 'SITE', 'grass', 0, 0, 90, 90, -1, -.5), h.data()))
for ax in 'xy':
    for up in (0, 1):
        def st(h, beam=0, side=0):
            f, tp = (.4, 3.9) if up else (3.9, .4); h.S.clear(); h.floors.clear(); h.floor(-3, -3, 8, 8, 0); h.stair(1, 1.9, f, tp, 0, 2.4, ax)
            turn = lambda a, b, c, d: (a, b, c, d) if ax == 'y' else (b, a, d, c); P = lambda a, b, n: (a, b, n) if ax == 'y' else (b, a, n); e = .5 if up else -.5
            h.floor(*turn(0, tp if up else tp - 1.2, 3, tp + 1.2 if up else tp), 2.4)
            if beam: h.box('Beam', 'FRAME', 'white', *turn(.5, 2.05, 2.4, 2.15), 1.2 + beam, 1.5 + beam)
            h.walk([P(-1.5, 2.1, 'side'), P(3, 2.1, 'through')] if side else [P(1.45, f - e, 'foot'), P(1.45, tp + e, 'top'), P(1.45, f - e, 'down')]); h.closed()
        t(f'stair {ax}{up}', False, st); t('  beam at 1.85', True, lambda h: st(h, 1.85)); t('  beam at 2.40', False, lambda h: st(h, 2.4)); t('  through its side', True, lambda h: st(h, 0, 1))
sys.exit('WRONG: ' + ', '.join(wrong) if wrong else 0)
