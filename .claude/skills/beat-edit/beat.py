#!/usr/bin/env python3
"""beat.py - cut footage to music: beat grid and drop, shot list, speed ramps, moves with real
motion blur, hits, look, lettering, sound, and a check of the finished film.

Needs Python 3.10+, numpy, opencv-python-headless, pillow and ffmpeg on PATH. Nothing is sent anywhere.
Without OpenCV: track, beats, check, and render --plain (a rough cut: places, speed, crop, black, flash, lettering).

  beat.py track  --out track.wav [--bpm 130 --build 8 --drop 16 --seed 1]   own practice track, free of rights
  beat.py beats  song.wav --out beats.json                                  tempo, grid, drop, kicks, claps
  beat.py shots  film.mp4 [more.mp4] --out shots/                           cuts, movement, numbered picture sheets
  beat.py render edit.json --out film.mp4 [--draft] [--plain] [--jobs 1]    one file per clip, only changed ones again
  beat.py check  film.mp4 --edit edit.json                                  cuts against beats, stutter, black, loudness
  beat.py test                                                              builds and checks a small film by itself
"""
import argparse, hashlib, json, math, multiprocessing, os, re, shutil, subprocess, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

SR = 22050
HOP = 220  # about 10 ms
LAG = .008  # the window sees a hit this much before it sounds, measured on our own tracks


def run(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, stdin=subprocess.DEVNULL, **kw)
    if r.returncode:
        raise SystemExit('ffmpeg failed: ' + r.stderr.decode('utf8', 'replace')[-900:])
    return r


def probe(path):
    if re.search(r'\.(ts|mts|m2ts|mpg|mpeg|vob)$', str(path), re.I):
        raise SystemExit(f'{path}: seeking is not exact in this kind of file. Repack it first: ffmpeg -i "{Path(path).name}" -c copy "{Path(path).stem}.mp4"')
    r = run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,width,height,avg_frame_rate,sample_aspect_ratio,color_transfer,color_space,duration:'
             'stream_side_data=rotation:format=duration', '-of', 'json', str(path)])
    d = json.loads(r.stdout)
    s = next((x for x in d['streams'] if x['codec_type'] == 'video'), None)
    length = [float(x) for x in (d['format'].get('duration'), (s or {}).get('duration')) if x]
    if s is None or not length or s['avg_frame_rate'].startswith('0'):
        raise SystemExit(f'{path}: ' + ('no picture in this file' if s is None else 'the file does not say how long it is; repack it with ffmpeg -c copy'))
    n, m = s['avg_frame_rate'].split('/')
    a, b = (int(x) for x in s.get('sample_aspect_ratio', '1:1').replace('0:1', '1:1').split(':'))
    w, h = round(s['width'] * a / b), s['height']
    rot = next((x.get('rotation', 0) for x in s.get('side_data_list', []) if 'rotation' in x), 0)
    if abs(int(rot)) % 180 == 90:
        w, h = h, w
    return dict(w=w, h=h, fps=float(n) / float(m or 1), dur=min(length), sound=any(x['codec_type'] == 'audio' for x in d['streams']),
                hdr=s.get('color_transfer') in ('arib-std-b67', 'smpte2084'), guess709=s['height'] >= 720 and s.get('color_space', 'unknown') == 'unknown')


def have_cv2():
    try:
        import cv2  # noqa: F401
    except ImportError:
        return False
    return True


def save_jpg(path, im, quality=84):  # cv2.imwrite fails without a word on Windows when the path holds an accent
    import cv2
    Path(path).write_bytes(cv2.imencode('.jpg', im, [cv2.IMWRITE_JPEG_QUALITY, quality])[1].tobytes())


# ---------------------------------------------------------------- music

def audio(path, sr=SR):
    r = run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'])
    return np.frombuffer(r.stdout, np.float32).copy()


def bands(x):
    """Rise of loudness per band, one value every 10 ms, and the low-band loudness itself."""
    n = 1024
    x = np.concatenate([np.zeros(n // 2, np.float32), x, np.zeros(n, np.float32)])
    frames = np.lib.stride_tricks.sliding_window_view(x, n)[::HOP]
    win = np.hanning(n).astype(np.float32)
    f = np.fft.rfftfreq(n, 1 / SR)
    cut = dict(low=(30, 150), bell=(500, 1300), clap=(1600, 5000), high=(6500, 11000))
    e = {k: [] for k in cut}
    for i in range(0, len(frames), 4000):
        p = np.abs(np.fft.rfft(frames[i:i + 4000] * win, axis=1)) ** 2
        for k, (a, b) in cut.items():
            e[k].append(p[:, (f >= a) & (f < b)].sum(1))
    out = {}
    for k in cut:
        v = np.concatenate(e[k])
        v = np.log10(1 + 1e4 * v / (np.percentile(v, 98) + 1e-9))
        out[k] = np.maximum(0, np.diff(v, prepend=v[:1]))
        if k == 'low':
            out['loud'] = v
    return out


def peaks(v, least=0.35, gap=9):
    top = np.percentile(v, 99.5) + 1e-9
    got = []
    for i in range(1, len(v) - 1):
        if v[i] >= least * top and v[i] == v[max(0, i - gap):i + gap + 1].max() and (not got or i - got[-1] >= gap):
            got.append(i)
    return [round(i * HOP / SR + LAG, 3) for i in got]


def check_tempo(bpm):
    # Explicit tempo is for a short music edit, not an unbounded sample-buffer allocation.
    if not math.isfinite(bpm) or not 20 <= bpm <= 400:
        raise SystemExit('--bpm must be a finite number from 20 to 400')


def find_beats(path, bpm=None):
    if bpm is not None:
        check_tempo(bpm)
    x = audio(path)
    b = bands(x)
    env = sum(b[k] / (b[k].std() + 1e-9) * w for k, w in (('low', 1.3), ('clap', 1.0), ('high', .5), ('bell', .5)))
    env = env - env.mean()
    t = np.arange(len(env)) * HOP / SR

    def power(tempo):  # how well a grid of this tempo, and its halves and quarters, fits all onsets
        return sum(w * abs((env * np.exp(-2j * np.pi * tempo / 60 * m * t)).sum()) for m, w in ((1, 1), (2, .6), (4, .35)))
    if bpm is None:
        cand = np.arange(84, 176, .25)
        s = np.array([power(c) * math.exp(-.5 * (math.log2(c / 132) / .55) ** 2) for c in cand])
        bpm = float(cand[s.argmax()])
    fine = np.arange(bpm - .3, bpm + .3, .01)
    bpm = float(fine[np.argmax([power(c) for c in fine])])
    if abs(bpm - round(bpm)) < .04:
        bpm = float(round(bpm))
    beat = 60 / bpm
    half = np.linspace(0, beat / 2, 80, endpoint=False)
    v = np.maximum(env, 0)
    on = lambda sig, p, step: np.interp(np.arange(p, t[-1], step), t, sig).sum()
    first = float(half[np.argmax([on(v, p, beat / 2) for p in half])])  # exact place, beat or half beat
    # The drop: the low hit after which the low end stays much louder than in the two bars before.
    L = np.concatenate([[0], np.cumsum(b['loud'])])
    at = lambda s: int(np.clip(s * SR / HOP, 0, len(L) - 1))
    mean = lambda a, z: (L[at(z)] - L[at(a)]) / max(1, at(z) - at(a))
    hits = [h - LAG for h in peaks(b['low'], .3) if 7 * beat < h < t[-1] - 8 * beat]
    jump = [mean(h, h + 8 * beat) - mean(h - 8 * beat, h - .02) for h in hits]
    drop_at = hits[int(np.argmax(jump))] if hits and max(jump) > .25 else None
    # Hats, bells and even kicks love the half beat; the drop falls on the one. Without a drop, kick and clap decide.
    if drop_at is not None:
        first += beat / 2 * (round((drop_at - first) / (beat / 2)) % 2)
    else:
        drum = b['clap'] / (b['clap'].std() + 1e-9) + .6 * b['low'] / (b['low'].std() + 1e-9)
        first += beat / 2 * (on(drum, first + beat / 2, beat) > on(drum, first, beat))
    first = (first + LAG) % beat
    beats = np.arange(first, len(x) / SR - .05, beat)
    drop = None if drop_at is None else int(np.argmin(np.abs(beats - drop_at - LAG)))
    kicks = [np.interp(beats[i::4], t, b['low']).mean() for i in range(4)] if len(beats) > 8 else [1, 0, 0, 0]
    bar = drop % 4 if drop is not None else int(np.argmax(kicks))
    loud = [round(float(mean(q, q + beat)), 2) for q in beats]
    return dict(file=str(path), length=round(len(x) / SR, 3), bpm=round(bpm, 3), beat=round(beat, 5), first=round(first, 4),
                bar_starts_at_beat=bar, drop_beat=drop, drop_time=None if drop is None else round(float(beats[drop]), 3),
                also_possible_bpm=[round(bpm / 2, 2), round(bpm * 2, 2)], beats=len(beats),
                kick=peaks(b['low']), clap=peaks(b['clap']), bell=peaks(b['bell']), loud_per_beat=loud)


def make_track(out, bpm=130, build=8, drop=16, seed=1):
    """A plain drift-phonk pattern of our own: two square waves as cowbell, distorted gliding 808, claps, hats."""
    check_tempo(bpm)
    sr = 44100
    rng = np.random.default_rng(seed)
    beat = 60 / bpm
    total = (build + drop) * 4 * beat + 1.2
    n = int(total * sr)
    mix = np.zeros((n, 2))

    def put(sig, at, gain=1., pan=0.):
        i = int(round(at * sr))
        sig = sig[:max(0, n - i)]
        mix[i:i + len(sig), 0] += sig * gain * (1 - max(0, pan))
        mix[i:i + len(sig), 1] += sig * gain * (1 + min(0, pan))
    tt = lambda d: np.arange(int(d * sr)) / sr

    def band(x, lo, hi):
        F = np.fft.rfft(x)
        f = np.fft.rfftfreq(len(x), 1 / sr)
        return np.fft.irfft(F / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))

    def bell(note, d=.32):
        t = tt(d)
        r = 2 ** (note / 12)
        s = np.sign(np.sin(2 * np.pi * 540 * r * t)) + np.sign(np.sin(2 * np.pi * 800 * r * t))
        return np.tanh(2 * band(s, 500 * r, 3500) * np.exp(-t / .09)) * np.exp(-t / .16)

    def bass(freq, d, glide=1.):
        t = tt(d)
        f = freq * (1 + 1.6 * np.exp(-t / .028)) * glide ** (t / d)
        return np.tanh(4.5 * np.sin(2 * np.pi * np.cumsum(f) / sr) * np.exp(-t / (d * .8))) * np.minimum(1, (d - t) / .02).clip(0)

    def clap():
        t = tt(.22)
        e = sum(np.where(t >= o, np.exp(-(t - o) / .012), 0) for o in (0, .011, .022)) + .8 * np.exp(-t / .07)
        return band(rng.normal(size=len(t)), 900, 5500) * e

    def hat(d=.05):
        t = tt(d)
        return band(rng.normal(size=len(t)), 7000, 15000) * np.exp(-t / (d / 3))
    tune = [0, 0, 3, 0, None, -2, 0, 5, 3, None, 0, -2, -4, None, -2, 0]  # one bar in sixteenths
    hits = dict(kick=[], clap=[], bell=[])
    for barn in range(build + drop):
        t0 = barn * 4 * beat
        in_drop = barn >= build
        gap = barn == build - 1  # half a bar of silence before the drop
        for i, note in enumerate(tune):
            if note is None or (gap and i >= 8) or (not in_drop and barn < build // 2 and i % 2):
                continue
            up = note + (0 if barn % 4 < 3 else 2)
            put(bell(up - 5), t0 + i * beat / 4, .30 if in_drop else .22, .25 * (-1) ** i)
            hits['bell'].append(t0 + i * beat / 4)
        if in_drop:
            for i, d in ((0, 1.4), (1.5, .5), (2.5, 1.2)):
                put(bass(49 * 2 ** ([0, 0, -2, 3][barn % 4] / 12), d * beat, .82 if i == 2.5 else 1), t0 + i * beat, .62)
                hits['kick'].append(t0 + i * beat)
        for i in (1, 3):
            if in_drop or (barn >= build // 2 and not gap):
                put(clap(), t0 + i * beat, .42 if in_drop else .2)
                hits['clap'].append(t0 + i * beat)
        for i in range(8 if in_drop else 0):
            put(hat(), t0 + (i + .5) * beat / 2, .16, .3)
    r = tt(2 * 4 * beat - 2 * beat)
    rise = band(rng.normal(size=len(r)), 1500, 9000) * (r / r[-1]) ** 2.5
    put(rise, (build - 2) * 4 * beat, .22)
    mix = np.tanh(mix * 1.15)
    mix[-int(.3 * sr):] *= np.linspace(1, 0, int(.3 * sr))[:, None]
    write_wav(out, mix / np.abs(mix).max() * .9, sr)
    truth = dict(bpm=bpm, drop_time=build * 4 * beat, **{k: [round(v, 4) for v in vs] for k, vs in hits.items()})
    Path(str(out) + '.truth.json').write_text(json.dumps(truth))
    return truth


def write_wav(path, x, sr=44100):
    import wave
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())


# ---------------------------------------------------------------- footage

# ffmpeg's own AAC encoder now and then overshoots with its default tools: +2 dB clicks where the mix peaks at -1.7
AAC = ['-c:a', 'aac', '-b:a', '320k', '-aac_coder', 'fast', '-aac_tns', '0', '-aac_pns', '0']
COLOUR = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv']  # untagged, phones guess
TAGS = ',setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709'  # ffmpeg 9 takes two of the four labels from the picture, not from COLOUR


def read_frames(path, start, length, w, h, fps=None, gray=False, guess709=False):
    """Frames from `start` on, scaled to w x h. A web address works too: only these seconds are fetched."""
    vf = f'scale={w}:{h}:flags=bicubic' + (':in_color_matrix=bt709' if guess709 else '') + (f',fps={fps}' if fps else '')
    px, ch = ('gray', 1) if gray else ('bgr24', 3)
    p = subprocess.Popen(['ffmpeg', '-v', 'fatal', '-threads', '2', '-ss', f'{max(0, start):.4f}', '-i', str(path), '-t', f'{length:.4f}', '-an',
                          '-vf', vf, '-f', 'rawvideo', '-pix_fmt', px, '-'], stdout=subprocess.PIPE, stdin=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    size = w * h * ch
    try:
        while True:
            buf = p.stdout.read(size)
            if len(buf) < size:
                break
            a = np.frombuffer(buf, np.uint8)
            yield a.reshape(h, w) if gray else a.reshape(h, w, 3)
    finally:
        p.stdout.close(); p.kill(); p.wait()


def shots(paths, out, every=6.0):
    import cv2
    out = Path(out); out.mkdir(parents=True, exist_ok=True)
    rows = []; W, H = 256, 144; thumbs = {}
    for path in paths:
        i = probe(path)
        f = 10.0; tw = min(W, round(H * i['w'] / i['h'] / 2) * 2); th = min(H, round(W * i['h'] / i['w'] / 2) * 2)
        prev, d, small = None, [], []
        for col in read_frames(path, 0, i['dur'], tw, th, f):
            thumbs[str(path), len(small)] = cv2.imencode('.jpg', col, [cv2.IMWRITE_JPEG_QUALITY, 80])[1]
            fr = cv2.cvtColor(cv2.resize(col, (160, 90), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
            small.append(fr)
            d.append(0 if prev is None else float(np.abs(fr.astype(np.int16) - prev).mean()))
            prev = fr.astype(np.int16)
        d = np.array(d)
        cuts = [0] + [k for k in range(1, len(d) - 1) if d[k] > 9 and d[k] > 3.2 * np.median(d[max(0, k - 12):k + 13]) + 2 and d[k] == d[max(0, k - 3):k + 4].max()] + [len(d)]
        for a, z in zip(cuts, cuts[1:]):
            n = max(1, round((z - a) / f / every))  # long shots are listed in parts
            for q in range(n):
                s, e = a + (z - a) * q // n, a + (z - a) * (q + 1) // n
                if e - s < 3:
                    continue
                mv = []
                for k in range(s + 1, e - 1, max(1, (e - s) // 8)):
                    if small[k].std() < 3:
                        continue
                    (x, y), _ = cv2.phaseCorrelate(np.float32(small[k]), np.float32(small[k + 1]), cv2.createHanningWindow((160, 90), cv2.CV_32F))
                    mv.append((x * f / 160 * 100, y * f / 90 * 100))
                mx, my = np.median(mv, 0) if mv else (0, 0)
                g = np.mean([np.abs(cv2.Laplacian(small[k], cv2.CV_32F)) for k in range(s, e, max(1, (e - s) // 5))], 0)
                g = np.maximum(0, cv2.GaussianBlur(g, (0, 0), 5) - np.percentile(g, 70))
                yy, xx = np.mgrid[0:90, 0:160]
                fx, fy = ((g * xx).sum() / (g.sum() + 1e-6) / 160, (g * yy).sum() / (g.sum() + 1e-6) / 90)
                rows.append(dict(n=len(rows) + 1, src=str(path), start=round(s / f + (.1 if s else 0), 2), end=round(e / f - (.08 if e < len(d) else 0), 2), move_x=round(float(mx), 1), move_y=round(float(my), 1),
                                 change=round(float(np.mean(d[s + 1:e])), 1), busy_at=[round(float(fx), 2), round(float(fy), 2)], source_fps=round(i['fps'], 2), size=[i['w'], i['h']]))
    (out / 'shots.json').write_text(json.dumps(rows, indent=1))
    for page in range(0, len(rows), 24):
        part = rows[page:page + 24]
        sheet = np.zeros((math.ceil(len(part) / 2) * (H + 26), 6 * W + 12, 3), np.uint8)
        for k, r in enumerate(part):
            x0, y0 = (k % 2) * (3 * W + 12), (k // 2) * (H + 26)
            for j, u in enumerate((.08, .5, .92)):
                fr = cv2.imdecode(thumbs[r['src'], int((r['start'] + (r['end'] - r['start']) * u) * 10)], cv2.IMREAD_COLOR)
                y1, x1 = y0 + 24 + (H - fr.shape[0]) // 2, x0 + j * W + (W - fr.shape[1]) // 2
                sheet[y1:y1 + fr.shape[0], x1:x1 + fr.shape[1]] = fr
            cv2.putText(sheet, f"{r['n']}  {Path(r['src']).stem[:14]} {r['start']:.1f}-{r['end']:.1f}s  move {r['move_x']:+.0f},{r['move_y']:+.0f} %/s  change {r['change']}",
                        (x0 + 4, y0 + 17), cv2.FONT_HERSHEY_SIMPLEX, .5, (90, 230, 255), 1, cv2.LINE_AA)
        save_jpg(out / f'sheet-{page // 24 + 1}.jpg', sheet, 82)
    return rows


# ---------------------------------------------------------------- the edit

ease_out = lambda p: 1 - (1 - p) ** 3
MOVES = {  # what the picture does while it leaves (0 to 1); arriving runs the same move backwards from the other side
    'whip-left': dict(x=-1.0), 'whip-right': dict(x=1.0), 'whip-up': dict(y=-.7), 'whip-down': dict(y=.7),
    'zoom-in': dict(z=1.5), 'zoom-out': dict(z=-.62), 'spin': dict(r=75, z=.35), 'spin-back': dict(r=-75, z=.35)}


def speed_curve(spec, beats, n=400):
    """Speed over the clip (0 to 1). A number, a list of [part, speed], or a name."""
    p = np.linspace(0, 1, n)
    if isinstance(spec, (int, float)):
        spec = [[0, spec], [1, spec]]
    if spec == 'pulse':  # slow on every beat, fast between
        return .45 + 2.6 * (.5 - .5 * np.cos(2 * np.pi * p * max(1, round(beats)))) ** 1.5
    named = {'ramp': [[0, .45], [.45, .6], [1, 3.4]], 'settle': [[0, 3.6], [.4, .8], [1, .45]], 'through': [[0, 3.2], [.5, .4], [1, 3.2]]}
    pts = named.get(spec) if isinstance(spec, str) else spec
    if not isinstance(pts, list) or len(pts) < 2 or pts[0][0] != 0 or pts[-1][0] != 1 or min(y for _, y in pts) <= 0 or pts != sorted(pts, key=lambda q: q[0]):
        raise ValueError(f'speed {spec!r}: a number above 0, a list of [part, speed] from part 0 to part 1, or {", ".join(named)}, pulse')
    v = np.zeros(n)
    for (a, x), (b, y) in zip(pts, pts[1:]):
        m = (p >= a) & (p <= b)
        q = (p[m] - a) / max(1e-6, b - a)
        v[m] = x * (y / x) ** (q * q * (3 - 2 * q))  # eased, in ratios: 0.5 to 2 feels as far as 1 to 4
    return v


KEYS = dict(
    film='size fps track beats from_beat beats_long look shutter move_frames bars lufs music_db silent clips hits text sounds',
    clip='src at in land speed zoom focus follow place enter leave move_frames sound look beats poster turn',
    hit='at on from to do amount beats', text='at until text pos size font color style spacing behind tall slant', sound='kind at db beats')
HITS = ('punch', 'shake', 'flash', 'black', 'negative', 'split')


def look_of(g):
    """A name, or an own look: any of its values, on top of a named one with "base"."""
    if isinstance(g, str):
        g = {'base': g}
    if not isinstance(g, dict):
        raise ValueError('look: use a named look or an object of look values')
    allowed = {'base', 'contrast', 'gamma', 'saturation', 'black', 'shadows', 'lights', 'glow', 'grain', 'vignette', 'accent'}
    unknown = set(g) - allowed
    if unknown:
        raise ValueError('unknown look option: ' + ', '.join(sorted(unknown)))
    if g.get('base', 'clean') not in LOOKS:
        raise ValueError(f'unknown look {g["base"]!r}; there are {", ".join(LOOKS)}')
    return {**LOOKS.get(g.get('base'), {}), **{k: v for k, v in g.items() if k != 'base'}}


def turned(c):  # degrees clockwise at the start and at the end of a clip
    v = c.get('turn', 0)
    return v if isinstance(v, list) else [v, v]


def cover(W, H, w, h, c):
    """How much a picture of w x h has to grow so that a W x H window on it, turned as the clip asks, never sees its edge."""
    a = np.radians(np.linspace(*turned(c), 25)); co, si = np.abs(np.cos(a)), np.abs(np.sin(a))
    return float(np.maximum((W * co + H * si) / w, (W * si + H * co) / h).max())


def subject(im, how, level=None):
    """Where the subject is, 0 to 1: "any" thing that differs from a plain background, what is "light", "dark", "warm" or "cool" against it, or near a [hue, width]."""
    import cv2
    if how == 'any':  # the background is a smooth run of colour, fitted to the picture without what sticks out of it
        h, w = im.shape[:2]; lab = cv2.cvtColor(im.astype(np.float32) / 255, cv2.COLOR_BGR2LAB)
        few = cv2.resize(lab, (54, 96), interpolation=cv2.INTER_AREA).reshape(-1, 3)
        yy, xx = np.mgrid[0:96, 0:54]; x, y = (xx.ravel() + .5) / 54 - .5, (yy.ravel() + .5) / 96 - .5
        terms = np.stack([x * 0 + 1, x, y, x * y, x * x, y * y], 1); good = np.ones(len(x), bool)
        for _ in range(8):
            fit = np.linalg.lstsq(terms[good], few[good], rcond=None)[0]
            d = np.linalg.norm(few - terms @ fit, axis=1); good = d <= max(2.0, 2 * np.median(d[good]))
        v = np.linalg.norm(lab - cv2.resize((terms @ fit).reshape(96, 54, 3).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC), axis=2) / 60
        level = level or max(.09, 5 * float(np.median(np.linalg.norm(few - terms @ fit, axis=1)[good])) / 60)
        m = np.clip((v - level) / (level * .8) + .5, 0, 1)
        return cv2.GaussianBlur(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3))), (0, 0), .9)[..., None], level
    if isinstance(how, list):
        hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
        d = np.abs((hsv[..., 0].astype(np.float32) * 2 - how[0] + 180) % 360 - 180)
        v = np.clip(.5 + (how[1] - d) / 40, 0, 1) * np.clip(hsv[..., 1].astype(np.float32) / 90, 0, 1); level = .5
    else:
        f = im.astype(np.float32) / 255
        v = f @ np.array([.11, .59, .3], np.float32) if how in ('light', 'dark') else .5 + (f[..., 2] - f[..., 0]) / 2
        v = v if how in ('light', 'warm') else 1 - v
    if level is None:
        level = cv2.threshold((v * 255).astype(np.uint8), 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[0] / 255
    m = np.clip((v - level) / .10 + .5, 0, 1)
    return cv2.GaussianBlur(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3))), (0, 0), 1.1)[..., None], level


def load_edit(path):
    path = Path(path)
    e = json.loads(path.read_text(encoding='utf-8-sig'))
    problems, notes = [], []

    def known(d, kind, where, needs=()):  # a misspelt word must not be ignored in silence
        for k in d:
            if k not in KEYS[kind].split() and not k.startswith('_'):
                problems.append(f'{where}: unknown word {k!r}; there are {KEYS[kind]}')
        for k in needs:
            if k not in d:
                problems.append(f'{where}: {k!r} is missing')
    known(e, 'film', 'edit.json', ('track', 'beats', 'clips'))
    if not isinstance(e.get('clips'), list) or not e['clips']:
        raise SystemExit('edit.json: clips must be a non-empty list')
    for name, kind, needs in (('clips', 'clip', ('src', 'at')), ('hits', 'hit', ('do',)), ('text', 'text', ('at', 'text')), ('sounds', 'sound', ('kind', 'at'))):
        for k, d in enumerate(e.get(name, [])):
            known(d, kind, f'{kind} {k + 1}', needs)
    for k, h in enumerate(e.get('hits', [])):
        if ('on' in h) == ('at' in h) or h.get('on', 'kick') not in ('kick', 'clap', 'bell') or not isinstance(h.get('do'), list) or set(h['do']) - set(HITS):
            problems.append(f'hit {k + 1}: either "at": beat or "on": kick, clap or bell, and "do": a list of {", ".join(HITS)}')
    for k, t in enumerate(e.get('text', [])):
        if t.get('style', 'slam') not in ('slam', 'fade'):
            problems.append(f'text {k + 1}: style {t["style"]!r}; there are slam and fade')
    e['fps'] = e.get('fps', 30); e['size'] = e.get('size', [1080, 1920])
    if type(e['fps']) not in (float, int) or not math.isfinite(e['fps']) or e['fps'] <= 0:
        problems.append('fps must be a positive number')
    if not isinstance(e['size'], list) or len(e['size']) != 2 or any(type(q) is not int or q % 2 or q < 16 for q in e['size']):
        problems.append(f'size {e["size"]}: two even whole numbers, at least 16')
    shutter = e.get('shutter', .5)
    if type(shutter) not in (int, float) or not 0 <= shutter <= 1:
        problems.append('shutter must be a number from 0 (no blur) to 1')
    try:
        look_of(e.get('look', 'clean'))
    except ValueError as x:
        problems.append(str(x))
    if problems:
        raise SystemExit('edit.json:\n  ' + '\n  '.join(problems))
    root = path.parent
    fix = lambda p: p if re.match(r'https?://', p) else str((root / p).resolve())
    e['track'], e['beats'] = fix(e['track']), fix(e['beats'])
    b = json.loads(Path(e['beats']).read_text(encoding='utf-8-sig'))
    e['music'] = b
    e['t0'] = b['first'] + e.get('from_beat', 0) * b['beat']
    clips = e['clips']
    end = e['beats_long'] = e.get('beats_long') or (clips[-1]['at'] + clips[-1].get('beats', 4))
    fr = lambda beat: int(math.floor(beat * b['beat'] * e['fps'] + 1e-6))  # the frame at or just before the beat
    e['frames'] = fr(end)
    if e['t0'] + e['frames'] / e['fps'] > b['length'] + .05:
        problems.append(f'the film needs the song up to {e["t0"] + e["frames"] / e["fps"]:.1f} s, but it is only {b["length"]:.1f} s long')
    if end % 4:
        notes.append(f'{end} beats is not a whole number of bars: the music will not loop cleanly')
    infos = {}
    for k, c in enumerate(clips):
        who = f'clip {k + 1}'
        c['src'] = fix(c['src'])
        nxt = clips[k + 1]['at'] if k + 1 < len(clips) else end
        if nxt <= c['at']:
            problems.append(f'{who} at beat {c["at"]} does not come before the next one at {nxt}')
            continue
        c['f0'], c['f1'], c['len'] = fr(c['at']), fr(nxt), nxt - c['at']
        if c['f1'] <= c['f0']:
            problems.append(f'{who}: shorter than one output frame; move the next cut later')
            continue
        if c['src'] not in infos:
            infos[c['src']] = probe(c['src'])
            if infos[c['src']]['hdr']:
                notes.append(f'{Path(c["src"]).name} is an HDR recording: its colours will look pale; make a normal copy first: scripts/video-check.py --ready')
            if Path(c['src']).exists():  # a recording saved again under the same name counts as changed
                st = Path(c['src']).stat(); infos[c['src']]['stamp'] = [st.st_size, st.st_mtime_ns]
        i = c['info'] = infos[c['src']]
        try:
            v = speed_curve(c.get('speed', 1), c['len']); look_of(c.get('look', {}))
        except ValueError as x:
            problems.append(f'{who}: {x}'); continue
        secs = (c['f1'] - c['f0']) / e['fps']
        track = np.concatenate([[0], np.cumsum((v[1:] + v[:-1]) / 2)]) * secs / (len(v) - 1)
        if 'land' in c:  # this moment of the recording falls on this beat
            src, beat = c['land']
            if not c['at'] <= beat <= nxt:
                problems.append(f'{who}: land beat {beat} lies outside the clip ({c["at"]} to {nxt}); beats count from the start of the film')
            c['in'] = src - float(np.interp((fr(beat) - c['f0']) / (c['f1'] - c['f0']), np.linspace(0, 1, len(track)), track))
        c['in'] = c.get('in', 0)
        # the sound of the recording runs at normal speed; with `land` it is right at the landing
        c['sound_in'] = c['land'][0] - (fr(c['land'][1]) - c['f0']) / e['fps'] if 'land' in c else c['in']
        if 'sound' in c and not i['sound']:
            notes.append(f'{who}: this recording has no sound')
        c['track'], c['speeds'] = [round(float(x), 5) for x in track], [round(float(v.min()), 2), round(float(v.max()), 2)]
        c['uses'] = [round(c['in'], 2), round(c['in'] + float(track[-1]), 2)]
        if c['uses'][0] < 0 or c['uses'][1] > i['dur']:
            problems.append(f'{who} needs {c["uses"]} s of a recording that has 0 to {i["dur"]:.2f}')
        if v.min() * i['fps'] < e['fps'] * .5:
            notes.append(f'{who}: {v.min():.2f}x of {i["fps"]:.0f} fps invents more than every second frame; look at edges, wheels and lettering')
        z = c.get('zoom', 1); z = z if isinstance(z, list) else [z, z]
        if min(z) < 1:
            problems.append(f'{who}: zoom {min(z)} would show more than the recording holds; 1 is the smallest')
        if np.array(turned(c)).shape != (2,) or not all(isinstance(q, (int, float)) for q in turned(c)):
            problems.append(f'{who}: turn is a number of degrees or [from, to], clockwise'); continue
        need = cover(*e['size'], i['w'], i['h'], c) * max(z)
        if need > 2.2:
            notes.append(f'{who}: enlarged {need:.1f} times, will look soft; use a larger recording or less zoom')
        q = c.get('poster')
        if q is not None and (not isinstance(q, dict) or set(q) - {'keep', 'color', 'level'} or not (isinstance(q.get('keep'), list) or q.get('keep') in ('any', 'light', 'dark', 'warm', 'cool'))):
            problems.append(f'{who}: poster needs "keep": any, light, dark, warm, cool or [hue, width]; "color" and "level" may follow')
        for m in ('enter', 'leave'):
            if c.get(m) and c[m] not in MOVES:
                problems.append(f'{who}: unknown move {c[m]!r}; there are {", ".join(MOVES)}')
    if clips[0]['at'] != 0:
        problems.append('the first clip has to start at beat 0')
    hits = []

    def hit(h, q):  # black stays for half a beat, or `beats`, and ends exactly where a cut there begins
        hits.append({'f': fr(q), 'do': h['do'], 'amount': h.get('amount', 1), 'hold': fr(q + h.get('beats', .5)) - fr(q)})
    for h in e.get('hits', []):
        if 'on' in h:  # every kick, clap or bell between two beats
            for s in b[h['on']]:
                q = (s - e['t0']) / b['beat']
                if abs(q * 4 - round(q * 4)) * b['beat'] / 4 < .05:  # low hits are heard up to 40 ms late: take the sixteenth
                    q = round(q * 4) / 4
                if h.get('from', 0) - .05 <= q < h.get('to', end):
                    hit(h, q)
        else:
            hit(h, h['at'])
    e['hit_list'] = sorted(hits, key=lambda h: h['f'])
    if problems:
        raise SystemExit('edit.json:\n  ' + '\n  '.join(problems))
    return e, notes


def reaches(h, c, fps):  # does this hit still show in this clip?
    return c['f0'] - max(fps, h['hold']) < h['f'] < c['f1']


def follow(c, W, H):
    """Track a box [x, y, w, h] (parts of the picture) through the clip; returns its middle over time."""
    import cv2
    i = c['info']; w = 640; h = round(w * i['h'] / i['w'] / 2) * 2
    box = np.array(c['follow'], float) * [w, h, w, h]
    prev, pts, path = None, None, []
    mid = box[:2] + box[2:] / 2
    for fr in read_frames(c['src'], c['in'], c['track'][-1] + .2, w, h, i['fps'], True):
        fr = fr.copy()
        if prev is not None:
            if pts is None or len(pts) < 12:
                m = np.zeros_like(prev)
                x0, y0 = np.maximum(0, mid - box[2:] / 2).astype(int); x1, y1 = (mid + box[2:] / 2).astype(int)
                m[y0:max(y0 + 2, y1), x0:max(x0 + 2, x1)] = 255
                pts = cv2.goodFeaturesToTrack(prev, 80, .02, 4, mask=m)
            if pts is not None:
                new, ok, _ = cv2.calcOpticalFlowPyrLK(prev, fr, pts, None, winSize=(21, 21), maxLevel=4)
                ok = ok.ravel() == 1
                if ok.sum() >= 4:
                    mv = (new - pts).reshape(-1, 2)[ok]
                    med = np.median(mv, 0)
                    mid = mid + med
                    pts = new.reshape(-1, 1, 2)[ok][np.linalg.norm(mv - med, axis=1) < 3]
                else:
                    pts = None
        path.append(mid / [w, h]); prev = fr
    path = np.array(path or [[.5, .5]])
    k = 9
    pad = np.pad(path, ((k, k), (0, 0)), 'edge')
    return np.stack([np.convolve(pad[:, j], np.hanning(2 * k + 1) / np.hanning(2 * k + 1).sum(), 'valid') for j in (0, 1)], 1)


def look_tables(g):
    """Contrast, black level, tint of shadows and lights as one table per colour, saturation as a matrix."""
    x = np.linspace(0, 1, 256)
    c = g.get('contrast', 1.0)
    y = x ** g.get('gamma', 1.0)
    s = .5 + np.tanh((y - .5) * 2 * c) / np.tanh(c) / 2 if c > 1.001 else y
    y = s * .85 + y * .15 if c > 1.001 else y
    y = g.get('black', 0) + y * (1 - g.get('black', 0))
    lo, hi = np.array(g.get('shadows', [0, 0, 0]))[::-1], np.array(g.get('lights', [0, 0, 0]))[::-1]
    lut = np.stack([np.clip(y + lo[k] * (1 - x) ** 2 * 1.2 * (x > 0) + hi[k] * x ** 2, 0, 1) for k in range(3)], 1)
    k = g.get('saturation', 1.0)
    lum = np.array([.0722, .7152, .2126])
    return (lut * 255).round().astype(np.uint8).reshape(256, 1, 3), (np.eye(3) * k + np.outer(np.ones(3), lum) * (1 - k)).astype(np.float32)


LOOKS = {
    'clean': dict(contrast=1.15, saturation=1.05),
    'night': dict(contrast=1.55, gamma=1.18, saturation=.72, shadows=[-.02, .01, .05], lights=[.03, .0, -.03], vignette=.38, glow=.30, grain=5),
    'hot': dict(contrast=1.5, gamma=1.05, saturation=1.12, shadows=[.03, -.01, .02], lights=[.05, .01, -.05], vignette=.3, glow=.28, grain=5),
    'mono': dict(contrast=1.65, gamma=1.12, saturation=0, vignette=.42, glow=.25, grain=8),
}


def lettering(t, W, H):
    from PIL import Image, ImageDraw, ImageFont
    fit = t.get('size') == 'fit'  # as large as the width allows
    size = 200 if fit else round(t.get('size', .09) * W)
    names = [t.get('font')] if t.get('font') else ['Anton-Regular.ttf', 'BebasNeue-Regular.ttf', 'impact.ttf', 'InterDisplay-Black.otf', 'ariblk.ttf', 'arialbd.ttf', 'LiberationSans-Bold.ttf', 'DejaVuSans-Bold.ttf']
    font = None
    for n in names:
        try:
            font = ImageFont.truetype(n, size); break
        except OSError:
            continue
    if font is None:
        raise SystemExit(f'font not found: {names}')
    im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im)
    if fit:
        widest = max(sum(d.textlength(ch, font=font) for ch in line) + t.get('spacing', 0) * size * (len(line) - 1) for line in t['text'].split('\n'))
        size = int(W * .93 / (widest / size + abs(t.get('slant', 0)) * 1.08 * (t['text'].count('\n') + 1))); font = font.font_variant(size=size)
    x, y = t.get('pos', [.5, .5])
    gap = t.get('spacing', 0) * size
    for k, line in enumerate(t['text'].split('\n')):
        wide = sum(d.textlength(ch, font=font) + gap for ch in line) - gap
        px, py = x * W - wide / 2, y * H + (k - (t['text'].count('\n')) / 2) * size * 1.08
        if px < W * .03 or px + wide > W * .97:
            raise SystemExit(f'lettering {line!r} runs off the picture: make it smaller or move it')
        for ch in line:
            d.text((px, py), ch, font=font, fill=t.get('color', '#ffffff'), anchor='lm')
            px += d.textlength(ch, font=font) + gap
    art = np.asarray(im)[:, :, [2, 1, 0, 3]].astype(np.float32) / 255
    tall, slant = t.get('tall', 1), t.get('slant', 0)
    if tall != 1 or slant:
        import cv2
        art = cv2.warpAffine(art, np.array([[1, -slant, slant * y * H], [0, tall, (1 - tall) * y * H]]), (W, H))
    if art[[0, -1], :, 3].any() or art[:, [0, -1], 3].any():
        raise SystemExit(f'lettering {t["text"]!r} runs off the picture: make it smaller or move it')
    return art


def room(t, art):
    """How far lettering may be enlarged on its first pictures before a letter leaves the screen at the side."""
    W = art.shape[1]; x = t.get('pos', [.5, .5])[0] * W; used = np.flatnonzero(art[..., 3].max(0) > .02)
    if not len(used):
        return 1.
    left, right = x - used[0], used[-1] + 1 - x
    rim = .015 * W
    return max(1., min((x - rim) / left if left > 0 else 9, (W - rim - x) / right if right > 0 else 9))


def render_clip(job):
    import cv2
    cv2.setNumThreads(1)
    e, k, out, draft = job
    c = e['clips'][k]; fps = e['fps']; i = c['info']
    W, H = e['size']
    if draft:
        W, H = round(W / 6) * 2, round(H / 6) * 2  # a third of the size
    n = c['f1'] - c['f0']
    custom = c.get('look', {})
    # A named clip look is a replacement. An unnamed dict adjusts the film's look.
    g = look_of(custom) if isinstance(custom, str) or 'base' in custom else {**look_of(e.get('look', 'clean')), **look_of(custom)}
    lut, sat = look_tables(g)
    zoom = c.get('zoom', 1); zoom = zoom if isinstance(zoom, list) else [zoom, zoom]
    zmax = max(zoom)
    scale = min(1.0, cover(W, H, i['w'], i['h'], c) * zmax * 1.02)
    sw, sh = round(i['w'] * scale / 2) * 2, round(i['h'] * scale / 2) * 2
    track = np.array(c['track'])
    frames_in = read_frames(c['src'], c['in'], track[-1] + 3 / i['fps'], sw, sh, i['fps'], guess709=i['guess709'])  # phones record unevenly: even it out
    path = follow(c, W, H) if 'follow' in c else None
    focus = np.array(c.get('focus', [.5, .5]), float).reshape(-1, 2)  # one point, or two: the picture glides from one to the other
    place = np.array(c.get('place', [.5, .5]), float)
    kept, count = {}, [0]

    def frame(j):
        while count[0] <= j:
            f = next(frames_in, None)
            if f is None:
                break
            kept[count[0]] = f; count[0] += 1
            for o in [o for o in kept if o < count[0] - 14]:
                del kept[o]
        if not kept:
            raise SystemExit(f'clip {k + 1}: no picture could be read from {c["src"]} at {c["in"]:.2f} s')
        if j > count[0] + 2:
            raise SystemExit(f'clip {k + 1}: {c["src"]} has no picture after {c["in"] + count[0] / i["fps"]:.2f} s')
        return kept[min(max(j, min(kept)), count[0] - 1)]
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST)
    flows = {}

    def between(j, a):  # a picture between two recorded ones: both are moved along the measured motion
        A, B = frame(j), frame(j + 1)
        if a < .06 or A is B:
            return A
        if a > .94:
            return B
        if j not in flows:
            flows.clear()
            q = 2 if sw > 900 else 1
            ga, gb = (cv2.cvtColor(cv2.resize(z, (sw // q, sh // q), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) for z in (A, B))
            fw, bw = dis.calc(ga, gb, None), dis.calc(gb, ga, None)
            flows[j] = [cv2.resize(z, (sw, sh)) * q for z in (fw, bw)]
        fw, bw = flows[j]
        yy, xx = np.mgrid[0:sh, 0:sw].astype(np.float32)
        ra = cv2.remap(A, xx - a * fw[..., 0], yy - a * fw[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        rb = cv2.remap(B, xx - (1 - a) * bw[..., 0], yy - (1 - a) * bw[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        return cv2.addWeighted(ra, 1 - a, rb, a, 0)
    hits = [h for h in e['hit_list'] if reaches(h, c, fps)]
    arrive, go = c['moves']
    enter, leave = MOVES.get(c.get('enter')), MOVES.get(c.get('leave'))
    rng = np.random.default_rng(7)
    noise = rng.uniform(-1, 1, (4096, 3))

    fill = cover(W, H, sw, sh, c); tilt = turned(c)

    def matrix(t):  # t in frames since the start of the clip, fractions allowed
        p = min(1, max(0, t / n))
        z = zoom[0] * (zoom[1] / zoom[0]) ** p
        x = y = r = 0.
        for m, q, s in ((enter, 1 - t / arrive, -1), (leave, 1 - (n - t) / go, 1)):
            if m and 0 < q <= 1.2:
                a = min(q, 1) ** 3
                x += s * m.get('x', 0) * a; y += s * m.get('y', 0) * a; r += s * m.get('r', 0) * a
                z *= (1 + m.get('z', 0) * a) if s > 0 else 1 / (1 + m.get('z', 0) * a) ** .8
        for h in hits:
            d = (t + c['f0'] - h['f']) / fps
            if d < 0:
                continue
            if 'punch' in h['do']:
                z *= 1 + .09 * h['amount'] * math.exp(-d / .09)
            if 'shake' in h['do'] and d < .6:
                a = .022 * h['amount'] * math.exp(-d / .12)
                q = d * 26 + h['f']
                j, u = int(q) % 4000, q % 1
                u = u * u * (3 - 2 * u)
                o = noise[j] * (1 - u) + noise[j + 1] * u
                x += o[0] * a; y += o[1] * a * W / H; r += o[2] * a * 40; z *= 1 + a * 1.6
        src_t = float(np.interp(p, np.linspace(0, 1, len(track)), track))
        f = focus[0] + (focus[-1] - focus[0]) * (p * p * (3 - 2 * p))
        if path is not None:
            f = path[min(len(path) - 1, max(0, int(src_t * i['fps'])))]
        turn = tilt[0] + (tilt[1] - tilt[0]) * (1 - (1 - min(1, 2 * p)) ** 3)  # quick at first, there after half the clip
        r += turn
        S = fill * z
        # the crop itself never leaves the recording; only the moves may, and there the edge is mirrored
        base = fill * max(1e-6, zoom[0] * (zoom[1] / zoom[0]) ** p)
        ca, sa = math.cos(math.radians(turn)), math.sin(math.radians(turn))
        dx, dy = (.5 - place[0]) * W, (.5 - place[1]) * H
        hw, hh = (W * abs(ca) + H * abs(sa)) / base / 2, (W * abs(sa) + H * abs(ca)) / base / 2
        fx = np.clip(f[0] * sw + (ca * dx + sa * dy) / base, hw, max(hw, sw - hw))
        fy = np.clip(f[1] * sh + (ca * dy - sa * dx) / base, hh, max(hh, sh - hh))
        co, si = math.cos(math.radians(r)) * S, math.sin(math.radians(r)) * S
        M = np.array([[co, -si, 0], [si, co, 0]], np.float64)
        M[:, 2] = [W * (.5 + x) - co * fx + si * fy, H * (.5 + y) - si * fx - co * fy]
        return M, src_t
    corners = np.array([[sw / 2 - 200, sh / 2 - 200, 1], [sw / 2 + 200, sh / 2 + 200, 1]]).T
    texts = [(t, art := lettering(t, W, H), room(t, art)) for t in e.get('text', []) if t['at'] < c['at'] + c['len'] and t.get('until', 1e9) > c['at']]
    yy, xx = np.mgrid[0:H, 0:W]
    vig = 1 - g.get('vignette', 0) * np.clip(((xx / W - .5) ** 2 + ((yy / H - .5) * .9) ** 2) * 2.1, 0, 1)[..., None].astype(np.float32)
    grain = (rng.normal(0, 1, (H // 2 + 64, W // 2 + 64)) * g.get('grain', 0)).astype(np.float32)
    band = e.get('bars', 0)
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(fps), '-i', '-', '-an',
                            '-c:v', 'libx264', '-preset', 'veryfast' if draft else 'fast', '-threads', '1', '-crf', '20' if draft else '12', '-vf', 'scale=out_color_matrix=bt709:out_range=tv' + TAGS, '-pix_fmt', 'yuv420p', *COLOUR, str(out)], stdin=subprocess.PIPE)
    fb = e['music']['beat'] * fps

    def write(im, t, art, most, now):
        a0 = t['at'] * fb; a1 = t.get('until', 1e9) * fb
        if not a0 - .5 <= now < a1:
            return im
        d = (now - a0) / fps
        z = min(most, 1 + .22 * math.exp(-d / .05)) if t.get('style', 'slam') == 'slam' else 1
        o = 1 if t.get('style', 'slam') == 'slam' else min(1, d / .35)
        x, y = t.get('pos', [.5, .5])
        A = cv2.warpAffine(art, np.array([[z, 0, (1 - z) * x * W], [0, z, (1 - z) * y * H]]), (W, H)) if z > 1.003 else art
        al = A[..., 3:] * o
        return im * (1 - al) + A[..., :3] * 255 * al
    poster = c.get('poster'); level = None
    if poster:  # the border between subject and background is measured once, in the middle of the clip
        M, s = matrix(n / 2)
        probe_in = read_frames(c['src'], c['in'] + s, 1, sw, sh, i['fps'], guess709=i['guess709'])
        pic = next(probe_in, None); probe_in.close()
        if pic is None:
            raise SystemExit(f'clip {k + 1}: no picture could be read from {c["src"]}')
        level = poster.get('level') or subject(cv2.warpAffine(pic, M, (W, H), borderMode=cv2.BORDER_REFLECT_101), poster['keep'])[1]
        flat = np.array([int(poster['color'].lstrip('#')[q:q + 2], 16) for q in (4, 2, 0)], np.float32) if 'color' in poster else None
    for f in range(n):
        shutter = e.get('shutter', .5)
        if shutter and ((enter and f < arrive) or (leave and f >= n - go)):
            shutter = 1.0
        M0, s0 = matrix(f); M1, s1 = matrix(f + shutter)
        far = np.abs(M1 @ corners - M0 @ corners).max()
        passed = (s1 - s0) * i['fps']
        fast = passed > .9  # far more than the camera's own blur covers: only then pictures are invented between the recorded ones
        one = int(round(s0 * i['fps']))  # otherwise one recorded picture for the whole exposure: two would show every wheel twice
        N = int(np.clip(max(far / (4 if draft else 2.5), min(16, passed * 6) if fast else 0), 1, 6 if draft else 24))
        acc = None
        for j in range(N):
            M, s = matrix(f + shutter * j / N) if N > 1 else (M0, s0)
            q = s * i['fps']
            rate = (s1 - s0) / shutter if shutter else matrix(f + 1)[1] - s0
            slow = rate * i['fps'] < .95
            pic = between(int(q), q - int(q)) if fast or slow and N <= 4 else frame(one)
            w = cv2.warpAffine(pic, M, (W, H), flags=cv2.INTER_CUBIC if N == 1 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
            acc = w.astype(np.float32) if acc is None else cv2.accumulate(w, acc)
        im = np.clip(acc / N, 0, 255).astype(np.uint8)
        keep = None
        if 'accent' in g:  # one colour stays, the rest turns grey: [hue 0-360, width]
            hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
            d = np.abs((hsv[..., 0].astype(np.float32) * 2 - g['accent'][0] + 180) % 360 - 180)
            keep = np.clip((g['accent'][1] - d) / 12, 0, 1) * np.clip((hsv[..., 1].astype(np.float32) - 70) / 50, 0, 1)
            keep = cv2.GaussianBlur(keep, (0, 0), 1.5)[..., None]
        col = cv2.transform(im, sat)
        if keep is not None:
            col = (im * keep + col * (1 - keep)).astype(np.uint8)
        raw, im = im, cv2.LUT(col, lut).astype(np.float32)
        now = f + c['f0']
        if poster:  # one flat colour, or the picture itself, then the lettering, then the subject in front of both
            m = subject(raw, poster['keep'], level)[0]
            if flat is not None:
                m = cv2.erode(m, np.ones((5, 5)))[..., None]  # no rim of the old background
            back = im if flat is None else np.broadcast_to(flat, im.shape)
            for t, art, most in texts:
                if t.get('behind'):
                    back = write(back, t, art, most, now)
            im = back * (1 - m) + im * m
        if g.get('glow'):
            sm = cv2.resize(im, (W // 8, H // 8), interpolation=cv2.INTER_AREA)
            sm = cv2.GaussianBlur(np.maximum(0, sm - 165), (0, 0), W / 8 * .035)
            im += cv2.resize(sm, (W, H)) * g['glow'] * 2.2
        im *= vig
        for h in hits:
            d = now - h['f']
            if d < 0:
                continue
            a = h['amount']
            if 'flash' in h['do'] and d < 6 * fps / 30:
                im += 255 * a * math.exp(-d / (1.5 * fps / 30)) * .85
            if 'black' in h['do'] and d < h['hold']:
                im *= 0
            if 'negative' in h['do'] and d < 2 * fps / 30:
                im = 255 - im
            if 'split' in h['do'] and d < 8 * fps / 30:
                o = int(round(W * .012 * a * math.exp(-d / (3 * fps / 30))))
                if o:
                    im[:, o:, 2] = im[:, :-o, 2].copy(); im[:, :-o, 0] = im[:, o:, 0].copy()
        if g.get('grain'):
            ox, oy = rng.integers(0, 60, 2)
            im += cv2.resize(grain[oy:oy + H // 2, ox:ox + W // 2], (W, H), interpolation=cv2.INTER_LINEAR)[..., None]
        for t, art, most in texts:
            if not (poster and t.get('behind')):
                im = write(im, t, art, most, now)
        if band:
            q = int(H * band); im[:q] = 0; im[H - q:] = 0
        enc.stdin.write(np.clip(im, 0, 255).astype(np.uint8).tobytes())
    enc.stdin.close(); enc.wait()
    frames_in.close()
    if enc.returncode:
        raise SystemExit(f'clip {k + 1} was not written')
    return n


def cut_near(d, s, starts, hit=lambda j: False):
    """The picture where the cut planned at s really comes, or None. d = change of each picture against the one before."""
    lo = max(1, s - 12); q = d[lo:s + 13].copy()
    # a flash is not this cut, and neither is what lies nearer to another planned one (halfway: it belongs to the first)
    q[[j for j in range(len(q)) if hit(lo + j) or any(abs(lo + j - o) < 2 or (abs(lo + j - o), o) < (abs(lo + j - s), s) for o in starts if o != s)]] = 0
    if not len(q):
        return None
    top = int(q.argmax()); rest = max((v for j, v in enumerate(q) if abs(j - top) > 1), default=0)
    return lo + top if q[top] > max(4, 2 * rest) else None


def left_out(e):
    """What this edit asks for and a rough cut without OpenCV does not show."""
    c, t = e['clips'], e.get('text', [])
    asked = {k for x in c for k in ('enter', 'leave', 'turn', 'follow', 'poster', 'look') if x.get(k)} | {k for x in t for k in ('tall', 'slant', 'behind') if x.get(k)}
    asked |= {'bars'} if e.get('bars') else set()
    asked |= {'style ' + x.get('style', 'slam') for x in t} | {'place' for x in c if x.get('place', [.5, .5]) != [.5, .5]}
    return sorted(asked | {d for h in e['hit_list'] for d in h['do'] if d not in ('black', 'flash')} | ({'look'} if e.get('look', 'clean') != 'clean' else set()))


def plain_clip(job):
    """The rough cut, without OpenCV: the recorded pictures, mixed where it runs slower than they do, cropped; black, flash and upright lettering."""
    from PIL import Image
    e, k, out, draft = job
    c = e['clips'][k]; fps = e['fps']; i = c['info']; W, H = e['size']
    if draft:
        W, H = round(W / 6) * 2, round(H / 6) * 2
    n = c['f1'] - c['f0']; fb = e['music']['beat'] * fps; track = np.array(c['track'])
    zoom = c.get('zoom', 1); zoom = zoom if isinstance(zoom, list) else [zoom, zoom]
    box = c.get('follow')
    focus = np.array([[box[0] + box[2] / 2, box[1] + box[3] / 2]] if box else c.get('focus', [.5, .5]), float).reshape(-1, 2)
    fill = max(W / i['w'], H / i['h']); scale = min(1.0, fill * max(zoom) * 1.02)
    sw, sh = round(i['w'] * scale / 2) * 2, round(i['h'] * scale / 2) * 2; fill = max(W / sw, H / sh)
    source = read_frames(c['src'], c['in'], track[-1] + 3 / i['fps'], sw, sh, i['fps'], guess709=i['guess709'])
    texts = [(t, lettering({q: v for q, v in t.items() if q not in ('tall', 'slant')}, W, H)) for t in e.get('text', []) if t['at'] < c['at'] + c['len'] and t.get('until', 1e9) > c['at']]
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(fps), '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'veryfast',
                            '-threads', '1', '-crf', '20' if draft else '14', '-vf', 'scale=out_color_matrix=bt709:out_range=tv' + TAGS, '-pix_fmt', 'yuv420p', *COLOUR, str(out)], stdin=subprocess.PIPE)
    last, pic, have = None, None, -1
    for f in range(n):
        p = f / n; at = float(np.interp(p, np.linspace(0, 1, len(track)), track)) * i['fps']; want = math.ceil(at - .06)
        while have < want and (new := next(source, None)) is not None:
            last, pic = pic, new; have += 1
        if pic is None or want > have + 3:
            enc.stdin.close(); enc.wait()
            raise SystemExit(f'clip {k + 1}: {c["src"]} has no picture at {c["in"] + want / i["fps"]:.2f} s')
        z = fill * zoom[0] * (zoom[1] / zoom[0]) ** p; w, h = W / z, H / z
        x, y = (focus[0] + (focus[-1] - focus[0]) * (p * p * (3 - 2 * p))) * [sw, sh] - np.array([w, h]) / 2
        x, y = min(max(x, 0), max(0, sw - w)), min(max(y, 0), max(0, sh - h))
        part = have - at  # how far this moment lies before the newest picture
        now_pic = pic if last is None or part < .06 else (last * min(1., part) + pic * (1 - min(1., part))).astype(np.uint8)
        im = np.asarray(Image.fromarray(now_pic).resize((W, H), Image.BICUBIC, box=(x, y, min(sw, x + w), min(sh, y + h)))).astype(np.float32)
        now = f + c['f0']
        for q in e['hit_list']:
            d = now - q['f']
            if 'flash' in q['do'] and 0 <= d < 6 * fps / 30:
                im += 255 * q['amount'] * math.exp(-d / (1.5 * fps / 30)) * .85
            if 'black' in q['do'] and 0 <= d < q['hold']:
                im *= 0
        for t, art in texts:
            if t['at'] * fb - .5 <= now < t.get('until', 1e9) * fb:
                im = im * (1 - art[..., 3:]) + art[..., :3] * 255 * art[..., 3:]
        enc.stdin.write(np.clip(im, 0, 255).astype(np.uint8).tobytes())
    enc.stdin.close(); enc.wait(); source.close()
    if enc.returncode:
        raise SystemExit(f'clip {k + 1} was not written')
    return n


def sounds(e, length):
    """Risers, impacts and whooshes of our own, and the sound of the recordings, on the same clock as the music."""
    sr = 44100
    n = int(length * sr); mix = np.zeros((n, 2)); rng = np.random.default_rng(3)
    beat = e['music']['beat']

    def put(x, at, db):
        i = int(at * sr); a = max(0, -i); x = x[a:]; i = max(0, i); x = x[:max(0, n - i)]
        mix[i:i + len(x)] += (x if x.ndim == 2 else x[:, None]) * 10 ** (db / 20)

    def filt(x, lo, hi):
        F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / sr)
        return np.fft.irfft(F / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))
    for s in e.get('sounds', []):
        at = s['at'] * beat; db = s.get('db', -12)
        if s['kind'] == 'impact':
            t = np.arange(int(1.6 * sr)) / sr
            x = np.sin(2 * np.pi * np.cumsum(38 + 60 * np.exp(-t / .05)) / sr) * np.exp(-t / .4) + .5 * filt(rng.normal(size=len(t)), 200, 3000) * np.exp(-t / .12)
            put(x, at, db)
        elif s['kind'] == 'riser':
            d = s.get('beats', 4) * beat; t = np.arange(int(d * sr)) / sr
            put(filt(rng.normal(size=len(t)), 900, 9000) * (t / d) ** 3, at - d, db)
        elif s['kind'] == 'whoosh':
            d = .36; t = np.arange(int(d * sr)) / sr
            put(filt(rng.normal(size=len(t)), 400, 4500) * np.sin(np.pi * t / d) ** 3, at - d * .55, db)
        else:
            raise SystemExit(f'unknown sound {s["kind"]!r}: impact, riser, whoosh')
    for c in e['clips']:
        if 'sound' in c:  # loudness in dB; plays at normal speed from the moment the clip shows first
            d = (c['f1'] - c['f0']) / e['fps']
            late = max(0, -c['sound_in'])
            r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{max(0, c["sound_in"]):.3f}', '-i', c['src'], '-t', f'{max(.01, d - late):.3f}', '-vn', '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, stdin=subprocess.DEVNULL)
            x = np.frombuffer(r.stdout, np.float32).reshape(-1, 2).astype(float)
            if len(x):
                f = min(len(x) // 4, 900); x[:f] *= np.linspace(0, 1, f)[:, None]; x[-f:] *= np.linspace(1, 0, f)[:, None]
                put(x, c['f0'] / e['fps'] + late, c['sound'])
    return mix


def render(edit, out, draft=False, jobs=None, plain=False):
    e, notes = load_edit(edit)
    if plain and left_out(e):
        notes.append('rough cut without OpenCV, not shown: ' + ', '.join(left_out(e)))
    out = Path(out)
    if str(out.resolve()) in {str(Path(edit).resolve()), e['track'], e['beats'], *[c['src'] for c in e['clips']]}:
        raise SystemExit(f'{out} is one of the files this film is made from: choose another name')
    keep = out.parent / (out.stem + '.beat-cache'); keep.mkdir(parents=True, exist_ok=True)
    me = hashlib.sha1(Path(__file__).read_bytes()).hexdigest()
    todo, files = [], []
    for a, b in zip([None, *e['clips']], [*e['clips'], None]):  # both sides of a cut move equally long; in short shots less, or nothing but blur is seen
        two = [c for c in (a, b) if c]; own = next((x['move_frames'] for x in (*two, e) if 'move_frames' in x), None)
        q = max(3, round(own * e['fps'] / 30 if own else min(e['fps'] / 6, .2 * min(c['f1'] - c['f0'] for c in two))))
        if a:
            a['moves'].append(q)
        if b:
            b['moves'] = [q]
    for k, c in enumerate(e['clips']):
        near = [h for h in e['hit_list'] if reaches(h, c, e['fps'])]
        texts = [t for t in e.get('text', []) if t['at'] < c['at'] + c['len'] and t.get('until', 1e9) > c['at']]
        key = json.dumps([me, c, near, texts, e['size'], e['fps'], e.get('look'), e.get('bars'), e.get('shutter'), draft, plain], sort_keys=True)
        f = keep / (hashlib.sha1(key.encode()).hexdigest()[:16] + '.mp4')
        files.append(f)
        if not f.exists():
            todo.append((e, k, f.with_suffix(f'.{os.getpid()}.part.mp4'), draft))
    # spawn: a forked child inherits OpenCV's threads and hangs
    with ProcessPoolExecutor(jobs or min(4, os.cpu_count() or 2), mp_context=multiprocessing.get_context('spawn')) as ex:
        for job, _ in zip(todo, ex.map(plain_clip if plain else render_clip, todo)):
            os.replace(job[2], files[job[1]])
    length = e['frames'] / e['fps']
    lst = keep / 'list.txt'; lst.write_text(''.join(f"file '{f.name}'\n" for f in files))
    fx = keep / 'sounds.wav'; mix = sounds(e, length)
    write_wav(fx, mix * min(1, .97 / (np.abs(mix).max() + 1e-9)) if np.abs(mix).max() > .97 else mix)
    head = ['ffmpeg', '-v', 'info', '-hide_banner', '-y', '-ss', f'{e["t0"]:.4f}', '-t', f'{length:.4f}', '-i', e['track'], '-i', str(fx)]
    blend = f'[0:a]aresample=44100,volume={-120 if e.get("silent") else e.get("music_db", 0)}dB[m];[m][1:a]amix=inputs=2:normalize=0:duration=longest,afade=t=in:d=0.005,afade=t=out:st={length - .02:.3f}:d=0.02'
    target = f'loudnorm=I={e.get("lufs", -10)}:TP=-1.5:LRA=11'
    r = run(head + ['-filter_complex', blend + f',{target}:print_format=json[a]', '-map', '[a]', '-f', 'null', '-'])
    m = {'input_i': '-inf'} if '"input_i" : "-inf"' in r.stderr.decode('utf8', 'replace') else json.loads(r.stderr.decode('utf8', 'replace').rsplit('{', 1)[1].join(['{', '']).split('}')[0] + '}')
    gain = 0 if e.get('silent') else min(e.get('lufs', -10) - float(m['input_i']), 12)  # plain gain and a limiter: loudnorm alone would pump the drop
    run(head[:2] + ['error'] + head[3:] + ['-f', 'concat', '-safe', '0', '-i', str(lst), '-filter_complex',
        blend + f',volume={gain:.2f}dB,alimiter=limit=0.82:level=0:attack=2:release=60[a]', '-map', '2:v', '-map', '[a]', '-c:v', 'libx264',
        '-preset', 'veryfast' if draft else 'medium', '-crf', '22' if draft else '17', '-pix_fmt', 'yuv420p', *COLOUR, '-r', str(e['fps']),
        *AAC, '-ar', '44100', '-t', f'{length:.4f}', '-movflags', '+faststart', str(out)])
    return e, notes, len(todo)


def check(film, edit=None):
    from PIL import Image, ImageDraw
    i = probe(film); bad, info = [], []
    W = 180; H = round(W * i['h'] / i['w'] / 2) * 2
    pics = [f.astype(np.int16) for f in read_frames(film, 0, i['dur'] + 1, W, H, None, True)]
    d = np.array([0] + [np.abs(a - b).mean() for a, b in zip(pics, pics[1:])])
    dark = [k for k, p in enumerate(pics) if p.mean() < 6]
    if dark:
        info.append(f'{len(dark)} black pictures, first at {dark[0] / i["fps"]:.2f} s')
    if len(dark) > .5 * i['fps']:
        bad.append('more than half a second of black')
    still = [k for k in range(1, len(d)) if d[k] < .12 and k not in dark]
    if len(still) > .04 * len(d):
        bad.append(f'{len(still)} of {len(d)} pictures repeat the one before: stutter or a still')
    e, notes = load_edit(edit) if edit else ({}, [])
    if not i['sound']:
        bad.append('the film has no sound track')
        return bad, info
    r = run(['ffmpeg', '-v', 'info', '-i', str(film), '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr.decode('utf8', 'replace')
    lufs = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]); peak = float(re.findall(r'Peak:\s+(-?[\d.]+|-inf) dBFS', r)[-1])
    info.append(f'{len(pics)} pictures, {i["dur"]:.2f} s, {i["w"]}x{i["h"]}, {i["fps"]:.0f} fps, {lufs} LUFS, peak {peak} dBTP')
    if not e.get('silent') and (not -16 <= lufs <= -7 or peak > -.8):
        bad.append(f'loudness {lufs} LUFS, peak {peak} dBTP (wanted -14 to -9, under -1)')
    if edit:
        info += notes
        fps, b = e['fps'], e['music']['beat'] * e['fps']
        final_size = tuple(e['size']); draft_size = tuple(round(v / 6) * 2 for v in final_size)
        actual_size = (i['w'], i['h'])
        if actual_size in (final_size, draft_size):
            info.append('size matches the edit: ' + ('final' if actual_size == final_size else 'one-third draft (not final size)'))
        else:
            bad.append(f'size {i["w"]}x{i["h"]}, planned final {final_size[0]}x{final_size[1]} or draft {draft_size[0]}x{draft_size[1]}')
        if not math.isclose(i['fps'], fps, rel_tol=.0001, abs_tol=.001):
            bad.append(f'frame rate {i["fps"]:.4g} fps, planned {fps:g} fps')
        expected_length = e['frames'] / fps
        if abs(i['dur'] - expected_length) > 1 / fps + .001:
            bad.append(f'picture duration {i["dur"]:.3f} s, planned {expected_length:.3f} s')
        if len(pics) != e['frames']:
            bad.append(f'{len(pics)} pictures, planned {e["frames"]}')
        starts = [c['f0'] for c in e['clips'][1:]]
        loose = [c['at'] for c in e['clips'][1:] if abs(c['at'] * 4 - round(c['at'] * 4)) > .02]
        if loose:
            bad.append(f'cuts beside the beat, at {loose}: whole, half or quarter beats only')
        # are the cuts in the film where they were planned? Only hard cuts show it: no move, no flash, no black
        near_hit = lambda s: any(h['f'] - 3 < s < h['f'] + max(8, h['hold']) + 3 for h in e['hit_list'] if set(h['do']) & {'black', 'flash', 'negative', 'shake'})
        shift, hard, gone, found = [], 0, [], {}
        for c, n in zip(e['clips'], e['clips'][1:]):
            s = n['f0']; lo = max(1, s - 12)
            if c.get('leave') or n.get('enter') or near_hit(s) or lo >= len(d):
                continue
            hard += 1; real = cut_near(d, s, starts, near_hit)
            if real is not None:
                shift.append(real - s); found[s] = real  # where the picture really changes
            elif d[max(1, s - 1):s + 2].max(initial=0) <= 1.3 * np.median(d[lo:s + 13]):
                gone.append(s)  # nothing at all happens in the picture there
        if gone:
            (bad if len(gone) > 2 and len(gone) >= .25 * hard else info).append(f'no cut to be seen where one was planned, at {[round(s / fps, 2) for s in gone]} s: missing, or two shots that look the same?')
        if shift:
            info.append(f'{len(starts)} cuts; {len(shift)} hard ones can be measured, {sum(abs(q) <= 1 for q in shift)} of them sit where they were planned')
            if len(shift) > 2 and (abs(np.median(shift)) > 1 or sum(abs(q) <= 1 for q in shift) < .6 * len(shift)):
                bad.append(f'the cuts in the film are not where they were planned: {shift} pictures away')
        else:
            info.append(f'{len(starts)} cuts, none of them can be measured in the picture')
        if not e.get('silent'):  # is it the right stretch of the right song?
            x, song = audio(film), audio(e['track']); size = len(x) + len(song)
            c = np.fft.irfft(np.fft.rfft(song, size) * np.conj(np.fft.rfft(x, size)), size)[:len(song)]
            want = int(e['t0'] * SR); here = np.abs(c[max(0, want - 330):want + 331]).max(); best = np.abs(c).max()
            alike = here / (np.linalg.norm(x) * np.linalg.norm(song[want:want + len(x)]) + 1e-9)
            info.append(f'the song in the film: {alike:.2f} of 1 alike')
            if here < .85 * best:
                bad.append(f'the music in the film is {(int(np.abs(c).argmax()) - want) / SR:+.2f} s away from its place')
            elif alike < .25:
                bad.append('the sound of the film is not this song')
        drop = e['music'].get('drop_time')
        if drop is not None and e['t0'] < drop < e['t0'] + i['dur']:
            f = (drop - e['t0']) * fps
            nearest = min(starts, key=lambda s: abs(s - f), default=None); real = found.get(nearest, nearest)
            info.append(f'drop at {f / fps:.2f} s, nearest cut {(real - f) if real is not None else 0:+.1f} pictures away' + ('' if nearest in found else ' in the plan; the picture does not show it, so look'))
            if nearest is None or abs(real - f) > 1.5 or nearest in gone:
                bad.append('no cut on the drop')
            q = int(f); before, after = len([s for s in starts if s < q - 1]) / max(.1, q / fps), len([s for s in starts if s >= q - 1]) / max(.1, i['dur'] - q / fps)
            info.append(f'{before:.1f} cuts a second before the drop, {after:.1f} after')
            if after <= before:
                bad.append('the picture does not get faster at the drop')
        n = int(e['beats_long']); cols = 8; w = 216; h = round(w * i['h'] / i['w'])
        big = list(read_frames(film, 0, i['dur'] + 1, w, h))
        sheet = Image.new('RGB', (cols * w, math.ceil(n / cols) * (h + 18))); pen = ImageDraw.Draw(sheet)
        for k in range(n):
            f = min(len(big) - 1, int((k + .35) * b)); y, xx = k // cols * (h + 18), k % cols * w
            sheet.paste(Image.fromarray(big[f][..., ::-1]), (xx, y + 18)); pen.text((xx + 4, y + 3), f'beat {k}  {f / fps:.2f}s', fill=(255, 230, 90))
        p = Path(film).with_suffix('.sheet.jpg'); sheet.save(p, quality=84); info.append(f'one picture a beat: {p}')
    return bad, info


def test():
    with tempfile.TemporaryDirectory() as td:
        td = Path(td); fails = []

        def ok(name, cond, note=''):
            print(('ok   ' if cond else 'FAIL ') + name + (f'  {note}' if note else ''))
            if not cond:
                fails.append(name)
        for bpm, build in ((130, 4), (152, 8), (97, 4)):
            t = make_track(td / f'{bpm}.wav', bpm, build, 8); b = find_beats(td / f'{bpm}.wav')
            off = (b['first'] % (60 / bpm)); off = min(off, 60 / bpm - off)
            ok(f'{bpm} bpm: tempo, grid, drop', abs(b['bpm'] - bpm) < .05 and off < .02 and b['drop_time'] is not None and abs(b['drop_time'] - t['drop_time']) < .03,
               f'{b["bpm"]} bpm, grid {off * 1000:.0f} ms off, drop {b["drop_time"]} (true {t["drop_time"]:.3f})')
        # Both explicit-tempo commands should reject bad input before allocation/analysis.
        for mode, tempo in [('track', '0'), ('track', 'nan'), ('track', '-1'), ('beats', '999999')]:
            cmd = [sys.executable, __file__, mode] + ([str(td / '130.wav')] if mode == 'beats' else [])
            cmd += ['--bpm', tempo, '--out', str(td / ('rejected.' + ('json' if mode == 'beats' else 'wav')))]
            r = subprocess.run(cmd, capture_output=True, text=True)
            ok(f'{mode} --bpm {tempo} gives an input error, not a traceback',
               r.returncode != 0 and '--bpm' in r.stderr and 'Traceback' not in r.stderr)
        # the rough cut, which needs no OpenCV: a recording whose middle band gets lighter by the second between a dark and a bright one, so its moment can be read back
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', '320x180', '-r', '30', '-i', '-', '-pix_fmt', 'yuv420p', '-crf', '8', str(td / 'p.mp4')], stdin=subprocess.PIPE)
        rough = np.random.default_rng(1).integers(0, 60, (18, 32)).astype(np.uint8).repeat(10, 0).repeat(10, 1)
        for k in range(360):
            q = np.roll(rough, k * 3, 1) + 40; q[60:80, 120:200] = 30; q[80:100, 120:200] = 30 + k * 200 // 360; q[100:120, 120:200] = 230; p.stdin.write(q.astype(np.uint8).tobytes())
        p.stdin.close(); p.wait(); b = find_beats(td / '130.wav'); (td / 'pb.json').write_text(json.dumps(b))
        cut = dict(size=[270, 480], track='130.wav', beats='pb.json', from_beat=8, beats_long=16, look='night', hits=[dict(at=7.5, do=['black'])], text=[dict(at=0, until=2, text='GO', pos=[.5, .15], tall=1.7)],
                   clips=[dict(src='p.mp4', at=0, land=[5.0, 4], speed='ramp'), *[dict(src='p.mp4', at=8 + k / 2, zoom=[1, 1.2], **{'in': k * 3.0}, **({} if k else {'enter': 'spin'})) for k in range(4)]])
        (td / 'p.json').write_text(json.dumps(cut)); notes = render(td / 'p.json', td / 'plain.mp4', plain=True)[1]; bad, info = check(td / 'plain.mp4', td / 'p.json')[:2]
        pics = list(read_frames(td / 'plain.mp4', 0, 99, 270, 480, None, True)); dark, band, bright = (float(np.median(pics[int(4 * b['beat'] * 30)][y:y + 25, 115:155])) for y in (175, 227, 280)); seen = (band - dark) / (bright - dark) * 12
        ok('rough cut without OpenCV: right moment on the beat, black, passes the check', abs(seen - 5) < .15 and pics[int(7.7 * b['beat'] * 30)].mean() < 3 and not bad, f'recording at {seen:.2f} s, wanted 5.00 ' + '; '.join(bad))
        ok('cuts half a beat apart are not mistaken for each other', any('3 hard ones can be measured, 3 of them' in q for q in info), '; '.join(q for q in info if 'cuts;' in q))
        full = {**cut, 'hits': [], 'clips': [dict(src='p.mp4', at=k * 2 + j / 2, **{'in': (k * 2 + j) % 9}) for k in range(8) for j in range(2)]}
        (td / 'f.json').write_text(json.dumps(full)); render(td / 'f.json', td / 'f.mp4', plain=True); some = {**full, 'clips': [c for c in full['clips'] if not (c['at'] % 2 == 0 and c['at'] >= 6)]}
        (td / 's.json').write_text(json.dumps(some)); render(td / 's.json', td / 's.mp4', plain=True); whole, less = check(td / 'f.mp4', td / 'f.json')[0], check(td / 's.mp4', td / 'f.json')[0]
        ok('cuts that are missing are reported although the next one is there', any('no cut to be seen' in q for q in less) and 'no cut on the drop' in less and not any('no cut' in q or 'planned' in q for q in whole), '; '.join(q for q in less + ['| whole film:'] + whole))
        slow = {**full, 'clips': [{**c, 'at': c['at'] + 5 / (b['beat'] * 30)} if c['at'] == 8 else c for c in full['clips']]}
        (td / 'd.json').write_text(json.dumps(slow)); render(td / 'd.json', td / 'd.mp4', plain=True); one = check(td / 'd.mp4', td / 'f.json')
        ok('one late cut on the drop is caught, although all others sit right', 'no cut on the drop' in one[0] and 'no cut on the drop' not in whole, '; '.join(one[0] + one[1]))
        (td / 'w.json').write_text(json.dumps({**cut, 'text': [dict(at=0, text='GO', style='fdae')]}))
        try:
            load_edit(td / 'w.json'); said = 'nothing'
        except SystemExit as x:
            said = str(x)
        ok('a misspelt text style is refused', 'fdae' in said, said)
        jumps, one = np.zeros(120), np.zeros(120); jumps[60], jumps[68], one[63] = 8, 30, 9
        ok('one change in the picture counts for one cut only', [[cut_near(d, s, [60, 66]) for s in (60, 66)] for d in (jumps, one)] == [[60, 68], [63, None]])
        ok('the rough cut names bars and faded letters as left out', left_out({'clips': [{'place': [.2, .8]}], 'hit_list': [], 'bars': .1, 'text': [{'style': 'fade'}]}) == ['bars', 'place', 'style fade'])
        cut['clips'] = [*cut['clips'][:1], *[dict(src='p.mp4', at=8 + k * 2, **{'in': k * 3.0}) for k in range(4)]]; (td / 'q.json').write_text(json.dumps(cut)); render(td / 'q.json', td / 'q.mp4', plain=True)
        run(['ffmpeg', '-v', 'error', '-y', '-i', str(td / 'q.mp4'), '-vf', 'tpad=start=8:start_mode=clone', '-t', '7.37', str(td / 'qlate.mp4')])
        ok('a rough cut that runs late is caught', any('planned' in q for q in check(td / 'qlate.mp4', td / 'q.json')[0]))
        ok('it says what it leaves out', any('enter, look, style slam, tall' in q for q in notes))
        if not have_cv2():
            print(f'{len(fails)} FAILED' if fails else 'music, check and rough cut ok. NOT TESTED: shots, moves, looks and real renders, because OpenCV (opencv-python-headless) is missing'); return 1 if fails else 2
        import cv2
        # a recording whose picture number can be read back from its brightness blocks
        w, h, fps = 640, 360, 60
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', f'{w}x{h}', '-r', str(fps), '-i', '-', '-pix_fmt', 'yuv420p', '-crf', '8', str(td / 'a.mp4')], stdin=subprocess.PIPE)
        base = cv2.GaussianBlur(np.random.default_rng(1).integers(0, 255, (h, w)).astype(np.uint8), (0, 0), 6)
        base = cv2.normalize(base, None, 30, 220, cv2.NORM_MINMAX)
        for k in range(fps * 12):
            f = np.roll(base, k * 2, 1).copy(); f[120:240, 200:440] = 30 + (k * 200 // (fps * 12))
            p.stdin.write(f.tobytes())
        p.stdin.close(); p.wait()
        (td / 'beats.json').write_text(json.dumps(find_beats(td / '130.wav')), encoding='utf-8-sig')
        edit = dict(size=[270, 480], fps=30, track='130.wav', beats='beats.json', from_beat=8, look={}, shutter=.5, clips=[
            dict(src='a.mp4', at=0, land=[5.0, 4], speed='ramp', leave='whip-left'), dict(src='a.mp4', at=8, **{'in': 2.0}, speed=.4, enter='whip-left'),
            *[dict(src='a.mp4', at=8 + k, **{'in': 1.0 * k}, speed=2, enter=m) for k, m in ((1, 'zoom-in'), (2, 'spin'), (3, None))]], beats_long=16,
            hits=[dict(at=8, do=['flash', 'shake', 'punch'])], sounds=[dict(kind='impact', at=8)])
        (td / 'edit.json').write_text(json.dumps(edit))
        e, notes, made = render(td / 'edit.json', td / 'out.mp4')
        ok('five clips made', made == 5)
        tags = run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=color_space,color_transfer,color_primaries', '-of', 'csv=p=0', str(td / 'out.mp4')]).stdout.decode()
        ok('colours are labelled, all three', tags.count('bt709') == 3, tags)
        bad, info = check(td / 'out.mp4', td / 'edit.json'); print('     ' + '\n     '.join(info)); ok('the film passes its own check', not bad, '; '.join(bad))
        pics = list(read_frames(td / 'out.mp4', 0, 99, 270, 480, None, True))
        f = int(4 * e['music']['beat'] * 30); seen = (np.median(pics[f][200:280, 100:170]) - 30) / 200 * 12
        ok('the chosen moment lands on its beat', abs(seen - 5.0) < .12, f'recording at {seen:.2f} s, wanted 5.00')
        # Both render sizes are legitimate; the right number of pictures alone does not prove geometry or pace.
        render(td / 'edit.json', td / 'draft.mp4', draft=True)
        draft_bad, draft_info = check(td / 'draft.mp4', td / 'edit.json')
        ok('a true one-third draft passes and is labelled as a draft',
           not draft_bad and any('one-third draft' in msg for msg in draft_info), '; '.join(draft_bad))
        run(['ffmpeg', '-v', 'error', '-y', '-i', str(td / 'out.mp4'), '-vf', 'scale=480:270,setsar=1',
             '-c:a', 'copy', str(td / 'wrong-size.mp4')])
        wrong_size = check(td / 'wrong-size.mp4', td / 'edit.json')[0]
        ok('a flattened landscape file with the right picture count is refused', any('size 480x270' in msg for msg in wrong_size))
        run(['ffmpeg', '-v', 'error', '-y', '-i', str(td / 'out.mp4'), '-vf', 'setpts=1.25*PTS', '-r', '24',
             '-af', 'atempo=0.8', str(td / 'wrong-rate.mp4')])
        wrong_rate = check(td / 'wrong-rate.mp4', td / 'edit.json')[0]
        ok('wrong delivery frame rate and duration are reported', any('frame rate' in msg for msg in wrong_rate)
           and any('picture duration' in msg for msg in wrong_rate))
        # Common first edits: fail before the encoder, with a field name, not a Python traceback.
        cases = [('no shots', {'clips': []}, 'non-empty'), ('quoted fps', {'fps': '30'}, 'fps'),
                 ('one size number', {'size': [270]}, 'size'), ('negative shutter', {'shutter': -.1}, 'shutter'),
                 ('misspelt look setting', {'look': {'base': 'mono', 'saturaton': .8}}, 'saturaton'),
                 ('two cuts in one output frame', {'clips': [dict(src='a.mp4', at=0, land=[1, 0]),
                                                             dict(src='a.mp4', at=.01)]}, 'one output frame')]
        for label, overrides, message in cases:
            path = td / 'invalid.json'; path.write_text(json.dumps({**edit, **overrides}))
            try:
                load_edit(path); ok(label + ' refused before render', False)
            except SystemExit as err:
                ok(label + ' refused before render', message in str(err))
        pin = dict(edit, size=[96, 144], beats_long=2, shutter=0, hits=[], sounds=[],
                   clips=[dict(src='a.mp4', at=0, speed=.5, enter='whip-up')])
        (td / 'pin.json').write_text(json.dumps(pin)); pin_e, _, _ = render(td / 'pin.json', td / 'pin.mp4')
        count = sum(1 for _ in read_frames(td / 'pin.mp4', 0, 3, 96, 144))
        ok('zero shutter makes a full real render with a move and slow motion', count == pin_e['frames'])
        # Inspect actual decoded frames. A clean override cannot inherit night grain or tint.
        styles = {}
        for name, film_look, clip_look in (('clean', 'clean', {}), ('night', 'night', {}), ('hot', 'hot', {}),
                                           ('mono', 'mono', {}), ('override', 'night', 'clean'),
                                           ('partial', 'night', {'grain': 0}), ('named', 'night', {'base': 'clean'})):
            z = dict(pin, shutter=.5, beats_long=1, look=film_look,
                     clips=[dict(src='a.mp4', at=0, **{'in': 2}, look=clip_look)])
            (td / 'styles.json').write_text(json.dumps(z)); style_file = td / ('style-' + name + '.mp4')
            render(td / 'styles.json', style_file, jobs=1)
            styles[name] = np.stack(list(read_frames(style_file, 0, 1, 96, 144)))
        ok('four preset looks visibly differ on real encodes', len({styles[k].tobytes() for k in ('clean','night','hot','mono')}) == 4)
        ok('a named clean clip replaces night; unnamed grain adjustment retains the rest',
           np.array_equal(styles['override'], styles['clean']) and np.array_equal(styles['named'], styles['clean'])
           and not np.array_equal(styles['partial'], styles['night']) and not np.array_equal(styles['partial'], styles['clean']))
        edit['clips'][4]['speed'] = 1; (td / 'edit.json').write_text(json.dumps(edit))
        ok('a change renders only its own clip', render(td / 'edit.json', td / 'out.mp4')[2] == 1)
        edit['clips'][4]['in'] = 11.9; (td / 'edit.json').write_text(json.dumps(edit))
        try:
            load_edit(td / 'edit.json'); ok('a recording that is too short is refused', False)
        except SystemExit as x:
            ok('a recording that is too short is refused', 'needs' in str(x))
        edit['clips'][4]['in'] = 3.0
        for name, change, word in (('a misspelt word', dict(sped=2), 'sped'), ('a landing outside its clip', dict(land=[5.0, 1]), 'outside'), ('a zoom below 1', dict(zoom=.8), 'zoom'), ('a speed of 0', dict(speed=0), 'speed')):
            bent = json.loads(json.dumps(edit)); bent['clips'][4].update(change); (td / 'bent.json').write_text(json.dumps(bent))
            try:
                load_edit(td / 'bent.json'); ok(name + ' is refused', False)
            except SystemExit as x:
                ok(name + ' is refused', word in str(x))
        (td / 'edit.json').write_text(json.dumps(edit)); render(td / 'edit.json', td / 'out.mp4')
        try:
            render(td / 'edit.json', td / 'a.mp4'); ok('a recording is never written over', False)
        except SystemExit:
            ok('a recording is never written over', True)
        run(['ffmpeg', '-v', 'error', '-y', '-i', str(td / 'out.mp4'), '-vf', 'tpad=start=8:start_mode=clone', '-af', 'adelay=0', '-t', '7.37', str(td / 'late.mp4')])
        run(['ffmpeg', '-v', 'error', '-y', '-i', str(td / 'out.mp4'), '-af', 'adelay=250:all=1', '-c:v', 'copy', '-t', '7.37', str(td / 'deaf.mp4')])
        ok('a picture that runs late is caught', any('planned' in q for q in check(td / 'late.mp4', td / 'edit.json')[0]))
        ok('music that runs late is caught', any('away from its place' in q for q in check(td / 'deaf.mp4', td / 'edit.json')[0]))
        run(['ffmpeg', '-v', 'error', '-y', '-i', str(td / 'a.mp4'), '-vf', "select='if(lt(t,6),not(mod(n,4)),1)'", '-fps_mode', 'vfr', '-crf', '8', str(td / 'uneven.mp4')])
        two = dict(edit, clips=[dict(src='uneven.mp4', at=0, land=[8.0, 4])], beats_long=8, hits=[], sounds=[]); (td / 'two.json').write_text(json.dumps(two))
        render(td / 'two.json', td / 'two.mp4'); pics = list(read_frames(td / 'two.mp4', 0, 99, 270, 480, None, True))
        seen = (np.median(pics[f][200:280, 100:170]) - 30) / 200 * 12
        ok('the same with an uneven recording', abs(seen - 8.0) < .12, f'recording at {seen:.2f} s, wanted 8.00')
        ones = dict(edit, clips=[dict(src='a.mp4', at=0, **{'in': 6.0}, poster=dict(keep='light', color='#c01010'))], beats_long=4, hits=[], sounds=[],
                    text=[dict(at=0, text='MM', size='fit', color='#00ff00', behind=True, pos=[.5, .15])]); (td / 'poster.json').write_text(json.dumps(ones))
        render(td / 'poster.json', td / 'poster.mp4'); pics = [q.astype(int) for q in read_frames(td / 'poster.mp4', 0, 99, 270, 480)]; pic = pics[20]
        red, green, grey = ((np.abs(pic - q).max(2) < 45).mean() for q in ((16, 16, 192), (0, 255, 0), pic.mean(2, keepdims=True)))
        ok('poster: flat colour, lettering behind, subject in front', min(red, green, grey) > .03, f'{red:.2f} colour, {green:.2f} lettering, {grey:.2f} subject')
        edge = (np.abs(pics[0][:, [0, 1, -2, -1]] - (0, 255, 0)).max(2) < 90).mean()
        ok('wide lettering is whole from its first picture', edge == 0, f'{edge:.3f} of the edge is lettering')
        yy, xx = np.mgrid[0:480, 0:270]; sky = np.stack([200 + yy / 12, 150 + yy / 8, 90 + xx / 9], 2).astype(np.uint8)
        sky[200:300, 60:120] = 20; sky[200:300, 120:180] = 250; m = subject(sky, 'any')[0][..., 0]
        ok('dark and white parts are both kept in front of a plain sky', m[205:295, 65:175].min() > .9 and np.delete(m, slice(50, 190), 1).max() < .1)
        side = dict(edit, clips=[dict(src='a.mp4', at=0, turn=90, **{'in': 6.0})], beats_long=2, hits=[], sounds=[]); (td / 'side.json').write_text(json.dumps(side))
        render(td / 'side.json', td / 'side.mp4'); got = next(read_frames(td / 'side.mp4', 0, 1, 270, 480)); want = next(read_frames(td / 'a.mp4', 6.0, 1, 640, 360, guess709=True))
        far = np.abs(got.astype(int) - cv2.resize(cv2.rotate(want, cv2.ROTATE_90_CLOCKWISE), (270, 480), interpolation=cv2.INTER_AREA)).mean()
        ok('a turned picture fills the frame, clockwise', far < 9, f'{far:.1f} of 255 away')
        # a rough grey field with a bar that runs 24 points a picture: at three times the speed its trail must be even, not two bars
        rough = cv2.resize(np.random.default_rng(3).integers(60, 110, (60, 34, 1), np.uint8).repeat(3, 2), (270, 480), interpolation=cv2.INTER_CUBIC)
        enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '270x480', '-r', '30', '-i', '-', '-crf', '4', '-pix_fmt', 'yuv420p', str(td / 'bar.mp4')], stdin=subprocess.PIPE)
        for f in range(150):
            pic = np.roll(rough, f * 12, 1); x = f * 12 % 270; pic[:, x:x + 40] = 235; enc.stdin.write(pic.tobytes())
        enc.stdin.close(); enc.wait()
        fast = dict(edit, clips=[dict(src='bar.mp4', at=0, speed=3, **{'in': .5})], beats_long=2, hits=[], sounds=[]); (td / 'fast.json').write_text(json.dumps(fast))
        render(td / 'fast.json', td / 'fast.mp4'); steps = []
        for pic in list(read_frames(td / 'fast.mp4', 0, 99, 270, 480))[3:20]:
            row = pic[100:380].mean((0, 2)); k = int(row.argmax())
            if 60 < k < 200:
                steps.append(np.abs(np.diff(row[k - 60:k + 60])).max())
        ok('a fast recording leaves an even trail, not double pictures', np.median(steps) < 28, f'largest step {np.median(steps):.0f} of 150')
        quiet = dict(two, silent=True); (td / 'quiet.json').write_text(json.dumps(quiet))
        render(td / 'quiet.json', td / 'quiet.mp4'); ok('a film without the song', not check(td / 'quiet.mp4', td / 'quiet.json')[0] and np.abs(audio(td / 'quiet.mp4')).max() < .001)
        r = shots([td / 'a.mp4'], td / 'shots'); ok('shot list with movement', len(r) >= 1 and r[0]['move_x'] > 5, f'{len(r)} parts, first moves {r[0]["move_x"]} %/s')
        print('all checks ok' if not fails else f'{len(fails)} FAILED'); return 1 if fails else 0


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = a.add_subparsers(dest='cmd', required=True)
    p = s.add_parser('track'); p.add_argument('--out', required=True); p.add_argument('--bpm', type=float, default=130); p.add_argument('--build', type=int, default=8); p.add_argument('--drop', type=int, default=16); p.add_argument('--seed', type=int, default=1)
    p = s.add_parser('beats'); p.add_argument('song'); p.add_argument('--out', required=True); p.add_argument('--bpm', type=float)
    p = s.add_parser('shots'); p.add_argument('films', nargs='+'); p.add_argument('--out', required=True)
    p = s.add_parser('render'); p.add_argument('edit'); p.add_argument('--out', required=True); p.add_argument('--draft', action='store_true'); p.add_argument('--jobs', type=int); p.add_argument('--plain', action='store_true')
    p = s.add_parser('check'); p.add_argument('film'); p.add_argument('--edit')
    s.add_parser('test')
    o = a.parse_args()
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(errors='replace')
    for tool in ('ffmpeg', 'ffprobe'):
        if not shutil.which(tool):
            raise SystemExit(f'{tool} is not installed or not on PATH')
    if (o.cmd == 'shots' or o.cmd == 'render' and not o.plain) and not have_cv2():
        raise SystemExit(f'{o.cmd} needs OpenCV (opencv-python-headless), which this Python does not have. Ask before installing it. Without it: track, beats, check, and render --plain for a rough cut')
    if o.cmd == 'track':
        if o.build < 2 or o.drop < 1:
            raise SystemExit('the build-up needs 2 bars or more, the drop 1')
        t = make_track(o.out, o.bpm, o.build, o.drop, o.seed); print(f'{o.out}: {o.bpm} bpm, drop at {t["drop_time"]:.2f} s')
    elif o.cmd == 'beats':
        if Path(o.out).resolve() == Path(o.song).resolve() or Path(o.out).suffix != '.json':
            raise SystemExit('--out has to be a .json file')
        b = find_beats(o.song, o.bpm); Path(o.out).write_text(json.dumps(b, indent=1))
        print(f'{b["bpm"]} bpm (or {b["also_possible_bpm"]}), first beat {b["first"]} s, drop at beat {b["drop_beat"]} = {b["drop_time"]} s, {len(b["kick"])} kicks, {len(b["clap"])} claps')
        if b['drop_beat'] is None:
            print('no clear drop found: choose the beat by ear and use from_beat')
    elif o.cmd == 'shots':
        r = shots(o.films, o.out); print(f'{len(r)} shots: {o.out}/shots.json and sheet-*.jpg')
    elif o.cmd == 'render':
        e, notes, n = render(o.edit, o.out, o.draft, o.jobs, o.plain)
        print(f'{o.out}: {e["frames"] / e["fps"]:.2f} s, {n} of {len(e["clips"])} clips made again' + ''.join('\nlook: ' + x for x in notes))
    elif o.cmd == 'check':
        bad, info = check(o.film, o.edit); print('\n'.join(info + ['FAIL ' + x for x in bad] or ['ok'])); return 1 if bad else 0
    elif o.cmd == 'test':
        return test()


if __name__ == '__main__':
    sys.exit(main() or 0)
