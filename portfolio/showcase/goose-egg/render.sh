#!/usr/bin/env bash
# Regenerates ~/code/home/portfolio/shots/goose-egg.webp from scratch.
#   ./render.sh                fresh live captures + compose + encode
#   ./render.sh --no-capture   reuse ./raw captures
set -euo pipefail
cd "$(dirname "$0")"
if [[ "${1:-}" != "--no-capture" ]]; then node capture.cjs; fi
node render.cjs
node render.cjs compose-og.html og-image.png 1200 630
python3 -I - "$PWD/showcase.png" "$PWD/../../shots/goose-egg.webp" <<'PY'
import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
assert im.size == (1600, 1000), im.size
im.save(dst, "WEBP", quality=85, method=6)
print(dst, im.size)
PY
ls -la ../../shots/goose-egg.webp og-image.png
