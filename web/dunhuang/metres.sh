#!/usr/bin/env bash
# The geometry / projection proof can run before any production .blend is available.
set -euo pipefail
out=${1:?pass a new calibration directory}
python=${PYTHON:-python3}
base=web/dunhuang
"$python" "$base/calibrate.py" "$out"
"$python" "$base/export.py" "$out/rule.blend" "$out/rule-raw.glb" --rays 24
"$python" "$base/export.py" "$out/study.blend" "$out/study-raw.glb" --rays 24 --study
for key in rule study; do
  node "$base/pack.mjs" "$out/$key-raw.glb" "$out/$key.glb"
done
node "$base/calibrate.mjs" "$out"
