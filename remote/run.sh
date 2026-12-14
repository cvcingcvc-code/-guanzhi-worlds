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
    if grep -q '^S03 day ' remote/take.txt; then
      export INPUT_GREY="$RUNNER_TEMP/S03-grey.blend"
      git fetch --no-tags --depth=1 origin 96bbca44fd0fdbaa75e76b061c8c975fee7f99ea
      git show FETCH_HEAD:evidence/remote/49280841534-1/S03-grey.blend > "$INPUT_GREY"
      echo "4c4724f8b63c94adba7c1b27f2f534f80a7bc24088b49bf40dc274d1ed727fb4  $INPUT_GREY" | sha256sum -c -
    fi
    blender -b --factory-startup -t 4 --python-exit-code 1 -P remote/palace.py -- "$out" ;;
  *) exit 2 ;;
esac
