#!/usr/bin/env bash
# Run from the repository root on an authorized cloud machine. Reuse any live installation.
set -euo pipefail
for cmd in node npm g++ chromium; do command -v "$cmd" >/dev/null; done
node -e "if (Number(process.versions.node.split('.')[0])<22) throw new Error('Require Node.js 22+')"
test -r web/package-lock.json
export npm_config_cache="${npm_config_cache:-$PWD/build/npm-cache}"
if [ ! -e web/node_modules ]; then
  npm --prefix web ci --ignore-scripts --no-audit --no-fund
fi
npm --prefix web ls --depth=0
npm --prefix web run check
npm --prefix web run build
node web/tests/types.mjs
