#!/bin/sh
# Actual renderer used for this build. Pass alternate offline file renderer as R if needed.
set -eu
cd "$(dirname "$0")";p=$(pwd);R=${R:-${HOUSE_RENDERER_DIR:?Set HOUSE_RENDERER_DIR to your local capture-helper directory}/render-page.sh}
mkdir -p evidence shots
render(){ runner="$R";test "$1" != "ui-proof" || runner="$p/qa-long.sh"; "$runner" "$p/index.html" "$2" "$3" "$p/evidence/tmp.png" "$4" "$p/$5" >"$p/evidence/tmp.log" 2>&1; grep -E 'Document title:|^js:' "$p/evidence/tmp.log" || :; python -c 'from PIL import Image;import sys;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=77,method=3)' "$p/evidence/tmp.png" "$p/shots/$1.webp"; }
if test "${ROOMS_ONLY:-0}" = 0; then
for wh in 360x740 390x844 720x900 1440x900 1200x560 1920x940 844x390; do render "$wh" "${wh%x*}" "${wh#*x}" 500 viewport.js; done
fi
for id in front living flex kitchen service stair main sleep bath; do
mode=couple;case "$id" in living|sleep) mode=family;; flex) mode=grandparents;; esac
printf "document.dispatchEvent(new Event('pointerdown',{bubbles:true}));document.querySelector('[data-mode=%s]').click();document.getElementById('jump').value='%s';document.getElementById('jump').dispatchEvent(new Event('change'));document.getElementById('still').decode().then(()=>document.title='ROOM '+document.getElementById('room').textContent+' '+document.getElementById('still').naturalWidth).catch(()=>document.title='FAIL room picture');" "$mode" "$id" > evidence/tmp.js
render "room-$id" 1440 900 450 evidence/tmp.js
done
test "${ROOMS_ONLY:-0}" = 0 || exit 0
render "ui-proof" 900 705 1700 verify-ui.js
printf "document.querySelector('[data-mode=grandparents]').click();document.getElementById('jump').value='flex';document.getElementById('jump').dispatchEvent(new Event('change'));document.getElementById('enquire').click();document.getElementById('use').value='To live in';document.getElementById('use').dispatchEvent(new Event('change'));document.title='ENQUIRY: real choices; no recipient';" > evidence/tmp.js
render "enquiry" 1200 900 450 evidence/tmp.js
