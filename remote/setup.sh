#!/usr/bin/env bash
set -euo pipefail
test "$GITHUB_ACTIONS" = true
test "$RUNNER_ENVIRONMENT" = github-hosted
test "$RUNNER_OS" = Linux
test "$GITHUB_REPOSITORY" = cvcingcvc-code/-guanzhi-worlds
test "$GITHUB_REF" = refs/heads/codex/snow-courtyard
out="evidence/remote/${GITHUB_RUN_ID}-${GITHUB_RUN_ATTEMPT}"
mkdir -p "$out"
echo "RESULT_DIR=$out" >> "$GITHUB_ENV"
{
  echo "run=$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID"
  echo "executor=$RUNNER_ENVIRONMENT $RUNNER_OS $RUNNER_ARCH"
  echo "source=$GITHUB_SHA"
  date -u
  nproc
  lscpu | grep -E 'Model name|^CPU\(s\)'
  free -h
  for f in /sys/fs/cgroup/{cpu.max,memory.max}; do
    if test -r "$f"; then echo "$f $(cat "$f")"; fi
  done
  df -h "$GITHUB_WORKSPACE"
  if command -v nvidia-smi >/dev/null; then nvidia-smi -L; else echo "nvidia-smi unavailable"; fi
  lspci 2>/dev/null | grep -Ei 'vga|3d controller' || true
  cat remote/take.txt
} | tee "$out/host.txt"
version=4.5.17
stem=blender-$version-linux-x64
archive="$RUNNER_TEMP/$stem.tar.xz"
for host in mirrors.dotsrc.org/blender mirror.clarkson.edu/blender ftp.halifax.rwth-aachen.de/blender download.blender.org; do
  echo "Trying $host"
  if curl -fLSs --connect-timeout 12 --max-time 130 "https://$host/release/Blender4.5/$stem.tar.xz" -o "$archive" &&
     echo "b7d09d1aa7c346fed1e56390e815dbf1589d47324734fbad9e2007fe75ca0b8d  $archive" | sha256sum -c -; then
    echo "verified Blender 4.5.17 (linux-x64) from $host" | tee -a "$out/host.txt"
    break
  fi
done
echo "b7d09d1aa7c346fed1e56390e815dbf1589d47324734fbad9e2007fe75ca0b8d  $archive" | sha256sum -c -
tar -xJf "$archive" -C "$RUNNER_TEMP"
bin="$RUNNER_TEMP/$stem"
echo "$bin" >> "$GITHUB_PATH"
"$bin/blender" --version | head -n 3 | tee -a "$out/host.txt"
if grep -q '^P1' remote/take.txt; then
  python3 scripts/restore.py S02 | tee -a "$out/host.txt"
fi
