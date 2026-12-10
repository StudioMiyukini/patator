# @id patator.outils.tours-gen
# @do Réduit les bâtiments générés (spritelab batiment, gen/tours/<id>/niveau_N.png) en sprites de tour 32×32 (niveaux 2 et 3).
# @role outil
# @layer outillage
from PIL import Image
import sys
for t in ['arroseur', 'epouvantail', 'piege-taupe', 'poule']:
    for n in (2, 3):
        try:
            im = Image.open(f'gen/tours/{t}/niveau_{n}.png').convert('RGBA')
        except FileNotFoundError:
            print('absent', t, n); continue
        im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox())
        k = 32 / max(im.size)
        im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
        a = im.getchannel('A').point(lambda v: 255 if v > 110 else 0)
        rgb = im.convert('RGB').quantize(24, method=Image.MEDIANCUT).convert('RGB')
        out = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
        rgb.putalpha(a)
        out.paste(rgb, ((32 - im.width) // 2, 32 - im.height), rgb)
        out.save(f'assets/sprites/nuit/{t}-n{n}.png')
        print('ok', t, n)
