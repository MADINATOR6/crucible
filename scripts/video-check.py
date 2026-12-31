"""Measures what an AI cannot see or hear in a video. Needs Python, numpy, ffmpeg and ffprobe. For every AI, any shape, any length.
   python scripts/video-check.py --raw clip.mp4          a recording, before the edit: HDR, uneven frame rate, light, noise, hum, clipping
   python scripts/video-check.py --ready clip.mp4 out.mp4   a clean working copy: HDR to normal colours, even frame rate, 48 kHz stereo
   python scripts/video-check.py --voice clip.mp4 out.mp4   takes hum and hiss out of a voice, only as far as they are there
   python scripts/video-check.py --finish film.mp4 out.mp4  the file to post: loudness (--lufs -14), peaks, colour tags, quick start
         --size 1080x1920 fills an upright frame, what is too wide is cut off
   python scripts/video-check.py shot.mp4 out.mp4 --match master.mp4   gives a shot the light and colour of the best one; --box, --box2 x,y,width,height: the parts that are alike
   python scripts/video-check.py shot.mp4 --spot 300,200,40,40 --at 2   red, green, blue of one grey thing, to match shots
   python scripts/video-check.py film.mp4                the finished film: export, colour tags, light and colour at every cut, flashes, sound
   python scripts/video-check.py film.mp4 --joins j.jpg  also a sheet with the picture before and after every cut, side by side: look at it
   python scripts/video-check.py film.mp4 --speech voice.wav --bed bed.wav   also: is the voice 12 dB above everything else (bed)? Both as they went into the film
   python scripts/video-check.py film.mp4 --table        light and colour of every shot
   python scripts/video-check.py --test                  proves it on this machine
FIX = repair it. LOOK = open the film there and decide; a night scene is meant to be dark. Exit 1 when there is a FIX.
It measures; it cannot tell a good film from a dull one. Upright shorts of ours also go through .claude/skills/shorts/check.py.
What to do about each line: Reference/Video quality.md."""
import argparse, json, os, re, subprocess, sys, tempfile
import numpy as np
R = 16000          # sound is measured at this rate
MOST = 1200        # seconds of sound that are measured: ponytail: it is held in memory, read it in pieces if longer films need all of it
START = 'aresample=async=1:first_pts=0'      # a sound track that begins later than the picture keeps its place
HDR = {'smpte2084': 'HDR10 (PQ)', 'arib-std-b67': 'HLG'}


def run(*a, **k):
    r = subprocess.run(a, capture_output=True, **k)
    if r.returncode: sys.exit(f'{a[0]} failed: ' + r.stderr.decode(errors='replace')[-400:])
    return r


def rate(s):
    a, b = (s or '0/1').split('/'); return float(a) / float(b) if float(b) else 0.


def probe(path, sound_only=False):
    if not os.path.isfile(path): sys.exit('no such file: ' + path)
    d = json.loads(run('ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', path).stdout)
    pic = [s for s in d['streams'] if s['codec_type'] == 'video' and not s.get('disposition', {}).get('attached_pic')]
    if not pic and not sound_only: sys.exit('no picture in ' + path)
    return pic[0] if pic else None, [s for s in d['streams'] if s['codec_type'] == 'audio'], d['format']


USUAL = {24: '24', 24000 / 1001: '24000/1001', 25: '25', 30: '30', 30000 / 1001: '30000/1001', 50: '50', 60: '60', 60000 / 1001: '60000/1001', 120: '120', 240: '240'}


def pace(path, pic):
    """(pictures a second as ffmpeg wants it, are the gaps between them uneven), from the times of the pictures: the two rates in the file's head can both be guesses"""
    t = np.sort([float(x) for x in re.findall(rb'^(-?[\d.]+)', run('ffprobe', '-v', 'error', '-select_streams', str(pic['index']), '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', '-i', path).stdout, re.M)])
    if len(t) < 3: return pic.get('r_frame_rate') or '30', False
    gap = np.diff(t); most = float(np.median(gap)); r = 1 / max(most, 1e-4) if most > 0 else 30.
    near = min(USUAL, key=lambda x: abs(x - r)); mean = (len(t) - 1) / (t[-1] - t[0]); near = min(USUAL, key=lambda x: abs(x - mean)) if abs(mean - r) / r < .02 else near
    return USUAL[near] if abs(near - r) / r < .06 else f'{mean:.3f}', bool((np.abs(gap - most) > .3 * most).mean() > .01 or (np.abs(gap - most) > max(.1 * most, .0015)).mean() > .1)      # .0015: some files count in thousandths


def pictures(path, pic):
    """light and colour of every picture, small: rows of [second, y10, y average, y90, u, v, saturation, cut score, difference to the picture before]"""
    keys = ['YLOW', 'YAVG', 'YHIGH', 'UAVG', 'VAVG', 'SATAVG']
    # full range and 10 bit recordings are brought to the same scale first (16 to 235)
    t = run('ffmpeg', '-v', 'error', '-threads', '2', '-i', path, '-map', f"0:{pic['index']}", '-an', '-vf',
            'scale=320:-2:out_range=tv,format=yuv420p,signalstats,scdet=threshold=100,metadata=print:file=-', '-fps_mode', 'passthrough', '-f', 'null', '-').stdout.decode(errors='replace')
    rows = []
    for part in t.split('frame:')[1:]:
        g = dict(re.findall(r'lavfi\.(?:signalstats\.|scd\.)(\w+)=(-?[\d.]+)', part)); s = re.search(r'pts_time:(-?[\d.]+)', part)
        if s and 'YAVG' in g: rows.append([float(s[1])] + [float(g[k]) for k in keys] + [float(g.get('score', 0)), float(g.get('mafd', 0))])
    return np.array(rows)


def shots(p, least=10.):
    """[first, last + 1) of every shot; a cut is a picture that differs far more than those around it"""
    s = p[:, 7]; cuts = [i for i in range(1, len(p)) if s[i] >= least and s[i] >= 3 * np.median(s[max(1, i - 6):i + 7]) and s[i] == s[max(1, i - 3):i + 4].max()]
    e = [0] + cuts + [len(p)]; return [(a, b) for a, b in zip(e, e[1:]) if b > a]


def doubled(p, cuts):
    """24 pictures blown up to 30: every fifth is the one before it again. 0, or how often"""
    n, gaps = 0, []
    for a, b in cuts:
        s = p[a + 1:b, 8]
        if len(s) < 15 or np.percentile(s, 70) < .3: continue                                         # nothing moves here
        near = np.array([np.percentile(s[max(0, i - 5):i + 6], 70) for i in range(len(s))]); n += len(s); gaps += list(np.diff(np.flatnonzero(s < .3 * near)))
    # only a steady rhythm counts: taking out every fifth picture of anything else would lose real ones
    if len(gaps) < 4: return 0
    most = int(np.bincount(gaps).argmax()); return most if 3 <= most <= 12 and gaps.count(most) >= .6 * len(gaps) and len(gaps) * most > .5 * n else 0


def flashes(p, least=10.):
    """one to three pictures that do not belong: a hard change in and another one out, with calm before and after"""
    s = p[:, 7]; hard = [i for i in range(2, len(p) - 1) if s[i] >= least and s[i] >= 3 * np.median(s[max(1, i - 8):i + 9])]
    return [i for i, k in zip(hard, hard[1:]) if k - i <= 3]


# idea: Bloodshot qa.md, MIT, (c) 2026 Anomaly, github.com/anomalyco/bloodshot
def strobe(path, pic, p):
    """the count of WCAG 2.2, success criterion 2.3.1 (w3.org/TR/WCAG22, "general flash and red flash thresholds"): a flash is two opposing changes of 10 % of full light, the darker side
    below 0.80, or in and out of a saturated red; it counts where more than a quarter of a 341 x 256 window of a 1024 x 768 screen flashes. For general and red: [(second, flashes in the second before it)]"""
    # ponytail: fields of 0.1 degree, the size below which WCAG excepts a pattern; one between 0.1 and 0.2 degree can come out weaker than it is. Not a certified test for photosensitive viewers.
    w, h, window, patch = 300, 225, (75, 100), (20, 20); size = w * h * 3; job = subprocess.Popen(['ffmpeg', '-v', 'error', '-threads', '4', '-i', path, '-map', f"0:{pic['index']}", '-an', '-vf',
        f'scale={w}:{h}:force_original_aspect_ratio=decrease:flags=area,format=rgb24,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2', '-fps_mode', 'passthrough', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE)
    to_light = np.arange(256) / 255; to_light = np.where(to_light <= .04045, to_light / 12.92, ((to_light + .055) / 1.055) ** 2.4).astype(np.float32); share = np.array([.2126, .7152, .0722], np.float32)
    to_uv = np.array([[4 * .4124, 9 * .2126, .4124 + 15 * .2126 + 3 * .0193], [4 * .3576, 9 * .7152, .3576 + 15 * .7152 + 3 * .1192], [4 * .1805, 9 * .0722, .1805 + 15 * .0722 + 3 * .9505]], np.float32)      # u', v' of CIE 1976
    def boxes(m, a, b):                                            # the sum in every window of a x b fields
        s = np.zeros((m.shape[0] + 1, m.shape[1] + 1), np.int32); np.cumsum(np.cumsum(m, 0, np.int32), 1, out=s[1:, 1:]); return s[a:, b:] - s[:-a, b:] - s[a:, :-b] + s[:-a, :-b]
    def together(m, part, a, b):                                   # the fields of all windows in which more than this part changes
        hit = boxes(m, a, b) > part * a * b
        return boxes(np.pad(hit, ((a - 1,) * 2, (b - 1,) * 2)), a, b) > 0 if hit.any() else None
    far2 = lambda a, b: ((a - b) ** 2).sum(-1); pure = np.array([.4507, .5229], np.float32); white = np.array([.1978, .4683], np.float32)
    way = np.zeros((h, w), np.int8); high = low = red = far = None; out = [], []; kept = [[[], np.zeros((h, w), np.int16), np.zeros((h, w), np.int16)] for _ in out]         # way: the last change went up (1) or down (-1)
    for t in p[:, 0]:
        raw = job.stdout.read(size)
        if len(raw) < size: break
        c = to_light[np.frombuffer(raw, np.uint8).reshape(h, w, 3)]; light = c @ share
        if high is None: high, low = light, light
        high, low = np.maximum(high, light), np.minimum(low, light)
        fell = (way >= 0) & (high - light >= .1) & (light < .8); rose = (way <= 0) & (light - low >= .1) & (low < .8) & ~fell
        new = fell | rose; way = np.where(fell, -1, np.where(rose, 1, way)).astype(np.int8); high, low = np.where(new, light, high), np.where(new, light, low)
        dark = c.max(-1) < .0025; full = (c[..., 0] >= .8 * c.sum(-1)) & ~dark; uv = c @ to_uv; uv = np.where(dark[..., None], white, uv[..., :2] / np.maximum(uv[..., 2:], 1e-6))      # dark: under 8 of 255, black has no colour of its own and counts as grey
        if red is None: red, far = full, uv
        turn = (red != full) & (far2(uv, far) > .04)                # far: while red the last red, otherwise the colour farthest from red since then
        keep = np.where(red, full, far2(uv, pure) > far2(far, pure)) | turn; red = red ^ turn; far = np.where(keep[..., None], uv, far)
        for one, now, got in zip(kept, (rose.astype(np.int8) - fell, np.where(turn, np.where(red, 1, -1), 0).astype(np.int8)), out):
            old, up, down = one; old.append([t, now, np.zeros((h, w), bool)])
            while t - old[0][0] > 1.0001: _, x, good = old.pop(0); up -= good & (x > 0); down -= good & (x < 0)
            if now.any():
                # what counts is fields that change together, whichever way each of them goes: over a quarter of a window or a whole patch at once, or a soft flash all one way within a tenth of a second
                last = [q for q in old if t - q[0] < .099]; soft = sum(q[1] for q in last)
                for m, d, whole, those in ((now != 0, 0, .6, old[-1:]), (soft, 1, .75, last), (-soft, -1, .75, last)):
                    for near in (together(m, .25, *window), together(m, whole, *patch)):
                        for q in those if near is not None else ():
                            more = near & ~q[2] & (q[1] == d if d else q[1] != 0); q[2] |= more; up += more & (q[1] > 0); down += more & (q[1] < 0)
            n = np.minimum(up, down); k = int(n.max())
            while k and boxes(n >= k, *window).max() <= .25 * window[0] * window[1]: k -= 1          # the highest count that fills more than a quarter of one window
            got.append((t, k))
    job.stdout.close(); job.wait()
    if len(out[0]) < .9 * len(p): sys.exit(f'flashes: only {len(out[0])} of {len(p)} pictures could be read')
    return out


def sound(path):
    a = np.frombuffer(run('ffmpeg', '-v', 'error', '-t', str(MOST), '-i', path, '-map', '0:a:0', '-af', START + ',aformat=channel_layouts=stereo', '-ar', str(R), '-f', 'f32le', '-').stdout, np.float32).reshape(-1, 2)
    t = run('ffmpeg', '-hide_banner', '-nostats', '-i', path, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-').stderr.decode(errors='replace').split('Summary:')[-1]
    loud, peak = [float(m[1]) if (m := re.search(x + r':\s+(-?[\d.]+|-inf)', t)) else float('-inf') for x in ('I', 'Peak')]
    return a, loud, peak


def dbs(x): return 20 * np.log10(np.asarray(x) + 1e-7)


def hum(quiet):
    """how far 50 or 60 Hz and its multiples stand above their neighbours, in dB, in the quiet parts"""
    n = R                                                          # one second: one value for each Hz
    if len(quiet) < n: return 0., 0
    s = np.mean([np.abs(np.fft.rfft(quiet[i:i + n] * np.hanning(n))) for i in range(0, len(quiet) - n + 1, n // 2)], axis=0); best = (0., 0)
    for base in (50, 60):
        up = [dbs(s[f - 1:f + 2].max()) - dbs(np.median(np.r_[s[f - 12:f - 4], s[f + 5:f + 13]])) for f in (base, 2 * base, 3 * base, 4 * base)]
        best = max(best, (float(np.sort(up)[-2]), base))           # two of the four must stand out, one alone may be a tone of the voice
    return best


def measure(path, raw=False, table=False, joins=None):
    out = []; fix = lambda x: out.append(('FIX', x)); look = lambda x: out.append(('LOOK', x))
    pic, snd, box = probe(path, raw)
    if not pic: print(path + ': sound without a picture'); return hear(path, snd, raw, None, None, out, fix, look)
    long = float(box.get('duration') or pic.get('duration') or 0); avg = rate(pic.get('avg_frame_rate'))
    print(f"{path}: {pic['width']}x{pic['height']}, {long:.1f} s, {avg:.2f} pictures a second, {pic['codec_name']} {pic.get('pix_fmt')}, {int(box.get('bit_rate') or 0) / 1e6:.1f} Mbit/s")

    # ---- the file
    trc = pic.get('color_transfer', 'unknown'); dolby = any('DOVI' in str(s.get('side_data_type')) for s in pic.get('side_data_list', []))
    if trc in HDR: fix(f"the picture is {HDR[trc]}{' with Dolby Vision' if dolby else ''}: turn it into normal video first, or it looks pale")
    even, uneven = pace(path, pic)
    if uneven: (look if raw else fix)(f'uneven frame rate (about {even}, some gaps are longer): make it even before the first cut')
    if trc not in HDR and (dolby or pic.get('color_primaries') == 'bt2020'): look('wide colours or Dolby Vision without the usual HDR label: export this clip on the phone as normal video')
    if raw:
        turn = next((s['rotation'] for s in pic.get('side_data_list', []) if s.get('rotation')), 0)
        if turn: look(f'the phone was turned ({turn} degrees): check that your tool turns it')
    else:
        if trc not in HDR and [pic.get(k, 'unknown') for k in ('color_space', 'color_transfer', 'color_primaries')] != ['bt709'] * 3: fix('colour tags are not bt709: ' + ', '.join(pic.get(k, 'none') for k in ('color_space', 'color_transfer', 'color_primaries')))
        if pic.get('color_range') == 'pc': fix('full range picture: some players crush the dark parts')
        if pic['height'] > pic['width'] > 1080: look('larger than 1080x1920: Shorts wants that at most, use --finish --size 1080x1920')
        if pic.get('pix_fmt') not in ('yuv420p', 'yuvj420p'): fix(f"pixel format {pic.get('pix_fmt')}: phones want yuv420p")
        with open(path, 'rb') as f:                               # the index must come before the picture, or a page waits for the whole file
            at, order = 0, []
            while at < os.path.getsize(path) and len(order) < 12:
                f.seek(at); h = f.read(16); n = int.from_bytes(h[:4], 'big'); order.append(h[4:8]); n = int.from_bytes(h[8:16], 'big') if n == 1 else n
                if n < 8: break
                at += n
        if b'moov' in order and b'mdat' in order and order.index(b'moov') > order.index(b'mdat'): look('no faststart: a web page has to load the whole film before it plays')

    # ---- the picture
    p = pictures(path, pic)
    if len(p) < 2: sys.exit('no pictures could be read')
    cuts = shots(p); mid = [np.median(p[a:b], axis=0) for a, b in cuts]; name = lambda i: f'{p[cuts[i][0], 0]:.1f} s'
    if table:
        print('shot  from     to       dark  light  bright  blue   red    colour')
        for i, ((a, b), m) in enumerate(zip(cuts, mid), 1): print(f'{i:4d}  {p[a, 0]:7.2f}  {p[b - 1, 0]:7.2f}  {m[1]:4.0f}  {m[2]:5.0f}  {m[3]:6.0f}  {m[4] - 128:+5.1f}  {m[5] - 128:+5.1f}  {m[6]:5.1f}')
    group = lambda what, ids: ids and look(f"{what}: shot at {', '.join(name(i) for i in ids[:8])}{' and more' if len(ids) > 8 else ''}")
    group('dark for a phone in daylight', [i for i, m in enumerate(mid) if m[2] < 45])
    group('very bright, light parts may be burnt out', [i for i, m in enumerate(mid) if m[3] > 232 and m[2] > 170])
    group('flat, no real black and no real white', [i for i, m in enumerate(mid) if m[3] - m[1] < 45 and 45 <= m[2] <= 200])
    group('the whole picture leans to one colour', [i for i, m in enumerate(mid) if max(abs(m[4] - 128), abs(m[5] - 128)) > 14])
    jump = []
    for i in range(1, len(cuts)):
        a, b = mid[i - 1], mid[i]; light, tint = b[2] - a[2], float(np.hypot(b[4] - a[4], b[5] - a[5]))
        if abs(light) > 25 or tint > 8: jump.append((abs(light) / 25 + tint / 8, i, f"{name(i)} ({'light %+.0f' % light if abs(light) > 25 else ''}{', ' if abs(light) > 25 and tint > 8 else ''}{'colour %.0f' % tint if tint > 8 else ''})"))
    if jump: look(f'{len(jump)} of {len(cuts) - 1} cuts jump in light or colour; if both sides are the same place, match them. The largest: ' + '; '.join(x[2] for x in sorted(jump, reverse=True)[:5]))
    for a, b in cuts:                                              # lamps on 50 Hz: light goes up and down between neighbouring pictures without a trend
        if b - a >= 24:
            y = p[a:b, 2]; d = np.diff(y); back = (d[1:] * d[:-1] < 0).mean()
            if np.median(np.abs(d)) > .8 and back > .6: look(f'the light flickers from {p[a, 0]:.1f} to {p[b - 1, 0]:.1f} s'); break
    twice = doubled(p, cuts)
    if twice: look(f'every {twice}. picture stands still while the rest moves: a slower recording was filled up with doubles, and that stutters (drawn films do it on purpose)')
    short = flashes(p)
    if short and not raw: look('a flash of 1 to 3 pictures, often a cutting mistake: ' + ', '.join(f'{p[i, 0]:.2f}' for i in short[:8]) + ' s')
    for kind, got in zip(('flashes', 'flashes of saturated red'), strobe(path, pic, p) if not raw and trc not in HDR else ()):
        many = [x for x in got if x[1] >= 3]; top = max((x[1] for x in many), default=0); spans = []
        for t, _ in many: spans[-1:] = [(spans[-1][0], t)] if spans and t - spans[-1][1] < 1 else [*spans[-1:], (max(0, t - 1), t)]
        if many: (fix if top > 3 else look)(f"{top} {kind} within one second, or a pattern that moves fast ({'more than 3 can hurt' if top > 3 else '3 are the most allowed for'} photosensitive viewers): " + ', '.join(f'{a:.1f} to {b:.1f}' for a, b in spans[:8]) + ' s')
    if joins: sheet(path, p, cuts, joins)

    return hear(path, snd, raw, p, cuts, out, fix, look)


def hear(path, snd, raw, p, cuts, out, fix, look):
    if not snd: look('no sound track' + (': some apps refuse a film without one' if not raw else '')); return out
    if len(snd) > 1: look(f'{len(snd)} sound tracks: only the first is measured, and --ready, --voice and --finish keep only that one')
    a, loud, peak = sound(path)
    if len(a) < R // 2: look('hardly any sound in the track'); return out
    print(f'loudness {loud:.1f} LUFS, highest peak {peak:.1f} dB' + (f', {len(cuts)} shots' if cuts else '') + (f' (of the sound only the first {MOST // 60} minutes are looked at in detail)' if len(a) >= MOST * R else ''))
    if loud < -60: fix('the sound track is silent'); return out
    ears = dbs(np.sqrt((a ** 2).mean(0)))
    if abs(ears[0] - ears[1]) > 10: fix(f"the sound is only in the {'left' if ears[0] > ears[1] else 'right'} ear")
    one = a.mean(1); h = R // 20; w = one[:len(one) // h * h].reshape(-1, h); lev = dbs(np.sqrt((w ** 2).mean(1)))         # 20 values a second
    flat = np.abs(a).max(1); top = flat.max(); run3 = np.flatnonzero((flat[2:] >= top * .999) & (flat[1:-1] >= top * .999) & (flat[:-2] >= top * .999))
    if top > .5 and len(run3) > len(one) / R: look(f'the loudest parts are cut flat (clipping), first at {run3[0] / R:.1f} s')
    if raw:
        voice, floor, still = room(one)
        print(f'voice about {voice:.0f} dB, room ' + (f'about {floor:.0f} dB' if floor is not None else 'not known: no pause, or the room is as loud as the voice'))
        gap = 99 if floor is None else voice - floor
        if gap < 30: look(f'the room is only {gap:.0f} dB under the voice: noise will be heard, more so after the film is made louder')
        up, base = hum(still)
        if up > 15 and gap < 40: look(f'hum at {base} Hz, {up:.0f} dB above its neighbours')
        if peak > -.3: look(f'recorded too loud, peak {peak:.1f} dB')
    else:
        if int(snd[0].get('sample_rate') or 0) != 48000: fix(f"sound at {snd[0].get('sample_rate')} Hz, wanted 48000")
        if peak > -1: fix(f'peak {peak:.1f} dB, must stay under -1')
        if loud < -20 or loud > -9: look(f'loudness {loud:.1f} LUFS: -14 is usual, unless a song is added in the app')
        gone = [f'{s:.1f}' for (x, _) in cuts[1:] for s in [p[x, 0]] for k in [int(s * 20)] if 6 < k < len(lev) - 6 and lev[k - 1:k + 2].min() < -65 and min(np.median(lev[k - 6:k - 2]), np.median(lev[k + 2:k + 6])) > -55]
        if gone: look('a hole in the sound at the cut: ' + ', '.join(gone[:8]) + ' s')
    return out


# idea: Bloodshot qa.md, MIT, (c) 2026 Anomaly, github.com/anomalyco/bloodshot
def clear(speech, bed, least=12.):
    """is the voice far enough above everything else? Both as they go into the film, from its first second on. Every quarter of a second, in the band that carries speech"""
    h = R // 20; f = np.fft.rfftfreq(h, 1 / R); band = (f >= 300) & (f <= 4000); win = np.hanning(h)[:, None]
    def level(path):                                               # 20 values a second, both ears together
        if not probe(path, True)[1]: sys.exit('no sound track in ' + path)
        a = sound(path)[0]; a = a[:len(a) // h * h].reshape(-1, h, 2)
        return np.concatenate([(np.abs(np.fft.rfft(a[i:i + 1000] * win, axis=1)[:, band]) ** 2).sum((1, 2)) for i in range(0, len(a), 1000)] or [np.zeros(0)]) / h ** 2 + 1e-12
    v, b = level(speech), level(bed); b = np.r_[b, np.full(max(0, len(v) - len(b)), 1e-12)]; low = []
    if not len(v) or v.max() < 1e-8: return [('LOOK', 'the voice file is silent: nothing to compare')]
    on = v > np.percentile(v[v > 1e-8], 95) / 10 ** 2.4             # she speaks: down to 24 dB under her loud words, so that weak little words count too
    for i in range(0, len(v), 2):                                  # the windows overlap, so no word falls between two. Only the pieces with voice in them, or the start and the end of a word would seem too weak
        k = np.flatnonzero(on[i:i + 5]) + i
        if len(k) >= 2 and (d := 10 * np.log10(v[k].mean() / b[k].mean())) < least: low[-1:] = [(low[-1][0], k[-1] + 1, min(low[-1][2], d))] if low and k[0] - low[-1][1] <= 5 else [*low[-1:], (k[0], k[-1] + 1, d)]
    return [('LOOK', f'the voice is less than {least:.0f} dB above the rest: ' + ', '.join(f'{a / 20:.2f} to {z / 20:.2f} s ({d:.0f} dB)' for a, z, d in low[:8]) + (f' and {len(low) - 8} more places' if len(low) > 8 else ''))] if low else []


def sheet(path, p, cuts, to):
    """two pictures a row: the last before the cut, the first after it"""
    ends = [a for a, _ in cuts[1:]]
    if not ends: print('no cut, no sheet'); return
    if len(ends) > 24:                                             # one sheet holds 24 cuts
        for k in range(0, len(ends), 24): sheet(path, p, [(0, 0)] + [(a, a) for a in ends[k:k + 24]], to if k == 0 else f'-{k // 24 + 1}'.join(os.path.splitext(to)))
        return
    want = '+'.join(f'eq(n,{i - 1})+eq(n,{i})' for i in ends); cols = 2 if len(ends) <= 6 else 4 if len(ends) <= 12 else 6
    run('ffmpeg', '-v', 'error', '-y', '-i', path, '-vf', f"select='{want}',scale=300:300:force_original_aspect_ratio=decrease,pad=304:304:(ow-iw)/2:(oh-ih)/2:color=0x303030,tile={cols}x{-(-2 * len(ends) // cols)}", '-fps_mode', 'passthrough', '-frames:v', '1', '-q:v', '3', to)
    print(f'{to}: pairs, left before and right after the cut at ' + ', '.join(f'{p[i, 0]:.1f}' for i in ends) + ' s')


# HDR to normal video. npl=203 is the white of HDR (ITU-R BT.2408), peak = 1000/203; mobius leaves faces alone and bends only the highlights.
TO_SDR = 'zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0:peak={},zscale=t=bt709:m=bt709:r=tv'
TAGS = 'setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709'


def ready(path, to):
    """the recording stays as it is; the copy is what every tool of ours can cut"""
    pic, snd, _ = probe(path); trc = pic.get('color_transfer', 'unknown'); even, uneven = pace(path, pic); vf = []; did = []
    if os.path.exists(to): sys.exit(f'{to} is there already; choose another name')
    if any(s.get('dv_profile') == 5 for s in pic.get('side_data_list', [])): sys.exit('Dolby Vision profile 5 needs its own converter: export this clip on the phone as normal video')
    if trc in HDR:
        # the labels a file leaves out are filled in: HDR of a phone is nearly always BT.2020
        had = lambda k, other: pic.get(k) if pic.get(k) not in (None, 'unknown', 'reserved') else other
        vf += [f"setparams=color_primaries={had('color_primaries', 'bt2020')}:colorspace={had('color_space', 'bt2020nc')}:range=" + ('pc' if pic.get('color_range') == 'pc' else 'tv') + ':color_trc=' + trc, TO_SDR.format('4.93' if trc == 'arib-std-b67' else '10')]; did.append(HDR[trc] + ' to normal colours')
    if uneven: vf.append(f'fps={even}'); did.append(f'even {even} pictures a second')
    else_ = trc not in HDR and (pic.get('color_range') == 'pc' or pic.get('color_space', 'bt709') not in ('bt709', 'unknown'))
    if else_: did.append('colours counted the usual way (BT.709, range 16 to 235)')
    vf += ['scale=trunc(iw*sar/2)*2:trunc(ih/2)*2' + (':out_color_matrix=bt709:out_range=tv' if else_ else ''), 'format=yuv420p', 'setsar=1'] + ([TAGS] if trc in HDR or else_ else [])
    run('ffmpeg', '-v', 'error', '-n', '-i', path, '-map', f"0:{pic['index']}", '-map', '0:a:0?', '-vf', ','.join(vf), '-threads', '2', '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-af', START + ',aresample=48000', '-ac', '2', '-c:a', 'alac', '-movflags', '+faststart', to)       # alac: nothing is lost before the last export
    same_length(path, to); print(f"{to}: {', '.join(did) or 'nothing had to change but the sound format'}")


def same_length(path, to):
    a, b = [float(probe(x, True)[2].get('duration') or 0) for x in (path, to)]                       # ffmpeg can write nothing and still say it went well
    if abs(a - b) > .3: os.replace(to, to + '.broken'); sys.exit(f'the copy came out {b:.1f} s long, the recording is {a:.1f} s: nothing you can use; see {to}.broken')


def room(one, r=R):
    """voice, floor, and the quiet parts; one = sound of one ear at r values a second"""
    h = r // 20; w = one[:len(one) // h * h].reshape(-1, h); lev = dbs(np.sqrt((w ** 2).mean(1))); live = lev[lev > -80]
    voice, floor = (np.percentile(live, 90), np.percentile(live, 5)) if len(live) else (0, -90)
    # a real pause is quiet for a fifth of a second; somebody who never stops talking has none, and then nothing here is the room
    calm = np.r_[False, lev < floor + 4, False]; edge = np.flatnonzero(np.diff(calm.astype(int))); runs = [(a, b) for a, b in zip(edge[::2], edge[1::2]) if b - a >= 4]
    still = np.concatenate([w[a:b].ravel() for a, b in runs]) if runs else w[:0].ravel()
    if len(still) >= .4 * r and voice - floor >= 8: return voice, floor, still                  # a held note is no room either
    return voice, -80. if (lev <= -80).sum() >= 8 else None, w[:0].ravel()                       # pauses without any sound: a clean room


def heard(path, af, r=R):
    x = np.frombuffer(run('ffmpeg', '-v', 'error', '-t', '600', '-i', path, '-map', '0:a:0', '-af', af + ',aformat=channel_layouts=stereo', '-ar', str(r), '-f', 'f32le', '-').stdout, np.float32).reshape(-1, 2)
    return x[:, int(np.argmax((x ** 2).mean(0)))]                                              # the louder ear: a microphone on one side only must not count half


def voice(path, to):
    if os.path.exists(to): sys.exit(f'{to} is there already; choose another name')
    pic, snd, _ = probe(path, True)
    if not snd: sys.exit('no sound track in ' + path)
    if not pic and not to.lower().endswith('.wav'): sys.exit('this is sound without a picture: give the new file a name that ends in .wav')
    af = ['highpass=f=80', 'highpass=f=80']; did = ['rumble']; v, floor, still = room(heard(path, 'anull')); up, base = hum(still)
    if floor is None: sys.exit('nothing was done: no pause was found that is clearly quieter than the voice, so nobody can tell the room from it. Use a longer piece, with a second of silence in it')
    if up > 15 and v - floor < 40:
        af += [f'bandreject=f={base * k}:t=q:w=12' for k in (1, 2, 3)]; did.append(f'hum at {base} Hz')
    v, floor, _ = room(heard(path, ','.join(af), 48000), 48000)                               # hiss lies high: measured at 16000 it seems 5 dB lower than the filter finds it
    if floor is not None and v - floor < 35: af.append(f'afftdn=nr=10:nf={min(-20, max(-80, floor)):.0f}'); did.append('hiss')
    v2, floor2, _ = room(heard(path, ','.join(af), 48000), 48000); floor2 = -90 if floor2 is None else floor2
    kind = ['-map', f"0:{pic['index']}", '-c:v', 'copy', '-c:a', 'alac', '-movflags', '+faststart'] if pic else ['-c:a', 'pcm_s16le']
    run('ffmpeg', '-v', 'error', '-n', '-i', path, '-map', '0:a:0', *kind, '-af', START + ',' + ','.join(af) + ',aresample=48000', to); same_length(path, to)
    print(f"{to}: less {', '.join(did)}; the room was {v - (floor if floor is not None else -90):.0f} dB under the voice, now {v2 - floor2:.0f}. {'Still too close: record it again if you can. ' if v2 - floor2 < 25 else ''}Somebody has to listen: does the voice sound under water?")


def finish(path, to, lufs, size=None):
    if not to.lower().endswith(('.mp4', '.mov')): sys.exit('the file to post has to end in .mp4')
    if os.path.exists(to): sys.exit(f'{to} is there already; choose another name')
    pic, snd, _ = probe(path)
    if pic.get('color_transfer') in HDR: sys.exit('this film is HDR: run --ready on the recordings first')
    if not snd: sys.exit('no sound track: some apps refuse such a film; add a silent one')
    # one gain for the whole film and a limiter for the few highest peaks: loudnorm in one pass would lift the pauses
    level = lambda af: [float(m[1]) if (m := re.search(x + r':\s+(-?[\d.]+|-inf)', t)) else float('-inf') for t in [run('ffmpeg', '-hide_banner', '-nostats', '-i', path, '-map', '0:a:0', '-af', af + ',ebur128=peak=true', '-f', 'null', '-').stderr.decode(errors='replace').split('Summary:')[-1]] for x in ('I', 'Peak')]
    base = START + ',aformat=channel_layouts=stereo,aresample=48000'; loud, peak = level(base)
    if loud < -60: sys.exit('the sound track is silent or too short to measure')
    make_it = lambda g: f'{base},volume={g:.2f}dB' + (',alimiter=limit=0.75:level=0:attack=2:release=60' if peak + g > -2.5 else '')
    gain = lufs - loud; gain += lufs - level(make_it(gain))[0]; over = peak + gain + 2.5                                       # 0.75 = -2.5 dB, room for the peaks AAC adds
    even, uneven = pace(path, pic)
    # always written anew: a copied picture would keep hidden trimmed parts, uneven gaps or a turned head. Going by what the file says of itself, BT.601 and full range are converted
    fit = f"scale=trunc(iw*sar/2)*2:ih,setsar=1,scale={size[0]}:{size[1]}:force_original_aspect_ratio=increase:flags=lanczos:out_color_matrix=bt709:out_range=tv,crop={size[0]}:{size[1]}" if size else 'scale=trunc(iw*sar/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv'
    run('ffmpeg', '-v', 'error', '-n', '-i', path, '-map', f"0:{pic['index']}", '-map', '0:a:0', '-vf', (f'fps={even},' if uneven else '') + fit + ',format=yuv420p,setsar=1,' + TAGS, '-threads', '2', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-maxrate', '20M', '-bufsize', '40M',
        '-profile:v', 'high', '-bf', '2', '-g', str(round(2 * min(rate(even if '/' in even else even + '/1'), 120))), '-flags', '+cgop', '-af', make_it(gain), '-c:a', 'aac', '-b:a', '384k', '-ar', '48000', '-use_editlist', '0', '-movflags', '+faststart+negative_cts_offsets', to); same_length(path, to)
    print(f"{to}: {gain:+.1f} dB" + (f'. The limiter takes {over:.0f} dB off the peaks: even out the sound first, or choose a quieter --lufs' if over > 6 else ''))


def match(path, master, to, box, box2):
    """gives a shot the light and colour of the master: for red, green and blue apart, the dark, middle and bright parts are laid on each other"""
    if os.path.exists(to): sys.exit(f'{to} is there already; choose another name')
    def seen(f, b):
        pic, _, form = probe(f); long = float(form.get('duration') or 0)
        if pic.get('color_transfer') in HDR: sys.exit(f + ' is HDR: run --ready first')
        cut = f'crop={b[2]}:{b[3]}:{b[0]}:{b[1]},' if b else ''
        return pic, np.concatenate([np.frombuffer(run('ffmpeg', '-v', 'error', '-ss', f'{long * k:.3f}', '-i', f, '-map', f"0:{pic['index']}", '-frames:v', '1', '-vf', cut + 'scale=160:160:flags=area,format=rgb24', '-f', 'rawvideo', '-').stdout, np.uint8).reshape(-1, 3) for k in (.08, .25, .42, .58, .75, .92)])
    pic, a = seen(path, box); _, b = seen(master, box2 or box); part = [1, 5, 15, 30, 50, 70, 85, 95, 99]; u = np.arange(256.); way = []
    for c in range(3):
        x, y = np.percentile(a[:, c], part), np.percentile(b[:, c], part); keep = np.r_[True, np.diff(x) >= 3]; x, y = x[keep], y[keep]
        x, y = np.r_[0 if x[0] > 0 else [], x, 255], np.r_[max(0, y[0] - x[0]) if x[0] > 0 else [], y, max(y[-1], min(255, y[-1] + 255 - x[-1]))]
        way.append(np.interp(u, x, y))
    way = np.array(way)
    for w in way:                                                 # no part is pulled apart more than 3 times, or noise and bands show
        for i in range(254, -1, -1): w[i] = min(w[i], w[i + 1])
        for i in range(1, 256): w[i] = min(w[i], w[i - 1] + 3)
    steep = max(np.diff(w).max() for w in way)
    # a table of colours: the curves, and what was pressed to black goes towards grey, because its colour is lost and would come up green or red
    n = 41; g = np.linspace(0, 255, n); blue, green, red = np.meshgrid(g, g, g, indexing='ij'); src = np.stack([red, green, blue], -1).reshape(-1, 3)
    new = np.stack([np.interp(src[:, c], u, way[c]) for c in range(3)], -1); grey = (new @ [.2126, .7152, .0722])[:, None]; known = np.clip((src.max(1, keepdims=True) - 14) / 55, 0, 1)
    known = 1 - (1 - known) * np.clip((grey - (src @ [.2126, .7152, .0722])[:, None]) / 12, 0, 1)                       # only where something is really lifted
    new = np.clip(grey + (new - grey) * known, 0, 255) / 255; vf = 'format=gbrp,lut3d=file=match.cube:interp=tetrahedral,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,' + TAGS
    path, to, master = [os.path.abspath(x) for x in (path, to, master)]; tmp = tempfile.TemporaryDirectory()      # ffmpeg reads the table from its own folder: a Windows path would need odd escapes
    with open(os.path.join(tmp.name, 'match.cube'), 'w') as f: f.write(f'LUT_3D_SIZE {n}\n' + '\n'.join('%.5f %.5f %.5f' % tuple(x) for x in new) + '\n')
    run('ffmpeg', '-v', 'error', '-n', '-i', path, '-map', f"0:{pic['index']}", '-map', '0:a:0?', '-vf', vf, '-threads', '2', '-c:v', 'libx264', '-preset', 'fast', '-crf', '12', '-c:a', 'copy', to, cwd=tmp.name); tmp.cleanup(); same_length(path, to)
    see = os.path.splitext(to)[0] + '-match.jpg'; row = ';'.join(f'[{i}:v]scale=-2:480,setsar=1,format=yuv420p[v{i}]' for i in range(3))
    run('ffmpeg', '-v', 'error', '-y', *[z for f in (path, to, master) for z in ('-ss', f"{float(probe(f)[2].get('duration') or 0) / 2:.2f}", '-i', f)], '-filter_complex', row + ';[v0][v1][v2]hstack=3', '-frames:v', '1', '-update', '1', see)
    print(f"{to}: look at {see}: before, after, master. {'The curve is steep: noise and bands may show. ' if steep > 2.2 else ''}Wrong where the two show different things: choose the parts that are alike with --box and --box2")


def spot(path, at, box):
    """red, green, blue of one small box, and a picture with the box drawn in: look whether it lies on the grey thing"""
    x, y, w, h = box; pic = probe(path)[0]; one = ['-ss', str(at), '-i', path, '-map', f"0:{pic['index']}", '-frames:v', '1', '-vf']
    v = np.frombuffer(run('ffmpeg', '-v', 'error', *one, f'crop={w}:{h}:{x}:{y},scale=1:1:flags=area,format=rgb24', '-f', 'rawvideo', '-').stdout, np.uint8)
    if len(v) != 3: sys.exit('no picture there, or the box lies outside it')
    to = os.path.splitext(path)[0] + '-spot.jpg'; run('ffmpeg', '-v', 'error', '-y', *one, f'drawbox={x}:{y}:{w}:{h}:color=magenta:t=3,scale=-2:720', '-update', '1', to)
    print(f'{path} at {at} s: red {v[0]}, green {v[1]}, blue {v[2]}. Look at {to}: is the box on the grey thing?'); return v


# ---- proof on planted faults
def make(path, vf, af, extra=()):
    run('ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', vf, '-f', 'lavfi', '-i', af, '-shortest', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', *extra, path)


def test():
    tags = ('-colorspace', 'bt709', '-color_trc', 'bt709', '-color_primaries', 'bt709', '-x264-params', 'colorprim=bt709:transfer=bt709:colormatrix=bt709'); aac = ('-c:a', 'aac', '-ar', '48000', '-ac', '2')
    scene = lambda c, eq='', d=2: f"testsrc2=s=320x180:r=25:d={d},hue=s=.3,drawbox=c={c}@.6:t=fill{',' + eq if eq else ''}"
    talk = "aevalsrc='.25*sin(2*PI*190*t)*lt(mod(t,1),.6)':s=48000:d={}"; n = 0
    def ok(v, what):
        nonlocal n; assert v, what; n += 1
    say = lambda f, **k: '\n'.join(' '.join(x) for x in measure(f, **k))
    with tempfile.TemporaryDirectory() as d:
        f = lambda x: os.path.join(d, x)
        good = scene('gray') + '[a];' + scene('gray', 'hflip') + '[b];[a][b]concat=n=2'
        make(f('good.mp4'), good, talk.format(4), (*tags, *aac, '-movflags', '+faststart')); s = say(f('good.mp4'), joins=f('j.jpg')); ok(s == '', 'a clean film gets no line: ' + s); ok(os.path.getsize(f('j.jpg')) > 1000, 'the sheet of joins')
        bad = scene('gray') + '[a];' + scene('orange', 'eq=brightness=.25') + '[b];' + scene('gray', 'eq=brightness=-.42') + '[c];[a][b][c]concat=n=3'
        make(f('bad.mp4'), bad, "aevalsrc='0|1.2*sin(2*PI*190*t)*lt(mod(t,1),.6)':s=44100:d=6", ('-c:a', 'aac')); s = say(f('bad.mp4'))
        for want in ('colour tags are not bt709', 'no faststart', 'dark for a phone in daylight: shot at 4.0', '2 of 2 cuts jump', 'only in the right ear', 'sound at 44100', 'must stay under -1'): ok(want in s, f'missed: {want}\n{s}')
        make(f('raw.mp4'), "testsrc2=s=320x180:r=25:d=6,eq=brightness='.06*(mod(n,2)*2-1)':eval=frame", "aevalsrc='.2*sin(2*PI*190*t)*lt(mod(t,2),1)+.02*sin(2*PI*50*t)+.012*sin(2*PI*100*t)+.01*(random(0)-.5)':s=48000:d=6", ('-c:a', 'aac', '-b:a', '192k')); s = say(f('raw.mp4'), raw=True)
        for want in ('only', 'hum at 50 Hz', 'the light flickers'): ok(want in s, f'missed: {want}\n{s}')
        make(f('hlg.mp4'), scene('gray'), talk.format(2), ('-color_trc', 'arib-std-b67', '-x264-params', 'transfer=arib-std-b67:colorprim=bt2020:colormatrix=bt2020nc', *aac)); s = say(f('hlg.mp4'), raw=True); ok('the picture is HLG' in s, 'HDR is named: ' + s)
        make(f('a.mp4'), scene('gray', 'select=not(mod(n\\,3))+lt(n\\,20)', 4), talk.format(4), ('-fps_mode', 'vfr', *aac)); s = say(f('a.mp4'), raw=True); ok('uneven frame rate' in s, 'uneven rate is named: ' + s)
        voice(f('raw.mp4'), f('v.mp4')); s = say(f('v.mp4'), raw=True); ok('hum' not in s and 'noise will be heard' not in s, 'hum and hiss are gone: ' + s)
        make(f('q.mp4'), scene('gray', d=6), "aevalsrc='(.06+.3*lt(mod(t,3),.05))*sin(2*PI*190*t)*lt(mod(t,1),.6)':s=44100:d=6", ('-c:a', 'aac')); finish(f('q.mp4'), f('p.mp4'), -14); s = say(f('p.mp4')); ok(s == '', 'the finished file has no fault: ' + s); ok(abs(sound(f('p.mp4'))[1] + 14) < .6, 'and the loudness asked for')
        make(f('24.mp4'), 'testsrc2=s=320x180:r=24:d=3,fps=30', talk.format(3), aac); ok('every 5. picture' in say(f('24.mp4'), raw=True), 'doubled pictures are named'); ok('stands still' not in say(f('good.mp4')), 'and only there')
        # a shot pressed dark and orange, or washed out and blue, comes back to the master
        make(f('m.mp4'), 'testsrc2=s=320x180:r=25:d=2,hue=s=.5,scale=out_color_matrix=bt709:out_range=tv,setparams=colorspace=bt709', talk.format(2), (*tags, *aac, '-crf', '10'))
        mean = lambda x: np.frombuffer(run('ffmpeg', '-v', 'error', '-ss', '1', '-i', x, '-frames:v', '1', '-vf', 'scale=8:8:flags=area,format=rgb24', '-f', 'rawvideo', '-').stdout, np.uint8).astype(float)
        for i, spoil in enumerate(('eq=brightness=-.08:gamma=.8,colorbalance=rm=.12:bm=-.14', 'eq=brightness=.08:contrast=.8,colorbalance=bm=.14:rm=-.1')):
            run('ffmpeg', '-v', 'error', '-y', '-i', f('m.mp4'), '-vf', spoil + ',format=yuv420p', '-crf', '10', '-c:a', 'copy', f(f'sp{i}.mp4')); match(f(f'sp{i}.mp4'), f('m.mp4'), f(f'ma{i}.mp4'), None, None)
            was, now = [np.abs(mean(f(x)) - mean(f('m.mp4'))).mean() for x in (f'sp{i}.mp4', f'ma{i}.mp4')]; ok(now < was / 3, f'matched: {was:.1f} steps away, then {now:.1f}')
        ok(np.abs(mean(f('m.mp4')) - (match(f('m.mp4'), f('m.mp4'), f('self.mp4'), None, None), mean(f('self.mp4')))[1]).mean() < 1.5, 'a shot matched to itself stays as it is')
        make(f('dark.mp4'), 'color=0x280000:s=64x64:r=25:d=2,scale=out_color_matrix=bt709:out_range=tv,setparams=colorspace=bt709', talk.format(2), (*tags, *aac, '-crf', '4')); match(f('dark.mp4'), f('dark.mp4'), f('dark2.mp4'), None, None); ok(np.abs(mean(f('dark2.mp4')) - mean(f('dark.mp4'))).max() < 4, 'and a dark red stays red')
        ok(room(np.sin(np.arange(R * 3) * .07).astype(np.float32))[1] is None, 'a held note is no pause')
        run('ffmpeg', '-v', 'error', '-y', '-i', f('good.mp4'), '-vf', 'scale=240:180,setsar=4/3', '-c:a', 'copy', f('wide.mp4')); finish(f('wide.mp4'), f('wide2.mp4'), -14); ok([probe(f('wide2.mp4'))[0][k] for k in ('width', 'height')] == [320, 180], 'stretched pixels keep the shape of the picture')
        q = np.zeros((101, 9)); q[:, 8] = 1; ok(doubled(q, [(0, 101)]) == 0, 'no doubles'); q[5:101:10, 8] = q[6:101:10, 8] = 0; ok(doubled(q, [(0, 101)]) == 0, 'pairs of doubles have no rhythm'); q[:, 8] = 1; q[5:101:5, 8] = 0; ok(doubled(q, [(0, 101)]) == 5, 'every fifth')
        run('ffmpeg', '-v', 'error', '-y', '-i', f('good.mp4'), '-an', '-vf', "settb=1/1000,setpts='N*33.5+3.5*(mod(N,2)*2-1)'", '-fps_mode', 'passthrough', '-enc_time_base', '1/1000', f('jit.mp4')); ok(pace(f('jit.mp4'), probe(f('jit.mp4'))[0])[1], '30 and 37 ms by turns is uneven')
        sheet(f('good.mp4'), np.zeros((100, 9)), [(0, 1)] + [(i, i + 1) for i in range(3, 81, 3)], f('many.jpg')); ok(os.path.exists(f('many-2.jpg')), 'more than 24 cuts: a second sheet')
        # a stray picture, 30000/1001 in odd clothes, somebody who never stops talking, a box of colour, a new size
        make(f('fl.mp4'), scene('gray', "drawbox=c=white:t=fill:enable='between(n,20,21)'"), talk.format(2), (*tags, *aac, '-movflags', '+faststart')); s = say(f('fl.mp4')); ok('a flash of 1 to 3 pictures' in s and '0.80 s' in s, 'a stray picture is found: ' + s)
        # flashes: white five times and three times a second, and a red as light as the grey beside it; not hard cuts, a slow fade, or a dull red
        blink = lambda name, c, every, on, base='gray': (make(f(name), f"color={base}:s=320x180:r=30:d=2,format=rgb24,drawbox=c={c}:t=fill:enable='lt(mod(n,{every}),{on})',scale=out_color_matrix=bt709:out_range=tv,setparams=colorspace=bt709", talk.format(2), (*tags, *aac)), [x for x in say(f(name)).split('\n') if 'photosensitive' in x])[1]
        s = blink('five.mp4', 'white', 6, 3); ok(len(s) == 1 and s[0].startswith('FIX 5 flashes within'), f'five a second: {s}'); s = blink('three.mp4', 'white', 10, 5); ok(len(s) == 1 and s[0].startswith('LOOK 3 flashes within'), f'three a second: {s}')
        s = blink('red.mp4', '0xff0000', 6, 3, '0x7f7f7f'); ok(len(s) == 1 and s[0].startswith('FIX 5 flashes of saturated red'), f'red: {s}'); s = blink('dull.mp4', '0xa07070', 6, 3, '0x7f7f7f'); ok(not s, f'a dull red is none: {s}')
        make(f('soft.mp4'), "color=gray:s=320x180:r=30:d=2,eq=eval=frame:brightness='.3*sin(2*PI*5*t)'", talk.format(2), (*tags, *aac)); s = say(f('soft.mp4')); ok('FIX 5 flashes within' in s, 'soft flashes, no hard cut in them: ' + s)
        make(f('ribs.mp4'), "color=gray:s=320x180:r=30:d=2,format=gray,geq=lum='if(lt(mod(Y+N*5,40),20),40,220)'", talk.format(2), (*tags, *aac)); s = say(f('ribs.mp4')); ok('photosensitive' not in s, 'broad stripes that pass by are none: ' + s)
        # two fields side by side that take turns, a dark red, bars 0.2 degree wide, eight changes in just under a second
        flash = lambda name, vf: (make(f(name), vf, talk.format(2), (*tags, *aac, '-crf', '10')), [x for x in say(f(name)).split('\n') if 'photosensitive' in x])[1]; turn = lambda k: f":t=fill:enable='{k}(mod(n,6),3)'"
        s = flash('turns.mp4', f"color=black:s=320x240:r=30:d=2,format=rgb24,drawbox=100:90:35:50:white{turn('lt')},drawbox=135:90:35:50:white{turn('gte')}"); ok(len(s) == 1 and s[0].startswith('FIX 5 flashes within'), f'fields that take turns: {s}')
        s = flash('dred.mp4', f"color=0x1b1b1b:s=320x180:r=30:d=2,format=rgb24,drawbox=c=0x400000{turn('lt')}"); ok(len(s) == 1 and s[0].startswith('FIX 5 flashes of saturated red'), f'a dark red: {s}')
        s = flash('bars.mp4', "color=gray:s=512x384:r=30:d=2,format=gray,geq=lum='255*mod(floor(X/4)+floor(N/3),2)'"); ok(len(s) == 1 and s[0].startswith('FIX 5 flashes within'), f'narrow bars: {s}')
        make(f('nine.mp4'), "color=black:s=320x180:r=30:d=0.3,drawbox=c=white:t=fill:enable='mod(n,2)'", talk.format(1)); s = strobe(f('nine.mp4'), probe(f('nine.mp4'))[0], np.arange(9)[:, None] * .9995 / 7); ok(s[0][-1][1] == 4, f'a full second: {s[0]}')
        make(f('calm.mp4'), "testsrc2=s=320x180:r=30:d=4,eq=eval=frame:brightness='if(lt(t,2),.4*mod(floor(t*4),2)-.2,-.4*sin(PI*(t-2)))'", talk.format(4), (*tags, *aac)); s = say(f('calm.mp4')); ok('photosensitive' not in s, 'four cuts a second and a slow fade are none: ' + s)
        # the rest of the sound against the voice: too loud under the words of second 2; loud only in the pauses, or loud but deep, disturbs nobody
        wav = lambda name, what: run('ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', f"aevalsrc='{what}':s=48000:d=4", f(name)); wav('says.wav', '.25*sin(2*PI*1000*t)*lt(mod(t,1),.6)')
        wav('loud.wav', '(.01+.09*between(t,2,3))*sin(2*PI*700*t)'); s = clear(f('says.wav'), f('loud.wav')); ok(len(s) == 1 and s[0][0] == 'LOOK' and s[0][1].endswith(': 2.00 to 2.60 s (8 dB)'), f'a bed that is too loud: {s}')
        wav('word.wav', '.2*sin(2*PI*1000*t)*between(t,.2,.3)'); wav('under.wav', '.2*sin(2*PI*700*t)*between(t,.2,.3)'); s = clear(f('word.wav'), f('under.wav')); ok(len(s) == 1 and s[0][1].endswith(': 0.20 to 0.30 s (0 dB)'), f'a short word on the edge of two windows: {s}')
        wav('pause.wav', '.01*sin(2*PI*700*t)+.2*sin(2*PI*700*t)*gt(mod(t,1),.65)+.2*sin(2*PI*60*t)'); s = clear(f('says.wav'), f('pause.wav')); ok(not s, f'a bed that gives way: {s}')
        make(f('ntsc.mp4'), 'testsrc2=s=320x180:r=30000/1001:d=3', talk.format(3), aac); ok(pace(f('ntsc.mp4'), probe(f('ntsc.mp4'))[0]) == ('30000/1001', False), 'an even 29.97 is even'); ok(pace(f('a.mp4'), probe(f('a.mp4'))[0])[1], 'an uneven film is uneven')
        make(f('talks.mp4'), scene('gray', d=4), "aevalsrc='(.2+.1*sin(2*PI*3.1*t))*sin(2*PI*190*t)':s=48000:d=4", aac)
        try: voice(f('talks.mp4'), f('t2.mp4')); ok(False, 'speech without a pause must be left alone')
        except SystemExit as e: ok('no pause was found' in str(e), str(e))
        make(f('box.mp4'), 'color=0x666666:s=320x180:r=25:d=2,format=rgb24,drawbox=x=100:y=50:w=40:h=40:c=0x563e49:t=fill,scale=out_color_matrix=bt709:out_range=tv,setparams=colorspace=bt709', talk.format(2), (*tags, *aac)); ok(np.abs(spot(f('box.mp4'), 1, [104, 54, 30, 30]).astype(int) - [86, 62, 73]).max() <= 3, 'the colour of the box')
        finish(f('box.mp4'), f('up.mp4'), -14, [180, 320]); ok([probe(f('up.mp4'))[0][k] for k in ('width', 'height')] == [180, 320], 'the size asked for')
        # sound that begins late stays late; full range and BT.601 are converted, not only labelled; sound without a picture
        begins = lambda x: np.flatnonzero(np.abs(sound(x)[0]).max(1) > .05)[0] / R
        run('ffmpeg', '-v', 'error', '-y', '-i', f('good.mp4'), '-itsoffset', '0.5', '-i', f('good.mp4'), '-map', '0:v', '-map', '1:a', '-c', 'copy', f('late.mp4'))
        for i, job in enumerate((ready, voice, lambda a, b: finish(a, b, -14))): job(f('late.mp4'), f(f'late{i}.mp4')); ok(abs(begins(f(f'late{i}.mp4')) - .5) < .06, f'late sound stays late, step {i}: {begins(f(f"late{i}.mp4")):.2f}')
        look1 = lambda x: np.frombuffer(run('ffmpeg', '-v', 'error', '-i', x, '-frames:v', '1', '-vf', 'scale=1:1:flags=area:in_color_matrix=bt709:in_range=tv,format=rgb24', '-f', 'rawvideo', '-').stdout, np.uint8).astype(int)
        make(f('odd.mp4'), 'color=0xb04040:s=322x182:r=25:d=2,scale=out_color_matrix=smpte170m:out_range=pc,format=yuv420p,setparams=range=pc:colorspace=smpte170m', talk.format(2), ('-color_range', 'pc', '-colorspace', 'smpte170m', *aac))
        for i, job in enumerate((ready, lambda a, b: finish(a, b, -14))): job(f('odd.mp4'), f(f'odd{i}.mp4')); ok(np.abs(look1(f(f'odd{i}.mp4')) - [176, 64, 64]).max() <= 6, f'full range and BT.601 are converted: {look1(f(f"odd{i}.mp4"))}')
        run('ffmpeg', '-v', 'error', '-i', f('raw.mp4'), '-vn', f('only.wav')); voice(f('only.wav'), f('only2.wav')); s = say(f('only2.wav'), raw=True); ok('hum' not in s, 'sound alone: ' + s)
        # real HLG: a light grey, a middle grey and a red are written as HDR and have to come back as they were
        look3 = lambda x: np.frombuffer(run('ffmpeg', '-v', 'error', '-i', x, '-frames:v', '1', '-vf', 'scale=3:1:flags=area:in_color_matrix=bt709,format=rgb24', '-f', 'rawvideo', '-').stdout, np.uint8).reshape(3, 3).astype(int)
        make(f('h.mp4'), "color=0xc0c0c0:s=300x100:r=30:d=2,drawbox=x=100:w=100:c=0x808080:t=fill,drawbox=x=200:w=100:c=0xb04040:t=fill,scale=out_color_matrix=bt709:out_range=tv,format=yuv444p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709,zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt2020,zscale=t=arib-std-b67:m=bt2020nc:r=tv:npl=203,select='not(eq(mod(n\\,5)\\,2))'",
             talk.format(2), ('-pix_fmt', 'yuv420p10le', '-fps_mode', 'vfr', '-ar', '44100', '-c:a', 'aac')); ready(f('h.mp4'), f('n.mp4')); got = look3(f('n.mp4')); s = say(f('n.mp4'))
        ok('FIX' not in s, 'the working copy has no fault: ' + s); ok(np.abs(got - [[192] * 3, [128] * 3, [176, 64, 64]]).max() <= 14, f'colours come back: {got.tolist()}')
    print(f'video-check: {n} of {n} right')


if __name__ == '__main__':
    q = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); q.add_argument('film', nargs='?'); q.add_argument('out', nargs='?'); [q.add_argument(x, action='store_true') for x in ('--ready', '--voice', '--finish')]; q.add_argument('--lufs', type=float, default=-14); q.add_argument('--size'); q.add_argument('--spot'); q.add_argument('--match'); q.add_argument('--box'); q.add_argument('--box2'); q.add_argument('--at', type=float, default=1)
    q.add_argument('--raw', action='store_true'); q.add_argument('--table', action='store_true'); q.add_argument('--joins'); q.add_argument('--bed'); q.add_argument('--speech'); q.add_argument('--test', action='store_true'); o = q.parse_args()
    if o.test: test(); sys.exit()
    if not o.film: q.error('which film?')
    if bool(o.bed) != bool(o.speech): q.error('--bed and --speech belong together: everything but the voice, and the voice alone')
    o.film, o.out, o.joins = [x and os.path.abspath(x) for x in (o.film, o.out, o.joins)]                         # so a name that begins with a dash is no option
    whole = lambda x, sign, n, what: [int(k) for k in x.split(sign)] if re.fullmatch(sign.join([r'\d+'] * n), x) else q.error(what)
    size = o.size and whole(o.size, 'x', 2, '--size wants 1080x1920'); box = o.spot and whole(o.spot, ',', 4, '--spot wants x,y,width,height')
    if size and (size[0] % 2 or size[1] % 2): q.error('--size wants even numbers')
    if box: spot(o.film, o.at, box); sys.exit()
    if o.match:
        if not o.out: q.error('--match wants: shot.mp4 out.mp4 --match master.mp4')
        match(o.film, os.path.abspath(o.match), o.out, *[x and whole(x, ',', 4, 'a box is x,y,width,height') for x in (o.box, o.box2)]); sys.exit()
    for name, job in (('ready', ready), ('voice', voice), ('finish', lambda a, b: finish(a, b, o.lufs, size))):
        if getattr(o, name): job(o.film, o.out) if o.out else q.error(f'--{name} wants two names: the old file and the new one'); sys.exit()
    found = sorted(measure(o.film, o.raw, o.table, o.joins) + (clear(os.path.abspath(o.speech), os.path.abspath(o.bed)) if o.bed else []))
    for kind, what in found: print(kind, what)
    k = sum(x[0] == 'FIX' for x in found); print(f'{k} to fix, {len(found) - k} to look at'); sys.exit(1 if k else 0)
