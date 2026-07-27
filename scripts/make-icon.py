#!/usr/bin/env python3
"""Easy MD app icon: macOS Big Sur-style rounded tile (824px in a 1024 canvas),
dark inset background, pixel-art 'MD' + block cursor in phosphor green.
Writes icon-source.png into the repo root, next to this script's folder."""
import os

from PIL import Image, ImageDraw

CANVAS = 1024
TILE = 824
PAD = (CANVAS - TILE) // 2
RADIUS = 185

BG = (14, 15, 16, 255)        # --bg-inset dark
BORDER = (43, 45, 49, 255)    # --border dark
GREEN = (46, 204, 140, 255)   # --accent dark
BRIGHT = (61, 227, 158, 255)  # --accent-bright dark

img = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

d.rounded_rectangle([PAD, PAD, PAD + TILE, PAD + TILE], RADIUS, fill=BG)
d.rounded_rectangle([PAD + 6, PAD + 6, PAD + TILE - 6, PAD + TILE - 6], RADIUS - 6, outline=BORDER, width=6)

M = ["X...X",
     "XX.XX",
     "X.X.X",
     "X...X",
     "X...X",
     "X...X",
     "X...X"]
D = ["XXXX.",
     "X...X",
     "X...X",
     "X...X",
     "X...X",
     "X...X",
     "XXXX."]

# Layout grid: cursor(2) gap(1) M(5) gap(1) D(5) = 14 cols x 7 rows
COLS, ROWS = 14, 7
CELL = 44
GRID_W, GRID_H = COLS * CELL, ROWS * CELL
ox = (CANVAS - GRID_W) // 2
oy = (CANVAS - GRID_H) // 2

def blit(glyph, col0, color):
    for r, row in enumerate(glyph):
        for c, ch in enumerate(row):
            if ch == "X":
                x = ox + (col0 + c) * CELL
                y = oy + r * CELL
                d.rectangle([x, y, x + CELL - 1, y + CELL - 1], fill=color)

blit(M, 3, GREEN)
blit(D, 9, GREEN)
# Block cursor: bottom-aligned before the letters — reads ".MD"
for r in range(4, 7):
    for c in range(0, 2):
        x = ox + c * CELL
        y = oy + r * CELL
        d.rectangle([x, y, x + CELL - 1, y + CELL - 1], fill=BRIGHT)

out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "icon-source.png")
img.save(out)
print("saved", out)
