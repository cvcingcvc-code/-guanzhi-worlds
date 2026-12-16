#!/usr/bin/env bash
# Optional rebuild of the orthographic study rasterizer from the repository root.
set -euo pipefail
zig="${ZIG:-build/compiler/pypi/ziglang/zig}"
export ZIG_LOCAL_CACHE_DIR=$PWD/build/cache/zig-local
export ZIG_GLOBAL_CACHE_DIR=$PWD/build/cache/zig-global
test "$("$zig" version)" = 0.14.1
"$zig" cc -target wasm32-freestanding -std=c11 -O3 -ffast-math -fno-builtin -fvisibility=hidden -nostdlib -Wl,--no-entry -Wl,--export-dynamic -Wl,--export=__heap_base -Wl,--strip-all web/tools/parts_raster.c -o web/parts/solid.wasm
chmod 644 web/parts/solid.wasm
node --input-type=module -e "import {readFile} from 'node:fs/promises'; const m=await WebAssembly.compile(await readFile('web/parts/solid.wasm')); if(WebAssembly.Module.imports(m).length)throw Error('Unexpected import'); console.log(WebAssembly.Module.exports(m).map(x=>x.name))"
