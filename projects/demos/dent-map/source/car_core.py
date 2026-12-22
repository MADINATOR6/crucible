"""The shape of the car as one smooth function F(x, y, z) and the tools that cut panels out of it.
x forward, y up, z to the car's right (the driver's side in Australia). Metres. F < 0 inside."""
import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import Delaunay
import shapely, shapely.geometry as sg

class Crv:
    """a curve y = f(x) through or along points; 'pl' = polygon softened by sig, 'cs' = smooth through the points"""
    def __init__(s, pts, sig=.03, mode='pl', h=2.5e-4):
        X, Y = np.array(sorted(pts), float).T; lo, hi = X[0] - .6, X[-1] + .6; g = np.arange(lo, hi, 1e-3)
        f = PchipInterpolator(X, Y) if mode == 'cs' else None
        y = np.interp(g, X, Y) if f is None else f(np.clip(g, X[0], X[-1]))
        a = (Y[1] - Y[0]) / (X[1] - X[0]); b = (Y[-1] - Y[-2]) / (X[-1] - X[-2])
        if f is not None: a, b = f(X[0], 1), f(X[-1], 1)
        y = np.where(g < X[0], Y[0] + (g - X[0]) * a, np.where(g > X[-1], Y[-1] + (g - X[-1]) * b, y))
        y = gaussian_filter1d(y, sig / 1e-3, mode='nearest', truncate=5)
        fine = np.arange(lo + .01, hi - .01, h); s.t = CubicSpline(g, y)(fine); s.lo = fine[0]; s.h = h; s.n = len(fine)
    def __call__(s, x):
        u = np.clip((np.asarray(x, float) - s.lo) / s.h, 0, s.n - 2.001); i = u.astype(np.int64); f = u - i
        return s.t[i] * (1 - f) + s.t[i + 1] * f

def smax(a, b, k): return k * np.logaddexp(a / k, b / k)
def smin(a, b, k): return -smax(-a, -b, k)
def soft(x, w): return w * np.logaddexp(0, x / w)              # a ramp with a soft foot
def bell(x, w, p=2): return np.exp(-np.abs(x / w) ** p)
def step(x, w): return .5 * (1 + np.tanh(x / w))

AF, AR, AY, RA = 1.29, -1.29, .322, .343                        # axles, arch centre height, arch radius

# ---- the lines a designer would draw
plan   = Crv([(2.12,.715),(1.95,.776),(1.70,.822),(1.45,.846),(1.29,.852),(.9,.846),(.4,.838),(-.1,.838),(-.6,.845),(-1.0,.858),(-1.29,.864),(-1.6,.848),(-1.85,.803),(-2.0,.755)], .10, 'cs')
top    = Crv([(2.12,.742),(2.04,.800),(1.94,.840),(1.75,.888),(1.45,.940),(1.15,.980),(.95,1.002),(.7,1.02),(.3,1.03),(-.4,1.05),(-1.0,1.08),(-1.5,1.10),(-1.9,1.10),(-2.0,1.10)], .05, 'cs')
shoul  = Crv([(2.0,.800),(1.6,.840),(1.3,.860),(.8,.878),(0,.894),(-1.0,.918),(-1.5,.934),(-2.0,.948)], .10, 'cs')
lower  = Crv([(1.0,.345),(.5,.352),(-.2,.372),(-.95,.405)], .10, 'cs')
nose   = Crv([(.10,2.000),(.19,2.044),(.26,2.063),(.38,2.082),(.50,2.092),(.62,2.090),(.70,2.078),(.76,2.058),(.82,2.026),(.92,1.955)], .022, 'cs')
tail   = Crv([(.15,-1.86),(.25,-1.915),(.36,-1.965),(.48,-1.988),(.60,-1.990),(.655,-1.982),(.672,-1.948),(.76,-1.940),(.88,-1.934),(.97,-1.915),(1.06,-1.875),(1.2,-1.80)], .010, 'cs')
tail2  = Crv([(.15,-1.86),(.25,-1.915),(.36,-1.962),(.48,-1.980),(.60,-1.976),(.76,-1.948),(.88,-1.934),(.97,-1.915),(1.06,-1.875),(1.2,-1.80)], .05, 'cs')
house  = Crv([(1.25,.655),(.95,.735),(.6,.768),(.1,.782),(-.5,.780),(-1.0,.766),(-1.4,.738),(-1.7,.700),(-2.0,.65)], .08, 'cs')
screen = Crv([(.75,1.42),(.90,1.165),(1.0,.985),(1.1,.800),(1.2,.612),(1.3,.418),(1.4,.215),(1.5,.0),(1.6,-.23)], .03, 'cs')
roof   = Crv([(.6,1.34),(.3,1.420),(.05,1.464),(-.3,1.492),(-.7,1.496),(-1.1,1.480),(-1.5,1.442),(-1.8,1.402),(-2.1,1.355)], .08, 'cs')
back   = Crv([(.85,-1.955),(.95,-1.925),(1.05,-1.880),(1.2,-1.800),(1.35,-1.703),(1.5,-1.595)], .03, 'cs')
crease = Crv([(.9,.600),(1.2,.565),(1.5,.520),(1.75,.470),(2.05,.400)], .06, 'cs')
handles = [(-.085, .832), (-.875, .854)]

def body(x, y, z):
    w = plan(x)
    u = y - shoul(x); w = w - .70 * soft(u, .010)                                         # above the shoulder the side leans in
    along = step(1.12 - x, .16) * step(x + 1.30, .20)
    w = w - (.006 + .008 * along) * bell(u + .085, .055)                                   # a hollow under the shoulder line
    w = w - .13 * np.clip(.60 - y, 0, None) ** 2 - .08 * np.clip(y - .60, 0, None) ** 2
    v = lower(x) - y; w = w - along * (.40 * soft(v, .007) + .010 * bell(v + .070, .045))   # light catcher above the sill
    for ax in (AF, AR):
        r = np.hypot(x - ax, y - AY); w = w + .016 * bell(np.maximum(r - RA, 0), .135)     # flared arches
    for hx, hy in handles: w = w - .016 * bell(x - hx, .078, 4) * bell(y - hy, .030, 4)     # finger recess behind the handle
    side = z - w
    lid = top(x) - .080 * z * z + .011 * step(crease(x) - z, .020) * step(x - .85, .05) - .010
    b = smax(side, (y - lid) * .97, .017)
    chin = .008 * step(.60 - z, .034) * step(y - .236, .012) * step(.488 - y, .014)          # frame round the lower grille
    front = x - (nose(y) - chin - .10 * (z / .6) ** 2 - .085 * (z / .75) ** 6)
    b = smax(b, front, .034)
    plate = .016 * step(.235 - z, .010) * step(y - .715, .010) * step(.885 - y, .010)       # recess for the rear plate
    calmer = step(z - .60, .035); rear = tail(y) * (1 - calmer) + tail2(y) * calmer + plate + .055 * (z / .6) ** 2 + .075 * (z / .75) ** 6 - x
    return smax(b, rear, .030)

def cabin(x, y, z):
    side = (z - (house(x) - .40 * (y - .96) - .30 * np.clip(y - .96, -.2, None) ** 2)) * .92
    lid = (y - (roof(x) - .105 * z * z)) * .98
    g = smax(side, lid, .026)
    g = smax(g, (x - (screen(y) - .15 * (z / .6) ** 2)) * .475, .013)
    g = smax(g, (back(y) + .075 * (z / .6) ** 2 - x) * .84, .020)
    return smax(g, .925 - y, .006)                                                         # the cabin stands in the body, it does not reach below the belt

def F(p):
    x, y, z = p[..., 0], p[..., 1], np.abs(p[..., 2])
    k = .007 + .030 * step(-1.12 - x, .10)
    return smin(body(x, y, z), cabin(x, y, z), k)

def grad(p, e=1.2e-3):
    g = np.empty_like(p)
    for i in range(3):
        d = np.zeros(3); d[i] = e; g[..., i] = (F(p + d) - F(p - d)) / (2 * e)
    return g
def normal(p, e=1.2e-3):
    g = grad(p, e); return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)
def settle(p, n=4):
    """moves points along the gradient onto the surface"""
    for _ in range(n):
        g = grad(p); p = p - g * (F(p) / np.maximum((g * g).sum(-1), .05))[..., None]
    return p

def march(o, d, far=1.6, n=0):
    """first way in from outside: o start (outside), d direction; walks by F, which is close to a distance"""
    t = np.zeros(len(o)); live = np.arange(len(o))
    for k in range(80):
        f = F(o[live] + d[live] * t[live, None]); t[live] += f * (.72 if k < 50 else .9); live = live[(np.abs(f) > 2e-6) & (t[live] < far)]
        if not len(live): break
    return o + d * t[:, None], t < far

# ---- maps from the surface to paper and back
class Top:
    def to3(s, q): return march(np.stack([q[:, 0], np.full(len(q), 1.75), q[:, 1]], 1), np.tile([0., -1, 0], (len(q), 1)), 1.3, 60)
    def to2(s, p): return p[:, [0, 2]].copy()
class Tilt:
    """looks at the surface along a slanted line: turn = degrees from straight above towards the front"""
    def __init__(s, turn): a = np.radians(turn); s.D = np.array([np.sin(a), np.cos(a), 0]); s.u = np.array([np.cos(a), -np.sin(a), 0])
    def to3(s, q): return march(s.u * q[:, :1] + np.array([0, 0, 1.]) * q[:, 1:] + s.D * 2.6, np.tile(-s.D, (len(q), 1)), 3.0)
    def to2(s, p): return np.stack([p @ s.u, p[:, 2]], 1)
class Rear:
    def to3(s, q): return march(np.stack([np.full(len(q), -2.2), q[:, 1], q[:, 0]], 1), np.tile([1., 0, 0], (len(q), 1)), 1.0, 60)
    def to2(s, p): return p[:, [2, 1]].copy()
class Wrap:
    """round the car: a = way along the plan outline from the front centre, b = height; above y0 the rays fan upwards"""
    X1, X2, Z, R, r = 1.60, -1.50, .40, .45, .05
    def __init__(s, y0=9., Rf=.40): s.y0 = y0; s.Rf = Rf
    def ray(s, a):
        c1 = s.Z; c2 = c1 + s.R * np.pi / 2; c3 = c2 + s.X1 - s.X2; c4 = c3 + s.R * np.pi / 2
        ang = np.select([a < c1, a < c2, a < c3, a < c4], [0 * a, (a - c1) / s.R, 0 * a + np.pi / 2, np.pi / 2 + (a - c3) / s.R], np.pi)
        cx = np.select([a < c2, a < c3], [0 * a + s.X1, s.X1 - (a - c2)], s.X2); cz = np.select([a < c1, a < c4], [a, 0 * a + s.Z], s.Z - (a - c4))
        n = np.stack([np.cos(ang), np.sin(ang)], 1); return np.stack([cx, cz], 1) + n * s.r, n
    def to3(s, q):
        o, n = s.ray(q[:, 0]); e = np.clip((q[:, 1] - s.y0) / s.Rf, 0, 1.55); y = np.minimum(q[:, 1], s.y0)
        O = np.stack([o[:, 0], y, o[:, 1]], 1); D = np.stack([n[:, 0] * np.cos(e), np.sin(e), n[:, 1] * np.cos(e)], 1)
        return march(O + D * .85, -D, .85, 60)
    def to2(s, p):
        x, y, z = p.T; c1 = s.Z; c2 = c1 + s.R * np.pi / 2; c3 = c2 + s.X1 - s.X2; c4 = c3 + s.R * np.pi / 2
        a1 = np.arctan2(z - s.Z, x - s.X1); a2 = np.arctan2(s.X2 - x, z - s.Z)
        a = np.select([(x > s.X1) & (z < s.Z), x > s.X1, x > s.X2, z > s.Z], [z, c1 + s.R * a1, c2 + s.X1 - x, c3 + s.R * a2], c4 + s.Z - z)
        o, n = s.ray(a); h = np.hypot(x - o[:, 0], z - o[:, 1]); b = np.where(y > s.y0, s.y0 + s.Rf * np.arctan2(y - s.y0, h), y)
        return np.stack([a, b], 1)

def at(kind, a, b):
    """a point on the surface: side (x, y), front (z, y), rear (z, y), top (x, z)"""
    if kind == 's': o, d, far = [a, b, 1.2], [0, 0, -1.], 1.0
    if kind == 'f': o, d, far = [2.4, b, a], [-1., 0, 0], 2.6
    if kind == 'r': o, d, far = [-2.3, b, a], [1., 0, 0], 1.4
    if kind == 't': o, d, far = [a, 1.8, b], [0, -1., 0], 1.4
    p, h = march(np.array([o], float), np.array([d], float), far, 260)
    if not h[0]: raise ValueError(f'no surface at {kind} {a} {b}')
    return p[0]

def curve(pts, kind='smooth', d=.017):
    """a line on the surface through the points; points are at(...) tuples or 3D arrays"""
    P = np.array([at(*p) if isinstance(p, tuple) else p for p in pts], float)
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(2, int(np.ceil(t[-1] / d)) + 1); u = np.linspace(0, t[-1], n)
    if kind == 'smooth' and len(P) > 2: Q = CubicSpline(t, P)(u)
    elif kind == 'pchip' and len(P) > 2: Q = PchipInterpolator(t, P)(u)
    else: Q = np.stack([np.interp(u, t, P[:, i]) for i in range(3)], 1)
    mid = np.abs(P[:, 2]).max() < 1e-9; Q = settle(Q)
    if mid: Q[:, 2] = 0
    for i in (0, -1):
        if P[i, 2] == 0: Q[i, 2] = 0
    return Q
def arch(ax, a0, a1, r=RA, d=.015):
    a = np.radians(np.linspace(a0, a1, max(3, int(abs(a1 - a0) * np.pi / 180 * r / d))))
    return np.array([at('s', ax + r * np.cos(t), AY + r * np.sin(t)) for t in a])
def between(c, i0, i1):
    """the piece of a curve between the points nearest to i0 and i1"""
    a = np.argmin(np.linalg.norm(c - i0, axis=1)); b = np.argmin(np.linalg.norm(c - i1, axis=1)); return c[a:b + 1] if a <= b else c[b:a + 1][::-1]

# ---- meshes
class Mesh:
    def __init__(s): s.P, s.N, s.E, s.M, s.I, s.T, s.n = [], [], [], [], [], [], 0
    def add(s, P, N, T, mat, part=0, edge=.05):
        P = np.asarray(P, float).reshape(-1, 3); N = np.asarray(N, float).reshape(-1, 3); T = np.array(T, int).reshape(-1, 3)
        N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); ok = np.linalg.norm(g, axis=1) > 1e-10; T, g = T[ok], g[ok]
        flip = (g * N[T].sum(1)).sum(1) < 0; T[flip] = T[flip][:, ::-1]
        s.P.append(P); s.N.append(N); s.T.append(T + s.n); k = len(P)
        for l, v in ((s.E, edge), (s.M, mat), (s.I, part)): l.append(np.broadcast_to(np.asarray(v, float), (k,)).copy())
        s.n += k; return s.n - k, k
    def done(s): return [np.concatenate(a) for a in (s.P, s.N, s.E, s.M, s.I, s.T)]
    def grid(s, G, mat, part=0, closeu=False, closev=False, N=None, out=None, edge=.05):
        """G[m, n, 3]: a sheet of points; normals from its own neighbours; out = a point inside, to turn them outwards"""
        G = np.asarray(G, float); m, n = G.shape[:2]
        if N is None:
            du = np.roll(G, -1, 0) - np.roll(G, 1, 0) if closeu else np.gradient(G, axis=0); dv = np.roll(G, -1, 1) - np.roll(G, 1, 1) if closev else np.gradient(G, axis=1); N = np.cross(du, dv)
            bad = np.linalg.norm(N, axis=2) < 1e-12
            for i, j in zip(*np.where(bad)): N[i, j] = N[min(max(i, 1), m - 2), j if closev else min(max(j, 1), n - 2)]
        if out is not None and ((G - np.asarray(out)) * N).sum() < 0: N = -N
        i = np.arange(m * n).reshape(m, n); a = i if closeu else i[:-1]; b = np.roll(i, -1, 0) if closeu else i[1:]
        q = (a, b, np.roll(b, -1, 1), np.roll(a, -1, 1)) if closev else (a[:, :-1], b[:, :-1], b[:, 1:], a[:, 1:])
        q = [t.ravel() for t in q]; T = np.r_[np.stack([q[0], q[1], q[2]], 1), np.stack([q[0], q[2], q[3]], 1)]
        return s.add(G.reshape(-1, 3), N.reshape(-1, 3), T, mat, part, edge)

DARK = 9
def panel(mesh, loops, chart, mat, part=0, h=.0135, off=0., gap=.0024, turn=.0145, deep=.034, thr=.066, close=True, hem=True):
    """cuts one panel out of the surface. loops[0] = outline, the rest holes; each is a list of (points, kind), kind = gap | open | deep"""
    from scipy.ndimage import maximum_filter
    rings = []; polys = []
    for loop in loops:
        P = []; K = []                                                                     # K[i]: kind of the edge that ends at point i
        for c, kind in loop:
            c = np.asarray(c)
            if P and np.linalg.norm(P[-1] - c[0]) < .0045: c = c[1:]
            P += list(c); K += [kind] * len(c)
        P = np.array(P); K = np.array(K)
        if np.linalg.norm(P[0] - P[-1]) < .0045: P = P[:-1]; K[0] = K[-1]; K = K[:-1]
        n = len(P); mids = np.abs(P[:, 2]) < 1e-9; kind = np.array(['mid' if mids[i] and mids[(i + 1) % n] else K[(i + 1) % n] for i in range(n)])   # of the edge i -> i+1
        rings.append((P, kind)); polys.append(chart.to2(P))
    big = lambda g: g if g.geom_type == 'Polygon' else max(g.geoms, key=lambda x: x.area)
    outline = big(sg.Polygon(polys[0], polys[1:]).buffer(0)); ringsA = []; A2 = []
    for P, kind in rings:
        n = len(P); N = normal(P); e = np.roll(P, -1, 0) - P; e /= np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-9); nm = N + np.roll(N, -1, 0); nm /= np.linalg.norm(nm, axis=1, keepdims=True)
        m = np.cross(nm, e); mid = (P + np.roll(P, -1, 0)) / 2; inside = shapely.contains_xy(outline, *chart.to2(mid + m * .002).T); print('    ', part, mat, 'inside', inside.mean().round(2), 'valid', sg.Polygon(polys[0], polys[1:]).is_valid, 'area', round(sg.Polygon(polys[0], polys[1:]).area, 3), round(outline.area, 3)) if .1 < inside.mean() < .9 or abs(sg.Polygon(polys[0], polys[1:]).area - outline.area) > .002 else None; m = m if inside.mean() > .5 else -m
        def inset(v):
            dv = np.where(kind == 'mid', 0., v); m0, m1 = np.roll(m, 1, 0), m; d0, d1 = np.roll(dv, 1), dv; c = (m0 * m1).sum(1); s2 = np.maximum(1 - c * c, 1e-9)
            a = (d0 - c * d1) / s2; b = (d1 - c * d0) / s2; par = c > .985; a = np.where(par, d0 / 2, a); b = np.where(par, d1 / 2, b); o = m0 * a[:, None] + m1 * b[:, None]
            L = np.linalg.norm(o, axis=1, keepdims=True); cap = 2.2 * abs(v); o = np.where(L > cap, o * cap / np.maximum(L, 1e-9), o); return P + o, np.sign(v) * o / np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-9)
        out = []; zero = np.abs(P[:, 2]) < 1e-9
        for v, dep, mixn in ((gap + .0030, 0., 0.), (gap + .0008, .0008, .72), (gap, .0030, 1.)):
            q, into = inset(v); q = settle(q, 3); q[zero, 2] = 0; nn = normal(q); out.append((q - nn * (dep + off), nn * (1 - mixn) - into * mixn))
        q, into = inset(gap); q = settle(q, 3); nn = normal(q); has = lambda k: (kind == k) | (np.roll(kind, 1) == k)
        dep = np.where(has('deep'), deep, np.where(has('open'), .030, turn))[:, None]
        out.append((q - nn * (dep + off), -into)); w, _ = inset(-(gap + .0022)); out.append((w - nn * (dep + off), nn)); ringsA.append((out, kind)); A2.append(chart.to2(out[0][0] + normal(out[0][0]) * off if off else out[0][0]))
    inner = big(sg.Polygon(A2[0], A2[1:]).buffer(0)); x0, y0, x1, y1 = inner.bounds; nj = int((y1 - y0) / (h * .866)) + 3; ni = int((x1 - x0) / h) + 8
    I, J = np.meshgrid(np.arange(-nj, ni), np.arange(nj), indexing='ij'); q = np.stack([x0 + (I + J * .5) * h, y0 + J * h * .866], -1); ok = shapely.contains_xy(inner.buffer(-max(h * .55, .0095)), q[..., 0], q[..., 1])
    p3 = np.zeros(q.shape[:2] + (3,)); nn = np.zeros_like(p3); two = (I % 2 == 0) & (J % 2 == 0); ok2 = np.zeros(ok.shape, bool)
    def measure(where): pt, hit = chart.to3(q[where]); p3[where] = pt; nn[where] = normal(pt); ok2[where] = hit
    def bending(w, g):
        b = np.zeros(ok.shape)
        for di, dj in ((g, 0), (0, g), (-g, g)):
            o2 = np.roll(w, (-di, -dj), (0, 1)) & w; ang = np.where(o2, np.linalg.norm(np.roll(nn, (-di, -dj), (0, 1)) - nn, axis=-1), 0); b = np.maximum(b, np.maximum(ang, np.roll(ang, (di, dj), (0, 1))))
        return b
    measure(ok & two); b2 = bending(ok2 & two, 2); med = maximum_filter(b2, 9) > thr * .84; fine = ok & (maximum_filter(b2, 5) > thr * 1.7) & ~two; measure(fine)
    near = np.full(ok.shape, 9.); near[ok2] = shapely.distance(shapely.points(q[ok2]), inner.boundary)
    take = ok2 & (fine | (maximum_filter(fine, 3) & two) | (med & two) | ((I % 4 == 0) & (J % 4 == 0)) | (two & (near < h * 2.4)))
    nb = sum(map(len, A2)); B2 = np.concatenate(A2); ring = []; k = 0
    for r in ringsA: n = len(r[1]); ring += [(k + i, k + (i + 1) % n) for i in range(n)]; k += n
    ring = np.array(ring); jig = np.random.default_rng(3).standard_normal(q.shape) * 1e-7
    for again in range(7):                                                                 # points that push an edge of the outline out of the net go
        q2 = q[take]; all2 = np.r_[B2, (q + jig)[take]]; T = Delaunay(all2).simplices; cen = all2[T].mean(1); T = T[shapely.contains_xy(inner.buffer(1e-5), cen[:, 0], cen[:, 1])]
        have = {tuple(sorted(e)) for t in T.tolist() for e in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0]))}; lost = np.array([(i, j) for i, j in ring.tolist() if (min(i, j), max(i, j)) not in have]).reshape(-1, 2)
        if not len(lost) or again == 6: break
        mids_ = (B2[lost[:, 0]] + B2[lost[:, 1]]) / 2; rad = np.linalg.norm(B2[lost[:, 0]] - B2[lost[:, 1]], axis=1) * (.55 + .12 * again); idx = np.argwhere(take); D = np.linalg.norm(q2[:, None] - mids_[None], axis=2) < rad[None]; gone = D.any(1); take[tuple(idx[gone].T)] = False
    if len(lost): print('  panel', mat, part, 'lost edges', len(lost))
    pin = p3[take]; nin = nn[take]
    d2 = np.full(len(all2), .003); d2[nb:] = near[take] + .003
    Pa = np.concatenate([r[0][0][0] for r in ringsA] + [pin - nin * off]); Na = np.concatenate([r[0][0][1] for r in ringsA] + [nin]); Na[np.abs(Pa[:, 2]) < 1e-9, 2] = 0
    mesh.add(Pa, Na, T, mat, part, d2)
    for out, kind in ringsA if hem else ():
        n = len(kind)
        def strip(e, p, q, np_, nq, mat_, ed):
            if len(e): mesh.add(np.r_[p, q], np.r_[np_, nq], np.r_[np.stack([e, (e + 1) % n, (e + 1) % n + n], 1), np.stack([e, (e + 1) % n + n, e + n], 1)], mat_, part, ed)
        e = np.where(kind != 'mid')[0]
        for i, ed in ((0, .002), (1, .001), (2, 0.)): strip(e, out[i][0], out[i + 1][0], out[i][1], out[i + 1][1], mat, ed)
        if close: strip(np.where(kind == 'gap')[0], out[3][0], out[4][0], out[4][1], out[4][1], DARK, 0.)
    return outline
