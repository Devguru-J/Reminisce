#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MANIFEST="$ROOT_DIR/manifest.json"

if ! command -v node >/dev/null 2>&1; then
  echo "node is required to read manifest version"
  exit 1
fi

VERSION="$(node -e "const m=require(process.argv[1]); process.stdout.write(m.version);" "$MANIFEST")"
OUT="$ROOT_DIR/reminisce-v${VERSION}.zip"

cd "$ROOT_DIR"
rm -f "$OUT"
zip -r "$OUT" \
  manifest.json \
  background.js \
  contentScript.js \
  popup.html \
  popup.js \
  popup.css \
  utils.js \
  storage.js \
  revisitScore.js \
  icons/

echo "Created: $OUT"
