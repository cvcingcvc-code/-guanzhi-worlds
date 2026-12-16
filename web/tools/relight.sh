#!/usr/bin/env bash
# Build one or more reference layers sequentially. No external resources or submissions.
set -euo pipefail
if (( $# < 2 ));then echo 'Usage: web/tools/relight.sh build/lights J56B J56front J56sky J133edge J133front J133sky J133 J133quay J134front J134sky J134 J134quay J91front J91sky J91 J91quay J92front J92sky J92 J92quay J82 J82front J82quay J82sky J83 S55 S55front S82stone S82rail S85B' >&2;exit 2;fi
out="$1"
shift
mkdir -p "$out"
for plate in "$@";do
  case "$plate" in
    S85|S85B) project=S85; params=(--scale .85 --width 1152 --samples 12) ;;
    S85front) project=S85; params=(--layer ground --scale 1 --width 1664 --samples 20) ;;
    S55front) project=S55; params=(--layer full --scale 1 --width 1600 --samples 18) ;;
    J56front|J70front|J82front|J91front|J92front|J133front|J134front) project="${plate%front}";params=(--layer full --scale 1 --width 1664 --samples 20) ;;
    J83) project=J83;params=(--scale .8 --width 1024 --samples 18) ;;
    J56|J56B|J91|J133) project="${plate%B}";params=(--scale .8 --width 1088 --samples 12) ;;
    J56sky|J82sky|J91sky|J92sky|J133sky|J134sky) project="${plate%sky}";params=(--layer sky --scale .8 --width 416 --samples 4) ;;
    J133edge) project=J133;params=(--scale .8 --width 1088 --samples 12 --restore-coping) ;;
    J91quay|J133quay) project="${plate%quay}";params=(--scale .8 --width 1088 --samples 12 --open-arch) ;;
    J82quay|J92quay|J134quay) project="${plate%quay}";params=(--scale .8 --width 1024 --samples 12 --open-arch) ;;
    S82stone) project=S82;params=(--scale .8 --width 1024 --samples 12 --open-censer) ;;
    S82|S82rail) project=S82;params=(--scale .8 --width 1024 --samples 12 --open-censer --open-rail) ;;
    S55|J70|J80|J82|J92|J134) project="$plate";params=(--scale .8 --width 1024 --samples 12) ;;
    *) echo "Unsupported plate $plate" >&2; exit 2 ;;
  esac
  test ! -e "$out/$plate"
  echo "Starting $plate"
  nice -n 6 scripts/cloud.sh web/tools/light_pass.py "$project" "$out/$plate" "${params[@]}" >"$out/$plate.log" 2>&1 || {
    tail -7 "$out/$plate.log" >&2;exit 1;
  }
  scripts/cloud.sh scripts/audit_frames.py "$out/$plate"
done
