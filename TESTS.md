# TESTS — Patator (2026-12-04)
OK : vitest 18/18 ; fumée en ligne (chargement, clic, achat OBJ-01, sauvegarde après rechargement, mobile 390×844 sans débord, 0 erreur console) ; 0 script/style inline dans index.html.
Simulation §5 (src/logique/simulation.test.ts, sans améliorations, achat glouton, 1 et 3 clics/s) — 1er achat / OBJ-02 / OBJ-03 / OBJ-04 (s) :
- 3 c/s : 5 / 182 / 1042 / 2958 ; 1 c/s : 15 / 377 / 1373 / 3377. Cible : 10 / – / 240 / 1200.
- KO : OBJ-03 ×4 trop tard, OBJ-04 ×2,5 ; « tout acheté ~45 min » non atteint en 60 min (OBJ-04 ≥10 jamais).
- Non modélisé : améliorations UPG, succès, Gaston, saisons.
À faire : PC large, recette 16 h.
Simulation avec UPG (tests/courbe-lead.test.ts, relancée par le testeur, résultats identiques), 3 c/s, sans Gaston : 5 / 196 / 593 / 1150 s ; avec Gaston : 5 / 141 / 337 / 581 s ; 1 c/s sans Gaston : 15 / 396 / 1010 / 1960.
Verdict : OBJ-04 OK sans Gaston à 3 c/s (±30 %) ; OBJ-03 KO (593 s vs 240 s) ; à 1 c/s OBJ-04 KO (1960 s). OBJ-01 trop tôt (5 s vs 10 s). Avec Gaston, OBJ-04 trop tôt (581 s).
## Relance après prod ×3 (vitest 22/22, fumée en ligne OK, 0 inline)
Sans UPG, 3 c/s : 5 / 128 / 491 / 1149 s ; 1 c/s : 15 / 217 / 595 / 1270 (tout acheté à ~29 min, cible 45).
Avec UPG sans Gaston : 3 c/s 5 / 138 / 364 / 644 ; 1 c/s 15 / 233 / 514 / 977. Avec Gaston : OBJ-04 à 313 s (3 c/s), 357 s (1 c/s).
Verdict : OBJ-03 OK sans UPG à 3 c/s ; ~+50 % avec UPG (limite). OBJ-04 trop tôt avec UPG (644 s vs 1200). Tout acheté trop tôt (29 min vs 45).
## Relance OBJ-03 600 / OBJ-04 20 000 (vitest 22/22, fumée OK)
Sans UPG 3 c/s : 5/128/367/1168 ; 1 c/s : 15/217/475/1279 (tout acheté 33-35 min).
UPG sans Gaston 3 c/s : 5/138/339/745 ; 1 c/s : 15/233/458/1057. Gaston : OBJ-04 340-364 s.
Verdict : OBJ-04 OK sauf UPG à 3 c/s (745, −38 %) ; OBJ-03 +40-50 % partout (hors ±30 %), proche.
## Version peaufinage (tests/pc.cjs, pc2.cjs)
PC 1920×1080, 1366×768, tablette 768×1024 : pas de débord horizontal ni vertical, 0 erreur console, 20 clics → 20 patates (l'affichage est rafraîchi par tick). Mobile 390×844 + vitest 22/22 + 0 inline : OK.
## Recette V1 (T213) — tests/recette.cjs, recette2.cjs, pc.cjs, fumee.cjs
OK : MEC-01 clic ; 02 prod ; 03 ×1/×10/×max + grisé si fonds insuffisants ; 04 améliorations ; 05 succès ; 06 sauvegarde (écrite, relue, export, import valide/invalide) ; 07 hors ligne (1 h → 16,2 k = 50 % × PPS 9 ×3 ✓) ; 08 Gaston (apparaît, Entrée au clavier → Festin ×7) ; langue EN ; 0 erreur console ; aucune ressource externe ; 0 inline ; PC large/tablette/mobile sans débord.
KO : boutons ×1/×10/×max de 36 px de haut (règle UI GDD §9 : ≥ 44 px) — mineur.
Hors périmètre V1 : prestige (MEC-10) et mini-jeux (MEC-11) absents du jeu (V2 au GDD) ; seul mini-jeu V1 = Gaston.
Note : la sauvegarde ne s'écrit qu'à 10 s/pagehide (pas de perte au rechargement).
## Recette prestige + Usine (T210) — tests/recette-prestige.cjs, clic-graines.cjs : 13/13 OK
Carte invisible < 500 k ; 600 k → 0 graine, rien perdu ; confirmation annulée sans effet ; 4,2 M → 2 graines, remise à zéro (patates, ouvriers), succès gardés ; clic ×1,1 avec 2 graines (valeur 10,999 affichée « 10 » : troncature d'affichage, cosmétique) ; export/import et rechargement gardent graines et saisons ; Usine ×10 et ×max ; sauvegarde aberrante tolérée ; 0 erreur console. vitest 28/28.
## Recette mini-jeu MJ-01 (T212) — tests/recette-mj.cjs : 12/12 OK (vitest 34/34)
Masqué sans arrosoir ; Échap bloqué ; 0 frappe → ×1 ; tap tactile en rythme → 20/20 ×2 ; recharge (bouton masqué, revient) ; bandeau ; persistance au rechargement ; spam espace → ×1,25 seulement ; 0 erreur console.
Remarque design : un score 0 consomme quand même les 3 min de recharge. Non testé : latence du son (headless).
T214 : hauteur 44 OK ; reste ×1 large de 42 px (< 44), mineur. vitest 34/34.
## Plan de recette V2 (consigne #1699) — à jouer à chaque livraison
Non-régression : vitest, fumee.cjs, recette.cjs, recette-prestige.cjs, recette-mj.cjs, pc.cjs (tous OK au 2026-12-04 matin).
À écrire à la livraison : tours (placement/coût payé par la ferme, vagues, boss Mildiou-roi, défaite = part de récolte sans perte de progression), 2 mini-jeux (score, bonus, recharge, clavier/tactile, Échap), sauvegarde v1 → nouvelle version (migration), mobile 390×844 et PC, 0 erreur console, 0 inline/ressource externe.
## Recette V2 Nuit (livraison #1740) — vitest 54/54 (nuit-recette.test.ts), tests/recette-nuit.cjs 10/10, nuit.cjs OK
Régression V1 : fumée, recette, prestige, mini-jeu OK. Nuit : taupe seulement au piège ; corbeau seulement épouvantail/poule ; achat/vente/amélioration (bourse ≥ 0, niveau ≤ 3, indices invalides refusés) ; abandon avant lancement sans pénalité ; défaite douce ; tours gardées au rechargement ; canvas dans 390 px ; 0 erreur console.
Écart doc : le message du lead dit « 3 % par vermine, plafonné à 30 % » ; le code (finirNuit) et le GDD §21.1 font 20 % de la récolte de la nuit.
Équilibrage indicatif (4 poules + 2 arroseurs, PPS = 10·n²) : victoire nuit 1, défaite dès la nuit 2 (1 fuite), nette dès la nuit 4 : défense fixe insuffisante, il faut améliorer/ajouter des tours (à jauger avec un joueur).
Mise à jour Nuit (#1745) : vitest 55/55, fumée/recette/prestige/mj/nuit sans KO ; règle 20 % alignée.
## Simulation équilibrage Nuit (T215/T220) — src/logique/nuit-recette.test.ts
8 emplacements remplis (arroseur, poule, épouvantail, poule, arroseur, piège, poule, arroseur), toutes les améliorations payées, nuit n avec PPS 5/30/100/400/1500/5000/20000 :
- budget 8 min de PPS : victoire nuit 1 seulement ; fuites 1, 2, 7, 21, 22, 78 ensuite. Budget 15 min de PPS : fuites 1, 2, 3, 10, 5, 49.
KO équilibrage : même avec 8 tours améliorées, défaite dès la nuit 2 ; les coûts de tours suivent le PPS (secondesPPS) alors que les PV ne montent que de ×1,15/nuit — la défense n'est jamais « rentable ». La défaite reste douce (20 %). Pistes : baisser degats/PV de nuit 2-5, ou relever la cadence/dégâts des tours, ou compter la victoire sur « fuites ≤ 2 ».
## Recette MJ-02/MJ-03 (T217) — tests/recette-champ.cjs 17/17 OK, vitest 66/66, régression V1+Nuit sans KO
Éclair : 12 cases de 72 px, Échap bloqué, score 17 → +866 patates (60 s de PPS × 0,85), score 0 → 0 gain sans perte, recharge. Mildiou : 16 cases, score 38 → clic ×2 pendant 120 s, recharge, persistance au rechargement. Glisser souris sans erreur. Non testé : glisser au doigt réel (tap Playwright seulement), son.
## T224 écran titre/effets : vitest 66/66, régression V1+Nuit+MJ sans KO ; tests/titre.cjs : animations de l'écran titre actives (1) en mode normal, 0 en mouvement réduit ; focus clavier visible (contour 3 px) sur Jouer/Réglages/Crédits ; Entrée lance le jeu ; 0 erreur console. Non vérifié : éclats de clic (sélecteur CSS inconnu).

## T219 RPG (recette)
OK : bouton Niv. N + ★, 3 talents, points dépensés (boutons désactivés si plus de points), 0 erreur console, vitest 77/77, 0 inline, fumee/recette/prestige/mj/nuit/champ OK.
KO : PC 1366x768 débord vertical (vdebord=true), non présent avant T219.

Recette RPG (tests/recette-rpg.cjs) : 7/7 OK (niv 0, talents au rechargement, XP+talents conservés après saison, sauvegarde aberrante). Nuit : simulation vitest maintenant VICTOIRE nuits 1-4 (8 tours), défaite dès nuit 5 → équilibrage amélioré (V1 acceptable ?).

## T226 Nuit rééquilibrée : régression OK (77 vitest, 7 scripts, 0 inline), pc 1366x768 vdebord corrigé. Simulation joueur glouton 8 tours : victoire nuits 1-4, défaite 5+ ; le lead mesure jusqu a 9 avec tours gardées (modèle différent).

T226 annonces Nouveau : tests/recette-nouveau.cjs 7/7 OK (5 annonces, 8 s, halo, sauvegarde). Non testé : rangée Emplacements 1-8 au clavier, aria EN.

T226 EN/a11y/clavier : tests/recette-en-a11y.cjs (voir résultats ci-dessus), simulation Nuit inchangée côté testeur.

MJ-04 Croisement (T227) : tests/recette-croisement.cjs 13/13 OK (déblocage, 6 bases, essai 300 s, recharge/persistance, prestige, aberrant), vitest 82/82, régression OK. KO mineur : écart 2,8 s au lieu de 8 s entre annonces Planter et Récolte éclair (tâche lead).

MJ-04 Croisement (T227) : tests/recette-croisement.cjs 13/13 OK, vitest 82/82, régression OK. KO mineur : écart 2,8 s au lieu de 8 s entre annonces Planter et Récolte éclair (tâche lead).

MJ-04 Croisement (T227) : tests/recette-croisement.cjs 13/13 OK, vitest 82/82, régression OK. KO mineur : écart 2,8 s au lieu de 8 s entre annonces Planter et Récolte éclair (tâche lead).

Icônes mini-jeux (#1845/#1851) : tests/recette-icones.cjs 14/14 OK (44x44, aria-label, image chargée, focus, mobile+PC), régression complète OK, vitest 82/82. Netteté du rendu non évaluée (pas de capture).

T231 corrigé : annonces espacées de 8 s, recette-nouveau 7/7 OK.

## T241 Playtests chiffrés (src/logique/profils.test.ts, 2 h, sans prestige/mini-jeux, achat glouton)
PPS à 10/30/60/110 min : débutant 398/14600/25982/28517 ; moyen 1659/5177/17781/25732 ; expert 719/2510/12876/22947. 1er OBJ-05 : 16/23/38 min.
Constats : (1) PPS plafonne vers 60-70 min (~25-30 k) pour tous : plus rien à acheter sans prestige ; (2) le débutant patient dépasse l expert (le bot acheteur fréquent gaspille sur les petits paliers) : l habileté ne paie pas dans l économie nue ; (3) baisse de PPS après 70 min (à expliquer : effet temporaire ?). À rejouer à chaque livraison.

## MJ-05 Marché (tests/recette-marche.cjs) : 12/12 OK (masqué sans OBJ-02, 44x44, 5 lots, parfait=100% → +3338 patates à PPS≈18,5 = 180 s de PPS, précision 0% → +0, recharge 240 s gardée au rechargement, fermer après 2 lots encaisse, 0 erreur).
Chiffré : gain max = 180 s de PPS (Éclair max = 180 s aussi) mais recharge 240 s vs 180 s → rendement 0,75 vs 1,0 ; et il faut compter 8-40 patates en 2 s pour approcher 100 % : le Marché est moins rentable que l Éclair, acceptable pour un mini-jeu de variété (à relever si on veut qu il soit joué).

## T232 Nuit étendue (10 vagues, boss nuit 5) : régression OK (96 vitest, 12 scripts, 0 inline, pas de débord). Playtest nuit 5 : sim glouton 8 tours PPS1500 = défaite 5 fuites ; fumee boss.cjs (défense sauvegardée) = 13 fuites, défaite, nuits=4 inchangé, 0 erreur. Nuits 1-4 gagnées en sim ; nuit 5 (boss) perdue avec 5 à 13 fuites selon la défense. Durée ~3 min (script).

## T247 contrôle contenu-v3 : node tests/controle-contenu.cjs (code sortie !=0 si KO) : 31 contrôles (ids uniques/format, FR+EN présents, longueurs, EN traduit, quêtes→PNJ/mesure/cible/récompenses plausibles, équipements obtenables, images présentes 33/33). 1 KO : succès SUC-20..26 utilisent des mesures non connues du moteur (equipementsDebloques, quetesRendues, bossTues, varietesRares, prestige) : à implémenter côté jeu.
## T233 Village : régression OK (107 vitest, 12 scripts, 0 inline), village.cjs OK (3 PNJ, quête QUE-01 rendue, +patates, bouton doré, 0 erreur). Garde-robe T234 non testée.

## T234 Garde-robe : tests/recette-garde-robe.cjs 13/13 OK (masquée sans pièce, 8 listées/4 verrouillées, cibles ≥44, équiper/remplacer/retirer par emplacement, bonus, sauvegarde par emplacement, rechargement, porte aberrant nettoyé, EN, 0 erreur) ; régression OK (111 vitest). Rendu visuel du héros non évalué (captures garde-robe*.png du lead).

## T236 lot A monde : tests/recette-monde.cjs 13/13 OK (toast Nouveau monde au 1er et 3e prestige, aucun au 2e ni au chargement ni après rechargement ; four/moulin visibles). Le toast arrive ~2,6 s après la saison (file de toasts). T234 calques : capture garde-robe-scene.png : sac à droite, chapeau en haut, alignés.

## T236 complète : tests/recette-album.cjs 9/9 OK (rare si marché 100 %, aucune à 0 %, toast, conservée, album 24 variétés/4 pages/???, 26 succès dont 5 cachés ???). Playtest : 1er prestige (cumul 1 M = Vallée aux Serres) à 19 min (débutant), 15 min (moyen), 22 min (expert) ; 1er OBJ-05 à 15/22/36 min.

T251 vérifiée : controle-contenu 0 KO, régression OK.

## Livraison T237 (musique, réglages, effets, saisons, Four/Moulin) : vitest 129/129, dist sans script/style inline, controle-contenu OK, 15 recettes + fumee + reglages + pc (0 débord) OK. recette-rpg et recette-croisement mis à jour (xpBase 500→2000, recharge croisement 300→180 s : changements voulus, pas des bogues). Playtest chiffré (duree.test.ts, EQUILIBRAGE.md) : fin 15 quêtes à 86/149/100 min (débutant/moyen/expert), 1er prestige 14/5/3 min. Non vérifié en headless : écoute de la musique, volumes réels, rendu des effets pixel.

## Recette ciblée son T237 : tests/recette-son.cjs 7/7 OK (aucun AudioContext avant interaction, créé après « Jouer », volumes effets/musique indépendants, coupures musique et effets mémorisées et conservées au rechargement, 0 erreur). Audio réel non écouté (headless).

## Livraison écran de fin V1 + équilibrage (QUE-06=3, boss 900 PV, PV×1,13) : vitest 132/132, 16 recettes+fumee, fin.cjs (écran ouvert à la nuit 10, non rouvert, finVue sauvegardé, icône de quête), 0 inline, contenu OK, pc OK. Non testé : déclenchement par la 15e quête, bouton Bilan dans Crédits. Durée simulée : voir EQUILIBRAGE.md (dépend de la cadence des nuits : 50 à 164 min pour le moyen ; plancher ≈ 36 min = 12 croisements × 180 s).

## Correctif bandeau de saison (390 px) : tests/bandeau.cjs OK (2 lignes, rognes=[], 0 erreur) ; recette, recette-icones, pc OK.

## Recharge de nuit 8 min : tests/recette-recharge-nuit.cjs 6/6 OK (bouton grisé + « 🌙 m:ss », clic forcé sans effet, conservée au rechargement, actif sans recharge), recette-nuit OK. Durée simulée : voir EQUILIBRAGE.md (bot idéal 40-56 min ; 120 min humain à valider en playtest réel).

## Correctif Bilan V1 : fin.cjs OK (bouton visible dès que la fin est vue, réouverture depuis Crédits, 0 erreur).

## T257 PWA/stats/fichier : tests/recette-pwa.cjs 12/12 OK (manifest, icônes, SW actif, cache, hors ligne rechargé + sauvegarde, 14 statistiques sans NaN, .txt téléchargé, fichier chargé en profil vierge, fichier invalide refusé). Régression complète OK (136 vitest). recette-album adapté : 36 succès dont 15 cachés (succes-v4.json, vague 4). Non testé : installation réelle sur mobile (invite navigateur), mise à jour du SW (ancienne version jusqu'au rechargement, annoncé).

## T257 mise à jour du SW : tests/recette-sw-maj.cjs 8/8 OK (copie locale, VERSION changée : nouveau cache, ancien purgé, sauvegarde intacte, hors ligne OK après mise à jour, 0 erreur). Un contrôle est trivial (« page servie = nouvelle version »).

## T258 (vague 4) — 2026-12-04
OK : vitest 144 ; régression complète (fumee…recette-sw-maj, controle-contenu, pc.cjs, dist sans script/style inline) 0 KO ; evenements.cjs : Nuit 4 · Corbeaux et Nuit 7 · Lune rouge (titre, boss tué, bilan, 0 erreur console) ; recette-album (36 succès) OK.
Non vérifié en headless : rendu pluie/lune rouge, nuits 9 et 12 rejouées, déclenchement individuel des succès SUC-27..36 et des 6 quêtes de fin (couvert par vitest uniquement).

## T261 / T241 — 2026-12-04
Durée (duree.test.ts, bot) : profil moyen, dernière quête de fin (QUE-17) à ~128 min, nuit 12 perdue → cible ~120 min atteinte par simulation (débutant 127, expert 126). Écran Crédits : présent, sans mention pixelfx/OFL ; titre.cjs 0 erreur. Phrase IA FR/EN : lue au code seulement.

## T259 : recette-banniere.cjs 22 OK / 0 KO (bannière nuits 4 et 7, absente nuits 1 et 3, effacée après Lancer, animations réduites : 0 animation CSS, 0 erreur). Non vérifié : aura et couronne du boss, lune pixelisée (visuel, voir captures/banniere-*.png).
T259 bis : sprites rat-garou.png et limace-reine.png présents dans dist et utilisés ; vitest 144, recette-banniere 0 KO, fumée 0 erreur. T245 : plus de manque.
Sprites boss vus (13 h) : planches 128×32, 4 images, rat-garou brun à contour rouge, limace-reine dorée ; distincts, propres, servis en ligne (200). Rendu en jeu : captures de 14 h.
Playtest 30 min, profil moyen (bot profils.test.ts, pas un humain) : PPS 1717 à 10 min, 2838 à 20, 6175 à 30. Jalons : OBJ-01 1 min, OBJ-02 1, OBJ-03 2, OBJ-04 6, prestige 1 M à 15 min ; 12 succès. Aucun blocage. Comparaison à 30 min : débutant 15654, expert 2849 (l'expert est sous le moyen, car il prestige plus tard : à noter). Durée totale ~128 min (T241).
T269/T270 : tests/recette-anciennes-saves.cjs prêt (3 anciennes sauvegardes × 390 et 1366 : 0 KO sur la version actuelle). À rejouer à chaque livraison A/B/C + vitest + equilibrage.test.ts.
T266 recettée : 0 KO (vitest 144, 11 recettes dont anciennes sauvegardes 49 contrôles, pas de débordement PC). Assets complets : suc-01..36, que-01..21, 8 sprites de tours n2/n3. Non vérifié à l'œil : rendu des pictos et animation du Rat-garou en phase 2.
Recette art : écran Succès à 390×844 et 1366×768, 36 succès débloqués affichés avec picto, 0 repli 🏆 (captures/art-succes-mobile.png, -pc.png ; picto net sur la capture mobile). Fichiers présents : suc-01..36, que-01..21, tours n2/n3. Icônes de repli restantes : aucune côté succès ; icônes de quêtes (Village) et tours n2/n3 vérifiées par fichier seulement.
Livraison A recettée : 0 KO. Synergies (SYN-01 active avec 12+11, SYN-02 inactive 0/2), voies VOI-01..03 (rang 1 puis 2 si même voie, sauvé et conservé au rechargement), 390 et 1366, 0 erreur ; vitest 162 ; anciennes sauvegardes OK ; PC sans débordement. Durée sim. (fin 15 quêtes) moyen ~121 min, PPS à 30 min : débutant 21882, moyen 27395, expert 29005 (ordre cohérent). Trois anciennes recettes (rpg, croisement, monde) adaptées au choix de voie (changement voulu).
Livraison B recettée : 41 contrôles OK (tests/recette-livraison-b.cjs, 390 et 1366) : bouton Défis masqué/visible, contraintes sans clic / sans achat respectées, bandeau, rechargement en plein défi, échec (recharge 1 h), réussite (+graines), défi du jour 1 tentative ; vitest 180, régression 0 KO. DÉFAUT DE FAISABILITÉ (tests/defis-faisabilite.test.ts, bot 3 clics/s, sans bonus temporaires) : DEF-02 « sans achat 5 min ×1,5 » plafonne à 55 % dans tous les cas (cible = PPS de base ×1,5 alors que sans achat la PPS ne monte pas : infaisable sans festin/culture/nuit) ; DEF-03 libre ×3 échoue à 61 % (x25) et 38 % (x50) ; DEF-01/04 sans clic réussis à 10-25 objets mais échouent à 50 (88 %, 61 %) car la cible suit la PPS de base. Suggestion : facteur ≤ 1 pour DEF-02 ou compter la PPS réelle. Non vérifié à l'œil : icônes de quêtes (Village), tours n2/n3.
Livraison C recettée : 0 KO. tests/recette-livraison-c.cjs (390 et 1366) : bouton Purée masqué/visible selon la Serre, cours avec tendance lisible (« ×1,24 ↘ · 1 240 🥔 »), Vendre 10 / Tout vendre, contrat conservé au rechargement, Livrer actif/inactif selon le stock, livraison (+1 contrat, +1 graine), expiration (toast + retrait), nouveau contrat (toast). Vitest 186, régression 0 KO (recette-livraison-b adaptée : carte « infini » ajoutée, 6 cartes). Réserves : la Fin par 15 quêtes + 11 contrats n'est pas jouée en navigateur (fin.cjs passe par la nuit 10) ; stock de purée affiché en entier (0 🥣 pendant 3 s à +0,2/s, lisible grâce au « +0,2/s »).
Livraisons D et E recettées : 51 contrôles OK, 0 KO (tests/recette-livraison-de.cjs, 390 et 1366). D : défi infini (bandeau palier, conservé au rechargement, palier suivant, fin = score au classement, 1 graine/3 paliers, recharge 1 h, classement affiché), événements de ferme (bouton bandeau EVT-01..04, taupes chassées d'un toucher). E : 8 maîtrises, 1 par rang, rangs bloqués puis ouverts, conservées au rechargement, Tout redistribuer via la confirmation du jeu (graines 5 → 2). Vitest 190, régression A/B/C 0 KO, PC sans débordement. Faisabilité défis après rééquilibrage : DEF-01/03/04 réussis aux 3 niveaux, DEF-02 99 % (mini-jeu voulu). Durée sim. moyen : fin à ~121 min. Réserve : un palier du défi infini (+1 savoir-faire) n'est pas sauvé tout de suite (sauvegarde périodique, perte possible si fermeture immédiate). EVT-05/06 (Gaston, sac) non testés (pas de bouton).
Livraison F recettée : 0 KO (tests/recette-livraison-f.cjs, 390 et 1366). Aide : 12 sections repliables, FR et EN, sans débordement ; annonces « Nouveau » avec pastilles. Parcours demandé par le chef rejoué en navigateur : 15 quêtes + 10 contrats → pas de fin ; 15 quêtes + 11 contrats → écran de fin ; vieille sauvegarde 15 quêtes sans champ contrats → pas de fin immédiate (nouvelle règle, à savoir) ; vieille sauvegarde nuit 10 → fin inchangée. Régression complète 0 KO (vitest 190, 17 recettes, PWA, son, PC sans débordement). Non testé : annonce « voies » et « maîtrises » individuellement.
Livraisons D, E, F, G recettées, 0 KO : vitest 190 ; recette-livraison-de (51 contrôles : défi infini, événements, maîtrises, respec par confirmation du jeu) et recette-livraison-f (Aide 12 sections FR/EN, annonces, fin par 15 quêtes + 11 contrats) rejouées sur la version en ligne ; fin-contrats (lead), recette-son et fumée 0 KO. G : les parcours qui déclenchent les nouveaux sons (défi lancé/réussi/échoué, palier infini, contrat livré, vente, maîtrise, voie) passent sans erreur console ; rendu audible et musique MUS-03 non testables en headless (à écouter sur appareil réel). Réserve palier infini non sauvé : corrigée par le lead (#2340), non rejouée séparément.

## T277 (2026-12-04 16:40) playtest multi-profils + perf/contrastes
- vitest 190 OK ; duree.test OK : fin simulée débutant 111,6 / moyen 121 / expert 111,5 min (nuits 10/9/9 gagnées, 15 quêtes) ; débutant≈expert = artefact connu du bot.
- Perf émulation mobile CPU×4 : 60 i/s (ferme, clics, nuit), tas 10 Mo, 0 erreur.
- Contrastes (a11y.cjs) : titre, réglages, nuit OK ; ferme : 1 échec « .syn-titre Synergies » 1,00:1 (texte crème rgb(255,246,224), fond non résolu par la mesure : à confirmer à l'écran).
- Fumee, livraison-f, fin-contrats, anciennes-saves OK. Recette H/I : non faite, contenu de H/I introuvable dans dist (build du 16:12).

## Livraison H (T275) : recette-livraison-h.cjs 21/21 OK (2e rangée, base×hybride refusé, VAR-01, essai/recharge, stérile, persistance, sauvegarde aberrante/ancienne, album 5 pages/32, 390 et 1366). Régression OK.

## Livraison I (T276) : saisons SAI-01..04 — recette-livraison-i.cjs : bandeau (bouton) 4 saisons + cycle, 390 et 1366, sans débordement/erreur OK ; toast de détail (Pousse) et Aide « Saisons de la ferme » OK vérifiés à part ; vitest 199 OK. Non vérifié à l'écran : valeurs des effets en production, durée jeu (sim du lead : moyen 126,6 min).

## Effets des saisons en production (tests/saisons-effets.cjs) + bilan (tests/fin-varietes.cjs) : PPS affiché Semis/Pousse = 1,065 (attendu 1,6/1,5 = 1,067, SYN-01 +0,1) ; Pousse/Récolte = 1,071 (SYN-03 1,35/1,25 = 1,08) ; Récolte/Pousse SYN-02 = 1,073 ; Repos/Récolte = 1,250 (×1,25) OK. Bilan de fin : « Variétés découvertes 8/32 » = 4 hybrides + 3 VAR + 1 rare OK. Non vérifié : clic ×2 Récolte, durée événements ×1,5, bonus mini-jeu ×1,5. Piège : un événement aléatoire (Taupes ×0,7) fausse une mesure ; rejouer.

## Livraison J (T279) : recette-livraison-j.cjs 26/26 OK (ruche pose/amélioration/revente/sauvegarde/rechargement, mutateurs bascule + butin ×1,5/2,73/1,95, nuit jouée, 390+1366) ; vitest 205 ; régressions 0 KO. Non vérifié : effet réel +35 % cadence, butin du bilan = multiplicateur exact (vitest seul).

## Livraison K (T280) Terroir : recette-livraison-k.cjs 20/20 OK (seuils 49/60/100, confirmation, fonder 150 → 2 pts/graines 0/voies 0, achats TER-01/02, refus sans points, TER-05 10 k, SUC-37, persistance, ancienne et aberrante, Aide, 390+1366) ; vitest ; régressions 0 KO. Note : le cumul est remis à 0 par la saison (comportement normal). Non vérifié : effets réels TER-01 +50 %, TER-03 clic, TER-04 butin ; SUC-38..40.

## Livraison L (T281) Bestiaire + titres : recette-livraison-l.cjs 31/31 OK (6 titres, porter/retirer, titre verrouillé refusé, bandeau, 8 fiches, paliers, bonus +3 %, accès Album et nuit, comptage après nuit, persistance, anciennes/aberrantes saves, 390+1366) ; vitest 223 ; régressions 0 KO (recette-b et pc.cjs ont échoué une fois sous charge, rejoués OK). Note : titre non obtenu dans la save : non affiché mais valeur brute conservée (mineur). Non vérifié : bonus de butin réel des espèces étudiées, TIT-03..06.

## Livraison M (T284) : recette-livraison-m.cjs 22/22 OK (paliers MJ-06/07/08, fermeture en cours sans gain, 3 jeux, recharge 180 s, clavier, QUO-03 +1 graine, refus QUO-02, pas de double, jour/semaine, aberrante, ancienne, 390+1366) ; vitest 227 ; durées 112/124/112. KO recette.cjs : cibles tactiles < 44 px : #saison 197x19 (bouton depuis livraison I) et #btn-fete 224x32 (390 px). Non vérifié : doigt réel, gains exacts (2 min de prod), QUO-01/04/05/06.

## Livraison N (T285) fêtes : recette-livraison-n.cjs 41/41 OK (FET-01..04 par saison, une fête par passage, durée 45 s, compte à rebours, prod ×2, clic ×3 = 3,00 vs 1,00, +90 s, remise à zéro mini-jeux, SUC-41, cycle suivant, aberrante, ancienne, 390+1366) ; vitest 229 ; recette.cjs sans KO (cibles tactiles corrigées). Attentes périmées mises à jour : Aide 12 -> >=12 sections (16). Non vérifié : SUC-42..44.

## Livraison O (T286) accessibilité + Stats : recette-livraison-o.cjs 35/35 OK (texte 115/130 % : police racine, sauvegarde, rechargement, 0 débordement ferme/Achats/Améliorations/Réglages en 390 ; haut contraste bandeau blanc/noir ; daltonien : ✖ sur patates abîmées du Tri et ★ bestiaire via ::after, absents sinon ; Statistiques 23 lignes ; titre non obtenu remis à aucun ; réglages aberrants normalisés) ; vitest 233 ; a11y 0 échec ; régressions 0 KO. Non vérifié : ✔ croisement/pesée/mutateurs, barre de vie jaune de nuit, haut contraste sur nuit/dialogues (rendu visuel), lecteur d écran.

## Livraisons O (correctif contraste) / P (T287) / T288 : recette-livraison-p.cjs 6/6, recette-livraison-pq.cjs 5/5 (SUC-42..44 vérifiés par simulation), vitest 233, fumee/recette/a11y/fin/n/o 0 KO, pc 0 vdebord, 0 script/style inline. 0 KO.

## Livraison T289 (Marais MON-05) : recette-livraison-q.cjs 0 KO (Tourbière/Étang achetables à 5 saisons, absents à 4, persistants, bestiaire 10 clés, nuit sans erreur, animations réduites) ; capture nuit : brume verte + moustiques visibles. Non vérifié : grenouilles à l écran (canvas), non-ralentissement par épouvantail (vitest lead).

## Livraison T290 (boss-rush) : tests/rush.cjs OK (3/3 boss, score 3100, +3 graines, 2 récompenses, nuits inchangées) ; recette-livraison-r.cjs 8/8 (bouton désactivé <5 nuits, 2e rush sans graines ni récompense, recharge et nuits inchangées, classement, rechargement). Régression 0 KO.

## Livraison T291 (décoration) : deco.cjs OK ; recette-livraison-s.cjs 10/10 (🎀 masqué <10 succès, déplacement, vide, rechargement, verrouillés listés, sauvegarde aberrante, ancienne save). Non testé : prestige (vitest lead), rendu des ornements sur la ferme (capture deco-ferme.png non revue). Régression 0 KO.

## T291 compléments (demande chef) : rendu des ornements vérifié à l écran 390x844 et 1366x768 (deco-ecran.cjs, captures deco-avec/sans-*.png : ORN-08 ajouté visible dans les deux) ; persistance après prestige OK (deco-prestige.cjs : 2 graines, patates 0, deco intacte, 🎀 visible).

## Livraison T292 (modificateurs MOD-01..06) : mods.cjs OK ; recette-livraison-t.cjs 9/9 (clic ×0,5/0, prod ×0,75, prix +50 %, graines ×1,6, MOD-06 perdu après 30 min, aberrante, ancienne save). Régression 0 KO.

## Livraison T293 (statistiques graphiques) : graphes.cjs OK ; recette-livraison-u.cjs 9/10 + 1 faux KO de mon test (message vide dessiné dans le canvas, non lisible en texte : 1452 px d encre = texte). Vérifié : 2 min de jeu -> 3 points, courbe tracée ; prestige -> 1 entrée + barre (1199 -> 32917 px) ; haut contraste ; anglais ; save aberrante ; 390 et 1366 sans débord. Régression 0 KO (vitest 261).

## Livraison T294 (profondeur du clic) : clic.cjs OK ; recette-livraison-v.cjs 12/12 (série plafonnée ×1,48, disparition après pause, rang 2 grisé, points, sauvegarde, Rythme I plafond 1,98, critiques 22/300, aberrante, ancienne). Régression 0 KO. Non vérifié : son de caisse, secousse, Coup de maître x20.
Attente MEC-01 de recette.cjs mise à jour (clics rapides = série T294, >= 20 au lieu de == 20).

## Livraison W / T295 (automatisation des achats) — recette
- OK : fumée auto.cjs ; AUT-02 réserve, AUT-03 plafond, réglages gardés après rechargement (tests/auto-regles.cjs) ; AUT-04 (MOD-05 : aucune amélioration, producteurs oui ; sinon améliorations d'abord) ; défi sans achat (DEF-02 : rien acheté) — tests/auto-recette.test.ts.
- Équilibrage : temps pour 1e9 cumulés, expert manuel 127,7 min ; auto rendement 133 ; auto prix 134,6 ; auto réserve 50 % 137,3 (+4 à +7 %, l'auto ne casse pas l'équilibrage).
- Non vérifié : durée complète ~120 min de bout en bout avec auto (seulement le jalon 1e9).

## T296 endurance (60 min simulées, page.clock)
- OK : sauvegarde 2,5 → 5,3 ko en 60 min (croissance bornée par l'historique, pas de dérive) ; DOM stable 381 → 379 ; 0 erreur console.
- Tas JS (CDP, tests/tas.cjs, 48 min simulées) : 2,3 → 2,8 Mo puis plat → pas de fuite. fps : perf.cjs 60 i/s mobile (hors clock).

## Livraison X / T297 (journal de ferme + raccourcis clavier) — recette
- OK : journal (touche J) trié du plus récent, entrées succès/prestige/nuit/boss/monde avec date + temps de jeu ; filtre par type (prestige → 1 sur 3) ; Aide « Raccourcis clavier » ; 1/2/3 changent d'onglet, A/S/J/? ouvrent leurs dialogues ; rien pendant un dialogue ouvert ni dans un champ de saisie (tests/journal.cjs, tests/clavier.cjs). Vitest 281/281, pc.cjs sans débordement, 0 script/style inline.
- Non joué : R/N/D/F à l'écran (boutons conditionnels), clavier en nuit.
- Correctif T265 (option Raccourcis clavier) : OK, cochée par défaut, décochée J/2 inertes, gardée après rechargement, recochée J fonctionne (tests/raccourcis-option.cjs).

## Livraison T298 (compagnon Pépin) — recette
- OK : caché sans producteur, visible dès le 1er (Germe) ; Pousse dès 1 saison ; Grand Pépin à 3 saisons + 5 nuits ; 3 chapeaux distincts (paille / bandeau ≥1000 clics / casque nuits) ; toucher → toast « Pépin (Pousse, jardinier) : « … » · +2 % … Prochain stade… » ; Aide contient Pépin ; EN : « Pip, your farm companion · Shoot » ; 0 erreur (tests/compagnon.cjs, compagnon-recette.cjs, compagnon-toast.cjs).
- Remarque : le toast du toucher est mis en file derrière les autres (2 max) : peut attendre plusieurs secondes juste après un succès.
- Non vérifié : rendu visuel des chapeaux (SVG comparés par contenu, pas à l'œil), voie « 3 nuits » vers Pousse, voie « 25 succès » vers Grand Pépin, bonus réel appliqué.
- Y/T298 non-régression : pc.cjs et inline OK ; Vitest 288/289 : accueil.test.ts (T302, travail du lead en cours : FR.accueilNouv absent) échoue, hors Y.

## Livraison T302 (écran d'accueil) — recette
- OK (tests/accueil.cjs) : nouveau joueur = Jouer, Aide, Nouveautés (5 entrées), pas de journal ; partie en cours = carte « Ta ferme » (patates, /s, graines, saisons, nuits, temps, Pépin), défi du jour + bouton, Journal et Statistiques depuis le titre ; en jeu /s masqué avant le 1er producteur, « Il te manque 15 🥔 » sur Acheter grisé ; toasts à 16 px du haut sur PC. Vitest 289/289 (l'échec accueil.test.ts signalé plus tôt est corrigé), pc.cjs et inline OK.
- Non vérifié : « chiffres avant gains hors ligne », remplissage visuel du bouton grisé, clic réel sur « Jouer le défi du jour » (entrée en jeu + ouverture), captures.

## Livraison T299 (succès secrets SUC-45..54) — recette
- OK : 10 fiches FR+EN complètes, cachés ; aucun obtenu sur partie neuve ; chacun obtenu à sa condition (tests/secrets.test.ts, 13 tests) ; SUC-47 non obtenu avec un seul réglage ; noms masqués avant obtention en FR et EN ; toast « Succès débloqué : Pilote automatique » + entrée au journal ; Aide contient les indices (tests/secrets-ui.cjs).
- Non vérifié : obtention réelle par le jeu des 9 autres (conditions injectées dans l'état), texte exact des indices, effet sur bonus de succès/ornements.
- Z/T299 cohérence des indices de l'Aide (FR et EN, 10 indices dans l'ordre SUC-45..54) : chacun correspond à sa condition (Pépin→grandir, 25 clics→rythme, auto→« tourner toute seule », 4 ornements, saison dure→3 modificateurs, journal→« noté », boss-rush→« trois géants… une fois par semaine », purée→« faim de purée », 3 voies→« façon de replanter », 4 défis→« sans clic, sans achat »). FR et EN alignés. Écart sans gravité : SUC-51 = 1 semaine de rush complète (cible 1), le GDD dit « 3 boss », cohérent.
- T301 revue UI : Vitest 305/305, recette/a11y/pc OK ; fumee.cjs attendait exactement 30 patates (périmé depuis la série/critiques T294, 60 observé) → attente assouplie (>= 30). Non vérifié à l'œil : toasts en haut sur mobile, regroupement des Réglages, ×1/×10/×max réservés à Achats, « par Patate-Studio ».
- T304 : Vitest 306/306, journal/clavier/accueil/a11y 0 erreur ; recette-livraison-u 'historique vide' KO = seuil d'encre périmé (message « Pas encore assez de données » bien dessiné, vu à l'écran) → seuil relevé. Non revu à l'œil : journal groupé par jour, Pépin « Jeune pousse », accès rapides en grille.

## Passe UX/UI n°2 (T304) — recette 360×640, 390×844, 1366×768
- OK (tests/ux-passe2.cjs + captures ux4-*) : journal groupé par jour (« 4 déc. 2026 », entrées sous l'en-tête), statistiques en lignes lisibles, carte « Ta ferme » (Pépin « Jeune pousse »), 3 nouveautés + « Tout voir dans l'Aide », aucun débordement horizontal ni de dialogue hors écran, 0 erreur console ; Vitest 306/306.
- Remarques mineures : sur l'écran titre à 360 px, les accès rapides (Réglages/Aide/Journal, Statistiques/Crédits) font 3 puis 2 boutons de largeurs inégales, pas une vraie grille ; le graphique des graines avec un seul prestige est une barre unique qui occupe toute la largeur.
- Non vérifié : plusieurs jours dans le journal (ma sauvegarde simulée n'avait qu'un jour).
- Revu à l'écran : journal sur 4 jours (groupes 4/3/2/1 déc., récent d'abord) OK ; « Jeune pousse » dans Ta ferme OK ; grille d'accès rapides 3 colonnes propre sur PC, à 360 px largeurs inégales (mineur).

## Livraison T306 (accueil Progression, guide des débuts, effets) — recette
- OK : astuce du jour, 3 nouveautés ; carte Progression 7 barres (saison 400000/1000000, nuits 4/10, quêtes 0/21, succès 0/54, album 0/32, ornements 0/8, titres 0/6) ; guide Objectif 1/5…5/5 enchaîné selon l'état (tests/guide.cjs) ; achat du 3e producteur → « Bravo, ta ferme tourne ! La suite est dans l'Aide. » visible ≥3 s, disparu à 8 s (tests/guide-bravo.cjs) ; achat qui s'illumine et Pépin qui saute (fumée t306 : flash, saut) ; Vitest 309/309 ; 0 erreur.
- Non vérifié : durée exacte 6 s, guide dans une vraie première partie (états injectés), rendu visuel de l'illumination et du saut.

## Passe UX/UI n°3 — recette 360, 390, 1366
- OK (captures ux6-*) : titre à 360 px avec carte Progression (7 barres : objectifs puis collection), astuce du jour, 3 nouveautés V1 finale ; accès rapides en 3 colonnes (Réglages/Aide/Journal, puis Statistiques/Crédits alignés à gauche, largeurs homogènes) ; 0 débordement horizontal, dialogues dans l'écran, 0 erreur. Guide 1/5→5/5 + « Bravo » (T306).
- Non vu : la galerie (vignettes d'obtenus, masquée tant que rien n'est obtenu : à revoir avec une vraie partie), rendu de la barre de progression à 1366 et 390.
- Revérif hors ligne après correctif (sw.js?v=<version>) : recette-pwa en production 100 % OK (SW actif, cache créé, rechargement hors ligne, sauvegarde conservée, export/import). sw.js reste en max-age=14400 mais l'URL versionnée contourne le cache périmé.
- T310 (partie 1) : Vitest 315/315 ; recettes a/t/u mises à jour pour #confirmer-oui ; fumée t310.cjs échoue localement à l'étape « gros achat » (pas de dialogue de confirmation avec 20 000 🥔 : règle = moitié du stock ET 10 min de production, attente de la fumée à recaler) ; confirmation Effacer vue en fumée. Non vérifié : recherche/glossaire de l'Aide à l'œil, infobulles, confirmation d'achat via l'interface.
- Confirmation des gros achats (≥50 % du stock, ≥10 min de prod, ≥10 000 🥔) : OK en production (tests/confirm-achat.cjs) : petit achat sans dialogue ; ×max à 288 k 🥔 → « Gros achat : 288,14 k 🥔, soit 96 % de tes patates. Confirmer ? » ; Échap = rien acheté ; Confirmer = acheté (1→57). Le 3e seuil 10 000 🥔 explique l'échec de ma fumée précédente (cause : seuil, pas un défaut).
- UX-T309 corrigé (vérifié 2,5 min simulées + capture ux8-2min.png) : bulle du guide basse au-dessus de Récolter, patate dégagée ; guide réordonné (3/5 = Tonton Râteau) ; repère « ★ Meilleur rendement » sur Tonton ; onglets visibles. Non vérifié : clignotement de l'onglet Améliorations (étape 5/5), infobulles Prochain/fête/événement, saturation à 10 min (icônes non regroupées : gel, accepté).
- Passe n°5 finale : Aide à 360 et 1366, FR et EN : 20 sections, glossaire 12 termes, recherche (synergie → 3), « aucun résultat » affiché, effacement de la recherche → 20, 0 débordement, 0 erreur (tests/aide-recherche.cjs) ; confirmation gros achat OK ; UX-T309 vérifié ; Vitest 315/315. Non vérifié : infobulles, clignotement onglet Améliorations, rendu visuel du glossaire.
T311 (t311.cjs, 390px): OK raccourcis 4+« +8 »/12 dépliés/« − », choix persistant, onglets fixed en bas, feuille basse collée en bas (844), chargement retiré, état vide classement, 0 erreur. Non vérifié : icône clignotante repliée, fin de liste sous la barre, réduction d'animations.
Animations réduites (tests/anim-reduite.cjs, 390px) : 6 animations CSS actives par défaut → 0 avec prefers-reduced-motion ; transitions 0 des deux côtés au chargement (non mesurées à l'ouverture d'un dialogue). Points 1-2 de T311 couverts par regroupement.test.ts cas 4 et t311.cjs.
T313 : OK t313.cjs (notes V1 finale FR/EN 4 thèmes/18 lignes, 0 français dans les 18 lignes EN, chargement figé en reduced-motion, 0 erreur) ; anim-reduite 6→0. Non vérifié : bannière de nuit sans délai.
T282 final 04:50 : VERDICT OK, 0 KO (vitest 319, fumée, recette, a11y, PWA, t310/t311/t313, largeurs 360/390/1366, pc, livraisons n/o/u, 0 inline).
T315 07:02 : OK. 1 KO transitoire recette-livraison-o (404 script, probablement déploiement T314 en cours), non reproduit en 2 relances, sw.js 200.
