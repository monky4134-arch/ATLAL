#!/usr/bin/env bash
# أطلال — restore binary assets (fonts/icons/card background).
# The repo stores binaries as base64 sidecars (<file>.b64) because the
# upload route is text-only. Run this once after cloning, before building:
#   bash tools/restore_binaries.sh
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
count=0
while IFS= read -r -d '' f; do
  out="${f%.b64}"
  mkdir -p "$(dirname "$out")"
  base64 -d "$f" > "$out"
  count=$((count+1))
done < <(find . -name '*.b64' -print0)
echo "restored $count binary files"
