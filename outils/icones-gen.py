# @id patator.outils.icones-gen
# @do Découpe les planches d'icônes spritelab (gen/<lot>/icones.png, 8 par ligne) et les installe sous leurs noms du jeu (succès 24 px, quêtes et tours n2/n3 32 px).
# @role outil
# @layer outillage
from PIL import Image
def decoupe(lot, taille, noms):
    p = Image.open(f'gen/{lot}/icones.png').convert('RGBA')
    for i, nom in enumerate(noms):
        x, y = (i % 8) * taille, (i // 8) * taille
        p.crop((x, y, x + taille, y + taille)).save(f'assets/{nom}')
decoupe('suc', 24, [f'ui/succes/suc-{n:02d}.png' for n in [1, 2, 3, 4, 5, 6] + list(range(27, 37))])
decoupe('que', 32, [f'ui/quetes/que-{n:02d}.png' for n in range(7, 22)])
decoupe('tours2', 32, [f'sprites/nuit/{t}-n{n}.png' for t in ['arroseur', 'epouvantail', 'piege-taupe', 'poule'] for n in (2, 3)])
decoupe('var', 32, [f'sprites/varietes/var-{n:02d}.png' for n in range(1, 9)])
decoupe('ruche', 32, [f'sprites/nuit/ruche-n{n}.png' for n in range(1, 5)])
decoupe('terroir', 24, [f'ui/succes/suc-{n}.png' for n in range(37, 41)])
decoupe('fetes', 24, [f'ui/succes/suc-{n}.png' for n in range(41, 45)])
decoupe('ornements', 32, [f'sprites/ornements/orn-{n:02d}.png' for n in range(1, 9)])
print('ok')
