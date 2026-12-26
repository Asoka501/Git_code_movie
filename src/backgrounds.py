"""
Layered theatrical parallax backgrounds rendered with PyCairo + NumPy/OpenCV.
Every frame is 100% procedurally generated from code.
"""

import math
import numpy as np
import cairo


def _lin_grad(stops):
    g = cairo.LinearGradient(0, 0, 0, 1)
    return g


def draw_starfield(ctx, w, h, t, count=140, seed=7, speed=0.02, tint=(1.0, 0.98, 1.0), alpha=0.85):
    rng = np.random.default_rng(seed)
    xs = rng.uniform(0, 1, count)
    ys = rng.uniform(0, 0.85, count)
    rs = rng.uniform(0.7, 2.6, count)
    tw = rng.uniform(0, math.tau, count)
    for i in range(count):
        x = ((xs[i] + t * speed * (0.3 + rs[i] * 0.25)) % 1.0) * w
        y = ys[i] * h
        pulse = 0.45 + 0.55 * abs(math.sin(t * (1.2 + rs[i] * 0.6) + tw[i]))
        a = alpha * pulse * (0.45 + 0.55 * (rs[i] / 2.6))
        ctx.set_source_rgba(tint[0], tint[1], tint[2], a)
        ctx.arc(x, y, rs[i], 0, math.tau)
        ctx.fill()


def draw_nebula_intro(ctx, w, h, t, prog):
    # Deep indigo -> obsidian cosmic gradient
    g = cairo.LinearGradient(0, 0, 0, h)
    g.add_color_stop_rgb(0.0, 0.03, 0.02, 0.09)
    g.add_color_stop_rgb(0.55, 0.09, 0.04, 0.18)
    g.add_color_stop_rgb(1.0, 0.02, 0.01, 0.05)
    ctx.set_source(g)
    ctx.rectangle(0, 0, w, h)
    ctx.fill()

    draw_starfield(ctx, w, h, t, count=170, seed=11, speed=0.008)

    # Swirling cosmic void singularity in center
    cx, cy = w * 0.5, h * 0.48
    max_r = h * (0.38 + 0.14 * math.sin(prog * math.pi * 0.8))
    rg = cairo.RadialGradient(cx, cy, max_r * 0.06, cx, cy, max_r * 1.65)
    rg.add_color_stop_rgba(0.0, 0.0, 0.0, 0.0, 1.0)
    rg.add_color_stop_rgba(0.24, 0.45, 0.12, 0.78, 0.90)
    rg.add_color_stop_rgba(0.45, 0.92, 0.35, 0.96, 0.38)
    rg.add_color_stop_rgba(0.75, 0.18, 0.07, 0.36, 0.16)
    rg.add_color_stop_rgba(1.0, 0.0, 0.0, 0.0, 0.0)
    ctx.set_source(rg)
    ctx.arc(cx, cy, max_r * 1.65, 0, math.tau)
    ctx.fill()

    # Accretion rings tilted in perspective
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(-0.18 + 0.06 * math.sin(t * 0.4))
    ctx.scale(1.0, 0.32)
    for k in range(5):
        rad = max_r * (0.48 + k * 0.22 + 0.03 * math.sin(t * 1.4 + k))
        ctx.set_line_width(4.5 - k * 0.6)
        ctx.set_source_rgba(0.78, 0.42, 1.0, 0.65 - k * 0.1)
        ctx.arc(0, 0, rad, t * (0.4 + k * 0.12), t * (0.4 + k * 0.12) + math.pi * 1.45)
        ctx.stroke()
    ctx.restore()

    # Black event horizon core
    ctx.set_source_rgb(0.01, 0.0, 0.03)
    ctx.arc(cx, cy, max_r * 0.20, 0, math.tau)
    ctx.fill()
    ctx.set_line_width(3.0)
    ctx.set_source_rgba(0.95, 0.78, 1.0, 0.85)
    ctx.arc(cx, cy, max_r * 0.205, 0, math.tau)
    ctx.stroke()


def draw_arena(ctx, w, h, t, mood="day", shake_x=0.0):
    """Grand Stardust Colosseum with layered sky, arches, banners, bokeh crowd, and perspective floor."""
    g = cairo.LinearGradient(0, 0, 0, h * 0.72)
    if mood == "day":
        g.add_color_stop_rgb(0.0, 0.14, 0.28, 0.56)
        g.add_color_stop_rgb(0.45, 0.42, 0.56, 0.78)
        g.add_color_stop_rgb(0.82, 0.96, 0.78, 0.58)
        g.add_color_stop_rgb(1.0, 1.0, 0.88, 0.72)
    elif mood == "crisis":
        g.add_color_stop_rgb(0.0, 0.09, 0.03, 0.16)
        g.add_color_stop_rgb(0.45, 0.28, 0.10, 0.34)
        g.add_color_stop_rgb(0.85, 0.58, 0.22, 0.38)
        g.add_color_stop_rgb(1.0, 0.28, 0.10, 0.24)
    else:  # dawn
        g.add_color_stop_rgb(0.0, 0.18, 0.26, 0.54)
        g.add_color_stop_rgb(0.38, 0.82, 0.52, 0.48)
        g.add_color_stop_rgb(0.75, 1.0, 0.80, 0.52)
        g.add_color_stop_rgb(1.0, 1.0, 0.95, 0.82)
    ctx.set_source(g)
    ctx.rectangle(0, 0, w, h)
    ctx.fill()

    # Soft volumetric clouds
    cloud_col = (1.0, 0.96, 0.90, 0.36) if mood != "crisis" else (0.55, 0.25, 0.58, 0.28)
    ctx.set_source_rgba(*cloud_col)
    for i in range(6):
        cx = ((i * 290 + t * 14 + shake_x * 0.2) % (w + 420)) - 210
        cy = h * (0.14 + 0.05 * (i % 3))
        ctx.save()
        ctx.translate(cx, cy)
        ctx.scale(2.8, 0.55)
        ctx.arc(0, 0, 75 + (i % 2) * 28, 0, math.tau)
        ctx.fill()
        ctx.restore()

    # Sun / celestial disc for day & dawn
    if mood in ("day", "dawn"):
        sx, sy = w * 0.5, h * (0.28 if mood == "dawn" else 0.22)
        sg = cairo.RadialGradient(sx, sy, 12, sx, sy, h * 0.45)
        sg.add_color_stop_rgba(0.0, 1.0, 0.98, 0.90, 0.95)
        sg.add_color_stop_rgba(0.18, 1.0, 0.84, 0.52, 0.55)
        sg.add_color_stop_rgba(1.0, 1.0, 0.72, 0.35, 0.0)
        ctx.set_source(sg)
        ctx.arc(sx, sy, h * 0.45, 0, math.tau)
        ctx.fill()

    # Distant colosseum silhouette wall & grand arches
    wall_y = h * 0.42
    wall_col = (0.22, 0.20, 0.36) if mood == "day" else ((0.14, 0.06, 0.20) if mood == "crisis" else (0.28, 0.20, 0.34))
    ctx.set_source_rgb(*wall_col)
    ctx.rectangle(0, wall_y, w, h * 0.30)
    ctx.fill()

    arch_count = 11
    aw = w / arch_count
    for i in range(arch_count):
        ax = i * aw + aw * 0.5 + shake_x * 0.12
        ctx.set_source_rgba(0.08, 0.06, 0.14, 0.42)
        ctx.arc(ax, wall_y + 38, aw * 0.28, math.pi, 0)
        ctx.line_to(ax + aw * 0.28, wall_y + 115)
        ctx.line_to(ax - aw * 0.28, wall_y + 115)
        ctx.close_path()
        ctx.fill()

    # Animated stadium bokeh crowd
    rng = np.random.default_rng(42)
    palette = [
        (1.0, 0.52, 0.42), (0.45, 0.78, 1.0), (1.0, 0.86, 0.42),
        (0.84, 0.52, 1.0), (0.48, 0.96, 0.78),
    ]
    for row in range(4):
        ry = h * (0.46 + row * 0.048)
        n_dots = 46
        for j in range(n_dots):
            px = (j + 0.5) * (w / n_dots) + rng.uniform(-6, 6) + shake_x * 0.18
            bob = math.sin(t * (4.2 + row * 0.7) + j * 1.3 + row) * (2.5 if mood != "crisis" else 1.0)
            col = palette[(j * 3 + row * 2) % len(palette)]
            dim = 0.65 if mood != "crisis" else 0.42
            ctx.set_source_rgba(col[0] * dim, col[1] * dim, col[2] * dim, 0.72)
            ctx.arc(px, ry + bob, 5.8 + row * 1.1, 0, math.tau)
            ctx.fill()

    # Waving tall arena banners
    banner_xs = [w * 0.12, w * 0.34, w * 0.66, w * 0.88]
    banner_cols = [(0.92, 0.36, 0.24), (0.28, 0.58, 0.95), (0.95, 0.72, 0.22), (0.68, 0.34, 0.92)]
    for i, bx in enumerate(banner_xs):
        bx += shake_x * 0.22
        ctx.set_source_rgb(0.88, 0.86, 0.92)
        ctx.rectangle(bx - 2, h * 0.20, 4, h * 0.48)
        ctx.fill()
        wave = math.sin(t * 3.8 + i * 1.4) * 14.0
        ctx.set_source_rgba(*banner_cols[i], 0.90)
        ctx.move_to(bx + 2, h * 0.22)
        ctx.curve_to(bx + 36, h * 0.22 + wave * 0.5, bx + 66, h * 0.20 - wave * 0.5, bx + 92, h * 0.23 + wave)
        ctx.line_to(bx + 88, h * 0.31 + wave)
        ctx.curve_to(bx + 62, h * 0.29 - wave * 0.5, bx + 32, h * 0.31 + wave * 0.5, bx + 2, h * 0.30)
        ctx.close_path()
        ctx.fill()

    # Perspective tiled arena floor
    floor_y = h * 0.66
    fg = cairo.LinearGradient(0, floor_y, 0, h)
    if mood == "day":
        fg.add_color_stop_rgb(0.0, 0.52, 0.46, 0.48)
        fg.add_color_stop_rgb(0.45, 0.32, 0.28, 0.34)
        fg.add_color_stop_rgb(1.0, 0.16, 0.14, 0.20)
    elif mood == "crisis":
        fg.add_color_stop_rgb(0.0, 0.24, 0.12, 0.28)
        fg.add_color_stop_rgb(1.0, 0.08, 0.04, 0.12)
    else:
        fg.add_color_stop_rgb(0.0, 0.68, 0.54, 0.46)
        fg.add_color_stop_rgb(1.0, 0.24, 0.18, 0.22)
    ctx.set_source(fg)
    ctx.rectangle(0, floor_y, w, h - floor_y)
    ctx.fill()

    # Perspective tile lines
    ctx.set_line_width(1.6)
    line_col = (1.0, 0.90, 0.72, 0.22) if mood != "crisis" else (0.85, 0.42, 1.0, 0.22)
    ctx.set_source_rgba(*line_col)
    vx, vy = w * 0.5, h * 0.45
    for k in range(-9, 10):
        bx = w * 0.5 + k * (w * 0.11)
        ctx.move_to(vx + (bx - vx) * 0.35, floor_y)
        ctx.line_to(bx, h)
        ctx.stroke()
    for r in range(1, 5):
        ry = floor_y + ((r / 4.5) ** 1.6) * (h - floor_y)
        ctx.move_to(0, ry)
        ctx.line_to(w, ry)
        ctx.stroke()

    # Glowing golden ring border line on floor
    ctx.set_line_width(3.0)
    ctx.set_source_rgba(1.0, 0.82, 0.38, 0.62 if mood != "crisis" else 0.35)
    ctx.move_to(0, h * 0.83)
    ctx.line_to(w, h * 0.83)
    ctx.stroke()


def draw_void_seed_sky(ctx, w, h, t, intensity=1.0):
    """Cracked purple sky fracture + descending Void Seed black-hole sphere."""
    cx, cy = w * 0.5, h * 0.31
    # Jagged sky fracture lightning crack
    ctx.set_line_width(8.0 * intensity)
    ctx.set_source_rgba(0.95, 0.48, 1.0, 0.85 * intensity)
    pts = [
        (cx - 260, cy - 110), (cx - 140, cy - 40), (cx - 75, cy - 68),
        (cx, cy), (cx + 85, cy + 28), (cx + 180, cy - 35), (cx + 285, cy - 95)
    ]
    ctx.move_to(*pts[0])
    for px, py in pts[1:]:
        ctx.line_to(px, py + math.sin(t * 28 + px) * 5.0)
    ctx.stroke()
    ctx.set_line_width(3.0 * intensity)
    ctx.set_source_rgba(1.0, 0.96, 1.0, 0.95 * intensity)
    ctx.move_to(*pts[0])
    for px, py in pts[1:]:
        ctx.line_to(px, py + math.sin(t * 28 + px) * 5.0)
    ctx.stroke()

    # Void Seed sphere + accretion disc
    sr = h * (0.105 + 0.015 * math.sin(t * 9.0)) * intensity
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(1.0, 0.25)
    ctx.set_line_width(14.0)
    ctx.set_source_rgba(0.84, 0.26, 1.0, 0.65 * intensity)
    ctx.arc(0, 0, sr * 2.5, 0, math.tau)
    ctx.stroke()
    ctx.set_line_width(4.0)
    ctx.set_source_rgba(1.0, 0.88, 1.0, 0.92 * intensity)
    ctx.arc(0, 0, sr * 2.2, 0, math.tau)
    ctx.stroke()
    ctx.restore()

    rg = cairo.RadialGradient(cx - sr * 0.2, cy - sr * 0.2, sr * 0.1, cx, cy, sr * 1.45)
    rg.add_color_stop_rgba(0.0, 0.02, 0.0, 0.05, 1.0)
    rg.add_color_stop_rgba(0.68, 0.08, 0.01, 0.16, 1.0)
    rg.add_color_stop_rgba(0.85, 0.88, 0.38, 1.0, 0.88)
    rg.add_color_stop_rgba(1.0, 0.55, 0.12, 0.92, 0.0)
    ctx.set_source(rg)
    ctx.arc(cx, cy, sr * 1.45, 0, math.tau)
    ctx.fill()

    # Diagonal bright band across Void Seed
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(-0.55 + t * 0.4)
    ctx.set_line_width(5.0)
    ctx.set_source_rgba(1.0, 0.92, 1.0, 0.88)
    ctx.arc(0, 0, sr * 0.92, -1.2, 1.2)
    ctx.stroke()
    ctx.restore()


def draw_ruins(ctx, w, h, t, scroll_x=0.0):
    """Cold indigo ruined forest with glowing magenta fortress portal horizon."""
    g = cairo.LinearGradient(0, 0, 0, h)
    g.add_color_stop_rgb(0.0, 0.04, 0.06, 0.16)
    g.add_color_stop_rgb(0.55, 0.14, 0.14, 0.30)
    g.add_color_stop_rgb(1.0, 0.07, 0.08, 0.18)
    ctx.set_source(g)
    ctx.rectangle(0, 0, w, h)
    ctx.fill()

    draw_starfield(ctx, w, h, t, count=90, seed=31, speed=0.004, tint=(0.78, 0.86, 1.0), alpha=0.65)

    # Distant glowing magenta portal / vortex on horizon
    px, py = w * 0.56 - (scroll_x * 0.05) % 80, h * 0.38
    pg = cairo.RadialGradient(px, py, 10, px, py, h * 0.42)
    pg.add_color_stop_rgba(0.0, 1.0, 0.72, 1.0, 0.85)
    pg.add_color_stop_rgba(0.35, 0.76, 0.24, 0.88, 0.42)
    pg.add_color_stop_rgba(1.0, 0.22, 0.05, 0.35, 0.0)
    ctx.set_source(pg)
    ctx.arc(px, py, h * 0.42, 0, math.tau)
    ctx.fill()

    # Concentric portal rings
    for k in range(4):
        r = h * (0.14 + k * 0.058 + 0.008 * math.sin(t * 2.0 + k))
        ctx.set_line_width(4.0 - k * 0.7)
        ctx.set_source_rgba(1.0, 0.68, 1.0, 0.52 - k * 0.1)
        ctx.arc(px, py, r, 0, math.tau)
        ctx.stroke()

    # Layered parallax silhouette pine forests
    for layer, (speed_mul, col, base_y, tree_h) in enumerate([
        (0.18, (0.09, 0.11, 0.22), h * 0.66, 190),
        (0.38, (0.05, 0.07, 0.16), h * 0.74, 240),
    ]):
        ctx.set_source_rgb(*col)
        step = 96
        offset = int(scroll_x * speed_mul) % step
        for i in range(-1, int(w / step) + 3):
            tx = i * step - offset
            th = tree_h * (0.72 + 0.36 * abs(math.sin(i * 1.9 + layer)))
            for tier in range(3):
                tw = (52 - tier * 11) * (th / 190.0)
                ty = base_y - tier * th * 0.26
                ctx.move_to(tx, ty - th * 0.44)
                ctx.line_to(tx - tw, ty + 18)
                ctx.line_to(tx + tw, ty + 18)
                ctx.close_path()
                ctx.fill()

    # Broken stone pillars
    ctx.set_source_rgb(0.16, 0.15, 0.26)
    for i in range(3):
        bx = ((i * 520 + 210 - scroll_x * 0.55) % (w + 300)) - 150
        bh = 135 + (i % 2) * 55
        ctx.rectangle(bx, h * 0.76 - bh, 42, bh)
        ctx.fill()
        ctx.set_source_rgba(0.65, 0.52, 0.85, 0.22)
        ctx.rectangle(bx, h * 0.76 - bh, 6, bh)
        ctx.fill()
        ctx.set_source_rgb(0.16, 0.15, 0.26)

    # Ground plane
    fg = cairo.LinearGradient(0, h * 0.73, 0, h)
    fg.add_color_stop_rgb(0.0, 0.12, 0.12, 0.24)
    fg.add_color_stop_rgb(1.0, 0.04, 0.05, 0.11)
    ctx.set_source(fg)
    ctx.rectangle(0, h * 0.73, w, h * 0.27)
    ctx.fill()

    # Floating glowing ash / spirit fireflies
    rng = np.random.default_rng(77)
    for i in range(28):
        fx = (rng.uniform(0, w) - scroll_x * 0.7 + t * 18) % w
        fy = rng.uniform(h * 0.18, h * 0.82) + math.sin(t * 2.2 + i) * 14
        a = 0.25 + 0.55 * abs(math.sin(t * 2.6 + i * 1.1))
        ctx.set_source_rgba(0.75, 0.88, 1.0, a)
        ctx.arc(fx, fy, rng.uniform(1.6, 3.8), 0, math.tau)
        ctx.fill()


def draw_fortress(ctx, w, h, t, gate_open=0.0):
    """Golden dusk Sky Fortress deck overlooking a sea of clouds with monolithic spires and glowing portal gate."""
    g = cairo.LinearGradient(0, 0, 0, h * 0.75)
    g.add_color_stop_rgb(0.0, 0.14, 0.10, 0.28)
    g.add_color_stop_rgb(0.45, 0.58, 0.28, 0.36)
    g.add_color_stop_rgb(0.80, 0.96, 0.62, 0.34)
    g.add_color_stop_rgb(1.0, 1.0, 0.84, 0.56)
    ctx.set_source(g)
    ctx.rectangle(0, 0, w, h)
    ctx.fill()

    # Huge dusk sun behind fortress
    sx, sy = w * 0.68, h * 0.44
    sg = cairo.RadialGradient(sx, sy, 18, sx, sy, h * 0.44)
    sg.add_color_stop_rgba(0.0, 1.0, 0.96, 0.82, 0.95)
    sg.add_color_stop_rgba(0.26, 1.0, 0.72, 0.38, 0.55)
    sg.add_color_stop_rgba(1.0, 0.85, 0.32, 0.28, 0.0)
    ctx.set_source(sg)
    ctx.arc(sx, sy, h * 0.44, 0, math.tau)
    ctx.fill()

    # Gothic obsidian towers with lit windows
    towers = [(0.10, 0.52, 84), (0.28, 0.46, 98), (0.52, 0.50, 92), (0.86, 0.44, 110)]
    for tx_f, top_f, tw in towers:
        tx = w * tx_f
        ty = h * top_f
        ctx.set_source_rgb(0.16, 0.10, 0.24)
        ctx.rectangle(tx - tw * 0.5, ty, tw, h * 0.76 - ty)
        ctx.fill()
        # Roof spire
        ctx.move_to(tx - tw * 0.62, ty)
        ctx.line_to(tx, ty - 76)
        ctx.line_to(tx + tw * 0.62, ty)
        ctx.close_path()
        ctx.fill()
        # Warm rim highlight
        ctx.set_source_rgba(1.0, 0.72, 0.42, 0.35)
        ctx.rectangle(tx + tw * 0.5 - 6, ty, 6, h * 0.76 - ty)
        ctx.fill()
        # Glowing windows
        for r in range(3):
            for c in range(2):
                ctx.set_source_rgba(1.0, 0.88, 0.58, 0.78 if (r + c) % 2 == 0 else 0.35)
                ctx.rectangle(tx - 20 + c * 26, ty + 28 + r * 36, 12, 22)
                ctx.fill()

    # Monolithic Gate to Null's Throne (right side)
    gx, gy = w * 0.78, h * 0.38
    gw, gh = 165, h * 0.36
    ctx.set_source_rgb(0.12, 0.07, 0.20)
    ctx.rectangle(gx - gw * 0.5, gy, gw, gh)
    ctx.fill()
    ctx.set_line_width(4.0)
    ctx.set_source_rgba(0.95, 0.45, 1.0, 0.65)
    ctx.rectangle(gx - gw * 0.5, gy, gw, gh)
    ctx.stroke()
    # Gate slit widens into blinding portal
    slit_w = 8.0 + gate_open * (gw * 0.78)
    ctx.set_source_rgba(1.0, 0.90, 1.0, 0.95)
    ctx.rectangle(gx - slit_w * 0.5, gy + 12, slit_w, gh - 20)
    ctx.fill()

    # Perspective timber/stone fortress deck
    deck_y = h * 0.70
    dg = cairo.LinearGradient(0, deck_y, 0, h)
    dg.add_color_stop_rgb(0.0, 0.32, 0.20, 0.28)
    dg.add_color_stop_rgb(1.0, 0.10, 0.06, 0.14)
    ctx.set_source(dg)
    ctx.rectangle(0, deck_y, w, h - deck_y)
    ctx.fill()
    ctx.set_line_width(1.6)
    ctx.set_source_rgba(1.0, 0.72, 0.46, 0.26)
    for k in range(-9, 10):
        bx = w * 0.5 + k * 145
        ctx.move_to(w * 0.5 + k * 65, deck_y)
        ctx.line_to(bx, h)
        ctx.stroke()
    ctx.set_line_width(3.0)
    ctx.set_source_rgba(1.0, 0.80, 0.42, 0.65)
    ctx.move_to(0, h * 0.84)
    ctx.line_to(w, h * 0.84)
    ctx.stroke()


def draw_throne(ctx, w, h, t, radiant=0.0):
    """Hyper-geometric cosmic vortex throne room with glowing perspective grid & levitating monoliths."""
    g = cairo.LinearGradient(0, 0, 0, h)
    if radiant < 0.5:
        g.add_color_stop_rgb(0.0, 0.04, 0.01, 0.09)
        g.add_color_stop_rgb(0.55, 0.16, 0.04, 0.28)
        g.add_color_stop_rgb(1.0, 0.05, 0.01, 0.12)
    else:
        g.add_color_stop_rgb(0.0, 0.18, 0.12, 0.36)
        g.add_color_stop_rgb(0.55, 0.52, 0.34, 0.68)
        g.add_color_stop_rgb(1.0, 0.14, 0.09, 0.24)
    ctx.set_source(g)
    ctx.rectangle(0, 0, w, h)
    ctx.fill()

    # Hypnotic concentric void vortex behind Null
    vx, vy = w * 0.64, h * 0.36
    for k in range(10, 0, -1):
        r = h * (0.065 * k + 0.012 * math.sin(t * 3.0 + k * 0.7))
        c_mix = k % 2 == 0
        if c_mix:
            ctx.set_source_rgba(0.92, 0.42, 1.0, 0.28 + radiant * 0.28)
        else:
            ctx.set_source_rgba(0.14, 0.02, 0.24, 0.55)
        ctx.save()
        ctx.translate(vx, vy)
        ctx.scale(1.0, 1.18)
        ctx.arc(0, 0, r, 0, math.tau)
        ctx.fill()
        ctx.restore()

    # Levitating shattered obsidian monoliths
    rng = np.random.default_rng(99)
    for i in range(9):
        mx = w * rng.uniform(0.15, 0.92)
        my = h * rng.uniform(0.10, 0.58) + math.sin(t * (1.5 + i * 0.2) + i) * 18.0
        mr = rng.uniform(16, 36)
        ctx.save()
        ctx.translate(mx, my)
        ctx.rotate(t * (0.25 + 0.06 * i) + i)
        ctx.set_source_rgba(0.10, 0.05, 0.18, 0.92)
        ctx.move_to(-mr, -mr * 0.4)
        ctx.line_to(0, -mr)
        ctx.line_to(mr, -mr * 0.2)
        ctx.line_to(mr * 0.6, mr * 0.85)
        ctx.line_to(-mr * 0.7, mr * 0.6)
        ctx.close_path()
        ctx.fill()
        ctx.set_line_width(2.0)
        ctx.set_source_rgba(0.95, 0.52, 1.0, 0.55)
        ctx.stroke()
        ctx.restore()

    # Perspective glowing grid floor
    floor_y = h * 0.65
    ctx.set_source_rgb(0.05, 0.01, 0.10)
    ctx.rectangle(0, floor_y, w, h - floor_y)
    ctx.fill()

    grid_col = (0.95, 0.44, 1.0, 0.68) if radiant < 0.5 else (1.0, 0.88, 0.56, 0.78)
    ctx.set_line_width(2.0)
    ctx.set_source_rgba(*grid_col)
    for k in range(-10, 11):
        bx = w * 0.5 + k * 125
        ctx.move_to(w * 0.5 + k * 42, floor_y)
        ctx.line_to(bx, h)
        ctx.stroke()
    scroll_z = (t * 0.9) % 1.0
    for r in range(7):
        z = ((r + scroll_z) / 7.0) ** 1.8
        ry = floor_y + z * (h - floor_y)
        ctx.move_to(0, ry)
        ctx.line_to(w, ry)
        ctx.stroke()
