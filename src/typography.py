"""
Theatrical Japanese typography rendered with PIL + Noto Serif/Sans CJK JP.
Supports Title Card, Special-Move Diagonal Cut-Ins, Cinema Subtitles, and Credits.
"""

import math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from timeline import SPEAKER_COLORS

FONT_SERIF_BOLD = "/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc"
FONT_SANS_REG = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"

_FONT_CACHE = {}


def get_font(path, size):
    key = (path, int(size))
    if key not in _FONT_CACHE:
        try:
            _FONT_CACHE[key] = ImageFont.truetype(path, int(size))
        except Exception:
            _FONT_CACHE[key] = ImageFont.load_default()
    return _FONT_CACHE[key]


def _draw_centered_text(draw, cx, cy, text, font, fill, stroke_fill=(0, 0, 0, 210), stroke_width=4):
    bbox = draw.textbbox((0, 0), text, font=font, stroke_width=stroke_width)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    draw.text((cx - tw * 0.5, cy - th * 0.5 - bbox[1]), text, font=font, fill=fill,
              stroke_fill=stroke_fill, stroke_width=stroke_width)


def composite_title_card(bgr: np.ndarray, alpha: float) -> np.ndarray:
    if alpha <= 0.01:
        return bgr
    h, w = bgr.shape[:2]
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    a = int(min(max(alpha, 0.0), 1.0) * 255)

    f_main = get_font(FONT_SERIF_BOLD, int(h * 0.118))
    f_sub = get_font(FONT_SERIF_BOLD, int(h * 0.042))
    f_tag = get_font(FONT_SANS_REG, int(h * 0.022))

    # Subtle glow halo line
    line_w = int(w * 0.44 * min(alpha * 1.2, 1.0))
    cy = int(h * 0.48)
    d.line([(w // 2 - line_w // 2, cy + int(h * 0.088)), (w // 2 + line_w // 2, cy + int(h * 0.088))],
           fill=(255, 216, 128, int(a * 0.78)), width=2)

    _draw_centered_text(d, w * 0.5, cy, "星屑ブロウル", f_main,
                        fill=(255, 232, 158, a), stroke_fill=(32, 10, 48, int(a * 0.9)), stroke_width=7)
    _draw_centered_text(d, w * 0.5, cy + h * 0.135, "〜 虚空の使者 〜", f_sub,
                        fill=(238, 224, 255, a), stroke_fill=(20, 8, 36, int(a * 0.85)), stroke_width=4)
    _draw_centered_text(d, w * 0.5, cy - h * 0.135, "A PURE-CODE THEATRICAL FILM", f_tag,
                        fill=(208, 184, 255, int(a * 0.88)), stroke_fill=(0, 0, 0, int(a * 0.7)), stroke_width=2)

    ov = np.array(overlay, dtype=np.float32)
    oa = ov[:, :, 3:4] / 255.0
    rgb = ov[:, :, [2, 1, 0]]
    return np.clip(bgr.astype(np.float32) * (1.0 - oa) + rgb * oa, 0, 255).astype(np.uint8)


def composite_cutin(bgr: np.ndarray, title_jp: str, sub_en: str, color_rgb, progress: float) -> np.ndarray:
    """Oblique anime-style special move cut-in banner."""
    if progress <= 0.0 or progress >= 1.0:
        return bgr
    h, w = bgr.shape[:2]
    # Fast ease-in / hold / ease-out
    if progress < 0.18:
        slide = (progress / 0.18) ** 0.5
        a = slide
    elif progress > 0.80:
        slide = 1.0
        a = max(0.0, (1.0 - progress) / 0.20)
    else:
        slide = 1.0
        a = 1.0

    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)

    # Diagonal banner polygon
    y_mid = h * 0.34
    bh = h * 0.15
    skew = h * 0.09
    alpha_i = int(a * 225)
    r, g, b = color_rgb
    d.polygon([
        (0, y_mid - bh * 0.5 + skew * 0.5),
        (w, y_mid - bh * 0.5 - skew * 0.5),
        (w, y_mid + bh * 0.5 - skew * 0.5),
        (0, y_mid + bh * 0.5 + skew * 0.5),
    ], fill=(int(r * 0.62), int(g * 0.62), int(b * 0.62), int(alpha_i * 0.86)))

    # Bright trim stripes
    d.line([(0, y_mid - bh * 0.5 + skew * 0.5), (w, y_mid - bh * 0.5 - skew * 0.5)],
           fill=(255, 255, 255, int(a * 240)), width=4)
    d.line([(0, y_mid + bh * 0.5 + skew * 0.5), (w, y_mid + bh * 0.5 - skew * 0.5)],
           fill=(255, 240, 195, int(a * 240)), width=3)

    x_pos = w * (0.20 + 0.30 * slide)
    f_jp = get_font(FONT_SERIF_BOLD, int(h * 0.088))
    f_en = get_font(FONT_SANS_REG, int(h * 0.025))
    _draw_centered_text(d, x_pos, y_mid - h * 0.014, title_jp, f_jp,
                        fill=(255, 255, 255, int(a * 255)), stroke_fill=(20, 10, 28, int(a * 240)), stroke_width=6)
    _draw_centered_text(d, x_pos, y_mid + h * 0.048, sub_en, f_en,
                        fill=(255, 236, 175, int(a * 245)), stroke_fill=(0, 0, 0, int(a * 220)), stroke_width=2)

    ov = np.array(overlay, dtype=np.float32)
    oa = ov[:, :, 3:4] / 255.0
    rgb = ov[:, :, [2, 1, 0]]
    return np.clip(bgr.astype(np.float32) * (1.0 - oa) + rgb * oa, 0, 255).astype(np.uint8)


def composite_subtitle(bgr: np.ndarray, speaker: str, text: str, alpha: float = 1.0) -> np.ndarray:
    """Minimal translucent cinema subtitle bar with speaker accent pill."""
    if not text or alpha <= 0.02:
        return bgr
    h, w = bgr.shape[:2]
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    a = min(max(alpha, 0.0), 1.0)

    f_txt = get_font(FONT_SANS_REG, int(h * 0.031))
    f_spk = get_font(FONT_SERIF_BOLD, int(h * 0.024))

    tb = d.textbbox((0, 0), text, font=f_txt)
    tw = tb[2] - tb[0]
    sb = d.textbbox((0, 0), speaker, font=f_spk)
    sw = sb[2] - sb[0]

    pad_x = 20
    gap = 14
    total_w = sw + gap + tw + pad_x * 2
    box_h = int(h * 0.062)
    bx0 = int((w - total_w) * 0.5)
    by0 = int(h * 0.895 - box_h * 0.5)

    # Dark translucent capsule
    d.rounded_rectangle([bx0, by0, bx0 + total_w, by0 + box_h], radius=10,
                        fill=(8, 6, 18, int(222 * a)))

    scol = SPEAKER_COLORS.get(speaker, (230, 230, 240))
    # Left accent bar
    d.rounded_rectangle([bx0 + 6, by0 + 9, bx0 + 11, by0 + box_h - 9], radius=3,
                        fill=(scol[0], scol[1], scol[2], int(245 * a)))

    # Speaker name
    d.text((bx0 + pad_x, by0 + (box_h - (sb[3] - sb[1])) * 0.5 - sb[1]),
           speaker, font=f_spk, fill=(scol[0], scol[1], scol[2], int(255 * a)))
    # Subtitle text
    d.text((bx0 + pad_x + sw + gap, by0 + (box_h - (tb[3] - tb[1])) * 0.5 - tb[1]),
           text, font=f_txt, fill=(248, 248, 255, int(255 * a)),
           stroke_fill=(0, 0, 0, int(220 * a)), stroke_width=2)

    ov = np.array(overlay, dtype=np.float32)
    oa = ov[:, :, 3:4] / 255.0
    rgb = ov[:, :, [2, 1, 0]]
    return np.clip(bgr.astype(np.float32) * (1.0 - oa) + rgb * oa, 0, 255).astype(np.uint8)


def composite_end_card(bgr: np.ndarray, alpha: float) -> np.ndarray:
    if alpha <= 0.01:
        return bgr
    h, w = bgr.shape[:2]
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    a = int(min(max(alpha, 0.0), 1.0) * 255)

    f_end = get_font(FONT_SERIF_BOLD, int(h * 0.115))
    f_sub = get_font(FONT_SERIF_BOLD, int(h * 0.036))
    f_cr = get_font(FONT_SANS_REG, int(h * 0.022))

    _draw_centered_text(d, w * 0.5, h * 0.36, "THE END", f_end,
                        fill=(255, 240, 185, a), stroke_fill=(32, 18, 10, int(a * 0.9)), stroke_width=6)
    _draw_centered_text(d, w * 0.5, h * 0.49, "星屑ブロウル 〜 虚空の使者 〜", f_sub,
                        fill=(255, 250, 242, a), stroke_fill=(0, 0, 0, int(a * 0.85)), stroke_width=3)
    _draw_centered_text(d, w * 0.5, h * 0.56, "100% Pure Code Cinema · Python / PyCairo / OpenCV / NumPy / SciPy", f_cr,
                        fill=(228, 224, 242, int(a * 0.9)), stroke_fill=(0, 0, 0, int(a * 0.8)), stroke_width=2)

    ov = np.array(overlay, dtype=np.float32)
    oa = ov[:, :, 3:4] / 255.0
    rgb = ov[:, :, [2, 1, 0]]
    return np.clip(bgr.astype(np.float32) * (1.0 - oa) + rgb * oa, 0, 255).astype(np.uint8)
