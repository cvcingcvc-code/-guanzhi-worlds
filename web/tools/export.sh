#!/usr/bin/env bash
# One offline shot yields a pair of independently verifiable GLB files. Use only on the authorized cloud.
set -euo pipefail
if [ "$#" != 2 ]; then echo 'Usage: web/tools/export.sh S85 build/export/S85' >&2; exit 2; fi
project="$1"
out="$2"
test ! -e "$out"
test -f "checkpoints/$project.blend"
test -f build/visibility.so
scripts/cloud.sh web/tools/extract.py "$project" "$out"
scripts/cloud.sh web/tools/sightlines.py "$out"
for quality in fine light;do
  scripts/cloud.sh web/tools/batches.py "$out" "$quality"
  node web/tools/glb.mjs "$out/$quality" "$out/$quality.glb" "$out/$quality.json"
done
