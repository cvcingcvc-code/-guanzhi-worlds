#!/usr/bin/env bash
# Run from repository root after scripts/setup-web.sh, on the authorized cloud.
set -euo pipefail
out=${1:?pass a new verification directory}
assets=${2:-web/dunhuang/assets}
python=${PYTHON:-python3}
base=web/dunhuang
test -f "$assets/catalog.json"
mkdir -p "$(dirname "$out")"
mkdir "$out"
web/node_modules/.bin/tsc --noEmit -p "$base/tsconfig.json"
node "$base/build.mjs" "$out/site" "$assets"
"$python" "$base/package.py" "$out/site" "$out/dunhuang.zip" "$out/readback"
"$python" "$base/package.py" "$out/site" "$out/duplicate.zip" "$out/duplicate"
cmp "$out/dunhuang.zip" "$out/duplicate.zip"
node "$base/test.mjs" "$out/readback/dunhuang" "$out/checks"
if test -f "$out/readback/dunhuang/mural.js"; then
    node "$base/test-mural.mjs" "$out/readback/dunhuang" "$out/mural"
fi
