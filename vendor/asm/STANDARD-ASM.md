# Atlas de sprites Miyukini (ASM), version 1

> Statut : **v1 stable** (2026-12-01). Schéma : [`asm-v1.schema.json`](asm-v1.schema.json). Contrôle : `asm-valider`.
> Conversion : `asm-convertir`. Chargeur MGE (proposition) : [`banc-mge/src/asm-loader.ts`](banc-mge/src/asm-loader.ts).
> Une évolution compatible (champ facultatif en plus) garde `"asm": 1`. Une rupture passera en `"asm": 2`.

Un atlas ASM, c'est **un PNG** (la planche) et **un JSON** (`<id>.asm.json`), rangés côte à côte. Le JSON décrit
les cadres, le pivot, la palette, les directions, les animations, le squelette par image et la provenance.
Toutes les coordonnées sont en **pixels de la planche**, avec l'origine en haut à gauche et y vers le bas.

Le même format sert à sept types d'atlas :

| `type` | Contenu |
|---|---|
| `personnage` | héros, PNJ ; `rendu` obligatoire (`ancrage` ou `complet`) |
| `ennemi` | vermine du tower defense : marche, attaque, mort |
| `batiment` | tours et bâtiments ; `niveaux` d'amélioration |
| `equipement` | objet porté ou tenu, accroché au squelette d'un personnage |
| `calque` | partie de paperdoll (facultatif) |
| `tuiles` | tileset : tuiles qui s'assemblent seules (autotile), variantes, stades de culture |
| `decor` | objet de décor animé |

## 1. Exemple minimal

```json
{
  "asm": 1, "type": "personnage", "id": "patate", "nom": "Patate", "version": "1.0.0",
  "image": "patate.png", "cadre": { "l": 48, "h": 64 }, "pivot": { "x": 24, "y": 62 },
  "echelle": 3, "pixels_par_metre": 64,
  "palette": { "couleurs": ["#f8d29c", "#c3112c", "#000000"], "max": 32, "alpha": "binaire" },
  "directions": { "nombre": 8, "ordre": ["S", "SE", "E", "NE", "N", "NW", "W", "SW"] },
  "disposition": "grille", "rendu": "ancrage",
  "animations": {
    "marche": { "ips": 8, "boucle": true, "mge": "walk", "directions": {
      "S": { "ligne": 9, "images": [
        { "evenements": ["pas"], "squelette": { "tete": { "x": 24, "y": 14, "a": 0, "z": 2 }, "main_d": { "x": 12, "y": 44, "z": 1 } } },
        { "squelette": { } } ] },
      "W": { "miroir_de": "E" },
      "N": { "repli_de": "W" } } }
  },
  "provenance": { "outil": "Atelier sprites", "modele": "FLUX.2 klein", "graine": 1234, "licence": "Miyukini, usage interne", "squelette": "generation" }
}
```

## 2. Champs de premier niveau

| Champ | Obligatoire | Sens |
|---|---|---|
| `asm` | oui | toujours `1` |
| `type` | oui | voir le tableau ci-dessus |
| `id` | oui | identité stable : `^[a-z][a-z0-9_-]*$`, c'est aussi le nom du fichier |
| `nom` | non | nom lisible |
| `version` | oui | version de l'atlas (semver `1.2.0`) : on l'incrémente à chaque nouvelle livraison |
| `image` | oui | nom du PNG, dans le même dossier |
| `cadre` | oui | taille d'une image `{ l, h }`, identique pour tout l'atlas (sauf en disposition libre, où `l` et `h` sont surchargeables) |
| `pivot` | sauf tuiles | **ancre au sol**, entre les pieds, en pixels dans le cadre. Le moteur pose ce point sur la position de l'acteur. |
| `echelle` | sauf tuiles | agrandissement **entier** conseillé à l'affichage (pixel art net) |
| `pixels_par_metre` | non | pixels du cadre pour 1 m du monde (c'est le `pixelsPerMeter` de MGE ; 64 par défaut) |
| `palette` | oui | `{ couleurs: ["#rrggbb"…], max, alpha: "binaire" }` |
| `directions` | sauf tuiles | `{ nombre: 1, 4 ou 8, ordre }` |
| `disposition` | sauf tuiles | `grille` ou `libre` (§ 6) |
| `animations` | sauf tuiles | § 5 |
| `rendu`, `tenue` | personnage | § 8 |
| `emplacement`, `attache`, `angle` | équipement | § 9 |
| `niveaux` | bâtiment | § 11 |
| `tuiles`, `projection` | tuiles | § 12 |
| `calques`, `boites` | non | § 10 |
| `provenance` | oui | § 13 |

## 3. Image et palette

- **Cadre** : toutes les images d'un atlas ont la même taille. Le dessin ne doit pas toucher les bords (marge d'1 px au moins), sinon `asm-valider` le signale.
- **Pivot** : en bas, au centre des pieds. Pour les animations « au sol » (repos, marche, course, attaque, tir, coup, travail), la rangée la plus basse du dessin doit être à `pivot.y` (à ±2 px), et ne doit pas bouger d'une image à l'autre (±1 px). Le saut, la mort et la joie déclarent `au_sol: false`.
- **Échelle entière** : le moteur agrandit ×2, ×3, ×4, jamais ×2,5. On lisse au plus proche voisin (`imageSmoothingEnabled = false`).
- **Palette** : la liste `couleurs` fait foi. On n'y met pas plus de `max` couleurs, et aucun pixel opaque ne doit avoir une autre couleur. Le maximum conseillé est 32 pour un personnage et 16 pour une vermine, une tuile ou un objet.
- **Alpha binaire** : chaque pixel vaut 0 ou 255. Un pixel transparent vaut `(0, 0, 0, 0)`. Les ombres portées ne sont pas dans le sprite : le moteur les dessine.

## 4. Directions

**Ordre normalisé : `S, SE, E, NE, N, NW, W, SW`, c'est-à-dire les index 0 à 7.** C'est exactement l'index que
rend `direction8(dx, dy)` de MGE (`engine/runtime.ts`) pour un vecteur **à l'écran** (x vers la droite, y vers le bas).

| ASM | S | SE | E | NE | N | NW | W | SW |
|---|---|---|---|---|---|---|---|---|
| index ASM = `direction8(dx, dy)` | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| atlas de personnages MGE (`screenDirection8`) | 0 | 7 | 6 | 5 | 4 | 3 | 2 | 1 |

- Les atlas de personnages actuels de MGE (`render/actors.ts`) tournent dans l'autre sens (0 bas, 1 bas-gauche…). La conversion est `mge = (8 − asm) % 8`. Pour un déplacement dans le monde isométrique de MGE, on a `asm = direction8(dx − dz, (dx + dz) / 2)`. Les tests du banc vérifient ces deux égalités contre `screenDirection8`, dans 64 directions.
- Pour chaque animation et chaque direction, on donne **une seule** des trois sources suivantes :
  - `images` : la direction est dessinée ;
  - `miroir_de` : la direction s'obtient en retournant une autre direction horizontalement. Les miroirs naturels sont **W ← E, SW ← SE, NW ← NE**. Il suffit donc de dessiner 5 directions : S, SE, E, NE, N ;
  - `repli_de` : la direction **manque**, et le moteur montre une autre direction telle quelle. C'est un trou déclaré, pas une solution : `asm-valider` l'accepte avec un avertissement « à dessiner ».
- `nombre: 4` signifie que les directions sont S, E, N, W. Le chargeur sert alors les diagonales avec E ou W. `nombre: 1` signifie que seule S est dessinée (bâtiment fixe).
- Retourner une image retourne aussi son squelette (§ 7) et son pivot : `x' = l − x`.

## 5. Animations

Une animation porte `ips` (images par seconde), `boucle`, au besoin `au_sol` et `mge` (son équivalent dans MGE),
et `directions`. Chaque image peut avoir une `duree` en ms (sinon c'est `1000 / ips`), des `evenements`, un
`squelette`, des `boites` et, pour un équipement, une `attache`.

### Noms standard

| Nom ASM | MGE (`render/actors.ts`) | Images conseillées (min–max) | ips | Boucle | Au sol |
|---|---|---|---|---|---|
| `repos` | `idle` | 4 (1–8) | 5 | oui | oui |
| `marche` | `walk` | 6 (4–8) | 10 | oui | oui |
| `course` | `walk` (si pas de marche) | 6 (4–8) | 12 | oui | oui |
| `saut` | — (gabarit procédural) | 6 (4–8) | 10 | non | **non** |
| `attaque` | `attack_melee` | 6 (3–8) | 12 | non | oui |
| `tir` | `attack_ranged` | 5 (3–8) | 12 | non | oui |
| `coup` (coup reçu) | — (recul du gabarit) | 2 (1–4) | 10 | non | oui |
| `mort` | `death` | 6 (3–10) | 8 | non | **non** |
| `travail` (creuser, arroser) | — | 6 (4–8) | 9 | oui | oui |
| `joie` | — | 4 (2–8) | 8 | oui | **non** |

- Un autre nom est admis s'il respecte `^[a-z][a-z0-9_]*$`, mais `asm-valider` signale qu'il n'est pas standard. La conversion ramène les synonymes au nom standard : `idle`→`repos`, `walk`→`marche`, `creuser`→`travail`, `death`→`mort`, etc.
- Les animations sans équivalent dans MGE sont jouées par le chargeur ASM (`clipDe`, `imageA`). MGE les remplace aujourd'hui par ses gabarits procéduraux (`render/anim-templates.ts`).
- **Profils** (animations obligatoires) :
  - `personnage` : repos et marche ;
  - `ennemi` : marche, attaque et mort ;
  - `batiment` : repos à chaque niveau.

### Événements par image

`evenements` est une liste de chaînes. Chaque événement se déclenche **quand l'image commence** :

| Événement | Usage |
|---|---|
| `pas` | bruit de pas, poussière (marche, course) |
| `impact` | **l'image où le coup porte** : dégâts, son du coup, effet pixelfx |
| `tir` | départ du projectile |
| `fin` | dernière image d'une animation non bouclée (mort, par exemple) |
| `son:<id>` | son précis, par exemple `son:morsure` |
| `fx:<id>` | effet pixelfx précis, par exemple `fx:eclat` |

- Une `attaque` d'ennemi ou de tour sans `impact`, ou un `tir` sans `tir`, est une **erreur**. Pour un personnage, c'est un avertissement.
- Le chargeur fournit `evenementsEntre(clip, t0, t1)`, à appeler à chaque pas de la boucle fixe. Il gère aussi le retour de boucle.

## 6. Disposition de la planche

- **`grille`** (conseillée) : une **ligne** par couple animation × direction (`"ligne": n`) et une **colonne** par image. Le cadre k de la ligne n est en `(k × l, n × h)`. Dans ce mode, les images ne donnent ni `x` ni `y`. C'est la forme que produisent le lot 2 de H3 et l'Atelier.
- **`libre`** : chaque image donne `x`, `y`, et au besoin `l` et `h` (planche « tassée » par un empaqueteur). Le pivot reste celui de l'atlas.

## 7. Squelette par image (points d'ancrage)

Chaque image d'un personnage en rendu `ancrage` porte un `squelette` : des points nommés, en pixels **relatifs au cadre**.

| Point | Obligatoire | Sens (convention) |
|---|---|---|
| `tete` | oui | **sommet du crâne**, là où se pose un chapeau |
| `cou` | oui | base du cou (collier, écharpe) |
| `torse` | oui | centre du torse (plastron, médaille) |
| `bassin` | oui | centre des hanches |
| `epaule_g`, `epaule_d` | oui | épaules (épaulettes) |
| `main_g`, `main_d` | oui | **la paume, là où l'on tient un manche** |
| `pied_g`, `pied_d` | oui | sous chaque pied (bottes) |
| `dos` | non | milieu du dos (sac, carquois, cape courte) |
| `ceinture` | non | boucle de la ceinture (bourse, outil pendu) |

- Chaque point vaut `{ x, y, a, z }` :
  - `a` est un angle en degrés, dans le sens horaire à l'écran. Il fait pivoter l'objet porté. 0 signifie que l'objet est dans sa pose dessinée (une pelle tenue droite, par exemple) ;
  - `z` est la profondeur par rapport au corps, qui est à 0. Un z négatif place l'objet derrière le corps ; un z positif le place devant. Plus z est grand, plus l'objet est dessiné tard.
- `_g` et `_d` désignent la gauche et la droite **du personnage** (anatomiques), pas celles de l'image. De face (S), la main droite est donc à gauche de l'image. Vue de dos (N), elle est à droite.
- Profondeur type de la main droite :
  - devant (+1) en S, SE, E et NE ;
  - derrière (−1) en N, NW, W et SW.
  - Le `dos` passe devant (+1) quand on voit le dos (N, NE, NW).
- **Miroir** : `x' = l − x` et `a' = −a`, et les étiquettes g et d s'échangent. Ainsi, la main droite d'une image W obtenue par miroir de E reste la vraie main droite, avec la bonne profondeur.
- Contrôles :
  - les 10 points obligatoires sont présents dans chaque image ;
  - aucun point n'est hors du cadre ;
  - aucun point ne saute de plus de 25 % de la hauteur du cadre entre deux images consécutives (`--saut-max`).

### D'où viennent les points

1. **De la génération** (`provenance.squelette: "generation"`), c'est la voie privilégiée. L'Atelier dessine déjà pour chaque image un squelette de pose de style OpenPose (`spritelab.skeleton()`), qui guide FLUX.2 klein ou ControlNet. Il suffit d'exporter ces points avec la même transformation que l'image (découpe dans l'union du groupe, puis mise à l'échelle de `pixelise`). On les écrit ensuite dans `squelette`, en noms ASM ou en noms OpenPose / COCO (`nose`, `neck`, `r_wrist`, `l_ankle`…). `asm-convertir` les traduit : `r_wrist` → `main_d`, le milieu des hanches → `bassin`, etc. C'est la tâche SP-2 de l'Atelier.
2. **Par estimation** (`"estimation"`) :
   - avec **DWPose** ou OpenPose sur l'image en haute définition avant pixelisation. On passe les points par `asm-convertir --points points.json` (`{ "<nom du cadre>": { "r_wrist": [x, y], … } }`) ;
   - à défaut, par l'**heuristique** de `asm-convertir --squelette heuristique --morpho chibi|standard`, qui travaille sur la silhouette : rangées à des fractions de la hauteur, extrêmes des mains, centres des pieds. L'heuristique ne connaît pas les angles (a = 0). Elle convient pour poser un chapeau ou un outil pendant ; pour une arme qui frappe, il faut retoucher `a` à la main.
3. **À la main** (`"manuel"`).

## 8. Rendu hybride : ancrage ou complet

| `rendu` | Quand | Ce que fournit l'atlas |
|---|---|---|
| `ancrage` | objets **tenus** (outils, armes), **chapeaux**, **sacs**, petits accessoires : tout ce qui ne change pas la silhouette | le corps nu (ou la tenue de base) et un squelette par image ; chaque objet est un petit atlas `equipement` |
| `complet` | ce qui **couvre le corps** : manteau long, armure, robe, cape qui flotte | toutes les images redessinées avec la tenue (`tenue: "manteau_long"`) ; le squelette reste facultatif, mais il est utile pour tenir un outil par-dessus |

**Combien de sprites ?** On prend un personnage à 8 directions et 5 animations, avec repos 4, marche 6, attaque 6, travail 6 et mort 6 images, soit 28 images par direction :

| Cas | Calcul | Images |
|---|---|---|
| Une tenue, 5 directions dessinées et 3 en miroir | 28 × 5 | **140** |
| Une tenue, 8 directions dessinées | 28 × 8 | 224 |
| **Ancrage** : corps + 20 objets (5 directions, 1 image chacun) | 140 + 20 × 5 | **240** |
| Ancrage avec objets animés (4 variantes) | 140 + 20 × 5 × 4 | 540 |
| **Complet** : chaque objet redessiné sur le corps (20 apparences) | 20 × 140 | **2 800** |
| Complet, toutes combinaisons de 10 chapeaux et 10 outils | 100 × 140 | **14 000** |
| **Hybride conseillé** : 3 tenues complètes (base, manteau, armure) + 20 objets ancrés | 3 × 140 + 20 × 5 | **520** |

## 9. Équipement attachable (`type: "equipement"`)

- `emplacement` vaut `tete`, `cou`, `torse`, `dos`, `ceinture`, `main_d`, `main_g` ou `pieds`. Le point d'accroche est le point du même nom, ou les deux pieds pour `pieds`.
- `attache` est le point **de l'objet** que l'on pose sur le point du squelette : la poignée d'un outil, le fond d'un chapeau. Une image peut le surcharger (`images[k].attache`).
- `angle` (degrés) s'ajoute à l'angle `a` du point.
- Directions : **S, SE, E, NE et N sont dessinées** (c'est contrôlé), et SW, W et NW sont en `miroir_de`.
- Animation : une seule, nommée `objet` de préférence. Plusieurs images donnent des **variantes animées** (flamme d'une torche, par exemple), jouées à `ips`.
- **Composition**, à chaque image :
  1. le moteur lit le point du squelette du personnage ;
  2. il pose l'`attache` de l'objet dessus ;
  3. il tourne l'objet de `a + angle` autour de l'attache ;
  4. il le retourne si la direction est un miroir ;
  5. il trie le tout par `z` : le corps est à 0, et à z égal, l'ordre de déclaration décide.

  Un point absent (atlas `complet` sans squelette, par exemple) fait simplement ignorer l'objet.

## 10. Paperdoll et boîtes (facultatif)

- `calques` sert au paperdoll : `ordre` donne, par direction, l'ordre de dessin des parties, du fond vers l'avant (`tete`, `torse`, `jambes`, `pieds`, `main_g`, `main_d`, `dos`). `parties` associe chaque partie à son atlas ASM de type `calque`, qui doit avoir les mêmes animations et la même grille. Ce mode est réservé aux personnages très personnalisables ; l'ancrage du § 9 suffit en général.
- `boites` contient les boîtes de `collision` et de `coup` (zone qui frappe), `{ x, y, l, h }` relatives au cadre. On les donne au niveau de l'atlas ou par image.

## 11. Ennemis et tours

- **`ennemi`** suit le profil marche + attaque + mort, avec `impact` dans l'attaque. On le dessine en 4 directions (S, E, N, et W en miroir) pour une vermine, en 8 pour un boss.
- **`batiment`** déclare `niveaux: N`. Les animations du niveau 1 portent leur nom simple (`repos`, `attaque`) ; celles du niveau n ≥ 2 sont nommées `repos@n`, `attaque@n`.
  - `repos@n` est obligatoire pour chaque niveau.
  - Le chargeur prend le niveau demandé, sinon le plus haut niveau inférieur (`clipDe(atlas, 'attaque', d, niveau)`).
  - Une tour fixe a `directions.nombre: 1`, une tour qui vise en a 8.

## 12. Tilesets (`type: "tuiles"`)

```json
"cadre": { "l": 16, "h": 16 }, "projection": "dessus",
"tuiles": { "voisins": 4, "terrains": {
  "sillon": { "autotile": true, "masques": { "0": [{ "x": 0, "y": 0 }], "5": [{ "x": 80, "y": 0 }, { "x": 96, "y": 0, "poids": 0.2 }] } },
  "terre":  { "images": [{ "x": 0, "y": 32, "poids": 3 }, { "x": 16, "y": 32 }], "role": "variantes" },
  "patate": { "images": [ …4 stades… ], "role": "stades" } } }
```

- **Autotile à 4 voisins** : le masque se calcule avec `N=1, E=2, S=4, W=8` et prend **16** valeurs (de 0 à 15). Les 16 sont obligatoires.
- **Autotile à 8 voisins** (« blob ») : le masque se calcule avec `N=1, NE=2, E=4, SE=8, S=16, SW=32, W=64, NW=128`. Un coin ne compte que si ses deux côtés comptent, ce qui laisse **47** masques, tous obligatoires.
- Un masque peut lister plusieurs images, avec un `poids` facultatif : ce sont des variantes tirées au hasard.
- `lie_a` liste d'autres terrains qui comptent comme voisins identiques (un sillon planté continue le sillon, par exemple).
- `role: "stades"` : images dans l'ordre de croissance d'une culture (`stadeDe(atlas, terrain, progression)`). `role: "variantes"` : tuiles simples interchangeables. `ips` anime une tuile (l'eau, par exemple).
- Le chargeur fournit `masqueAutotile(voisins, x, y, pareil)` et `tuileDe(atlas, terrain, masque, hasard)`.

## 13. Provenance

`outil` et `licence` sont obligatoires. On renseigne aussi `modele`, `graine`, `auteur`, `date`, `source` (le fichier d'origine), `squelette` (`generation`, `estimation`, `manuel` ou `aucun`) et `notes`. Pour une image générée, la licence est celle du modèle, et celle du projet pour le reste.

## 14. Contrôle (`asm-valider`)

`node /srv/app/apps/staff/outils/asm-valider.mjs <atlas.asm.json> [--profil personnage] [--corriger]` vérifie, dans l'ordre :

1. le schéma (`asm-v1.schema.json`) ;
2. les cadres : ils tiennent dans l'image, ne sont pas vides, et le dessin ne touche pas le bord (avertissement) ;
3. les couleurs : leur nombre ne dépasse pas `max`, aucune n'est hors palette, et l'alpha est binaire ;
4. les pieds : sur le pivot à ±2 px pour les animations au sol, sans saut de plus d'1 px dans un clip ;
5. les directions : chacune est dessinée, ou en miroir, ou en repli (avertissement) ; un équipement a ses 5 directions dessinées ;
6. le profil : animations obligatoires présentes, niveaux des tours, nombre d'images conseillé (avertissement) ;
7. le squelette : points obligatoires présents, dans le cadre, sans saut aberrant ;
8. l'équipement : point d'attache dans le cadre, emplacement connu ;
9. les événements : `impact` et `tir` présents ;
10. les tilesets : tous les masques présents, aucun masque impossible.

Le rapport est en français. **Le code de sortie vaut 1 si une erreur subsiste.** L'option `--corriger` n'applique que des corrections **sûres** :

- binariser l'alpha ;
- ramener chaque couleur étrangère à la plus proche de la palette (ou recalculer la palette par *median cut* si elle dépasse `max`) ;
- recaler les pieds sur le pivot : décalage vertical image par image, décalage horizontal commun au clip, sans jamais pousser le dessin hors du cadre. Les points du squelette suivent.

## 15. Écarts avec les formats existants

| Format | Écarts avec ASM v1 et passage |
|---|---|
| **H3 Linux lot 2** (`patate_sprites.json`) | `frameSize`, `pivot`, `palette` et `frames`, avec des animations nommées `marche_est`, une par direction. Pas de squelette, d'événements, de miroir déclaré ni de provenance. `asm-convertir` découpe le suffixe de direction, construit la grille et déclare les miroirs et les replis. Le contrôle a trouvé un vrai défaut : les **pieds des diagonales de repos sont 6 px trop hauts** (y = 56 au lieu de 62). `--corriger` les recale. |
| **Atelier sprites** (`spritelab.pixelise`) | Même forme que le lot 2, plus `duration` par cadre, et `direction` et `row` par animation. Les directions y sont en français (`sud_est`). `asm-convertir` lit ces champs. **À produire directement par l'Atelier** (consigne de miyu-main) : les noms ASM, les directions S…SW, `miroir_de` au lieu de copies retournées, `squelette` exporté depuis les squelettes OpenPose, `evenements`, `provenance`. |
| **MGE, atlas de personnages v1** (`public/assets/actors/*.json`) | Directions dans l'autre sens (`(8 − d) % 8`), noms anglais (`idle`, `walk`, `attack_melee`, `attack_ranged`, `death`), pivot par cadre, aucun miroir au rendu, aucun squelette, aucun événement. `versActorAtlasMGE()` produit ce format depuis l'ASM, avec une feuille doublée pour les miroirs ; le test du banc le fait lire par `parseActorAtlas` et `pickActorFrame` de MGE. |
| **studio-nuit** (`assets/sprites/*.json`) | Simples rectangles nommés, sans animation. Hors périmètre. |

### Sorties attendues de l'Atelier (SP-2, SP-3)

| Travail de l'Atelier | Atlas ASM |
|---|---|
| `sprite_personnage`, `animation`, `rotations` | `type: "personnage"`, `rendu: "ancrage"`, squelette exporté |
| `tenue` | même personnage, `rendu: "complet"`, `tenue: "<nom>"` |
| `sprite_equipement` | `type: "equipement"`, 5 directions dessinées et 3 en miroir, `emplacement`, `attache` |
| `sprite_ennemi` | `type: "ennemi"`, marche, attaque (avec `impact`) et mort, 4 directions |
| `sprite_batiment` | `type: "batiment"`, `niveaux`, `repos@n` et `attaque@n` (avec `impact` ou `tir`) |
| `sprite_tuiles` | `type: "tuiles"`, 4 voisins (16 masques) ou 8 (47), cultures en `role: "stades"` (4 stades), chemins en autotile |
| `sprite_icone`, `portrait` | pas d'atlas ASM : un PNG simple suffit (ou `type: "decor"` sans animation) |

Des gabarits de référence pour chaque type, dessinés par code et conformes, sont dans [`exemples/`](exemples/) : `champ`, `doryphore`, `epouvantail`, `chapeau`, `pelle`.
