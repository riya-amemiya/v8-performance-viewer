#!/usr/bin/env bash

set -euo pipefail

ACTION=$1
DB=${2:-data/history.sqlite}
BRANCH=refs/heads/bench-data
FILE=history.sqlite.gz
BASE_FILE="$DB.base"

case "$ACTION" in
  pull)
    mkdir -p "$(dirname "$DB")"
    BASE="$(git ls-remote origin "$BRANCH" | cut -f1)"
    printf '%s' "$BASE" > "$BASE_FILE"
    EXISTS=false
    if [ -n "$BASE" ]; then
      EXISTS=true
      git fetch --depth 1 origin "$BASE"
      git cat-file blob "$BASE:$FILE" | gunzip > "$DB"
    fi
    printf 'exists=%s\n' "$EXISTS" | tee -a "${GITHUB_OUTPUT:-/dev/null}"
    ;;
  push)
    BLOB="$(gzip -9 -n -c "$DB" | git hash-object -w --stdin)"
    TREE="$(printf '100644 blob %s\t%s\n' "$BLOB" "$FILE" | git mktree)"
    COMMIT="$(git -c user.name="github-actions[bot]" \
      -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
      commit-tree "$TREE" -m "chore: record benchmark history")"
    git push --force-with-lease="$BRANCH:$(cat "$BASE_FILE")" origin "$COMMIT:$BRANCH"
    ;;
  *)
    printf 'usage: scripts/data-branch.sh pull|push [database]\n' >&2
    exit 2
    ;;
esac
