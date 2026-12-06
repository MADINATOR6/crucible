"""Ribbon rig: animate a long 2D cut-out creature (serpent, dragon, eel) along a path, head-led.

Motion model (user's references, 2026-12-02; .claude/skills/veo/SKILL.md, "Serpent/dragon motion reference"):
the head travels along a smooth path and every body slice sits on the trail the head has already drawn,
so bends stay pinned in space while the body streams through them; the head stays rigid and steady; an
optional travelling wave rolls from neck to tail; fins drawn on the strip turn with their body slice.

Input: a STRAIGHT side-view sprite (head on the right, facing right), either RGBA or on flat chroma green.
    from ribbon_rig import load_strip, Path2D, Ribbon
    strip = load_strip('serpent.png')                  # keys out green, crops to the creature
    path = Path2D([(100, 900), (400, 600), (300, 300)])  # Catmull-Rom through control points (canvas px)
    rig = Ribbon(strip, length=520, head_frac=0.16)    # body length on canvas, rigid head share
    layer = rig.render(canvas_size, path, head_s=t * speed, time=t)   # RGBA layer; composite it yourself
Self-test (writes a figure-8 demo): python scripts/ribbon_rig.py <strip.png> <out.mp4> [ffmpeg]
"""
import math
import subprocess
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter


def load_strip(path, key=(0, 255, 0), tolerance=110):
    """RGBA strip cropped to the creature. Pixels near the key colour become transparent, with green spill removed."""
    img = Image.open(path).convert('RGBA')
    a = np.asarray(img).astype(np.float32)
    if a[..., 3].min() == 255:  # no alpha yet: chroma key
        rgb = a[..., :3]
        greenness = rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2])  # how much greener than red/blue
        alpha = np.clip(1 - (greenness - 40) / (tolerance - 40), 0, 1)
        rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]) + 12)  # despill
        a = np.dstack([rgb, alpha * 255])
        img = Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
        img.putalpha(img.getchannel('A').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7)))
    box = img.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    return img.crop(box)


class Path2D:
    """Centripetal-free uniform Catmull-Rom path, resampled by arc length. Before s=0 and after the end it
    continues straight along the end tangents, so a body can trail in from off-screen."""

    def __init__(self, points, samples_per_segment=60):
        p = [np.array(v, float) for v in points]
        p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
        pts = []
        for i in range(1, len(p) - 2):
            for k in range(samples_per_segment):
                u = k / samples_per_segment
                p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
                pts.append(0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u
                                  + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3))
        pts.append(p[-2])
        self.pts = np.array(pts)
        seg = np.linalg.norm(np.diff(self.pts, axis=0), axis=1)
        self.s = np.concatenate([[0], np.cumsum(seg)])
        self.length = self.s[-1]

    def at(self, s):
        """Points (n,2) at arc lengths s (array), extrapolating straight beyond both ends."""
        s = np.atleast_1d(np.asarray(s, float))
        x = np.interp(s, self.s, self.pts[:, 0])
        y = np.interp(s, self.s, self.pts[:, 1])
        out = np.stack([x, y], 1)
        t0 = self.pts[1] - self.pts[0]; t0 /= np.linalg.norm(t0)
        t1 = self.pts[-1] - self.pts[-2]; t1 /= np.linalg.norm(t1)
        lo, hi = s < 0, s > self.length
        out[lo] = self.pts[0] + np.outer(s[lo], t0)
        out[hi] = self.pts[-1] + np.outer(s[hi] - self.length, t1)
        return out


def _coeffs(dst, src):
    """PIL PERSPECTIVE coefficients mapping output points dst -> input points src (4 pairs)."""
    m, b = [], []
    for (x, y), (u, v) in zip(dst, src):
        m.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.append(u)
        m.append([0, 0, 0, x, y, 1, -v * x, -v * y]); b.append(v)
    return np.linalg.solve(np.array(m, float), np.array(b, float))


def _frames(pts, smooth=5):
    """Unit tangents and normals along a polyline, tangents averaged over `smooth` samples so neighbouring
    slices never change angle abruptly (abrupt changes show as steps on the cut edge)."""
    tang = np.gradient(pts, axis=0)
    if smooth > 1:
        kern = np.ones(smooth) / smooth
        pad = np.pad(tang, ((smooth // 2, smooth // 2), (0, 0)), mode='edge')
        tang = np.stack([np.convolve(pad[:, i], kern, mode='valid') for i in range(2)], 1)
    tang /= np.maximum(np.linalg.norm(tang, axis=1, keepdims=True), 1e-6)
    return tang, np.stack([-tang[:, 1], tang[:, 0]], 1)


class Roll:
    """Keeps a side-view cut-out back-up: eases its roll toward +1 while the head heads right and -1 while it
    heads left, turning over in `turn` seconds like a puppeteer flipping the figure. Hysteresis stops flicker
    when the head points straight up or down."""

    def __init__(self, turn=0.14, dead=0.25):
        self.turn, self.dead, self.value, self.target = turn, dead, None, 1.0

    def update(self, rig, path, head_s, dt):
        p = path.at([head_s - rig.head_w * rig.k, head_s])
        dx = (p[1] - p[0])[0] / max(np.linalg.norm(p[1] - p[0]), 1e-6)
        if dx > self.dead:
            self.target = 1.0
        elif dx < -self.dead:
            self.target = -1.0
        if self.value is None:
            self.value = self.target
        step = 2 * dt / self.turn
        self.value += max(-step, min(step, self.target - self.value))
        return float(np.sin(self.value * np.pi / 2))   # eased through zero: a quick squash, not a linear wipe


def ease(u):
    u = np.clip(u, 0, 1)
    return u * u * (3 - 2 * u)


class Ribbon:
    def __init__(self, strip, length, head_frac=0.16, slices=200, centre=None,
                 rim='#e2a560', rim_px=3, shadow=(10, 14), shadow_alpha=0.45, tint=None,
                 jaw=None, mouth_colour=(70, 14, 18)):
        self.strip = strip
        self.W, self.H = strip.size
        self.length = float(length)
        self.k = self.length / self.W          # canvas px per strip px
        self.head_w = head_frac * self.W       # strip px kept rigid at the head
        self.slices = slices
        if centre is None:  # body centreline: median of per-column alpha centroids over the middle of the strip
            a = np.asarray(strip.getchannel('A'), float)
            cols = a[:, int(self.W * 0.3):int(self.W * 0.7)]
            ys = np.arange(self.H)[:, None]
            cent = (cols * ys).sum(0) / np.maximum(cols.sum(0), 1)
            centre = float(np.median(cent[cols.sum(0) > 0]))
        self.c = centre
        self.rim, self.rim_px, self.shadow, self.shadow_alpha = rim, rim_px, shadow, shadow_alpha
        if tint:  # grade the card once (e.g. darker slate for night scenes); the rim stays warm
            rgb = ImageChops.multiply(strip.convert('RGB'), Image.new('RGB', strip.size, tint))
            self.strip = Image.merge('RGBA', (*rgb.split(), strip.getchannel('A')))
        self._split_parts()
        self.jaw = None
        if jaw:   # jaw=dict(hinge=(x, y), tip=(x, y)) in strip px: pixels below the hinge->tip line become the jaw
            self._cut_jaw(jaw['hinge'], jaw['tip'], mouth_colour)
        # Body sampled from a copy pre-scaled to canvas size (clean antialiasing), premultiplied alpha.
        sw, sh = max(2, round(self.W * self.k)), max(2, round(self.H * self.k))
        b = np.asarray(self.body.resize((sw, sh), Image.Resampling.LANCZOS)).astype(np.float32) / 255
        b[..., :3] *= b[..., 3:4]
        self._body = np.pad(b, ((1, 1), (1, 1), (0, 0)))   # transparent border: out-of-range samples vanish

    def _cut_jaw(self, hinge, tip, mouth_colour):
        a = np.asarray(self.body.getchannel('A')).copy()
        hx, hy = hinge
        tx, ty = tip
        yy, xx = np.mgrid[0:self.H, 0:self.W]
        line_y = hy + (xx - hx) * (ty - hy) / max(tx - hx, 1)
        sel = (xx >= hx) & (yy > line_y) & (a > 0)
        jaw_a = np.where(sel, a, 0).astype(np.uint8)
        ys, xs_ = np.nonzero(jaw_a)
        x0, x1, y0, y1 = xs_.min(), xs_.max() + 1, ys.min(), ys.max() + 1
        jaw_img = self.body.crop((x0, y0, x1, y1))
        jaw_img.putalpha(Image.fromarray(jaw_a[y0:y1, x0:x1]))
        self.body.putalpha(Image.fromarray(np.where(sel, 0, a).astype(np.uint8)))
        # mouth interior: a dark wedge behind the jaw, revealed as the jaw opens
        L = float(np.hypot(tx - hx, ty - hy))
        d = np.array([tx - hx, ty - hy], float)
        self.jaw = dict(img=jaw_img, off=(x0, y0), hinge=(hx, hy), length=L, dir=d / max(L, 1e-6),
                        colour=tuple(mouth_colour))

    def _split_parts(self, min_px=150):
        """Body band = per column, the run of opaque pixels around the centreline (the head stays whole).
        Everything else outside the head (fin-wings, dorsal and belly fins) becomes rigid parts, so they turn
        with the body instead of bending and crumpling with it."""
        a = np.asarray(self.strip.getchannel('A'))
        solid = a > 40
        band = np.zeros_like(solid)
        neck = int(self.W - self.head_w)
        c = int(round(self.c))
        tops = np.full(self.W, np.nan)
        bots = np.full(self.W, np.nan)
        for x in range(neck):
            col = solid[:, x]
            if not col.any():
                continue
            on = np.flatnonzero(col)
            y0 = c if col[min(max(c, 0), self.H - 1)] else int(on[np.argmin(abs(on - c))])
            lo = y0
            while lo > 0 and col[lo - 1]:
                lo -= 1
            hi = y0
            while hi < self.H - 1 and col[hi + 1]:
                hi += 1
            tops[x], bots[x] = lo, hi
        # Smooth the body outline with a wide running median, so a fin whose base overlaps the body edge
        # (its run merges with the body) is still cut away whole instead of being split across.
        win = max(15, (self.W // 12) | 1)
        def median(v):
            pad = np.pad(v, win // 2, mode='edge')
            view = np.lib.stride_tricks.sliding_window_view(pad, win)
            return np.nanmedian(view, axis=1)
        mt, mb = median(tops), median(bots)
        for x in range(self.W):
            if x >= neck:
                band[:, x] = a[:, x] > 0
            elif not np.isnan(tops[x]):
                lo = int(max(tops[x], mt[x] - 2)) if not np.isnan(mt[x]) else int(tops[x])
                hi = int(min(bots[x], mb[x] + 2)) if not np.isnan(mb[x]) else int(bots[x])
                band[max(lo - 1, 0):hi + 2, x] = True
        rest = (a > 0) & ~band
        self.body = self.strip.copy()
        self.body.putalpha(Image.fromarray(np.where(band, a, 0).astype(np.uint8)))
        self.parts = []
        seen = np.zeros_like(rest)
        for y, x in zip(*np.nonzero(rest)):
            if seen[y, x]:
                continue
            stack, pix = [(y, x)], []
            seen[y, x] = True
            while stack:                       # flood fill one connected piece
                cy, cx = stack.pop()
                pix.append((cy, cx))
                for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                    if 0 <= ny < self.H and 0 <= nx < self.W and rest[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        stack.append((ny, nx))
            if len(pix) < min_px:
                continue
            ys, xs_ = np.array(pix).T
            y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs_.min(), xs_.max() + 1
            m = np.zeros((y1 - y0, x1 - x0), np.uint8)
            m[ys - y0, xs_ - x0] = a[ys, xs_]
            piece = self.strip.crop((x0, y0, x1, y1))
            piece.putalpha(Image.fromarray(m))
            # anchor: where the piece touches the body band (mean of its pixels next to the band)
            touch = [(py, px) for py, px in pix if any(0 <= py + d < self.H and band[py + d, px] for d in (-2, -1, 1, 2))]
            ty, tx = (np.array(touch).mean(0) if touch else (ys.mean(), xs_.mean()))
            self.parts.append(dict(img=piece, off=(x0, y0), anchor=(float(tx), float(ty))))

    def spine(self, path, head_s, time=0.0, wave_amp=0.0, wave_len=0.5, wave_speed=1.2, head_turn=0.0):
        """Centreline points for strip columns x in [0, W] (n,2), plus unit normals. Wave in canvas px,
        wave_len as a fraction of body length, wave_speed in waves per second travelling toward the tail."""
        xs = np.linspace(0, self.W, self.slices + 1)
        dist = (self.W - xs) * self.k                    # distance behind the head tip along the trail
        pts = path.at(head_s - dist)
        tang, norm = _frames(pts)
        if wave_amp:
            u = dist / self.length                        # 0 at head, 1 at tail
            env = ease((u - self.head_w / self.W) / 0.25) * (0.6 + 0.4 * u)   # steady head, growing to tail
            off = wave_amp * env * np.sin(2 * np.pi * (u / wave_len - wave_speed * time))
            pts = pts + norm * off[:, None]
            tang, norm = _frames(pts)
        # Rigid head: columns past the neck continue straight along the neck's own (smoothed) tangent, so the
        # joint is smooth by construction and the head leads slightly outside a bend, as a steering head does.
        # (Rotating slice normals without moving them folded the body on tight bends.)
        neck = int(np.searchsorted(xs, self.W - self.head_w))
        t_h, n_h = tang[neck].copy(), norm[neck].copy()
        if head_turn:   # the head looks around on its own joint, on top of steering along the path
            c_, s_ = math.cos(head_turn), math.sin(head_turn)
            t_h = np.array([c_ * t_h[0] - s_ * t_h[1], s_ * t_h[0] + c_ * t_h[1]])
            n_h = np.array([-t_h[1], t_h[0]])
        for j in range(neck, len(xs)):
            pts[j] = pts[neck] + t_h * (xs[j] - xs[neck]) * self.k
            tang[j], norm[j] = t_h, n_h
        self._head = (pts[neck].copy(), t_h, n_h, xs[neck])
        return xs, pts, norm, tang

    def render(self, size, path, head_s, time=0.0, scale_y=1.0, roll=1.0, lag=0.07, jaw_open=0.0, head_turn=0.0,
               **wave):
        """RGBA layer of the creature on a transparent canvas. roll in [-1, 1] turns the cut-out over
        (1 = as drawn, -1 = mirrored so its back stays up while it heads left; pass Roll().update(...)).
        scale_y squashes thickness; lag (fraction of body length) is how far behind its base a fin takes
        its angle from, so fins trail through turns."""
        xs, pts, norm, tang = self.spine(path, head_s, time, head_turn=head_turn, **wave)
        ky = self.k * scale_y * (roll if abs(roll) > 0.06 else math.copysign(0.06, roll or 1))
        layer = Image.new('RGBA', size, (0, 0, 0, 0))
        for part in self.parts:                          # fins behind the body, like card pinned underneath
            self._draw_part(layer, part, xs, pts, path, head_s, ky, lag)
        if self.jaw:                                     # mouth interior, then the jaw, both behind the head
            hp, t_h, n_h, xn = self._head
            jaw_rad = math.radians(jaw_open)
            c_, s_ = math.cos(jaw_rad), math.sin(jaw_rad)
            sign = 1 if ky > 0 else -1
            tj = np.array([c_ * t_h[0] - sign * s_ * t_h[1], sign * s_ * t_h[0] + c_ * t_h[1]])   # opens downward
            hx, hy = self.jaw['hinge']
            hinge_pt = hp + t_h * (hx - xn) * self.k + n_h * (hy - self.c) * ky
            Lm = self.jaw['length'] * self.k * 0.62
            up_d = self.jaw['dir'][0] * t_h + self.jaw['dir'][1] * n_h * (1 if ky > 0 else -1)
            lo_d = np.array([c_ * up_d[0] - sign * s_ * up_d[1], sign * s_ * up_d[0] + c_ * up_d[1]])
            self.mouth = dict(centre=hinge_pt + (up_d + lo_d) * 0.5 * Lm * 0.75,
                              gape=float(np.linalg.norm((up_d - lo_d) * Lm)), hinge=hinge_pt, head_dir=t_h)
            # mouth interior: the gap between the upper jaw line and the opened jaw, filled dark (behind both)
            if jaw_open > 0:
                L = self.jaw["length"] * self.k * 0.62
                up_dir = self.jaw['dir'][0] * t_h + self.jaw['dir'][1] * n_h * (1 if ky > 0 else -1)
                lo_dir = np.array([c_ * up_dir[0] - sign * s_ * up_dir[1], sign * s_ * up_dir[0] + c_ * up_dir[1]])
                poly = [tuple(hinge_pt), tuple(hinge_pt + up_dir * L), tuple(hinge_pt + (up_dir + lo_dir) * 0.5 * L * 0.9),
                        tuple(hinge_pt + lo_dir * L)]
                ImageDraw.Draw(layer).polygon(poly, fill=self.jaw['colour'] + (255,))
            self._affine(layer, self.jaw['img'], self.jaw['off'], (hx, hy), hinge_pt, tj, ky)
        body = self._body_layer(size, xs, pts, tang, norm, ky)
        layer.alpha_composite(body)
        return self.dress(layer)

    def _affine(self, layer, img, off, anchor, base, t, ky, opacity=1.0):
        """Paste a rigid piece so its strip point `anchor` lands on canvas `base`, strip x along t."""
        if opacity <= 0:
            return
        n = np.array([-t[1], t[0]])
        M = np.array([[t[0] * self.k, n[0] * ky], [t[1] * self.k, n[1] * ky]])
        Mi = np.linalg.inv(M)
        ax, ay = anchor
        ox, oy = off
        corners = np.array([[0, 0], [img.width, 0], [0, img.height], [img.width, img.height]], float) + (ox, oy)
        out = (corners - (ax, ay)) @ M.T + base
        bx0, by0 = np.floor(out.min(0)).astype(int) - 2
        bx1, by1 = np.ceil(out.max(0)).astype(int) + 2
        if bx1 < 0 or by1 < 0 or bx0 > layer.width or by0 > layer.height:
            return
        cvec = Mi @ (np.array([bx0, by0], float) - base) + (ax - ox, ay - oy)
        patch = img.transform((bx1 - bx0, by1 - by0), Image.Transform.AFFINE,
                              (Mi[0, 0], Mi[0, 1], cvec[0], Mi[1, 0], Mi[1, 1], cvec[1]), Image.Resampling.BICUBIC)
        if opacity < 1:
            patch.putalpha(patch.getchannel('A').point(lambda v: round(v * opacity)))
        full = Image.new('RGBA', layer.size, (0, 0, 0, 0))
        full.paste(patch, (int(bx0), int(by0)))
        layer.alpha_composite(full)

    def _draw_part(self, layer, part, xs, pts, path, head_s, ky, lag):
        ax, ay = part['anchor']
        base = np.array([np.interp(ax, xs, pts[:, 0]), np.interp(ax, xs, pts[:, 1])])
        behind = path.at(head_s - (self.W - ax) * self.k - lag * self.length)[0]
        t = base - behind
        t = t / max(np.linalg.norm(t), 1e-6)
        n = np.array([-t[1], t[0]])
        base = base + n * (ay - self.c) * ky            # the anchor sits off the centreline by its strip offset
        # output = base + t*k*(x - ax) + n*ky*(y - ay)  ->  invert for PIL's output->input affine
        M = np.array([[t[0] * self.k, n[0] * ky], [t[1] * self.k, n[1] * ky]])
        Mi = np.linalg.inv(M)
        img, (ox, oy) = part['img'], part['off']
        corners = np.array([[0, 0], [img.width, 0], [0, img.height], [img.width, img.height]], float) + (ox, oy)
        out = (corners - (ax, ay)) @ M.T + base
        bx0, by0 = np.floor(out.min(0)).astype(int) - 2
        bx1, by1 = np.ceil(out.max(0)).astype(int) + 2
        if bx1 < 0 or by1 < 0 or bx0 > layer.width or by0 > layer.height:
            return
        # input(piece coords) = Mi @ (q + (bx0,by0) - base) + (ax-ox, ay-oy)
        cvec = Mi @ (np.array([bx0, by0], float) - base) + (ax - ox, ay - oy)
        coeffs = (Mi[0, 0], Mi[0, 1], cvec[0], Mi[1, 0], Mi[1, 1], cvec[1])
        patch = img.transform((bx1 - bx0, by1 - by0), Image.Transform.AFFINE, coeffs, Image.Resampling.BICUBIC)
        layer.alpha_composite(patch, (int(bx0), int(by0))) if bx0 >= 0 and by0 >= 0 else layer.paste(
            Image.alpha_composite(layer.crop((bx0, by0, bx1, by1)), patch), (int(bx0), int(by0)))

    def _body_layer(self, size, xs, pts, tang, norm, ky, chunks=6):
        """Inverse mapping: every canvas pixel near the spine looks up its strip position from the nearest
        spine sample (along = tangent projection, across = normal projection), so edges stay continuous.
        The spine is processed in overlapping chunks from tail to head, so coils that cross keep their order."""
        Wc, Hc = size
        out = np.zeros((Hc, Wc, 4), np.float32)
        B = self._body
        bh, bw = B.shape[:2]
        half = max(self.c, self.H - self.c) * abs(ky) + 3
        sk = self.k                                        # strip px -> scaled-strip px
        M = len(xs)
        step = max(8, M // chunks)
        for j0 in range(0, M - 1, step):
            j1 = min(M, j0 + step + 3)
            S, T, N, X = pts[j0:j1], tang[j0:j1], norm[j0:j1], xs[j0:j1]
            x0, y0 = np.floor(S.min(0) - half).astype(int)
            x1, y1 = np.ceil(S.max(0) + half).astype(int)
            x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, Wc), min(y1, Hc)
            if x1 <= x0 or y1 <= y0:
                continue
            gy, gx = np.mgrid[y0:y1, x0:x1]
            P = np.stack([gx.ravel() + 0.5, gy.ravel() + 0.5], 1).astype(np.float32)
            d2 = ((P[:, None, :] - S[None, :, :].astype(np.float32)) ** 2).sum(-1)
            j = d2.argmin(1)
            dv = P - S[j]
            u = (dv * T[j]).sum(1)
            v = (dv * N[j]).sum(1)
            xstrip = X[j] + u / self.k
            ok = (xstrip >= X[0] - 1.5) & (xstrip <= X[-1] + 1.5) & (np.abs(v) <= half)
            # sample the pre-scaled strip bilinearly (border of 1 px is transparent)
            sx = xstrip * sk + 1
            sy = (self.c + v / ky) * sk + 1
            ok &= (sx >= 0) & (sx < bw - 1) & (sy >= 0) & (sy < bh - 1)
            if not ok.any():
                continue
            sx, sy, idx = sx[ok], sy[ok], np.flatnonzero(ok)
            ix, iy = np.floor(sx).astype(int), np.floor(sy).astype(int)
            fx, fy = (sx - ix)[:, None], (sy - iy)[:, None]
            col = (B[iy, ix] * (1 - fx) * (1 - fy) + B[iy, ix + 1] * fx * (1 - fy)
                   + B[iy + 1, ix] * (1 - fx) * fy + B[iy + 1, ix + 1] * fx * fy)
            region = out[y0:y1, x0:x1].reshape(-1, 4)
            dst = region[idx]
            region[idx] = col + dst * (1 - col[:, 3:4])     # premultiplied "over": later (nearer head) on top
            out[y0:y1, x0:x1] = region.reshape(y1 - y0, x1 - x0, 4)
        a = out[..., 3:4]
        rgb = np.where(a > 1e-4, out[..., :3] / np.maximum(a, 1e-4), 0)
        return Image.fromarray((np.concatenate([rgb, a], -1) * 255).clip(0, 255).astype(np.uint8), 'RGBA')

    def dress(self, layer):
        """Paper look: warm rim glow just outside the cut edge and a soft drop shadow (layered card)."""
        a = layer.getchannel('A')
        out = Image.new('RGBA', layer.size, (0, 0, 0, 0))
        if self.shadow_alpha:
            sh = a.filter(ImageFilter.GaussianBlur(6)).point(lambda v: round(v * self.shadow_alpha))
            s = Image.new('RGBA', layer.size, (4, 8, 14, 0)); s.putalpha(sh)
            out.alpha_composite(s, self.shadow)
        if self.rim_px:
            grown = a.filter(ImageFilter.MaxFilter(2 * self.rim_px + 1)).filter(ImageFilter.GaussianBlur(self.rim_px))
            r = Image.new('RGBA', layer.size, self.rim); r.putalpha(grown.point(lambda v: round(v * 0.85)))
            out.alpha_composite(r)
        out.alpha_composite(layer)
        return out


def _demo(strip_path, out_path, ffmpeg='ffmpeg', fps=24, seconds=8, size=(720, 1280)):
    strip = load_strip(strip_path)
    path = Path2D([(-200, 1050), (150, 900), (520, 700), (560, 430), (330, 300), (160, 470),
                   (300, 700), (560, 860), (620, 1100), (400, 1350)])
    rig = Ribbon(strip, length=560)
    bg = Image.new('RGBA', size, (12, 26, 44, 255))
    speed = (path.length + rig.length) / seconds
    roll = Roll()
    proc = subprocess.Popen([ffmpeg, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
                             '-s', f'{size[0]}x{size[1]}', '-r', str(fps), '-i', '-', '-c:v', 'libx264',
                             '-pix_fmt', 'yuv420p', '-crf', '18', out_path], stdin=subprocess.PIPE)
    for f in range(fps * seconds):
        t = f / fps
        frame = bg.copy()
        r = roll.update(rig, path, t * speed, 1 / fps)
        frame.alpha_composite(rig.render(size, path, head_s=t * speed, time=t, roll=r, wave_amp=10))
        proc.stdin.write(frame.convert('RGB').tobytes())
    proc.stdin.close()
    return proc.wait()


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    sys.exit(_demo(sys.argv[1], sys.argv[2], *(sys.argv[3:4] or ['ffmpeg'])))
