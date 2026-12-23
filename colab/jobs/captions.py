#!/usr/bin/env python3
"""Captions and a transcript from a recording: captions.srt, transcript.txt and words.json (the time of each word).

Runs on a GPU or on a plain CPU. A checkpoint holds the segments done so far, so a lost runtime goes on from the last one.
The speech models are pinned to one revision; nothing of the recording leaves the machine this runs on.
"""
import argparse
import hashlib
import json
import os
import sys
import time

MODELS = {  # Hugging Face repository and commit (both MIT)
    'small': ('Systran/faster-whisper-small', '536b0662742c02347bc0e980a01041f333bce120'),
    'large-v3': ('Systran/faster-whisper-large-v3', 'edaa852ec7e145841d8ffdb056a99866b5f0a478'),
}
RATE = 16000
LINE = 42  # characters in one caption line; a caption has at most two
LONGEST = 6.0  # seconds one caption stays


def write_atomic(path, text):
    part = path + '.part'
    with open(part, 'w', encoding='utf-8') as handle:
        handle.write(text)
        handle.flush()
        os.fsync(handle.fileno())
    os.replace(part, path)


def sha256(path):
    digest = hashlib.sha256()
    with open(path, 'rb') as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b''):
            digest.update(chunk)
    return digest.hexdigest()


def stamp(seconds):
    ms = max(0, round(seconds * 1000))
    return '%02d:%02d:%02d,%03d' % (ms // 3600000, ms // 60000 % 60, ms // 1000 % 60, ms % 1000)


def two_lines(text):
    if len(text) <= LINE:
        return text
    spaces = [i for i, c in enumerate(text) if c == ' ']
    cut = min(spaces, key=lambda i: abs(i - len(text) / 2), default=None)
    return text if cut is None else text[:cut] + '\n' + text[cut + 1:]


def cues(words):
    """Groups words into captions: at most two lines, at most LONGEST seconds, a new one after a sentence or a pause."""
    out, now = [], []
    for word in words:
        text = ''.join(w['word'] for w in now).strip()
        if now and (len(text) + len(word['word']) > 2 * LINE - 6 or word['end'] - now[0]['start'] > LONGEST
                    or word['start'] - now[-1]['end'] > 0.8 or (text[-1:] in '.?!' and len(text) > 12)):
            out.append(now)
            now = []
        now.append(word)
    if now:
        out.append(now)
    return [(c[0]['start'], c[-1]['end'], ''.join(w['word'] for w in c).strip()) for c in out]


def load_cuda():
    """ctranslate2 looks for these by name, and pip puts them where the system does not look: load them first."""
    import ctypes
    import glob
    import site
    for name in ('cublas', 'cudnn'):
        for folder in site.getsitepackages():
            for lib in sorted(glob.glob(os.path.join(folder, 'nvidia', name, 'lib', 'lib%s*.so*' % name)), key=len):
                try:
                    ctypes.CDLL(lib, mode=ctypes.RTLD_GLOBAL)
                except OSError:
                    pass  # one that is really needed fails below, with its name


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--input', required=True, action='append')
    p.add_argument('--checkpoint-dir', required=True)
    p.add_argument('--out', required=True)
    p.add_argument('--model', choices=sorted(MODELS), default='small')
    p.add_argument('--language', default=None, help='en, tl, ... (left out: heard from the recording)')
    p.add_argument('--checkpoint-every', type=int, default=10, help='segments between two checkpoints')
    p.add_argument('--fail-at-step', type=int, default=None, help='stop with exit 75 after this many segments (a test)')
    a = p.parse_args()
    if len(a.input) != 1 or a.checkpoint_every < 1:
        p.error('one --input, and --checkpoint-every of 1 or more')
    began = time.monotonic()

    import ctranslate2
    from faster_whisper import WhisperModel, decode_audio

    source = {'input_sha256': sha256(a.input[0]), 'model': a.model, 'asked_language': a.language}
    ckpt = os.path.join(a.checkpoint_dir, 'ckpt.json')
    state = dict(source, language=a.language, done=0.0, segments=[])
    if os.path.exists(ckpt):
        with open(ckpt, encoding='utf-8') as handle:
            saved = json.load(handle)
        if {k: saved.get(k) for k in source} != source:
            print('the checkpoint is from another recording or model', file=sys.stderr)
            return 3
        state = saved
    resumed = state['done']

    audio = decode_audio(a.input[0], sampling_rate=RATE)
    length = len(audio) / RATE
    gpu = ctranslate2.get_cuda_device_count() > 0
    if gpu:
        load_cuda()
    name, revision = MODELS[a.model]
    model = WhisperModel(name, revision=revision, device='cuda' if gpu else 'cpu', compute_type='float16' if gpu else 'int8')
    rest = audio[int(resumed * RATE):]
    made = 0
    if len(rest) > RATE // 10:
        segments, info = model.transcribe(rest, language=state['language'], word_timestamps=True, vad_filter=True)
        state['language'] = state['language'] or info.language
        for segment in segments:
            state['segments'].append({'start': segment.start + resumed, 'end': segment.end + resumed, 'text': segment.text.strip(),
                                      'words': [{'start': round(w.start + resumed, 3), 'end': round(w.end + resumed, 3), 'word': w.word} for w in segment.words or []]})
            state['done'] = segment.end + resumed
            made += 1
            if made % a.checkpoint_every == 0:
                write_atomic(ckpt, json.dumps(state))
                print('PROGRESS %.0f/%.0f s' % (state['done'], length), flush=True)
            if a.fail_at_step == made:
                write_atomic(ckpt, json.dumps(state))
                return 75
    state['done'] = length
    write_atomic(ckpt, json.dumps(state))

    words = [w for s in state['segments'] for w in s['words']]
    captions = cues(words)
    write_atomic(os.path.join(a.out, 'captions.srt'), ''.join('%d\n%s --> %s\n%s\n\n' % (n, stamp(b), stamp(e), two_lines(t)) for n, (b, e, t) in enumerate(captions, 1)))
    write_atomic(os.path.join(a.out, 'transcript.txt'), '\n'.join(s['text'] for s in state['segments']) + '\n')
    write_atomic(os.path.join(a.out, 'words.json'), json.dumps(words, ensure_ascii=False))
    write_atomic(os.path.join(a.out, 'result.json'), json.dumps({
        'files': ['captions.srt', 'transcript.txt', 'words.json'], 'model': a.model, 'language': state['language'], 'device': 'gpu' if gpu else 'cpu',
        'recording_seconds': round(length, 1), 'segments': len(state['segments']), 'captions': len(captions), 'resumed_at_seconds': round(resumed, 1),
        'runtime_seconds': round(time.monotonic() - began, 1)}, indent=2) + '\n')
    return 0


if __name__ == '__main__':
    sys.exit(main())
