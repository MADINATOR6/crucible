#!/bin/sh
# Optional local authoring step. Never run by index.html.
set -eu
cd "$(dirname "$0")"
mkdir -p .walk-build views
python3 build-plan.py
WALK_BUILD=.walk-build node compile-rays.cjs
c++ -std=c++17 -O3 render-clean.cpp -o .walk-build/render
WALK_BUILD=.walk-build OUTDIR=.walk-build .walk-build/render all all
OUTDIR=.walk-build python3 export-views.py
