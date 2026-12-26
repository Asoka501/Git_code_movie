#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

echo "=== Git_code_movie v2 Pipeline Skeleton ==="
echo "1. Inspecting master clock JSON..."
python3 audio_sync/tts_sync_pipeline.py

echo "2. [nextgear RTX 4070 SUPER] Generate cached Irodori-TTS lines -> v2/build/tts_cache/"
echo "3. [nextgear RTX 4070 SUPER] Render Blender Eevee hero shots (Scenes 8-9) -> v2/build/hero/"
echo "4. [Three.js WebGL] Deterministic fixed-timestep capture -> v2/build/frames/"
echo "5. [ffmpeg] Mix speech + ducked BGM (-6 dB) -> loudnorm (-14 LUFS, -1.0 dBFS peak) -> v2/out/final_v2.mp4"
