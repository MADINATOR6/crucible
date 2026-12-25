#!/bin/sh
set -eu
cd "$(dirname "$0")"
export MAGICK_THREAD_LIMIT=1
for f in checks/scene-?-?.jpg; do
 [ -f "$f" ] || continue
 n=$(basename "$f" .jpg | cut -c7-)
 convert "$f" -statistic Median 3x3 -selective-blur 0x0.72+10% -quality 83 "pictures/view-$n.webp"
done
