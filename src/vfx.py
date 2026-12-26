"""
HDR Post-Processing & Dynamic Battle VFX Pipeline (NumPy / OpenCV / PyCairo).
- Multi-scale Gaussian Bloom
- Horizontal Anamorphic Lens Flare
- Speed Lines, Shockwave Rings, Lightning Bolts, Energy Beams
- Chromatic Aberration, Subtle Film Grain, Vignette, Open-Gate Letterbox
"""

import math
import numpy as np
import cv2
import cairo


def draw_speed_lines(ctx, w, h, t, cx=None, cy=None, color=(1.0, 0.92, 0.72), alpha=0.38, count=48):
    if cx is None:
        cx = w * 0.5
    if cy is None:
        cy = h * 0.5
    rng = np.random.default_rng(int(t * 24) % 997 + 13)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    for _ in range(count):
        ang = rng.uniform(0, math.tau)
        r0 = rng.uniform(h * 0.24, h * 0.42)
        r1 = rng.uniform(h * 0.65, w * 0.95)
        lw = rng.uniform(1.5, 5.2)
        ctx.set_line_width(lw)
        ctx.set_source_rgba(color[0], color[1], color[2], alpha * rng.uniform(0.35, 1.0))
        ctx.move_to(cx + math.cos(ang) * r0, cy + math.sin(ang) * r0)
        ctx.line_to(cx + math.cos(ang) * r1, cy + math.sin(ang) * r1)
        ctx.stroke()


def draw_shockwave(ctx, x, y, radius, color=(1.0, 0.94, 0.78), alpha=0.85, thickness=14.0):
    if radius <= 2 or alpha <= 0.01:
        return
    ctx.set_line_width(thickness)
    ctx.set_source_rgba(color[0], color[1], color[2], alpha)
    ctx.arc(x, y, radius, 0, math.tau)
    ctx.stroke()
    ctx.set_line_width(max(2.0, thickness * 0.35))
    ctx.set_source_rgba(1.0, 1.0, 1.0, min(1.0, alpha * 1.15))
    ctx.arc(x, y, radius, 0, math.tau)
    ctx.stroke()


def draw_lightning_bolt(ctx, x1, y1, x2, y2, t, color=(0.35, 0.92, 1.0), width=7.0, seed=5):
    rng = np.random.default_rng(int(t * 20) + seed * 31)
    segs = 9
    pts = [(x1, y1)]
    for i in range(1, segs):
        f = i / segs
        px = x1 + (x2 - x1) * f + rng.uniform(-24, 24)
        py = y1 + (y2 - y1) * f + rng.uniform(-28, 28)
        pts.append((px, py))
    pts.append((x2, y2))

    # Outer cyan glow
    ctx.set_line_width(width * 2.4)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.set_source_rgba(color[0], color[1], color[2], 0.45)
    ctx.move_to(*pts[0])
    for p in pts[1:]:
        ctx.line_to(*p)
    ctx.stroke()

    # Crisp white core
    ctx.set_line_width(width * 0.85)
    ctx.set_source_rgba(1.0, 1.0, 1.0, 0.98)
    ctx.move_to(*pts[0])
    for p in pts[1:]:
        ctx.line_to(*p)
    ctx.stroke()


def draw_beam(ctx, x1, y1, x2, y2, half_w, color_outer=(0.95, 0.55, 1.0), color_inner=(1.0, 1.0, 0.96), alpha=0.95):
    # Multi-layer additive-feeling glowing energy beam
    for mult, col, a in [
        (2.4, color_outer, alpha * 0.28),
        (1.45, color_outer, alpha * 0.58),
        (0.75, color_inner, alpha * 0.98),
    ]:
        ctx.set_line_width(half_w * 2.0 * mult)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.set_source_rgba(col[0], col[1], col[2], a)
        ctx.move_to(x1, y1)
        ctx.line_to(x2, y2)
        ctx.stroke()


def draw_particle_burst(ctx, x, y, age, count=26, color=(1.0, 0.84, 0.36), speed=290.0, seed=11):
    if age < 0 or age > 1.4:
        return
    rng = np.random.default_rng(seed)
    a_base = max(0.0, 1.0 - age / 1.35)
    for _ in range(count):
        ang = rng.uniform(0, math.tau)
        spd = speed * rng.uniform(0.35, 1.25)
        px = x + math.cos(ang) * spd * age
        py = y + math.sin(ang) * spd * age + 90.0 * age * age
        r = rng.uniform(2.5, 7.5) * a_base
        ctx.set_source_rgba(color[0], color[1], color[2], a_base * 0.92)
        ctx.arc(px, py, r, 0, math.tau)
        ctx.fill()


def draw_floating_sparkles(ctx, w, h, t, count=36, color=(1.0, 0.92, 0.62), seed=55, speed_y=-32.0):
    rng = np.random.default_rng(seed)
    for i in range(count):
        x = (rng.uniform(0, w) + math.sin(t * 0.9 + i) * 26.0) % w
        y = (rng.uniform(0, h) + t * speed_y * rng.uniform(0.5, 1.4)) % h
        r = rng.uniform(1.6, 4.8)
        a = 0.28 + 0.68 * abs(math.sin(t * 2.5 + i * 1.4))
        ctx.set_source_rgba(color[0], color[1], color[2], a)
        ctx.arc(x, y, r, 0, math.tau)
        ctx.fill()


def apply_post_fx(
    bgr: np.ndarray,
    bloom_strength: float = 0.42,
    flare_strength: float = 0.0,
    flare_color_bgr=(255, 195, 120),
    chroma_px: int = 0,
    flash: float = 0.0,
    tint_bgr=(1.0, 1.0, 1.0),
    vignette: float = 0.34,
    grain: float = 4.2,
    letterbox_ratio: float = 0.095,
    frame_idx: int = 0,
) -> np.ndarray:
    """Fast vectorized HDR post-processing pipeline on BGR uint8 frame."""
    h, w = bgr.shape[:2]
    f = bgr.astype(np.float32)

    # 1) Multi-scale Bloom (downsampled for high speed & wide cinema glow)
    if bloom_strength > 0.01:
        small = cv2.resize(f, (w // 4, h // 4), interpolation=cv2.INTER_LINEAR)
        bright = np.clip((small - 155.0) * 1.9, 0.0, 255.0)
        b1 = cv2.GaussianBlur(bright, (0, 0), sigmaX=6.0)
        b2 = cv2.GaussianBlur(bright, (0, 0), sigmaX=18.0)
        bloom_s = (b1 * 0.55 + b2 * 0.65)
        bloom = cv2.resize(bloom_s, (w, h), interpolation=cv2.INTER_LINEAR)
        f += bloom * bloom_strength

    # 2) Horizontal Anamorphic Lens Flare
    if flare_strength > 0.02:
        small = cv2.resize(f, (w // 4, h // 4), interpolation=cv2.INTER_LINEAR)
        bright = np.clip((small - 200.0) * 2.5, 0.0, 255.0)
        lum = np.mean(bright, axis=2)
        streak = cv2.GaussianBlur(lum, (65, 3), sigmaX=24.0, sigmaY=1.2)
        streak_u = cv2.resize(streak, (w, h), interpolation=cv2.INTER_LINEAR)
        fc = np.array(flare_color_bgr, dtype=np.float32) / 255.0
        f += streak_u[:, :, None] * fc[None, None, :] * (flare_strength * 0.95)

    # 3) Per-scene theatrical color grading tint
    if tint_bgr != (1.0, 1.0, 1.0):
        f[:, :, 0] *= tint_bgr[0]
        f[:, :, 1] *= tint_bgr[1]
        f[:, :, 2] *= tint_bgr[2]

    # 4) Dynamic chromatic aberration on impacts
    if chroma_px > 0:
        out_ca = f.copy()
        s = min(chroma_px, 12)
        out_ca[:, s:, 2] = f[:, :-s, 2]
        out_ca[:, :-s, 0] = f[:, s:, 0]
        f = out_ca

    # 5) Impact white flash
    if flash > 0.01:
        f = f + (255.0 - f) * min(flash, 0.92)

    # 6) Subtle vignette (cached lazily by shape)
    if vignette > 0.01:
        key = (h, w)
        if not hasattr(apply_post_fx, "_vig_cache"):
            apply_post_fx._vig_cache = {}
        if key not in apply_post_fx._vig_cache:
            yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
            nx = (xx - w * 0.5) / (w * 0.55)
            ny = (yy - h * 0.5) / (h * 0.60)
            dist = nx * nx + ny * ny
            apply_post_fx._vig_cache[key] = np.clip(dist, 0.0, 1.8)
        vig_mask = 1.0 - apply_post_fx._vig_cache[key] * vignette
        f *= np.clip(vig_mask, 0.35, 1.0)[:, :, None]

    # 7) Lightweight film grain (periodic RNG seed)
    if grain > 0.1:
        rng = np.random.default_rng(frame_idx % 120)
        g_small = rng.normal(0.0, grain, (h // 2, w // 2)).astype(np.float32)
        g_full = cv2.resize(g_small, (w, h), interpolation=cv2.INTER_NEAREST)
        f += g_full[:, :, None]

    out = np.clip(f, 0.0, 255.0).astype(np.uint8)

    # 8) Cinemascope Letterbox (smoothly opens up on climax!)
    if letterbox_ratio > 0.002:
        bar = int(h * letterbox_ratio)
        if bar > 0:
            out[:bar, :] = 0
            out[h - bar:, :] = 0

    return out
