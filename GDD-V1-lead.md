# GDD — sections rédigées par le lead (§23 à §34.9), consolidées pour la V1 finale

Sources d'origine : archives/gdd/GDD-23.md … GDD-34.md (T314).

---

<!-- GDD-23.md -->
# GDD §23 — Profondeur (proposition du lead, T267 livraison A, 04/12)

À intégrer par le chef dans GDD.md. Réglages dans `src/donnees/vague5.ts`, logique dans `src/logique/vague5.ts`, tests dans `src/logique/vague5.test.ts`.

## 23.1 Synergies entre producteurs (SYN-01..06)
Une synergie est active tant que tous ses seuils de producteurs possédés sont atteints. Elle multiplie la production des producteurs ciblés (cumulable). Rien n'est sauvegardé : tout se déduit des producteurs. Remise à zéro de fait en nouvelle saison.

| ID | Nom | Condition | Effet |
|---|---|---|---|
| SYN-01 | Arrosage familial | 10 OBJ-01 + 10 OBJ-02 | OBJ-01 et OBJ-02 ×1,5 |
| SYN-02 | Tracteur attelé | 15 OBJ-02 + 10 OBJ-03 | OBJ-03 ×1,25 |
| SYN-03 | Purée sous serre | 15 OBJ-03 + 10 OBJ-04 | OBJ-04 ×1,25 |
| SYN-04 | Gratin maison | 15 OBJ-04 + 10 OBJ-05 | OBJ-05 ×1,25 |
| SYN-05 | Grande fournée | 10 OBJ-05 + 5 OBJ-06 | OBJ-06 et OBJ-07 ×1,25 |
| SYN-06 | Ferme complète | 1 de chaque OBJ-01..07 | tous les producteurs ×1,1 |

Affichage : onglet Achats, sous les producteurs, section « Synergies » dès qu'on possède un producteur concerné ; progression « n/m conditions », ✓ et fond vert quand active.

## 23.2 Voies de prestige (VOI-01..03)
Replanter (MEC-10) ouvre l'écran « Choisis ta voie » : une seule voie active par saison (exclusive). Choisir la même voie qu'une saison précédente l'approfondit : rang = nombre de fois choisie, plafonné à 3. Changer de voie active l'autre à son propre rang (+1) ; les rangs acquis restent.

| ID | Nom | Effet au rang r (1..3) |
|---|---|---|
| VOI-01 | Main calleuse | clic ×(1 + r) |
| VOI-02 | Mécanique | production ×(1 + 0,15·r) |
| VOI-03 | Veilleur | butin de nuit ×(1 + 0,25·r), recharge de nuit ×(1 − 0,1·r) |

Sauvegarde : `voie` (liste blanche VOI-01..03 ou null), `voies` (rangs entiers bornés 0..99). La description de « Nouvelle saison » rappelle la voie actuelle et son rang.

Équilibrage : tests de durée et de profils inchangés et verts (synergies modestes, voies seulement après la 1re saison).

## 23.3 Défis chronométrés (DEF-01..04) et défi du jour (T268, livraison B)
Bouton 🏁 dans la rangée des mini-jeux, dès le 1er OBJ-03 (ou après une saison). Un seul défi à la fois. Cible = PPS de base hors saison au lancement × durée × facteur (plancher 100), mesurée sur la récolte totale (cumul) pendant le défi. Réussi dès que la cible est atteinte ; échoué à la fin du temps. Recharge 1 h de jeu par défi (réussi ou non). Replanter abandonne le défi. Bandeau : nom · % · temps restant.

| ID | Nom | Contrainte | Durée | Facteur | Graines |
|---|---|---|---|---|---|
| DEF-01 | Mains dans les poches | sans clic (le clic ne rapporte rien) | 10 min | ×1,2 | 1 |
| DEF-02 | Coup de collier | sans achat (producteurs et améliorations) | 5 min | ×1,05 | 1 |
| DEF-03 | Sprint de la récolte | aucune | 5 min | ×1,4 | 1 |
| DEF-04 | Marathon tranquille | sans clic | 30 min | ×1,8 | 3 |

Révision T272 (mesure du testeur, tests/defis-faisabilite.test.ts) : facteurs abaissés (×1,5/1,5/3/3 infaisables) et cible calculée sur la PPS de base hors bonus de saison (« Repos » ×1,25 faussait la cible). DEF-02 demande un mini-jeu ou plus de 3 clics/s.

Défi du jour : graine fixe = date locale AAAA-MM-JJ (FNV-1a → mulberry32), identique pour tous ; tire le défi et un facteur supplémentaire ×1,1 à ×1,4. Une tentative par jour (hors recharge), +2 graines si réussi.

Sauvegarde : `defi` (id en liste blanche, fin ≤ temps + 30 min, cumul0 ≤ cumul), `defisFaits` (0..9999), `defisProchain` (≤ temps + 1 h), `quotidien` (date au format strict ou vide).

## 23.4 Purée, cours fluctuant et contrats des PNJ (T269, livraison C)
- **RES-03 Purée** : produite en continu par OBJ-04 (0,05/s), OBJ-05 (0,25/s), OBJ-06 (0,5/s), OBJ-07 (2/s) ; gardée au prestige. Bouton 🥣 (rangée des mini-jeux) dès la 1re Serre à purée.
- **Cours de la purée** : prix de vente = 1 000 patates × cours ; cours(t) = 1 + 0,45·sin(2πt/720) + 0,25·sin(2πt/173 + 1,3), borné 0,4..1,8, selon le temps de jeu (déterministe ; flèche de tendance sur 30 s). Vendre 10 ou tout. Vendre rapporte en moyenne ~30 % de la production des producteurs concernés.
- **Contrats (CON)** : un contrat à la fois, offert par Rosalie, Bartholomé puis le Vieux Tubercule en rotation ; quantité = max(10, purée/s × 240 s × (1 + 0,15·k)) (k = contrats remplis) ; 15 min pour livrer, sinon il expire ; 5 min de pause avant le suivant. Récompense : 1 graine d'or + PPS de base × 180 s.
- **Fin de V1 rééquilibrée** : nuit 10 gagnée, OU 15 quêtes ET 11 contrats remplis. Simulation (tests/duree.test.ts, bot qui livre dès que possible et vend au-dessus de ×1,2) : débutant 112 min (nuit 10), **moyen 121 min**, expert 112 min (contre ~40 min pour le moyen avant).
- Sauvegarde : `puree` (≥ 0), `contrats` (0..9999), `contratProchain` (≤ temps + 5 min), `contrat` (PNJ en liste blanche, fin ≤ temps + 15 min, quantité ≥ 1).

---

<!-- GDD-24.md -->
# GDD §24 — Vague 6 (proposition du lead, à intégrer par le chef)

## 24.1 Défi infini et classement local (T271, livraison D)
Carte « ♾ Défi infini » en tête du dialogue Défis (mêmes conditions de déblocage ; exclusif avec un défi DEF en cours). Paliers de 5 min ; cible du palier n = PPS de base hors saison × 300 s × (1,2 + 0,1·(n−1)), ou × (1 + 0,03·n) pour les paliers sans achat (plancher 100) ; contrainte en rotation : libre, sans clic, sans achat. Palier tenu → le suivant démarre aussitôt. Premier échec → fin : score = paliers tenus, 1 graine d'or tous les 3 paliers, recharge 1 h de jeu. Bandeau : ♾ Palier n · contrainte · % · chrono.
Classement local : les 5 meilleurs scores (score, date AAAA-MM-JJ), affichés sous la liste des défis ; record rappelé sur la carte. Rien ne quitte l'appareil.

## 24.2 Événements aléatoires de la ferme (EVT-01..06)
Un événement toutes les 4 à 8 min de jeu (tirage uniforme), annoncé par un toast ; les événements à durée s'affichent dans un bouton du bandeau avec leur compte à rebours.

| ID | Nom | Effet |
|---|---|---|
| EVT-01 | Averse bienfaisante | production ×2, 60 s |
| EVT-02 | Coup de soleil | clic ×5, 30 s |
| EVT-03 | Marchand ambulant | vente de purée ×1,5, 90 s |
| EVT-04 | Taupes voleuses | production ×0,7, 45 s ; toucher le bandeau les chasse |
| EVT-05 | Gaston en goguette | Gaston apparaît aussitôt |
| EVT-06 | Sac oublié | +60 s de production de base, aussitôt |

Sauvegarde : `infini` (palier 1..9999, fin ≤ temps + 300 s, cumul0 ≤ cumul, date stricte), `infiniProchain` (≤ temps + 1 h), `classement` (5 max, scores 0..9999, dates strictes), `evt` (id en liste blanche, fin ≤ temps + durée), `evtProchain` (≤ temps + 480 s). Hors simulation de durée (effet moyen faible, positif).

## 24.3 Maîtrises : 2e arbre de talents (T272, livraison E)
Identifiants MAI-01..08 (et non TAL-01..08, déjà pris par les talents de niveau TAL-01..03). Section « Maîtrises » du dialogue des talents (bouton Niveau).
Points de savoir-faire : +1 par défi DEF réussi, par palier infini tenu, par contrat rempli (cumul borné 9999). 4 rangs de 2 choix exclusifs ; choisir au rang r coûte r points et exige un choix au rang r−1.

| Rang | Choix A | Choix B |
|---|---|---|
| 1 | MAI-01 Doigts agiles : clic ×1,5 | MAI-02 Rouages huilés : production ×1,1 |
| 2 | MAI-03 Grand cuisinier : purée produite ×1,5 | MAI-04 Négociant : vente de purée et primes de contrat ×1,5 |
| 3 | MAI-05 Chronomètre : défis et paliers +20 % de temps | MAI-06 Baromètre : événements de ferme 25 % plus fréquents |
| 4 | MAI-07 Sentinelle : butin de nuit ×1,25 | MAI-08 Ferme modèle : +0,1 au multiplicateur de chaque synergie |

Respécialisation : rend tous les points contre 3 graines d'or (confirmation). Gardé au prestige.
Sauvegarde : `savoir` (0..9999), `maitrises` (liste blanche, un par rang, chaîne continue depuis le rang 1, dans la limite des points ; sinon tronquée).

## 24.4 Découvrabilité (T273, livraison F)
- Nouveautés annoncées (toast + pastille « nouveau » sur le bouton ou l'onglet, une fois, une toutes les 8 s) : `synergies` (onglet Achats, dès qu'une synergie est listée), `defis` (🏁), `puree` (🥣), `voies` (onglet Améliorations, dès qu'une graine est gagnable), `maitrises` (bouton Niveau, dès le 1er point de savoir-faire). Sauvegardées dans `vus` (liste blanche NOUVEAUTES).
- Page Aide (Réglages → Aide) : 12 sections repliables, de la récolte à la Fin V1 (nuit 10, ou 15 quêtes et 11 contrats), FR et EN.
- Confirmations : la respécialisation des maîtrises passe par un dialogue du jeu (#dlg-confirmer).

## 24.5 Sons et musique des nouveautés (T274, livraison G)
Synthèse WebAudio (choix #2058), aucun fichier ajouté (dist 2,4 Mo) :
- Effets (motifs de notes) : `defi` (lancement), `victoire` (défi réussi, palier infini, contrat rempli), `echec` (défi ou série infinie perdue), `caisse` (vente de purée), `carillon` (événement de ferme, nouveau contrat), `maitrise` (maîtrise ou voie choisie).
- MUS-03 « Défi » : mi mineur pulsé, 16 mesures à 132 bpm (≈ 29 s), 3 voix (basse carrée, mélodie, tic) ; jouée pendant un défi ou le défi infini, jamais pendant la nuit ; retour à MUS-01 ensuite. Mêmes réglages de volume que les autres musiques.

---

<!-- GDD-25.md -->
# §25 brouillon (lead) — Vague 8

## 25.1 Croisements de 2e génération (T275, VAR-01..08) — extension de MJ-04
- Débloqués avec 2 hybrides connus. Dans ECR-09 « Croisement », une 2e rangée montre les hybrides connus ; on en croise deux (une base et un hybride ne se croisent pas).
- Même essai que la 1re génération (recharge 180 s commune) ; une variété déjà connue n'use pas l'essai ; une paire stérile, si.
- Table fixe (ordre indifférent) → synergie renforcée :
  VAR-01 Éclipse = Soleil couchant × Minuit → SYN-01 · VAR-02 Arc-en-ciel = Aurore × Menthe glacée → SYN-02 · VAR-03 Braise = Piment doux × Vieux bronze → SYN-03 · VAR-04 Givrée = Crème brûlée × Lavande → SYN-04 · VAR-05 Mousse = Patate-pomme × Vieille rouille → SYN-05 · VAR-06 Perle = Rose des champs × Fausse betterave → SYN-06 · VAR-07 Orage = Lavande × Vieille rouille → SYN-03 · VAR-08 Nuit étoilée = Menthe glacée × Vieux bronze → SYN-06.
- Bonus de chaque VAR : +2 % de production permanente (gardée au prestige) et +0,1 au multiplicateur de sa synergie quand celle-ci est active (ex. SYN-01 ×1,5 → ×1,6).
- Album : 5e page de 8 cases (VAR-01..08), +3 % quand elle est complète ; album total 32.
- Sauvegarde : champ varietes2 (liste blanche, sans doublon). Sprites : icônes 32 px de l'atelier gen (spritelab icones, 4 crédits), sprites/varietes/var-01..08.png, 3 Ko au total.

## 25.2 Saisons cycliques de la ferme (T276, SAI-01..04) — extension de MEC-09
- Les 4 saisons existantes (3 min chacune, cycle de 12 min) reçoivent les ids SAI et une table d'effets (donnees/vague5.ts SAISONS_FERME, SAISON_EFFETS) :
  SAI-01 Semis : synergie SYN-01 +0,1 ; événement favori EVT-01 Averse. · SAI-02 Pousse : bonus du mini-jeu de culture (MJ-01) ×1,5 sur sa part au-delà de ×1 ; SYN-03 +0,1 ; favori EVT-04 Taupes (malus). · SAI-03 Récolte : clic ×2 (existant) ; SYN-02 +0,1 ; favori EVT-03 Marchand. · SAI-04 Repos : production ×1,25 (existant) ; favori EVT-06 Sac oublié.
- Événement favori tiré pendant sa saison : durée ×1,5 (cadeau ×1,5 pour le Sac). Le tirage reste uniforme.
- Défis : cibles calculées hors saison (ppsHorsSaison retire tous les effets de saison).
- Équilibrage : un allongement de la culture en Semis faisait tomber la fin V1 du profil moyen de 121 à 109 min → effet retiré. Avec la table retenue : débutant 111,6 / moyen 126,6 / expert 111,5 min.
- Interface : le nom de la saison dans le bandeau donne l'effet court ; un toucher (ou le survol) affiche le détail ; section « Saisons de la ferme » dans l'Aide. Pas de champ de sauvegarde nouveau.

---

<!-- GDD-26.md -->
# §26 brouillon (lead) — Vague 9 : défense approfondie (T279)

## 26.1 Tours spéciales (ids TOU)
- Ids de fiche sur les tours existantes : TOU-01 Épouvantail (**ralentissement** : −40 % de vitesse 1,5 s, sauf boss ; sol et air), TOU-02 Arroseur (**zone** : touche toutes les vermines à portée), TOU-03 Poule, TOU-04 Piège à taupe.
- Nouvelle TOU-05 **Ruche (soutien)** : ne tire pas ; les tours à portée (115) tirent +35 % plus vite (+10 % par niveau), la meilleure ruche compte, une ruche ne se soutient pas. Coût max(100, PPS × 35 s). Équilibrage : à peu près une tour de zone en valeur, plus forte au milieu d'une défense améliorée.
- Corrigé au passage : les infobulles disaient que l'Arroseur ralentit ; c'est l'Épouvantail (données inchangées).

## 26.2 Mutateurs de nuit (MUT, risque/récompense)
- Au choix avant de lâcher la vermine, facultatifs et cumulables (butin multiplié) ; retenus pour les nuits suivantes de la session.
  MUT-01 Pleine lune : PV des vermines ×1,3 → butin ×1,5 · MUT-02 Brouillard : cadence des tours ×0,8 → butin ×1,4 · MUT-03 Vermines pressées : vitesse ×1,2 → butin ×1,3. Les trois : butin ×2,73.
- Écarté : Brouillard en portée ×0,8 (la rangée haute ne touchait plus le chemin : 0 vermine tuée).
- Mesure (défense moyenne 5 tours niv. 1, fuites sans/avec les 3) : nuit 2 : 4 → 6 ; nuit 4 : 13 → 46.
- Sauvegarde : aucun champ nouveau (la ruche entre dans la liste blanche de la défense).

## 26.3 Méta-prestige « Terroir » (T280, PRE-02, TER-01..05, SUC-37..40)
- Après la V1. Carte « Terroir » dans l'onglet Améliorations dès 50 graines d'or ; fondable dès 100.
- Fonder : graines d'or → 0, voies (VOI) → 0 et voie active retirée, plus une remise à zéro de saison. Gardé : tout le reste (variétés, rares, quêtes, équipement, nuits, maîtrises, talents, succès, purée…).
- Gain : points de terroir = ⌊√(graines / 25)⌋ (100 → 2, 400 → 4, 900 → 6) et +10 % de production permanente par terroir fondé.
- Bonus permanents (coût = niveau visé : 1, 2, 3 points ; max niv. 3 ; 30 points pour tout) : TER-01 Humus +50 % de production/niv. · TER-02 Semences d'élite : graines gagnées en replantant +50 %/niv. · TER-03 Main verte : clic ×2/×3/×4 · TER-04 Haies vives : butin de nuit +25 %/niv. · TER-05 Grenier hérité : chaque saison commence avec 10 k / 1 M / 100 M patates.
- Succès : SUC-37 Retour à la terre (1 terroir), SUC-38 Terroir de caractère (3), SUC-39 Grand cru (les 5 bonus au niv. 3), SUC-40 Appellation d'origine (10 terroirs, caché). Icônes 24 px de l'atelier gen.
- Repère de calibrage (simulation 6 h) : en fin de V1 ~30 graines en poche et 240-380 gagnables en replantant, donc un 1er terroir vers 2 points, puis 4-6.
- Sauvegarde : terroirs, pointsTerroir (entiers bornés), terroir (niveaux 0..3 par TER, liste blanche).

## 26.4 Bestiaire et titres de ferme (T281, BES, TIT-01..06)
- Bestiaire (📖, depuis la préparation de nuit et l'Album) : 8 fiches (5 vermines, 3 boss). Les vermines vaincues la nuit sont comptées par espèce. Fiche dévoilée à 10 vaincues (boss : 1), « étudiée » à 50 (boss : 3) ; chaque espèce étudiée donne +3 % de butin de nuit (max +24 %).
- Titres de ferme (🚩, depuis l'écran des défis) débloqués par les défis : TIT-01 Apprenti chronométré (1 défi), TIT-02 Mains dans les poches (3 × sans clic), TIT-03 Grippe-sou (3 × sans achat), TIT-04 Marathonien (défi 30 min), TIT-05 Infatigable (palier 5 du défi infini), TIT-06 Légende des défis (25 défis).
- Cosmétique : le titre porté s'affiche dans le bandeau et un fanion de sa couleur flotte sur la ferme (dessiné en code, aucun fichier ajouté). Un seul titre porté ; on peut le retirer.
- Sauvegarde : bestiaire (entiers 0..1e9 par espèce, liste blanche), titre (liste blanche ; ignoré s'il n'est pas obtenu).
- Au passage (audit T279) : la liste blanche des tours de la sauvegarde vient de TOU_IDS.

---

<!-- GDD-27.md -->
# §27 brouillon (lead) — Vague 11

## 27.1 Mini-jeux MJ-06..08 (T284)
- Boutons dans la rangée des mini-jeux, visibles quand le jeu est prêt. Modèle commun : score 0..1 → +score × 120 s de production (pps du moment), recharge 180 s chacun ; fermer en cours de partie ne rapporte rien et ne lance pas la recharge.
- MJ-06 Tri express (🔍, dès le Tracteur-Pomme OBJ-03) : 12 patates, saine ou abîmée (60/40), 2,5 s chacune ; Garder / Jeter ; score = bien triées / 12.
- MJ-07 Mémoire du potager (🃏, dès la Serre OBJ-04) : 12 cartes, 6 paires de légumes, 45 s ; score = paires trouvées / 6.
- MJ-08 Pesée (🎯, dès l'Usine OBJ-05) : 3 pesées ; 6 patates de 100 à 500 g, cible = somme de 3 d'entre elles (toujours atteignable) ; précision = 1 − |écart| / cible ; score = précision moyenne.
- Jouables entièrement au clavier (boutons natifs), sans fichier ajouté (émojis, CSS).

## 27.2 Quêtes quotidiennes et hebdomadaires (QUO-01..06)
- Bouton 📅 (dès le Tonton Râteau), clignote quand une quête est à réclamer. Mesure = écart depuis un instantané pris au début du jour (date locale) ou de la semaine (ISO, lundi).
- Jour (1 graine d'or chacune) : QUO-01 Cueillette du jour (récolter 20 min de production hors saison, figée au début du jour, min. 1 000) · QUO-02 Main leste (300 récoltes à la main) · QUO-03 Petit jeu (3 mini-jeux finis).
- Semaine (3 graines + 1 point de savoir-faire chacune) : QUO-04 Gardien (3 nuits gagnées) · QUO-05 Compétiteur (3 défis réussis) · QUO-06 Joueur assidu (15 mini-jeux finis).
- Mini-jeux comptés : culture, récolte éclair, mildiou, marché, MJ-06..08 (le croisement n'est pas compté).
- Sauvegarde : mj2 (recharges), mjJoues (≤ 1e9), quo (dates au format strict, compteurs bornés, quêtes faites en liste blanche).

## 27.3 Fêtes de saison (T285, FET-01..04, SUC-41..44)
- Une fête par saison de la ferme (SAI), célébrable une fois par passage de la saison (cycle de 12 min) dès le 1er Arrosoir : un bouton 🎉 apparaît dans le bandeau, puis un compte à rebours pendant l'effet.
- FET-01 Fête des semis (Semis) : production ×2 pendant 45 s · FET-02 Fête des pousses (Pousse) : clic ×3 pendant 45 s · FET-03 Fête des récoltes (Récolte) : 90 s de production offerts · FET-04 Veillée du repos (Repos) : toutes les recharges de mini-jeux (culture, éclair, mildiou, marché, MJ-06..08) remises à zéro.
- Succès : SUC-41 Premier bal (1 fête), SUC-42 Tour des saisons (les 4 fêtes), SUC-43 Pilier de fête (25), SUC-44 Fêtard invétéré (100, caché). Icônes 24 px de l'atelier gen.
- Sauvegarde : fetes (compteurs ≤ 1e9 par FET), feteSaison (entier ≥ −1), fete en cours (id en liste blanche, fin ≤ temps + 60 s).
- Simulations de durée non touchées (le bot ne célèbre pas) ; un joueur actif gagne en plus environ 45 s de production par cycle de 12 min.

---

<!-- GDD-28.md -->
# §28 brouillon (lead) — Vague 12

## 28.1 Accessibilité et confort (T286, Réglages)
- Déjà présents (inchangés) : son et musique séparés avec volumes, « animations réduites » (et prefers-reduced-motion), intensité des secousses 0-100 %, langue FR/EN, export/import par code, téléchargement et chargement d'un fichier de sauvegarde, page Aide, navigation clavier.
- Nouveau : taille du texte (normale 100 %, grande 115 %, très grande 130 % ; tout le texte en rem) ; haut contraste (fond blanc, texte et bordures noirs, bandeau sans image, focus 4 px) ; repères pour daltoniens (formes en plus des couleurs : ✖ sur les patates abîmées du Tri, ✔ sur les choix cochés du croisement, de la pesée et des mutateurs, ★ sur les fiches étudiées du bestiaire, barre de vie des vermines jaune cerclée de noir).
- Sauvegarde : reglages.texte (1, 1,15 ou 1,3), reglages.contraste et reglages.daltonien (booléens stricts).

## 28.2 Bilan de ferme enrichi (Statistiques)
- En plus des 14 lignes existantes : hybrides 1re génération (n/12), 2e génération (n/8), variétés rares (n/12), espèces étudiées du bestiaire (n/8), titres de ferme (n/6), défis réussis, mini-jeux finis, fêtes célébrées, terroirs fondés.
- Correctif (recette T281) : un titre de ferme non obtenu trouvé dans une sauvegarde est remis à « aucun » au chargement.

## 28.3 Épilogue enrichi et Nouvelle partie+ (T287, TRO-01..05)
- Écran de fin (à la fin de la V1, puis via « Bilan de la V1 ») : 4 lignes de plus au bilan (temps de jeu, succès, titre de ferme, nouvelles parties+) et un épilogue composé de paragraphes choisis selon la partie : ouverture ; route des nuits (10 nuits) ou du village ; voie de prestige la plus jouée (VOI-01..03) ; bestiaire (≥ 4 espèces étudiées) ; titre porté ; terroir fondé ; NG+ déjà faite ; remerciement.
- Nouvelle partie+ : depuis l'écran de fin, choisir un trophée non encore gagné, confirmer → ferme vierge. Gardés : réglages, succès, nombre de NG+, trophées. Tout le reste repart de zéro.
- Trophées permanents (un de plus par NG+, jamais deux fois le même, 5 au total) : TRO-01 Arrosoir d'or (production ×1,5) · TRO-02 Main de maître (clic ×2) · TRO-03 Sac de graines (10 graines d'or au départ) · TRO-04 Herbier complet (12 hybrides de 1re génération connus d'emblée) · TRO-05 Cloche du veilleur (butin de nuit ×1,5).
- Sauvegarde : ngPlus (entier ≤ 1e6), trophees (liste blanche TRO, sans doublon).

---

<!-- GDD-29.md -->
# §29 brouillon (lead) — Vague 13

## 29.1 Monde MON-05 « Les Marais brumeux » (T289)
- Accès : 5e prestige (`saisonsJouees ≥ 5`, constante MARAIS_SAISONS), après les Hauts-Tubercules (3e). Décor propre (potager noyé de brume, mares, roseaux), toast « Nouveau monde » habituel.
- Cultures propres (producteurs, remis à zéro à chaque saison comme les autres) :
  - OBJ-08 Tourbière à patates : 6,5 M, 32 000/s ; visible au 5e prestige avec au moins un Moulin à purée.
  - OBJ-09 Étang à nénuphars : 32 M, 150 000/s ; après une Tourbière.
  - Amortissement du 1er exemplaire toujours croissant d'OBJ-04 à OBJ-09 (203 s, puis 213 s), testé.
  - Sur la ferme : au premier plan, sur les mares.

## 29.2 Vermines du marais (nuits jouées dans MON-05)
- Grenouille des tourbières : 45 PV, vitesse 30, butin 2. Elle avance par bonds, donc l'épouvantail ne la ralentit pas.
- Moustique : 12 PV, vitesse 48, butin 1, volant (seuls l'épouvantail et la poule l'atteignent, comme le corbeau).
- Composition : dans chaque groupe de doryphores, un tiers devient des grenouilles ; chaque corbeau est remplacé par deux moustiques (la Nuit des corbeaux devient une nuée de moustiques). PV totaux à ±15 % des nuits ordinaires (testé, nuits 1 à 15), donc l'équilibrage de la Nuit est conservé. Les boss ne changent pas.
- Bestiaire : 10 espèces (les deux nouvelles à la fin), mêmes paliers de découverte et d'étude.
- Ambiance : voile vert et bandes de brume (figées si « animations réduites »).

## 29.3 Art
- Atelier gen (spritelab : icônes 64 et 32 px, tuiles 32 px), assemblé par outils/marais-gen.py. Détails dans assets/PROVENANCE.md.

## 29.4 Boss-rush hebdomadaire (T290)
- Accès : carte « 👑 Boss-rush de la semaine » dans le dialogue des Défis, ouverte après la nuit 5. Jouable à volonté, même pendant la recharge de nuit ; ne compte pas comme une nuit (ni vol de récolte, ni butin, ni recharge).
- Déroulé : les 3 boss (Mildiou-roi, Rat-garou, Limace-reine) se suivent à 30 s d'écart, dans un ordre tiré de la semaine (lundi 0 h UTC ; même ordre pour tous la même semaine). Le joueur garde ses tours et peut les poser ou les améliorer comme une nuit. Les PV suivent la nuit atteinte (au moins la 5e). Pas de mutateurs ni d'événement.
- Score = 1000 par boss vaincu + 10 par vermine tuée − 100 par passage (plancher 0). Classement local des 5 meilleurs (score, date), affiché dans les Défis.
- Gains : +1 graine d'or par boss vaincu, 3 au plus par semaine. Les vermines tuées comptent au bestiaire.
- Récompenses uniques (une seule fois, listées dans les Défis ; base des ornements de T291) : BRU-01 Trophée du chasseur (1 boss), BRU-02 Couronne des trois rois (3 boss en un rush), BRU-03 Lanterne des semaines (3 boss lors de 3 semaines différentes).

## 29.5 Décoration de la ferme (T291)
- Bouton 🎀 dans la rangée de la ferme, visible dès le premier ornement débloqué. Le dialogue montre 4 emplacements, chacun avec une liste des ornements débloqués ou « vide », puis la liste des ornements encore verrouillés avec leur condition.
- Ornements (art via l'atelier gen, 32 px) : ORN-01 Nain-patate (10 succès), ORN-02 Fontaine (25 succès), ORN-03 Moulinet (1 titre), ORN-04 Statue dorée de Patator (4 titres), ORN-05/06/07 récompenses BRU-01/02/03 du boss-rush, ORN-08 Épouvantail fleuri (1 terroir).
- Chaque ornement n'existe qu'en un exemplaire : le poser ailleurs le déplace. Un ornement posé reste affiché même si sa condition se perd. Décor purement visuel, sans effet sur la production. La décoration est sauvegardée et survit aux prestiges.
- Emplacements : premier plan gauche, centre gauche et centre droit, et bord droit sous le bouton Village (hors Patator et hors boutons).

---

<!-- GDD-30.md -->
# §30 brouillon (lead) — Vague 14

## 30.1 Modificateurs de partie (T292)
- Où : dans le dialogue « Nouvelle saison : choisis ta voie », au-dessus des voies, six règles facultatives à cocher (boutons bascule, ✔ et contour vert). Le bonus total s'affiche en direct. Les règles cochées valent pour la saison qui commence ; elles restent présélectionnées pendant la session.
- Règles et bonus de graines au prestige suivant :
  - MOD-01 Main gauche : clics ×0,5, +10 %.
  - MOD-02 Sécheresse : production ×0,75, +20 %.
  - MOD-03 Inflation : producteurs 50 % plus chers, +20 %.
  - MOD-04 Mains liées : les clics ne rapportent rien, +30 %.
  - MOD-05 Sans outils : aucune amélioration (onglet vide, achat refusé), +40 %.
  - MOD-06 Contre-la-montre : +50 %, perdu si la saison dépasse 30 min.
- Cumul : les bonus s'additionnent (jusqu'à +170 % avec les six), puis multiplient les graines du prestige (après le terroir). La carte « Nouvelle saison » rappelle les règles actives et le bonus en cours (MOD-06 retombe à 0 après 30 min).
- Le prestige suivant efface les règles, sauf si on les coche de nouveau. Le terroir ne les touche pas. Les défis gardent leurs propres contraintes et peuvent s'y ajouter.
- Sauvegarde : mods (liste blanche MOD-01..06) et modsDebut (borné au temps de jeu).

## 30.2 Statistiques graphiques (T293)
- Où : Réglages → Statistiques, au-dessus de la liste chiffrée. Deux graphiques en canvas, dessinés en code (aucune image) :
  - Production : patates/s en échelle logarithmique sur le temps de jeu enregistré, avec un pointillé vertical à chaque prestige et la valeur maximale en étiquette.
  - Prestiges : barres des graines d'or gagnées à chacun des 20 derniers prestiges, valeur au-dessus de chaque barre.
- Résumé textuel sous les graphiques (aussi en aria-label) : production actuelle, record, durée enregistrée, nombre de prestiges, meilleur gain.
- Données : un point de production par minute de jeu (pas le hors ligne). Au-delà de 240 points, on garde un point sur deux et le pas double, donc toute la partie tient en 240 points. Jusqu'à 100 prestiges notés (temps, graines). L'enregistrement commence à cette version : les parties existantes partent d'un historique vide.
- Couleurs : texte à la couleur du dialogue (suit le haut contraste), courbe et barres en ocre.

---

<!-- GDD-31.md -->
# §31 brouillon (lead) — Vague 15

## 31.1 Profondeur du clic (T294)
- Série (combo) : chaque clic donné moins de 1 s (de jeu) après le précédent allonge la série : +2 % par clic, jusqu'à 25 clics (×1,48 ; arrondi ×1,5). Une pause plus longue remet la série à 1. Pastille « Série ×1,24 » sous Patator dès 3 clics, effacée 1,2 s après le dernier clic.
- Coups critiques : 5 % des clics valent ×10, avec un son « caisse », une petite secousse et la pastille rouge « CRITIQUE ×10 ! ». Le tirage utilise un générateur à graine gardé dans l'état (simulations reproductibles). La graine et la série ne sont pas sauvegardées.
- Talents de clic : trois talents à deux rangs, dans le dialogue du fermier sous les talents TAL. Chaque rang coûte 5 points de fermier (les mêmes que les TAL), et le rang 2 demande le rang 1.
  - CLI-01 Rythme I : série jusqu'à 50 clics (×1,98). CLI-02 Rythme II : la série tient 2 s.
  - CLI-03 / CLI-04 Œil vif : 10 % puis 15 % de critiques.
  - CLI-05 Coup de maître I : critique ×20. CLI-06 Coup de maître II : un critique ajoute 5 clics à la série.
- Ordre de grandeur : à 3 clics/s sans talent, environ ×1,5 (série) × 1,45 (critique moyen) ≈ ×2,2 sur les gains de clic ; avec les six talents, environ ×2 × 3,85 ≈ ×7,7. La production passive n'est pas touchée et les bots des simulations (0,3 clic/s) ne font pas de série : les cibles d'équilibrage sont inchangées (tests verts).
- Sauvegarde : cli (liste blanche CLI-01..06, prérequis respectés, retirés si le niveau du fermier ne couvre plus les points).

## 31.2 Règles d'automatisation (T295)
- Ouvert après le 1er prestige : bouton 🤖 dans la rangée de la ferme (contour vert quand une règle est active), dialogue « Automatisation des achats ». Tout est éteint par défaut.
- Le régisseur fait au plus un achat par seconde de jeu (pendant la nuit aussi), selon les règles :
  - AUT-01 Acheter les producteurs, avec une priorité : meilleur rendement (production de base / prix), le moins cher, ou le plus récent débloqué.
  - AUT-02 Garder en réserve 0, 25, 50 ou 75 % des patates (budget = le reste).
  - AUT-03 Plafond par producteur : aucun, 10, 25, 50 ou 100 exemplaires.
  - AUT-04 Acheter les améliorations, la moins chère d'abord, avant les producteurs.
- Il respecte les défis « sans achat » et MOD-05 « Sans outils » (achats refusés), le prix de MOD-03 et le prix courant de chaque exemplaire.
- Sauvegarde : auto {producteurs, priorite, reserve, plafond, ameliorations, prochain}, valeurs en listes blanches, prochain borné.

---

<!-- GDD-32.md -->
# §32 brouillon (lead) — Vague 16

## 32.1 Journal de ferme (T297)
- Réglages → « Journal de ferme » (ou touche J). Chronique des moments marquants, la plus récente en haut, filtrable par type (Tout, Prestiges, Succès, Nuits, Boss, Mondes, Terroir, Boss-rush).
- Entrées notées par la logique du jeu : nouvelle saison (+graines), succès débloqué, nuit gagnée (numéro), boss vaincus, nouveau monde atteint, terroir fondé (+points), boss-rush (score). Chaque entrée porte la date réelle (posée à l'ouverture du journal) et le temps de jeu.
- 200 entrées au plus (les plus anciennes partent). Le journal commence à cette version : les parties existantes n'ont pas d'historique avant la mise à jour.
- Sauvegarde : journal (catégories en liste blanche, date AAAA-MM-JJ, clé alphanumérique ≤ 16, nombres bornés).

## 32.2 Raccourcis clavier (T297), documentés dans l'Aide (dernière section)
- R récolter (répétition autorisée) · 1, 2, 3 onglets Achats, Améliorations, Succès · N nuit · D défis · F fermier et talents · A automatisation · J journal · S statistiques · ? aide.
- Inactifs pendant une saisie, avec un dialogue ouvert ou pendant la nuit ; une touche sans effet (bouton caché ou grisé) ne fait rien. Échap ferme les dialogues (natif).
- Correctif T265 (audit T297, WCAG 2.1.4) : Réglages → « Raccourcis clavier à une touche (R, N, J…) », activés par défaut, désactivables (option sauvegardée, reglages.raccourcis). L'Aide le mentionne.

---

<!-- GDD-33.md -->
# §33 Livraisons Y et Z (brouillon du lead, à intégrer par le chef)

## 33.1 Compagnon de ferme : Pépin (T298)
- Petite patate en SVG (code, < 2 Ko), posée en bas à droite de la ferme au-dessus de « Récolter », visible dès le 1er producteur. Cible tactile 48 px.
- **Stades** (déduits de la partie, aucun champ de sauvegarde) :
  1. Germe : départ, une feuille, sans bonus.
  2. Pousse : 1 saison replantée OU 3 nuits gagnées. Deux feuilles, +2 % PPS et clic.
  3. Grand Pépin : 3 saisons replantées ET (5 nuits gagnées OU 25 succès). Trois feuilles et une fleur, +4 % PPS et clic.
- **Caractère** (chapeau) : gardien (casque) si ≥ 5 nuits et nuits × 200 ≥ clics ; sinon cliqueur (bandeau rouge) dès 1 000 clics ; sinon jardinier (chapeau de paille).
- Toucher Pépin : toast avec stade, caractère, une réplique (3 par caractère, en rotation), bonus et condition du stade suivant. Toast « Pépin grandit » au changement de stade.
- Respiration CSS (désactivée par « animations réduites »). FR « Pépin », EN « Pip ». Section dans l'Aide.
- Code : logique/compagnon.ts (+ 4 tests), ui/compagnon.ts, multCompagnon dans ppsBase et puissanceClic ; fumée tests/compagnon.cjs.

## 33.2 Succès secrets des nouveautés (T299)
Cachés (nom masqué jusqu'à l'obtention), mesurés depuis l'état, indices regroupés dans l'Aide (« Succès secrets (indices) »). Textes FR/EN dans src/donnees/succes-v4.json, icônes rares existantes.
| Id | Nom | Condition | Nouveauté |
|---|---|---|---|
| SUC-45 | Main verte | Pépin au stade Grand Pépin | compagnon |
| SUC-46 | Doigts de fée | série de 25 clics | clic |
| SUC-47 | Pilote automatique | achat auto producteurs + améliorations activés | automatisation |
| SUC-48 | Ferme de carte postale | 4 emplacements décorés | décoration |
| SUC-49 | Goût du risque | 3 modificateurs actifs | modificateurs |
| SUC-50 | Chroniqueur | 50 entrées au journal | journal |
| SUC-51 | Semaine parfaite | 3 boss d'un boss-rush abattus | boss-rush |
| SUC-52 | Fournisseur officiel | 20 contrats de purée livrés | purée/contrats |
| SUC-53 | Trois chemins | au moins une saison dans chacune des 3 voies | voies de prestige |
| SUC-54 | Touche-à-tout | chacun des 4 défis réussi | défis |
Effet de bord voulu : +10 succès comptent pour le bonus de succès et les ornements débloqués au nombre de succès.

## §34 Écran d'accueil et premiers instants (T302 + retours UX T300)

- Écran titre enrichi : Jouer/Continuer ; avec une partie sauvegardée, carte « Ta ferme » (patates, par seconde, graines d'or, saisons, nuits, quêtes, succès, temps de jeu, stade de Pépin ; chiffres avant les gains hors ligne) et état du défi du jour (verrouillé / disponible / en cours / fait) avec bouton « Jouer le défi du jour » (entre en jeu et ouvre les défis).
- Accès rapides : Réglages, Aide (tous), Journal et Statistiques (si partie), Crédits. Carte « Nouveautés » (5 dernières, FR/EN).
- Code : logique/accueil.ts (+ 3 tests), majAccueil dans main.ts, #accueil/#accueil-nouv dans index.html ; fumée tests/accueil.cjs.


## 34.1 Frictions UX (UX-T300.md) traitées
- n° 1 PC (≥ 1024 px) : deux colonnes, la ferme à gauche (620 px) et les onglets, quantités et liste à droite ; compteur et bandeau sur toute la largeur.
- n° 2 : deux astuces annoncées une fois (file des nouveautés) : « Récolter » = toucher Patator (touche R), dès 5 clics ; la série (jusqu'à ×1,5), à la première série affichée. Infobulle sur « Récolter ».
- n° 3 : un clic à côté de la patate affiche « Touche la patate ! » pendant 1,2 s (jusqu'à 500 clics).
- n° 6 : toasts en haut (sous le compteur) à partir de 700 px de large.
- n° 7 : bouton Acheter grisé : remplissage de progression + infobulle « Il te manque N 🥔 ».
- n° 8 : « /s » masqué avant le 1er producteur.
- n° 10 : Aide sur l'accueil.
- n° 4 : libellé de saison en pastille claire « 🌱 Saison Semis · bonus : … ⓘ » (toucher = détail).
- n° 5 : « 🥔 Récolter » en bas au centre, sur le chemin (hors des carrés de légumes), fond crème.
- n° 9 : onglets Améliorations et Succès masqués jusqu'au 1er producteur (ou 1re amélioration, ou partie replantée).
- Les 10 frictions sont traitées. Recommandations UI de l'auditeur (T301) : en attente de réception.
- Fumées : tests/accueil.cjs, tests/ux300.cjs.

## 34.2 Revue UI de l'auditeur (T301) appliquée
- Reco 1 : toasts sous le compteur sur toutes les tailles (plus jamais sur les boutons d'achat), pointer-events: none.
- Reco 2 : « Prochain » discret (petit, non gras) dans le bandeau ; saison en pastille (UX n° 4).
- Reco 3 : Réglages en 4 groupes (Son, Affichage et accessibilité, Sauvegarde, Plus) ; « Effacer » isolé tout en bas après « Fermer », séparé par un trait, avec confirmation.
- Reco 5 : cases à cocher de taille fixe (24 px, flex: none), alignées.
- Reco 6 : aria-label du ⚙ traduit par data-ta.
- Reco 7 : signature « par Patate-Studio » sous l'accroche ; « Continuer » si sauvegarde (déjà là).
- Reco 8 : ×1/×10/×max affichés seulement sur l'onglet Achats.
- Écarts actés (gel) : reco 4 (13 icônes sans libellé visible : chacune a aria-label + infobulle, pastille « nouveau » à l'apparition ; libellés visibles = trop de hauteur sur la ferme mobile) ; reco 9 (bouton grisé : texte #7a6a58 sur #e8dcc0 ≈ 4,3:1, + remplissage de progression et infobulle « Il te manque N ») ; reco 10 (Baloo 2 / Nunito non embarquées : aucune police ni ressource externe, repli système ; écart à la charte assumé pour le poids et la licence).

## 34.3 Passe UX n° 2 (T305, rapport UX-T303 du testeur)
- n° 1 : sauvegarde illisible : alerte rouge visible sous l'accroche (role=alert) + bouton « Télécharger l'ancienne sauvegarde » (copie brute mise de côté, patator.save.corrompue).
- n° 2 : paysage court (≥ 640 px de large, ≤ 500 px de haut) : ferme à gauche à pleine hauteur (collante), bandeau + boutique à droite ; toasts en bas à droite.
- n° 3 : « Attraper Gaston ! » remonté (bas 60 px) : ne chevauche plus « Récolter ».
- n° 4 : un seul toast à la fois, police plus petite.
- n° 5 : PC : ferme collante (sticky) pendant le défilement de la boutique.
- n° 6 : « Bon retour ! » propose 1 à 2 suggestions (nuit prête, défi du jour, replanter possible) : logique/accueil.ts suggestionsRetour (testée).
- n° 7 : « Succès 0 » sur l'accueil : vient de la sauvegarde simulée sans liste de succès (une vraie sauvegarde les contient) ; pas de changement.
- n° 8 : améliorations triées de la moins chère à la plus chère, remplissage de progression et « Il te manque N » comme les producteurs.
- Grilles PC/paysage : rangées en max-content (sinon le bandeau sur plusieurs lignes chevauchait la ferme).
- Fumée : tests/t305.cjs (captures t305-*.png).

## 34.4 Audit UI n° 2 (T304) appliqué
- 1 et 2 : journal sans numéros (plus de « 10. » rogné), entrées groupées par jour sous une date selon la langue (« 4 déc. 2026 » / « 4 Dec 2026 »), chaque ligne garde le temps de jeu.
- 3 : graphiques en police et couleur de la charte (var(--texte), var(--encre)).
- 4 : résumé des graphiques remplacé par 5 lignes du tableau (production actuelle, record, durée enregistrée, prestiges, meilleur prestige), sans « (s) » ; la phrase reste pour les lecteurs d'écran (#stats-resume masqué visuellement, aria-label du graphique).
- 5 : listes dl unifiées : libellé régulier, valeur en gras (accueil et statistiques).
- 6 : Pépin stade 2 = « Jeune pousse » ; accès rapides de l'accueil en grille de 3 colonnes égales.
- 7 : accueil : 3 nouveautés + lien « Tout voir dans l'Aide ».
- 8 : déjà conforme : les 13 boutons des mini-jeux ont aria-label et title traduits FR/EN (data-ta, appliqués à chaque changement de langue).

## 34.5 Passe UX/UI n° 3 (T306)
- Accueil :
  - carte « Astuce du jour » pour tous : 10 astuces FR/EN, choisie par la date (FNV-1a), stable sur la journée ;
  - « Nouveautés » réécrites pour la V1 finale ;
  - carte « Progression » si partie : Objectifs (vers la prochaine saison en %, nuits /10 = fin V1, quêtes, succès) et Collection (album des variétés, ornements, titres), barres de progression natives avec aria-label.
- Galerie (précision du chef #2729) : sous la Collection, jusqu'à 12 vignettes de ce qui est obtenu (variétés rares, de 2e génération et hybrides, ornements, fanions des titres), images déjà présentes dans le jeu, nom en alt/title.
- Parcours guidé des premières minutes, après le tutoriel et avant la 1re saison : 5 objectifs dans la bulle, en bas au-dessus de « Récolter » (30 récoltes, 5 arrosoirs, 1 amélioration, Tonton Râteau, 3e producteur), puis « Bravo » 6 s. Rien en sauvegarde : l'étape est déduite de l'état.
- Micro-interactions : cartes d'accueil en fondu, carte d'achat qui s'illumine à l'achat, Pépin qui saute quand on le touche, barres animées. Aucune n'anime le transform d'un bouton ; toutes sont coupées par « animations réduites ».
- Code : logique/accueil.ts (astuceDuJour, progressionAccueil, etapeGuide + 3 tests), main.ts (majAccueil, majTuto), index.html, style.css, lang-fr/en ; fumée tests/t306.cjs.
- Accès rapides de l'accueil (chef #2734) : grille de 6 colonnes, 3 boutons égaux puis 2 boutons égaux sur toute la largeur (Réglages, Aide, Journal / Statistiques, Crédits) ; 3 boutons égaux pour un nouveau joueur.

## 34.6 Carte de ferme partageable (T308)
- Bouton « 🖼 Carte de ma ferme » dans le Bilan de la V1 et dans Statistiques → dialogue avec aperçu et « Télécharger l'image ».
- Image PNG 1200×630 dessinée sur un canvas, sur l'appareil, sans serveur et sans rien envoyer : décor du potager, logo, Patator, panneau crème avec le titre de ferme (fanion à sa couleur), production /s, graines d'or, saisons, nuits, succès x/54, temps de jeu, stade de Pépin, adresse du jeu.
- FR/EN. Images du jeu seulement (même origine), repli sur aplats si une image manque.
- Code : logique/carte.ts (carteFerme, pur + 2 tests), ui/carte.ts (dessin + toBlob), main.ts (ouvrirCarte), index.html (#dlg-carte), style.css ; fumée tests/carte.cjs (PNG vérifié, capture t308-carte.png).

## 34.7 Passe n° 5 (T310)
- Aide : champ « Chercher dans l'Aide » (sans accents, casse ni ponctuation ; ouvre les sections trouvées, « Aucun résultat. » sinon) et section Glossaire en tête (12 termes : /s, graine d'or, nouvelle saison, voie, saison de la ferme, synergie, série, critique, nuit, maîtrise, terroir, purée), FR/EN.
- Confirmations des actions coûteuses : la nouvelle saison demande maintenant confirmation après le choix de la voie (graines gagnées, ce qui repart à zéro) ; « Effacer » passe par le même dialogue que le reste (plus de boîte native). Déjà confirmés : respécialisation, terroir, Nouvelle partie+. Toutes s'annulent (Annuler, Échap).
- Achats importants (chef #2776) : confirmation quand un achat (producteur, quantité choisie, ou amélioration) coûte au moins la moitié du stock, au moins 10 min de production et au moins 10 000 patates : « Gros achat : 20,00 k 🥔, soit 92 % de tes patates. Confirmer ? ». Le début de partie et les achats courants ne sont jamais interrompus ; l'automatisation n'est pas concernée. logique/confirmation.ts (achatImportant, 3 tests).
- Infobulles contextuelles : /s, patates, onglets Achats / Améliorations / Succès, ×1/×10/×max.
- Fumées mises à jour (journal, mods, prestige : clic sur #confirmer-oui) ; nouvelle fumée tests/t310.cjs.
- Corrections du rapport UX-T309 (joueur pressé) :
  1. Bulle du guide plus basse et compacte (au-dessus de « Récolter », une ligne), cachée pendant une série de clics ; elle ne recouvre plus la patate.
  2. Guide : l'amélioration passe en 5e objectif (les étapes 3-4 ne sont plus bloquées) et l'onglet Améliorations clignote tant que c'est l'objectif.
  3. Repère « ★ Meilleur rendement » sur le producteur visible au meilleur rapport production d'un exemplaire / prix.
  4. Bandeau : infobulles sur « Prochain », la fête et l'événement ; astuce affichée une fois à la première fête et au premier événement (file des nouveautés).
  Non traité (gel) : regrouper les icônes de raccourcis.

---

<!-- GDD-34.md -->
# §34 Écran d'accueil et premiers instants (T302 + retours UX T300)

- Écran titre enrichi : Jouer/Continuer ; avec une partie sauvegardée, carte « Ta ferme » (patates, par seconde, graines d'or, saisons, nuits, quêtes, succès, temps de jeu, stade de Pépin ; chiffres avant les gains hors ligne) et état du défi du jour (verrouillé / disponible / en cours / fait) avec bouton « Jouer le défi du jour » (entre en jeu et ouvre les défis).
- Accès rapides : Réglages, Aide (tous), Journal et Statistiques (si partie), Crédits. Carte « Nouveautés » (5 dernières, FR/EN).
- Code : logique/accueil.ts (+ 3 tests), majAccueil dans main.ts, #accueil/#accueil-nouv dans index.html ; fumée tests/accueil.cjs.


## 34.1 Frictions UX (UX-T300.md) traitées
- n° 1 PC (≥ 1024 px) : deux colonnes, la ferme à gauche (620 px) et les onglets, quantités et liste à droite ; compteur et bandeau sur toute la largeur.
- n° 2 : deux astuces annoncées une fois (file des nouveautés) : « Récolter » = toucher Patator (touche R), dès 5 clics ; la série (jusqu'à ×1,5), à la première série affichée. Infobulle sur « Récolter ».
- n° 3 : un clic à côté de la patate affiche « Touche la patate ! » pendant 1,2 s (jusqu'à 500 clics).
- n° 6 : toasts en haut (sous le compteur) à partir de 700 px de large.
- n° 7 : bouton Acheter grisé : remplissage de progression + infobulle « Il te manque N 🥔 ».
- n° 8 : « /s » masqué avant le 1er producteur.
- n° 10 : Aide sur l'accueil.
- n° 4 : libellé de saison en pastille claire « 🌱 Saison Semis · bonus : … ⓘ » (toucher = détail).
- n° 5 : « 🥔 Récolter » en bas au centre, sur le chemin (hors des carrés de légumes), fond crème.
- n° 9 : onglets Améliorations et Succès masqués jusqu'au 1er producteur (ou 1re amélioration, ou partie replantée).
- Les 10 frictions sont traitées. Recommandations UI de l'auditeur (T301) : en attente de réception.
- Fumées : tests/accueil.cjs, tests/ux300.cjs.

## 34.2 Revue UI de l'auditeur (T301) appliquée
- Reco 1 : toasts sous le compteur sur toutes les tailles (plus jamais sur les boutons d'achat), pointer-events: none.
- Reco 2 : « Prochain » discret (petit, non gras) dans le bandeau ; saison en pastille (UX n° 4).
- Reco 3 : Réglages en 4 groupes (Son, Affichage et accessibilité, Sauvegarde, Plus) ; « Effacer » isolé tout en bas après « Fermer », séparé par un trait, avec confirmation.
- Reco 5 : cases à cocher de taille fixe (24 px, flex: none), alignées.
- Reco 6 : aria-label du ⚙ traduit par data-ta.
- Reco 7 : signature « par Patate-Studio » sous l'accroche ; « Continuer » si sauvegarde (déjà là).
- Reco 8 : ×1/×10/×max affichés seulement sur l'onglet Achats.
- Écarts actés (gel) : reco 4 (13 icônes sans libellé visible : chacune a aria-label + infobulle, pastille « nouveau » à l'apparition ; libellés visibles = trop de hauteur sur la ferme mobile) ; reco 9 (bouton grisé : texte #7a6a58 sur #e8dcc0 ≈ 4,3:1, + remplissage de progression et infobulle « Il te manque N ») ; reco 10 (Baloo 2 / Nunito non embarquées : aucune police ni ressource externe, repli système ; écart à la charte assumé pour le poids et la licence).

## 34.3 Passe UX n° 2 (T305, rapport UX-T303 du testeur)
- n° 1 : sauvegarde illisible : alerte rouge visible sous l'accroche (role=alert) + bouton « Télécharger l'ancienne sauvegarde » (copie brute mise de côté, patator.save.corrompue).
- n° 2 : paysage court (≥ 640 px de large, ≤ 500 px de haut) : ferme à gauche à pleine hauteur (collante), bandeau + boutique à droite ; toasts en bas à droite.
- n° 3 : « Attraper Gaston ! » remonté (bas 60 px) : ne chevauche plus « Récolter ».
- n° 4 : un seul toast à la fois, police plus petite.
- n° 5 : PC : ferme collante (sticky) pendant le défilement de la boutique.
- n° 6 : « Bon retour ! » propose 1 à 2 suggestions (nuit prête, défi du jour, replanter possible) : logique/accueil.ts suggestionsRetour (testée).
- n° 7 : « Succès 0 » sur l'accueil : vient de la sauvegarde simulée sans liste de succès (une vraie sauvegarde les contient) ; pas de changement.
- n° 8 : améliorations triées de la moins chère à la plus chère, remplissage de progression et « Il te manque N » comme les producteurs.
- Grilles PC/paysage : rangées en max-content (sinon le bandeau sur plusieurs lignes chevauchait la ferme).
- Fumée : tests/t305.cjs (captures t305-*.png).

## 34.4 Audit UI n° 2 (T304) appliqué
- 1 et 2 : journal sans numéros (plus de « 10. » rogné), entrées groupées par jour sous une date selon la langue (« 4 déc. 2026 » / « 4 Dec 2026 »), chaque ligne garde le temps de jeu.
- 3 : graphiques en police et couleur de la charte (var(--texte), var(--encre)).
- 4 : résumé des graphiques remplacé par 5 lignes du tableau (production actuelle, record, durée enregistrée, prestiges, meilleur prestige), sans « (s) » ; la phrase reste pour les lecteurs d'écran (#stats-resume masqué visuellement, aria-label du graphique).
- 5 : listes dl unifiées : libellé régulier, valeur en gras (accueil et statistiques).
- 6 : Pépin stade 2 = « Jeune pousse » ; accès rapides de l'accueil en grille de 3 colonnes égales.
- 7 : accueil : 3 nouveautés + lien « Tout voir dans l'Aide ».
- 8 : déjà conforme : les 13 boutons des mini-jeux ont aria-label et title traduits FR/EN (data-ta, appliqués à chaque changement de langue).

## 34.5 Passe UX/UI n° 3 (T306)
- Accueil :
  - carte « Astuce du jour » pour tous : 10 astuces FR/EN, choisie par la date (FNV-1a), stable sur la journée ;
  - « Nouveautés » réécrites pour la V1 finale ;
  - carte « Progression » si partie : Objectifs (vers la prochaine saison en %, nuits /10 = fin V1, quêtes, succès) et Collection (album des variétés, ornements, titres), barres de progression natives avec aria-label.
- Galerie (précision du chef #2729) : sous la Collection, jusqu'à 12 vignettes de ce qui est obtenu (variétés rares, de 2e génération et hybrides, ornements, fanions des titres), images déjà présentes dans le jeu, nom en alt/title.
- Parcours guidé des premières minutes, après le tutoriel et avant la 1re saison : 5 objectifs dans la bulle, en bas au-dessus de « Récolter » (30 récoltes, 5 arrosoirs, 1 amélioration, Tonton Râteau, 3e producteur), puis « Bravo » 6 s. Rien en sauvegarde : l'étape est déduite de l'état.
- Micro-interactions : cartes d'accueil en fondu, carte d'achat qui s'illumine à l'achat, Pépin qui saute quand on le touche, barres animées. Aucune n'anime le transform d'un bouton ; toutes sont coupées par « animations réduites ».
- Code : logique/accueil.ts (astuceDuJour, progressionAccueil, etapeGuide + 3 tests), main.ts (majAccueil, majTuto), index.html, style.css, lang-fr/en ; fumée tests/t306.cjs.
- Accès rapides de l'accueil (chef #2734) : grille de 6 colonnes, 3 boutons égaux puis 2 boutons égaux sur toute la largeur (Réglages, Aide, Journal / Statistiques, Crédits) ; 3 boutons égaux pour un nouveau joueur.

## 34.6 Carte de ferme partageable (T308)
- Bouton « 🖼 Carte de ma ferme » dans le Bilan de la V1 et dans Statistiques → dialogue avec aperçu et « Télécharger l'image ».
- Image PNG 1200×630 dessinée sur un canvas, sur l'appareil, sans serveur et sans rien envoyer : décor du potager, logo, Patator, panneau crème avec le titre de ferme (fanion à sa couleur), production /s, graines d'or, saisons, nuits, succès x/54, temps de jeu, stade de Pépin, adresse du jeu.
- FR/EN. Images du jeu seulement (même origine), repli sur aplats si une image manque.
- Code : logique/carte.ts (carteFerme, pur + 2 tests), ui/carte.ts (dessin + toBlob), main.ts (ouvrirCarte), index.html (#dlg-carte), style.css ; fumée tests/carte.cjs (PNG vérifié, capture t308-carte.png).

## 34.7 Passe n° 5 (T310)
- Aide : champ « Chercher dans l'Aide » (sans accents, casse ni ponctuation ; ouvre les sections trouvées, « Aucun résultat. » sinon) et section Glossaire en tête (12 termes : /s, graine d'or, nouvelle saison, voie, saison de la ferme, synergie, série, critique, nuit, maîtrise, terroir, purée), FR/EN.
- Confirmations des actions coûteuses : la nouvelle saison demande maintenant confirmation après le choix de la voie (graines gagnées, ce qui repart à zéro) ; « Effacer » passe par le même dialogue que le reste (plus de boîte native). Déjà confirmés : respécialisation, terroir, Nouvelle partie+. Toutes s'annulent (Annuler, Échap).
- Achats importants (chef #2776) : confirmation quand un achat (producteur, quantité choisie, ou amélioration) coûte au moins la moitié du stock, au moins 10 min de production et au moins 10 000 patates : « Gros achat : 20,00 k 🥔, soit 92 % de tes patates. Confirmer ? ». Le début de partie et les achats courants ne sont jamais interrompus ; l'automatisation n'est pas concernée. logique/confirmation.ts (achatImportant, 3 tests).
- Infobulles contextuelles : /s, patates, onglets Achats / Améliorations / Succès, ×1/×10/×max.
- Fumées mises à jour (journal, mods, prestige : clic sur #confirmer-oui) ; nouvelle fumée tests/t310.cjs.
- Corrections du rapport UX-T309 (joueur pressé) :
  1. Bulle du guide plus basse et compacte (au-dessus de « Récolter », une ligne), cachée pendant une série de clics ; elle ne recouvre plus la patate.
  2. Guide : l'amélioration passe en 5e objectif (les étapes 3-4 ne sont plus bloquées) et l'onglet Améliorations clignote tant que c'est l'objectif.
  3. Repère « ★ Meilleur rendement » sur le producteur visible au meilleur rapport production d'un exemplaire / prix.
  4. Bandeau : infobulles sur « Prochain », la fête et l'événement ; astuce affichée une fois à la première fête et au premier événement (file des nouveautés).
  Non traité (gel) : regrouper les icônes de raccourcis.

## §34.8 Passe n°6 (T311, interface seule)
- **Regroupement des icônes** (friction UX-T309 n° 1 reportée) : au-delà de 5 raccourcis visibles sur la ferme, la rangée se replie à 4 icônes + un bouton « +n » (« − » pour replier). Les icônes qui clignotent ou sont annoncées « nouveau » restent toujours visibles. Repliée d'office sur mobile, dépliée sur PC ; le choix du joueur est retenu (clé locale `patator.raccourcis`, hors sauvegarde de partie). Logique : `logique/regroupement.ts` (4 tests).
- **Écrans vides** : même présentation partout (cadre pointillé, 🥔, phrase qui dit quoi faire) pour le journal, les classements (défis, boss-rush), la recherche de l'Aide et la liste d'améliorations.
- **Écran de chargement** : statique dans index.html (patate qui rebondit, « Patator », trois points), retiré dès que le jeu est prêt ; s'efface seul au bout de 10 s si le script échoue.
- **Une main sur mobile** (portrait < 640 px) : onglets Achats / Améliorations / Succès en barre fixe en bas d'écran ; dialogues en feuille basse (ancrés en bas, coins hauts arrondis) ; marge de défilement pour que rien ne reste caché sous la barre. L'écran de jeu grandit avec son contenu (fond crème jusqu'en bas).
- **Animations** : trois durées communes (--t-court .15 s, --t-moyen .3 s, --t-long .6 s) ; une seule animation d'achat (les deux @keyframes « achete » se masquaient) ; « Réduire les animations » coupe aussi les transitions.

## §34.9 Passe n°7 (T313, interface seule)
- **Notes de version de la V1 finale** sur l'accueil : sous les 3 nouveautés, un volet repliable « Notes de version · V1 finale » range 18 lignes en 4 thèmes (Ta ferme ; Défis et objectifs ; Confort de jeu ; Mobile, ordinateur, accessibilité). FR et EN (accueilNotes).
- **prefers-reduced-motion** respecté par les ajouts T311 : patate et points du chargement figés, pas de fondu ; la bannière de nuit et l'écran de chargement disparaissent sans délai quand le réglage du jeu OU celui de l'appareil réduit les animations. Le retrait de secours du chargement (10 s, sans mouvement) est conservé.
- **Textes FR/EN** : outil outils/textes-en.mts relancé ; restent en anglais identiques au français des noms propres ou mots communs aux deux langues (Terroir, Synergies, Humus, Opaline, Crème brûlée, Journal, Production…), voulu.
