#!/usr/bin/env bash
# Run only on an authorized cloud executor, from the project root.
set -eu
export XDG_CONFIG_HOME="$PWD/build/config" XDG_CACHE_HOME="$PWD/build/cache"
export OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=1
exec .venv/bin/python "$@"
