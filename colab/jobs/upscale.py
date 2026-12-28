#!/usr/bin/env python3
"""Makes pictures or one video 2 or 4 times larger with Real-ESRGAN (BSD-3-Clause), read by spandrel (MIT).

Pictures: <name>-x<scale>.png each, so two pictures may not share a name. Video: upscaled.mp4 with the source's sound. A checkpoint holds the pictures or the
pieces of video done so far, so a lost runtime goes on from the last one. The model files are pinned by SHA-256.
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import urllib.request

RELEASES = 'https://github.com/xinntao/Real-ESRGAN/releases/download/'
MODELS = {  # photo: slower and finer; fast: a small network, for video
    'photo': (RELEASES + 'v0.1.0/RealESRGAN_x4plus.pth', '4fa0d38905f75ac06eb49a7951b426670021be3018265fd191d2125df9d682f1'),
    'fast': (RELEASES + 'v0.2.5.0/realesr-general-x4v3.pth', '8dc7edb9ac80ccdc30c3a5dca6616509367f05fbc184ad95b731f05bece96292'),
}
VIDEO = ('.mp4', '.mov', '.mkv', '.webm')
TILE, EDGE = 384, 16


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


def stem(path):
    return os.path.splitext(os.path.basename(path))[0]


def weights(name):
    url, wanted = MODELS[name]
    folder = os.path.join(os.path.expanduser('~'), '.cache', 'crucible-colab')
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, url.rsplit('/', 1)[1])
    if not os.path.exists(path):
        urllib.request.urlretrieve(url, path + '.part')
        os.replace(path + '.part', path)
    if sha256(path) != wanted:
        os.remove(path)
        raise SystemExit('the model file is not the pinned one; it was deleted')
    return path


class Upscaler:
    def __init__(self, name, scale):
        import torch
        from spandrel import ModelLoader
        self.torch, self.scale = torch, scale
        self.device = 'cuda' if torch.cuda.is_available() else 'cpu'
        self.model = ModelLoader().load_from_file(weights(name)).to(self.device).eval()
        if self.device == 'cuda':
            self.model = self.model.half()
        self.net = self.model.scale

    def __call__(self, picture):
        """An H x W x 3 uint8 array in, the larger one out. Tiles keep the memory small; their edges overlap."""
        torch, net = self.torch, self.net
        x = torch.from_numpy(picture).to(self.device).permute(2, 0, 1)[None]
        x = (x.half() if self.device == 'cuda' else x.float()) / 255
        _, _, h, w = x.shape
        out = torch.zeros((1, 3, h * net, w * net), dtype=x.dtype, device=self.device)
        with torch.inference_mode():
            for top in range(0, h, TILE):
                for left in range(0, w, TILE):
                    bottom, right = min(top + TILE, h), min(left + TILE, w)
                    t, l = max(0, top - EDGE), max(0, left - EDGE)
                    done = self.model(x[:, :, t:min(h, bottom + EDGE), l:min(w, right + EDGE)])
                    out[:, :, top * net:bottom * net, left * net:right * net] = done[:, :, (top - t) * net:(bottom - t) * net, (left - l) * net:(right - l) * net]
            if self.scale != net:
                out = torch.nn.functional.interpolate(out.float(), size=(h * self.scale, w * self.scale), mode='bicubic', antialias=True)
        return (out[0].float().clamp(0, 1) * 255).round().byte().permute(1, 2, 0).cpu().numpy()


def run(*argv):
    done = subprocess.run(argv, capture_output=True, text=True)
    if done.returncode:
        raise SystemExit('%s failed: %s' % (argv[0], done.stderr.strip()[-400:]))
    return done.stdout


def video(source, up, a, state, save):
    import numpy as np
    info = json.loads(run('ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate,avg_frame_rate', '-of', 'json', source))['streams'][0]
    rate = info['avg_frame_rate'] if not info['avg_frame_rate'].startswith('0') else info['r_frame_rate']
    # One decoded frame tells the size after rotation, which the stream's own width and height do not.
    first = subprocess.run(['ffmpeg', '-v', 'error', '-i', source, '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'ppm', '-'], capture_output=True).stdout
    w, h = map(int, re.match(rb'P6\s+(\d+)\s+(\d+)', first).groups())
    size = w * h * 3
    reader = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', source, '-map', '0:v:0', '-fps_mode', 'cfr', '-r', rate, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    for _ in range(state['frames']):
        reader.stdout.read(size)
    W, H = w * a.scale, h * a.scale
    while True:
        frames = []
        while len(frames) < a.checkpoint_every:
            raw = reader.stdout.read(size)
            if len(raw) < size:
                break
            frames.append(raw)
        if not frames:
            break
        name = 'piece-%05d.mp4' % len(state['pieces'])
        path = os.path.join(a.checkpoint_dir, name)
        writer = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % (W, H), '-r', rate, '-i', '-',
                                   '-vf', 'crop=trunc(iw/2)*2:trunc(ih/2)*2,scale=out_color_matrix=bt709', '-c:v', 'libx264', '-crf', '16', '-preset', 'fast', '-pix_fmt', 'yuv420p',
                                   '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', path + '.part.mp4'], stdin=subprocess.PIPE)
        for raw in frames:
            writer.stdin.write(up(np.frombuffer(raw, np.uint8).reshape(h, w, 3).copy()).tobytes())
        writer.stdin.close()
        if writer.wait():
            raise SystemExit('ffmpeg could not write a piece of the video')
        os.replace(path + '.part.mp4', path)
        state['pieces'].append(name)
        state['frames'] += len(frames)
        save()
        print('PROGRESS %d frames' % state['frames'], flush=True)
        if a.fail_at_step is not None and len(state['pieces']) >= a.fail_at_step:
            reader.kill()
            return False
    if reader.wait() or not state['pieces']:
        raise SystemExit('ffmpeg could not read the video')
    listing = os.path.join(a.checkpoint_dir, 'pieces.txt')
    write_atomic(listing, ''.join("file '%s'\n" % n for n in state['pieces']))
    target = os.path.join(a.out, 'upscaled.mp4')
    run('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-i', listing, '-i', source, '-map', '0:v:0', '-map', '1:a?', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', target)
    state['files'] = ['upscaled.mp4']
    return True


def pictures(sources, up, a, state, save):
    import numpy as np
    from PIL import Image, ImageOps
    for source in sources:
        name = '%s-x%d.png' % (stem(source), a.scale)
        if name in state['files']:
            continue
        picture = np.array(ImageOps.exif_transpose(Image.open(source)).convert('RGB'))
        path = os.path.join(a.checkpoint_dir, name)
        Image.fromarray(up(picture)).save(path + '.part', format='PNG')
        os.replace(path + '.part', path)
        state['files'].append(name)
        save()
        print('PROGRESS %d/%d pictures' % (len(state['files']), len(sources)), flush=True)
        if a.fail_at_step is not None and len(state['files']) >= a.fail_at_step and len(state['files']) < len(sources):
            return False
    for name in state['files']:
        with open(os.path.join(a.checkpoint_dir, name), 'rb') as have, open(os.path.join(a.out, name), 'wb') as want:
            want.write(have.read())
    return True


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--input', required=True, action='append')
    p.add_argument('--checkpoint-dir', required=True)
    p.add_argument('--out', required=True)
    p.add_argument('--model', choices=sorted(MODELS), default='photo')
    p.add_argument('--scale', type=int, choices=(2, 4), default=2)
    p.add_argument('--checkpoint-every', type=int, default=120, help='video frames in one piece')
    p.add_argument('--fail-at-step', type=int, default=None, help='stop with exit 75 after this many pieces or pictures (a test)')
    a = p.parse_args()
    films = [i for i in a.input if i.lower().endswith(VIDEO)]
    if a.checkpoint_every < 1 or (films and len(a.input) > 1) or len({stem(i) for i in a.input}) < len(a.input):
        p.error('one video, or any number of pictures with names of their own; --checkpoint-every of 1 or more')
    began = time.monotonic()
    source = {'inputs': [sha256(i) for i in a.input], 'model': a.model, 'scale': a.scale}
    ckpt = os.path.join(a.checkpoint_dir, 'ckpt.json')
    state = dict(source, frames=0, pieces=[], files=[])
    resumed = False
    if os.path.exists(ckpt):
        with open(ckpt, encoding='utf-8') as handle:
            state = json.load(handle)
        if {k: state.get(k) for k in source} != source:
            print('the checkpoint is from other files or settings', file=sys.stderr)
            return 3
        resumed = True
    up = Upscaler(a.model, a.scale)
    save = lambda: write_atomic(ckpt, json.dumps(state))
    if not (video(films[0], up, a, state, save) if films else pictures(a.input, up, a, state, save)):
        return 75
    write_atomic(os.path.join(a.out, 'result.json'), json.dumps({
        'files': state['files'], 'model': a.model, 'scale': a.scale, 'device': 'gpu' if up.device == 'cuda' else 'cpu', 'frames': state['frames'] or None,
        'resumed': resumed, 'runtime_seconds': round(time.monotonic() - began, 1)}, indent=2) + '\n')
    return 0


if __name__ == '__main__':
    sys.exit(main())
