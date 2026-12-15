#!/usr/bin/env bash
# Pair a Cycles master with its short presentation cut. Process new outputs only.
set -euo pipefail
if [ "$#" -lt 7 ] || [ "$#" -gt 9 ];then
  echo 'usage: scripts/print-take.sh raw-frames edition-folder work-dir track.json anchors.json profile title [first [count]]' >&2
  exit 2
fi
src=$1
edition=$2
work=$3
track=$4
anchors=$5
profile=$6
name=$7
first=${8:-1}
count=${9:-168}
test ! -e "$edition"
test ! -e "$work"
test -f "$track"
test -f "$anchors"
scripts/cloud.sh scripts/finish.py "$src" "$work" "$profile"
encode_take() {
  scripts/cloud.sh scripts/master.py "$1" "$2" "$3" "$count" --first "$first" --trajectory "$track"
  scripts/cloud.sh scripts/verify_take.py "$2" "$3.mp4" "$track" --out "$2/check.json"
  scripts/cloud.sh scripts/flow.py "$2/$3.mp4" "$2/flow.json"
}
encode_take "$work" "$edition" "$name"
encode_take "$src" "$edition/source" "$name-raw"
scripts/cloud.sh scripts/verify_print.py "$edition/source" "$edition" "$edition/receipt.json" --track "$track"
if [ "$count" -ge 12 ];then
  scripts/cloud.sh scripts/timegrid.py "$edition" "$edition/review"
fi
for path in "$edition" "$edition/source"; do
  scripts/cloud.sh scripts/material_motion.py "$path" "$track" "$anchors" "$path/surfaces"
done
