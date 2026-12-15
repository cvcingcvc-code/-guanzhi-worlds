#!/usr/bin/env bash
# Build one or more reference layers sequentially. No external resources or submissions.
set -euo pipefail
if (( $# < 2 ));then echo 'Usage: web/tools/relight.sh build/lights J56 J82 J83 S55 S55front S82 S85' >&2;exit 2;fi
out="$1"
shift
mkdir -p "$out"
for plate in "$@";do
  case "$plate" in
    S85) project=S85; params=(--scale .85 --width 1152 --samples 12) ;;
    S85front) project=S85; params=(--layer ground --scale 1 --width 1664 --samples 20) ;;
    S55front) project=S55; params=(--layer full --scale 1 --width 1600 --samples 18) ;;
    J56front|J70front|J82front) project="${plate%front}";params=(--layer full --scale 1 --width 1664 --samples 20) ;;
    J83) project=J83;params=(--scale .8 --width 1024 --samples 18) ;;
    J56) project=J56;params=(--scale .8 --width 1088 --samples 12) ;;
    S55|S82|J70|J80|J82) project="$plate";params=(--scale .8 --width 1024 --samples 12) ;;
    *) echo "Unsupported plate $plate" >&2; exit 2 ;;
  esac
  test ! -e "$out/$plate"
  echo "Starting $plate"
  nice -n 6 scripts/cloud.sh web/tools/light_pass.py "$project" "$out/$plate" "${params[@]}" >"$out/$plate.log" 2>&1 || {
    tail -7 "$out/$plate.log" >&2;exit 1;
  }
  scripts/cloud.sh scripts/audit_frames.py "$out/$plate"
done
