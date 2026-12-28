#!/usr/bin/env bash
set -euo pipefail
# The pinned Playwright CLI lives in npm's temporary tool cache, outside the project.
export NODE_PATH
NODE_PATH="$(dirname "$(dirname "$(command -v playwright)")")"
playwright install --with-deps chromium
if [[ -n ${BASE_DIST:-} ]] && ! command -v compare >/dev/null; then
  sudo apt-get update
  sudo apt-get install -y imagemagick
fi
node "$RUNNER_TEMP/api/dist/index.js" &
api_pid=$!
trap 'kill "$api_pid" 2>/dev/null || true' EXIT
playwright test
node scripts/ci/report.mjs
