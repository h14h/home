#!/usr/bin/env bash
# Regenerates the Secret Santa (giving.h14h.com) showcase images.
#
#   ./render.sh               compose.html    -> ../../shots/giving.webp (1600x1000 portfolio card)
#   ./render.sh og            compose-og.html -> ./og.png (1200x630 og:image; also og.jpg if the PNG is over ~600 KB)
#   ./render.sh all           both
#   add --capture             first re-capture ./raw from the LIVE site (node capture.cjs)
#
# --capture is opt-in because it creates one real throwaway exchange ("Cookie Swap Crew")
# on giving.h14h.com, drives the whole flow, then deletes it through Host controls and
# checks that the invite link shows the not-found screen. The site allows 6 new
# exchanges per visitor per hour, so don't loop it.
set -euo pipefail
cd "$(dirname "$0")"
target=card; capture=0
for arg in "$@"; do
  case "$arg" in
    card|og|all) target="$arg" ;;
    --capture) capture=1 ;;
    *) echo "usage: $0 [card|og|all] [--capture]" >&2; exit 2 ;;
  esac
done
if (( capture )); then node capture.cjs; fi

if [[ "$target" == card || "$target" == all ]]; then
  node render.cjs compose.html showcase.png 1600 1000
  python3 -I - "$PWD/showcase.png" "$PWD/../../shots/giving.webp" <<'PY'
import os, sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
assert im.size == (1600, 1000), im.size
im.save(dst, "WEBP", quality=85, method=6)
print(dst, im.size, os.path.getsize(dst), "bytes")
PY
fi

if [[ "$target" == og || "$target" == all ]]; then
  node render.cjs compose-og.html og.png 1200 630
  python3 -I - "$PWD/og.png" <<'PY'
import os, sys
from PIL import Image
og = sys.argv[1]
o = Image.open(og).convert("RGB")
assert o.size == (1200, 630), o.size
o.save(og, "PNG", optimize=True)
size = os.path.getsize(og)
print(og, o.size, size, "bytes")
jpg = og[:-4] + ".jpg"
if size > 600_000:
    o.save(jpg, "JPEG", quality=90, optimize=True, progressive=True)
    print("PNG is over 600 KB; also wrote", jpg, os.path.getsize(jpg), "bytes")
elif os.path.exists(jpg):
    os.remove(jpg)
PY
fi
