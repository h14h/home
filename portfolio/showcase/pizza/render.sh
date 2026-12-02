#!/usr/bin/env bash
# Regenerates the pizza showcase images from scratch.
#   ./render.sh                 fresh live captures -> ../../shots/pizza.webp (1600x1000 portfolio card)
#   ./render.sh --og            fresh live captures -> ~/code/chicago-pizza/og-showcase.png (1200x630 og:image)
#   add --no-capture to reuse the screenshots already in ./raw
set -euo pipefail
cd "$(dirname "$0")"
capture=1; og=0
for arg in "$@"; do
  case "$arg" in
    --no-capture) capture=0 ;;
    --og) og=1 ;;
    *) echo "unknown option: $arg" >&2; exit 2 ;;
  esac
done
if (( capture )); then node capture.cjs; fi
if (( og )); then
  node render.cjs og
  dest="$HOME/code/chicago-pizza/og-showcase.png"
  python3 -I - "$PWD/showcase-og.png" <<'PY'
import sys
from PIL import Image
im = Image.open(sys.argv[1]); assert im.size == (1200, 630), im.size
PY
  cp showcase-og.png "$dest"
  ls -la "$dest"
else
  node render.cjs
  python3 -I - "$PWD/showcase.png" "$PWD/../../shots/pizza.webp" <<'PY'
import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
assert im.size == (1600, 1000), im.size
im.save(dst, "WEBP", quality=85, method=6)
print(dst, im.size)
PY
  ls -la ../../shots/pizza.webp
fi
