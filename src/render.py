"""
Theatrical Director & Streaming Frame Renderer
星屑ブロウル ～虚空の使者～ (100% Pure Code Cinema)
"""

import os
import sys
import math
import time
import subprocess
import numpy as np
import cairo

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from timeline import FPS, DURATION, TOTAL_FRAMES, SUBTITLES, CUTINS, IMPACTS, get_scene
from backgrounds import (
    draw_nebula_intro, draw_arena, draw_void_seed_sky,
    draw_ruins, draw_fortress, draw_throne
)
from characters import (
    draw_hino, draw_pofu, draw_luna, draw_gald,
    draw_raika, draw_garm, draw_null, draw_voidling
)
from vfx import (
    draw_speed_lines, draw_shockwave, draw_lightning_bolt,
    draw_beam, draw_particle_burst, draw_floating_sparkles,
    apply_post_fx
)
from typography import (
    composite_title_card, composite_cutin, composite_subtitle, composite_end_card
)


def compute_shake(t: float, base_amp=0.0):
    amp = base_amp
    for imp in IMPACTS:
        dt = t - imp
        if 0.0 <= dt < 0.45:
            amp += 16.0 * math.exp(-dt * 8.5)
    if amp <= 0.1:
        return 0.0, 0.0, 0.0
    sx = math.sin(t * 73.0) * amp
    sy = math.cos(t * 61.0) * amp * 0.72
    return sx, sy, amp


def render_frame(frame_idx: int, w: int, h: int) -> np.ndarray:
    t = frame_idx / FPS
    sid, sname, prog, st = get_scene(t)

    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
    ctx = cairo.Context(surface)

    sx, sy, shake_mag = compute_shake(t)
    # Default theatrical FX params
    bloom = 0.44
    flare = 0.0
    flare_col = (255, 200, 125)
    chroma = 1 if shake_mag > 7.0 else 0
    if shake_mag > 12.0:
        chroma = 4
    flash = 0.0
    tint = (1.0, 1.0, 1.0)
    letterbox = 0.085
    vignette = 0.34

    # Slight smooth camera zoom & shake
    cam_zoom = 1.0
    if sid in (2, 7, 9):
        cam_zoom = 1.02 + 0.025 * math.sin(prog * math.pi)
    elif sid == 8:
        cam_zoom = 1.0 + 0.06 * prog

    ctx.save()
    ctx.translate(w * 0.5 + sx, h * 0.5 + sy)
    ctx.scale(cam_zoom, cam_zoom)
    ctx.translate(-w * 0.5, -h * 0.5)

    fy = h * 0.78  # Main ground line

    # =========================================================================
    # SCENE 1: COSMIC INTRO (0.0 - 8.0s)
    # =========================================================================
    if sid == 1:
        draw_nebula_intro(ctx, w, h, t, prog)
        draw_floating_sparkles(ctx, w, h, t, count=48, color=(0.95, 0.78, 1.0), seed=12, speed_y=-28)
        bloom = 0.58
        flare = 0.35 + 0.45 * max(0.0, math.exp(-abs(t - 4.6) * 2.5))
        flare_col = (255, 160, 235)
        if 4.55 <= t <= 4.95:
            flash = 0.42 * math.exp(-(t - 4.55) * 9.0)
        tint = (1.06, 0.96, 1.04)

    # =========================================================================
    # SCENE 2: STARDUST ARENA DUEL (8.0 - 19.0s)
    # =========================================================================
    elif sid == 2:
        draw_arena(ctx, w, h, t, mood="day", shake_x=sx)
        # Choreographed dashes & clashes
        clash_phase = abs(math.sin((t - 8.0) * 1.45))
        hino_x = w * (0.28 + 0.14 * clash_phase)
        pofu_x = w * (0.72 - 0.14 * clash_phase)
        # Afterimage trails on peak dash
        if clash_phase > 0.65:
            draw_speed_lines(ctx, w, h, t, color=(1.0, 0.92, 0.68), alpha=0.22, count=34)
        draw_hino(ctx, hino_x, fy, t, scale=1.18, facing=1, pose="attack" if clash_phase > 0.6 else "run")
        draw_pofu(ctx, pofu_x, fy, t, scale=1.18, facing=-1, pose="attack" if clash_phase > 0.6 else "idle", wand_glow=1.25)

        for tc in (10.0, 12.5, 14.6, 17.4):
            dt = t - tc
            if 0.0 <= dt < 0.7:
                draw_shockwave(ctx, w * 0.5, h * 0.58, 30 + dt * 420, (1.0, 0.90, 0.55), max(0.0, 1.0 - dt * 1.5), 14)
                draw_particle_burst(ctx, w * 0.5, h * 0.58, dt, count=28, color=(1.0, 0.80, 0.32), speed=380, seed=int(tc * 10))
                flare = max(flare, 0.65 * math.exp(-dt * 4.0))
        if 9.95 <= t <= 10.2:
            flash = 0.25 * math.exp(-(t - 9.95) * 10.0)
        tint = (0.94, 1.0, 1.07)

    # =========================================================================
    # SCENE 3: VOID SEED INVASION (19.0 - 29.0s)
    # =========================================================================
    elif sid == 3:
        draw_arena(ctx, w, h, t, mood="crisis", shake_x=sx)
        seed_int = min(1.15, 0.35 + prog * 1.1)
        draw_void_seed_sky(ctx, w, h, t, intensity=seed_int)
        if t < 20.6:
            draw_lightning_bolt(ctx, w * 0.5, 0, w * 0.5, h * 0.35, t, color=(0.95, 0.48, 1.0), width=6.0)
        # Heroes assemble
        draw_luna(ctx, w * 0.17, fy, t, scale=1.08, facing=1, pose="cast")
        draw_gald(ctx, w * 0.29, fy, t, scale=1.12, facing=1, pose="attack")
        draw_hino(ctx, w * 0.42, fy, t, scale=1.10, facing=1, pose="attack")
        draw_pofu(ctx, w * 0.53, fy, t, scale=1.05, facing=1, pose="idle", wand_glow=1.0)
        # Swarm of Voidlings
        for k in range(5):
            vx = w * (0.68 + k * 0.068) - math.sin(t * 2.0 + k) * 14
            vy = h * (0.52 + 0.09 * math.sin(k * 1.7 + t * 2.5))
            draw_voidling(ctx, vx, vy, t, scale=0.92 + (k % 2) * 0.18)
        # Garm's colossal arrival @ 26.0s
        if t >= 25.4:
            g_a = min(1.0, (t - 25.4) / 0.6)
            gx = w * (0.88 - 0.10 * g_a)
            draw_garm(ctx, gx, fy + 10, t, scale=1.15 * g_a + 0.25, facing=-1)
            if t < 26.5:
                draw_shockwave(ctx, gx, fy - 90, 40 + (t - 25.4) * 320, (0.88, 0.38, 1.0), max(0.0, 1.0 - (t - 25.4)), 14)
        bloom = 0.58
        flare = 0.32 + 0.35 * max(0.0, math.exp(-abs(t - 26.0) * 2.5))
        flare_col = (255, 110, 225)
        tint = (1.12, 0.88, 1.08)

    # =========================================================================
    # SCENE 4: VOID EXPLOSION (29.0 - 35.0s)
    # =========================================================================
    elif sid == 4:
        draw_arena(ctx, w, h, t, mood="crisis", shake_x=sx)
        draw_speed_lines(ctx, w, h, t, color=(0.95, 0.55, 1.0), alpha=0.52, count=56)
        exp_t = max(0.0, t - 29.0)
        r = 65.0 + (exp_t ** 2.35) * 48.0
        rg = cairo.RadialGradient(w * 0.5, h * 0.45, r * 0.15, w * 0.5, h * 0.45, r * 1.4)
        rg.add_color_stop_rgba(0.0, 0.04, 0.0, 0.08, 1.0)
        rg.add_color_stop_rgba(0.60, 0.16, 0.02, 0.28, 0.98)
        rg.add_color_stop_rgba(0.84, 1.0, 0.65, 1.0, 0.98)
        rg.add_color_stop_rgba(1.0, 0.72, 0.18, 1.0, 0.0)
        ctx.set_source(rg)
        ctx.arc(w * 0.5, h * 0.45, r * 1.4, 0, math.tau)
        ctx.fill()
        if 30.6 <= t <= 31.4:
            flash = 0.62 * math.exp(-abs(t - 30.85) * 5.2)
        # Fade into total darkness at end of explosion
        if t > 32.8:
            dark = min(1.0, (t - 32.8) / 2.0)
            ctx.set_source_rgba(0.02, 0.01, 0.04, dark)
            ctx.rectangle(0, 0, w, h)
            ctx.fill()
        flare = 0.92
        flare_col = (255, 130, 240)
        chroma = 5

    # =========================================================================
    # SCENE 5: RUINS (35.0 - 44.0s)
    # =========================================================================
    elif sid == 5:
        draw_ruins(ctx, w, h, t, scroll_x=0.0)
        draw_hino(ctx, w * 0.38, fy, t, scale=1.12, facing=1, pose="idle")
        draw_pofu(ctx, w * 0.52, fy, t, scale=1.12, facing=-1, pose="idle", wand_glow=0.72)
        if t >= 39.2:
            a_in = min(1.0, (t - 39.2) / 1.0)
            draw_luna(ctx, w * (0.08 + 0.18 * a_in), fy, t, scale=1.08, facing=1, pose="idle")
            draw_gald(ctx, w * (0.02 + 0.12 * a_in), fy, t, scale=1.10, facing=1, pose="idle")
        draw_floating_sparkles(ctx, w, h, t, count=24, color=(0.72, 0.86, 1.0), seed=33, speed_y=-18)
        tint = (1.10, 0.98, 0.90)
        bloom = 0.42

    # =========================================================================
    # SCENE 6: JOURNEY & RAIKA (44.0 - 55.0s)
    # =========================================================================
    elif sid == 6:
        draw_ruins(ctx, w, h, t, scroll_x=(t - 44.0) * 140.0)
        draw_gald(ctx, w * 0.16, fy, t, scale=1.04, facing=1, pose="attack" if t > 51.0 else "run")
        draw_luna(ctx, w * 0.27, fy, t, scale=1.02, facing=1, pose="idle")
        draw_hino(ctx, w * 0.38, fy, t, scale=1.06, facing=1, pose="run")
        draw_pofu(ctx, w * 0.48, fy, t, scale=1.02, facing=1, pose="idle")

        # Raika's lightning entrance @ 48.9s!
        if t >= 48.6:
            rx = w * (0.98 - 0.38 * min(1.0, (t - 48.6) / 0.35))
            draw_raika(ctx, rx, fy, t, scale=1.08, facing=1 if t > 49.4 else -1, pose="idle")
            if t < 49.6:
                draw_lightning_bolt(ctx, w, h * 0.46, rx, fy - 70, t, color=(0.35, 0.95, 1.0), width=8.0, seed=49)
                draw_shockwave(ctx, rx, fy - 65, 30 + (t - 48.6) * 340, (0.35, 0.95, 1.0), max(0.0, 1.0 - (t - 48.6)), 12)
                flare = 0.72
                flare_col = (255, 235, 110)

        # Garm clash @ 51.0 - 53.0s
        if 50.2 <= t <= 53.2:
            draw_garm(ctx, w * 0.80, fy + 8, t, scale=1.06, facing=-1)
            if t >= 52.3:
                dt = t - 52.3
                draw_beam(ctx, w * 0.20, h * 0.56, w * 0.94, h * 0.42, 16 * max(0.0, 1.0 - dt * 1.3),
                          (1.0, 0.88, 0.45), (1.0, 1.0, 1.0), alpha=max(0.0, 1.0 - dt))
                draw_particle_burst(ctx, w * 0.80, fy - 95, dt, count=34, color=(0.95, 0.52, 1.0), speed=380, seed=52)
                flash = 0.45 * math.exp(-dt * 7.0)
        bloom = 0.50

    # =========================================================================
    # SCENE 7: SKY FORTRESS & SPECIAL-MOVE CUT-INS (55.0 - 70.0s)
    # =========================================================================
    elif sid == 7:
        gate_open = max(0.0, min(1.0, (t - 68.5) / 1.3))
        draw_fortress(ctx, w, h, t, gate_open=gate_open)

        # Heroes in dramatic battle line
        draw_gald(ctx, w * 0.11, fy, t, scale=1.02, facing=1, pose="attack" if 63.0 <= t <= 64.7 else "idle")
        draw_luna(ctx, w * 0.22, fy, t, scale=1.00, facing=1, pose="cast" if 60.5 <= t <= 62.1 else "idle")
        draw_hino(ctx, w * 0.34, fy, t, scale=1.04, facing=1, pose="attack" if 57.8 <= t <= 59.6 else "idle")
        draw_raika(ctx, w * 0.45, fy, t, scale=1.02, facing=1, pose="attack" if 65.7 <= t <= 67.3 else "idle")
        draw_pofu(ctx, w * 0.56, fy, t, scale=1.04, facing=1, pose="cast" if 67.3 <= t <= 68.8 else "idle",
                  wand_glow=1.9 if 67.3 <= t <= 68.8 else 1.1)

        # Voidling army before the gate
        if t < 68.6:
            for k in range(5):
                vx = w * (0.72 + (k % 3) * 0.068)
                vy = h * (0.52 + (k // 3) * 0.12)
                draw_voidling(ctx, vx, vy, t, scale=0.88)

        # Active special-move VFX bursts
        for tc, col, kind in [
            (58.0, (1.0, 0.45, 0.12), "flame"),
            (60.6, (0.38, 0.72, 1.0), "moon"),
            (63.2, (1.0, 0.28, 0.32), "slash"),
            (65.8, (1.0, 0.90, 0.22), "bolt"),
            (67.4, (0.85, 0.42, 1.0), "star"),
        ]:
            dt = t - tc
            if 0.0 <= dt < 1.3:
                draw_speed_lines(ctx, w, h, t, color=col, alpha=0.35 * max(0.0, 1.0 - dt), count=44)
                draw_shockwave(ctx, w * 0.76, h * 0.58, 35 + dt * 360, col, max(0.0, 1.0 - dt), 16)
                draw_particle_burst(ctx, w * 0.76, h * 0.58, dt, count=30, color=col, speed=360, seed=int(tc))
                if kind == "bolt":
                    draw_lightning_bolt(ctx, w * 0.45, h * 0.56, w * 0.80, h * 0.56, t, color=(0.35, 0.95, 1.0), width=9.0, seed=66)
                elif kind == "slash":
                    draw_beam(ctx, w * 0.32, h * 0.35, w * 0.92, h * 0.72, 18 * max(0.0, 1.0 - dt), col, (1.0, 1.0, 1.0), max(0.0, 1.0 - dt))
                flare = max(flare, 0.75 * math.exp(-dt * 3.0))
                flare_col = (int(col[2] * 255), int(col[1] * 255), int(col[0] * 255))
                if dt < 0.14:
                    flash = max(flash, 0.34 * (1.0 - dt / 0.14))

        bloom = 0.55
        tint = (0.94, 0.98, 1.08)

    # =========================================================================
    # SCENE 8: THRONE & PETRIFICATION (70.0 - 79.0s)
    # =========================================================================
    elif sid == 8:
        draw_throne(ctx, w, h, t, radiant=0.0)
        stone = 0.0 if t < 73.6 else min(1.0, (t - 73.6) / 0.55)
        draw_luna(ctx, w * 0.14, fy, t, scale=1.06, facing=1, stone=stone)
        draw_raika(ctx, w * 0.24, fy, t, scale=1.06, facing=1, stone=stone)
        draw_gald(ctx, w * 0.34, fy, t, scale=1.08, facing=1, stone=stone)
        draw_hino(ctx, w * 0.44, fy, t, scale=1.08, facing=1, stone=stone)

        spark_boost = 0.0 if t < 77.2 else min(2.4, (t - 77.2) * 1.45)
        draw_pofu(ctx, w * 0.54, fy, t, scale=1.10, facing=1, pose="cast" if spark_boost > 0.2 else "idle",
                  wand_glow=0.6 + spark_boost)
        draw_null(ctx, w * 0.78, fy + 10, t, scale=1.12, power=1.0)

        # Petrification wave @ 73.6s
        if 73.5 <= t <= 74.6:
            dt = t - 73.5
            draw_shockwave(ctx, w * 0.75, h * 0.52, 40 + dt * 950, (0.92, 0.36, 1.0), max(0.0, 1.0 - dt), 20)
            flash = 0.48 * math.exp(-dt * 6.0)
            flare = 0.75 * math.exp(-dt * 3.0)
            flare_col = (255, 110, 230)

        # Single golden spark of hope @ 77.5s
        if t >= 77.4:
            dt = t - 77.4
            draw_floating_sparkles(ctx, w, h, t, count=34, color=(1.0, 0.92, 0.52), seed=77, speed_y=-46)
            draw_shockwave(ctx, w * 0.57, fy - 76, 10 + dt * 165, (1.0, 0.90, 0.48), max(0.0, 0.85 - dt * 0.4), 8)
        bloom = 0.58
        tint = (1.10, 0.90, 1.06)

    # =========================================================================
    # SCENE 9: STARDUST BREAK CLIMAX (79.0 - 89.0s) — OPEN-GATE EXPANSION!
    # =========================================================================
    elif sid == 9:
        # Dramatically expand Cinemascope letterbox to full open-gate!
        letterbox = max(0.0, 0.085 * (1.0 - min(1.0, prog * 4.0)))
        rad = min(1.0, max(0.0, (t - 84.5) / 3.0))
        draw_throne(ctx, w, h, t, radiant=rad)

        stone_left = max(0.0, 1.0 - max(0.0, (t - 79.8) / 0.45))
        draw_luna(ctx, w * 0.13, fy, t, scale=1.06, facing=1, pose="cast", stone=stone_left)
        draw_raika(ctx, w * 0.23, fy, t, scale=1.06, facing=1, pose="attack", stone=stone_left)
        draw_gald(ctx, w * 0.33, fy, t, scale=1.08, facing=1, pose="attack", stone=stone_left)
        draw_hino(ctx, w * 0.43, fy, t, scale=1.08, facing=1, pose="attack", stone=stone_left)
        draw_pofu(ctx, w * 0.53, fy, t, scale=1.14, facing=1, pose="cast", wand_glow=2.6)

        # Stone shatter awakening burst @ 79.9s
        if 79.8 <= t <= 81.2:
            dt = t - 79.8
            draw_shockwave(ctx, w * 0.42, fy - 70, 30 + dt * 680, (1.0, 0.92, 0.55), max(0.0, 1.0 - dt * 0.8), 18)
            draw_particle_burst(ctx, w * 0.32, fy - 70, dt, count=42, color=(1.0, 0.90, 0.52), speed=380, seed=80)

        # Null fades & shatters after 87.2s
        if t < 87.4:
            draw_null(ctx, w * 0.80, fy + 10, t, scale=1.14, power=1.5 if t < 85.0 else max(0.1, 1.5 - (t - 85.0) * 0.6))

        # 4 colored hero beams converge into Pofu's wand! (81.6 - 87.0s)
        if 81.6 <= t <= 87.2:
            wx, wy = w * 0.57, fy - 78
            for hx, hcol in [
                (w * 0.16, (0.42, 0.72, 1.0)),
                (w * 0.25, (0.35, 0.95, 1.0)),
                (w * 0.35, (1.0, 0.32, 0.35)),
                (w * 0.45, (1.0, 0.52, 0.14)),
            ]:
                draw_beam(ctx, hx, fy - 86, wx, wy, 7.5, hcol, (1.0, 1.0, 1.0), alpha=0.88)

        # COLOSSAL STARDUST BREAK BEAM! (85.0 - 87.3s)
        if 85.0 <= t <= 87.4:
            dt = t - 85.0
            draw_speed_lines(ctx, w, h, t, color=(1.0, 0.94, 0.65), alpha=0.55, count=64)
            bw = 38.0 + 26.0 * math.sin(dt * 14.0)
            draw_beam(ctx, w * 0.56, fy - 78, w * 0.98, fy - 78, bw,
                      (1.0, 0.82, 0.32), (1.0, 1.0, 1.0), alpha=0.98)
            flare = 1.15
            flare_col = (140, 225, 255)
            chroma = 4

        # Null shatter into stardust @ 87.2s
        if t >= 87.1:
            dt = t - 87.1
            draw_particle_burst(ctx, w * 0.80, fy - 110, dt, count=64, color=(1.0, 0.92, 0.62), speed=520, seed=87)
            draw_shockwave(ctx, w * 0.80, fy - 110, 40 + dt * 780, (1.0, 0.96, 0.80), max(0.0, 1.0 - dt * 0.7), 22)
            flash = max(flash, 0.82 * math.exp(-dt * 2.8))

        draw_floating_sparkles(ctx, w, h, t, count=54, color=(1.0, 0.92, 0.58), seed=90, speed_y=-48)
        bloom = 0.72

    # =========================================================================
    # SCENE 10: DAWN EPILOGUE (89.0 - 96.0s)
    # =========================================================================
    else:
        draw_arena(ctx, w, h, t, mood="dawn")
        draw_gald(ctx, w * 0.22, fy, t, scale=1.08, facing=1, pose="idle")
        draw_luna(ctx, w * 0.34, fy, t, scale=1.06, facing=1, pose="idle")
        draw_raika(ctx, w * 0.46, fy, t, scale=1.08, facing=1, pose="idle")
        draw_hino(ctx, w * 0.58, fy, t, scale=1.10, facing=1, pose="idle")
        draw_pofu(ctx, w * 0.70, fy, t, scale=1.10, facing=-1, pose="idle", wand_glow=1.35)
        draw_floating_sparkles(ctx, w, h, t, count=52, color=(1.0, 0.92, 0.66), seed=100, speed_y=-24)
        bloom = 0.56
        flare = 0.38
        flare_col = (165, 225, 255)
        tint = (0.94, 1.0, 1.06)

    ctx.restore()

    # Convert Cairo ARGB32 (little-endian BGRA) -> BGR uint8
    buf = surface.get_data()
    arr = np.frombuffer(buf, dtype=np.uint8).reshape((h, w, 4))
    bgr = arr[:, :, :3].copy()

    # Post-processing HDR pipeline
    bgr = apply_post_fx(
        bgr,
        bloom_strength=bloom,
        flare_strength=flare,
        flare_color_bgr=flare_col,
        chroma_px=chroma,
        flash=flash,
        tint_bgr=tint,
        vignette=vignette,
        grain=3.8,
        letterbox_ratio=letterbox,
        frame_idx=frame_idx,
    )

    # Typography overlays (sharp & crisp on top of graded frame)
    if 4.5 <= t <= 7.8:
        a = min(1.0, (t - 4.5) / 0.5) * min(1.0, (7.8 - t) / 0.5)
        bgr = composite_title_card(bgr, a)

    for ts, te, jp, en, col, _ in CUTINS:
        if ts <= t <= te:
            bgr = composite_cutin(bgr, jp, en, col, (t - ts) / (te - ts))

    if t >= 93.4:
        a = min(1.0, (t - 93.4) / 0.8)
        bgr = composite_end_card(bgr, a)

    for ts, te, spk, txt in SUBTITLES:
        if ts <= t <= te:
            a = min(1.0, (t - ts) / 0.18) * min(1.0, (te - t) / 0.18)
            bgr = composite_subtitle(bgr, spk, txt, a)
            break

    return bgr


def main():
    w = int(os.environ.get("VIDEO_W", "1280"))
    h = int(os.environ.get("VIDEO_H", "720"))
    audio_path = os.environ.get("AUDIO_PATH", "build/audio.wav")
    out_path = os.environ.get("OUT_PATH", "out/final.mp4")
    os.makedirs(os.path.dirname(out_path), exist_ok=True)

    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-f", "rawvideo", "-vcodec", "rawvideo",
        "-s", f"{w}x{h}", "-pix_fmt", "bgr24", "-r", str(FPS),
        "-i", "-",
        "-i", audio_path,
        "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "256k",
        "-shortest", "-movflags", "+faststart",
        out_path,
    ]
    print(f"Rendering {TOTAL_FRAMES} frames ({DURATION:.1f}s @ {FPS}fps, {w}x{h}) -> {out_path}")
    t0 = time.time()
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(TOTAL_FRAMES):
        frame = render_frame(i, w, h)
        proc.stdin.write(frame.tobytes())
        if (i + 1) % 240 == 0 or i == TOTAL_FRAMES - 1:
            el = time.time() - t0
            fps_act = (i + 1) / max(el, 1e-3)
            print(f"  [{i + 1}/{TOTAL_FRAMES}] {el:.1f}s elapsed ({fps_act:.1f} fps)")
    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"ffmpeg exited with code {rc}")
    size_mb = os.path.getsize(out_path) / (1024 * 1024)
    print(f"DONE: {out_path} ({size_mb:.2f} MB) in {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
