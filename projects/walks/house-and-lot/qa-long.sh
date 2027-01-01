#!/bin/sh
# Extra settle time after a script containing multiple asynchronous room-image decodes.
set -eu
p=$(CDPATH= cd -- "$(dirname "$0")" && pwd); src=${HOUSE_RENDERER_DIR:?Set HOUSE_RENDERER_DIR to your local capture-helper directory}
D=$(mktemp -d "$p/evidence/qalong.XXXX");trap 'rm -rf "$D"' EXIT
cp "$src/render-page.sh" "$D/render-page.sh"
sed 's/wait_ms+(500 if script else 0)/wait_ms+(6000 if script else 0)/' "$src/render-page.py" >"$D/render-page.py"
"$D/render-page.sh" "$@"
