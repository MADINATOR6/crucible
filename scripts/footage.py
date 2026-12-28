"""Cut recorded speech by its words. Called by footage.ps1; the method is .claude/skills/edit-video/SKILL.md.

  words <recording> <folder>   sound check, word list with times matched to the real sound  -> words.json, words.txt
  cut   <folder>               cuts.json + words.json -> cut.mp4, cut.srt, cut.txt, cut.json, cut.fcproj (FilmCraft)
  pull  <folder> <x.fcproj>    the same, with the cuts a person made by hand in FilmCraft
  check <folder>               hears cut.mp4 again and compares it with the words that should be in it
  selftest                     the arithmetic, without media or models

Everything runs on this PC. The recording is only read. No step uploads, downloads or spends anything.
"""
import difflib, hashlib, json, math, os, re, subprocess, sys, tempfile, wave
from pathlib import Path

TICKS = 254016000000          # FilmCraft's time unit, per second
FILLERS = {'um', 'umm', 'uh', 'uhh', 'uhm', 'er', 'erm', 'hmm', 'mm'}
QUIET = 0.15                  # seconds under the silence level that count as a pause
KEEP, BREATH = 0.12, 0.3      # seconds kept around a cut; after the last word of a sentence
ENCODERS = [['-c:v', 'h264_nvenc', '-preset', 'p5', '-cq', '20', '-b:v', '0'], ['-c:v', 'libx264', '-preset', 'fast', '-crf', '18']]
LONGEST = 0.45                # a longer pause between two words is shortened
RATES = ['24000/1001', '24/1', '25/1', '30000/1001', '30/1', '50/1', '60000/1001', '60/1']


def norm(word):
    return re.sub(r"[^a-z0-9']", '', word.lower())


def run(*args, **kw):
    done = subprocess.run([str(a) for a in args], capture_output=True, text=True, encoding='utf-8', errors='replace', **kw)
    if done.returncode:
        raise SystemExit(f'{Path(str(args[0])).name} failed: {(done.stderr or done.stdout)[-1500:]}')
    return done


def probe(media):
    d = json.loads(run('ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', media).stdout)
    video = next((s for s in d['streams'] if s['codec_type'] == 'video' and not s.get('disposition', {}).get('attached_pic')), None)
    audio = [s for s in d['streams'] if s['codec_type'] == 'audio']
    return float(d['format']['duration']), video, audio


def even_rate(average):
    """Phones record at 29.8 or 30.2 pictures a second, changing all the time; the cut gets the nearest usual rate."""
    value = lambda r: int(r.split('/')[0]) / max(int(r.split('/')[1]), 1)
    near = min(RATES, key=lambda r: abs(value(r) - value(average)))
    rate = near if abs(value(near) - value(average)) < 0.02 * value(near) else average
    if value(rate) <= 0:
        raise SystemExit('this recording does not say how many pictures a second it has')
    return rate, value(rate)


def silences(media, noise, length):
    """Quiet stretches as (start, end), from ffmpeg, at the recording's own clock."""
    log = run('ffmpeg', '-hide_banner', '-nostats', '-i', media, '-vn', '-af', f'silencedetect=noise={noise}dB:d={QUIET}', '-f', 'null', '-').stderr
    out, start = [], None
    for kind, at in re.findall(r'silence_(start|end): (-?[0-9.]+)', log):
        if kind == 'start':
            start = max(0.0, float(at))
        elif start is not None:
            out.append((start, float(at)))
            start = None
    return out + ([(start, length)] if start is not None else [])


def snap(words, quiet):
    """The recogniser starts a word up to half a second early, inside the silence. Move each edge to the sound."""
    for w in words:
        for a, b in quiet:
            if a <= w['start'] < b < w['end']:
                w['start'] = b
            if w['start'] < a < w['end'] <= b:
                w['end'] = a
    return words


def plain_sound(media, folder):
    wav = folder / 'heard.wav'
    # Sound that starts later than the picture keeps its place, or every word would be early.
    run('ffmpeg', '-v', 'error', '-y', '-i', media, '-map', '0:a:0', '-af', 'aresample=async=1:first_pts=0', '-ac', '1', '-ar', '16000', wav)
    return wav


def silence_level(wav):
    """dB under which this recording counts as silent: above its own room noise, well below its voice."""
    if os.environ.get('FOOTAGE_NOISE'):
        return float(os.environ['FOOTAGE_NOISE'])
    log = run('ffmpeg', '-hide_banner', '-nostats', '-i', wav, '-af', 'asetnsamples=800,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level:file=-', '-f', 'null', '-').stdout
    return level_of([max(-90.0, float(x)) for x in re.findall(r'RMS_level=(-?[0-9.]+|-inf)', log)])


def level_of(loudness):
    loudness = sorted(loudness) or [-90.0]
    room, voice = loudness[len(loudness) // 10], loudness[len(loudness) * 9 // 10]
    return round(max(min(room + 10, voice - 15), -50.0), 1)


def hear(wav, model):
    """Words of a recording, with the local faster-whisper model (no download)."""
    lib = os.environ.get('FOOTAGE_CUDA')
    if lib:
        os.add_dll_directory(lib)
        os.environ['PATH'] = lib + os.pathsep + os.environ['PATH']
    import numpy
    from faster_whisper import WhisperModel
    with wave.open(str(wav)) as f:
        sound = numpy.frombuffer(f.readframes(f.getnframes()), dtype=numpy.int16).astype(numpy.float32) / 32768

    def listen(device, kind):
        m = WhisperModel(model, device=device, compute_type=kind, local_files_only=True)
        # No prompt with "um, uh" in it: in the test it made the model drop half a sentence.
        parts, _ = m.transcribe(sound, beam_size=5, word_timestamps=True, condition_on_previous_text=False)
        return [{'text': w.word.strip(), 'start': float(w.start), 'end': float(w.end)} for p in parts for w in p.words]
    try:
        return listen('cuda', 'int8_float16') if lib else listen('cpu', 'int8')
    except RuntimeError as e:               # no usable graphics card, or its memory is full
        if not lib:
            raise
        print(f'graphics card not usable ({str(e)[:80]}), using the processor')
        return listen('cpu', 'int8')


def flags(words, quiet=()):
    """Hints for the person or agent who decides: filler words and lines that start again."""
    said, notes = [norm(w['text']) for w in words], {}
    for i, s in enumerate(said):
        if s in FILLERS:
            notes[i] = 'filler'
        if any(a <= words[i]['start'] and words[i]['end'] <= b for a, b in quiet):
            notes[i] = 'no sound here: was it said?'
        for j in range(i + 3, min(i + 40, len(said) - 2)):
            if said[i:i + 3] == said[j:j + 3] and i not in notes and said[i - 1:i + 2] != said[j - 1:j + 2]:
                notes[i] = f'same words again at {j}: said twice?'
                break
    return notes


def unheard(words, quiet, length):
    """Sound without words: a dropped sentence, a laugh, a noise. Someone must listen there."""
    edges = [0.0] + [t for s in quiet for t in s] + [length]
    return [(round(a, 2), round(b, 2)) for a, b in zip(edges[::2], edges[1::2])
            if b - a > 0.3 and not any(w['start'] < b and w['end'] > a for w in words)]


def keep_list(words, drop, length, keep=KEEP, longest=LONGEST):
    """Pieces of the recording that stay, as (start, end). Edges lie in the pause, never in a word."""
    gone = {i for a, b in drop for i in range(a, b + 1)}
    pieces = []
    for i, w in enumerate(words):
        if i in gone:
            continue
        before = words[i - 1]['end'] if i else 0.0
        after = words[i + 1]['start'] if i + 1 < len(words) else length
        start = max(w['start'] - keep, before if i - 1 in gone else (before + w['start']) / 2, 0.0)
        end = min(w['end'] + (BREATH if w['text'][-1:] in '.!?' else keep), after if i + 1 in gone else (w['end'] + after) / 2, length)
        if pieces and i - 1 not in gone and w['start'] - before <= longest:
            pieces[-1][1] = end
        else:
            pieces.append([start, end])
    return [(a, b) for a, b in pieces if b > a]


def lost(words, drop, frames, fps, length):
    """Words nobody took out that are not whole in the cut."""
    gone = {i for a, b in drop for i in range(a, b + 1)}
    return [f'{i} "{w["text"]}"' for i, w in enumerate(words) if i not in gone
            and not any(a / fps <= w['start'] + 0.001 and min(w['end'], length) <= b / fps + 0.001 for a, b in frames)]


def through(words, frames, fps, length):
    """Words that a cut goes through, at their time in the film. Up to one picture of a removed neighbour is only rounding."""
    out, at = [], 0.0
    for a, b in frames:
        a, b = a / fps, b / fps
        for w in words:
            start, end = w['start'], min(w['end'], length)
            if 1 / fps + 0.001 < min(b, end) - max(a, start) < end - start - 0.001:
                out.append(f'{at + max(start, a) - a:.1f} s: a cut goes through "{w["text"]}"')
        at += b - a
    return out


def to_frames(pieces, fps, length):
    """Whole frames, so picture and sound are cut at the same place and cannot drift apart. Rounded outwards: a word
    that stays is never clipped; at worst a few hundredths of a second of its removed neighbour stay too."""
    out = []
    for a, b in pieces:
        a, b = math.floor(a * fps + 1e-6), math.ceil(min(b, length) * fps - 1e-6)
        if out and a <= out[-1][1]:
            out[-1][1] = max(b, out[-1][1])
        elif b > a:
            out.append([a, b])
    return out


def moved(words, drop, frames, fps):
    """The words that stay, at their new time. `n` is the number in words.txt: a storyboard that uses it survives every trim."""
    gone, out, at = {i for a, b in drop for i in range(a, b + 1)}, [], 0.0
    for a, b in frames:
        a, b = a / fps, b / fps
        for i, w in enumerate(words):
            if i not in gone and a <= (w['start'] + w['end']) / 2 < b:
                out.append({'n': i, 'text': w['text'], 'start': round(at + max(w['start'], a) - a, 3), 'end': round(at + min(w['end'], b) - a, 3)})
        at += b - a
    return out


def srt(words, most=32):
    """One-line captions: a sentence (or what stands between two pauses) is shared evenly, so no word is left alone."""
    groups, lines = [], []
    for w in words:
        last = groups[-1][-1] if groups else None
        if last and w['start'] - last['end'] < 0.4 and last['text'][-1:] not in '.!?':
            groups[-1].append(w)
        else:
            groups.append([w])
    for g in groups:
        size = [len(w['text']) + 1 for w in g]
        share = sum(size) / -(-sum(size) // most)
        for n, w in enumerate(g):
            line = int((sum(size[:n]) + size[n] / 2) // share)
            lines += [[]] if n == 0 or line != before else []
            lines[-1].append(w)
            before = line
    clock = lambda t: '%02d:%02d:%02d,%03d' % (t // 3600, t // 60 % 60, t % 60, round(t % 1 * 1000) % 1000)
    return '\n'.join(f"{n}\n{clock(l[0]['start'])} --> {clock(l[-1]['end'])}\n{' '.join(x['text'] for x in l)}\n" for n, l in enumerate(lines, 1))


def stamp(media):
    return [media.stat().st_size, int(media.stat().st_mtime)] if media.exists() else None


def load(folder):
    d = json.loads((folder / 'words.json').read_text(encoding='utf-8'))
    if not re.fullmatch(r'[0-9]+/[0-9]+', d['rate']):
        raise SystemExit('words.json: the picture rate is not a rate')
    if d['stamp'] != stamp(Path(d['media'])):
        raise SystemExit('the recording was moved or changed since `words`: run `words` again')
    cuts = folder / 'cuts.json'
    return d, dropped(cut_rows(cuts.read_text(encoding='utf-8-sig')), len(d['words'])) if cuts.exists() else []      # Windows PowerShell puts a mark at the start


def cut_rows(text):
    try:
        return json.loads(text)
    except json.JSONDecodeError as e:
        raise SystemExit(f'cuts.json, line {e.lineno}: {e.msg}. A comma after the last entry? It looks like [[12, 15, "said twice"], [40, 40, "um"]]')


def dropped(rows, count):
    for c in rows if isinstance(rows, list) else [rows]:
        if not (isinstance(c, list) and len(c) in (2, 3) and type(c[0]) is int and type(c[1]) is int and 0 <= c[0] <= c[1] < count):
            raise SystemExit(f'cuts.json: {json.dumps(c)} is not [first word, last word, "reason"] with word numbers 0 to {count - 1}')
    return [(c[0], c[1]) for c in rows]


def chosen(frames):
    """ffmpeg's test for "this picture stays", as a search tree: it refuses a plain list of some hundred pieces."""
    if len(frames) == 1:
        return f'between(n,{frames[0][0]},{frames[0][1] - 1})'
    half = len(frames) // 2
    return f'if(lt(n,{frames[half][0]}),{chosen(frames[:half])},{chosen(frames[half:])})'


def write_cut(folder, d, drop, frames):
    fps, media = d['fps'], d['media']
    words = moved(d['words'], drop, frames, fps)
    total = sum(b - a for a, b in frames) / fps
    # Pictures are chosen by number, sound to the sample; each piece of sound fades 10 ms, so a cut never clicks.
    graph, v = [], d['video']
    if v:
        graph.append(f"[0:v]fps={d['rate']}:start_time=0,select='{chosen(frames)}',setpts=N/({d['rate']})/TB[v]")
    for n, (a, b) in enumerate(frames):
        a, b = a / fps, b / fps
        graph.append(f'[0:a:0]atrim={a:.6f}:{b:.6f},asetpts=PTS-STARTPTS,afade=d=0.01,afade=t=out:st={b - a - 0.01:.6f}:d=0.01[a{n}]')
    graph.append(''.join(f'[a{n}]' for n in range(len(frames))) + f'concat=n={len(frames)}:v=0:a=1[a]')
    script, film = folder / 'cut.filter.txt', folder / ('cut.mp4' if v else 'cut.wav')
    script.write_text(';\n'.join(graph), encoding='utf-8')
    for picture in ENCODERS if v else [[]]:
        try:
            run('ffmpeg', '-v', 'error', '-y', '-i', media, '-/filter_complex', script, *(['-map', '[v]', *picture, '-pix_fmt', 'yuv420p'] if v else []),
                '-map', '[a]', *(['-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart'] if v else []), folder / f'part-{film.name}')
            break
        except SystemExit as e:             # no such graphics card, or another program fills its memory
            if 'nvenc' not in str(e):
                raise
            print('the graphics card did not take the film, so the processor makes it')
    halves = through(d['words'], frames, fps, d['length'])
    lists = {'cut.json': json.dumps({'film': stamp(folder / f'part-{film.name}'), 'length': round(total, 3), 'frames': frames, 'through': halves, 'words': words}, indent=1),
             'cut.txt': ''.join(f"{w['n']:5} {w['start']:8.2f} {w['text']}\n" for w in words), 'cut.srt': srt(words)}
    for name, text in lists.items():
        (folder / f'part-{name}').write_text(text, encoding='utf-8')
    publish(folder, [*lists, film.name])
    print(f'{film.name}: {total:.1f} s of {d["length"]:.1f} s, {len(frames)} pieces, {len(words)} words')
    print(''.join(f'LISTEN at {x}\n' for x in halves), end='')
    return words


def publish(folder, names):
    """The new lists and film take the place of the old ones together, or not at all. The film goes last: a player may hold
    it open, and nothing that can fail comes after it. `check` refuses a film and lists that a crash left unmatched."""
    tried = []
    try:
        for name in names:
            if (folder / name).exists():
                (folder / name).replace(folder / f'old-{name}')
            tried.append(name)
            (folder / f'part-{name}').replace(folder / name)
    except OSError as e:
        stuck = []
        for name in tried:
            try:
                if (folder / f'old-{name}').exists():
                    (folder / f'old-{name}').replace(folder / name)
                else:
                    (folder / name).unlink(missing_ok=True)
            except OSError:
                stuck.append(name)
        raise SystemExit(f'the new cut could not take the place of the last one ({e}). '
                         + (f'Not put back: {", ".join(stuck)}' if stuck else 'The last one stays') + '. Close the film in your player and run this again')
    for name in names:
        try:
            (folder / f'old-{name}').unlink(missing_ok=True)
        except OSError:
            pass                            # still open somewhere: the next cut replaces it


def filmcraft(*args):
    return run(os.environ['FOOTAGE_FILMCRAFT'], *args).stdout


def project(folder, d, frames):
    """The same cut as a FilmCraft project, for a person to trim by ear."""
    if not (os.environ.get('FOOTAGE_FILMCRAFT') and d['video']):
        return print('no FilmCraft project (program or picture missing)')
    t = lambda f: round(f / d['fps'] * TICKS)
    words = [{'text': w['text'], 'start': round(w['start'] * TICKS), 'end': round(w['end'] * TICKS), 'speaker': 0} for w in d['words']]
    steps = [('file.import', {'paths': [d['media']]}),
             ('file.newSequence', {'name': 'cut', 'width': d['size'][0], 'height': d['size'][1], 'fps': d['fps'], 'video': 2, 'audio': 2}),
             ('transcript.set', {'item': 1, 'transcript': {'language': 'en', 'speakers': [{'name': 'Voice'}], 'words': words}})]
    at = 0
    for a, b in frames:
        steps.append(('timeline.place', {'item': 1, 'track': 'V1', 'time': t(at), 'sourceIn': t(a), 'duration': t(b - a)}))
        at += b - a
    batch, film, made, part = folder / 'cut.steps.jsonl', folder / 'cut.fcproj', folder / 'cut.made.json', folder / 'part-cut.fcproj'
    digest = lambda f: hashlib.sha256(f.read_bytes()).hexdigest()
    if film.exists():
        if made.exists() and json.loads(made.read_text())['sha256'] == digest(film):
            film.unlink()                   # our own last one
        else:
            mine = next(p for n in range(1, 10000) for p in [folder / f'by-hand-{n}.fcproj'] if not p.exists())
            film.rename(mine)
            print(f'somebody had changed cut.fcproj: it is kept as {mine.name}')
    batch.write_text('\n'.join(json.dumps({'id': i, 'params': p}) for i, p in steps), encoding='utf-8')
    filmcraft('--save-as', part, '--compact', 'run', batch)
    untouched = settings(inspect(part))
    if hand_cut(part, d, untouched) != [list(f) for f in frames]:
        raise SystemExit('cut.mp4 is ready, but the FilmCraft project does not hold the same cuts, so there is none')
    part.replace(film)
    made.write_text(json.dumps({'sha256': digest(film), 'untouched': untouched}))
    print(f'{film.name}: open it in FilmCraft to trim by ear')


def inspect(film):
    """The timeline as FilmCraft shows it, and from its file what it does not show (the volume of a track, for one)."""
    s = json.loads(filmcraft('--project', film, '--compact', 'inspect', 'sequence'))
    items = json.loads(film.read_text(encoding='utf-8'))['project']['items']
    lines = [i['kind']['Sequence'] for i in (items.values() if isinstance(items, dict) else items) if 'Sequence' in i.get('kind', {})]
    bare = lambda t: {k: v for k, v in t.items() if k not in ('id', 'name', 'items', 'locked', 'sync_lock')} | {'used': bool(t.get('items'))}
    s['timeline'] = [{k: [bare(t) for t in v] if k.endswith('_tracks') else v for k, v in line.items()
                      if k not in ('markers', 'mark_in', 'mark_out', 'work_area', 'start_timecode')} for line in lines]
    return s


def hand_cut(film, d, untouched):
    """The pieces of the recording in a FilmCraft project, in whole frames. Refuses what `pull` could not carry over."""
    used = [json.loads(p) for p in re.findall(r'"path":("(?:[^"\\]|\\.)*")', film.read_text(encoding='utf-8'))]
    if not used or any(Path(p) != Path(d['media']) for p in used):
        raise SystemExit('this project does not use this recording, or not only this one')
    pieces, why = plain(inspect(film), d['fps'], untouched)
    if why:
        raise SystemExit(f'{why}: such an edit cannot be taken over, export the film from FilmCraft instead')
    return pieces


PLACE = {'clip', 'duration', 'durationFrames', 'start', 'end', 'startFrame', 'endFrame', 'sourceIn', 'sourceOut', 'link', 'label', 'name', 'item'}


def settings(s):
    """Everything about a timeline that is not a cut: size, tracks, mixer, and each clip's speed, volume and effects."""
    tracks = [t['items'] for k in ('video', 'audio') for t in s[k]]
    look = lambda c: {k: v for k, v in c.items() if k not in PLACE}
    return {'timeline': s['timeline'], 'clips': [look(t[0]) if t else None for t in tracks], 'same': all(look(c) == look(t[0]) for t in tracks for c in t)}


def plain(s, fps, untouched):
    """(pieces, None), or (None, reason) when the timeline holds more than cuts of one recording in their own order."""
    if settings(s) != untouched or not untouched['same']:
        return None, 'something other than a cut (a zoom, speed, volume, effect, transition, muted or second track)'
    found = []
    for k in ('video', 'audio'):
        at, pieces = 0, []
        for c in sorted((c for t in s[k] for c in t['items']), key=lambda c: c['start']):
            where = f"at {c['start'] / TICKS:.1f} s"
            if abs(c['start'] - at) * fps > TICKS / 2:
                return None, f'an empty stretch or overlap {where}'
            a, b = round(c['sourceIn'] / TICKS * fps), round(c['sourceOut'] / TICKS * fps)
            if pieces and a < pieces[-1][1]:
                return None, f'a piece that was moved or used twice {where}'
            pieces.append([a, b])
            at = c['end']
        found.append(pieces)
    return (found[0], None) if found[0] == found[1] else (None, 'sound cut at another place than the picture')


def do_words(media, folder, model):
    media = Path(media).resolve()
    if media.parent == folder:
        raise SystemExit('the recording lies in the output folder: give it a folder of its own, such as raw/')
    length, video, audio = probe(media)
    if not audio:
        raise SystemExit('no sound track in this recording')
    folder.mkdir(parents=True, exist_ok=True)
    wav = plain_sound(media, folder)
    noise = silence_level(wav)
    quiet = silences(wav, noise, length)
    if sum(b - a for a, b in quiet) > 0.97 * length:
        raise SystemExit('the sound track is (almost) silent: wrong microphone? Nothing was cut.')
    rate, fps = even_rate(video['avg_frame_rate']) if video else ('100/1', 100.0)
    size = [video['width'], video['height']] if video else None
    if video and any(abs(int(s.get('rotation', 0))) % 180 == 90 for s in video.get('side_data_list', [])):
        size.reverse()                      # a phone held upright
    words = snap(hear(wav, model), quiet)
    d = {'media': str(media), 'stamp': stamp(media), 'length': length, 'video': bool(video), 'size': size, 'rate': rate, 'fps': fps, 'noise': noise, 'words': words}
    (folder / 'words.json').write_text(json.dumps(d, indent=1), encoding='utf-8')
    notes, lines = flags(words, quiet), [f'{media.name}: {length:.1f} s, {len(words)} words, {len(audio)} sound track(s), silence below {noise} dB', '']
    for i, w in enumerate(words):
        gap = w['start'] - (words[i - 1]['end'] if i else 0)
        lines.append(f"{i:5} {w['start']:8.2f} {w['text']:<18}" + (f' pause {gap:.1f} s' if gap > LONGEST else '') + (f'  <- {notes[i]}' if i in notes else ''))
    for a, b in unheard(words, quiet, length):
        lines.append(f'LISTEN {a}-{b} s: sound without words')
    (folder / 'words.txt').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(f'{len(words)} words, {len(notes)} hints: read {folder / "words.txt"}, then write cuts.json')


def do_cut(folder):
    d, drop = load(folder)
    frames = to_frames(keep_list(d['words'], drop, d['length']), d['fps'], d['length'])
    if not frames:
        raise SystemExit('nothing would be left')
    missing = lost(d['words'], drop, frames, d['fps'], d['length'])
    if missing:
        raise SystemExit(f'nothing was cut, because these words would not be whole: {", ".join(missing)}. Listen there; if nobody said them, add them to cuts.json')
    write_cut(folder, d, drop, frames)
    project(folder, d, frames)


def do_pull(folder, film):
    d, _ = load(folder)
    if not os.environ.get('FOOTAGE_FILMCRAFT'):
        raise SystemExit('FilmCraft is not on this PC')
    made = folder / 'cut.made.json'
    if not made.exists():
        raise SystemExit('run `cut` first: it makes the project that you trim')
    frames = hand_cut(film, d, json.loads(made.read_text())['untouched'])
    write_cut(folder, d, [], frames)


def compare(want, got):
    """(faults, doubts): words that went missing or appeared, and words only heard differently, with their time."""
    want, got = [w for w in want if norm(w['text'])], [w for w in got if norm(w)]      # a lone dash is no word
    a, b, faults, doubts = [norm(w['text']) for w in want], [norm(w) for w in got], [], []
    for op, i, j, k, l in difflib.SequenceMatcher(None, a, b, False).get_opcodes():
        if op != 'equal':
            at = want[min(i, len(want) - 1)]['start'] if want else 0
            (doubts if j - i == l - k else faults).append(f'{at:.1f} s: should say "{" ".join(a[i:j])}", heard "{" ".join(b[k:l])}"')
    return faults, doubts


def do_check(folder, model):
    d, _ = load(folder)
    film = folder / ('cut.mp4' if d['video'] else 'cut.wav')
    if not film.exists():
        raise SystemExit('there is no cut yet: run `cut` first')
    cut = json.loads((folder / 'cut.json').read_text(encoding='utf-8'))
    if cut['film'] != stamp(film):
        raise SystemExit('this film and cut.json are not from the same cut: run `cut` again')
    length, video, audio = probe(film)
    if not audio:
        raise SystemExit('WRONG the cut has no sound')
    wav = plain_sound(film, folder)
    quiet = silences(wav, d['noise'], length)
    wrong, doubts = compare(cut['words'], [w['text'] for w in hear(wav, model)])
    doubts += cut['through']
    wrong += lengths(cut['length'], video, audio[0]) + (['the picture is missing'] if d['video'] and not video else [])
    wrong += [f'pause of {b - a:.1f} s at {a:.1f} s' for a, b in quiet if b - a > LONGEST + 0.3]
    print(''.join(f'WRONG {x}\n' for x in wrong) + ''.join(f'LISTEN at {x}\n' for x in doubts), end='')
    state = 'WRONG' if wrong else f'LISTEN to {len(doubts)} place(s) before you call it right' if doubts else 'OK'
    print(f'{state}: {len(cut["words"])} words, {length:.1f} s')
    raise SystemExit(1 if wrong else 3 if doubts else 0)


def lengths(want, video, audio):
    """Picture and sound are measured apart: a film is as long as its longer half and hides the shorter or later one."""
    out = []
    for name, s in (('picture', video), ('sound', audio)):
        start = float(s.get('start_time', 0)) if s else 0
        if s and (abs(start) > 0.05 or abs(start + float(s['duration']) - want) > 0.1):
            out.append(f'{name} from {start:.2f} to {start + float(s["duration"]):.2f} s instead of 0 to {want:.2f} s')
    return out


def selftest():
    W = lambda *r: [{'text': t, 'start': a, 'end': b} for t, a, b in r]
    # A word that starts inside a silence moves to where the sound starts; a word inside sound stays.
    w = snap(W(('First', 11.78, 12.56), ('we', 12.56, 12.84)), [(11.48, 12.43)])
    assert (w[0]['start'], w[1]['start']) == (12.43, 12.56)
    words = W(('Take', 1.0, 1.2), ('the', 1.3, 1.5), ('leg', 3.0, 3.4), ('um', 4.0, 4.2), ('off.', 4.5, 4.9))
    pieces = keep_list(words, [(3, 3)], 8.0)
    assert len(pieces) == 3 and pieces[0][0] == 0.88 and pieces[-1][1] < 5.3          # dead air at both ends goes
    assert all(not (a < 4.2 and b > 4.0) for a, b in pieces)                           # no piece holds the "um"
    assert all(any(a <= w['start'] and w['end'] <= b for a, b in pieces) for i, w in enumerate(words) if i != 3)
    assert keep_list(words, [(0, 4)], 8.0) == []
    end = W(('now', 0.2, 0.316), ('um', 0.316, 0.5), ('1', 1.002, 1.013))              # no pause before "um"; "1" behind the last whole picture
    f = to_frames(keep_list(end, [(1, 1)], 1.025), 30, 1.025)
    assert f[0][1] / 30 >= 0.316 and lost(end, [(1, 1)], f, 30, 1.025) == [] and lost(end, [(1, 1)], [[6, 9], [30, 31]], 30, 1.025) == ['0 "now"']
    for bad in ([[0.9, 0.9]], [[True, True]], [[3, 2]], [[0, 5]], [[0]], {'0': 1}, [7]):
        try:
            dropped(bad, 5)
        except SystemExit:
            continue
        raise AssertionError(f'cuts.json accepted {bad}')
    assert dropped([[0, 0, 'um'], [2, 4]], 5) == [(0, 0), (2, 4)]
    assert lengths(2.0, {'duration': '2.0'}, {'duration': '0.9'}) == ['sound from 0.00 to 0.90 s instead of 0 to 2.00 s'] and not lengths(2.0, None, {'duration': '2.03'})
    assert len(lengths(2.0, {'duration': '2.0'}, {'duration': '2.0', 'start_time': '0.15'})) == 1
    def line(*clips, other=None, muted=False, **more):
        side = lambda cs: [{'items': [{'item': 1, 'start': s * TICKS, 'end': (s + b - a) * TICKS, 'sourceIn': a * TICKS, 'sourceOut': b * TICKS,
                                             'speed': 1.0, 'effects': [], **more} for s, a, b in cs]}, {'items': []}]
        return {'timeline': {'muted': muted}, 'video': side(clips), 'audio': side(other or clips)}
    why = lambda s: plain(s, 30, settings(line((0, 0, 1))))
    assert why(line((0, 2, 3), (1, 5, 7))) == ([[60, 90], [150, 210]], None)
    assert 'empty' in why(line((0, 2, 3), (3, 5, 6)))[1] and 'moved' in why(line((0, 2, 3), (1, 0, 1)))[1] and 'moved' in why(line((0, 2, 3), (1, 2, 3)))[1]
    assert all('other than a cut' in why(s)[1] for s in (line((0, 2, 3), speed=1.5), line((0, 2, 3), effects=[{'position': 9}]), line((0, 2, 3), muted=True)))
    assert 'another place' in why(line((0, 2, 3), other=[(0, 2.5, 3.5)]))[1]
    with tempfile.TemporaryDirectory() as tmp:
        tmp, state = Path(tmp), lambda: sorted((p.name, p.read_text()) for p in tmp.iterdir())
        for name, text in (('a', 'old a'), ('b', 'old b'), ('part-a', 'new a')):       # part-b is missing: the second step fails
            (tmp / name).write_text(text)
        try:
            publish(tmp, ['a', 'b'])
            raise AssertionError('publish hid a failure')
        except SystemExit:
            assert state() == [('a', 'old a'), ('b', 'old b')]
        (tmp / 'part-a').write_text('new a'), (tmp / 'part-b').write_text('new b')
        publish(tmp, ['a', 'b'])
        assert state() == [('a', 'new a'), ('b', 'new b')]
    hello = W(('say', 0.2, 0.5), ('hello', 0.8, 1.35), ('now', 1.6, 2.0))
    assert through(hello, [[0, 30], [45, 60]], 30, 2.0) == ['0.8 s: a cut goes through "hello"']      # by hand, through a word
    assert through(hello, [[0, 25], [41, 60]], 30, 2.0) == [] == through(hello, [[0, 60]], 30, 1.9)   # one picture of it left; a late last word
    frames = to_frames(pieces, 30, 8.0)
    assert all(isinstance(x, int) for f in frames for x in f) and all(x[1] < y[0] for x, y in zip(frames, frames[1:]))
    assert chosen([[0, 5], [9, 12], [20, 30]]) == 'if(lt(n,9),between(n,0,4),if(lt(n,20),between(n,9,11),between(n,20,29)))'
    new = moved(words, [(3, 3)], frames, 30)
    assert [(x['n'], x['text']) for x in new] == [(0, 'Take'), (1, 'the'), (2, 'leg'), (4, 'off.')] and all(x['end'] <= y['start'] + 0.001 for x, y in zip(new, new[1:]))
    again = W(*[(t, i, i + .5) for i, t in enumerate('First we take off the First we take off the leg uh now'.split())])
    assert set(flags(again)) >= {0, 11} and 'again at 5' in flags(again)[0]
    assert level_of([-90.0] * 5 + [-20.0] * 15) == -50 and level_of([-40.0] * 5 + [-18.0] * 15) == -33   # studio, noisy room
    assert even_rate('359100/11971') == ('30/1', 30.0) and even_rate('30000/1001')[0] == '30000/1001' and even_rate('15/1') == ('15/1', 15.0)
    assert flags(W(('ghost', 1.2, 1.6)), [(1.0, 2.0)])[0].startswith('no sound')
    assert unheard(W(('a', 0, 1)), [(1.0, 2.0), (4.0, 5.0)], 5.0) == [(2.0, 4.0)]
    glue = W(('The', 1, 2), ('glue.', 2, 3))
    assert compare(glue, ['the', '-', 'glue']) == ([], []) and compare(glue, ['glue'])[0] and compare(glue, ['the', 'blue'])[1] and not compare(glue, ['the', 'blue'])[0]
    assert srt(W(('Hi.', 0, .5), ('Now', 61.25, 62))).count('-->') == 2 and '00:01:01,250' in srt(W(('Now', 61.25, 62)))
    chair = srt([{'text': x, 'start': n / 5, 'end': n / 5 + .2} for n, x in enumerate('Today we repair an old wooden chair.'.split())])
    assert chair.count('-->') == 2 and '\nchair.\n' not in chair                        # no word left alone
    assert cut_rows('[[1, 2, "um"]]') == [[1, 2, 'um']]
    try:
        cut_rows('[[1, 2, "um"],\n]')
        raise AssertionError('a broken cuts.json passes')
    except SystemExit as e:
        assert 'cuts.json, line' in str(e), e
    print('footage selftest OK')


def main(a):
    command, rest = a[0], a[1:]
    model = os.environ.get('FOOTAGE_MODEL', 'small.en')
    if command == 'selftest':
        selftest()
    elif command == 'words' and len(rest) == 2:
        do_words(rest[0], Path(rest[1]).resolve(), model)
    elif command == 'cut' and len(rest) == 1:
        do_cut(Path(rest[0]).resolve())
    elif command == 'pull' and len(rest) == 2:
        do_pull(Path(rest[0]).resolve(), Path(rest[1]).resolve())
    elif command == 'check' and len(rest) == 1:
        do_check(Path(rest[0]).resolve(), model)
    else:
        raise SystemExit(__doc__)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main(sys.argv[1:] or ['help'])
