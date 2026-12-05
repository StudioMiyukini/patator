# Patator — architecture (lead dev)

**Pile** : TypeScript + Vite 5 (statique, sans serveur), Vitest. `npm run verif` = typage + tests + build vers `dist/` (servi tel quel sur patator.miyukini.org). Aucune dépendance réseau au chargement, aucun inline (CSP en meta dans `index.html`).

| Dossier | Rôle |
|---|---|
| `src/donnees/` | tables du GDD (`contenu.ts` : OBJ, UPG, SUC, constantes) et textes `lang-fr.ts` / `lang-en.ts` |
| `src/logique/` | économie **pure** et testée (`economie.ts`), sauvegarde (`sauvegarde.ts`), format des nombres |
| `src/ui/` | `scene.ts` (canvas 390×300 : décor, ouvriers, Patator, Gaston, « +N »), `son.ts`, `ressources.ts` |
| `src/main.ts` | écrans ECR-01..04, boucle `FixedLoop` 10/s (vendor MGE), tutoriel, sauvegarde auto 10 s + masquage |
| `vendor/mge/` | copie figée de MGE (lecture seule, voir PROVENANCE) ; seul `engine/runtime.ts` est utilisé |
| `assets/` | ressources du designer (voir ci-dessous) |
| `tests/fumee.cjs` | fumée navigateur 390×844 (0 erreur console, clic, achat, sauvegarde) |

**Ressources du designer** : déposer dans `assets/sprites|decor|ui|audio|polices/`. Elles sont découvertes à la construction (`import.meta.glob`) : un fichier absent = forme de repli dessinée, jamais de 404.
- Sprites : PNG en **bande horizontale**, une **ligne par animation** dans l'ordre du GDD §10, cases de la taille du GDD. `sprites/patator.png` 64×64 (ligne 0 repos 4, ligne 1 clic 4) ; `arrosoir.png` 32×32×4 ; `tonton.png` 32×48×6 ; `tracteur.png` 64×48×4 ; `serre.png` 64×64×4 ; `gaston.png` 32×32 (ligne 0 sortie 4, ligne 1 repos 2). Pivot : bas-centre.
- Décor : `decor/potager.png` 390×300 (horizon vers y=175).
- Sons : `audio/clic.ogg`, `achat.ogg`, `gaston.ogg`, `succes.ogg`, `potager.ogg` (boucle). Absent = son synthétisé.
- Polices : `polices/baloo2.woff2`, `polices/nunito.woff2`.

**Sauvegarde** : `localStorage['patator.save.v1']`, champs nettoyés au chargement, JSON illisible copié sous `patator.save.corrompue`.

## V2 — Nuit (défense de tours) et mini-jeux (décision lead, 04/12)
**Principe :** la nuit est un **écran à part** (ECR-05, même canvas 390×300 que le champ) lancé par un bouton « 🌙 Nuit » ; la ferme continue de produire pendant la nuit. Logique **pure, déterministe** (pas de hasard hors `alea` injecté), avancée par la même `FixedLoop` 10/s → testable en simulation complète.
| Module | Rôle |
|---|---|
| `src/donnees/nuit.ts` | tables : chemin (points), emplacements de tours, vermines (PV, vitesse, butin, drapeaux `vole`/`souterrain`/`boss`), tours (coût, portée, cadence, dégâts, effet, cibles autorisées), composition des vagues par numéro de nuit |
| `src/logique/nuit.ts` | `nouvelleNuit(n)`, `poserTour`, `ameliorerTour`, `tickNuit(dt)` (déplacement le long du chemin, ciblage « le plus avancé », dégâts, ralentissement), fin : victoire ou défaite ; **défaite = part de récolte** (chaque vermine arrivée vole 3 % des patates, plafond 30 %) ; **jamais** de perte d'objets, d'améliorations ni de graines |
| `src/ui/nuit.ts` | rendu canvas + interactions (tap sur un emplacement → menu de tours) |
| `src/logique/minijeu*.ts` | un module pur par mini-jeu (MJ-01 rythme, MJ-02 récolte éclair, MJ-03 mildiou), même récompense `appliquerCulture` |
**Règles de ciblage :** taupe `souterrain` → seul le piège à taupe la touche ; corbeau `vole` → seuls épouvantail et poule ; arroseur = zone + ralentit ; boss Mildiou-roi : beaucoup de PV, immunisé au ralentissement.
**Sprites nuit (contrat designer)** : `sprites/v-doryphore.png`, `v-limace.png`, `v-taupe.png`, `v-rat.png`, `v-corbeau.png` 32×32, ligne 0 marche 4 cases ; `v-mildiou.png` 64×64 marche 4 ; tours `t-epouvantail.png`, `t-arroseur.png`, `t-poule.png`, `t-piege.png` 32×48, ligne 0 repos 2, ligne 1 tir 2 ; `decor/nuit.png` 390×300 (chemin selon `donnees/nuit.ts`, fourni en gabarit `captures/nuit-gabarit.png`). Absent = forme de repli.
