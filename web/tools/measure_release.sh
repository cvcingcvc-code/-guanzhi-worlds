#!/usr/bin/env bash
# From the project root, after building web/dist. No hosting, external requests or persistent server.
set -euo pipefail
if (($#!=1));then echo 'Usage: web/tools/measure_release.sh fresh-output-directory' >&2;exit 2;fi
dest=$1
test -f web/dist/manifest.json
mkdir "$dest"
record_visit() {
  local profile=$1 engine=$2 quality=$3 tag=$4 work
  work="$dest/timing-$tag"
  printf '\n%s\n' "$tag"
  node web/tests/switch.mjs "$work" "$profile" "$engine" "$quality" 24
  mv "$work/switch.json" "$dest/$tag.json"
  rmdir "$work"
}
for repeat in '' 2 3;do
  profiles=(desktop touch)
  if [[ $repeat == 2 ]];then profiles=(touch desktop);fi
  for profile in "${profiles[@]}";do
    record_visit "$profile" auto auto "$profile$repeat"
  done
done
for profile in desktop touch;do
  python3 web/tools/visit_report.py "$profile" "$dest/$profile-summary.json" "$dest/$profile"{,2,3}.json
done
# Isolate SwiftShader from automatic software rendering.
record_visit desktop webgl light webgl
python3 web/tools/visit_report.py desktop "$dest/webgl-summary.json" "$dest/webgl.json"
