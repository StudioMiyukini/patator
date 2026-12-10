# Assets Patator

- `planche-reference.png` — PNG, référence pixel art kawaii validée.
- `palette.md` — couleurs hex et typographies de la charte.
- `charte.css` — variables CSS de palette et typographie.

| Fichier | Format et dimensions | Intention |
| --- | --- | --- |
| `sprites/patator.png` | PNG RGBA 256×128 | Patate à cliquer, 4 images de repos puis 4 de clic |
| `sprites/arrosoir.png` | PNG RGBA 128×32 | Arrosoir, 4 images de 32×32 |
| `sprites/tonton.png` | PNG RGBA 192×48 | Tonton Râteau, 6 images de 32×48 |
| `sprites/tracteur.png` | PNG RGBA 256×48 | Tracteur-Pomme, 4 images de 64×48 |
| `sprites/serre.png` | PNG RGBA 256×64 | Serre à purée, 4 images de 64×64 |
| `sprites/gaston.png` | PNG RGBA 128×64 | Gaston, 4 images de sortie puis 2 de repos |
| `decor/potager.png` | PNG 390×300 | Décor de jeu |
| `ui/icones.png` | PNG RGBA 160×32 | Arrosoir, Tonton, tracteur, serre, usine de gauche à droite |
| `ui/favicon.png` | PNG RGBA 32×32 | Patate pour l’onglet du navigateur |

Les bandes utilisent le pivot bas-centre et le rendu pixelisé. Les animations d’activité déforment légèrement les silhouettes. Gaston monte dans sa case pour simuler sa sortie de terre.

| Fichier | Format et dimensions | Intention |
| --- | --- | --- |
| `ui/logo.png` | PNG RGBA 640×137 | Mot-symbole Patator pour l’en-tête |
| `ui/partage-patator.webp` | WebP 1200×630 | Carte de partage avec logo, Patator et potager |
| `sprites/usine.png` | PNG RGBA 256×64 | Usine Gratin, 4 images de 64×64 |
| `ui/icone-usine.png` | PNG RGBA 32×32 | Icône d’achat OBJ-05, export individuel de la cinquième case |
| `ui/icone-prestige.png` | PNG RGBA 32×32 | Graine d’or pour le prestige Nouvelle saison |

## Défense nocturne et mini-jeux

| Fichiers | Format et dimensions | Intention |
| --- | --- | --- |
| `sprites/nuit/{doryphore,limace,taupe,rat,corbeau}.png` | PNG RGBA 32×32 | Silhouettes des ennemis |
| `sprites/nuit/mildiou-roi.png` | PNG RGBA 48×48 | Boss à couronne dorée |
| `sprites/nuit/{epouvantail,arroseur,poule,piege-taupe}.png` | PNG RGBA 32×32 | Tours de défense |
| `sprites/mini-jeux/recolte.png` | PNG RGBA 48×48 | Patate à déterrer pour Récolte éclair |
| `sprites/mini-jeux/croisement.png` | PNG RGBA 48×48 | Deux plants pour le croisement de variétés |
| `sprites/mini-jeux/mildiou.png` | PNG RGBA 48×48 | Feuille tachée pour la lutte contre le mildiou |

Ces sprites statiques ont un pivot bas-centre et se rendent avec un agrandissement pixelisé.

| Fichiers T216 | Format et dimensions | Intention |
| --- | --- | --- |
| `sprites/nuit/animations/*.png` | PNG RGBA 128×32, boss 256×64 | SPR-10 à SPR-19, 4 cases horizontales, pivot bas-centre |
| `decor/potager-nuit.png` | PNG 390×300 | DEC-02, potager de nuit avec aire centrale libre |

Les bandes de défense animent les silhouettes par compression et étirement vertical.

| Fichiers T218 | Format et dimensions | Intention |
| --- | --- | --- |
| `sprites/mini-jeux/{recolte,caillou,tache,mildiou}.png` | PNG RGBA 48×48 | Patate ramassable, caillou, tache et feuille atteinte |
| `decor/{recolte,mildiou}.png` | PNG 390×300 | Terrains des mini-jeux, aire centrale dégagée |
| `ui/acces-{defense,mini-jeux,rpg}.png` | PNG RGBA 32×32 | Accès Défense, Mini-jeux et RPG |

Les sources et prompts résumés figurent dans [PROVENANCE.md](PROVENANCE.md).

| Fichiers d’intégration V2 | Format et dimensions | Intention |
| --- | --- | --- |
| `sprites/v-*.png` | PNG RGBA 128×32, boss 256×64 | 4 cases de marche par vermine |
| `sprites/t-*.png` | PNG RGBA 64×96 | Cases de 32×48, 2 de repos puis 2 de tir sur la ligne suivante |
| `decor/nuit.png` | PNG 390×300 | Décor de défense guidé par le chemin et les huit emplacements du jeu |

- `maquettes/titre-390.png` — PNG 390×690, aperçu mobile de l’écran titre.

- `maquettes/POLISH.md` — spécification du titre animé, des FX, des boutons et de la défense.

| Fichiers T223 | Format et dimensions | Intention |
| --- | --- | --- |
| `sprites/nuit/effets/v-*.png` | PNG RGBA 128×64, boss 256×128 | Dégâts puis disparition, 4 cases par ligne |
| `sprites/nuit/effets/t-*.png` | PNG RGBA 128×96 | Dégâts puis disparition, 4 cases de 32×48 par ligne |
| `ui/icone-vague.png` | PNG RGBA 32×32 | Clochette de vague |
| `ui/banniere-nuit.png` | PNG RGBA 144×96 | Bannière Nuit |
| `ui/boss-mildiou.png` | PNG RGBA 64×64 | Portrait Mildiou-roi |

Pour les effets, lire les cases de gauche à droite. La ligne 0 alterne teinte or et couleurs du sprite, la ligne 1 réduit la silhouette et son opacité.

| Fichiers T225 | Format et dimensions | Intention |
| --- | --- | --- |
| `ui/tal-{clic,production,defense}.png` | PNG RGBA 32×32 | TAL-01 à TAL-03 |
| `ui/cadre-niveau.png` | PNG RGBA 64×64 | Cadre de fermier, centre libre pour deux chiffres |
| `ui/pwa-{192,512}.png` | PNG RGB 192×192 et 512×512 | Icônes d’installation sur fond crème |
| `ui/favicon.png` | PNG RGBA 32×32 | Favicon pixel art réutilisé |
| `ui/partage-patator.webp` | WebP 1200×630 | Carte de partage réutilisée |

| Fichiers T228 | Format et dimensions | Intention |
| --- | --- | --- |
| `sprites/varietes/{doree,rouge,violette,ivoire,verte,cuivree}.png` | PNG RGBA 32×32 | Six silhouettes de tubercules pour MJ-04 |
| `decor/croisement.png` | PNG 390×300 | Établi de serre pour ECR-09, centre libre pour les commandes |

- `ui/mj-{planter,recolte,mildiou,croisement}.png` — PNG RGBA 32×32, boutons de mini-jeux. Respectivement arrosoir, panier, feuille tachée et deux plants.

## T238 — PNJ et Mildiou-roi

- `sprites/pnj/{rosalie,bartholome,vieux-tubercule}.png` — PNG RGBA, bandes horizontales de 4 poses d’attente de 32 × 48 px, lecture de gauche à droite.
- `ui/portraits/{rosalie,bartholome,vieux-tubercule}.png` — PNG RGBA 48 × 48 px, portraits de dialogue assortis.
- `sprites/nuit/animations/mildiou-roi-phase-{1,2,3}.png` — PNG RGBA, 6 images de 64 × 64 px par phase, lecture de gauche à droite. Couronne dorée, colère orangée, puis frénésie violette. Les planches précédentes restent disponibles pour le build actuel.

## T239 — Équipement et fonds

- `sprites/equipement/{chapeau,bottes,echarpe,sac}-{commun,rare}.png` — PNG RGBA 256 × 128 px, atlas de 4 colonnes × 2 lignes, cellules de 64 × 64 px alignées sur les huit poses de `sprites/patator.png`. EQP-01 à 04 pour les quatre noms dans cet ordre en commun, EQP-05 à 08 dans le même ordre en rare.
- `ui/equipement/` — mêmes noms, icônes PNG RGBA de 32 × 32 px.
- `decor/marche.webp` (ECR-10) et `decor/garde-robe.webp` (ECR-11) — 780 × 390 px, décors cadrés autour d’un centre crème pour le contenu du jeu.

## T240 — Mondes, producteurs, variétés rares et marché

- `decor/vallee-aux-serres.webp` (DEC-03) et `decor/hauts-tubercules.webp` (DEC-04) — 780 × 390 px, terrains centraux dégagés.
- `sprites/four-a-gratin.png` (OBJ-06) et `sprites/moulin-a-puree.png` (OBJ-07) — PNG RGBA 64 × 64 px, producteurs.
- `sprites/varietes/rare-{01..12}.png` — PNG RGBA 32 × 32 px, dans l’ordre : noire étoilée, cœur rose, glacée, orange rayée, croissant d’or, violette bosselée, opale, spirale verte, rouge fourchue, indigo carrée, ivoire mouchetée, émeraude en losange. Les descriptions identifient les visuels.
- `ui/marche-maillet.png` et `ui/marche-lot.png` — PNG RGBA 32 × 32 px, entrée du marché et lot.

## T243 — Nuit étendue et succès rares

- `sprites/nuit/{arroseur,epouvantail,poule,piege-taupe}-n4.png` — PNG RGBA 32 × 32 px, une image par tour de niveau 4.
- `sprites/nuit/{doryphore,limace,taupe,rat}-elite.png` — PNG RGBA 128 × 32 px, quatre images de 32 × 32 px par ennemi, même ordre que les planches `sprites/v-*.png`.
- `sprites/nuit/effets/{pluie,lune,eclair}.png` — PNG RGBA 64 × 64 px, éléments de superposition. La pluie peut être répétée.
- `ui/succes-rare-{01..05}.png` — PNG RGBA 32 × 32 px, couronne, tubercule, étoile, coffre et sablier.

## T244 — Saisons, crédits et fin de V1

- `decor/potager-{semis,pousse,recolte,repos}.webp` — 390 × 300 px, quatre teintes du même potager. `decor/bandeau-{semis,pousse,recolte,repos}.webp` — 390 × 48 px, bandes assorties pour l’indicateur de saison.
- `decor/{credits,fin-v1}.webp` — 780 × 390 px, atelier et fête du village. Le centre crème reçoit les textes et boutons de l’interface.

- `ui/marche-lot-64.png` — PNG RGBA 64 × 64 px pour le lot agrandi. Étiquette ocre opaque et contours nettoyés.

## T254 — Quêtes illustrées et habillage V1

- `decor/bandeau-{semis,pousse,recolte,repos}-anime.webp` — quatre WebP animés 390 × 48, deux images par boucle, léger déplacement de 2 px. Les quatre bandeaux WebP fixes du T244 servent lorsque les animations sont réduites.
- `FIN-V1.md` et `decor/fin-v1.webp` — maquette de contenu FR/EN et illustration 780 × 390. Les statistiques sont lues dans la partie au moment du bilan.
- `revue/fin-v1-maquette.webp` — aperçu mobile 2×, avec les emplacements des quatre statistiques.
- `ui/quetes/que-01.png` à `que-06.png` — six PNG RGBA 32 × 32 identifiés par quête. Dans l’ordre : récolte manuelle, arrosoirs, Tonton Râteau, première nuit, million de patates, cinquième nuit.
- `ui/succes/suc-07.png` à `suc-26.png` — vingt PNG RGBA 24 × 24. Les cinq derniers reprennent les badges rares existants. Voir `revue/t254-icones.png` pour la planche de contrôle.
