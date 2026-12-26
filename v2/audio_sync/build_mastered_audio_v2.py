"""
Build mastered v2 soundtrack using dialogue_master.json:
1. Synthesizes / loads 48kHz stereo orchestral & SFX bed (from v1 src/audio.py)
2. Applies smooth -6.0 dB BGM ducking during all speech windows in dialogue_master.json
3. Normalizes loudness to -14.0 LUFS / -1.0 dBFS true peak via ffmpeg loudnorm
"""

import json
import os
import subprocess
import sys
import wave
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tts_sync_pipeline import build_ducking_gain


def run(
    master_json="v2/dialogue_master.json",
    raw_wav="build/audio.wav",
    ducked_wav="v2/build/audio_ducked.wav",
    out_wav="v2/build/audio_v2_master.wav",
):
    os.makedirs(os.path.dirname(out_wav), exist_ok=True)
    if not os.path.exists(raw_wav):
        raise FileNotFoundError(f"Missing {raw_wav} — run `python3 src/audio.py` first.")

    with open(master_json, "r", encoding="utf-8") as f:
        master = json.load(f)

    speech_windows = [(ln["start_s"], ln["end_s"]) for ln in master["lines"]]
    duck_db = float(master["audio_mastering"]["bgm_ducking_db_during_speech"])
    target_lufs = float(master["audio_mastering"]["target_lufs"])
    tp = float(master["audio_mastering"]["true_peak_ceiling_dbfs"])

    with wave.open(raw_wav, "rb") as wf:
        sr = wf.getframerate()
        ch = wf.getnchannels()
        pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    stereo = pcm.reshape(-1, ch)

    gain = build_ducking_gain(len(stereo), sr, speech_windows, duck_db=duck_db, fade_s=0.12)
    ducked = stereo * gain[:, None]
    out_pcm = np.clip(ducked * 32767.0, -32767, 32767).astype(np.int16)

    with wave.open(ducked_wav, "wb") as wf:
        wf.setnchannels(ch)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(out_pcm.tobytes())

    # EBU R128 loudness normalization via ffmpeg loudnorm
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-i", ducked_wav,
        "-af", f"loudnorm=I={target_lufs}:TP={tp}:LRA=11",
        "-ar", str(sr), "-ac", str(ch),
        out_wav,
    ]
    subprocess.run(cmd, check=True)
    size_mb = os.path.getsize(out_wav) / (1024 * 1024)
    print(f"Mastered v2 audio: {out_wav} ({size_mb:.2f} MB) | duck={duck_db} dB | {target_lufs} LUFS / {tp} dBFS")


if __name__ == "__main__":
    run()
