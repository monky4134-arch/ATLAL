#!/usr/bin/env python3
"""أطلال launcher icon: broken-columns mark, gold/cream on dark ink.
Draws with PIL at supersample, writes web icons + Android mipmaps.
Source of truth for the mark geometry: tools/icon.svg (viewBox 64)."""
import math, os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CREAM = (233, 220, 188, 255)
GOLD = (217, 164, 65, 255)

def draw_mark(d, ox, oy, s, color=CREAM):
    """Mark in a 64x64 box at offset (ox,oy), scale s (px per unit)."""
    def P(x, y): return (ox + x * s, oy + y * s)
    def line(pts, w, fill):
        d.line([P(x, y) for x, y in pts], fill=fill, width=max(1, round(w * s)))
        for x, y in (pts[0], pts[-1]):  # round caps
            r = w * s / 2
            cx, cy = P(x, y)
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fill)
    line([(32, 3), (32, 12)], 2, GOLD)
    cx, cy = P(32, 15); r = 2.6 * s
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=GOLD)
    for pts, w in [([(14, 26), (14, 46)], 3), ([(10.5, 26), (17.5, 26)], 3), ([(10.5, 46), (17.5, 46)], 3),
                   ([(32, 20), (32, 46)], 3), ([(28, 20), (36, 20)], 3), ([(28, 46), (36, 46)], 3),
                   ([(50, 30), (50, 46)], 3), ([(46.5, 30), (53.5, 30)], 3), ([(46.5, 46), (53.5, 46)], 3),
                   ([(29.5, 31), (32.5, 34), (30.1, 37)], 1.8)]:
        line(pts, w, color)
    # dune: two cubic beziers sampled
    def cubic(p0, p1, p2, p3, n=40):
        out = []
        for i in range(n + 1):
            t = i / n; u = 1 - t
            x = u**3*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t**3*p3[0]
            y = u**3*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t**3*p3[1]
            out.append((x, y))
        return out
    pts = cubic((5, 54), (14, 49), (22, 49), (32, 54)) + cubic((32, 54), (42, 59), (50, 59), (59, 54))[1:]
    d.line([P(x, y) for x, y in pts], fill=GOLD, width=max(1, round(2.6 * s)), joint="curve")

def gradient_bg(size):
    top, bot = (43, 32, 16), (23, 18, 8)
    img = Image.new("RGB", (1, size))
    for y in range(size):
        t = y / max(1, size - 1)
        img.putpixel((0, y), tuple(round(top[i] + (bot[i] - top[i]) * t) for i in range(3)))
    return img.resize((size, size)).convert("RGBA")

def icon(size, pad_frac=0.15, bg=True):
    SS = 4
    S = size * SS
    img = gradient_bg(S) if bg else Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    box = S * (1 - 2 * pad_frac)
    draw_mark(d, S * pad_frac, S * pad_frac, box / 64)
    return img.resize((size, size), Image.LANCZOS)

def save(img, *parts):
    path = os.path.join(ROOT, *parts)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path)
    print(path, img.size)

# web / PWA icons
save(icon(192), "web", "icons", "icon-192.png")
save(icon(512), "web", "icons", "icon-512.png")
save(icon(512, pad_frac=0.22), "web", "icons", "icon-maskable-512.png")
# Android legacy + adaptive foreground (108dp canvas, mark inside safe zone)
for name, legacy, fg in [("mdpi", 48, 108), ("hdpi", 72, 162), ("xhdpi", 96, 216),
                         ("xxhdpi", 144, 324), ("xxxhdpi", 192, 432)]:
    save(icon(legacy, pad_frac=0.13), "app", "res", f"mipmap-{name}", "ic_launcher.png")
    save(icon(fg, pad_frac=0.21, bg=False), "app", "res", f"mipmap-{name}", "ic_launcher_foreground.png")
