"""T259/#2176 : sprites propres des boss variantes, dérivés des élites du designer.
Recoloration par luminance sur une rampe de 4 teintes (pixel art net) + contour 1 px.
Usage : python3 outils/boss-sprites.py  → assets/sprites/nuit/{rat-garou,limace-reine}.png"""
from PIL import Image

def rampe(src, dst, couleurs, contour, oeil=None):
    im = Image.open(src).convert('RGBA')
    w, h = im.size
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    px, po = im.load(), out.load()
    lums = [0.299 * r + 0.587 * g + 0.114 * b for (r, g, b, a) in (px[x, y] for x in range(w) for y in range(h)) if a > 0]
    lo, hi = min(lums), max(lums)
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0: continue
            l = (0.299 * r + 0.587 * g + 0.114 * b - lo) / max(1, hi - lo)
            po[x, y] = couleurs[min(len(couleurs) - 1, int(l * len(couleurs)))] + (255,)
    # contour extérieur 1 px, limité à chaque image de 32 px
    plein = [[px[x, y][3] > 0 for y in range(h)] for x in range(w)]
    for y in range(h):
        for x in range(w):
            if plein[x][y]: continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                X, Y = x + dx, y + dy
                if 0 <= X < w and 0 <= Y < h and X // 32 == x // 32 and plein[X][Y]:
                    po[x, y] = contour + (255,)
                    break
    if oeil:  # œil rouge vif : pixel le plus sombre de la tête (x0..x1, y0..y1) de chaque image
        x0, x1, y0, y1 = oeil
        for k in range(w // 32):
            cand = [(sum(px[k * 32 + x, y][:3]), k * 32 + x, y) for x in range(x0, x1) for y in range(y0, y1) if px[k * 32 + x, y][3] > 0]
            if cand:
                _, X, Y = min(cand)
                po[X, Y] = (255, 74, 58, 255)
    out.save(dst)

rampe('assets/sprites/nuit/rat-elite.png', 'assets/sprites/nuit/rat-garou.png',
      [(58, 38, 42), (110, 72, 64), (160, 106, 86), (214, 160, 128)], (200, 50, 46), oeil=(6, 14, 12, 18))
rampe('assets/sprites/nuit/limace-elite.png', 'assets/sprites/nuit/limace-reine.png',
      [(92, 48, 20), (168, 104, 30), (230, 166, 52), (255, 226, 130)], (43, 27, 14))
