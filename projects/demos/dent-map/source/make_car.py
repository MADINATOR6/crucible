"""Builds the car of the dent map: python make_car.py <out.js>. Needs numpy, scipy, shapely, embreex.
Only the right half is stored (z >= 0); the page mirrors it. Things that are not symmetrical (steering wheel) are stored whole."""
import sys, base64, json, time
from car_core import *
T0 = time.time(); half = Mesh(); glass = Mesh(); whole = Mesh()
PAINT, PLASTIC, RUBBER, ALLOY, GLASS, CHROME, LIGHT, RED, CLOTH, _, STEEL, PLATE, LINING, GLOSS, GRAPHITE, AMBER, LENS = range(17)
BUMPF, BONNET, GUARD, DOORF, DOORR, QUARTER, SILL, ROOF, GATE, BUMPR, PILLAR, MIRROR, HEAD, TAIL, SCREEN, WINDOW, REARWIN, WHEEL = range(1, 19)

# ================= lines on the body, right side =================
BF = curve([('f',0,.772),('f',.25,.770),('f',.47,.764)])                                  # front edge of the bonnet
BL = curve([BF[-1],('t',1.945,.565),('t',1.86,.634),('t',1.76,.676),('t',1.60,.710),('t',1.40,.730),('t',1.15,.741),('t',.875,.738)])   # side edge of the bonnet
BR = curve([('t',1.078,0),('t',1.064,.2),('t',1.020,.40),('t',.950,.58),BL[-1]])           # rear edge of the bonnet
TIP = BL[np.argmin(abs(BL[:, 0] - 1.66))]
HL = curve([TIP,('s',1.725,.782),('s',1.80,.730),('s',1.89,.692),('f',.60,.662),('f',.470,.660)])   # lower edge of the headlight
HB = HL[np.argmin(abs(HL[:, 0] - 1.79))]
HI = curve([HL[-1],('f',.448,.705),BF[-1]])
GB = curve([HB,('s',1.70,.664),('s',1.60,.605),('s',AF+RA*np.cos(np.radians(47)),AY+RA*np.sin(np.radians(47)))])   # guard to bumper
DF1 = curve([('s',.862,.300),('s',.846,.45),('s',.826,.65),('s',.808,.80),('s',.800,.88),('s',.797,.950)])
WSb = curve([('f',0,1.018),('f',.25,1.014),('f',.45,1.004),('f',.60,.991),('f',.680,.980)])
WSs = curve([WSb[-1],('f',.640,1.10),('f',.592,1.22),('f',.545,1.315),('f',.508,1.368)])
WSt = curve([WSs[-1],('f',.36,1.384),('f',.17,1.391),('f',0,1.393)])
RD = curve([WSs[-1],('t',.08,.524),('t',-.4,.530),('t',-1.0,.512),('t',-1.4,.476),('t',-1.6,.444)])
RR = curve([('t',-1.588,0),('t',-1.590,.25),RD[-1]])
TT = curve([('r',0,1.384),('r',.25,1.381),('r',.425,1.372)])
TG = curve([TT[-1],('r',.492,1.25),('r',.552,1.10),('r',.596,1.0),('r',.614,.92),('r',.612,.82),('r',.592,.735),('r',.556,.678)])
TB = curve([TG[-1],('r',.50,.667),('r',.30,.663),('r',0,.662)])
LT = curve([('r',.614,.950),('s',-1.86,.952),('s',-1.74,.938),('s',-1.61,.898)])             # tail light, upper edge
LB = curve([LT[-1],('s',-1.70,.850),('s',-1.79,.778),('s',-1.87,.742),('r',.594,.742)])
RB1 = curve([TG[-1],('r',.62,.676),('s',-1.80,.662),('s',-1.66,.616),('s',AR+RA*np.cos(np.radians(135)),AY+RA*np.sin(np.radians(135)))])   # quarter to rear bumper
FC = at('s', .655, .966)
BT = curve([DF1[-1],FC,('s',.3,.973),('s',0,.979),('s',-.6,.997),('s',-1.0,1.020)])
i0 = np.argmin(np.linalg.norm(BT - FC, axis=1)); BT0, BT1 = BT[:i0 + 1], BT[i0:]
TIPW = [('s',-1.345,1.092),('s',-1.392,1.112),('s',-1.402,1.140),('s',-1.375,1.172)]            # the window comes to a point in the rear pillar
DL = curve([BT[-1],('s',-1.18,1.049)]+TIPW+[('s',-1.23,1.262),('s',-1.0,1.330),('s',-.6,1.370),('s',-.2,1.375),('s',-.02,1.363),('s',.10,1.321),('s',.30,1.203),('s',.48,1.083),BT1[0]])
BP = curve([BT[np.argmin(abs(BT[:, 0] + .215))],('s',-.212,.75),('s',-.207,.5),('s',-.20,.300)])
RDR = curve([BT[-1],('s',-1.034,.91),('s',-1.024,.78),('s',-.984,.665),('s',-.918,.55),('s',-.878,.42),('s',-.868,.300)])
ST1 = curve([('s',.862,.300),('s',.3,.300),('s',-.20,.300)]); ST2 = curve([('s',-.20,.300),('s',-.5,.300),('s',-.868,.300)])
am = np.degrees(np.arcsin((.300 - AY) / RA)); al = np.degrees(np.arcsin((.218 - AY) / RA)); ak = np.degrees(np.arcsin((.180 - AY) / RA))
AFg, AFs, AFb = arch(AF, 47, 180 - am), arch(AF, 180 - am, 180 - al), arch(AF, np.degrees(np.arcsin((.226 - AY) / RA)), 47)
ARq, ARs, ARb = arch(AR, am, 135), arch(AR, al, am), arch(AR, 135, 180 - np.degrees(np.arcsin((.262 - AY) / RA)))
line = lambda a, b: curve([a, b], 'line')
SB = curve([AFs[-1],('s',.4,.218),('s',-.4,.218),ARs[0]]); SK = curve([('s',.975,.180),('s',.4,.180),('s',-.4,.180),('s',-.975,.180)])
FB = curve([AFb[0],('s',1.80,.222),('f',.55,.214),('f',.3,.212),('f',0,.212)]); RBB = curve([ARb[-1],('s',-1.78,.285),('r',.60,.312),('r',.47,.352),('r',.3,.356),('r',0,.356)])
FK = curve([('s',1.632,.184),('s',1.80,.178),('f',.55,.170),('f',.3,.168),('f',0,.168)]); RK = curve([('s',-1.620,.222),('s',-1.78,.226),('r',.5,.228),('r',.3,.228),('r',0,.228)])
print('lines', round(time.time() - T0, 1))

# ================= panels =================
FANG, FANF, FLAT, FANL = Wrap(.72), Wrap(.93, .5), Wrap(), Wrap(.66)
G, O, D = 'gap', 'open', 'deep'
def hole(pts, kind='smooth'): c = curve(pts + [pts[0]], kind); return c[:-1]
def rounded(pts, r=.02):
    """polygon with softened corners, points as at() tuples all of one kind; for half shapes the ends at 0 stay"""
    k = pts[0][0]; q = np.array([p[1:] for p in pts]); out = []; n = len(q)
    for i in range(n):
        a, b, c = q[i - 1], q[i], q[(i + 1) % n]
        if b[0] == 0: out.append(tuple(b)); continue
        u = (a - b) / np.linalg.norm(a - b); v = (c - b) / np.linalg.norm(c - b); rr = min(r, .45 * np.linalg.norm(a - b), .45 * np.linalg.norm(c - b)); s, e = b + u * rr, b + v * rr
        for t in np.linspace(0, 1, 6): out.append(tuple((1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e))
    return [(k, float(x), float(y)) for x, y in out]
def loop3(pts, d=.015):
    P = np.array([at(*p) for p in pts]); P = np.r_[P, P[:1]]; out = []
    for a, b in zip(P[:-1], P[1:]):
        n = max(1, int(np.linalg.norm(b - a) / d)); out += [a + (b - a) * t for t in np.linspace(0, 1, n, endpoint=False)]
    Q = settle(np.array(out)); Q[np.abs(np.array(out)[:, 2]) < 1e-9, 2] = 0; return Q
def half_hole(pts, r=.02): return [(np.r_[(l := loop3(rounded(pts, r))), l[:1]], D)]

UP = [('f',0,.742),('f',.40,.738),('f',.436,.724),('f',.41,.684),('f',0,.676)]            # upper slot between the headlights
LOW = [('f',0,.462),('f',.47,.462),('f',.555,.430),('f',.500,.262),('f',0,.256)]            # lower intake
VENT = [('f',.625,.520),('f',.700,.500),('f',.712,.372),('f',.640,.300)]
panel(half, [[(BF, G), (HI[::-1], G), (between(HL, HL[-1], HB), G), (GB, G), (AFb[::-1], O), (FB, O), (curve([FB[-1],('f',0,.45),BF[0]]), G)]] + [half_hole(UP, .012), half_hole(LOW, .03), half_hole(VENT, .016)], FANL, PAINT, BUMPF)
panel(half, [[(BF, G), (BL, G), (BR[::-1], G), (curve([BR[0],('t',1.6,0),BF[0]]), G)]], Tilt(38), PAINT, BONNET)
panel(half, [[(DF1, G), (line(DF1[-1], BL[-1]), G), (BL[::-1][:len(BL) - np.argmin(np.linalg.norm(BL - TIP, axis=1))], G), (between(HL, TIP, HB), G), (GB, G), (AFg, O), (line(AFg[-1], DF1[0]), G)]], FANG, PAINT, GUARD)
panel(half, [[(DF1, G), (BT[:np.argmin(abs(BT[:, 0] + .215)) + 1], G), (BP, G), (ST1[::-1], G)]], FLAT, PAINT, DOORF)
panel(half, [[(BP[::-1], G), (BT[np.argmin(abs(BT[:, 0] + .215)):], G), (RDR, G), (ST2[::-1], G)]], FLAT, PAINT, DOORR)
panel(half, [[(ST1, G), (ST2, G), (line(ST2[-1], ARq[0]), G), (ARs[::-1], O), (SB[::-1], O), (AFs[::-1], O), (line(AFs[0], ST1[0]), G)]], FLAT, PAINT, SILL)
panel(half, [[(WSt[::-1], G), (RD, G), (RR[::-1], G), (curve([RR[0],('t',-.6,0),WSt[-1]]), G)]], Top(), PAINT, ROOF)
n0 = half.n
panel(half, [[(line(WSs[0], DF1[-1])[::-1], G), (WSs, G), (RD, G), (line(RD[-1], TG[0]), G), (between(TG, TG[0], LT[0]), G), (LT, G), (LB, G), (between(TG, LB[-1], TG[-1]), G), (RB1, G), (ARq[::-1], O), (line(ARq[0], RDR[-1]), G), (RDR[::-1], G), (DL, G), (BT0[::-1], G)]], FANF, PAINT, QUARTER)
panel(half, [[(TT, G), (TG, G), (TB, G), (curve([TB[-1],('r',0,.9),TT[0]]), G)], [(np.r_[(w := loop3(rounded(RW := [('r',0,1.352),('r',.365,1.342),('r',.437,1.225),('r',.505,1.045),('r',.28,1.026),('r',0,1.020)], .045))), w[:1]], G)]], FLAT, PAINT, GATE)
panel(half, [[(TB[::-1], G), (RB1, G), (ARb, O), (RBB, O), (curve([RBB[-1],('r',0,.45),TB[-1]]), G)]], FLAT, PAINT, BUMPR)
panel(half, [[(BR, G), (line(BL[-1], DF1[-1]), G), (line(DF1[-1], WSb[-1]), G), (WSb[::-1], G), (curve([WSb[0], BR[0]], 'line'), G)]], Top(), PLASTIC, BONNET, off=.004, h=.012)
for top_, low_, part in ((FB, FK, BUMPF), (SB, SK, SILL), (RBB, RK, BUMPR)):
    ends = [(line(top_[-1], low_[-1]), G)]; panel(half, [[(top_, G)] + ends + [(low_[::-1], O), (line(low_[0], top_[0]), O)]], FLAT, PLASTIC, part, h=.014, off=.002)
print('panels', half.n, round(time.time() - T0, 1))

# black window surround and the glass in it
def shrink(c, d):
    """closed line moved inwards on the surface"""
    n = normal(c); e = np.roll(c, -1, 0) - np.roll(c, 1, 0); e /= np.linalg.norm(e, axis=1, keepdims=True); m = np.cross(n, e); cen = c.mean(0); m = m if ((cen - c) * m).sum() > 0 else -m; q = settle(c + m * d); q[np.abs(c[:, 2]) < 1e-9, 2] = 0; return q
DLO = np.r_[BT1, DL[1:-1]]; inner = shrink(DLO, .017)
def cutx(c, a, b):
    """part of a closed line with a(y) > x > b(y): closed again with straight pillars"""
    x, y = c[:, 0], c[:, 1]; keepit = (x < a(y)) & (x > b(y)); i = np.where(~keepit)[0]
    if len(i): c = np.roll(c, -i[-1] - 1, 0) if i[-1] + 1 < len(c) else np.roll(c, -i[0], 0); 
    x, y = c[:, 0], c[:, 1]; keepit = (x < a(y)) & (x > b(y)); return c[keepit]
def pane(a, b):
    c = cutx(inner, a, b); runs = np.split(np.arange(len(c)), np.where(np.linalg.norm(np.diff(c, axis=0), axis=1) > .03)[0] + 1); P = []
    pieces = [c[r] for r in runs if len(r) > 1]; out = []
    for i, p in enumerate(pieces): out.append(p); q = pieces[(i + 1) % len(pieces)]; out.append(line(p[-1], q[0]))
    return np.concatenate([o[:-1] if k else o for k, o in enumerate(out)])
panes = [pane(lambda y: 9 + 0 * y, lambda y: -.150 - .06 * (y - .95)), pane(lambda y: -.268 - .06 * (y - .95), lambda y: -.985 + .10 * (y - .95)), pane(lambda y: -1.030 + .10 * (y - .95), lambda y: -9 + 0 * y)]
clos = lambda p: np.r_[p, p[:1]]
panel(half, [[(clos(DLO), G)]] + [[(clos(p), O)] for p in panes], FANF, GLOSS, WINDOW, off=.0035, h=.012)
for p in panes: panel(glass, [[(clos(p), G)]], FANF, GLASS, WINDOW, off=.0065, h=.014, hem=False)
panel(glass, [[(WSb, G), (WSs, G), (WSt, G), (curve([WSt[-1],('f',0,1.2),WSb[0]]), G)]], Top(), GLASS, SCREEN, off=.003, h=.014, hem=False)
panel(glass, [[(np.r_[(w := loop3(rounded(RW, .045))), w[:1]], G)]], Rear(), GLASS, REARWIN, off=.003, h=.014, hem=False)
# lamps
HLO = [(BL[:np.argmin(np.linalg.norm(BL - TIP, axis=1)) + 1], G), (HL, G), (HI, G)]; TLO = [(LT, G), (LB, G), (between(TG, LB[-1], LT[0]), G)]
panel(glass, [HLO], FANL, LENS, HEAD, off=.001, h=.010, hem=False)
panel(half, [HLO], FANL, GLOSS, HEAD, off=.045, h=.012, gap=.003)
panel(half, [TLO], FLAT, RED, TAIL, h=.0085)
print('glass', half.n, glass.n, round(time.time() - T0, 1))

# strips that follow the surface: raised or sunk mouldings
def moulding(c, w, up, mat, part, sect=7, base=None, mesh=half):
    """a rounded bead along the line c, w wide, its top `up` above the surface"""
    n = normal(c); e = np.gradient(c, axis=0); e /= np.linalg.norm(e, axis=1, keepdims=True); m = np.cross(n, e); a = np.linspace(-1, 1, sect); prof = up - (w * .5) * (1 - np.sqrt(np.clip(1 - a ** 2 * .98, 0, 1)))
    mesh.grid(c[:, None] + m[:, None] * (a * w / 2)[None, :, None] + n[:, None] * prof[None, :, None], mat, part, out=c.mean(0) * [1, .6, .2])
moulding(RD, .011, -.0005, GLOSS, ROOF)
moulding(curve([BT1[2],('s',.3,.977),('s',0,.983),('s',-.6,1.001),('s',-.985,1.023)]), .010, .0035, PLASTIC, DOORF)

# grilles: a dark ground and slats
def ground(pts, chart, off, mat=PLASTIC, part=BUMPF): panel(half, [half_hole(pts, .02)], chart, mat, part, off=off, h=.011, hem=False)
grow = lambda pts, d, cy: [(k, 0 if a == 0 else a + d, b + (d if b > cy else -d)) for k, a, b in pts]
ground(grow(UP, .006, .705), FLAT, .032, GLOSS); ground(grow(LOW, .010, .35), FLAT, .032, GLOSS); ground(grow(VENT, .012, .43), FLAT, .032, GLOSS)
def slat(kind, y, z0, z1, off, hgt, mat=GLOSS, part=BUMPF):
    c = curve([(kind, z, y) for z in np.linspace(z0, z1, 7)]); n = normal(c); n[:, 1] = 0; n /= np.linalg.norm(n, axis=1, keepdims=True); up = np.array([0, 1., 0])
    prof = [(-.02, .5), (-.004, .5), (0, .3), (0, -.3), (-.004, -.5), (-.02, -.5)]
    half.grid(np.stack([c + n * (a - off) + up * b * hgt for a, b in prof], 1), mat, part, out=c.mean(0) - n.mean(0) * .05)
for y in (.286, .316, .346, .376, .406, .436): slat('f', y, 0, .495 + (y - .29) * .32, .012, .009)
slat('f', .722, 0, .405, .008, .007, CHROME); slat('f', .700, 0, .40, .012, .006)
for y in (.36, .405, .45): slat('f', y, .642, .700, .014, .008)
print('trim', half.n, round(time.time() - T0, 1))

# ================= loose parts =================
def tube(path, r, mat, part=0, mesh=half, k=10, caps=True, squash=1., up=(0, 1, 0)):
    path = np.asarray(path, float); r = np.broadcast_to(r, (len(path),)); e = np.gradient(path, axis=0); e /= np.linalg.norm(e, axis=1, keepdims=True); u = np.cross(np.asarray(up, float), e); u /= np.maximum(np.linalg.norm(u, axis=1, keepdims=True), 1e-6); v = np.cross(e, u); a = np.linspace(0, 2 * np.pi, k, endpoint=False)
    G = path[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * u[:, None] + squash * np.sin(a)[None, :, None] * v[:, None]); N = np.cos(a)[None, :, None] * u[:, None] * squash + np.sin(a)[None, :, None] * v[:, None]
    if caps: G = np.concatenate([path[:1, None] + 0 * G[:1], G, path[-1:, None] + 0 * G[:1]]); N = np.concatenate([np.broadcast_to(-e[:1, None], N[:1].shape), N, np.broadcast_to(e[-1:, None], N[:1].shape)])
    mesh.grid(G, mat, part, closev=True, N=N)
def lathe(prof, mat, part=0, mesh=None, k=56, c=(0, 0, 0), flip=-1):
    """prof: (r, z) list turned about z"""
    prof = np.asarray(prof, float); a = np.linspace(0, 2 * np.pi, k, endpoint=False); G = np.stack([prof[:, None, 0] * np.cos(a), prof[:, None, 0] * np.sin(a), np.broadcast_to(prof[:, None, 1], (len(prof), k))], -1)
    d = np.gradient(prof, axis=0) * flip; nr, nz = d[:, 1], -d[:, 0]; NN = np.stack([nr[:, None] * np.cos(a), nr[:, None] * np.sin(a), np.broadcast_to(nz[:, None], (len(prof), k))], -1); mesh.grid(G + np.asarray(c), mat, part, closev=True, N=NN)
def sharp(prof, soft=.0012):
    """doubles the corners of a lathe profile so that they stay crisp but catch a line of light"""
    p = np.asarray(prof, float); out = [p[0]]
    for i in range(1, len(p) - 1):
        a, b, c = p[i - 1], p[i], p[i + 1]; u = (a - b); v = (c - b); lu, lv = np.linalg.norm(u), np.linalg.norm(v); s = min(soft, lu * .3, lv * .3); out += [b + u / lu * s * 2.2, b + u / lu * s, b + v / lv * s, b + v / lv * s * 2.2]
    return np.array(out + [p[-1]])
def ball(c, r, mat, part=0, mesh=half, m=10, k=16, half_=None):
    a = np.linspace(0, np.pi, m); b = np.linspace(0, 2 * np.pi, k, endpoint=False); n = np.stack([np.cos(a)[:, None] + 0 * b, np.sin(a)[:, None] * np.cos(b), np.sin(a)[:, None] * np.sin(b)], -1); mesh.grid(np.asarray(c) + n * np.asarray(r), mat, part, closev=True, N=n / np.asarray(r))
def rbox(c, s, r, mat, part=0, mesh=whole, m=None, k=5, p=4.):
    """box with round edges; m: 3x3 turn"""
    c, s = np.asarray(c, float), np.asarray(s, float) / 2; r = min(r, s.min() * .98)
    for ax in range(3):
        for sg_ in (-1, 1):
            u, v = [i for i in range(3) if i != ax]; t = lambda q: np.r_[-q, -q + (1 - np.cos(np.linspace(0, np.pi / 2, k))) * r * .9999, q - (1 - np.cos(np.linspace(np.pi / 2, 0, k))) * r * .9999, q]
            A, B = np.meshgrid(np.unique(t(s[u])), np.unique(t(s[v])), indexing='ij'); P = np.zeros(A.shape + (3,)); P[..., u] = A; P[..., v] = B; P[..., ax] = sg_ * s[ax]
            core = np.clip(P, -(s - r), s - r); n = P - core; n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9); Q = core + n * r
            if m is not None: Q = Q @ np.asarray(m).T; n = n @ np.asarray(m).T
            mesh.grid(Q + c, mat, part, N=n)
def turnz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])

# ---- wheel, axis z, outside = +z
def wheel(cx, cy, cz, spin):
    w = Mesh(); R = .315
    tyre = [(.210,-.080),(.218,-.092),(.235,-.0985),(.262,-.1000),(.286,-.0960),(.301,-.088),(.3105,-.074),(.3145,-.055)]
    tread = []
    for g in (-.036, 0., .036): tread += [(.315, g - .0055), (.3085, g - .0035), (.3085, g + .0035), (.315, g + .0055)]
    prof = tyre + [(.315, -.046)] + tread + [(.315, .046)] + [(r, -z) for r, z in tyre[::-1]]
    fine = [];  P = np.array(prof)
    side = np.array([(.211,.080),(.2175,.0905),(.2205,.0945),(.2235,.0928),(.229,.0945),(.243,.0985),(.2495,.0994),(.252,.1008),(.2555,.1008),(.258,.0993),(.269,.0988),(.283,.0965),(.2925,.0928),(.295,.0934),(.298,.0912),(.304,.0855),(.309,.0785),(.3125,.0690),(.3145,.0570),(.315,.046)])[::-1]
    lathe(np.r_[P[:len(tyre) + 1 + len(tread) + 1], side[1:]], RUBBER, WHEEL, w, 60, flip=1)
    rim = sharp([(.160,-.085),(.197,-.083),(.199,-.02),(.199,.030),(.2035,.060),(.210,.0755),(.2145,.0835),(.2195,.0885),(.2215,.0870),(.2200,.0800),(.211,.074)], .0015); lathe(rim, ALLOY, WHEEL, w, 60)
    lathe([(.0,-.030),(.09,-.030),(.199,-.030)], DARK, WHEEL, w, 40)
    lathe(sharp([(.055,-.006),(.060,.000),(.150,.000),(.155,-.004),(.155,-.020)]), STEEL, WHEEL, w, 56)                         # brake disc
    # five pairs of spokes: bright face, dark flanks
    n = 5
    for i in range(n):
        for sgn in (-1, 1):
            t = np.linspace(0, 1, 11); r = .040 + t * .1675; mid = 2 * np.pi * i / n + spin + sgn * (.150 + .085 * t ** 1.2) ; wid = (.0185 - .0030 * t + .006 * np.exp(-(t / .12) ** 2) + .006 * np.exp(-((1 - t) / .10) ** 2)); z = .046 + .020 * t ** 1.6 + .006 * np.exp(-((1 - t) / .1) ** 2)
            c = np.stack([r * np.cos(mid), r * np.sin(mid)], 1); e = np.gradient(c, axis=0); e /= np.linalg.norm(e, axis=1, keepdims=True); s = np.stack([-e[:, 1], e[:, 0]], 1)
            sec = [(-.80, -.034), (-.86, -.004), (-.80, -.0008), (-.70, 0.), (0, .0006), (.70, 0.), (.80, -.0008), (.86, -.004), (.80, -.034)]
            Gq = np.stack([np.concatenate([c + s * (a * wid)[:, None], (z + b)[:, None]], 1) for a, b in sec], 1); cen = np.array([c[:, 0].mean(), c[:, 1].mean(), 0])
            w.grid(Gq[:, 2:7], ALLOY, WHEEL, out=cen); w.grid(Gq[:, :3], GRAPHITE, WHEEL, out=cen); w.grid(Gq[:, 6:], GRAPHITE, WHEEL, out=cen)
    lathe(sharp([(0,.0515),(.024,.0515),(.0265,.0490),(.028,.046),(.050,.0445),(.0615,.040),(.064,.020)]), ALLOY, WHEEL, w, 40)
    for i in range(5):
        a = 2 * np.pi * (i + .5) / 5 + spin; lathe(sharp([(0,.050),(.0055,.050),(.0075,.0475),(.0075,.040)]), GRAPHITE, WHEEL, w, 8, (.0415 * np.cos(a), .0415 * np.sin(a), -.001))
    a = spin + .63; G_ = np.array([[(r * np.cos(b), r * np.sin(b), z) for b in np.linspace(a + 1.6, a + 2.5, 9)] for r, z in ((.105, .004), (.105, .018), (.11, .022), (.155, .022), (.160, .018), (.160, -.02))]); w.grid(G_, GRAPHITE, WHEEL, out=(0, 0, -.2))   # brake caliper
    P, N, E, M, I, Tt = w.done(); half.add(P + [cx, cy, cz], N, Tt, M, WHEEL, E)
wheel(AF, .315, .7565, .30); wheel(AR, .315, .7585, .95)
print('wheels', half.n, round(time.time() - T0, 1))

# ---- wheel housings and the underside: dark
for ax in (AF, AR):
    a = np.radians(np.linspace(-19, 199, 34)); z = np.array([.50, .60, .70, .78, .815]); G_ = np.stack([np.stack([ax + (RA + .013) * np.cos(a), AY + (RA + .013) * np.sin(a), 0 * a + q], 1) for q in z], 1); half.grid(G_, DARK, 0, N=np.repeat(np.stack([-np.cos(a), -np.sin(a), 0 * a], 1)[:, None], 5, 1))
    r = np.linspace(0, RA + .013, 5); half.grid(np.stack([np.stack([ax + q * np.cos(a), AY + q * np.sin(a), 0 * a + .50], 1) for q in r], 1), DARK, 0, N=np.tile([0, 0, 1.], (len(a), 5, 1)))
xs = np.linspace(-1.80, 1.93, 60); inw = np.interp(xs, [-1.86, -1.70, -1.66, -.92, -.90, .90, .92, 1.66, 1.70, 1.95], [.55, .66, .50, .50, .70, .70, .50, .50, .66, .55]); half.grid(np.stack([np.stack([xs, 0 * xs + .235, inw * t], 1) for t in np.linspace(0, 1, 5)], 1), DARK, 0, N=np.tile([0, -1., 0], (60, 5, 1)))

# ---- inside: a tub, so that nobody looks through the car
ys = np.linspace(.33, .965, 14); ring_ = [(.93, z) for z in np.linspace(0, .66, 6)] + [(x, .705 - .10 * np.clip((-1.3 - x) / .4, 0, 1)) for x in np.linspace(.90, -1.70, 60)] + [(-1.735, z) for z in np.linspace(.56, 0, 6)]
G_ = np.array([[(x, y, min(z, .47) if min(np.hypot(x - AF, y - AY), np.hypot(x - AR, y - AY)) < RA + .035 else z) for y in ys] for x, z in ring_]); half.grid(G_, CLOTH, 0, out=None if False else (9, .6, .1) if False else (-.3, .6, -9)); half.N[-1] *= -1; half.T[-1] = half.T[-1][:, ::-1]
half.grid(np.array([[(x, .33, z * (.46 if min(abs(x - AF), abs(x - AR)) < RA + .04 else .70)) for z in np.linspace(0, 1, 5)] for x in np.linspace(-1.66, .92, 40)]), CLOTH, 0, N=np.tile([0, 1., 0], (40, 5, 1)))
q = np.array([(x, z) for x in np.linspace(.16, -1.55, 30) for z in np.linspace(0, .49, 9)]); P, h_ = Top().to3(q); Nn = normal(P); half.grid((P - Nn * .035).reshape(30, 9, 3), LINING, 0, N=-Nn.reshape(30, 9, 3))
# dashboard
prof = np.array([(.90,.60),(.52,.60),(.44,.66),(.40,.74),(.405,.82),(.44,.875),(.50,.905),(.60,.925),(.80,.945),(.95,.950)]); prof = np.stack([CubicSpline(np.arange(10), prof[:, i])(np.linspace(0, 9, 40)) for i in (0, 1)], 1); half.grid(np.array([[(x - .10 * (z / .7) ** 2 * (x > .5), y, z) for z in np.linspace(0, .74, 12)] for x, y in prof]), CLOTH, 0, out=(.75, .75, .3))
for z in (.36,):   # hood over the instruments, right-hand drive
    a = np.linspace(-1, 1, 15); half_w = .17; G_ = np.array([[(x, .895 + h1 * np.sqrt(np.clip(1 - t ** 2, 0, 1)), z + half_w * t) for t in a] for x, h1 in ((.415,.030),(.41,.048),(.43,.058),(.50,.060),(.62,.045),(.72,.010))]); whole.grid(G_, PLASTIC, 0, out=(.5, .85, z))
rbox((.405,.86,0), (.02,.12,.22), .008, GLOSS, m=turnz(-.18))                                # screen in the middle
# steering wheel, on the driver's right
tilt = np.radians(24); c0 = np.array([.315, .875, .36]); a = np.linspace(0, 2 * np.pi, 41)[:-1]; ax1 = np.array([np.sin(tilt), np.cos(tilt), 0]); ax2 = np.array([0, 0, 1.]); nrm = np.cross(ax1, ax2); b = np.linspace(0, 2 * np.pi, 11)[:-1]
rad = np.cos(a)[:, None] * ax1 + np.sin(a)[:, None] * ax2; whole.grid(c0 + rad[:, None] * .182 + .0145 * (np.cos(b)[None, :, None] * rad[:, None] + np.sin(b)[None, :, None] * nrm), GLOSS, 0, closeu=True, closev=True, N=np.cos(b)[None, :, None] * rad[:, None] + np.sin(b)[None, :, None] * nrm)
Msw = np.stack([nrm, ax1, ax2], 1); rbox(c0 + nrm * .02, (.05, .11, .15), .022, PLASTIC, m=Msw)
for ang in (0, np.pi, -np.pi / 2):
    d = np.cos(ang + np.pi / 2) * ax1 + np.sin(ang + np.pi / 2) * ax2; tube(np.array([c0 + d * t + nrm * .012 for t in np.linspace(.04, .18, 5)]), .013, PLASTIC, mesh=whole, squash=.6)
tube(np.array([c0 + nrm * t for t in (.02, .10, .20)]), .025, PLASTIC, mesh=whole)
# seats
def seat(x, z, w_=.50):
    s = np.linspace(0, 1, 26); back_ = np.array([(.26,.50),(.24,.565),(.10,.575),(-.10,.545),(-.20,.560),(-.27,.66),(-.33,.86),(-.385,1.06),(-.415,1.115),(-.455,1.10),(-.44,.95),(-.40,.70),(-.36,.45),(-.20,.40)]); p = np.stack([CubicSpline(np.linspace(0, 1, 14), back_[:, i])(s) for i in (0, 1)], 1)
    zz = np.linspace(-1, 1, 13); G_ = []
    for x_, y_ in p:
        top_ = np.clip((y_ - .85) / .27, 0, 1); hw = w_ / 2 * (1 - .28 * top_ ** 2); bol = .028 * np.exp(-((np.abs(zz) - .82) / .16) ** 2); d = np.array([.6, .8]) if y_ < .6 else np.array([1., .15]); G_.append([(x + x_ + d[0] * bo - .012 * (abs(t) > .97), y_ + d[1] * bo, z + hw * t) for t, bo in zip(zz, bol)])
    whole.grid(np.array(G_), CLOTH, 0, out=(x - .15, .60, z)); hc = np.array([x - .425, 1.215, z]); rbox(hc, (.085, .165, .25), .038, CLOTH, m=turnz(.16))
    for dz in (-.06, .06): tube([(x - .425, 1.09, z + dz), (x - .424, 1.17, z + dz)], .006, CHROME, mesh=whole, k=6)
seat(-.02, .36); seat(-.02, -.36)
rbox((-.72,.46,0), (.50,.17,1.22), .05, CLOTH, m=turnz(.08)); rbox((-1.05,.74,0), (.13,.56,1.18), .05, CLOTH, m=turnz(.26))
for z in (-.36, 0, .36): rbox((-1.145,1.075,z), (.075,.12,.23), .032, CLOTH, m=turnz(.2))
half.grid(np.array([[(x, .965 - .02 * k_, z) for z in np.linspace(0, .66, 6)] for k_, x in ((0, -1.16), (0, -1.70), (1, -1.72))]), CLOTH, 0, out=(-1.4, .9, .3))
rbox((.455,1.300,0), (.018,.062,.215), .008, PLASTIC, m=turnz(-.25)); tube([(.46,1.32,0),(.50,1.345,0)], .008, PLASTIC, mesh=whole)
print('inside', half.n, whole.n, round(time.time() - T0, 1))

# ---- door mirror
def mirror():
    t = np.linspace(0, 1, 17); k = 28; a = np.linspace(0, 2 * np.pi, k, endpoint=False); G_ = []; x0, y0 = .590, 1.036
    for v in t:
        s = np.sin(np.pi * np.clip(v * .94 + .06, 0, 1)) ** .42 if v > .5 else np.sin(np.pi * np.clip(v * .94 + .06, 0, 1)) ** .30; z = .840 + .185 * v; h_ = .073 * s * (1 - .10 * v); d = .070 * s * (1 - .25 * v)
        ca, sa = np.cos(a), np.sin(a); px = np.where(ca > 0, d * 1.25 * np.sign(ca) * np.abs(ca) ** .9, -.030 * s * np.abs(ca) ** .28); py = h_ * np.sign(sa) * np.abs(sa) ** .78
        G_.append(np.stack([x0 - .012 * v + px, y0 + .010 * v + py, 0 * a + z], 1))
    G_ = np.array(G_); half.grid(G_, PAINT, MIRROR, closev=True, out=(x0, y0, .93))
    b = np.linspace(0, 2 * np.pi, 36, endpoint=False); f = lambda r, dx: np.stack([x0 - .0345 - dx - .012 * (.935 + r * .074 * np.sign(np.cos(b)) * np.abs(np.cos(b)) ** .6 - .84) / .185, y0 + .006 + r * .056 * np.sign(np.sin(b)) * np.abs(np.sin(b)) ** .6, .935 + r * .074 * np.sign(np.cos(b)) * np.abs(np.cos(b)) ** .6], 1)
    half.grid(np.stack([f(1.10, -.012), f(1.12, .004), f(1.04, .006), f(1.0, .002)]), GLOSS, MIRROR, closev=True, out=(x0 + .2, y0, .935)); half.grid(np.stack([f(1.0, .002), f(.5, .002), f(.01, .002)]), CHROME, MIRROR, closev=True, N=np.tile([-1., .0, -.10], (3, 36, 1)))
    tube([(.620,.965,.765),(.615,.976,.812),(.605,.990,.855),(.597,1.003,.90)], np.array([.030,.026,.024,.022]), PLASTIC, MIRROR, squash=.55)
    c = curve([('s',.655,.955),('s',.60,.985),('s',.545,1.012)]) ; 
    lamp = np.array([[(x0 + .083 - .020 * (v * 1.1) ** 2, y0 + .012 + dy, .875 + .115 * v) for v in np.linspace(0, 1, 12)] for dy in (-.006, 0, .006)]); half.grid(lamp + [[[ -.004, 0, 0]], [[0.0025, 0, 0]], [[-.004, 0, 0]]], AMBER, MIRROR, out=(x0, y0, .93))
mirror()
# ---- door handles: a bar over the recess
for hx, hy in handles:
    t = np.linspace(0, 1, 25); c = np.array([at('s', hx + .108 - .216 * v, hy + .006) for v in t]); c = np.stack([gaussian_filter1d(c[:, i], 4, mode='nearest') for i in range(3)], 1); lift = .030 * (1 - np.abs(2 * t - 1) ** 5); c[:, 2] += lift - .002
    r = .0125 * np.sqrt(np.clip(1 - np.abs(2 * t - 1) ** 9, .05, 1)); tube(c, r, PAINT, DOORF if hx > -.3 else DOORR, k=14, squash=1., up=(0, .0, 1)) if False else None
    a = np.linspace(0, 2 * np.pi, 18, endpoint=False); G_ = np.stack([np.stack([c[i, 0] + 0 * a, c[i, 1] + .0155 * (r[i] / .0125) * np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .8, c[i, 2] + .0085 * (r[i] / .0125) * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .8], 1) for i in range(25)]); half.grid(G_, PAINT, DOORF if hx > -.3 else DOORR, closev=True, out=c.mean(0))
# ---- fuel flap: a fine line on the right rear quarter, whole mesh because only one side has it
def ringline(cx, cy, r, part, mesh):
    a = np.linspace(0, 2 * np.pi, 60); sq = lambda v: np.sign(v) * np.abs(v) ** .45; c = settle(np.array([at('s', cx + r * sq(np.cos(t)), cy + r * sq(np.sin(t))) for t in a])); n = normal(c); e = np.gradient(c, axis=0); e /= np.linalg.norm(e, axis=1, keepdims=True); m = np.cross(n, e)
    mesh.grid(np.stack([c + m * w_ + n * .0004 for w_ in (-.0016, .0016)], 1), DARK, part, N=np.stack([n, n], 1))
ringline(-1.36, .800, .066, QUARTER, whole)

# ---- spoiler over the rear window
def spoiler():
    zz = np.linspace(0, .432, 22); G_ = []
    for z in zz:
        f = z / .432; x0 = -1.589 - .008 * f ** 2; x1 = -1.787 + .024 * f ** 2 + .055 * f ** 9; yt = lambda x: roof(x) - .105 * z * z; pts = []
        for t in np.linspace(0, 1, 9): x = x0 + (x1 + .010 - x0) * t; pts.append((x, yt(x) + .010 * t ** 3))
        yb = yt(x1) + .010; pts += [(x1 + .003, yb - .002), (x1, yb - .007), (x1 + .001, yb - .015), (x1 + .006, yb - .021)]
        for t in np.linspace(.12, 1, 6): x = x1 + .006 + (-1.655 - x1) * t; pts.append((x, yb - .021 - .030 * t - .004 * np.sin(np.pi * t)))
        G_.append([(x, y, z) for x, y in pts])
    G_ = np.array(G_); p0 = Top().to3(np.stack([G_[:, 0, 0], zz], 1))[0]; G_[:, :9, 1] += ((p0[:, 1] - G_[:, 0, 1])[:, None]) * np.linspace(1, 1, 9)[None]; G_[:, 9:, 1] += (p0[:, 1] - roof(p0[:, 0]) + .105 * zz ** 2)[:, None]
    half.grid(G_, PAINT, GATE, out=(-1.65, 1.36, .2)); e = G_[-1]; c = e.mean(0); half.grid(np.stack([e, e * .5 + c * .5 + [0, 0, .006], np.tile(c + [0, 0, .007], (len(e), 1))]), PAINT, GATE, out=c - [0, 0, .1])
    x = G_[:8, 11, 0]; y = G_[:8, 11, 1]; half.grid(np.stack([np.stack([x - .0012, y + d, zz[:8]], 1) for d in (.0055, -.0055)], 1), RED, GATE, N=np.tile([-1., 0, 0], (8, 2, 1)), edge=.016)
spoiler()
# ---- aerial fin
t = np.linspace(0, 1, 26); hh = np.sin(np.linspace(0, np.pi / 2, 9)); G_ = []
for v in t:
    tall = .044 * np.clip(v / .72, 0, 1) ** 1.25 * np.clip((1 - v) / .16, 0, 1) ** .5; wide = .015 * np.sin(np.pi * np.clip(v * .93 + .05, 0, 1)) ** .6; x = -1.33 - .125 * v
    G_.append([(x - .020 * q, roof(x) - .012 * .1 - .001 + tall * q, wide * np.sqrt(max(0, 1 - q ** 2))) for q in hh])
half.grid(np.array(G_), GLOSS, ROOF, out=(-1.40, 1.44, -.02))
# ---- wipers, washer jets, number plates, reflectors
def on_glass(pts, off): c = curve([('f', z, y) for z, y in pts]); return c + normal(c) * off
for pts in ([(.50,1.008),(.20,1.018),(-.02,1.030)], [(-.12,1.020),(-.38,1.022),(-.60,1.040)]):
    P0 = [('f', abs(z), y) for z, y in pts]; c = np.array([at(*p) for p in P0]); c[:, 2] = [z for z, y in pts]; u = np.linspace(0, 1, 24); c = np.stack([np.interp(u, [0, .5, 1], c[:, i]) for i in range(3)], 1); c = settle(c); n = normal(c); tube(c + n * .008, .0045, PLASTIC, 0, whole, 6); tube(np.stack([c[0] * (1 - v) + c[12] * v + n[0] * (.018 + .012 * np.sin(np.pi * v)) for v in np.linspace(0, 1, 10)]), .0065, PLASTIC, 0, whole, 6)
def plate(x, y, zdir, tilt=0.):
    w_, h_ = .372, .134; whole.grid(np.array([[(x + zdir * -.0 + (v * h_ * np.sin(tilt)), y + v * h_ * np.cos(tilt), u * w_ * zdir * -1) for v in np.linspace(-.5, .5, 2)] for u in np.linspace(-.5, .5, 12)]), PLATE, 0, N=np.tile([zdir, 0, 0], (12, 2, 1)))
    rbox((x - zdir * .007, y, 0), (.011, h_ + .014, w_ + .016), .004, PLASTIC)
plate(at('f', 0, .56)[0] + .008, .560, 1, -.0); plate(at('r', 0, .80)[0] - .010, .80, -1, .02)
c = curve([('r',.30,.905),('r',.15,.905),('r',0,.905)]); moulding(c, .022, .010, GLOSS, GATE)
c = curve([('r',.44,.44),('r',.50,.44),('r',.56,.442)]); n = normal(c); half.grid(np.stack([c + n * .002 + [0, d, 0] for d in (.014, 0, -.014)], 1), RED, BUMPR, out=(-1.5, .44, .3), edge=.03)
# ---- headlight insides: two projectors, a light line along the lower edge
def inward(c, d, sink): n = normal(c); e = np.gradient(c, axis=0); e /= np.linalg.norm(e, axis=1, keepdims=True); m = np.cross(n, e); m = m if (m[:, 1]).mean() > 0 else -m; q = settle(c + m * d); return q - normal(q) * sink
c = HL[int(len(HL) * .14):int(len(HL) * .90)]; tube(inward(c, .014, .011), .0062, LIGHT, HEAD, k=8); tube(inward(c, .014, .019), .0105, CHROME, HEAD, k=8)
for (z, y), r in (((.560, .722), .030), ((.648, .748), .027)):
    p = at('f', z, y); n = normal(p[None])[0]; d = np.array([.97, 0, .24]); d /= np.linalg.norm(d); q = p - n * .034; u = np.cross([0, 1, 0], d); v = np.cross(d, u); a = np.linspace(0, 2 * np.pi, 28, endpoint=False); ring = np.cos(a)[:, None] * u + np.sin(a)[:, None] * v
    prof = [(1.28, -.02), (1.28, .006), (1.20, .010), (1.10, .006), (1.04, -.004)]; half.grid(np.stack([q + ring * r * a_ + d * b_ for a_, b_ in prof]), CHROME, HEAD, closev=True, out=q - d * .05)
    m_ = np.linspace(0, np.pi / 2, 7); half.grid(np.stack([q - d * .006 + ring * r * 1.05 * np.sin(b_) + d * .017 * np.cos(b_) for b_ in m_]), LENS, HEAD, closev=True, out=q - d * .05)
print('parts', half.n, whole.n, glass.n, round(time.time() - T0, 1))

# ================= light that corners do not get =================
H, W_, Gm = half.done(), whole.done(), glass.done()
def mirrored(P): Q = P.copy(); Q[:, 2] *= -1; return Q
from embreex import rtcore_scene as rtcs
from embreex.mesh_construction import TriangleMesh
scene = rtcs.EmbreeScene(); solid = np.concatenate([H[0][H[5]], mirrored(H[0])[H[5]], W_[0][W_[5]]]).astype(np.float32); TriangleMesh(scene, solid)
rng = np.random.default_rng(1)
QUICK = int(sys.argv[2]) if len(sys.argv) > 2 else 128
def ao(P, N, rays=QUICK, far=1.3, lift=.0016):
    import multiprocessing as mp
    k = 3; cuts = np.array_split(np.arange(len(P)), k * 4)
    with mp.get_context('fork').Pool(k) as pool: return np.concatenate(pool.starmap(ao_, [(P[c], N[c], rays, far, lift) for c in cuts]))
def ao_(P, N, rays, far, lift):
    out = np.zeros(len(P)); N = np.where(np.isfinite(N), N, 0); N[np.abs(N).sum(1) < .1] = [0, 1, 0]; a = np.where(np.abs(N[:, :1]) > .7, [[0, 1., 0]], [[1., 0, 0]]); u = np.cross(a, N); u /= np.linalg.norm(u, axis=1, keepdims=True); v = np.cross(N, u)
    for k in range(rays):
        r1 = (k + rng.random(len(P))) / rays; r2 = rng.random(len(P)) * 2 * np.pi; s = np.sqrt(r1); d = u * (s * np.cos(r2))[:, None] + v * (s * np.sin(r2))[:, None] + N * np.sqrt(1 - r1)[:, None]
        t = scene.run((P + N * lift).astype(np.float32), d.astype(np.float32), dists=np.full(len(P), far, np.float32), query='DISTANCE'); hit = t < far * .999; out += np.where(hit, np.clip(t / far, 0, 1) ** 1.2 * .75, 1.)
    return out / rays
Ah, Aw, Ag = ao(H[0], H[1]), ao(W_[0], W_[1]), ao(Gm[0], Gm[1])
gx, gz = np.meshgrid(np.linspace(-2.9, 2.9, 116), np.linspace(-1.7, 1.7, 68), indexing='ij'); fl = ao(np.stack([gx.ravel(), 0 * gx.ravel() + .001, gz.ravel()], 1), np.tile([0, 1., 0], (gx.size, 1)), QUICK * 3, 3.0).reshape(gx.shape); fl = (fl + fl[:, ::-1]) / 2
print('light', round(time.time() - T0, 1))

# ================= file =================
def octa(N):
    N = np.where(np.isfinite(N), N, 0); N[np.abs(N).sum(1) < .1] = [0, 1, 0]
    n = N / np.abs(N).sum(1, keepdims=True); o = n[:, :2].copy(); neg = n[:, 2] < 0; sgn = np.where(o >= 0, 1, -1); o[neg] = ((1 - np.abs(n[:, [1, 0]])) * sgn)[neg]; return np.round(o * 32767).astype('<i2')
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
def pack(m, A):
    P, N, E, M, I, T = m; key = np.c_[np.round(P * 12000).astype(int), octa(N), M, I]; _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); T = inv[T]; used = np.zeros(len(first), bool)
    order = []; new = np.full(len(first), -1)                                                 # vertices in the order of use: small steps between numbers
    flat = T.ravel(); _, fi = np.unique(flat, return_index=True); seq = flat[np.sort(fi)]; new[seq] = np.arange(len(seq)); T = new[T]; f = first[seq]
    d = np.diff(np.r_[0, T.ravel()]); raw = np.empty(0, np.uint8); z = np.where(d < 0, -2 * d - 1, 2 * d).astype(np.int64); out = bytearray()
    for v in z.tolist():
        while v > 127: out.append(v & 127 | 128); v >>= 7
        out.append(v)
    info = np.stack([np.round(A[f] * 255), np.clip(np.round(E[f] * 1000 * 4), 0, 255), M[f], I[f]], 1).astype(np.uint8)
    step = lambda a: np.diff(a.astype(np.int64), axis=0, prepend=0)                        # every number as the step from the one before: that packs to half
    two = lambda a: step(a).astype('<i2').view(np.uint8).reshape(-1, 2).T.tobytes(); global blob; blob += two(np.round(P[f] * 12000)) + two(octa(N[f])) + step(info).astype(np.uint8).T.tobytes() + bytes(out)
    return {'n': len(f), 't': len(T), 'x': len(out)}
blob = b''
car = {'half': pack(H, Ah), 'whole': pack(W_, Aw), 'glass': pack(Gm, Ag), 'floor': {'w': 116, 'h': 68}}; blob += np.round(fl.T * 255).astype(np.uint8).tobytes()
import zlib; car['z'] = base64.b64encode(zlib.compress(blob, 9)).decode()
js = '// The car of this page, drawn by make_car.py: right half, middle parts, glass, shadow on the floor. Not taken from a real model.\nconst CAR = ' + json.dumps(car, separators=(',', ':')) + ';\n'
open(sys.argv[1], 'w').write(js); print({k: (v.get('n'), v.get('t')) for k, v in car.items() if k != 'z'}, round(len(js) / 1e6, 2), 'MB', round(time.time() - T0, 1), 's')
