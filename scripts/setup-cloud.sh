#!/usr/bin/env bash
# Use from the existing production branch on an authorized cloud executor.
set -eu
test -f scripts/studio.py
mkdir -p build
export UV_CACHE_DIR="$PWD/build/cache" UV_PYTHON_INSTALL_DIR="$PWD/build/python" UV_PYTHON_BIN_DIR="$PWD/build/bin"
export UV_SYSTEM_CERTS=true UV_HTTP_TIMEOUT=160
if [ ! -e .venv ]; then uv venv --python 3.11 .venv; fi
.venv/bin/python -c 'import sys; assert sys.version_info[:2] == (3, 11)'
uv pip install --python .venv/bin/python 'bpy==4.5.17' 'pillow==13.0.0' 'numpy==1.26.4' 'opencv-python-headless==4.11.0.86'
scripts/cloud.sh -c "import bpy; assert bpy.app.version_string=='4.5.17 LTS'; print(bpy.app.build_hash)"
test -r /usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc
python3 scripts/restore.py S05-day "$@"
