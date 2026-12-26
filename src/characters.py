"""
Articulated, cel-shaded, rim-lit PyCairo vector character renderer.
Supports cloth-physics scarves/capes, glowing weapons, action poses, and stone petrification.
"""

import math
import cairo


def _col(rgb, stone=0.0, a=1.0):
    if stone <= 0.0:
        return (rgb[0], rgb[1], rgb[2], a)
    lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]
    g = 0.48 + lum * 0.34
    s = min(max(stone, 0.0), 1.0)
    return (
        rgb[0] * (1 - s) + g * s,
        rgb[1] * (1 - s) + (g - 0.01) * s,
        rgb[2] * (1 - s) + (g + 0.04) * s,
        a,
    )


def _draw_shadow(ctx, r=36, a=0.38):
    ctx.save()
    ctx.scale(1.0, 0.22)
    ctx.set_source_rgba(0.02, 0.01, 0.06, a)
    ctx.arc(0, 0, r, 0, math.tau)
    ctx.fill()
    ctx.restore()


def _draw_flowing_scarf(ctx, x0, y0, t, color, length=92, facing=1, stone=0.0):
    segs = 6
    dx = -facing * (length / segs)
    ctx.set_line_width(14.0)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.set_source_rgba(*_col(color, stone))
    ctx.move_to(x0, y0)
    for i in range(1, segs + 1):
        wave = math.sin(t * 10.5 - i * 0.95) * (6.0 + i * 3.2) * (1.0 - stone * 0.92)
        ctx.line_to(x0 + dx * i, y0 + wave - i * 1.5)
    ctx.stroke()
    # Rim highlight
    ctx.set_line_width(3.5)
    ctx.set_source_rgba(*_col((1.0, 0.88, 0.55), stone, 0.72))
    ctx.move_to(x0, y0 - 4)
    for i in range(1, segs + 1):
        wave = math.sin(t * 10.5 - i * 0.95) * (6.0 + i * 3.2) * (1.0 - stone * 0.92)
        ctx.line_to(x0 + dx * i, y0 + wave - i * 1.5 - 4)
    ctx.stroke()


def draw_hino(ctx, x, y, t, scale=1.0, facing=1, pose="idle", stone=0.0):
    """Hino — Flame-fist martial artist with spiky orange hair & flowing scarf."""
    ctx.save()
    ctx.translate(x, y)
    _draw_shadow(ctx, 42 * scale)
    bob = 0.0 if stone > 0.7 else math.sin(t * 6.5) * 4.5
    lean = 0.14 if pose in ("attack", "run") else 0.0
    ctx.scale(facing * scale, scale)
    ctx.translate(0, bob)
    ctx.rotate(lean)

    # Flowing flame scarf behind
    _draw_flowing_scarf(ctx, -10, -82, t, (1.0, 0.44, 0.14), length=68, facing=1, stone=stone)

    # Legs / dynamic stance
    stride = 18 if pose in ("attack", "run") else 9
    ctx.set_line_width(19.0)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_source_rgba(*_col((0.12, 0.16, 0.30), stone))
    ctx.move_to(-10, -40)
    ctx.line_to(-16 - stride, -6)
    ctx.stroke()
    ctx.move_to(10, -40)
    ctx.line_to(14 + stride, -6)
    ctx.stroke()

    # Torso (martial gi)
    ctx.set_source_rgba(*_col((0.14, 0.20, 0.38), stone))
    ctx.move_to(-22, -88)
    ctx.line_to(22, -88)
    ctx.line_to(18, -36)
    ctx.line_to(-18, -36)
    ctx.close_path()
    ctx.fill()
    # Gold belt
    ctx.set_source_rgba(*_col((1.0, 0.72, 0.18), stone))
    ctx.rectangle(-20, -49, 40, 8)
    ctx.fill()
    # Warm rim light
    ctx.set_line_width(3.0)
    ctx.set_source_rgba(*_col((1.0, 0.65, 0.35), stone, 0.85))
    ctx.move_to(22, -88)
    ctx.line_to(18, -36)
    ctx.stroke()

    # Head
    ctx.set_source_rgba(*_col((0.98, 0.82, 0.70), stone))
    ctx.arc(2, -108, 22, 0, math.tau)
    ctx.fill()

    # Spiky flame hair
    ctx.set_source_rgba(*_col((1.0, 0.42, 0.12), stone))
    spikes = [(-26, -110), (-30, -138), (-10, -128), (0, -154), (16, -132), (32, -142), (24, -114)]
    ctx.move_to(-20, -108)
    for sx, sy in spikes:
        ctx.line_to(sx, sy)
    ctx.line_to(18, -108)
    ctx.close_path()
    ctx.fill()
    # Headband
    ctx.set_source_rgba(*_col((1.0, 0.78, 0.22), stone))
    ctx.rectangle(-20, -121, 43, 6)
    ctx.fill()

    # Fierce eye
    ctx.set_source_rgba(*_col((0.12, 0.08, 0.06), stone))
    ctx.arc(12, -108, 3.6, 0, math.tau)
    ctx.fill()
    if stone < 0.5:
        ctx.set_source_rgba(1.0, 0.92, 0.55, 0.95)
        ctx.arc(13, -109, 1.5, 0, math.tau)
        ctx.fill()

    # Attacking Flame Fist
    fist_x = 58 if pose == "attack" else 34
    fist_y = -76 if pose == "attack" else -64
    ctx.set_line_width(15.0)
    ctx.set_source_rgba(*_col((0.14, 0.20, 0.38), stone))
    ctx.move_to(14, -76)
    ctx.line_to(fist_x, fist_y)
    ctx.stroke()

    if stone < 0.5:
        fg = cairo.RadialGradient(fist_x, fist_y, 2, fist_x, fist_y, 34)
        fg.add_color_stop_rgba(0.0, 1.0, 0.98, 0.75, 0.95)
        fg.add_color_stop_rgba(0.45, 1.0, 0.45, 0.12, 0.78)
        fg.add_color_stop_rgba(1.0, 1.0, 0.18, 0.02, 0.0)
        ctx.set_source(fg)
        ctx.arc(fist_x, fist_y, 34, 0, math.tau)
        ctx.fill()
    ctx.set_source_rgba(*_col((1.0, 0.80, 0.32), stone))
    ctx.arc(fist_x, fist_y, 11, 0, math.tau)
    ctx.fill()
    ctx.restore()


def draw_pofu(ctx, x, y, t, scale=1.0, facing=1, pose="idle", wand_glow=1.0):
    """Pofu — Fluffy violet star-fairy with glowing star wand."""
    ctx.save()
    ctx.translate(x, y)
    _draw_shadow(ctx, 30 * scale, a=0.28)
    hover = -34.0 + math.sin(t * 4.8) * 10.0
    ctx.scale(facing * scale, scale)
    ctx.translate(0, hover)

    # Soft radiant aura
    ag = cairo.RadialGradient(0, -14, 8, 0, -14, 58 + wand_glow * 18)
    ag.add_color_stop_rgba(0.0, 0.95, 0.72, 1.0, 0.32 + 0.18 * wand_glow)
    ag.add_color_stop_rgba(1.0, 0.62, 0.28, 1.0, 0.0)
    ctx.set_source(ag)
    ctx.arc(0, -14, 58 + wand_glow * 18, 0, math.tau)
    ctx.fill()

    # Pointy ears
    ctx.set_source_rgb(0.68, 0.48, 0.95)
    ctx.move_to(-20, -28)
    ctx.line_to(-28, -68)
    ctx.line_to(-4, -36)
    ctx.close_path()
    ctx.fill()
    ctx.move_to(6, -34)
    ctx.line_to(22, -70)
    ctx.line_to(22, -26)
    ctx.close_path()
    ctx.fill()

    # Fluffy round body with cel gradient
    bg = cairo.RadialGradient(-8, -22, 4, 0, -14, 34)
    bg.add_color_stop_rgb(0.0, 0.96, 0.88, 1.0)
    bg.add_color_stop_rgb(0.72, 0.74, 0.56, 0.96)
    bg.add_color_stop_rgb(1.0, 0.52, 0.34, 0.82)
    ctx.set_source(bg)
    ctx.arc(0, -14, 31, 0, math.tau)
    ctx.fill()

    # Expressive sparkling eyes & rosy cheeks
    ctx.set_source_rgba(1.0, 0.55, 0.75, 0.58)
    ctx.arc(-4, -8, 6, 0, math.tau)
    ctx.fill()
    ctx.arc(20, -8, 5, 0, math.tau)
    ctx.fill()
    ctx.set_source_rgb(0.14, 0.08, 0.24)
    ctx.arc(4, -18, 5.2, 0, math.tau)
    ctx.fill()
    ctx.arc(19, -18, 4.6, 0, math.tau)
    ctx.fill()
    ctx.set_source_rgb(1.0, 1.0, 1.0)
    ctx.arc(5.5, -20, 2.0, 0, math.tau)
    ctx.fill()
    ctx.arc(20.2, -20, 1.8, 0, math.tau)
    ctx.fill()

    # Star Wand
    wx, wy = (46, -42) if pose in ("attack", "cast") else (38, -32)
    ctx.set_line_width(5.5)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_source_rgb(1.0, 0.94, 0.84)
    ctx.move_to(14, -8)
    ctx.line_to(wx, wy)
    ctx.stroke()

    # Wand star glow
    sg = cairo.RadialGradient(wx, wy, 2, wx, wy, 24 + wand_glow * 24)
    sg.add_color_stop_rgba(0.0, 1.0, 1.0, 0.95, 0.95)
    sg.add_color_stop_rgba(0.4, 1.0, 0.88, 0.36, 0.72 * min(wand_glow, 1.3))
    sg.add_color_stop_rgba(1.0, 1.0, 0.72, 0.18, 0.0)
    ctx.set_source(sg)
    ctx.arc(wx, wy, 24 + wand_glow * 24, 0, math.tau)
    ctx.fill()

    # 5-point star tip
    ctx.save()
    ctx.translate(wx, wy)
    ctx.rotate(t * 2.4)
    ctx.set_source_rgb(1.0, 0.95, 0.55)
    for k in range(10):
        ang = k * math.pi / 5.0 - math.pi * 0.5
        r = 12 if k % 2 == 0 else 5.2
        if k == 0:
            ctx.move_to(math.cos(ang) * r, math.sin(ang) * r)
        else:
            ctx.line_to(math.cos(ang) * r, math.sin(ang) * r)
    ctx.close_path()
    ctx.fill()
    ctx.restore()
    ctx.restore()


def draw_luna(ctx, x, y, t, scale=1.0, facing=1, pose="idle", stone=0.0):
    """Luna — Moon Priestess with flowing royal robe, veil, and glowing crescent staff."""
    ctx.save()
    ctx.translate(x, y)
    _draw_shadow(ctx, 38 * scale)
    bob = 0.0 if stone > 0.7 else math.sin(t * 3.8 + 1.0) * 3.5
    ctx.scale(facing * scale, scale)
    ctx.translate(0, bob)

    # Flowing translucent veil cape
    _draw_flowing_scarf(ctx, -10, -106, t * 0.8, (0.58, 0.76, 1.0), length=66, facing=1, stone=stone)

    # Bell robe
    ctx.set_source_rgba(*_col((0.18, 0.24, 0.56), stone))
    ctx.move_to(-18, -94)
    ctx.line_to(18, -94)
    ctx.line_to(34, -4)
    ctx.line_to(-34, -4)
    ctx.close_path()
    ctx.fill()
    # Gold sash trim
    ctx.set_source_rgba(*_col((0.96, 0.82, 0.36), stone))
    ctx.rectangle(-20, -64, 40, 7)
    ctx.fill()

    # Head & pointed moon crown hood
    ctx.set_source_rgba(*_col((0.98, 0.88, 0.82), stone))
    ctx.arc(2, -110, 20, 0, math.tau)
    ctx.fill()
    ctx.set_source_rgba(*_col((0.86, 0.90, 1.0), stone))
    ctx.move_to(-22, -114)
    ctx.line_to(2, -144)
    ctx.line_to(22, -114)
    ctx.close_path()
    ctx.fill()

    # Eye
    ctx.set_source_rgba(*_col((0.16, 0.24, 0.62), stone))
    ctx.arc(10, -110, 3.4, 0, math.tau)
    ctx.fill()

    # Crescent staff
    sx, sy = (38, -82) if pose == "cast" else (28, -68)
    ctx.set_line_width(5.0)
    ctx.set_source_rgba(*_col((0.92, 0.82, 0.52), stone))
    ctx.move_to(sx, -4)
    ctx.line_to(sx, sy - 26)
    ctx.stroke()

    if stone < 0.5:
        mg = cairo.RadialGradient(sx, sy - 34, 2, sx, sy - 34, 34)
        mg.add_color_stop_rgba(0.0, 0.82, 0.94, 1.0, 0.92)
        mg.add_color_stop_rgba(0.5, 0.38, 0.68, 1.0, 0.52)
        mg.add_color_stop_rgba(1.0, 0.18, 0.42, 1.0, 0.0)
        ctx.set_source(mg)
        ctx.arc(sx, sy - 34, 34, 0, math.tau)
        ctx.fill()
    ctx.set_source_rgba(*_col((0.98, 0.94, 0.62), stone))
    ctx.arc(sx, sy - 34, 15, 0.4, math.tau - 0.4)
    ctx.stroke()
    ctx.restore()


def draw_gald(ctx, x, y, t, scale=1.0, facing=1, pose="idle", stone=0.0):
    """Gald — Winged Knight with crimson cape & greatsword."""
    ctx.save()
    ctx.translate(x, y)
    _draw_shadow(ctx, 48 * scale)
    bob = 0.0 if stone > 0.7 else math.sin(t * 4.2 + 2.0) * 3.0
    ctx.scale(facing * scale, scale)
    ctx.translate(0, bob)

    # Flowing crimson cape
    _draw_flowing_scarf(ctx, -18, -98, t * 0.9, (0.86, 0.20, 0.24), length=72, facing=1, stone=stone)

    # Legs
    ctx.set_line_width(22.0)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_source_rgba(*_col((0.36, 0.40, 0.48), stone))
    ctx.move_to(-12, -44)
    ctx.line_to(-18, -6)
    ctx.stroke()
    ctx.move_to(12, -44)
    ctx.line_to(18, -6)
    ctx.stroke()

    # Armored torso & shoulder pauldrons
    ctx.set_source_rgba(*_col((0.46, 0.50, 0.60), stone))
    ctx.move_to(-28, -98)
    ctx.line_to(28, -98)
    ctx.line_to(22, -40)
    ctx.line_to(-22, -40)
    ctx.close_path()
    ctx.fill()
    ctx.arc(-26, -94, 16, 0, math.tau)
    ctx.fill()
    ctx.arc(26, -94, 16, 0, math.tau)
    ctx.fill()

    # Helmet & winged crest
    ctx.set_source_rgba(*_col((0.56, 0.60, 0.70), stone))
    ctx.arc(2, -120, 23, 0, math.tau)
    ctx.fill()
    # Visor glow
    ctx.set_source_rgba(*_col((1.0, 0.88, 0.35), stone))
    ctx.rectangle(2, -124, 18, 6)
    ctx.fill()
    # Winged crest
    ctx.set_source_rgba(*_col((0.96, 0.96, 1.0), stone))
    ctx.move_to(-8, -138)
    ctx.line_to(-32, -162)
    ctx.line_to(-16, -132)
    ctx.close_path()
    ctx.fill()
    ctx.move_to(8, -138)
    ctx.line_to(28, -166)
    ctx.line_to(18, -130)
    ctx.close_path()
    ctx.fill()

    # Greatsword
    ctx.save()
    ctx.translate(28, -76)
    ctx.rotate(0.45 if pose == "attack" else -0.55)
    ctx.set_source_rgba(*_col((0.88, 0.92, 1.0), stone))
    ctx.move_to(-6, 0)
    ctx.line_to(0, -112)
    ctx.line_to(10, 0)
    ctx.close_path()
    ctx.fill()
    ctx.set_source_rgba(*_col((0.96, 0.76, 0.24), stone))
    ctx.rectangle(-16, -4, 34, 8)
    ctx.fill()
    ctx.restore()
    ctx.restore()


def draw_raika(ctx, x, y, t, scale=1.0, facing=1, pose="idle", stone=0.0):
    """Raika — Lightning Courier with cyan scarf, goggles, and electric tail."""
    ctx.save()
    ctx.translate(x, y)
    _draw_shadow(ctx, 38 * scale)
    bob = 0.0 if stone > 0.7 else math.sin(t * 9.0 + 0.5) * 4.5
    ctx.scale(facing * scale, scale)
    ctx.translate(0, bob)

    # Electric zigzag tail
    ctx.set_line_width(6.0)
    ctx.set_source_rgba(*_col((1.0, 0.88, 0.24), stone))
    ctx.move_to(-14, -44)
    ctx.line_to(-38, -58)
    ctx.line_to(-30, -76)
    ctx.line_to(-56, -86)
    ctx.stroke()

    # Legs
    ctx.set_line_width(15.0)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_source_rgba(*_col((0.12, 0.20, 0.36), stone))
    ctx.move_to(-8, -38)
    ctx.line_to(-18, -6)
    ctx.stroke()
    ctx.move_to(8, -38)
    ctx.line_to(18, -6)
    ctx.stroke()

    # Torso jacket
    ctx.set_source_rgba(*_col((0.16, 0.72, 0.96), stone))
    ctx.move_to(-18, -84)
    ctx.line_to(18, -84)
    ctx.line_to(15, -36)
    ctx.line_to(-15, -36)
    ctx.close_path()
    ctx.fill()
    # Yellow bolt emblem
    ctx.set_source_rgba(*_col((1.0, 0.92, 0.28), stone))
    ctx.move_to(2, -76)
    ctx.line_to(-6, -58)
    ctx.line_to(2, -58)
    ctx.line_to(-2, -44)
    ctx.line_to(10, -64)
    ctx.line_to(2, -64)
    ctx.close_path()
    ctx.fill()

    # Head + lightning ears + goggles
    ctx.set_source_rgba(*_col((0.98, 0.86, 0.74), stone))
    ctx.arc(2, -102, 19, 0, math.tau)
    ctx.fill()
    ctx.set_source_rgba(*_col((1.0, 0.88, 0.24), stone))
    ctx.move_to(-16, -110)
    ctx.line_to(-22, -142)
    ctx.line_to(-2, -118)
    ctx.close_path()
    ctx.fill()
    ctx.move_to(6, -118)
    ctx.line_to(22, -144)
    ctx.line_to(18, -108)
    ctx.close_path()
    ctx.fill()
    ctx.set_source_rgba(*_col((0.28, 0.92, 1.0), stone))
    ctx.arc(8, -116, 6.5, 0, math.tau)
    ctx.fill()

    ctx.set_source_rgba(*_col((0.12, 0.14, 0.24), stone))
    ctx.arc(10, -101, 3.2, 0, math.tau)
    ctx.fill()
    ctx.restore()


def draw_garm(ctx, x, y, t, scale=1.0, facing=-1):
    """Garm — Colossal shadow general of the Void."""
    ctx.save()
    ctx.translate(x, y)
    _draw_shadow(ctx, 76 * scale, a=0.52)
    bob = math.sin(t * 2.8) * 5.0
    ctx.scale(facing * scale, scale)
    ctx.translate(0, bob)

    # Massive armored silhouette
    bg = cairo.LinearGradient(-60, -180, 60, -20)
    bg.add_color_stop_rgb(0.0, 0.36, 0.14, 0.48)
    bg.add_color_stop_rgb(1.0, 0.12, 0.04, 0.18)
    ctx.set_source(bg)
    ctx.move_to(-52, -148)
    ctx.line_to(52, -148)
    ctx.line_to(38, -28)
    ctx.line_to(-38, -28)
    ctx.close_path()
    ctx.fill()
    # Huge shoulder spheres
    ctx.arc(-52, -132, 28, 0, math.tau)
    ctx.fill()
    ctx.arc(52, -132, 28, 0, math.tau)
    ctx.fill()

    # Horned helm
    ctx.arc(0, -162, 34, 0, math.tau)
    ctx.fill()
    ctx.set_source_rgb(0.86, 0.56, 1.0)
    ctx.move_to(-18, -184)
    ctx.line_to(-40, -238)
    ctx.line_to(-4, -190)
    ctx.close_path()
    ctx.fill()
    ctx.move_to(18, -184)
    ctx.line_to(40, -238)
    ctx.line_to(4, -190)
    ctx.close_path()
    ctx.fill()

    # Glowing slit eye
    ctx.set_source_rgb(1.0, 0.92, 1.0)
    ctx.rectangle(4, -168, 22, 6)
    ctx.fill()
    ctx.restore()


def draw_null(ctx, x, y, t, scale=1.0, power=1.0):
    """Null — King of the Void, floating draped monolith with luminous geometric wings."""
    ctx.save()
    ctx.translate(x, y)
    hover = -36.0 + math.sin(t * 2.2) * 14.0
    ctx.scale(scale, scale)
    ctx.translate(0, hover)

    # Radiant geometric void wings behind Null
    wing_span = 165.0 + 25.0 * power
    for side in (-1, 1):
        for k in range(6):
            ang = (-0.52 + k * 0.21) + 0.05 * math.sin(t * 3.5 + k)
            dx = side * math.cos(ang) * wing_span * (1.0 - k * 0.08)
            dy = -135 + math.sin(ang) * wing_span * (0.9 - k * 0.06)
            ctx.set_source_rgba(1.0, 0.88, 1.0, 0.82 - k * 0.08)
            ctx.move_to(side * 18, -135)
            ctx.line_to(dx, dy - 7)
            ctx.line_to(dx, dy + 7)
            ctx.close_path()
            ctx.fill()

    # Layered regal void robes
    rg = cairo.LinearGradient(-68, -220, 68, 0)
    rg.add_color_stop_rgb(0.0, 0.24, 0.08, 0.36)
    rg.add_color_stop_rgb(0.6, 0.11, 0.03, 0.18)
    rg.add_color_stop_rgb(1.0, 0.04, 0.01, 0.08)
    ctx.set_source(rg)
    ctx.move_to(-48, -148)
    ctx.line_to(48, -148)
    ctx.line_to(64, -22)
    ctx.line_to(-64, -22)
    ctx.close_path()
    ctx.fill()
    # Arms
    ctx.set_line_width(34.0)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(-46, -124)
    ctx.line_to(-96, -86)
    ctx.stroke()
    ctx.move_to(46, -124)
    ctx.line_to(96, -86)
    ctx.stroke()

    # Crowned luminous mask head
    ctx.set_source_rgb(0.95, 0.86, 1.0)
    ctx.save()
    ctx.translate(0, -184)
    ctx.scale(0.82, 1.15)
    ctx.arc(0, 0, 32, 0, math.tau)
    ctx.fill()
    ctx.restore()
    # Dark crown spikes
    ctx.set_source_rgb(0.66, 0.24, 0.96)
    for ox, oy in [(-24, -236), (0, -252), (24, -236)]:
        ctx.move_to(ox - 10, -206)
        ctx.line_to(ox, oy)
        ctx.line_to(ox + 10, -206)
        ctx.close_path()
        ctx.fill()
    ctx.restore()


def draw_voidling(ctx, x, y, t, scale=1.0):
    """Small spiked one-eyed Voidling minion."""
    ctx.save()
    ctx.translate(x, y + math.sin(t * 7.5 + x * 0.05) * 6.0)
    ctx.scale(scale, scale)
    ctx.set_source_rgb(0.26, 0.08, 0.36)
    # Spikes
    for k in range(8):
        ang = k * math.tau / 8.0 + t * 1.4
        ctx.move_to(math.cos(ang - 0.22) * 14, math.sin(ang - 0.22) * 14)
        ctx.line_to(math.cos(ang) * 28, math.sin(ang) * 28)
        ctx.line_to(math.cos(ang + 0.22) * 14, math.sin(ang + 0.22) * 14)
        ctx.close_path()
        ctx.fill()
    ctx.arc(0, 0, 17, 0, math.tau)
    ctx.fill()
    # Single glowing eye
    ctx.set_source_rgb(1.0, 0.92, 1.0)
    ctx.arc(-4, -2, 6.2, 0, math.tau)
    ctx.fill()
    ctx.set_source_rgb(0.75, 0.16, 1.0)
    ctx.arc(-5, -2, 2.8, 0, math.tau)
    ctx.fill()
    ctx.restore()
