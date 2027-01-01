#!/bin/sh
# Build-time only: Blender CPU (2 threads), Node, Python + Pillow/SciPy.
set -eu
cd "$(dirname "$0")"
node make-data.mjs; node export-scene.cjs
for mode in couple family grandparents; do
 rooms=flex,living,sleep
 if test "$mode" = couple; then rooms=all; fi
 blender -b -t 2 -P render.py -- "$mode" "$rooms"
done
OPENBLAS_NUM_THREADS=1 python finish-pictures.py
