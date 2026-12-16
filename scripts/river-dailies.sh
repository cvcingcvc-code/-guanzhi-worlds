#!/usr/bin/env bash
# Inspect a restored travelling shot. Recover interrupted checks using their verified receipts.
set -euo pipefail
if [ "$#" -ne 2 ]; then echo 'Usage: scripts/river-dailies.sh J133|J134 output-dir' >&2;exit 2;fi
case "$1" in J133|J134);; *) exit 2;; esac
asset=checkpoints/$1.blend
out=$2
test -f "$asset"
mkdir -p "$out"
run_check(){
  local tool=$1 key=$2
  shift 2
  if [[ ! -e "$out/$key.json" ]];then
    scripts/cloud.sh "scripts/$tool.py" "$asset" "$out/$key.json" "$@"
  fi
}
run_check mantle_qa mantle --check
run_check motionqa trajectory
run_check scullqa scull
run_check voyageqa voyage --frame-guide
if [[ "$1" = J134 ]];then
  if [[ ! -e "$out/sleeve-rays.json" ]];then scripts/cloud.sh scripts/sleeve_rays.py "$out/sleeve-rays.json";fi
  if [[ ! -e "$out/headroom.json" ]];then scripts/cloud.sh scripts/archtop.py "$asset" "$out";fi
  if [[ ! -e "$out/silhouette.json" ]];then scripts/cloud.sh scripts/archview.py "$out";fi
fi
run_check rainqa rain
run_check wakeqa wake
run_check arborqa arbor
run_check berthqa berth
scripts/cloud.sh scripts/river_dailies.py "$1" "$out"
