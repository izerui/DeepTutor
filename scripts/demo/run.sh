#!/bin/bash
# Record the product demos on a fresh synthetic stage and write the static page.
#
#   bash scripts/demo/run.sh                      # all flows -> docs/guide/demos/
#   DEMO_FLOWS=loop,chat bash scripts/demo/run.sh # some flows (merged into the page)
#
# Uses the learning-loop stage (scripts/learning_e2e/run.sh): copied code,
# synthetic accounts and data, and a scripted model, so no real user data or
# real model is involved. Needs web/node_modules, .venv and Google Chrome;
# ffmpeg (optional) adds MP4 copies for Safari.
set -euo pipefail
repo=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd -P)
export DEMO_OUT="${DEMO_OUT:-$repo/docs/guide/demos}"
SCENARIO="$repo/scripts/demo/demo.mjs" exec bash "$repo/scripts/learning_e2e/run.sh"
