"""Measures a finished upright short before anybody sees it. Needs Python, numpy, ffmpeg and ffprobe.
   python check.py film.mp4                  words and effects only (the song comes later)
   python check.py film.mp4 --voice          with a spoken voice: louder
   python check.py film.mp4 --length 20 35   allowed length in seconds (normal: 61 to 66)
   python check.py draft.mp4 --draft         a small draft: the size does not count, everything else does
   python check.py film.mp4 --table          movement and brightness of every second
   python check.py test                      proves it on this machine
FIX = repair it. LOOK = open the film at that second and decide. Exit 1 when there is a FIX.
It measures; it cannot see whether a picture is good or hear what a sound is."""
import argparse, json, os, re, subprocess, sys, tempfile
import numpy as np
FPS, W, H, R = 24, 90, 160, 12000
FULL = (1080, 1920)

def run(*a): return subprocess.run(a, capture_output=True, check=True)
def stretches(on, least):                                       # [(first, last + 1)] of runs that are at least so long
    e = np.flatnonzero(np.diff(np.r_[0, np.asarray(on, int), 0])).reshape(-1, 2); return [(a, b) for a, b in e if b-a >= least]
def times(rows, per): return ', '.join(f'{a/per:.1f} to {b/per:.1f} s' for a, b in rows)

def measure(path, voice=False, length=(61, 66), table=False, draft=False):
    """-> list of (FIX or LOOK, what)"""
    out = []; fix = lambda x: out.append(('FIX', x)); look = lambda x: out.append(('LOOK', x))
    info = json.loads(run('ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', path).stdout)
    pic = next(s for s in info['streams'] if s['codec_type'] == 'video'); snd = next((s for s in info['streams'] if s['codec_type'] == 'audio'), None)
    size = pic['width'], pic['height']; long = float(pic.get('duration') or info['format']['duration'])
    print(f"{path}: {size[0]}x{size[1]}, {long:.1f} s, {pic['avg_frame_rate']} pictures a second, {os.path.getsize(path)/1e6:.0f} MB")
    if size != FULL and not (draft and abs(size[0]/size[1]-FULL[0]/FULL[1]) < .01): fix(f'size is {size[0]}x{size[1]}, not 1080x1920')
    if not length[0] <= long <= length[1]: fix(f'{long:.1f} s long, wanted {length[0]:g} to {length[1]:g}')

    v = np.frombuffer(run('ffmpeg', '-v', 'error', '-threads', '2', '-i', path, '-vf', f'fps={FPS},scale={W}:{H}:flags=area,format=gray', '-f', 'rawvideo', '-').stdout, np.uint8).reshape(-1, H, W).astype(np.float32)
    step = np.diff(v, axis=0); m = np.abs(step).mean((1, 2)); light = v.mean((1, 2)); secs = len(v)//FPS
    per = [(m[max(0, s*FPS-1):s*FPS+FPS-1], light[s*FPS:s*FPS+FPS]) for s in range(secs)]
    if table:
        print('second  pictures that move (of 24)  how much  brightness (of 255)')
        for s, (a, b) in enumerate(per): print(f'{s:6d}  {int((a > .15).sum()):4d}  {a.mean():7.2f}  {b.mean():6.0f}')
    dark = [s for s, (_, b) in enumerate(per) if b.mean() < 20]; calm = [s for s, (a, _) in enumerate(per) if a.mean() < .6]
    if (black := next((i for i, x in enumerate(light) if x >= 20), len(light))/FPS) > .3: fix(f'opens dark for {black:.1f} s')
    if m[:FPS//2].mean() < .15: fix('nothing moves in the first half second')
    if dark: fix(f'too dark for a phone in second {dark}')
    if frozen := stretches(m < .15, 1.2*FPS): fix(f'the picture stands still: {times(frozen, FPS)}')
    if calm: look(f'hardly any movement in second {calm}: meant?')
    # ponytail: flashes counted on a small grey picture (a quarter of it, a tenth of full brightness). No red flashes. Not a certified test for photosensitive viewers.
    up, down = (step > 25.5).mean((1, 2)) > .25, (step < -25.5).mean((1, 2)) > .25; one = np.ones(FPS, int)
    if len(m) >= FPS and (n := np.minimum(np.convolve(up, one), np.convolve(down, one)).max()) > 3: fix(f'{n} flashes within one second (3 at most)')
    seam = float(np.abs(v[-1]-v[0]).mean())
    if seam > max(3., np.percentile(m, 95)): look(f'last and first picture differ by {seam:.0f} (a usual step is {np.median(m):.1f}): a cut there, or no loop')

    if snd is None: fix('no sound track'); return out
    (p0, p1), (s0, s1) = [(b := float(x.get('start_time') or 0), b+float(x.get('duration') or long)) for x in (pic, snd)]
    if max(abs(s0-p0), abs(s1-p1), abs((s1-s0)-(p1-p0))) > .1: fix(f'sound runs from {s0:.2f} to {s1:.2f} s, picture from {p0:.2f} to {p1:.2f} s')
    a = np.frombuffer(run('ffmpeg', '-v', 'error', '-i', path, '-map', '0:a:0', '-ac', '1', '-ar', str(R), '-f', 'f32le', '-').stdout, np.float32)
    h = 120; e = np.sqrt((a[:len(a)//h*h].reshape(-1, h)**2).mean(1)); db = 20*np.log10(e+1e-6)                       # 100 values a second
    if quiet := stretches(db < -60, 50): (fix if sum(b-a for a, b in quiet) > 300 else look)(f'silence: {times(quiet, 100)}')
    t = run('ffmpeg', '-hide_banner', '-nostats', '-i', path, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-').stderr.decode(errors='replace').split('Summary:')[-1]
    loud, peak = [float(re.search(x+r':\s+(-?[\d.]+|-inf)', t)[1]) for x in ('I', 'Peak')]; print(f'loudness {loud:.1f} LUFS, highest peak {peak:.1f} dB')
    if peak > -1.5: fix(f'peak {peak:.1f} dB, must stay under -1.5')
    lo, hi = (-16, -12) if voice else (-30, -18)
    if not lo <= loud <= hi: fix(f'loudness {loud:.1f} LUFS, wanted {lo} to {hi}')
    rise = db[3:]-db[:-3]; hits = []; far = []
    for i in np.argsort(-rise):                                   # the 24 hardest sound starts, at least 0.3 s apart
        if rise[i] < 9 or len(hits) == 24: break
        if db[i+3] > max(-30, loud-4) and all(abs(i-j) > 30 for j in hits): hits.append(int(i))
    usual = np.convolve(np.pad(m, 12, 'edge'), np.ones(25)/25, 'valid'); jumps = (np.flatnonzero((m > .5) & (m > 2.5*usual))+1)/FPS   # pictures that change far more than their neighbours
    for i in sorted(hits):
        s = (i+2)/100; d = jumps[np.abs(jumps-s).argmin()]-s if len(jumps) else 9
        if abs(d) > .5: far.append(f'{s:.2f} s (no jump near it)')
        elif abs(d) > .13: far.append(f'{s:.2f} s (picture {d:+.2f})')
    if far: look(f'{len(far)} of {len(hits)} loud sounds are not on a jump of the picture (fine for a small or slow movement): '+', '.join(far))
    return out

def film(path, faults):
    """six seconds: a bar jumps every half second with a knock; with faults: dark start, a standstill, a late knock, silence"""
    N = 6*FPS; y, x = np.mgrid[:96, :54]; a = np.random.default_rng(1).normal(size=(6*48000, 1))*.003; q = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', '54x96', '-r', str(FPS), '-i', '-', '-f', 'f32le', '-ar', '48000', '-ac', '1', '-i', path+'.raw',
        '-vf', 'scale=540:960' if faults else 'scale=1080:1920', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '20', '-c:a', 'aac', '-shortest', path], stdin=subprocess.PIPE)
    for n in range(12):
        t = n*.5+(.3 if faults and n == 8 else 0); i = int(t*48000); u = np.arange(4800)/48000
        if not (faults and n in (4, 5, 6, 9)): a[i:i+4800, 0] += .5*np.sin(2*np.pi*220*u)*np.exp(-u*40)
    if faults: a[5*48000:] = 0
    a.astype(np.float32).tofile(path+'.raw')
    for i in range(N):
        j = 48 if faults and 48 <= i < 84 else i                                                                    # 2.0 to 3.5 s stands still
        v = 70+40*np.sin(x/9+j/7)+90*(abs(y-(j//12*31 % 80)-8) < 8); q.stdin.write((v*(.05 if faults and i < 24 else 1)).clip(0, 255).astype('uint8').tobytes())
    q.stdin.close(); assert q.wait() == 0

def test():
    with tempfile.TemporaryDirectory() as d:
        film(d+'/good.mp4', False); film(d+'/bad.mp4', True)
        good = measure(d+'/good.mp4', length=(5, 7)); assert not [x for x in good if x[0] == 'FIX'], good
        bad = measure(d+'/bad.mp4', length=(61, 66)); say = '\n'.join(x[1] for x in bad)
        for want in ('not 1080x1920', 'wanted 61', 'opens dark', 'too dark for a phone in second [0]', 'stands still: 2.', 'silence: 5.', '2 of 5 loud', '4.29 s (picture +0.2'): assert want in say, f'missed: {want}\n{say}'
        small = '\n'.join(x[1] for x in measure(d+'/bad.mp4', draft=True)); assert 'not 1080x1920' not in small and 'opens dark' in small, small
        run('ffmpeg', '-v', 'error', '-i', d+'/good.mp4', '-itsoffset', '2', '-i', d+'/good.mp4', '-map', '0:v', '-map', '1:a', '-c', 'copy', d+'/late.mp4')      # as long as the picture, but two seconds late
        late = [x[1] for x in measure(d+'/late.mp4', length=(5, 7)) if x[0] == 'FIX']; assert any('sound runs from' in x and ' to 8.0' in x for x in late), late
    print('check: all tests passed')

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('film'); p.add_argument('--voice', action='store_true')
    p.add_argument('--length', type=float, nargs=2, default=(61, 66)); p.add_argument('--table', action='store_true'); p.add_argument('--draft', action='store_true'); o = p.parse_args()
    if o.film == 'test': test(); sys.exit()
    found = measure(o.film, o.voice, o.length, o.table, o.draft)
    for kind, what in sorted(found): print(kind, what)
    n = sum(k == 'FIX' for k, _ in found); print(f'{n} to fix, {len(found)-n} to look at'); sys.exit(1 if n else 0)
