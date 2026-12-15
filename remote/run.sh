#!/usr/bin/env bash
set -euo pipefail
test "$RUNNER_ENVIRONMENT" = github-hosted
export OMP_NUM_THREADS=4
out="$RESULT_DIR"
# Restrict this disposable checkout to the assets requested from the evidence branch.
git config --local remote.origin.promisor true
git config --local remote.origin.partialclonefilter blob:none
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
  Film)
    read -r kind shot first last width spp bounces extra < remote/take.txt
    test -z "$extra"
    [[ "$shot" =~ ^(J56|J57|J70|J82|J90|J91|J92|J133|J134|S55|S82|S85)$ ]]
    [[ "$first" =~ ^[1-9][0-9]{0,2}$ && "$last" =~ ^[1-9][0-9]{0,2}$ ]]
    (( first <= last && last <= 168 && last - first < 56 ))
    [[ "$width" =~ ^(960|1024|1152|1280)$ && "$spp" =~ ^(9|10|12|14|16)$ && "$bounces" = 3 ]]
    python3 -m pip install --disable-pip-version-check --target "$RUNNER_TEMP/encoder" --no-deps --only-binary=:all: --require-hashes -r remote/encoder.txt
    GZ_FFMPEG=$(PYTHONPATH="$RUNNER_TEMP/encoder" python3 -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())')
    export GZ_FFMPEG
    "$GZ_FFMPEG" -hide_banner -encoders | grep libx264rgb
    python3 scripts/restore.py "$shot" | tee -a "$out/host.txt"
    blender -b --factory-startup -t 4 --python-exit-code 1 -P remote/still.py -- "$shot" film "$first" "$last" "$width" "$spp" "$bounces" | tail -n 18
    python3 scripts/rgbclip.py "$RUNNER_TEMP/take" "$out/$shot"
    test -s "$out/$shot/rgb.json" ;;
  *) exit 2 ;;
esac
