#!/usr/bin/env bash
set -euo pipefail
test "$RUNNER_ENVIRONMENT" = github-hosted
export OMP_NUM_THREADS=4
out="$RESULT_DIR"
case "$(cut -d' ' -f1 remote/take.txt)" in
  P1)
    blender -b --factory-startup checkpoints/S02.blend -t 4 --python-exit-code 1 -P scripts/render.py -- --device CPU --width 320 --samples 2 --output "$out/probe" | tail -n 15
    test -s "$out/probe/0001.png"
    cat "$out/probe/frames.jsonl" ;;
  S03)
    blender -b --factory-startup -t 4 --python-exit-code 1 -P remote/palace.py -- "$out" ;;
  *) exit 2 ;;
esac
