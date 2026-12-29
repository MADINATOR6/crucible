"""Moves painted pictures like a stop-motion film, or draws a whole explainer without any picture. Copy this file into the film's folder; the shots lie beside it.
   python engine.py s01                 -> out/s01.mp4 (1080x1920, 24 fps, silent) and out/s01-sheet.jpg
   python engine.py s01 --sheet         only the sheet, three small pictures a second: the quick look
   python engine.py s01 --scale .5      half-size draft       --from 2 --to 4   only a part
   python engine.py s01 --still .5 3.2  single pictures out/s01-0.50.jpg
   python engine.py test                proves it on this machine, needs no picture
A shot is a file s01.py with DUR (seconds) and draw(t) -> picture (H x W x 3, 0..1). All x, y, r are in 1080 x 1920 units:
   from engine import *
   DUR = 4
   def draw(t): a = load('start/s01.jpg'); return say(Bend().swell(540, 1100, 160, .02*wob(t, .4)).on(a), 'WHO ATE THIS?')
Drawn, without a picture (ball and shade draw INTO the picture, so give them a fresh one or a .clone()):
   def draw(t): a = plain((.2, .35, .45)); shade(a, 560, 1260, 260, 90); ball(a, 540, 1050-80*abs(wob(t, 1)), 200, (.9, .2, .2)); return say(a, 'WHY IS IT *RED?*', since=t)
Pictures are torch tensors [H,W,3]; masks are [H,W] 0..1."""
import argparse, hashlib, importlib, math, os, subprocess, sys, tempfile
import numpy as np, torch, torch.nn.functional as F
from PIL import Image, ImageDraw, ImageFont
N = os.path.dirname(os.path.abspath(__file__)); FPS = 24
torch.set_num_threads(int(os.environ.get('ENGINE_THREADS', max(1, (os.cpu_count() or 2)//2))))
class S: k = 1.0; W = 1080; H = 1920; X = Y = None; cache = {}
def setup(k=1.0):
    S.k = k; S.W = round(1080*k/2)*2; S.H = round(1920*k/2)*2; S.cache = {}
    S.Y, S.X = torch.meshgrid((torch.arange(S.H)+.5)/S.k, (torch.arange(S.W)+.5)/S.k, indexing='ij')
def memo(key, fn):
    if key not in S.cache: S.cache[key] = fn()
    return S.cache[key]
# ---- time
def on2(t, n=12): return math.floor(t*n+1e-6)/n                # puppets: 12 poses a second
def ease(a, b, t):                                              # 0..1, slow at both ends
    u = min(1, max(0, (t-a)/(b-a))); return u*u*(3-2*u)
def snap(a, b, t):                                              # 0..1, fast start, soft landing
    u = min(1, max(0, (t-a)/(b-a))); return 1-(1-u)**3
def spring(t, t0, hz=3.0, damp=5.0):                            # 0 before t0, then a dying wobble that starts at 0
    u = t-t0; return 0. if u < 0 else math.sin(2*math.pi*hz*u)*math.exp(-damp*u)
def wob(t, hz, seed=0): return math.sin(2*math.pi*hz*t+seed*1.7)*.6+math.sin(2*math.pi*hz*1.618*t+seed*3.1)*.4
# ---- pictures and masks
def load(path):                                                 # relative to this folder; fills 9:16
    def f():
        im = Image.open(os.path.join(N, path)).convert('RGB'); s = max(S.W/im.width, S.H/im.height)
        im = im.resize((round(im.width*s), round(im.height*s)), Image.LANCZOS)
        x, y = (im.width-S.W)//2, (im.height-S.H)//2
        return torch.from_numpy(np.asarray(im.crop((x, y, x+S.W, y+S.H))).copy()).float()/255
    return memo(('img', path), f)
def blur(a, r):                                                 # picture or mask, r in units
    r = r*S.k
    if r < .4: return a
    m = a if a.dim() == 3 else a[..., None]; x = m.permute(2, 0, 1)[None]
    d = max(1, int(r/3)); h, w = x.shape[2:]
    if d > 1: x = F.interpolate(x, scale_factor=1/d, mode='area', recompute_scale_factor=True)
    q = r/d; n = max(1, int(3*q)); g = torch.exp(-torch.arange(-n, n+1).float()**2/(2*q*q)); g = g/g.sum(); c = x.shape[1]
    x = F.conv2d(F.pad(x, (n, n, 0, 0), mode='replicate'), g.view(1, 1, 1, -1).expand(c, 1, 1, -1), groups=c)
    x = F.conv2d(F.pad(x, (0, 0, n, n), mode='replicate'), g.view(1, 1, -1, 1).expand(c, 1, -1, 1), groups=c)
    if d > 1: x = F.interpolate(x, size=(h, w), mode='bilinear', align_corners=False)
    x = x[0].permute(1, 2, 0); return x if a.dim() == 3 else x[..., 0]
def poly(pts, feather=6):                                       # outline -> mask (cached)
    def f():
        im = Image.new('L', (S.W, S.H)); ImageDraw.Draw(im).polygon([(x*S.k, y*S.k) for x, y in pts], fill=255)
        return blur(torch.from_numpy(np.asarray(im).copy()).float()/255, feather)
    return memo(('poly', tuple(map(tuple, pts)), feather), f)
def ellipse(cx, cy, rx, ry, soft=.3): return ((1-((S.X-cx)/rx)**2-((S.Y-cy)/ry)**2)/soft).clamp(0, 1)
def glow(cx, cy, r, ry=None): return torch.exp(-((S.X-cx)/r)**2-((S.Y-cy)/(ry or r))**2)
def differs(a, b, thr=.07, feather=4, grow=6):                  # mask of what differs between two pictures with the same framing
    d = blur((a-b).abs().amax(-1), 3); m = (d > thr).float(); return blur((blur(m, grow) > .35).float(), feather)
def green(a, feather=1.5):                                      # mask of a figure painted on flat green, and the figure without green light
    k = a[..., 1]-torch.maximum(a[..., 0], a[..., 2]); m = blur((1-(k-.06)/.16).clamp(0, 1), feather)
    c = a.clone(); c[..., 1] = torch.minimum(c[..., 1], torch.maximum(c[..., 0], c[..., 2])); return c, m
# ---- movement
def sample(a, sx, sy, soft=False):                              # take each pixel from (sx, sy); soft = less sharp, much faster
    m = a if a.dim() == 3 else a[..., None]
    g = torch.stack((sx*S.k/S.W*2-1, sy*S.k/S.H*2-1), -1)[None]
    o = F.grid_sample(m.permute(2, 0, 1)[None], g, mode='bilinear' if soft or S.k < 1 else 'bicubic', padding_mode='border', align_corners=False)[0].permute(1, 2, 0).clamp(0, 1)
    return o if a.dim() == 3 else o[..., 0]
class Bend:
    """Collects bends, applies them once: Bend().pull(x,y,dx,dy,r).swell(...).wave(...).on(picture)"""
    def __init__(s): s.dx = torch.zeros_like(S.X); s.dy = torch.zeros_like(S.X)
    def pull(s, x, y, dx, dy, r, ry=None, keep=None):           # drags the place (x,y) by (dx,dy); r = reach; keep = mask that may move
        w = glow(x+dx/2, y+dy/2, r, ry); w = w if keep is None else w*keep; s.dx += w*dx; s.dy += w*dy; return s
    def swell(s, x, y, r, gx=.1, gy=None, ry=None, keep=None):  # grows (+) or shrinks (-) round a point
        w = glow(x, y, r, ry); w = w if keep is None else w*keep; s.dx += w*(S.X-x)*gx; s.dy += w*(S.Y-y)*(gx if gy is None else gy); return s
    def turn(s, x, y, r, deg, ry=None, keep=None):              # tilts round a point (a head: point at the neck)
        w = glow(x, y, r, ry); w = w if keep is None else w*keep; a = math.radians(deg)
        s.dx += w*-(S.Y-y)*a; s.dy += w*(S.X-x)*a; return s
    def wave(s, mask, t, amp, length=300, hz=.8, along='y', dir='x'):   # cloth, light, water inside a mask
        p = (S.Y if along == 'y' else S.X)/length*2*math.pi-2*math.pi*hz*t; d = torch.sin(p)*amp*mask
        if dir == 'x': s.dx += d
        else: s.dy += d
        return s
    def field(s, mask, dx, dy): s.dx += mask*dx; s.dy += mask*dy; return s
    def on(s, a): return sample(a, S.X-s.dx, S.Y-s.dy)
def place(a, x=0, y=0, scale=1., deg=0., px=540, py=960, soft=False):   # whole layer: move, scale, turn round (px,py); soft=True for blurred backgrounds
    r = math.radians(deg); c, q = math.cos(r)/scale, math.sin(r)/scale; u, v = S.X-px-x, S.Y-py-y
    return sample(a, u*c+v*q+px, -u*q+v*c+py, soft)
def inside(m, x=0, y=0, scale=1., deg=0., px=540, py=960):      # the same for a mask, empty outside the picture
    z = place(m, x, y, scale, deg, px, py); r = math.radians(deg); c, q = math.cos(r)/scale, math.sin(r)/scale; u, v = S.X-px-x, S.Y-py-y
    sx, sy = u*c+v*q+px, -u*q+v*c+py; return z*((sx > 0) & (sx < 1080) & (sy > 0) & (sy < 1920))
def over(base, layer, mask, shadow=0., sx=14, sy=22, soft=22):  # layer on base, with its own soft shadow
    if shadow: base = base*(1-shadow*blur(torch.roll(mask, (round(sy*S.k), round(sx*S.k)), (0, 1)), soft)[..., None])
    m = mask[..., None]; return base*(1-m)+layer*m
def flow(a, b, key):
    """how the parts of a must move to lie on b (same framing). Slow once (10 to 30 s), then kept on disk under key and
    a fingerprint of both pictures: a repainted pose is worked out anew. So give it still pictures and bend the result, or every frame costs those seconds."""
    A, B = [F.interpolate(x.permute(2, 0, 1)[None], (640, 360), mode='area') for x in (a, b)]
    key += '-'+hashlib.blake2b(A.numpy().tobytes()+B.numpy().tobytes(), digest_size=8).hexdigest(); p = os.path.join(N, 'cache', key+'.pt')
    def f():
        if os.path.exists(p): g = torch.load(p, weights_only=True)
        else:
            os.makedirs(os.path.dirname(p), exist_ok=True); g = torch.zeros(1, 2, 8, 5); torch.set_grad_enabled(True)
            for h, w, n in ((40, 23, 120), (80, 45, 120), (160, 90, 100), (320, 180, 80)):
                x, y = F.interpolate(A, (h, w), mode='area'), F.interpolate(B, (h, w), mode='area')
                g = F.interpolate(g, (max(8, h//5), max(5, w//5)), mode='bicubic', align_corners=True).detach().requires_grad_(); o = torch.optim.Adam([g], .02)
                gy, gx = torch.meshgrid((torch.arange(h)+.5)/h*2-1, (torch.arange(w)+.5)/w*2-1, indexing='ij'); base = torch.stack((gx, gy))[None]
                for _ in range(n):
                    d = F.interpolate(g, (h, w), mode='bicubic', align_corners=True)
                    z = F.grid_sample(x, (base-d).permute(0, 2, 3, 1), align_corners=False, padding_mode='border')
                    l = ((z-y)**2+1e-4).sqrt().mean()+.15*((g[..., 1:, :]-g[..., :-1, :])**2).mean()*10+.15*((g[..., 1:]-g[..., :-1])**2).mean()*10
                    o.zero_grad(); l.backward(); o.step()
            torch.set_grad_enabled(False); g = g.detach(); torch.save(g, p)
        d = F.interpolate(g, (S.H, S.W), mode='bicubic', align_corners=True)[0]; return d[0]*540, d[1]*960
    return memo(('flow', key), f)
def tween(a, b, u, key):
    """picture between pose a (u=0) and pose b (u=1): both are bent towards each other, so nothing ghosts much. Use 1 to 3 of them between holds."""
    if u <= 0: return a
    if u >= 1: return b
    f, g = flow(a, b, key+'-ab'), flow(b, a, key+'-ba'); p = sample(a, S.X-f[0]*u, S.Y-f[1]*u); q = sample(b, S.X-g[0]*(1-u), S.Y-g[1]*(1-u))
    w = ease(.3, .7, u); return p*(1-w)+q*w
# ---- light
def tint(a, mask, rgb, amount): m = (mask*amount)[..., None]; return a*(1-m)+(a*torch.tensor(rgb)*1.6).clamp(0, 1)*m   # flush, night
def light(a, mask, gain, rgb=(1., 1., 1.)): return a*(1+(mask*gain)[..., None]*torch.tensor(rgb))
def screen(a, mask, rgb, amount): return 1-(1-a)*(1-(mask*amount)[..., None]*torch.tensor(rgb))                 # adds light: beams, mist
def mist(t, seed=0, size=260, dx=20, dy=-12):                                                                   # drifting soft noise 0..1
    def f(): g = torch.Generator().manual_seed(seed); return [torch.rand(1, 1, n, n, generator=g) for n in (9, 17, 33)]
    o = 0
    for i, z in enumerate(memo(('mist', seed), f)):
        s = size*4/2**i*2; gx = ((S.X-dx*t*(1+i*.4))/s*2) % 4; gy = ((S.Y-dy*t*(1+i*.4))/s*2) % 4
        o = o+F.grid_sample(z, torch.stack((1-(gx-2).abs(), 1-(gy-2).abs()), -1)[None], mode='bicubic', align_corners=True, padding_mode='reflection')[0, 0]/2**i
    return ((o/1.75-.3)/.4).clamp(0, 1)
def dust(a, t, n=26, seed=1, bright=.5, region=None):                                                           # specks floating in the light
    r = np.random.RandomState(seed); m = torch.zeros_like(S.X)
    for _ in range(n):
        x0, y0, z, p = r.rand(4); q = 2+z*z*9; x = (x0*1200+t*(8+20*z)+18*math.sin(t*.7+p*9)) % 1200-60; y = (y0*2040-t*(5+12*z)+14*math.sin(t*.5+p*7)) % 2040-60
        e = q*3; xa, xb, ya, yb = [int(v*S.k) for v in (x-e, x+e, y-e, y+e)]; xa, ya = max(xa, 0), max(ya, 0)
        if xb > xa and yb > ya: m[ya:yb, xa:xb] += torch.exp(-((S.X[ya:yb, xa:xb]-x)**2+(S.Y[ya:yb, xa:xb]-y)**2)/(q*q))*(.25+.5*(1-z))
    return screen(a, m if region is None else m*region, (1., .93, .8), bright)
# ---- drawn things, for a film without painted pictures; only the part of the picture they cover is worked on, so many cost little
def plain(rgb): return torch.tensor(rgb, dtype=torch.float32).expand(S.H, S.W, 3).clone()
def part(x0, y0, x1, y1):                                       # that piece of the picture as slices, None when it lies outside
    q = lambda v, n: min(n, max(0, int(v*S.k))); s = slice(q(y0, S.H), q(y1+2, S.H)), slice(q(x0, S.W), q(x1+2, S.W))
    return None if s[0].start >= s[0].stop or s[1].start >= s[1].stop else s
def shade(a, x, y, rx, ry, amount=.4):                          # soft shadow on the ground, drawn before the thing itself
    if (s := part(x-rx*1.6, y-ry*1.6, x+rx*1.6, y+ry*1.6)): a[s] *= (1-amount*torch.exp(-(((S.X[s]-x)/rx)**2+((S.Y[s]-y)/ry)**2)*1.6))[..., None]
    return a
def ball(a, x, y, r, rgb, sx=1., sy=1., deg=0., alpha=1., gloss=.8):   # shiny ball or egg, light from the upper left
    e = r*max(sx, sy)*1.05+3; s = part(x-e, y-e, x+e, y+e)
    if r < 1 or s is None: return a
    q = math.radians(deg); u, v = S.X[s]-x, S.Y[s]-y; u, v = (u*math.cos(q)+v*math.sin(q))/(r*sx), (-u*math.sin(q)+v*math.cos(q))/(r*sy)
    p = (u*u+v*v).sqrt(); m = (((1-p)*r*min(sx, sy)*S.k+.5).clamp(0, 1)*alpha)[..., None]; nz = (1-p*p).clamp(0, 1).sqrt(); nx, ny = u*math.cos(q)-v*math.sin(q), u*math.sin(q)+v*math.cos(q)
    lit = (-.50*nx-.62*ny+.60*nz).clamp(0, 1); spot = (-.28*nx-.35*ny+.90*nz).clamp(0, 1)**48*gloss+(1-nz)**3*.2*ny.clamp(0, 1)
    a[s] = a[s]*(1-m)+(torch.tensor(rgb, dtype=torch.float32)*(.42+.8*lit)[..., None]+spot[..., None]).clamp(0, 1)*m; return a
# ---- words on the picture
def say(a, text, y=390, size=84, ink=(255, 250, 238), edge=(20, 24, 30), font=None, width=696, accent=(115, 242, 90), since=None):
    """words in the middle of the calm band, at most width wide (x 192 to 888, clear of the buttons); \\n breaks a line, *these words* get the accent colour.
    since = seconds since they began: nothing before 0, then they jump up in four pictures. font = path of a font file (a cloud computer has few)"""
    if since is not None and since < -1e-6: return a
    def f():
        lines = []; hot = False
        for l in text.split('\n'):
            lines.append([])
            for w in l.split(): hot = hot or w.startswith('*'); lines[-1].append((w.strip('*'), hot)); hot = hot and not w.endswith('*')
        for z in (size, 0):                                     # second pass: shrink when a line is wider than allowed
            z = z or int(size*width/k); q = ImageFont.truetype(font, max(8, round(z*S.k))) if font else ImageFont.load_default(max(8, round(z*S.k)))
            st = 0 if font else z*S.k*.04; gap = q.getlength(' ')*1.1; wide = [sum(q.getlength(w) for w, _ in l)+gap*(len(l)-1)+2*st for l in lines]; k = max(wide)/S.k
            if k <= width: break
        im = [Image.new('L', (S.W, S.H)) for _ in 'ab']; d = [ImageDraw.Draw(v) for v in im]
        for i, l in enumerate(lines):
            x = S.W/2-wide[i]/2+st
            for w, hot in l: d[hot].text((x, (y+(i-(len(lines)-1)/2)*z*1.16)*S.k), w, fill=255, font=q, anchor='lm', stroke_width=st); x += q.getlength(w)+gap
        m, h = [torch.from_numpy(np.asarray(v).copy()).float()/255 for v in im]; m = torch.maximum(m, h)
        return m, h, (blur(m, 7)*4).clamp(0, .9)
    m, h, rim = memo(('say', text, y, size, font, width), f); u = 1. if since is None else snap(0, .16, since)
    if u < 1: m, h, rim = [torch.roll(v, round((1-u)*46*S.k), 0)*min(1, .35+u) for v in (m, h, rim)]
    a = a*(1-rim[..., None])+torch.tensor(edge)/255*rim[..., None]; c = torch.tensor(ink)/255*(1-h[..., None])+torch.tensor(accent)/255*h[..., None]
    return a*(1-m[..., None])+c*m[..., None]
def finish(a, i):                                                                                               # same last touch for every shot: engine does it
    n = memo(('grain', i//2 % 8), lambda: blur(torch.randn(S.H, S.W, generator=torch.Generator().manual_seed(i//2 % 8)), .7/S.k*.8 if S.k < 1 else .6)*.022)     # eight grains in turn: a new one for every picture took longer than most drawings
    fl = 1+.008*math.sin((i//2)*2.399); v = memo('vignette', lambda: 1-.22*(((S.X-540)/760)**2+((S.Y-960)/1250)**2).clamp(0, 1.6))
    return ((a*fl*v[..., None])+n[..., None]*(1-(a-.5).abs())).clamp(0, 1)
def frame(m, i): return (finish(m.draw(i/FPS), i).numpy()*255+.5).astype('uint8')
def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('shot'); p.add_argument('--scale', type=float); p.add_argument('--from', dest='a', type=float, default=0.)
    p.add_argument('--to', dest='b', type=float); p.add_argument('--still', type=float, nargs='+'); p.add_argument('--sheet', action='store_true'); o = p.parse_args()
    if o.shot == 'test': return test()
    k = o.scale or (.25 if o.sheet else 1.); setup(k); sys.path.insert(0, N); sys.modules['engine'] = sys.modules['__main__']; torch.set_grad_enabled(False)
    m = importlib.import_module(o.shot); out = os.path.join(N, 'out'); os.makedirs(out, exist_ok=True)
    if o.still:
        for t in o.still: Image.fromarray(frame(m, round(t*FPS))).save(f'{out}/{o.shot}-{t:.2f}.jpg', quality=92)
        return
    whole = round(m.DUR*FPS); a, b = round(o.a*FPS), whole if o.b is None else round(o.b*FPS); tiles = []; q = None
    end = m.DUR if o.b is None else o.b                                                    # the seconds as typed, before rounding
    if not (0 <= o.a < end <= m.DUR and a < b): sys.exit(f'--from {o.a:g} --to {end:g} is not a part of {o.shot}, which runs from 0 to {m.DUR:g} s')
    f = f'{out}/{o.shot}{"" if k == 1 and (o.a, end) == (0, m.DUR) else "-draft"}.mp4'          # a part or a small one never replaces the finished shot
    if not o.sheet: q = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{S.W}x{S.H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-threads', '4',
        '-vf', 'scale=out_color_matrix=bt709:out_range=tv,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-pix_fmt', 'yuv420p', f+'.part.mp4'], stdin=subprocess.PIPE)      # gets its name only when it is whole
    try:
        for i in range(a, b, 8 if o.sheet else 1):
            v = frame(m, i)
            if (i-a) % 8 == 0: tiles.append(Image.fromarray(v).resize((200, 356)))
            if q: q.stdin.write(v.tobytes())
    finally:
        if q: q.stdin.close(); bad = q.wait()                                               # also when a shot breaks: nobody holds its file
    if q:
        if bad: sys.exit('ffmpeg failed: '+f)
        os.replace(f+'.part.mp4', f)
    s = Image.new('RGB', (1600, 356*math.ceil(len(tiles)/8)))
    for i, v in enumerate(tiles): s.paste(v, (i % 8*200, i//8*356))
    s.save(f'{out}/{o.shot}-sheet.jpg'); print('done', f if q else f'{out}/{o.shot}-sheet.jpg', (b-a)/FPS, 's')
def test():
    """a ball on a wall, drawn here: it must move when bent, stay where it is kept still, be cut out, change its pose; then one short shot through the real command"""
    setup(.25); torch.set_grad_enabled(False)
    wall = torch.stack((S.Y/1920*.4+.2, S.X/1080*.3+.2, S.X*0+.35), -1); dot = lambda x, y: over(wall, torch.ones_like(wall)*torch.tensor((.9, .5, .2)), ellipse(x, y, 160, 160))
    mid = lambda a: float(((a-wall).abs().sum(-1)*S.X).sum()/(a-wall).abs().sum()); a, b = dot(400, 1000), dot(640, 1000)
    assert abs(mid(a)-400) < 12, 'the ball is not where it was put'
    assert mid(Bend().pull(400, 1000, 80, 0, 400).on(a)) > 440, 'pull does not move it'
    assert (Bend().pull(400, 1000, 80, 0, 400, keep=S.X*0).on(a)-a).abs().max() < .02, 'keep= does not hold it still'
    m = differs(a, wall); assert m[int(1000*S.k), int(400*S.k)] > .9 and m[int(300*S.k), int(900*S.k)] < .1, 'the cut-out is wrong'
    assert (say(wall, 'WHO ATE THIS\nWHOLE BIG LOAF OF BREAD TODAY?')-wall).abs().sum(-1)[:, int(905*S.k):].max() < .1, 'words leave their band'
    two = say(wall, 'RED IS\n*GREEN NOW* OK', accent=(0, 255, 0)); g = (two[..., 1] > .9) & (two[..., 0] < .1); assert g[int(440*S.k)-4:int(440*S.k)+5].any() and not g[:int(375*S.k)].any(), 'the accent colour is not on its words'
    row = g.any(0).nonzero().ravel(); assert (row[-1]-row[0])/S.k > 330, 'only the first of two accent words is coloured'
    assert (say(wall, 'LATER', since=-.1) == wall).all() and (say(wall, 'LATER', since=9) == say(wall, 'LATER')).all(), 'since= does not start the words'
    b1 = ball(plain((.2, .2, .2)), 540, 960, 200, (.9, .1, .1)); at = lambda x, y: float(b1[int(y*S.k), int(x*S.k)].sum()); assert at(460, 860) > 1.5*at(640, 1070) and abs(at(540, 700)-.6) < .01, 'the ball is not lit from the upper left'
    assert (b1[int(955*S.k)]-b1[int(955*S.k)+2]).abs().max() < .12, 'a hard line runs across the ball'
    assert (ball(plain((.2, .2, .2)), -900, 960, 200, (1, 0, 0)) == plain((.2, .2, .2))).all() and float(shade(plain((.5, .5, .5)), 540, 960, 200, 80)[int(960*S.k), int(540*S.k), 0]) < .35, 'outside the picture, or no shadow'
    assert (finish(wall, 6) == finish(wall, 7)).all() and not (finish(wall, 6) == finish(wall, 8)).all(), 'the grain must change every second picture'
    setup(1.); big = torch.stack([(S.X/90).sin()*.3+.5]*3, -1); assert (place(big, 7, 0, 1.1, soft=True)-place(big, 7, 0, 1.1)).abs().max() < .01, 'soft= moves the picture elsewhere'; setup(.25)
    assert abs(spring(1, 1)) < 1e-9 and on2(.99) < 1 and ease(0, 1, 2) == 1, 'timing'
    with tempfile.TemporaryDirectory() as d:
        global N
        N = d; h = tween(a, b, .5, 'test'); assert 440 < mid(h) < 600, f'the in-between lies at {mid(h):.0f}'
        kept = lambda: len(os.listdir(d+'/cache')); S.cache.clear(); flow(a.clone(), b, 'test-ab'); assert kept() == 2, 'the same pictures are worked out twice'
        dy = flow(a, dot(400, 1240), 'test-ab')[1]; assert kept() == 3 and dy[int(1000*S.k), int(400*S.k)] > 60, 'a repainted pose gets the old movement'
        Image.fromarray((a.numpy()*255).astype('uint8')).save(d+'/a.png')
        open(d+'/s01.py', 'w').write("from engine import *\nDUR = 1\ndef draw(t): return say(place(load('a.png'), 0, 60*wob(t, 1)), 'TEST')\n")
        for more in (['--scale', '.25'], ['--sheet'], ['--still', '.5']): sys.argv = ['engine.py', 's01', *more]; main()
        open(d+'/s02.py', 'w').write("from engine import *\nDUR = .25\ndef draw(t): return load('a.png')\n"); done = d+'/out/s02.mp4'; open(done, 'w').write('finished')
        def go(*more): sys.argv = ['engine.py', 's02', *more]; main()
        for bad in (['--from', '-.25', '--to', '0'], ['--from', '-.125', '--to', '.125'], ['--to', '0'], ['--from', '.2', '--to', '.1'], ['--to', '9'], ['--from', '-.01']):
            try: go(*bad)
            except SystemExit as e: assert 'is not a part of' in str(e), e
            else: raise AssertionError(f'accepted {bad}')
        assert not os.path.exists(d+'/out/s02-draft.mp4'), 'ffmpeg was started for a range that does not exist'
        go('--from', '.125'); assert open(done, 'rb').read() == b'finished' and os.path.exists(d+'/out/s02-draft.mp4'), 'a part replaced the finished shot'
        go(); assert os.path.getsize(done) > 1000, 'the whole shot does not get its name'
        good = open(done, 'rb').read(); open(d+'/s03.py', 'w').write("from engine import *\nDUR = .25\ndef draw(t): return load('a.png') if t < .1 else 1/0\n"); os.replace(done, d+'/out/s03.mp4'); sys.argv = ['engine.py', 's03']
        try: main()
        except ZeroDivisionError: pass
        else: raise AssertionError('the broken shot went through')
        assert open(d+'/out/s03.mp4', 'rb').read() == good, 'half a shot replaced the finished one'
        n = subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-show_entries', 'stream=width,height,color_space,color_transfer,color_primaries,nb_read_frames', '-of', 'csv=p=0', d+'/out/s01-draft.mp4'], capture_output=True, text=True).stdout.strip()
        assert n.rstrip(',') == '270,480,bt709,bt709,bt709,24' and os.path.exists(d+'/out/s01-0.50.jpg') and os.path.exists(d+'/out/s01-sheet.jpg'), 'the film came out as '+n
    print('engine: all tests passed')
if __name__ == '__main__': main()
