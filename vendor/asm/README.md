# Bibliothèque de sprites : le standard ASM et son flux

Ce dossier contient le standard **ASM v1** (Atlas de sprites Miyukini), qui harmonise les animations produites
par l'Atelier sprites et leur intégration dans MGE.

| Fichier | Rôle |
|---|---|
| [`STANDARD-ASM.md`](STANDARD-ASM.md) | le standard : directions, animations, squelette, équipement, tuiles, contrôles |
| [`asm-v1.schema.json`](asm-v1.schema.json) | JSON Schema (2020-12) d'un atlas |
| [`exemples/`](exemples/) | atlas conformes : patate et fermière (convertis du lot 2 de H3, squelette estimé), chapeau et pelle (équipement), doryphore (ennemi), épouvantail (tour à 2 niveaux), champ (tileset en autotile) |
| [`banc-mge/`](banc-mge/) | `asm-loader.ts` (proposition pour MGE), ses tests et le banc d'essai visuel |
| `/srv/app/apps/staff/outils/asm-valider.mjs` | contrôle et corrections sûres |
| `/srv/app/apps/staff/outils/asm-convertir.mjs` | conversion depuis le lot 2 de H3 et la sortie actuelle de l'Atelier |
| `/srv/app/apps/staff/outils/asm-commun.mjs` | PNG (zlib), mini-validateur de schéma, constantes |

## Le flux complet

```
Atelier sprites (gen.miyukini.org, spritelab)
   │  PNG + JSON (ASM v1 directement ; sinon ancien format lot 2 / Atelier)
   ▼
asm-convertir.mjs  ── seulement pour un ancien format : directions, noms, miroirs, squelette (source ou estimé)
   ▼
asm-valider.mjs    ── refus si non conforme (code 1) ; --corriger pour l'alpha, la palette et le pivot
   ▼
dépôt du jeu (assets/sprites/<id>.asm.json + <id>.png)
   ▼
asm-loader.ts      ── dans le jeu (vendor/asm) ou dans MGE : clips, direction8, Animation, événements,
                      composition corps + équipement, tilesets, conversion vers l'atlas de personnages MGE
```

Les commandes :

```sh
O=/srv/app/apps/staff/outils
# 1. Convertir un ancien atlas (lot 2 de H3, Atelier avant ASM)
node $O/asm-convertir.mjs patate_sprites.json --id patate --nom Patate --sortie assets/sprites --corriger
#    options : --dir creuser=E (animation sans direction), --morpho chibi|standard, --points dwpose.json,
#              --squelette heuristique|aucun, --rendu complet --tenue manteau, --licence, --modele, --graine
# 2. Contrôler (obligatoire avant intégration)
node $O/asm-valider.mjs assets/sprites/patate.asm.json --profil personnage
#    --corriger : écrit patate.corrige.asm.json et .png ; --sur-place : remplace (copie .bak)
# 3. Intégrer : charger avec asm-loader.ts (voir banc-mge/src/main.ts)
```

## Règles pour les agents

1. **Toute animation livrée passe `asm-valider` avant son intégration.** On n'intègre jamais un atlas « NON CONFORME ». Un avertissement est permis s'il est compris : un repli de direction déclaré, par exemple, reste « à dessiner ».
2. On ne corrige pas un atlas à la main dans le PNG si `--corriger` sait le faire. S'il ne sait pas, on renvoie l'atlas à l'Atelier en citant le rapport.
3. Les noms des animations, l'ordre des directions et les points du squelette sont **ceux du standard**. Pas de `walk`, pas de `sud_est`, pas de `right_hand` dans un atlas livré.
4. On dessine 5 directions (S, SE, E, NE, N) ; les 3 autres sont en `miroir_de`. Un `repli_de` est une dette, à lister dans le suivi.
5. Chaque `attaque` porte un événement `impact`, chaque `tir` un événement `tir`. C'est ce qui synchronise le son et pixelfx.
6. Les objets tenus, les chapeaux et les sacs sont des atlas `equipement` accrochés au squelette. Seules les tenues qui couvrent le corps sont redessinées (`rendu: "complet"`).
7. On incrémente `version` à chaque nouvelle livraison et on remplit `provenance` (outil, modèle, graine, licence).
8. On ne modifie pas le standard sans passer par miyu-main. Ajouter un champ facultatif reste compatible ; une rupture fera passer `asm` à 2.

## Noms d'animation et images recommandées

| Nom ASM | Équivalent MGE | Images conseillées (min–max) | Images/s | Boucle | Événement attendu |
|---|---|---|---|---|---|
| `repos` | `idle` | 4 (1–8) | 5 | oui | — |
| `marche` | `walk` | 6 (4–8) | 10 | oui | `pas` (×2 par cycle) |
| `course` | `walk` | 6 (4–8) | 12 | oui | `pas` |
| `saut` | — | 6 (4–8) | 10 | non | — |
| `attaque` | `attack_melee` | 6 (3–8) | 12 | non | **`impact`** |
| `tir` | `attack_ranged` | 5 (3–8) | 12 | non | **`tir`** |
| `coup` | — | 2 (1–4) | 10 | non | — |
| `mort` | `death` | 6 (3–10) | 8 | non | `fin` |
| `travail` | — | 6 (4–8) | 9 | oui | `impact` (coup de pelle) |
| `joie` | — | 4 (2–8) | 8 | oui | — |

Pour les tours, les animations des niveaux supérieurs s'écrivent `repos@2`, `attaque@3`, etc.

## Tests

```sh
node --test /srv/app/apps/staff/outils/asm.test.mjs          # outils : 17 tests
cd /srv/app/staff/bibliotheque/sprites/banc-mge
npm run verif     # tsc + vitest (22 tests) + build Vite + capture Chrome headless (captures/)
cd exemples && node fabriquer-equipement.mjs && node fabriquer-jeu.mjs   # régénère les gabarits
```

Le banc utilise le `node_modules` du jeu studio-nuit, par un lien symbolique (vite, vitest, typescript), et la
copie figée de MGE (`studio-nuit/jeu/vendor/mge`, commit acae486). Les tests lisent aussi, sans y écrire,
`render/iso.ts` et `render/actors.ts` du dépôt MGE pour vérifier la compatibilité.
