#!/usr/bin/env bash
# Puts main back to the files of the previous release, as a new commit. No history is lost.
# Usage: rollback.sh <previous-commit> <broken-commit>
set -euo pipefail
git cat-file -e "$1^{commit}"
git fetch -q origin main
if [ "$(git rev-parse origin/main)" != "$2" ]; then
  echo "A newer release exists, so nothing was undone."
  exit 0
fi
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git read-tree -u --reset "$1"
git commit -q -m "Roll back to ${1:0:7}: the live check failed for ${2:0:7}"
git push -q origin HEAD:main
