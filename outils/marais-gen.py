# @id patator.outils.marais-gen
# @do Installe l'art du monde MON-05 (T289) : cultures 64 px, bandes 4 images des vermines du marais, décor 390×300 composé (potager teinté + tuiles gen).
# @role outil
# @layer outillage
# @human Sources : gen/marais-cult, gen/marais-enn, gen/marais-tuiles (atelier gen, spritelab). Relancer : python3 -I outils/marais-gen.py depuis patator/.
import random
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

A = 'assets/'
cult = Image.open('gen/marais-cult/icones.png').convert('RGBA')
cult.crop((0, 0, 64, 64)).save(A + 'sprites/tourbiere.png')
cult.crop((128, 0, 192, 64)).save(A + 'sprites/etang-nenuphars.png')

enn = Image.open('gen/marais-enn/icones.png').convert('RGBA')
def bande(src, dys, nom):
    b = Image.new('RGBA', (128, 32))
    for i, dy in enumerate(dys):
        b.paste(src, (i * 32, dy), src)
    b.save(A + f'sprites/v-{nom}.png')
grenouille = enn.crop((0, 0, 32, 32))
moustique = enn.crop((32, 0, 64, 32))
bande(grenouille, [0, -3, -5, -2], 'grenouille')
bande(moustique.resize((26, 26), Image.NEAREST).crop((-3, -3, 29, 29)), [0, -1, 0, 1], 'moustique')

# décor : potager désaturé et verdi, tourbe en mosaïque, mares, roseaux, brume
rng = random.Random(5)
tu = Image.open('gen/marais-tuiles/tileset.png').convert('RGBA')
eau, mousse, tourbe, roseaux = (tu.crop((i * 32, 0, i * 32 + 32, 32)) for i in range(4))
base = Image.open(A + 'decor/potager.png').convert('RGBA')
base = ImageEnhance.Color(base).enhance(0.55)
vert = Image.new('RGBA', base.size, (70, 110, 90, 255))
base = Image.blend(base, vert, 0.28)
sol = Image.new('RGBA', base.size)
for y in range(0, 300, 32):
    for x in range(0, 390, 32):
        sol.paste(mousse, (x, y))
masque = Image.new('L', base.size, 0)
ImageDraw.Draw(masque).rectangle((0, 178, 390, 300), fill=70)
base = Image.composite(sol, base, masque.filter(ImageFilter.GaussianBlur(6)))
sombre = Image.new('RGBA', base.size, (38, 58, 40, 255))
ms = Image.new('L', base.size, 0)
ImageDraw.Draw(ms).rectangle((0, 185, 390, 300), fill=150)
base = Image.composite(sombre, base, ms.filter(ImageFilter.GaussianBlur(8)))
ciel = Image.new('RGBA', base.size, (150, 140, 175, 255))
mc = Image.new('L', base.size, 0)
ImageDraw.Draw(mc).rectangle((0, 0, 390, 120), fill=70)
base = Image.composite(ciel, base, mc.filter(ImageFilter.GaussianBlur(20)))
eaux = Image.new('RGBA', base.size)
for y in range(0, 300, 32):
    for x in range(0, 390, 32):
        eaux.paste(Image.blend(eau, Image.new('RGBA', (32, 32), (30, 75, 85, 255)), 0.45), (x, y))
me = Image.new('L', base.size, 0)
d = ImageDraw.Draw(me)
for (cx, cy, rx, ry) in [(40, 262, 34, 10), (350, 250, 30, 9), (200, 288, 46, 8)]:
    d.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=230)
bord = Image.new('RGBA', base.size)
ImageDraw.Draw(bord).bitmap((0, 0), me.filter(ImageFilter.MaxFilter(5)), fill=(40, 52, 30, 255))
base.alpha_composite(bord)
base = Image.composite(eaux, base, me)
dr = ImageDraw.Draw(base)
for (cx, cy, rx, ry) in [(40, 262, 34, 10), (350, 250, 30, 9), (200, 288, 46, 8)]:
    dr.line((cx - rx // 2, cy - ry // 2, cx + rx // 3, cy - ry // 2), fill=(150, 200, 195, 255), width=1)
    for k in range(7):
        x = cx + rng.randint(-rx - 6, rx + 6)
        y = cy - ry + rng.randint(-4, 2)
        h = rng.randint(9, 16)
        dr.line((x, y, x + rng.randint(-1, 1), y - h), fill=(52, 92, 40, 255), width=1)
        dr.rectangle((x - 1, y - h - 3, x, y - h), fill=(110, 72, 40, 255))
brume = Image.new('RGBA', base.size)
db = ImageDraw.Draw(brume)
for y in range(150, 215, 4):
    db.rectangle((0, y, 390, y + 3), fill=(210, 225, 215, max(0, 45 - abs(y - 182) * 2)))
base.alpha_composite(brume.filter(ImageFilter.GaussianBlur(3)))
base.convert('RGB').save(A + 'decor/marais-brumeux.webp', quality=88)
print('ok')
