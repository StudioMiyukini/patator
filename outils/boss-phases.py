# @id patator.outils.boss-phases
# @do Extrait des atlas spritelab (gen/boss-*/<id>.json) les bandes d'animation des phases de boss : phase 1 = marche est, phase 2 = attaque est (64×64, une ligne).
# @role outil
# @layer outillage
import json, re, sys
from PIL import Image, ImageEnhance
ECLAT = {'rat-garou': 1.45}  # lisibilité sur le fond de nuit
for dossier, bid in [('gen/boss-rat', 'rat-garou')]  # limace-reine écartée (pipeline humanoïde):
    try:
        atlas = json.load(open(f'{dossier}/{bid}.json'))
    except FileNotFoundError:
        print('absent', bid); continue
    feuille = Image.open(f'{dossier}/{atlas["image"]}').convert('RGBA')
    for phase, anim in ((1, 'marche'), (2, 'attaque')):
        noms = sorted(n for n in atlas['frames'] if re.fullmatch(f'{anim}_est_\\d+', n))
        assert noms, (bid, anim)
        bande = Image.new('RGBA', (64 * len(noms), 64), (0, 0, 0, 0))
        for i, n in enumerate(noms):
            f = atlas['frames'][n]
            bande.paste(feuille.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h'])), (64 * i, 0))
        if bid in ECLAT:
            a = bande.getchannel('A'); bande = ImageEnhance.Brightness(bande.convert('RGB')).enhance(ECLAT[bid]).convert('RGBA'); bande.putalpha(a)
        bande.save(f'assets/sprites/nuit/animations/{bid}-phase-{phase}.png')
        print(bid, phase, len(noms), 'images')
