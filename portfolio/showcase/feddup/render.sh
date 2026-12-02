#!/usr/bin/env bash
# Regenerate ~/code/home/portfolio/shots/feddup.webp from showcase.html + raw/.
# Pass --capture to first re-shoot raw/ from the live site (content will differ).
set -euo pipefail
cd "$(dirname "$0")"
if [[ "${1:-}" == "--capture" ]]; then node capture.cjs; fi
node render.cjs
