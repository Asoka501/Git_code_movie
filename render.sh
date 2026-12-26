#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p build out
export VIDEO_W="${VIDEO_W:-1280}"
export VIDEO_H="${VIDEO_H:-720}"
python3 src/audio.py
python3 src/render.py
echo "Final movie generated at: out/final.mp4"
