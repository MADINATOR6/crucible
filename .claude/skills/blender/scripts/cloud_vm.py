"""Runs on the Colab VM through `colab exec -f cloud_vm.py --env CRUCIBLE_VM_MODE=start|poll|job`.

start: launches this file in job mode, detached (colab exec drops a call after ~30 s without output
       and its HTTP client times out on long calls, so nothing long runs inside exec), and returns.
poll:  prints every FRAME line of the job log, its last lines, and EXIT <code> once the job ended.
job:   installs official Blender (SHA-256 checked), checks the uploaded scene's SHA-256, then runs
       cloud_scene.py (GPU on, no CPU fallback) and render.py, which writes /content/frames/f_####.png.
Settings come from /content/job.json, written by cloud_render.py on the laptop.
"""
import hashlib
import json
import os
import subprocess
import sys
import time

VM = '/content'
LOG = os.path.join(VM, 'job.log')
BLENDER_URL = 'https://download.blender.org/release/Blender5.2/blender-5.2.3-linux-x64.tar.xz'
BLENDER_SHA = '78486c018b4443efe5e75ab54c290ed8c15abafd249b862c2c9ce2530a918eec'


def sha256(path):
    digest = hashlib.sha256()
    with open(path, 'rb') as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b''):
            digest.update(chunk)
    return digest.hexdigest()


def fetch(url, path, seconds):
    """Download url to path in a child process that is killed after `seconds`.

    One wall-clock bound covers the whole transfer (connect, headers, body, trailers), which
    socket timeouts cannot: a mirror trickling bytes resets them forever. Raises
    subprocess.TimeoutExpired at the deadline, CalledProcessError if the download itself fails.
    """
    if seconds <= 0:
        raise subprocess.TimeoutExpired('download', 0)
    subprocess.run([sys.executable, '-c', 'import sys, urllib.request; '
                    'urllib.request.urlretrieve(sys.argv[1], sys.argv[2])', url, path],
                   timeout=seconds, check=True)


def job():
    with open(os.path.join(VM, 'job.json'), encoding='utf-8') as handle:
        spec = json.load(handle)
    began = time.time()  # setup and the render share one deadline
    blender = os.path.join(VM, 'blender', 'blender')
    if not os.path.exists(blender):
        setup_began = time.time()
        archive = os.path.join(VM, 'blender.tar.xz')
        print('downloading Blender 5.2.3', flush=True)
        # The download shares the deadline too: a stalled or trickling mirror cannot outlive the cap.
        try:
            fetch(BLENDER_URL, archive, spec['deadline_seconds'] - (time.time() - began))
        except subprocess.TimeoutExpired:
            print('DEADLINE the unit cap ran out during the Blender download', flush=True)
            return 124
        if sha256(archive) != BLENDER_SHA:
            print('BLENDER CHECKSUM MISMATCH', flush=True)
            return 7
        os.makedirs(os.path.dirname(blender), exist_ok=True)
        subprocess.run(['tar', '-xf', archive, '-C', os.path.dirname(blender), '--strip-components=1'], check=True)
        subprocess.run('apt-get -qq install -y libxi6 libxkbcommon0 libsm6 libxrender1 libxxf86vm1 libgl1 '
                       '>/dev/null 2>&1', shell=True)
        print('SETUP_SECONDS %.0f' % (time.time() - setup_began), flush=True)
    scene = os.path.join(VM, 'scene.blend')
    if sha256(scene) != spec['sha256']:
        print('SCENE CHECKSUM MISMATCH: the upload is not the packed file the quote was made for', flush=True)
        return 7
    print('GPU ' + subprocess.run(['nvidia-smi', '--query-gpu=name,memory.total', '--format=csv,noheader'],
                                  capture_output=True, text=True).stdout.strip(), flush=True)
    argv = [blender, '-b'] + ([] if spec.get('trusted') else ['--disable-autoexec'])
    argv += ['--python-exit-code', '1', scene, '--python', os.path.join(VM, 'cloud_scene.py'),
             '--python', os.path.join(VM, 'render.py'), '--', '--output', os.path.join(VM, 'frames'),
             '--frames=' + ','.join(str(f) for f in spec['frames']), '--device', 'GPU', '--format', 'PNG',
             '--normal-priority'] + spec.get('render_args', [])
    env = dict(os.environ, CRUCIBLE_CLOUD_GPU='1')
    try:
        # The VM-side deadline stops the render even if the laptop that would stop the VM is gone.
        left = spec['deadline_seconds'] - (time.time() - began)
        if left <= 0:
            raise subprocess.TimeoutExpired(argv, 0)
        return subprocess.run(argv, env=env, timeout=left).returncode
    except subprocess.TimeoutExpired:
        print('DEADLINE the unit cap ran out on the VM', flush=True)
        return 124


def main(mode):
    if mode == 'start':
        log = open(LOG, 'w')
        subprocess.Popen([sys.executable, '-u', os.path.join(VM, 'cloud_vm.py')], stdout=log,
                         stderr=subprocess.STDOUT, cwd=VM, start_new_session=True,
                         env=dict(os.environ, CRUCIBLE_VM_MODE='job'))
        print('STARTED')
    elif mode == 'poll':
        text = open(LOG, errors='replace').read() if os.path.exists(LOG) else ''
        lines = text.splitlines()
        print('\n'.join(l for l in lines if l.startswith('FRAME ')))
        print('--- tail')
        print('\n'.join(lines[-15:]))
    elif mode == 'job':
        try:
            code = job()
        except Exception as exc:  # the laptop waits for EXIT, so every failure must still print one
            print('JOB ERROR %r' % exc, flush=True)
            code = 9
        print('EXIT %d' % code, flush=True)
    else:
        print('unknown CRUCIBLE_VM_MODE %r' % mode)


if __name__ == '__main__':
    main(os.environ.get('CRUCIBLE_VM_MODE', ''))
