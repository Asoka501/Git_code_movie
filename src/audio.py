"""
Pure-Code Orchestral / Hybrid Cinematic Soundtrack & SFX Synthesizer
100% deterministic NumPy/SciPy synthesis at 48kHz stereo, mastered to -1.0 dBFS.
"""

import os
import wave
import numpy as np
from scipy.signal import butter, sosfilt
from timeline import DURATION

SR = 48000
N = int(DURATION * SR)


def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def add_stereo(buf, start_s, sig_l, sig_r=None):
    if sig_r is None:
        sig_r = sig_l
    i0 = int(start_s * SR)
    if i0 >= N:
        return
    L = min(len(sig_l), N - i0)
    if L <= 0:
        return
    buf[i0:i0 + L, 0] += sig_l[:L]
    buf[i0:i0 + L, 1] += sig_r[:L]


def pan_stereo(mono, pan=0.0):
    # pan in [-1, 1]
    theta = (pan + 1.0) * 0.25 * np.pi
    return mono * np.cos(theta), mono * np.sin(theta)


def lp_filter(x, cutoff, order=3):
    cutoff = max(20.0, min(cutoff, SR * 0.45))
    sos = butter(order, cutoff, btype="low", fs=SR, output="sos")
    return sosfilt(sos, x)


def hp_filter(x, cutoff, order=3):
    cutoff = max(20.0, min(cutoff, SR * 0.45))
    sos = butter(order, cutoff, btype="high", fs=SR, output="sos")
    return sosfilt(sos, x)


def bp_filter(x, low, high, order=2):
    low = max(20.0, min(low, SR * 0.42))
    high = max(low + 20.0, min(high, SR * 0.46))
    sos = butter(order, [low, high], btype="band", fs=SR, output="sos")
    return sosfilt(sos, x)


def make_pad_chord(midis, dur, amp=0.14, cutoff=1200.0, attack=0.8, release=1.2, bright=False):
    """Rich detuned string/brass ensemble pad with stereo spread."""
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    l = np.zeros(n, dtype=np.float32)
    r = np.zeros(n, dtype=np.float32)
    rng = np.random.default_rng(int(sum(midis) * 17))
    detunes = [-7.0, -2.5, 0.0, 2.5, 7.0]  # cents
    for idx, m in enumerate(midis):
        f0 = midi_to_hz(m)
        for d_i, cents in enumerate(detunes):
            f = f0 * (2.0 ** (cents / 1200.0))
            phase = rng.uniform(0, 2 * np.pi)
            # Soft sawtooth built from 6 harmonics (warm, alias-free)
            w = np.zeros(n, dtype=np.float32)
            max_h = 8 if bright else 5
            for h in range(1, max_h + 1):
                if f * h > SR * 0.4:
                    break
                w += (np.sin(2 * np.pi * f * h * t + phase * h) / (h ** (0.95 if bright else 1.25))).astype(np.float32)
            # Subtle slow vibrato/chorus
            w *= (1.0 + 0.06 * np.sin(2 * np.pi * (0.35 + 0.08 * d_i) * t + idx))
            pan = -0.65 + 1.3 * (d_i / (len(detunes) - 1))
            pl, pr = pan_stereo(w, pan)
            l += pl
            r += pr
    norm = max(len(midis) * len(detunes), 1)
    l = lp_filter(l / norm, cutoff, order=2)
    r = lp_filter(r / norm, cutoff, order=2)

    env = np.ones(n, dtype=np.float32)
    na = min(int(attack * SR), n // 2)
    nr = min(int(release * SR), n // 2)
    if na > 0:
        env[:na] = np.sin(np.linspace(0, np.pi * 0.5, na)) ** 1.4
    if nr > 0:
        env[-nr:] *= np.cos(np.linspace(0, np.pi * 0.5, nr)) ** 1.3
    return l * env * amp, r * env * amp


def make_piano_note(midi, dur=1.8, amp=0.14):
    """Glass/crystal cinematic piano tone."""
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    f = midi_to_hz(midi)
    sig = (
        1.0 * np.sin(2 * np.pi * f * t) * np.exp(-2.2 * t)
        + 0.45 * np.sin(2 * np.pi * f * 2.002 * t) * np.exp(-4.0 * t)
        + 0.20 * np.sin(2 * np.pi * f * 3.005 * t) * np.exp(-6.5 * t)
        + 0.12 * np.sin(2 * np.pi * f * 4.01 * t) * np.exp(-9.0 * t)
    )
    attack = np.minimum(t / 0.008, 1.0)
    return (sig * attack * amp).astype(np.float32)


def make_taiko(dur=0.65, amp=0.38, f_start=118.0, f_end=42.0):
    """Deep cinematic taiko / war drum hit."""
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    freq = f_end + (f_start - f_end) * np.exp(-24.0 * t)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    body = np.sin(phase) * np.exp(-5.8 * t)
    rng = np.random.default_rng(101)
    skin = bp_filter(rng.standard_normal(n).astype(np.float32), 200, 2200) * np.exp(-32.0 * t) * 0.45
    return ((body + skin) * amp).astype(np.float32)


def make_sub_boom(dur=2.4, amp=0.42, f_start=92.0, f_end=28.0):
    """Theatrical trailer bass drop / boom."""
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    freq = f_end + (f_start - f_end) * np.exp(-5.5 * t)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sub = np.tanh(1.5 * np.sin(phase)) * np.exp(-1.7 * t)
    rng = np.random.default_rng(202)
    rumble = lp_filter(rng.standard_normal(n).astype(np.float32), 180) * np.exp(-1.3 * t) * 0.55
    return ((sub + rumble) * amp).astype(np.float32)


def make_whoosh(dur=0.55, amp=0.22, f_low=250.0, f_high=3200.0):
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    rng = np.random.default_rng(303)
    noise = rng.standard_normal(n).astype(np.float32)
    env = np.sin(np.pi * (t / dur)) ** 2.0
    low = lp_filter(noise, f_low * 2.5)
    high = bp_filter(noise, f_low, f_high)
    mix = low * (1.0 - t / dur) + high * (t / dur)
    return (mix * env * amp).astype(np.float32)


def make_clash(dur=0.5, amp=0.26, pitch=1.0):
    """Metallic sword / energy clash."""
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    rng = np.random.default_rng(404)
    spark = hp_filter(rng.standard_normal(n).astype(np.float32), 2600) * np.exp(-26.0 * t)
    ring = (
        np.sin(2 * np.pi * 1120 * pitch * t) * 0.4
        + np.sin(2 * np.pi * 1790 * pitch * t) * 0.35
        + np.sin(2 * np.pi * 2650 * pitch * t) * 0.25
    ) * np.exp(-14.0 * t)
    punch = make_taiko(dur=0.25, amp=0.45, f_start=180, f_end=55)
    p = np.zeros(n, dtype=np.float32)
    p[:min(n, len(punch))] = punch[:min(n, len(punch))]
    return ((spark * 0.55 + ring * 0.45 + p * 0.65) * amp).astype(np.float32)


def make_lightning(dur=0.45, amp=0.28):
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    rng = np.random.default_rng(505)
    crack = hp_filter(rng.standard_normal(n).astype(np.float32), 1800) * (np.exp(-18 * t) + 0.6 * np.exp(-5 * t))
    sweep = np.sin(2 * np.pi * np.cumsum(3800 * np.exp(-10 * t) + 120) / SR) * np.exp(-9 * t)
    return ((crack * 0.6 + sweep * 0.4) * amp).astype(np.float32)


def make_riser(dur=2.2, amp=0.20, f0=120.0, f1=2400.0):
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    ratio = t / dur
    freq = f0 * ((f1 / f0) ** (ratio ** 1.6))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    tone = np.sin(phase) * 0.45 + np.sin(phase * 1.5) * 0.25
    rng = np.random.default_rng(606)
    shimmer = bp_filter(rng.standard_normal(n).astype(np.float32), 800, 6000) * (ratio ** 2.2) * 0.45
    env = (ratio ** 1.8) * np.cos(np.maximum(0, (ratio - 0.94) / 0.06) * np.pi * 0.5)
    return ((tone + shimmer) * env * amp).astype(np.float32)


def make_beam_roar(dur=3.2, amp=0.32):
    """Incandescent Stardust Break energy beam roar."""
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    rng = np.random.default_rng(707)
    noise = bp_filter(rng.standard_normal(n).astype(np.float32), 140, 4800)
    bass = np.tanh(2.2 * np.sin(2 * np.pi * 55 * t + 0.4 * np.sin(2 * np.pi * 110 * t))) * 0.55
    chord = (
        np.sin(2 * np.pi * 220 * t)
        + np.sin(2 * np.pi * 330 * t)
        + np.sin(2 * np.pi * 440 * t)
        + np.sin(2 * np.pi * 660 * t)
    ) * 0.14
    env = np.minimum(t / 0.12, 1.0) * np.exp(-0.55 * np.maximum(0, t - dur * 0.55))
    return ((noise * 0.5 + bass + chord) * env * amp).astype(np.float32)


def make_chime(midi, dur=2.2, amp=0.14):
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    f = midi_to_hz(midi)
    sig = (
        np.sin(2 * np.pi * f * t) * np.exp(-1.5 * t)
        + 0.5 * np.sin(2 * np.pi * f * 2.756 * t) * np.exp(-3.2 * t)
        + 0.25 * np.sin(2 * np.pi * f * 5.404 * t) * np.exp(-5.0 * t)
    )
    return (sig * np.minimum(t / 0.005, 1.0) * amp).astype(np.float32)


def make_crowd_roar(dur=8.0, amp=0.06):
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    rng = np.random.default_rng(808)
    raw = rng.standard_normal(n).astype(np.float32)
    bed = bp_filter(raw, 280, 1900)
    mod = 0.72 + 0.28 * np.sin(2 * np.pi * 0.65 * t) * np.sin(2 * np.pi * 0.21 * t)
    env = np.minimum(t / 1.0, 1.0) * np.minimum((dur - t) / 1.5, 1.0)
    return (bed * mod * env * amp).astype(np.float32)


def simple_stereo_reverb(buf, wet=0.22):
    """Lightweight multi-tap stereo Schroeder-style feedback delay reverb."""
    out = buf.copy()
    taps_l = [(int(0.037 * SR), 0.36), (int(0.061 * SR), 0.28), (int(0.113 * SR), 0.21), (int(0.179 * SR), 0.14)]
    taps_r = [(int(0.043 * SR), 0.36), (int(0.071 * SR), 0.28), (int(0.127 * SR), 0.21), (int(0.193 * SR), 0.14)]
    rev_l = np.zeros(N, dtype=np.float32)
    rev_r = np.zeros(N, dtype=np.float32)
    for d, g in taps_l:
        if d < N:
            rev_l[d:] += buf[:-d, 0] * g + buf[:-d, 1] * g * 0.25
    for d, g in taps_r:
        if d < N:
            rev_r[d:] += buf[:-d, 1] * g + buf[:-d, 0] * g * 0.25
    rev_l = lp_filter(rev_l, 3800, order=2)
    rev_r = lp_filter(rev_r, 3800, order=2)
    out[:, 0] = buf[:, 0] * (1.0 - wet * 0.35) + rev_l * wet
    out[:, 1] = buf[:, 1] * (1.0 - wet * 0.35) + rev_r * wet
    return out


def build_audio(output_path="build/audio.wav"):
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    music = np.zeros((N, 2), dtype=np.float32)
    sfx = np.zeros((N, 2), dtype=np.float32)

    # --- SCENE 1: Cosmic Intro (0.0 - 8.0s) [D minor mystery] ---
    l, r = make_pad_chord([38, 50, 57, 62, 65], 8.2, amp=0.22, cutoff=680, attack=1.6, release=1.4)
    add_stereo(music, 0.0, l, r)
    for i, m in enumerate([62, 69, 65, 64, 62, 74]):
        p = make_piano_note(m, dur=2.2, amp=0.14)
        add_stereo(music, 0.6 + i * 1.15, *pan_stereo(p, -0.35 + 0.14 * i))
    # Title reveal boom @ 4.6s
    add_stereo(sfx, 4.4, make_riser(0.6, amp=0.12, f0=180, f1=1100))
    add_stereo(sfx, 4.6, make_sub_boom(2.6, amp=0.42, f_start=95, f_end=29))
    add_stereo(sfx, 4.6, *pan_stereo(make_chime(74, 2.8, 0.16), 0.1))

    # --- SCENE 2: Stardust Arena (8.0 - 19.0s) [Driving heroic battle in D minor / F major] ---
    crowd = make_crowd_roar(11.0, amp=0.07)
    add_stereo(sfx, 8.0, *pan_stereo(crowd, -0.25))
    add_stereo(sfx, 8.0, *pan_stereo(crowd, 0.25))
    chords_s2 = [
        (8.0, [38, 50, 57, 62, 65]),
        (10.8, [46, 53, 58, 62, 65]),
        (13.5, [48, 55, 60, 64, 67]),
        (16.2, [45, 52, 57, 60, 64]),
    ]
    for ts, ch in chords_s2:
        l, r = make_pad_chord(ch, 3.0, amp=0.18, cutoff=1850, attack=0.18, release=0.6, bright=True)
        add_stereo(music, ts, l, r)
    # Taiko battle groove (140 BPM => beat = 0.428s)
    beat = 60.0 / 140.0
    t_b = 8.0
    idx = 0
    while t_b < 18.8:
        amp = 0.28 if idx % 4 == 0 else (0.19 if idx % 2 == 0 else 0.11)
        f0 = 132 if idx % 4 == 0 else 108
        add_stereo(music, t_b, *pan_stereo(make_taiko(0.45, amp, f0, 44), 0.15 * np.sin(idx)))
        # Ostinato staccato pulse
        ost_m = [62, 65, 69, 65, 64, 62, 60, 64][idx % 8]
        add_stereo(music, t_b, *pan_stereo(make_piano_note(ost_m, 0.28, 0.08), -0.3 if idx % 2 == 0 else 0.3))
        t_b += beat * 0.5
        idx += 1
    # Clash SFX
    add_stereo(sfx, 10.0, make_clash(0.45, 0.26, 1.0))
    add_stereo(sfx, 12.2, *pan_stereo(make_whoosh(0.32, 0.20), -0.4))
    add_stereo(sfx, 12.5, *pan_stereo(make_clash(0.42, 0.28, 1.2), 0.1))
    add_stereo(sfx, 14.6, *pan_stereo(make_clash(0.42, 0.28, 0.9), -0.15))
    add_stereo(sfx, 17.4, make_clash(0.55, 0.30, 1.35))

    # --- SCENE 3: Void Seed Invasion (19.0 - 29.0s) [Dark ominous brass] ---
    add_stereo(sfx, 19.0, make_lightning(0.65, 0.30))
    add_stereo(sfx, 19.3, make_sub_boom(2.4, amp=0.45, f_start=110, f_end=26))
    for ts, ch in [(19.0, [38, 44, 50, 56]), (23.0, [36, 42, 48, 55]), (26.0, [35, 41, 47, 53])]:
        l, r = make_pad_chord(ch, 4.4, amp=0.22, cutoff=900, attack=0.35, release=0.9, bright=True)
        add_stereo(music, ts, l, r)
    add_stereo(sfx, 21.8, make_sub_boom(1.8, amp=0.36, f_start=80, f_end=30))
    add_stereo(sfx, 26.0, make_sub_boom(2.2, amp=0.42, f_start=72, f_end=24))
    add_stereo(sfx, 26.6, make_riser(3.8, amp=0.22, f0=90, f1=2200))

    # --- SCENE 4: Explosion (29.0 - 35.0s) ---
    add_stereo(sfx, 29.0, make_riser(1.8, amp=0.28, f0=120, f1=3400))
    add_stereo(sfx, 30.8, make_sub_boom(4.0, amp=0.55, f_start=140, f_end=22))
    add_stereo(sfx, 30.8, make_beam_roar(2.8, amp=0.28))
    l, r = make_pad_chord([38, 45, 50], 4.2, amp=0.14, cutoff=420, attack=0.5, release=2.0)
    add_stereo(music, 31.4, l, r)

    # --- SCENE 5: Ruins (35.0 - 44.0s) [Quiet melancholic piano & strings] ---
    l, r = make_pad_chord([46, 53, 58, 62], 5.0, amp=0.16, cutoff=680, attack=1.2, release=1.4)
    add_stereo(music, 35.0, l, r)
    l, r = make_pad_chord([41, 48, 53, 57], 4.8, amp=0.17, cutoff=760, attack=1.0, release=1.4)
    add_stereo(music, 39.6, l, r)
    for i, m in enumerate([69, 65, 62, 60, 62, 65, 69, 72]):
        p = make_piano_note(m, dur=2.6, amp=0.14)
        add_stereo(music, 35.4 + i * 1.05, *pan_stereo(p, -0.3 + 0.08 * i))

    # --- SCENE 6: Journey & Raika (44.0 - 55.0s) ---
    for ts, ch in [(44.0, [43, 50, 55, 58]), (47.5, [48, 55, 60, 64]), (51.0, [46, 53, 58, 62])]:
        l, r = make_pad_chord(ch, 3.8, amp=0.19, cutoff=1500, attack=0.25, release=0.7, bright=True)
        add_stereo(music, ts, l, r)
    t_b = 44.0
    idx = 0
    while t_b < 54.8:
        amp = 0.25 if idx % 4 == 0 else 0.14
        add_stereo(music, t_b, *pan_stereo(make_taiko(0.4, amp, 118, 45), 0.12 * np.cos(idx)))
        t_b += 0.42
        idx += 1
    add_stereo(sfx, 48.9, *pan_stereo(make_lightning(0.55, 0.34), 0.3))
    add_stereo(sfx, 49.0, *pan_stereo(make_whoosh(0.4, 0.26, 400, 4200), -0.3))
    add_stereo(sfx, 52.4, make_clash(0.65, 0.34, 1.15))

    # --- SCENE 7: Sky Fortress Assault (55.0 - 70.0s) [High-energy cut-in showcase] ---
    chords_s7 = [
        (55.0, [38, 50, 57, 62, 65]),
        (58.0, [46, 53, 58, 62, 65]),
        (60.6, [48, 55, 60, 64, 67]),
        (63.2, [45, 52, 57, 61, 64]),
        (65.8, [43, 50, 55, 58, 62]),
        (68.2, [45, 52, 57, 60, 64]),
    ]
    for ts, ch in chords_s7:
        l, r = make_pad_chord(ch, 3.0, amp=0.22, cutoff=2400, attack=0.12, release=0.6, bright=True)
        add_stereo(music, ts, l, r)
    t_b = 55.0
    idx = 0
    while t_b < 69.5:
        amp = 0.30 if idx % 4 == 0 else (0.19 if idx % 2 == 0 else 0.12)
        add_stereo(music, t_b, *pan_stereo(make_taiko(0.36, amp, 140, 46), 0.18 * np.sin(idx)))
        ost_m = [62, 69, 65, 74, 67, 72, 69, 64][idx % 8]
        add_stereo(music, t_b, *pan_stereo(make_piano_note(ost_m, 0.24, 0.095), -0.35 if idx % 2 else 0.35))
        t_b += 0.20
        idx += 1
    # Cut-in impact SFX
    for t_cut, pitch in [(58.0, 0.85), (60.6, 1.35), (63.2, 1.15), (65.8, 1.55), (67.4, 1.8)]:
        add_stereo(sfx, t_cut - 0.12, make_whoosh(0.28, 0.24))
        add_stereo(sfx, t_cut, make_clash(0.50, 0.30, pitch))
        if t_cut == 65.8:
            add_stereo(sfx, t_cut, make_lightning(0.45, 0.26))
    add_stereo(sfx, 68.8, make_sub_boom(1.8, amp=0.40, f_start=110, f_end=32))

    # --- SCENE 8: Throne Room & Petrification (70.0 - 79.0s) ---
    l, r = make_pad_chord([33, 39, 45, 51, 57], 6.0, amp=0.25, cutoff=780, attack=0.6, release=1.2, bright=True)
    add_stereo(music, 70.0, l, r)
    add_stereo(sfx, 70.0, make_sub_boom(2.5, amp=0.42, f_start=76, f_end=24))
    # Petrification wave @ 73.6s
    add_stereo(sfx, 73.4, make_riser(0.5, amp=0.18, f0=600, f1=220))
    add_stereo(sfx, 73.6, make_sub_boom(2.2, amp=0.45, f_start=130, f_end=25))
    add_stereo(sfx, 73.6, make_clash(0.6, 0.28, 0.65))
    # Silence & single golden spark @ 77.5s
    add_stereo(sfx, 77.5, *pan_stereo(make_chime(86, 3.2, 0.20), 0.0))
    add_stereo(music, 77.6, *pan_stereo(make_piano_note(74, 2.8, 0.16), 0.0))

    # --- SCENE 9: Stardust Break Climax (79.0 - 89.0s) [Epic major-key triumph!] ---
    add_stereo(sfx, 79.8, make_clash(0.7, 0.32, 1.45))  # Stone shatter
    add_stereo(sfx, 79.9, make_sub_boom(2.2, amp=0.42, f_start=118, f_end=30))
    chords_s9 = [
        (79.0, [50, 57, 62, 66, 69]),  # D major
        (81.5, [47, 54, 59, 62, 66]),  # Bm7
        (83.5, [43, 50, 55, 59, 62]),  # G maj7
        (85.0, [45, 52, 57, 62, 66]),  # A/D climax
        (86.8, [50, 57, 62, 66, 74]),  # Radiant D major!
    ]
    for ts, ch in chords_s9:
        l, r = make_pad_chord(ch, 3.2, amp=0.25, cutoff=3200, attack=0.22, release=0.8, bright=True)
        add_stereo(music, ts, l, r)
    # Charge riser into Stardust Break beam
    add_stereo(sfx, 82.8, make_riser(2.2, amp=0.24, f0=140, f1=3800))
    add_stereo(sfx, 85.0, make_sub_boom(3.0, amp=0.52, f_start=135, f_end=25))
    add_stereo(sfx, 85.0, make_beam_roar(2.8, amp=0.34))
    # Null shatter @ 87.2s
    add_stereo(sfx, 87.2, make_sub_boom(2.6, amp=0.46, f_start=120, f_end=28))
    for k, m in enumerate([74, 78, 81, 86, 90]):
        add_stereo(sfx, 87.2 + k * 0.08, *pan_stereo(make_chime(m, 3.0, 0.14), -0.5 + 0.25 * k))

    # --- SCENE 10: Dawn Epilogue (89.0 - 96.0s) [Warm radiant D major] ---
    l, r = make_pad_chord([50, 57, 62, 66, 69, 74], 7.0, amp=0.21, cutoff=1700, attack=0.9, release=2.4)
    add_stereo(music, 89.0, l, r)
    for i, m in enumerate([74, 78, 81, 86, 81, 78, 74]):
        p = make_piano_note(m, dur=2.6, amp=0.14)
        add_stereo(music, 89.4 + i * 0.72, *pan_stereo(p, -0.3 + 0.1 * i))
    add_stereo(sfx, 89.2, *pan_stereo(make_crowd_roar(5.0, amp=0.05), 0.0))

    # Apply lush stereo reverb to music bus, light reverb to SFX
    music_rev = simple_stereo_reverb(music, wet=0.28)
    sfx_rev = simple_stereo_reverb(sfx, wet=0.16)
    mix = music_rev * 0.78 + sfx_rev * 0.90

    # Gentle high-pass to eliminate DC/subsonic mud
    mix[:, 0] = hp_filter(mix[:, 0], 28.0, order=2)
    mix[:, 1] = hp_filter(mix[:, 1], 28.0, order=2)

    # Soft tape saturation + broadcast limiter (-1.0 dBFS peak ceiling = 0.89125)
    mix = np.tanh(mix * 1.15)
    peak = float(np.max(np.abs(mix)))
    target = 10.0 ** (-1.0 / 20.0)  # -1.0 dBFS
    if peak > 1e-6:
        mix *= (target / peak)

    # Fade in/out cleanly
    fade_in = int(0.18 * SR)
    fade_out = int(1.6 * SR)
    mix[:fade_in] *= np.linspace(0.0, 1.0, fade_in)[:, None]
    mix[-fade_out:] *= np.linspace(1.0, 0.0, fade_out)[:, None]

    # Write 16-bit PCM stereo WAV
    pcm = np.clip(mix * 32767.0, -32767, 32767).astype(np.int16)
    with wave.open(output_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    final_peak_db = 20.0 * np.log10(max(float(np.max(np.abs(mix))), 1e-9))
    rms_db = 20.0 * np.log10(max(float(np.sqrt(np.mean(mix ** 2))), 1e-9))
    print(f"Audio synthesized: {output_path} | {DURATION:.1f}s @ {SR}Hz stereo | Peak={final_peak_db:.2f} dBFS | RMS={rms_db:.2f} dBFS")


if __name__ == "__main__":
    build_audio()
