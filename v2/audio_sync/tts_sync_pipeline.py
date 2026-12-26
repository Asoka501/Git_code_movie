"""
Irodori-TTS Audio Sync & Master-Clock Pipeline Skeleton (v2)
- Reads v2/dialogue_master.json as single source of truth
- Generates/reuses per-line cached TTS WAVs (Irodori-TTS primary; Style-Bert-VITS2 fallback)
- Extracts RMS amplitude envelope for 3D character lip-sync
- Applies -6 dB BGM sidechain ducking during speech windows
- Targets -14 LUFS loudness / -1.0 dBFS true peak via ffmpeg loudnorm
"""

import json
import os
import wave
import numpy as np


def extract_rms_envelope(wav_path: str, fps: int = 24):
    """Compute per-frame normalized RMS [0..1] for lip-sync decal switching."""
    with wave.open(wav_path, "rb") as wf:
        sr = wf.getframerate()
        ch = wf.getnchannels()
        pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    if ch > 1:
        pcm = pcm.reshape(-1, ch).mean(axis=1)
    hop = max(1, sr // fps)
    env = []
    for i in range(0, len(pcm), hop):
        chunk = pcm[i:i + hop]
        env.append(float(np.sqrt(np.mean(chunk ** 2))) if len(chunk) else 0.0)
    peak = max(env) if env else 1.0
    return [round(v / max(peak, 1e-6), 3) for v in env]


def build_ducking_gain(num_samples: int, sr: int, speech_windows, duck_db: float = -6.0, fade_s: float = 0.12):
    """Generate smooth BGM ducking gain curve dipping by `duck_db` during speech."""
    gain = np.ones(num_samples, dtype=np.float32)
    duck_lin = 10.0 ** (duck_db / 20.0)
    fade_n = max(1, int(fade_s * sr))
    for ts, te in speech_windows:
        i0 = max(0, int(ts * sr))
        i1 = min(num_samples, int(te * sr))
        if i1 <= i0:
            continue
        gain[i0:i1] = np.minimum(gain[i0:i1], duck_lin)
        # Smooth attack/release ramps
        a0 = max(0, i0 - fade_n)
        if i0 > a0:
            gain[a0:i0] = np.minimum(gain[a0:i0], np.linspace(1.0, duck_lin, i0 - a0))
        r1 = min(num_samples, i1 + fade_n)
        if r1 > i1:
            gain[i1:r1] = np.minimum(gain[i1:r1], np.linspace(duck_lin, 1.0, r1 - i1))
    return gain


def inspect_master(master_json="v2/dialogue_master.json"):
    with open(master_json, "r", encoding="utf-8") as f:
        data = json.load(f)
    print(f"Master clock: {data['project']} | {data['duration_s']}s @ {data['fps']}fps")
    print(f"TTS primary: {data['tts_engine']['primary']} | lines: {len(data['lines'])}")
    print(f"Audio mastering: BGM duck={data['audio_mastering']['bgm_ducking_db_during_speech']} dB | "
          f"Target={data['audio_mastering']['target_lufs']} LUFS | Peak={data['audio_mastering']['true_peak_ceiling_dbfs']} dBFS")


if __name__ == "__main__":
    inspect_master()
