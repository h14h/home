#!/usr/bin/env bash
# Deploys only the public files (not showcase/ sources) to Cloudflare Pages.
set -euo pipefail
cd "$(dirname "$0")"
stage=$(mktemp -d); trap 'rm -rf "$stage"' EXIT
cp -a index.html 404.html _headers og.png h14h-og.png favicon.svg shots "$stage"/
npx --yes wrangler pages deploy "$stage" --project-name h14h-portfolio --branch main
