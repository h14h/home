#!/usr/bin/env bash
# Regenerates the pareto showcase from scratch:
#   ../../shots/pareto.webp   1600x1000 portfolio card (compose.html)
#   ./og.png                  1200x630 social/OG image (compose-og.html), shipped
#                             as pareto.h14h.com's og:image (copy it to the app's
#                             public/og-image.png)
#
#   ./render.sh                  fresh live captures + compose + encode
#   ./render.sh --no-capture     reuse ./raw captures
#   SITE_URL=http://127.0.0.1:8771/ ./render.sh   capture a release candidate
set -euo pipefail
cd "$(dirname "$0")"
if [[ "${1:-}" != "--no-capture" ]]; then node capture.cjs; fi
node render.cjs compose.html showcase.png 1600 1000
node render.cjs compose-og.html og.png 1200 630
python3 -I - "$PWD/showcase.png" "$PWD/../../shots/pareto.webp" "$PWD/og.png" <<'PY'
import os, sys
from PIL import Image
src, dst, og = sys.argv[1], sys.argv[2], sys.argv[3]
im = Image.open(src).convert("RGB")
assert im.size == (1600, 1000), im.size
im.save(dst, "WEBP", quality=85, method=6)
print(dst, im.size)
o = Image.open(og).convert("RGB")
assert o.size == (1200, 630), o.size
o.save(og, "PNG", optimize=True)
size = os.path.getsize(og)
print(og, o.size, size, "bytes")
if size > 600_000:
    jpg = og[:-4] + ".jpg"
    o.save(jpg, "JPEG", quality=90, optimize=True, progressive=True)
    print("PNG over 600 KB; also wrote", jpg, os.path.getsize(jpg), "bytes")
PY
ls -la ../../shots/pareto.webp og.*
