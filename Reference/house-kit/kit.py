"""House kit: one measured model, its tests, and a page you can walk through. Python 3, no packages. Metres, Z up.
  python example.py            builds the invented sample house, tests it, writes media-out/house-kit/walk.html
Your own house: copy example.py into media-out/<job>/ (gitignored) and change it there. Never put a real lot in this folder.
Layers a person passes through: FLOORS SITE STAIR ROOF CEILING DOORS FURNITURE (furniture blocks through furn()). Every other layer stops the walker.
Not tested here: door swing, gaps in railings, what holds a tread. Write a line for each with ck().
A test that passes proves the drawing agrees with itself, not that the house is strong, legal or affordable."""
import base64, array, json, math, os
from collections import Counter
PASS = {'FLOORS', 'SITE', 'STAIR', 'ROOF', 'CEILING', 'DOORS', 'FURNITURE'}
HERE = os.path.dirname(os.path.abspath(__file__))
THREE = os.path.join(HERE, '..', '..', 'lifting-tracker', 'vendor', 'three', 'build', 'three.module.min.js')
_z = lambda z: z if callable(z) else (lambda x, y: z)


class House:
    def __init__(s, name): s.name, s.S, s.OPEN, s.FURN, s.floors, s.places, s.rooms, s.facts, s.bad = name, [], [], [], [], {}, [], '', []

    # ---- building: every part is a closed solid (name, layer, material, points, faces)
    def prism(s, name, layer, mat, poly, z0, z1):
        """Outline poly; z0 and z1 are numbers or functions of (x, y), so a roof can slope."""
        if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(poly, poly[1:] + poly[:1])) < 0: poly = poly[::-1]
        n = len(poly); lo, hi = _z(z0), _z(z1)
        v = [(x, y, lo(x, y)) for x, y in poly] + [(x, y, hi(x, y)) for x, y in poly]
        s.S.append((name, layer, mat, v, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]))

    def box(s, name, layer, mat, x0, y0, x1, y1, z0, z1): s.prism(name, layer, mat, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z0, z1)

    def wall(s, name, ax, c0, c1, a0, a1, z0, z1, op=(), mat='white'):
        """ax 'x' runs along X between Y c0..c1, 'y' along Y between X c0..c1. op: (id, from, to, sill, head).
        An id that starts with W gets a frame and glass. z1 may be a function of (x, y): the wall then follows the roof."""
        cuts = sorted({a0, a1, *[o[1] for o in op], *[o[2] for o in op]})
        for p, q in zip(cuts, cuts[1:]):
            r = (p, c0, q, c1) if ax == 'x' else (c0, p, c1, q); z = z0
            for lo, hi in sorted((o[3], o[4]) for o in op if o[1] <= p + 1e-6 and o[2] >= q - 1e-6):
                if lo > z + 1e-6: s.box(name, 'WALLS', mat, *r, z, lo)
                z = hi
            s.box(name, 'WALLS', mat, *r, z, z1)
        for o in op:
            s.OPEN.append((o[0], ax, c0, c1, *o[1:], name))
            if o[0][0] == 'W': s._window(ax, (c0 + c1) / 2, *o[1:])

    def _window(s, ax, m, a, b, z0, z1, f=.05):
        r = lambda p, q, w: (p, m - w, q, m + w) if ax == 'x' else (m - w, p, m + w, q)
        for p, q, lo, hi in ((a, b, z0, z0 + f), (a, b, z1 - f, z1), (a, a + f, z0 + f, z1 - f), (b - f, b, z0 + f, z1 - f)): s.box('Window frame', 'WINDOWS', 'black', *r(p, q, .035), lo, hi)
        s.box('Glass', 'WINDOWS', 'glass', *r(a + f, b - f, .004), z0 + f, z1 - f)

    def furn(s, name, x0, y0, x1, y1, z1, mat='grey', z0=0, block=True):
        s.box(name, 'FURNITURE', mat, x0, y0, x1, y1, z0, z1)
        if block: s.FURN.append((name, x0, y0, x1, y1, z0, z1))

    def floor(s, x0, y0, x1, y1, z0, z1=None, axis='y'):
        """Where one can stand. z1 given: a stair or ramp, z0 at the low end of the axis, z1 at the high end (z1 may be the lower one)."""
        s.floors.append([x0, y0, x1, y1, z0, z0 if z1 is None else z1, int(axis == 'y')])

    def stair(s, a, b, foot, top, z0, z1, axis='y', mat='wood'):
        """Straight closed stair, a..b wide, from foot to top along the axis (either direction). Risers of 0.18 at most."""
        n = math.ceil((z1 - z0) / .18 - 1e-9); go = (top - foot) / (n - 1); rise = (z1 - z0) / n
        for i in range(n - 1):
            p, q = sorted((foot + i * go, foot + (i + 1) * go)); r = (a, p, b, q) if axis == 'y' else (p, a, q, b); s.box('Stair', 'STAIR', mat, *r, z0 + i * rise if i else z0, z0 + (i + 1) * rise)
        lo, hi = sorted((foot, top)); e = (z0, z1) if foot < top else (z1, z0); s.floor(*((a, lo, b, hi) if axis == 'y' else (lo, a, hi, b)), *e, axis)
        s.ck('stair ' + str(n) + ' risers', rise <= .18 + 1e-9 and abs(go) >= .25, f'riser {rise:.3f}, tread {abs(go):.3f} m; check them against the code')

    def rail(s, p, q, h=1.0, gap=.10):
        """Railing from p to q (x, y, z), with bars closer than gap. The slope may follow a stair."""
        L = math.dist(p[:2], q[:2]); k = max(1, math.ceil(L / gap)); dx, dy = (q[0] - p[0]) / L, (q[1] - p[1]) / L; w = .02
        v = [(c[0] - j * dy * w, c[1] + j * dx * w, c[2] + h + g) for c in (p, q) for j, g in ((-1, -w), (1, -w), (1, w), (-1, w))]
        s.S.append(('Railing', 'RAILING', 'black', v, [(0, 1, 2, 3), (7, 6, 5, 4)] + [(i, i + 4, (i + 1) % 4 + 4, (i + 1) % 4) for i in range(4)]))
        for i in range(k + 1):
            x, y, z = (p[j] + (q[j] - p[j]) * i / k for j in range(3)); s.box('Railing', 'RAILING', 'black', x - .008, y - .008, x + .008, y + .008, z, z + h)

    # ---- testing: each line is a fault that really happened to us
    def ck(s, name, ok, info=''):
        print('OK ' if ok else 'BAD', name, info)
        if not ok: s.bad.append(name)

    def bb(s, *names): return [(n, *[f(p[k] for p in v) for k in range(3) for f in (min, max)]) for n, l, m, v, f_ in s.S if n.startswith(names)]

    @staticmethod
    def hit(a, b, t=1e-4): return all(min(a[2 * k + 2], b[2 * k + 2]) - max(a[2 * k + 1], b[2 * k + 1]) > t for k in range(3))

    def apart(s, title, A, B):
        """No part whose name starts with one of A may touch one of B: ladder and window, stair and column, kitchen and column."""
        h = [(a[0], b[0], [round(v, 2) for v in a[1:]]) for a in s.bb(*A) for b in s.bb(*B) if s.hit(a, b)]; s.ck(title, not h, h[:3] or '')

    def windows_free(s, but=(), reach=.35):
        """Nothing taller than a sill stands within `reach` before or behind a window or door. `but`: names that may, such as a curtain."""
        h = []; ok = {p[0] for p in s.S if p[1] in ('WINDOWS', 'FLOORS', 'SITE', 'ROOF', 'CEILING', 'DOORS') and not p[0].startswith(('Downpipe', 'Gutter'))} | set(but); B = [b for b in s.bb('') if b[0] not in ok]
        for i, ax, c0, c1, a, b, z0, z1, own in s.OPEN:
            w = (i, a, b, c0 - reach, c1 + reach, z0, z1) if ax == 'x' else (i, c0 - reach, c1 + reach, a, b, z0, z1)
            h += [(n[0], i) for n in B if n[0] != own and s.hit(n, w)]
        s.ck('nothing in front of a window or door', not h, h[:4] or '')

    def closed(s):
        b = []
        for n, l, m, v, f in s.S:
            e = Counter((q[i], q[(i + 1) % len(q)]) for q in f for i in range(len(q)))
            if any(c != 1 or e.get((y, x)) != 1 for (x, y), c in e.items()) or _vol(v, f) < 1e-9: b.append(n)
        s.ck('every part is a closed solid', not b, b[:3] or f'{len(s.S)} parts')
        d = [k for k, c in Counter(tuple(sorted(tuple(round(c, 4) for c in p) for p in x[3])) for x in s.S).items() if c > 1]; s.ck('no part twice', not d, len(d) or '')

    def volume(s, *names): return sum(_vol(v, f) for n, l, m, v, f in s.S if n.startswith(names))

    def blocks(s):
        out = []
        for n, l, m, v, f in s.S:
            if l not in PASS: out.append([round(f_(p[k] for p in v), 3) for k in (0, 1) for f_ in (min, max)] + [round(min(p[2] for p in v), 3), round(max(p[2] for p in v), 3), n])
        out = [[a, c, b, d, e, f, n] for a, b, c, d, e, f, n in out]
        return out + [[x0, y0, x1, y1, z0, z1, n] for n, x0, y0, x1, y1, z0, z1 in s.FURN]

    def height(s, x, y, z):
        """The floor a person at height z stands on at x, y; None in the air or against the side of a stair or a low deck."""
        c = [f[4] + (f[5] - f[4]) * ((y - f[1]) / (f[3] - f[1]) if f[6] else (x - f[0]) / (f[2] - f[0])) for f in s.floors if f[0] <= x <= f[2] and f[1] <= y <= f[3]]
        return None if any(z + .45 < h < z + 1.9 for h in c) else max([h for h in c if h <= z + .45], default=None)

    def levels(s, x, y, layers):
        """Heights at which the solids on these layers have a face above or below the point x, y: (name, layer, z)."""
        for n, l, m, v, f in s.S:
            if l in layers and min(p[0] for p in v) < x < max(p[0] for p in v) and min(p[1] for p in v) < y < max(p[1] for p in v):
                for q in f:
                    for a, b, c in ((v[q[0]], v[q[k]], v[q[k + 1]]) for k in range(1, len(q) - 1)):
                        d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
                        if abs(d) < 1e-9: continue
                        i, j = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d
                        if i >= -1e-9 and j >= -1e-9 and i + j <= 1 + 1e-9: yield n, l, i * a[2] + j * b[2] + (1 - i - j) * c[2]

    def walk(s, route, r=.2, head=2.0, z=None):
        """A person 0.40 m wide really walks the route [(x, y, name)...] in 4 cm steps, straight from stop to stop, with `head` free above the real step, also under a slope.
        z: floor level at the start, needed when it is not the lowest floor there. r=.3 tests a walkway of 0.60 m."""
        B = s.blocks(); x, y, _ = route[0]; z = min(f[4] for f in s.floors if f[0] <= x <= f[2] and f[1] <= y <= f[3]) if z is None else z; stuck = ''
        for tx, ty, n in route[1:]:
            d = math.dist((x, y), (tx, ty)); k = max(1, int(d / .04))
            for i in range(1, k + 1):
                px, py = x + (tx - x) * i / k, y + (ty - y) * i / k; h = s.height(px, py, z)
                if h is None or h < z - .5: w = 'no floor, or the side of a stair'
                else:
                    L = list(s.levels(px, py, ('FLOORS', 'STAIR', 'ROOF', 'CEILING'))); feet = max([h] + [q for _, l, q in L if l == 'STAIR' and q <= h + .25])
                    w = next((b[6] for b in B if b[0] - r < px < b[2] + r and b[1] - r < py < b[3] + r and b[4] < feet + head - 1e-6 and b[5] > h + .35), '') or next((f'{p} only {q - feet:.2f} m above the feet' for p, l, q in L if feet + .35 < q < feet + head - 1e-6), '')
                if w: stuck = f'{n} at {px:.2f}, {py:.2f}: {w}'; break
                z = h
            if stuck: break
            x, y = tx, ty
        s.ck('walk ' + ' > '.join(p[2] for p in route), not stuck, 'STUCK before ' + stuck if stuck else ''); return not stuck

    # ---- the page
    def data(s):
        by = {}
        for n, l, m, v, f in s.S: by.setdefault((l, m), []).extend(v[i] for q in f for t in _tri([v[i] for i in q]) for i in (q[t[0]], q[t[1]], q[t[2]]))
        return dict(name=s.name, mesh=[dict(l=l, m=m, d=base64.b64encode(array.array('i', [round(c * 1000) for p in v for c in p]).tobytes()).decode()) for (l, m), v in by.items()], block=s.blocks(), floors=s.floors, places=s.places, rooms=s.rooms, facts=s.facts)


def _vol(v, f): return abs(sum(sum(a[i] * (b[(i + 1) % 3] * c[(i + 2) % 3] - b[(i + 2) % 3] * c[(i + 1) % 3]) for i in range(3)) for q in f for k in range(1, len(q) - 1) for a, b, c in [(v[q[0]], v[q[k]], v[q[k + 1]])]) / 6)


def _tri(P):
    """Ear clipping, so an L-shaped roof is not filled across its corner. Returns index triples."""
    n = [sum((P[i][(k + 1) % 3] - P[(i + 1) % len(P)][(k + 1) % 3]) * (P[i][(k + 2) % 3] + P[(i + 1) % len(P)][(k + 2) % 3]) for i in range(len(P))) for k in range(3)]
    k = max(range(3), key=lambda i: abs(n[i])); u, w = (k + 1) % 3, (k + 2) % 3; sg = 1 if n[k] > 0 else -1
    X = [(p[u], p[w] * sg) for p in P]; I = list(range(len(P))); out = []
    cr = lambda a, b, c: (X[b][0] - X[a][0]) * (X[c][1] - X[a][1]) - (X[b][1] - X[a][1]) * (X[c][0] - X[a][0])
    while len(I) > 3:
        for j in range(len(I)):
            a, b, c = I[j - 1], I[j], I[(j + 1) % len(I)]
            if cr(a, b, c) > 1e-12 and not any(cr(a, b, q) >= 0 and cr(b, c, q) >= 0 and cr(c, a, q) >= 0 for q in I if q not in (a, b, c)): out.append((a, b, c)); I.pop(j); break
        else: I.pop(0) if len(I) > 3 else None
    return out + [tuple(I)]


def page(out, houses, title, note, north=0, lat=10, centre=(3, 4), radius=20, cut=2.35):
    """One HTML file with everything inside. houses: 1 or 2 versions as House.data(). north: degrees clockwise from the +Y axis to north.
    House.places: name -> [x, y, floor level, view in degrees clockwise from +Y]; the first one is where Walk begins; a fifth number tilts the view (-.4 looks down into a small bath).
    House.rooms: [name, x0, y0, x1, y1, floor level], the label that says where the visitor stands.
    cut: height at which Roof off slices the house; above the loft's railing if there is a loft."""
    import re
    lib = open(THREE, encoding='utf-8').read(); h = open(os.path.join(HERE, 'walk.html'), encoding='utf-8').read()
    need = re.search(r'/\*NEED (.*?)\*/', h).group(1).split(); i = lib.rindex('export{'); ex = {b: a for a, b in re.findall(r'([\w$]+) as ([\w$]+)', lib[i:])}
    js = lambda o: json.dumps(o, ensure_ascii=False).replace('</', '<\\/')
    three = 'const {' + ','.join(need) + '}=(()=>{' + lib[:i] + 'return{' + ','.join(f'{n}:{ex[n]}' for n in need) + '}})();'
    for k, v in (('/*THREE*/', three.replace('</script', '<\\/script')), ('/*DATA*/', js(houses)), ('/*CFG*/', js(dict(note=note, north=north, lat=lat, centre=centre, radius=radius, cut=cut))), ('%TITLE%', title)): h = h.replace(k, v)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True); open(out, 'w', encoding='utf-8').write(h); print('page', out, len(h) // 1024, 'KB')
