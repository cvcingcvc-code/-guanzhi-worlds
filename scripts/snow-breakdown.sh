#!/usr/bin/env bash
# Directly render the photographed palace comparisons in the active cloud project.
set -eu
root=${1:-build/breakdown-snow}
test ! -e "$root"
mkdir -p "$root"
section() {
  dst=$1
  project=$2
  shift 2
  scripts/cloud.sh scripts/plates.py "checkpoints/$project.blend" "$root/$dst" --frame 84 --width 960 --samples 8 --bounces 3 --no-blur "$@" >"$root/$dst.log" 2>&1
  scripts/cloud.sh scripts/audit_frames.py "$root/$dst"
}
section old S05-grey --mode clay --pose-from evidence/v3/S70/frames.jsonl --sun -115.46 14.16
section model S70 --mode clay --sun -115.46 14.16
section axis S70 --mode clear
section court S55 --mode clear
section porch S68 --mode clay
section tiles S68 --mode clear
scripts/cloud.sh scripts/check_lineup.py "$root"
