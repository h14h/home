#!/usr/bin/env bash
# Regenerates the opengraph showcase images from scratch.
#   ./render.sh                 fresh live captures + portfolio card (../../shots/opengraph.webp)
#   ./render.sh --no-capture    reuse ./raw captures
#   ./render.sh og [--no-capture]
#       1200x630 social card -> ./og.png (or ./og.jpg if the PNG is over 600KB).
#       Copy it into ~/code/og-checker/src/app/opengraph-image.<ext> to ship it.
set -euo pipefail
cd "$(dirname "$0")"

target="card"
capture=1
for arg in "$@"; do
  case "$arg" in
    og) target="og" ;;
    --no-capture) capture=0 ;;
    *) echo "unknown argument: $arg" >&2; exit 2 ;;
  esac
done

if [[ "$capture" == 1 ]]; then node capture.cjs; fi

if [[ "$target" == "og" ]]; then
  node render.cjs compose-og.html og.png 1200 630
  python3 -I - "$PWD/og.png" "$PWD/og.jpg" <<'PY'
import os, sys
from PIL import Image
png, jpg = sys.argv[1], sys.argv[2]
im = Image.open(png)
assert im.size == (1200, 630), im.size
# Re-save losslessly with optimization; fall back to JPEG if still heavy.
im.convert("RGB").save(png, "PNG", optimize=True)
size = os.path.getsize(png)
if size > 600 * 1024:
    im.convert("RGB").save(jpg, "JPEG", quality=90, optimize=True, progressive=True)
    os.remove(png)
    print(jpg, os.path.getsize(jpg), "bytes (PNG was", size, "bytes)")
else:
    if os.path.exists(jpg):
        os.remove(jpg)
    print(png, size, "bytes")
PY
  exit 0
fi

node render.cjs compose.html showcase.png 1600 1000
python3 -I - "$PWD/showcase.png" "$PWD/../../shots/opengraph.webp" <<'PY'
import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
assert im.size == (1600, 1000), im.size
im.save(dst, "WEBP", quality=85, method=6)
print(dst, im.size)
PY
ls -la ../../shots/opengraph.webp
