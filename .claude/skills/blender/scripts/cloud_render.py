"""Render a .blend on a Google Colab GPU from the laptop. Standard library only; run by scripts/blender-cloud.ps1.

1. Pack a copy of the .blend locally (cloud_scene.py; refuses linked libraries and missing files).
2. Quote compute units for the frames still missing locally and refuse above --max-units or the balance.
3. Start an L4 VM, else a T4 (one try each), upload, and start the render detached (cloud_vm.py).
4. Poll every --poll-seconds, download each finished frame as it lands, stop when the time-based
   spend reaches the cap.
5. Always stop the VM (finally), confirm it is gone, then check the frames (check_frames.py).
Frames live in --out; a rerun renders only the missing ones, and refuses when the .blend or the
settings changed since those frames were made (cloud-manifest.json), unless --allow-mismatch.

Exit codes: 0 done, 1 refused (cap, balance, mismatch), 2 usage, 3 cannot pack, 4 no GPU capacity,
5 the VM may still be running (stop it by hand), 6 render failed or frames failed the check.
"""
import argparse
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import check_frames  # noqa: E402
import crucible_blender as cb  # noqa: E402

# Compute units per hour on the user's Google AI Pro Colab plan, read from `colab usage` 2026-12-06.
# G4/A100 had no capacity and H100 is not on the plan; add them here once a rate is measured.
RATES = {'L4': 2.73, 'T4': 1.32}
# Rough default only: T4, 1920x1080, 512 samples, glass test scene (46.1 s). Pass --seconds-per-frame
# from a test frame of the real scene for a real quote.
DEFAULT_SECONDS_PER_FRAME = 46.1
OVERHEAD_SECONDS = 240  # VM start, Blender download and unpack, upload, stop: measured about 2-3 minutes
VM = '/content'
UPLOADS = ('cloud_vm.py', 'cloud_scene.py', 'render.py', 'crucible_blender.py')


class CloudError(Exception):
    pass


class NoCapacity(CloudError):
    pass


class Uncertain(CloudError):
    """A VM may exist that this run cannot see or stop: never fall back to another GPU, exit 5."""


def _command(exe):
    """A .py stand-in (used by the offline tests) runs under this Python."""
    return [sys.executable, '-I', exe] if exe.lower().endswith('.py') else [exe]


def colab_exe():
    exe = os.environ.get('CRUCIBLE_COLAB_EXE') or shutil.which('colab')
    if not exe:
        for name in ('colab.exe', 'colab'):
            candidate = os.path.join(os.path.expanduser('~'), '.local', 'bin', name)
            if os.path.exists(candidate):
                exe = candidate
                break
    if not exe:
        raise CloudError('colab CLI not found: `uv tool install google-colab-cli`, then `colab usage` once '
                         'in your own terminal to sign in (or set CRUCIBLE_COLAB_EXE)')
    return exe


def colab(args, timeout=600, check=True):
    try:
        done = subprocess.run(_command(colab_exe()) + args, capture_output=True, text=True, timeout=timeout,
                              encoding='utf-8', errors='replace')
    except subprocess.TimeoutExpired:
        if check:
            raise CloudError('colab %s did not answer in %d s' % (args[0], timeout))
        return 124, ''
    output = (done.stdout or '') + (done.stderr or '')
    if check and done.returncode:
        raise CloudError('colab %s failed (%d): %s' % (args[0], done.returncode, output.strip()[-800:]))
    return done.returncode, output


def sha256(path):
    digest = hashlib.sha256()
    with open(path, 'rb') as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b''):
            digest.update(chunk)
    return digest.hexdigest()


def pack(blender, blend, packed, info_path):
    argv = _command(blender) + ['-b', '--factory-startup', '--disable-autoexec', '--python-exit-code', '1', blend,
                                '--python', os.path.join(HERE, 'cloud_scene.py'), '--', 'pack', packed, info_path]
    done = subprocess.run(argv, capture_output=True, text=True, encoding='utf-8', errors='replace')
    keep = [l for l in (done.stdout + done.stderr).splitlines()
            if l.startswith(('LINKED', 'UNPACKED', 'PACKED', '  ', 'Error', 'Traceback'))]
    print('\n'.join(keep))
    if done.returncode or not os.path.exists(info_path):
        raise SystemExit(3)
    with open(info_path, encoding='utf-8') as handle:
        return json.load(handle)


def quote(frame_count, seconds_per_frame, gpus):
    seconds = OVERHEAD_SECONDS + frame_count * seconds_per_frame
    # The per-frame time is a T4 figure, so the L4 line is an upper bound (L4 is faster per frame).
    return {gpu: seconds / 3600 * RATES[gpu] for gpu in gpus}, seconds


def listing(timeout=120):
    """`colab sessions` text, or None when it cannot be read (then nothing can be confirmed)."""
    code, output = colab(['sessions'], timeout=timeout, check=False)
    return output if code == 0 else None


class Clock:
    """Spend so far from the moment `colab new` is called; every blocking call gets the time left."""
    STOP_SECONDS = 300  # kept back for `colab stop` (120 s) plus the final listing (120 s) and a margin

    def __init__(self, cap):
        self.cap, self.began, self.rate = cap, time.time(), max(RATES.values())

    def spent(self):
        return (time.time() - self.began) / 3600 * self.rate

    def left(self, wanted):
        seconds = (self.cap - self.spent()) * 3600 / self.rate - self.STOP_SECONDS
        if seconds <= 0:
            raise CloudError('CAP about %.2f of %.2f units spent: stopping the VM' % (self.spent(), self.cap))
        return min(wanted, seconds)


def _new_lines(listed, before):
    return set(listed.splitlines()) - set(before.splitlines())


def start_vm(session, gpus, clock, state):
    """state['before'] is the listing before any `new`; state['attempted'] turns cleanup on."""
    before = listing()
    if before is None:
        raise CloudError('`colab sessions` failed, so a new VM could not be confirmed or stopped; nothing started')
    if session in before:
        raise CloudError('a session named %s already exists; pick another -Session' % session)
    state['before'] = before
    for gpu in gpus:
        clock.rate = RATES[gpu]
        print('starting a %s VM (%s) ...' % (gpu, session), flush=True)
        timeout = clock.left(600)  # may raise at the cap: before `attempted`, so no stop runs for nothing
        state['attempted'] = True
        code, output = colab(['new', '-s', session, '--gpu', gpu], timeout=timeout, check=False)
        after = listing(clock.left(120))
        if after is None:
            raise Uncertain('`colab sessions` failed after `colab new`; a VM may exist')
        if code == 0 and session in after:
            return gpu
        print('  no %s: %s' % (gpu, output.strip()[-300:] or 'exit %d' % code), flush=True)
        if session in after or _new_lines(after, before):  # a failed `new` can still leave a billable VM
            raise Uncertain('`colab new` failed but a new session is listed:\n%s' % after)
        # Only a definite refusal moves on to the next GPU; a timeout may still be allocating one.
        if code == 124 or not re.search(r'capacit|unavailable|503', output.replace(session, ''), re.I):
            raise Uncertain('`colab new` ended unclearly (exit %d); not trying another GPU' % code)
    raise NoCapacity('NO GPU capacity for %s right now; try again later or another --gpu' % ','.join(gpus))


def render_on_vm(args, session, gpus, clock, out, packed, job, state):
    gpu = start_vm(session, gpus, clock, state)
    colab(['upload', '-s', session, packed, VM + '/scene.blend'], timeout=clock.left(3600))
    for name in UPLOADS:
        colab(['upload', '-s', session, os.path.join(HERE, name), VM + '/' + name], timeout=clock.left(600))
    # Written last so the VM's deadline (setup and Blender together) is what is really left of the cap.
    job['deadline_seconds'] = int(clock.left(10 ** 9)) - 120
    with open(os.path.join(out, 'cloud-job.json'), 'w', encoding='utf-8') as handle:
        json.dump(job, handle)
    colab(['upload', '-s', session, os.path.join(out, 'cloud-job.json'), VM + '/job.json'], timeout=clock.left(600))
    vm_script = os.path.join(HERE, 'cloud_vm.py')
    colab(['exec', '-s', session, '--timeout', '120', '--env', 'CRUCIBLE_VM_MODE=start', '-f', vm_script],
          timeout=clock.left(300))
    fetched, failures = set(), 0
    while True:
        time.sleep(min(args.poll_seconds, clock.left(args.poll_seconds)))
        code, log = colab(['exec', '-s', session, '--timeout', '120', '--env', 'CRUCIBLE_VM_MODE=poll',
                           '-f', vm_script], timeout=clock.left(300), check=False)
        if code:
            failures += 1
            print('poll failed (%d/3): %s' % (failures, log.strip()[-200:]))
            if failures >= 3:
                raise CloudError('the VM stopped answering')
            continue
        failures = 0
        for frame in sorted({int(m) for m in re.findall(r'^FRAME (-?\d+) ', log, re.M)} - fetched):
            name = os.path.basename(cb.frame_path(out, 'f_', frame, 'png'))
            part = os.path.join(out, '.part-' + name)  # keeps .png, so is_complete checks the PNG end marker
            colab(['download', '-s', session, VM + '/frames/' + name, part], timeout=clock.left(600))
            if not cb.is_complete(part):
                os.remove(part)
                raise CloudError('downloaded %s is incomplete' % name)
            os.replace(part, os.path.join(out, name))
            fetched.add(frame)
        print('%d/%d frames here, about %.2f units spent' % (len(fetched), len(job['frames']), clock.spent()),
              flush=True)
        ended = re.search(r'^EXIT (-?\d+)', log, re.M)
        if ended:
            if int(ended.group(1)):
                print('RENDER FAILED on the VM (exit %s); last log lines:\n%s'
                      % (ended.group(1), log.split('--- tail')[-1].strip()))
                return 6
            return 0


def run(args):
    blend = os.path.abspath(args.blend)
    out = os.path.abspath(args.out)
    os.makedirs(out, exist_ok=True)
    gpus = [g.strip().upper() for g in args.gpu.split(',') if g.strip()]
    unknown = [g for g in gpus if g not in RATES]
    if not gpus or unknown:
        raise SystemExit('unknown --gpu %s; measured rates exist for %s' % (','.join(unknown), ', '.join(RATES)))
    packed = os.path.join(out, 'cloud-packed.blend')
    if os.path.normcase(os.path.realpath(blend)) == os.path.normcase(os.path.realpath(packed)):
        print('-Blend is this folder\'s own packed copy; pass the original .blend')
        return 2
    lock = os.path.join(out, 'cloud.lock')
    try:
        os.close(os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY))
    except FileExistsError:
        print('LOCKED another cloud run is using %s (delete cloud.lock if none is)' % out)
        return 1
    try:
        return _run_locked(args, blend, out, gpus, packed)
    finally:
        os.remove(lock)


def _run_locked(args, blend, out, gpus, packed):
    # 1. Pack once per source version; a rerun on the same .blend reuses the packed copy.
    source = {'source': os.path.normcase(os.path.realpath(blend)), 'source_sha256': sha256(blend)}
    manifest_path = os.path.join(out, 'cloud-manifest.json')
    previous = {}
    if os.path.exists(manifest_path):
        with open(manifest_path, encoding='utf-8') as handle:
            previous = json.load(handle)
    info_path = os.path.join(out, 'cloud-info.json')
    same_source = all(previous.get(k) == v for k, v in source.items())
    if same_source and os.path.exists(packed) and os.path.exists(info_path) \
            and sha256(packed) == previous.get('packed_sha256'):
        with open(info_path, encoding='utf-8') as handle:
            info = json.load(handle)
    else:
        info = pack(args.blender, blend, packed, info_path)
    if info.get('safety'):
        print('NOTE the file holds %s; the VM renders with auto-run %s'
              % (info['safety'], 'ON (-TrustedFile)' if args.trusted_file else 'off'))

    frames = cb.parse_frames(args.frames) if args.frames else list(
        range(info['frame_start'], info['frame_end'] + 1, info['frame_step']))
    render_args = []
    if args.samples:
        render_args += ['--samples', str(args.samples)]
    if args.percent:
        render_args += ['--percent', str(args.percent)]
    manifest = dict(source, packed_sha256=sha256(packed), render_args=render_args, trusted=bool(args.trusted_file))
    existing = [n for n in os.listdir(out) if re.match(r'^f_-?\d+\.png$', n, re.I)]
    changed = sorted(k for k in ('source', 'source_sha256', 'packed_sha256', 'render_args', 'trusted')
                     if previous.get(k) != manifest[k])
    if existing and changed and not args.allow_mismatch:
        print('MISMATCH %s: the frames in %s were not made from this .blend with these settings. Use a new -Out '
              'folder, or -AllowMismatch if the change cannot affect them.'
              % (', '.join(changed) if previous else 'no cloud-manifest.json', out))
        return 1
    missing = [f for f in frames if not cb.is_complete(cb.frame_path(out, 'f_', f, 'png'))]
    print('frames %d requested, %d already here, %d to render' % (len(frames), len(frames) - len(missing), len(missing)))
    if not missing:
        return check(out, frames)

    # 2. Quote and refuse before anything is started.
    spf = args.seconds_per_frame or DEFAULT_SECONDS_PER_FRAME
    units, seconds = quote(len(missing), spf, gpus)
    print('QUOTE %d frames x %.1f s/frame (%s) + %d s overhead = %.0f min; units: %s; cap %.2f'
          % (len(missing), spf, 'given' if args.seconds_per_frame else 'rough T4 default', OVERHEAD_SECONDS,
             seconds / 60, ', '.join('%s %.2f' % kv for kv in units.items()), args.max_units))
    if max(units.values()) > args.max_units:
        print('OVER CAP: raise -MaxUnits after the user approves the quote, or render fewer frames')
        return 1
    if args.quote_only:
        return 0
    _, usage = colab(['usage'])
    balance = re.search(r'balance:\s*(-?[\d.]+)', usage)
    if not balance or float(balance.group(1)) < args.max_units:
        print('BALANCE %s is unreadable or below the cap %.2f' % (balance.group(1) if balance else '?', args.max_units))
        return 1
    active = re.search(r'Active assignments:\s*(\d+)', usage)
    if active and int(active.group(1)):
        print('WARN %s VM(s) already running on this account and billing; `colab sessions` lists them'
              % active.group(1))

    # 3-5. Start, render, download, always stop.
    # Unique per run, so two runs started together never share (and stop) one name.
    session = args.session or 'crucible-%s-%s' % (time.strftime('%Y%m%d-%H%M%S'), os.urandom(3).hex())
    with open(manifest_path, 'w', encoding='utf-8') as handle:
        json.dump(manifest, handle, indent=2)
    job = {'sha256': manifest['packed_sha256'], 'frames': missing, 'render_args': render_args,
           'trusted': manifest['trusted']}
    clock = Clock(args.max_units)
    result = 6
    state = {'attempted': False, 'before': ''}
    try:
        result = render_on_vm(args, session, gpus, clock, out, packed, job, state)
    except NoCapacity as exc:
        print(exc)
        result = 4
    except Uncertain as exc:
        print('ERROR %s' % exc)
        result = 5
    except CloudError as exc:
        print('ERROR %s' % exc)
    finally:
        # Only once this run called `new` (never someone else's session), even after Ctrl-C or no capacity:
        # a timed-out `new` can still have made a VM. Colab may list it as "[?] endpoint" without the
        # name, so every session that appeared since the snapshot must be gone.
        listed = None
        if state['attempted']:
            colab(['stop', '-s', session], timeout=120, check=False)
            listed = listing()
        if state['attempted'] and (listed is None or session in listed or _new_lines(listed, state['before'])):
            print('WARNING a VM from this run may still be running and billing: run `colab sessions`, then '
                  '`colab stop -s <name>` (this run used %s)' % session)
            result = 5
        elif state['attempted']:
            print('no VM left; about %.2f units used in %.1f min' % (clock.spent(), (time.time() - clock.began) / 60))
    if result in (0, 6):
        return result or check(out, frames)
    return result


def check(out, frames):
    return 0 if check_frames.main(['--dir', out, '--frames=' + ','.join(str(f) for f in frames)]) == 0 else 6


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--blend', required=True)
    parser.add_argument('--out', required=True, help='frame folder; a rerun renders only missing frames')
    parser.add_argument('--blender', required=True, help='local Blender, used only to pack a copy')
    parser.add_argument('--max-units', type=float, required=True, help='hard cap in Colab compute units')
    parser.add_argument('--frames', help='e.g. 1-240; default: the scene range')
    parser.add_argument('--gpu', default='L4,T4', help='tried in order, one attempt each')
    parser.add_argument('--seconds-per-frame', type=float, help='from a test frame; default: rough T4 figure')
    parser.add_argument('--samples', type=int)
    parser.add_argument('--percent', type=int)
    parser.add_argument('--session', help='Colab session name; default crucible-<time>')
    parser.add_argument('--poll-seconds', type=float, default=20)
    parser.add_argument('--quote-only', action='store_true')
    parser.add_argument('--trusted-file', action='store_true', help='auto-run on (your own file with scripted drivers)')
    parser.add_argument('--allow-mismatch', action='store_true')
    args = parser.parse_args(argv)
    if not math.isfinite(args.max_units) or args.max_units <= 0:
        parser.error('--max-units must be above 0')
    try:
        return run(args)
    except (CloudError, ValueError) as exc:
        print('ERROR %s' % exc)
        return 2


if __name__ == '__main__':
    sys.exit(main())
