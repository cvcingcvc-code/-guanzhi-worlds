#!/usr/bin/env bash
set -euo pipefail
test "$RUNNER_ENVIRONMENT" = github-hosted
out="$RESULT_DIR"
test "$out" = "evidence/remote/${GITHUB_RUN_ID}-${GITHUB_RUN_ATTEMPT}"
( cd "$out" && find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS )
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
gh auth setup-git
ref=refs/heads/codex/s03-evidence
export GIT_INDEX_FILE="$RUNNER_TEMP/study-index"
parent=()
if git ls-remote --exit-code --heads origin "$ref" >/dev/null; then
  git fetch --no-tags origin "$ref"
  git read-tree FETCH_HEAD
  parent=(-p "$(git rev-parse FETCH_HEAD)")
else
  git read-tree --empty
fi
git add -f -- "$out"
tree=$(git write-tree)
tip=$(git commit-tree "$tree" "${parent[@]}" -m "Blender evidence $GITHUB_RUN_ID from $GITHUB_SHA")
git push origin "$tip:$ref"
echo "SNAPSHOT=$tip"
# Check all output bytes in an independent clone before reporting success.
dest="$RUNNER_TEMP/check-readback"
git clone --depth 1 --filter=blob:none --sparse --single-branch --branch codex/s03-evidence "https://github.com/$GITHUB_REPOSITORY.git" "$dest"
git -C "$dest" sparse-checkout set "$out"
( cd "$dest/$out" && sha256sum -c SHA256SUMS )
echo "$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/tree/$tip/$out" >> "$GITHUB_STEP_SUMMARY"
