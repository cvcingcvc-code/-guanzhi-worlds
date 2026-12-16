#!/usr/bin/env bash
# Reconstruct the finished portfolio on an authorized cloud computer, without the raw motion sequences.
set -euo pipefail
cd "$(dirname "$0")/.."
if (( $# < 1 || $# > 2 )); then
    echo "Usage: scripts/reissue.sh new-folder [--prepare|--pack]" >&2
    exit 2
fi
dir=$1
mode=${2:---all}
case "$mode" in --all|--prepare|--pack) ;; *) echo "Unknown mode: $mode" >&2; exit 2 ;; esac
if [[ "$mode" != --pack ]]; then
    if [[ -e "$dir" ]]; then echo "Use a new directory: $dir" >&2;exit 1;fi
    mkdir -p "$dir"
    export npm_config_cache=${npm_config_cache:-"$PWD/build/npm-cache"}
    export OPENBLAS_NUM_THREADS=1
    if [[ ! -d web/node_modules ]]; then
        npm --prefix web ci --ignore-scripts --no-audit --no-fund
    fi
    npm --prefix web run site
    python3 scripts/restore.py Mingjian MingjianInner Skiff J149P
    python3 scripts/edit_archive.py "$dir/timeline"
    python3 scripts/projector.py "$dir/projection"
    cmp evidence/screen/release/screen.json "$dir/projection/screen.json"
    if [[ "$mode" == --prepare ]];then exit 0;fi
fi
python3 scripts/deliver.py portfolio "$dir" "$dir/readback" --projection "$dir/projection" --edit "$dir/timeline"
python3 scripts/delivery_check.py "$dir/guanzhi-portfolio.zip"
