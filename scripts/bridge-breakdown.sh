#!/usr/bin/env bash
# Same 960-pixel cameras. Use the verified S05 axial render from the earlier comparison.
set -eu
root=${1:-build/bridge-passes}
test ! -e "$root"
mkdir -p "$root"
section() {
  dst=$1
  project=$2
  shift 2
  scripts/cloud.sh scripts/plates.py "checkpoints/$project.blend" "$root/$dst" --frame 84 --width 960 --samples 8 --bounces 3 --no-blur "$@" >"$root/$dst.log" 2>&1
  scripts/cloud.sh scripts/audit_frames.py "$root/$dst"
}
cp -R showcase/breakdown/snow/old "$root/reference"
section early S05-grey --mode clay --pose-from evidence/v3/S95/frames.jsonl --sun -109.0 7.36
section arrival S95 --mode clay --sun -109.0 7.36
section clear S95 --mode clear
section inner S85 --mode clay --sun -115.46 14.16
scripts/cloud.sh scripts/check_lineup.py "$root" --bridge
