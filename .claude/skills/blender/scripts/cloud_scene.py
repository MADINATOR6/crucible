"""Blender-side half of the Colab cloud render (run inside Blender, never on its own).

On the laptop:  blender -b --factory-startup --disable-autoexec <file.blend> --python cloud_scene.py -- pack <copy.blend> <info.json>
    Refuses linked libraries and any external file that cannot be packed, packs everything else into a
    NEW file (save_as_mainfile copy=True: the user's .blend is never written), and writes the scene's
    frame range and render settings to info.json.
On the VM (render.py runs after it in the same Blender):  CRUCIBLE_CLOUD_GPU=1 blender -b scene.blend --python cloud_scene.py --python render.py -- ...
    Turns on OptiX (else CUDA) for every GPU and stops with exit 4 when there is none, so a render
    never falls back to the CPU and quietly burns compute units.
"""
import json
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Data-block kinds that point at files on disk. Anything still unpacked after pack_all would be missing
# on the VM. ponytail: on-disk simulation/geometry-node bakes and point caches are not checked; bake into
# the file or skip cloud renders for those scenes.
EXTERNAL = ('images', 'fonts', 'sounds', 'volumes', 'movieclips', 'cache_files')


def _unpacked_files():
    found = []
    for kind in EXTERNAL:
        for block in getattr(bpy.data, kind):
            path = getattr(block, 'filepath', '')
            if not path or path == '<builtin>' or getattr(block, 'packed_file', None):
                continue
            if kind == 'images' and block.source not in ('FILE', 'SEQUENCE', 'MOVIE', 'TILED'):
                continue
            found.append('%s %s: %s' % (kind, block.name, path))
    # Image and movie strips in the sequencer point at files that pack_all does not pack.
    for scene in bpy.data.scenes:
        editor = scene.sequence_editor
        if editor is None:
            continue
        for strip in getattr(editor, 'strips_all', None) or getattr(editor, 'sequences_all', []):
            if strip.type in ('IMAGE', 'MOVIE'):
                found.append('sequencer %s strip %s: %s' % (strip.type.lower(), strip.name,
                                                             getattr(strip, 'filepath', '') or getattr(strip, 'directory', '')))
    return found


def pack(out_blend, info_path):
    import audit
    report = audit.safety()
    if report['counts']['linked_libraries']:
        print('LINKED libraries are not packed and would be missing on the VM: %s. Make them local '
              '(Object > Relations > Make Local > All) in a copy of the file first.'
              % ', '.join(lib['path'] for lib in report['linked_libraries']), flush=True)
        raise SystemExit(3)
    try:
        bpy.ops.file.pack_all()
    except RuntimeError as exc:  # a referenced file is gone
        print('UNPACKED %s' % str(exc).strip(), flush=True)
        raise SystemExit(3)
    missing = _unpacked_files()
    if missing:
        print('UNPACKED files would be missing on the VM (moved, deleted or not packable):\n  '
              + '\n  '.join(missing[:50]), flush=True)
        raise SystemExit(3)
    bpy.ops.wm.save_as_mainfile(filepath=out_blend, copy=True, compress=True)
    scene = bpy.context.scene
    render = scene.render
    info = {
        'scene': scene.name, 'frame_start': scene.frame_start, 'frame_end': scene.frame_end,
        'frame_step': max(1, scene.frame_step), 'engine': render.engine,
        'resolution': [render.resolution_x, render.resolution_y, render.resolution_percentage],
        'samples': getattr(scene.cycles, 'samples', None) if render.engine == 'CYCLES' else None,
        'safety': {k: v for k, v in report['counts'].items() if v},
    }
    with open(info_path, 'w', encoding='utf-8') as handle:
        json.dump(info, handle, indent=2)
    print('PACKED %s' % out_blend, flush=True)


def use_gpu():
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = kind
        except TypeError:
            continue
        prefs.get_devices()
        gpus = [d for d in prefs.devices if d.type == kind]
        for device in prefs.devices:
            device.use = device.type == kind
        # A cached device type can list devices that are not usable; Cycles then renders on the CPU.
        if gpus and prefs.has_active_device():
            print('GPU_DEVICES %s %s' % (kind, ', '.join(d.name for d in gpus)), flush=True)
            break
    else:
        print('NO GPU: Cycles found no OptiX or CUDA device; refusing a CPU render on a paid VM', flush=True)
        raise SystemExit(4)
    if bpy.context.scene.render.engine != 'CYCLES':
        print('WARN engine %s: only Cycles is tested on the cloud GPU' % bpy.context.scene.render.engine, flush=True)


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if os.environ.get('CRUCIBLE_CLOUD_GPU') == '1':
        use_gpu()
    elif len(argv) == 3 and argv[0] == 'pack':
        pack(os.path.abspath(argv[1]), os.path.abspath(argv[2]))
    else:
        raise SystemExit('usage: ... --python cloud_scene.py -- pack <copy.blend> <info.json>  (or CRUCIBLE_CLOUD_GPU=1 on the VM)')
