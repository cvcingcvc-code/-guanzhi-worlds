#!/usr/bin/env bash
# Export with the cloud's document tools. Use an empty output location.
set -euo pipefail
if [[ $# -lt 2 || $# -gt 3 || ( "$1" != defense && "$1" != portfolio ) ]];then
  echo 'Usage: scripts/export_book.sh defense|portfolio output-directory [--study]' >&2
  exit 2
fi
if (( $# == 3 ));then test "$3" = --study;fi
kind=$1
dest=$2
shift 2
for tool in python3 soffice fc-match;do command -v "$tool" >/dev/null;done
mkdir -p "$PWD/build/cache"
export OPENBLAS_NUM_THREADS=1 XDG_CACHE_HOME="$PWD/build/cache"
for font in 'Noto Serif CJK SC' 'Noto Sans CJK SC';do
  test "$(fc-match "$font" -f '%{family}')" = "$font"
done
profile=$(mktemp -d "$PWD/build/office.XXXXXXXX")
test ! -e "$dest"
python3 "scripts/$kind.py" "$dest" "$@"
soffice "-env:UserInstallation=file://$profile" --headless --convert-to pdf --outdir "$dest" "$dest/$kind.pptx"
test -s "$dest/$kind.pdf"
python3 scripts/folio_verify.py "$dest" "$kind" --preview
