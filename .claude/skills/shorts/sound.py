"""Small calculated sounds for a drawn film, when nobody can record any. Needs numpy only. Copy this file into the film's folder and write there:
   from sound import *                       # mysound.py
   mix('sound.wav', 64, [(.2, thud(), 1, 0), (4, pop(420), .4, -.5), (47.5, bell(523), .8, 0)], pulse=.1)
Each entry: (second, sound, loudness, side from -1 left to 1 right). Take the seconds from the pictures: thud = the picture of the hit.
pulse = a quiet heartbeat on every second: a film of single sounds is otherwise full of dead silence, which check.py counts as a fault.
Nobody has judged these sounds by ear yet: let somebody listen before you post. A real recording is better.
   python sound.py test"""
import sys, wave
import numpy as np
SR = 48000; _rng = np.random.default_rng(2)
def T(d): return np.arange(int(d*SR))/SR
def _slide(f0, f1, d, bend): t = T(d); return t, np.sin(2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*bend))/SR)
def _noise(n, dull): k = np.hanning(dull); return np.convolve(_rng.normal(size=n), k/k.sum(), 'same')          # dull = bigger is darker
def thud(): t, s = _slide(260, 95, .32, 13); return s*np.exp(-t*13)+.35*np.sin(2*np.pi*285*t)*np.exp(-t*26)     # rubber ball, something heavy; the 285 is what a phone can play
def pop(f=420): t, s = _slide(f*.55, f*1.5, .13, 28); return s*np.exp(-t*34)                                    # a thing appears
def gulp(): t, s = _slide(170, 520, .20, 11); return s*np.sin(np.pi*np.clip(t/.2, 0, 1))**.7                    # swallowed
def bell(f=523, d=1.9, fade=2.4): t = T(d); return sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*fade*(1+i*.6)) for i, (m, a) in enumerate(((1, 1), (1.5, .7), (2, .45), (3, .2))))   # the answer
def clink(f=1700): t = T(.4); return sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*13*(1+i*.6)) for i, (m, a) in enumerate(((1, 1), (2.32, .4), (3.9, .15))))                           # metal, glass
def tock(): t = T(.22); return sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*30*(1+i*.6)) for i, (f, a) in enumerate(((620, 1), (1490, .35), (2300, .12))))                              # wood, a clock
def crack(): t = T(.10); return _noise(len(t), 9)*np.exp(-t*85)*3+.8*np.sin(2*np.pi*900*t)*np.exp(-t*60)
def flop(): t = T(.30); return _noise(len(t), 160)*np.exp(-t*17)*7+.6*np.sin(2*np.pi*130*t)*np.exp(-t*20)       # cloth
def sweep(): t, s = _slide(150, 70, .55, 5); b = np.sin(np.pi*t/.55)**2; return _noise(len(t), 110)*b*7+s*b*.5       # a line or a door crosses the picture; loudest at .27 s. Still heard as a breath by a blind listener: keep it low, under a song
def heart(): t = T(.62); return sum(g*(t >= s)*np.exp(-np.clip(t-s, 0, 9)*15)*sum(np.sin(2*np.pi*f*m*(t-s))/m for m in (1, 2, 3)) for s, f, g in ((0, 78, 1), (.30, 92, .7)))
def mix(path, seconds, events, pulse=0., peak=-7.):
    n = round(seconds*SR); out = np.zeros((n, 2))
    for t, x, loud, side in list(events)+[(s, heart(), pulse, 0) for s in range(int(np.ceil(seconds))) if pulse and round(s*SR) <= n-SR//20]:
        if not 0 <= t < seconds or round(t*SR) > n-SR//20: raise ValueError(f'a sound at {t} s, but the film runs from 0 to {seconds} s, and in the last 0.05 s nobody hears it')
        i = round(t*SR); x = np.array(x, float); x[:96] *= np.linspace(0, 1, 96); x[-384:] *= np.linspace(1, 0, 384); x = x[:n-i]; out[i:i+len(x)] += (x*loud)[:, None]*[np.sqrt((1-side*.6)/2), np.sqrt((1+side*.6)/2)]
    room = np.zeros_like(out)                                   # a small room, so that nothing sounds like a computer beep
    for d, g in ((.013, .22), (.021, .18), (.034, .13), (.055, .09), (.083, .06)): room[int(d*SR):] += out[:-int(d*SR), ::-1]*g
    out += room; out *= 10**(peak/20)/max(1e-9, np.abs(out).max()); out[-480:] *= np.linspace(1, 0, 480)[:, None]
    with wave.open(path, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype('<i2').tobytes())
def test():
    import os, tempfile
    with tempfile.TemporaryDirectory() as d:
        p = d+'/s.wav'; mix(p, 6, [(1, thud(), 1, -1), (3, bell(), .6, 1), (5.95, clink(), .5, 0)]+[(4+i*.2, f(), .3, 0) for i, f in enumerate((pop, gulp, tock, crack, flop))])
        with wave.open(p) as w: assert (w.getnframes(), w.getnchannels(), w.getframerate()) == (6*SR, 2, SR); a = np.frombuffer(w.readframes(6*SR), '<i2').reshape(-1, 2)/32768
        assert abs(20*np.log10(np.abs(a).max())+7) < .1, 'peak'; assert not a[:SR-10].any() and np.abs(a[SR:SR+2400]).max() > .1, 'the thud is not at its second'
        one = a[SR:SR+9600]; assert (one[:, 0]**2).sum() > 1.5*(one[:, 1]**2).sum(), 'left is not left'
        mix(p, 6, [(1, thud(), 1, 0)], pulse=.1)
        with wave.open(p) as w: a = np.frombuffer(w.readframes(6*SR), '<i2').reshape(-1, 2)[:, 0]/32768
        e = np.sqrt((a.reshape(-1, 480)**2).mean(1)) > 1e-3; assert max(np.diff(np.flatnonzero(np.r_[True, e, True]))) < 50, 'half a second of dead silence in spite of the pulse'
        for t in (7, -1e-6, float('nan')):
            try: mix(p, 6, [(t, thud(), 1, 0)])
            except ValueError as x: assert 'from 0 to 6' in str(x)
            else: raise AssertionError(f'a sound at {t} s went through')
        for t in (.999999, .96):
            try: mix(p, 1, [(t, thud(), 1, 0)])
            except ValueError: pass
            else: raise AssertionError(f'a sound nobody can hear, at {t} of 1 s, went through')
        mix(p, 1, [(.95, thud(), 1, 0)])
        with wave.open(p) as w: assert np.abs(np.frombuffer(w.readframes(SR), '<i2')).max() > 3000, 'the last allowed sound is silent'
        mix(p, 2.01, [(.2, thud(), 1, 0)], pulse=.1)                # a pulse that would begin too late is left out
        mix(p, 1.9, [(.2, thud(), 1, 0)], pulse=.1)
        with wave.open(p) as w: assert np.any(np.frombuffer(w.readframes(10**6), '<i2')[2*SR:]), 'the last part of a second has no pulse'
    print('sound: all tests passed')
if __name__ == '__main__': test() if sys.argv[1:] == ['test'] else print(__doc__)
