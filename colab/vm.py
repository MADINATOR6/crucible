"""Moves a job's files to and from a Colab machine and runs the job there, detached. Standard library only.

scripts/team/colab.mjs runs it here (`python3 -I colab/vm.py pack|unpack ...`) and on the Colab machine, through
`colab exec -f` with CRUCIBLE_VM_MODE:
start:  joins and checks the uploaded parts, unpacks them and starts mode job, detached. `colab exec` drops a call that
        prints nothing for 30 seconds, so nothing long runs inside it.
poll:   prints CRUCIBLE_STATE=running, or CRUCIBLE_EXIT=<code> once the job has ended, and the job's last lines.
fetch:  packs the folder named by CRUCIBLE_VM_WHAT (ckpt or out) into parts and prints one PART line for each.
job:    installs the pinned packages, runs the job within its deadline and prints its exit code. Then it waits for the
        results to be fetched, at most 15 minutes and never past the time the unit cap buys, and asks Colab to end this
        runtime, so that a machine whose caller is gone does not go on using units (best effort; colab.mjs always stops
        the session itself, and counts all the time until it is certain that it ended).
"""
import hashlib
import json
import os
import re
import shutil
import signal
import subprocess
import sys
import tarfile
import time

VM = os.environ.get('CRUCIBLE_VM_ROOT', '/content')
PART = 32 * 1024 * 1024  # the CLI holds a file in memory, in base64
LOG = os.path.join(VM, 'job.log')


def sha256(path):
    digest = hashlib.sha256()
    with open(path, 'rb') as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b''):
            digest.update(chunk)
    return digest.hexdigest()


def pack(prefix, folders):
    """folders ({name in the package: path}) as <prefix>.000, .001, ...; returns [[file name, SHA-256], ...]."""
    whole = prefix + '.tar'
    with tarfile.open(whole, 'w') as tar:
        for name, path in folders.items():
            # A file being written (.part) is not finished; the job writes under that name and renames.
            tar.add(path, arcname=name, filter=lambda m: None if '.part' in os.path.basename(m.name) or not (m.isfile() or m.isdir()) else m)
    parts = []
    with open(whole, 'rb') as source:
        while True:
            chunk = source.read(PART)
            if not chunk:
                break
            part = '%s.%03d' % (prefix, len(parts))
            with open(part, 'wb') as handle:
                handle.write(chunk)
            parts.append([os.path.basename(part), hashlib.sha256(chunk).hexdigest()])
    os.remove(whole)
    return parts


def unpack(folder, parts, target):
    """Checks every part, then unpacks into a new folder and moves what is in it into `target`."""
    whole = os.path.join(folder, 'joined.tar')
    with open(whole, 'wb') as out:
        for name, wanted in parts:
            path = os.path.join(folder, os.path.basename(name))
            if sha256(path) != wanted:
                raise ValueError('a part arrived damaged')
            with open(path, 'rb') as handle:
                shutil.copyfileobj(handle, out)
    fresh = os.path.join(target, '.unpacked')
    shutil.rmtree(fresh, ignore_errors=True)
    os.makedirs(fresh)
    with tarfile.open(whole) as tar:
        if not all(m.isfile() or m.isdir() for m in tar):
            raise ValueError('the package holds something other than files and folders')  # a link could lead to a file outside it
        tar.extractall(fresh, filter='data')  # refuses paths that lead out of the folder
    os.remove(whole)
    for name in os.listdir(fresh):
        there = os.path.join(target, name)
        if os.path.isdir(there):
            shutil.rmtree(there)
        os.replace(os.path.join(fresh, name), there)
    os.rmdir(fresh)


def job(spec):
    # By the clock too: the upload and the start before this took time from the same allowance.
    ends = min(time.time() + spec['deadline_seconds'], spec['deadline_at'])
    env = {k: v for k, v in os.environ.items() if not k.startswith('CRUCIBLE_VM_')}
    steps = [[sys.executable, os.path.join(VM, 'job.py')] + spec['argv']]
    if spec['packages']:
        steps.insert(0, [sys.executable, '-m', 'pip', 'install', '-q', '--no-input', '--disable-pip-version-check'] + spec['packages'])
    for step in steps:
        child = subprocess.Popen(step, cwd=VM, env=env, start_new_session=True)
        try:
            code = child.wait(timeout=max(1, ends - time.time()))
        except subprocess.TimeoutExpired:
            os.killpg(child.pid, signal.SIGKILL)
            child.wait()
            print('the time the unit cap buys is used up', flush=True)
            return 124
        if code:
            return code if step is steps[-1] else 70
    return 0


def stay(spec, now):
    """Seconds the machine waits after the job for its results to be fetched, never past the time the unit cap buys."""
    return max(0, min(900, spec.get('release_at', 0) - now))


def main(mode):
    if mode == 'start':
        with open(os.path.join(VM, 'job.json'), encoding='utf-8') as handle:
            spec = json.load(handle)
        unpack(VM, spec['parts'], VM)
        for name in ('ckpt', 'out'):
            os.makedirs(os.path.join(VM, name), exist_ok=True)
        with open(LOG, 'w') as log:
            subprocess.Popen([sys.executable, '-u', os.path.join(VM, 'vm.py')], stdout=log, stderr=subprocess.STDOUT, cwd=VM, start_new_session=True, env=dict(os.environ, CRUCIBLE_VM_MODE='job', CRUCIBLE_VM_ROOT=VM))
        print('CRUCIBLE_STATE=started')
    elif mode == 'poll':
        with open(LOG, errors='replace') as handle:
            text = handle.read()
        ended = re.findall(r'^CRUCIBLE_EXIT=(-?\d+)$', text, re.M)
        print('\n'.join('| ' + line[:300] for line in text.splitlines()[-12:]))
        print('CRUCIBLE_EXIT=%s' % ended[-1] if ended else 'CRUCIBLE_STATE=running')
    elif mode == 'fetch':
        what = os.environ['CRUCIBLE_VM_WHAT']
        for name, digest in pack(os.path.join(VM, 'fetch-' + what), {what: os.path.join(VM, what)}):
            print('PART %s %s' % (name, digest))
        print('CRUCIBLE_STATE=packed')
    elif mode == 'job':
        spec = {}
        try:
            with open(os.path.join(VM, 'job.json'), encoding='utf-8') as handle:
                spec = json.load(handle)
            code = job(spec)
        except Exception as exc:  # the caller waits for the code, so every failure must still print one
            print('job error: %r' % exc, flush=True)
            code = 71
        print('CRUCIBLE_EXIT=%d' % code, flush=True)
        if VM == '/content':
            time.sleep(stay(spec, time.time()))
            from google.colab import runtime  # only on Colab
            runtime.unassign()
    else:
        raise SystemExit('unknown CRUCIBLE_VM_MODE %r' % mode)


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'pack':  # pack <prefix> <name>=<path>...
        print(json.dumps(pack(sys.argv[2], dict(x.split('=', 1) for x in sys.argv[3:]))))
    elif len(sys.argv) > 1 and sys.argv[1] == 'unpack':  # unpack <folder of parts> <target> <json list of parts>
        unpack(sys.argv[2], json.loads(sys.argv[4]), sys.argv[3])
    else:
        main(os.environ.get('CRUCIBLE_VM_MODE', ''))
