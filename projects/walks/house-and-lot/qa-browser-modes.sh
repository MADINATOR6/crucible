#!/bin/sh
# Exercise the real Qt engine settings before the page loads; no production instrumentation.
set -eu
cd "$(dirname "$0")"; P=$(pwd); src=${HOUSE_RENDERER_DIR:?Set HOUSE_RENDERER_DIR to your local capture-helper directory}
mkdir -p evidence shots
D=$(mktemp -d "$P/evidence/qtmode.XXXX");trap 'rm -rf "$D"' EXIT
cp "$src/render-page.sh" "$D/"
python - "$src/render-page.py" "$D/render-page.py" <<'PY'
from pathlib import Path
import sys
src=Path(sys.argv[1]).read_text().replace('view.resize(int(width),int(height))',"""settings=func(web,'_ZNK14QWebEnginePage8settingsEv',[ptr],ptr)(pageptr)
if os.environ.get('HOUSE_NO_JS')=='1':func(web,'_ZN18QWebEngineSettings12setAttributeENS_12WebAttributeEb',[ptr,ctypes.c_int,ctypes.c_bool])(settings,1,False)
view.resize(int(width),int(height))""");Path(sys.argv[2]).write_text(src)
PY
HOUSE_NO_JS=1 "$D/render-page.sh" "$P/index.html" 390 844 "$D/no-js.png" 1400 >"$D/nojs.log" 2>&1
sed -i 's/--disable-gpu /--disable-gpu --force-prefers-reduced-motion /' "$D/render-page.sh"
printf "document.title=(matchMedia('(prefers-reduced-motion: reduce)').matches && document.getElementById('room').textContent==='Carport'?'PASS':'FAIL')+' reduced motion sample stayed off';" >"$D/reduced.js"
"$D/render-page.sh" "$P/index.html" 390 844 "$D/reduced.png" 1900 "$D/reduced.js" >"$D/reduced.log" 2>&1
grep 'Document title:' "$D/nojs.log" "$D/reduced.log"

python - "$D" "$P/shots" <<'PY'
from PIL import Image
from pathlib import Path
import sys
for key in ("no-js","reduced"):
 Image.open(Path(sys.argv[1])/(key+".png")).convert("RGB").save(Path(sys.argv[2])/(key+".webp"), quality=77, method=3)
PY
