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
  S05)
    blender -b --factory-startup -t 4 --python-exit-code 1 -P remote/palace.py -- "$out" ;;
  Still)
    read -r kind shot frame mode spp extra < remote/take.txt
    test -z "$extra"
    [[ "$shot" =~ ^J[0-9]{2}[a-zA-Z]?$ ]]
    [[ "$frame" =~ ^[1-9][0-9]{0,2}$ ]] && test "$frame" -le 168 || exit 2
    [[ "$mode" =~ ^(beauty|clear|clay)$ ]]
    [[ "$spp" =~ ^(8|12|24|32|36)$ ]]
    python3 scripts/restore.py "$shot" | tee -a "$out/host.txt"
    blender -b --factory-startup -t 4 --python-exit-code 1 -P remote/still.py -- "$shot" "$frame" "$mode" "$spp" | tail -n 18
    test -s "$out/$shot/frames.jsonl"
    cat "$out/$shot/frames.jsonl" ;;
  *) exit 2 ;;
esac
