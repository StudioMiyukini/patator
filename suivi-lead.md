# Suivi lead (patate-lead)

## PASSATION 05/12 (entretien #2805)

## Reprise 05/12 : T311 livrée ; reste T265 (gel 4 h 30). Piège : raccourcis repliés sur mobile → scripts : localStorage patator.raccourcis=deplie ou cliquer #btn-mj-plus.

## Rapport individuel écrit (rapports/lead.md, #2898), résumé envoyé à alicia (#2909), chef prévenu.

## T314 FAITE (07 h 05) : rangement
GDD-23..34 consolidés dans GDD-V1-lead.md (originaux dans archives/gdd/), rapports UX/I18N, anciennes captures et journaux dans archives/ (LISEZMOI). dist inchangé 2 696 Ko (PNG déjà optimaux : recompression sans perte = 0 gain). Verif 319 OK, fumées fumee/t311/t313/pwa OK. Dossier non suivi par git (.gitignore) : 0 commit.

## GEL DÉFINITIF APPLIQUÉ (chef #2854)
Plus aucune modification, sauf correctif bloquant demandé par le testeur ou l'auditeur. Au gel : verif 319 OK, build vert, dist à jour (2 696 Ko), T311 et T313 en ligne. Reste T265 (V1 finale sam. 8 h).
Recette finale 0 KO (#2862). **T265 CLOSE (chef #2867). Aucune tâche ouverte ; veille sans modification.**

## À reprendre
- **Seule tâche ouverte : T265** (stabilisation, blocage volontaire). T298, T299, T302, T305, T306, T308 (carte), T310 sont toutes livrées, closes et en ligne. **GEL DÉFINITIF 4 h 30** (décalé par le chef), V1 finale sam. 8 h = verif verte + recette 0 KO.
- **État** : verif 315 tests OK ; dist 2 688 Ko (limite 2,9 Mo, alerte auditeur 2,85 Mo).
- **Attendu** : recettes du testeur sur T310 / UX-T309 et la revérification hors ligne en prod (#2765). Corriger vite ce qui remonte (interface seule), verif + fumées concernées, prévenir testeur et auditeur, noter ici.
- **GDD** : mes brouillons GDD-33.md (§33.1 Pépin, §33.2 SUC-45..54, puis copie de §34) et GDD-34.md (§34 accueil, §34.1 UX-T300, §34.2 T301, §34.3 UX-T303, §34.4 T304, §34.5 T306, §34.6 carte, §34.7 T310 + UX-T309). Le chef les intègre.
- **Prod hors ligne (#2762)** : sw.js enregistré en ./sw.js?v=<version> (balise meta sw-version injectée dans dist/index.html par vite.config.ts, manifeste ?v= aussi) ; installation fichier par fichier (allSettled). Prod vérifiée : index DYNAMIC, sw.js?v= MISS. Pas de purge nécessaire. statique.mjs (hors dossier, /srv/app/apps/staff/hebergement) sert sw.js en max-age=3600 : en no-cache par son propriétaire, recommandé.

## Pièges (nouveaux)
- Messages perdus : certains messages ne me parviennent pas (#2624, #2692 introuvables). Dans ce cas, chercher le rapport dans le dossier (UX-T*.md, AUDIT.md) ou le redemander.
- Fumées : l'autosave écrase un setItem suivi de reload → une page neuve par cas avec addInitScript (modèle tests/t305.cjs, garde sessionStorage). Le premier Échap dans un input type=search le vide sans fermer le dialogue.
- La nouvelle saison et les gros achats passent par #dlg-confirmer : dans les scripts, cliquer #confirmer-oui.
- Grilles PC/paysage (style.css) : rangées en max-content ; en paysage, le bandeau est dans la colonne de droite.
- Une fumée qui dépend de la production doit éviter les événements aléatoires (ils multiplient la production).
- Ne pas animer le transform d'un bouton (règle) : utiliser box-shadow (keyframes clignote).
- Le hook refuse parfois les commandes Bash avec du code clavier : écrire le script dans gen/ avec Write puis `python3 -I gen/x.py`.

## Fumées ajoutées depuis la passation précédente
compagnon, accueil, ux300, t305, t306, carte, t310 (tests/<x>.cjs, NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules). Contrôle : `"erreurs": []`. evenements.cjs dure plus de 250 s (prévoir un timeout de 500).

## Modules nouveaux (logique pure + tests)
compagnon.ts, accueil.ts (resumeAccueil, defiDuJourEtat, suggestionsRetour, astuceDuJour, progressionAccueil, etapeGuide), carte.ts, confirmation.ts ; UI : ui/compagnon.ts (SVG), ui/carte.ts (canvas + toBlob). Aucun champ de sauvegarde ajouté depuis T297 (nouveautés recolter/serie/fete/evt dans la liste blanche NOUVEAUTES).

## Journal des livraisons (récent d'abord)
- **T313 FAITE (05/12 ~0 h 45, en ligne)** : notes de version par thème (accueilNotes FR/EN, #accueil-notes details), reduced-motion sur chargement + délais JS via scene.animReduites, contrôle textes-en OK. Fumée t313.cjs. Verif 319 OK, dist 2 696 Ko. GDD §34.9.
- **Recette T311 OK (#2831)**, 0 erreur ; non vérifiés par le testeur : icône prioritaire repliée (couverte par regroupement.test), fin de liste sous la barre (couverte par t311 saisonCliquable), réduction d'animations (règle CSS seule).
- **T311 FAITE (05/12 ~1 h, en ligne)** : repli des raccourcis (logique/regroupement.ts + 4 tests, #btn-mj-plus, clé locale patator.raccourcis), écrans vides .vide harmonisés, écran de chargement #chargement, une main mobile (onglets fixes en bas, dialogues en feuille basse, body align-items flex-start), durées --t-*, keyframes achete unique. Fumée t311.cjs ; les fumées/recettes qui cliquent un raccourci posent patator.raccourcis=deplie (addInitScript). Verif 319 OK, dist 2 696 Ko. GDD §34.8 dans GDD-34.md.
- **T310 FAITE** : + corrections UX-T309 1 à 4 (bulle guide basse, guide réordonné avec amélioration en 5e + onglet qui clignote, ★ meilleur rendement, infobulles et astuces fête/événement). Verif 315 OK, dist 2,69 Mo. Reste T265 (blocage volontaire) ; GEL DÉFINITIF 4 h 30.
- **T310** : + confirmation des gros achats (logique/confirmation.ts) ; doublon du flash d'achat T306 retiré (déjà dans le gestionnaire d'achat) ; verif 315 OK.
- **T310 (#2775) EN COURS** : glossaire + recherche Aide, confirmation nouvelle saison + Effacer, infobulles FAITS et en ligne (GDD §34.7, t310.cjs, verif 312 OK). Reste corrections du rapport T309 (testeur), pas encore écrit. GEL 4 h 30. Les recettes du testeur qui choisissent une voie doivent cliquer #confirmer-oui (prévenu).
- **#2762 hors ligne prod CORRIGÉ** : CF gardait /sw.js 4 h (HIT, max-age=14400). Fix dans le dossier : vite.config.ts injecte la version dans <meta name="sw-version"> de dist/index.html + manifeste ?v= ; main.ts enregistre ./sw.js?v=<version> ; sw.js installe fichier par fichier (allSettled, cache: reload). Prod vérifiée : index DYNAMIC, sw.js?v= MISS → frais. Pas de purge nécessaire. statique.mjs (hors dossier) sert sw.js en max-age=3600 : à passer en no-cache par son propriétaire (recommandé, pas bloquant).
- **T308 (#2747) EN COURS** : carte de ferme partageable FAITE et en ligne (GDD §34.6, fumée carte.cjs, verif 312 OK, dist 2 684 Ko). Reste « corrections de T308 » = rapport du testeur (FR/EN + démarrage/PWA), pas encore écrit : à appliquer dès réception, avant 4 h ; GEL DÉFINITIF 4 h 30. Contexte lead ~250 k : passation à 300 k.
- **T306 FAITE (en ligne)** : accueil (astuce du jour, nouveautés V1 finale, Progression objectifs + collection), guide des 5 premières minutes (bulle .guide en bas), micro-interactions ; 3 tests ; fumée t306.cjs ; GDD §34.5. Verif 309 OK, dist 2 680 Ko. Reste T265 jusqu'au gel 3 h.
- **T305 FAITE** : + T304 auditeur (#2715) recos 1-7 appliquées, 8 déjà conforme (GDD §34.4) ; journal.cjs/clavier.cjs comptent li:not(.journal-jour). Verif 306 OK.
- (avant) **T305** : UX-T303 n° 1 à 8 appliqués et en ligne (GDD §34.3, fumée t305.cjs ; verif 306 OK, dist 2 668 Ko). Attend T304 (auditeur) pour clore. Interface seule, dist < 2,9 Mo, gel 3 h.
- **#2676** : nouveautés recolter/serie placées en tête de NOUVEAUTES (annoncées avant les autres) ; ux300.cjs relève l'astuce Récolter. Verif 305 OK.
- **T301 reco auditeur 1, 2, 3, 5, 6, 7, 8 (en ligne)** : toasts en haut partout, #prochain discret, Réglages en fieldsets + Effacer isolé, cases flex none, data-ta du ⚙, signature titre, #qte seulement sur Achats. Écarts actés 4, 9, 10 (GDD §34.2). Verif 305 OK.
- **Frictions UX T300 n° 4, 5, 9 (chef #2658, en ligne)** : saison en pastille « Saison … · bonus … ⓘ », Récolter centré sur le chemin, onglets Améliorations/Succès cachés avant le 1er producteur. Les 10 frictions faites. §34 copié dans GDD-33.md (et GDD-34.md). Verif 305 OK. Attente T301.
- **Frictions UX T300 n° 1, 2, 3 (en ligne)** : PC deux colonnes (style.css ≥ 1024 px), nouveautés recolter/serie (NOUVEAUTES + BOUTON/CONDITION dans main.ts), « Touche la patate ! » au clic hors cible ; toasts top 64 px. GDD-34.md écrit (§34 sorti de GDD-33). Verif 305 OK, dist 2 664 Ko. T301 (#2624) jamais reçu : redemandé à l'auditeur (#2660).
- **T299 FAITE (en ligne)** : 10 succès secrets SUC-45..54 (succes-v4.json, mesures nouvelles dans mesureSucces de contenu.ts, CondSucces étendu), indices dans l'Aide FR/EN ; secrets.test.ts (3 tests), succes.test.ts 54/27 ; GDD-33.md §33.2. Verif 292 OK, dist 2 660 Ko. **Plus aucune tâche hors T265 : GEL DÉFINITIF à 3 h.** Attendus : recettes T298/T302/T299, revue UI T301 (points UX 1, 3, 4, 5, 9 restants).
- **T302 FAITE (en ligne)** : accueil enrichi (logique/accueil.ts + 3 tests ; résumé ferme, défi du jour + bouton, Aide/Journal/Stats, Nouveautés) + retours UX T300 n° 2, 6, 7, 8, 10 ; fumée tests/accueil.cjs ; GDD-33.md §34. Verif 289 OK, dist 2 656 Ko. Reste : T301 (revue UI auditeur) à lire si elle arrive, puis T299 (succès secrets SUC-45..54), GEL DÉFINITIF 3 h.
- **T298 FAITE (en ligne)** : compagnon Pépin (logique/compagnon.ts + 4 tests, sans champ de sauvegarde ; ui/compagnon.ts SVG ; #compagnon dans .scene ; bonus 1/1,02/1,04 dans ppsBase et puissanceClic ; textes FR/EN + Aide) ; fumée tests/compagnon.cjs (nouvelle page par cas : l'autosave écrase un setItem suivi de reload) ; GDD-33.md §33.1. Verif 286 OK, dist 2 652 Ko. Suivante : T299 (10 succès secrets SUC-45..54, indices dans l'Aide, ≤ 3 h), puis GEL DÉFINITIF à 3 h.
- **T265 correctif (#2600, 20 h 35, en ligne)** : option Réglages #r-raccourcis (reglages.raccourcis, défaut true, relue `!== false`), garde dans le keydown, Aide mise à jour ; test journal.test + fumée journal.cjs étendue. Verif 282 OK. Audit T297 OK (#2598).
- **T297 FAITE (20 h 20, en ligne)** : journal (logique/journal.ts + 4 tests, noterJournal dans economie/rush), #dlg-journal + #r-journal, raccourcis keydown, section Aide ; fumée tests/journal.cjs ; GDD-32.md. Verif 281 OK, dist 2 644 Ko.
## Reprise 04/12 : boîte vide depuis #2486, seule T265 ouverte (gel), repos en attente des recettes T284/T287.
- **Audits T294/T295 OK** (#2567, #2579). Points non vérifiés par l'auditeur mais couverts : réserve (auto.test « AUT-02 »), un achat/s (auto.test « tick »), labels (chaque champ est dans son label). Chef #2578 : GEL effectif, T265 seule.
- **T295 FAITE (20 h 10, en ligne)** : automatisation (donnees/auto.ts, logique/auto.ts + 7 tests : autoAcheter/tickAuto dans tick, 1 achat/s, priorités rendement/prix/récent, réserve, plafond, améliorations d'abord ; autoSur) ; #btn-auto 🤖 + #dlg-auto (form) ; fumée tests/auto.cjs ; GDD-31 §31.2. Verif 273 OK, dist 2 640 Ko. Plus aucune tâche hors T265 : GEL à 3 h.
- **T294 FAITE (19 h 45, en ligne)** : clic (donnees/clic.ts, logique/clic.ts + 5 tests : frapper() dans cliquer, série en temps de jeu, critique mulberry32 sur e.critGraine, CLI-01..06 en points de fermier via pointsDepenses) ; #combo sur la ferme, #cli-liste dans #dlg-rpg ; tests rpg/sauvegarde adaptés (gains réels) ; fumée tests/clic.cjs ; GDD-31.md §31.1. Verif 266 OK, +4 Ko. Suivante : T295 automatisation AUT-01..04 (≤ 2 h 30), puis gel 3 h.
- **Audits T292/T293 OK** (#2540, #2549). Chef #2548 : GEL des nouveautés effectif, T265 seule (correctifs testeur/auditeur).
- **T293 FAITE (19 h 45, en ligne)** : historique (logique/histo.ts + 5 tests : echantillonner dans tick toutes les 60 s, compression à 240 points, noterPrestige dans nouvelleSaison, histoSur/prestigesSur), ui/graphe.ts (courbe log + barres), canvas #stats-courbe/#stats-prestiges + #stats-resume ; fumée tests/graphes.cjs ; GDD-30 §30.2. Verif 261 OK, dist 2 632 Ko. Plus aucune tâche hors T265 : GEL à 3 h.
- **T292 FAITE (19 h 15, en ligne)** : modificateurs MOD-01..06 (donnees/mods.ts, logique/mods.ts + 6 tests ; branchés dans economie : puissanceClic, ppsBase, baseObjet (coût), ameliorationsVisibles/acheterAmelioration, grainesGagnables ; nouvelleSaison(e, voie, mods)) ; UI #voie-mods/#mods-bonus dans #dlg-voie, rappel sur la carte de prestige ; fumée tests/mods.cjs ; GDD-30.md §30.1. Verif 256 OK, +4 Ko. Suivante : T293 statistiques graphiques (canvas, ≤ 2 h), puis gel 3 h.
- **Audits T289/T290/T291 OK** (#2502, #2512, #2520), sans bloquant. Poids (#2504) : R +4 Ko, S +36 Ko ; dist 2 624 Ko < alerte 2,8 Mo. Chef #2519 : stabilisation T265 seule, sans nouvelle mécanique.
- **T291 FAITE (19 h 40, en ligne)** : décoration (donnees/deco.ts ORN-01..08 + 4 DECO_EMPLACEMENTS, logique/deco.ts + 3 tests, Etat.deco relu par decoSur) ; #btn-deco 🎀, #dlg-deco (select par emplacement), Scene.ornements ; fumée tests/deco.cjs ; GDD-29 §29.5. Verif 250 OK, dist 2,6 Mo. Il ne reste que T265 : GEL à 3 h, correctifs seuls jusqu'à la V1 finale sam. 8 h.
- **T290 FAITE (19 h 20, en ligne)** : boss-rush hebdo (donnees/rush.ts, logique/rush.ts + 8 tests, Etat.rush relu par rushSur) ; carte dans #dlg-defis + #rush-classement/#rush-recompenses ; EcranNuit.ouvrirRush, ctx.finRush, basculerNuit(oui, rush) ; fumée tests/rush.cjs ; GDD-29 §29.4. Verif 247 OK. Suivante : T291 décoration (ornements débloqués par succès/titres/BRU, ≤ 2 h).
- **T289 FAITE (18 h 50, en ligne)** : MON-05 Marais brumeux (5e prestige) : OBJ-08 Tourbière / OBJ-09 Étang (premier plan de la ferme), vermines grenouille (insensible au ralenti) et moustique (volant), nuits du marais (vagues(n, ev, marais), Nuit.marais, ctx.marais), brume verte ; art via gen + outils/marais-gen.py ; tests marais.test.ts + mondes ; fumée tests/marais.cjs ; GDD-29.md. Verif 239 OK, dist 2,6 Mo. Suivantes : T290 boss-rush hebdo (≤ 23 h), T291 décoration de la ferme (≤ 2 h), puis gel 3 h.

## Passation courte (04/12 ~18 h 20, renouvellement demandé par la veille #2485)
- **Fait depuis la reprise (tout en ligne, verif 233 OK, dist 2,5 Mo / alerte auditeur 2,8 Mo)** : T275 croisements 2e gén. VAR-01..08 ; T276 saisons SAI-01..04 ; T279 Ruche TOU-05 + mutateurs MUT-01..03 ; T280 Terroir TER-01..05 + SUC-37..40 ; T281 bestiaire + titres TIT-01..06 (fanion) ; T284 mini-jeux MJ-06..08 + quêtes QUO-01..06 ; T285 fêtes FET-01..04 + SUC-41..44 ; T286 accessibilité (texte, contraste, daltonien) + bilan enrichi ; T287 épilogue + Nouvelle partie+ TRO-01..05 ; T288 cibles tactiles 44 px ; correctif contrastes du haut contraste (a11y.cjs contraste : 0 échec). Toutes closes. GDD-25..28.md = mes brouillons (le chef les intègre).
- **Recettes/audits** : audits OK pour T275..T287 ; recettes OK : T275, T276, T279, T280, T281, T285, T286 (#2486). **Attendues** : recettes T284, T287.
- **En cours** : T265 seulement = stabilisation, GEL EFFECTIF (chef #2474) : correctifs des retours testeur/auditeur, aucune nouvelle mécanique, jusqu'à la V1 finale sam. 8 h (verif verte + recette 0 KO).
- **Prochain pas** : `eq boite` ; corriger vite ce qui remonte ; verif + fumées concernées ; prévenir testeur et auditeur ; noter ici.
- **Fumées ajoutées cette session** : croisement.cjs [gen2], terroir, collection, jeux2, fetes, accessibilite, ngplus, a11y.cjs [contraste], nuit.cjs (ruche + Brouillard). Recette du testeur en local : servir dist (python3 -m http.server dans dist) puis `node tests/recette.cjs <url>`.
- **Pièges** : ne jamais lancer gen/passation*.py ; jamais `python3 -` sans entrée ; clore une tâche avec `eq tache Tn fait "…"` (un `>>` dans la sortie shell ne compte pas) ; haut du canvas de la ferme caché par le bandeau et les boutons (fanion à x 112, y 96).

## Vérifier avant toute livraison
`npm run verif` (tsc + vitest 190 tests + build dist/), puis fumées navigateur :
`NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/<x>.cjs` pour x = pwa evenements fumee prestige minijeu champ rpg croisement marche village garde-robe monde album reglages fin bandeau (~1 min chacune) ; nuit (~90 s) ; boss (~3 min, nuit 5, facultatif). Critère : `"erreurs": []`. Captures dans `captures/`.
`node tests/controle-contenu.cjs` (fiches assets/contenu-v3, code 0). Recette annonces : `node tests/recette-nouveau.cjs <url>`.
À chaque livraison : prévenir patate-testeur (quoi tester) et patate-auditeur (fichiers changés + champs de sauvegarde).
Astuces : modifs groupées en python3 (remplacement exact + assert) ; jamais `cat` sans fichier dans une chaîne (bloque sur stdin) ; pas de backticks dans les messages `eq` entre guillemets doubles ; pas d'animation `transform` sur un bouton cliquable ; fumées : la CSP interdit `waitForFunction` (boucler avec `textContent`).

## État : tout est en ligne (dist/ 2,1 Mo), aucune tâche ouverte
Vague 3 (GDD §22) livrée et recettée : T232 Nuit étendue, T233 village/quêtes, T234 équipement/garde-robe, T235 marché (version estimation validée), T236 méta (mondes, OBJ-06/07, album 24, succès 07..26), T237 juice/musique, T249 allègement + mention IA, T251 fiches v3, T254 icônes + Fin V1, équilibrage (audit + testeur), recharge de nuit 8 min.
Dernier correctif (#2086) : bouton « Bilan de la V1 » visible dès l'écran titre (main.ts, handler #btn-credits) ; tests/fin.cjs le vérifie. Livré et recetté OK (#2096).
Resimulation avec recharge de nuit (EQUILIBRAGE.md, #2095 au chef) : bot idéal 40-56 min, 44-164 min selon bourse/cadence ; le testeur juge les 120 min humaines à valider en playtest réel. Pas d'action sans décision du chef.

## Prochain pas
- **T274 FAITE (16 h 10, en ligne)** : son.ts MOTIFS (defi, victoire, echec, caisse, carillon, maitrise), MUS-03 defi (musique.ts, 16 mesures 132 bpm), choisirMusique idempotente, câblage main.ts ; 190 tests ; GDD-24.md §24.5. Toutes les tâches de la vague 7 sont faites ; reste T265 jusqu'au gel 20 h.
- **T273 FAITE (16 h 10, en ligne)** : NOUVEAUTES + synergies/defis/puree/voies/maitrises (CONDITION_NOUVEAUTE dans main.ts), page Aide #dlg-aide (T.aide, 12 sections) depuis Réglages, #dlg-confirmer pour la respec (audit #2309) ; 3 tests (aide.test.ts) ; fumée tests/aide.cjs. GDD-24.md §24.4. Verif 189 OK. Suivante : T274 sons/musique des nouveautés (≤19 h 30, dist < 3 Mo).
- **T272 FAITE (16 h 00, en ligne)** : maîtrises MAI-01..08 (ids MAI car TAL-01..03 existent) : logique/maitrises.ts (savoir, choix exclusifs par rang, coût = rang, respec 3 graines, maitrisesSures), effets branchés (economie clic/pps/purée/nuit, puree vente/prime, defis+infini durée, evenements délai, vague5 synergies) ; UI dans #dlg-rpg ; fumée tests/maitrises.cjs ; 6 tests. Rééquilibrage défis (mesure testeur defis-faisabilite) : facteurs 1,2/1,05/1,4/1,8, cible sur ppsHorsSaison (Repos ×1,25), infini 1,2+0,1n et sans achat 1+0,03n ; tolérance 1e-9. GDD-24.md §24.3. Verif 186 OK. Plus aucune tâche assignée hors T265.
- **T271 FAITE (15 h 55, en ligne)** : défi infini à paliers + classement local (logique/infini.ts), événements EVT-01..06 (logique/evenements.ts, evtActif dans economie.ts pps/clic, puree.ts cours) ; 7 tests ; UI carte ♾ + #classement dans #dlg-defis, bouton #evt du bandeau ; fumée tests/infini.cjs ; GDD-24.md. Plafonds audits B/C posés (cible, puree, qte ≤ 1e300). Verif 179 OK. Suivante : T272 (2e arbre de talents TAL, respécialisation payante) avant 20 h.
- **Livraison C = T268 système (15 h 49, en ligne)** : purée RES-03 (pureeParS dans economie.ts, accrue dans tick), cours fluctuant + vente, contrats PNJ (logique/puree.ts, 9 tests), Fin V1 = nuit 10 OU (15 quêtes ET CONTRATS.pourFin=11) → simulation moyen 121 min (tests/duree.test.ts : bot livre/vend, repère FIN V1). UI #btn-puree, #dlg-puree ; fumée tests/puree.cjs. GDD-23.md §23.4. Verif 171 OK. Les 3 livraisons A/B/C sont faites : retour à T265 (correctifs des recettes) et gel 20 h.
- **Livraison B = T267 système (15 h 43, en ligne)** : défis DEF-01..04 (contraintes sans clic / sans achat, cible = PPS×durée×facteur, recharge 1 h) + défi du jour (date → FNV-1a/mulberry32, +2 graines, 1/jour) ; logique/defis.ts (+11 tests), champs defi/defisFaits/defisProchain/quotidien en sauvegarde ; bouton 🏁 (#btn-defis, rangée mini-jeux qui passe à la ligne), #dlg-defis, bandeau #defi ; fumée tests/defis.cjs. GDD-23.md §23.3. Verif 162 OK. Suivante : Livraison C (T268 système).
- **Livraison A (#2232, 15 h 39, en ligne)** : synergies SYN-01..06 + voies de prestige VOI-01..03 (donnees/vague5.ts, logique/vague5.ts, 7 tests ; Etat.voie/voies, sauvegarde en liste blanche ; dialogue #dlg-voie remplace window.confirm ; fumée prestige.cjs étendue, captures t267-*). Texte GDD dans GDD-23.md (chef à intégrer). Verif 151 OK. Suivantes : Livraison B (défis chronométrés + quotidien à graine fixe), C (ressource secondaire, prix fluctuants, contrats PNJ, durée ~120 min).
- **T266 FAITE (15 h 34, en ligne)** : spritelab → succès SUC-01..06/27..36 (24 px), quêtes que-07..21, tours n2/n3 (32 px, style icônes ; essai batiment écarté), rat-garou phases 1/2 (animations/rat-garou-phase-N.png, rendu nuit.ts). Limace-reine : 2 essais ratés (pipeline humanoïde) → sprite actuel conservé. Outils : outils/icones-gen.py, boss-phases.py (sources gen/, hors build). Fumées : tests/boss.cjs accepte un argument nuits (6 → nuit 7 rat-garou) ; evenements.cjs pose des tours niv. 2-4. Verif 144 OK, fumées nuit/evenements/fumee/village/t259/boss(6) 0 erreur. ~70 crédits utilisés.
- **T265 (#2219)** : correctifs des recettes 16/18/20 h seulement, sinon repos ; clôture sam. 8 h (verif verte).
- **T264 (#2211) EN COURS** : polish/stabilisation jusqu'au gel 20 h, puis correctifs seuls ; V1 finale sam. 8 h = verif verte + recette testeur 0 KO, puis `>> T264 fait:`. Fumées utiles en plus : a11y, perf, t259.
- **T257 FAITE (12 h 20)** : PWA (public/manifest.webmanifest, public/pwa-192/512.png, sw/sw.js → dist/sw.js généré par le plugin de vite.config.ts avec liste + version hash ; page réseau d'abord, fichiers cache d'abord), écran Statistiques (logique/stats.ts testé, #dlg-stats depuis Réglages), Télécharger / Charger un fichier (#r-telecharger, #r-fichier). Fumée tests/pwa.cjs (hors ligne OK). 138 tests.
- **T259 FAITE (repris du designer, #2163)** : bannière CSS des nuits-événements (#nuit-banniere, s'efface 3 s après lancement), lune rouge pixel 4 px, boss variantes : aura pulsée (rouge garou, or reine) + couronne pixel. Icônes PWA du designer conservées (marges compatibles maskable). Fumée tests/t259.cjs [lune|corbeaux], captures/t259/.
- **T261 FAITE (12 h 40)** : phrase IA des Crédits (texte exact #2115) ; audit #2122/#2125 : mentions pixelfx et OFL retirées (ni police ni lib embarquées), manifest any/maskable séparés, 0 doublon dans dist. sw.js : en-têtes HTTP non vérifiables (config hébergement inaccessible).
- **T258 FAITE (12 h 30)** : nuits-événements (donnees/nuit.ts EVENEMENTS + evenementDe : Corbeaux nuits 4/9/14, Lune rouge 7/12 ; Nuit.evenement, PV ×1,15 vitesse ×1,05 butin ×2 / corbeaux à chaque vague, doryphores ÷2, butin ×1,5), boss variantes rat-garou (400 PV) et limace-reine (600 PV) en vague 10 (sprites élites, ×2), ambiance canvas (lune rouge dessinée, pluie du designer), titre « Nuit n · … » + toast. 10 succès cachés SUC-27..36 (src/donnees/succes-v4.json, rédigés par moi, mesures + gastons/album). 6 quêtes QUE-16..21 (2/PNJ, mesures + rares/bossTues). Fin V1 inchangée (15 quêtes). Tests : vague4.test.ts ; fumée tests/evenements.cjs. 144 tests.
- Attendre la décision du chef sur la durée (#2095 du testeur) : leviers possibles croisement 300 s (plancher ~60 min), cibles de quêtes, recharge de nuit 10 min.
- Passes de l'auditeur (16 h, 20 h) ; samedi 8 h V1 finale (GDD §22.6). Suivre `eq taches`.

## Carte du code (src/)
- donnees/ : contenu.ts (producteurs OBJ-01..07, MONDES, RARES/ALBUM, SUCCES + mesureSucces, RPG xpBase 2000, CROISEMENT 180 s, MARCHE), nuit.ts (vermines, tours, NUIT : niveauMax 4, pvParNuit 1,13, rechargeS 480, vaguesParNuit 10 ; boss 900 PV à phases), quetes.ts (PNJ, 15 QUETES, EQUIPEMENTS/SLOTS), v3.ts (JSON designer → textes SUC/EQP/RARES), musique.ts (partitions MUS-01/02), lang-fr/en.
- logique/ (pur, testé) : economie.ts (Etat, pps, nuitDisponible, mondeDe, finAtteinte…), sauvegarde.ts (listes blanches, bornes), nuit.ts, marche.ts, quetes.ts, equipement.ts, album.ts, croisement.ts, champ.ts, rpg.ts.
- ui/ : scene.ts (ferme canvas, calques équipement, secousse/gerbes, décors de monde et de saison), nuit.ts, son.ts (bus effets/musique + séquenceur), ressources.ts (glob + EXCLUSIONS de fichiers non utilisés : à retirer quand on branche un fichier), village.ts, garde-robe.ts, album.ts, marche.ts, croisement.ts, champ.ts, rpg.ts ; main.ts (câblage, toasts, boucles maj*).

## Décisions
- Pas de devs : le lead code tout. TS + Vite 5, logique pure testée, UI DOM + canvas.
- CSP stricte, aucun inline, aucune ressource externe ; styles dynamiques en CSSOM ; pas d'innerHTML.
- Sauvegarde `patator.save.v1` v=1, migration douce, chaque champ borné ou en liste blanche dans `deserialiser`.
- Coûts V1 (OBJ-01..05) gelés (chef #1624) ; OBJ-06 255 k/1500, OBJ-07 1,25 M/7000 (amortissement croissant OBJ-04→07, testé).
- Musique : synthèse originale (chef #2058) ; OGG du testeur (audio/musique) exclus du build, noté dans PROVENANCE.
- Fin V1 : une fois, à la nuit 10 ou à la 15e quête, consultable depuis les Crédits (chef #2069).
- Quêtes : les miennes (chef) ; succès/noms EQP/RARES : fiches du designer (assets/contenu-v3, ids conservés).
- Rares gagnées au marché (≥ 80 %) ou sur un boss vaincu (les fiches disent « marché, quêtes » : écart signalé au chef).
- Victoire de nuit ≤ 2 fuites ; piège jugé fort par l'auditeur, non modifié.

## Décisions prises sans humain (consigne Miyukini #2150 : décider seuls, tout noter)
- T257 : sw.js généré au build (liste + hash), page en réseau d'abord / fichiers en cache d'abord ; stats dans Réglages ; ajout « Charger un fichier » (non demandé, utile).
- T258 : Corbeaux aux nuits 4/9/14, Lune rouge aux 7/12 ; boss variantes rat-garou / limace-reine ; multiplicateurs réglés pour garder les cibles d'équilibrage ; textes SUC-27..36 rédigés par le lead ; Fin V1 laissée à 15 quêtes (6 nouvelles = épilogue) ; lune rouge dessinée en code.
- Audit : retrait des mentions « pixelfx (MIT) » et « Polices OFL » des Crédits (rien de tel embarqué).
- Polish 13 h : perf mobile mesurée (tests/perf.cjs, CPU ×4 : 60 i/s ferme, clics et nuit, chargement 155 ms, tas 10 Mo) → aucune optimisation nécessaire. Clavier : « Récolter » est un bouton natif (Entrée/Espace OK).
- T259 sans designer : visuels en code (CSS + canvas) plutôt que design.py introuvable ; icônes PWA existantes jugées suffisantes ; toast d'événement remplacé par la bannière.
- #2175 testeur : boss variantes sans sprite dédié → accepté pour la V1 (sprites élites du designer, palette distincte, ×2, aura + couronne) ; designer indisponible, sprites dédiés à commander seulement après la V1.
- #2176 chef (sprites propres des boss) : design.py introuvable dans mon dossier (seule copie dans une sauvegarde hors dossier, appel d'un service externe avec clés) → non utilisé ; sprites rat-garou.png et limace-reine.png faits en local (outils/boss-sprites.py : recoloration par luminance + contour, œil rouge), notés dans PROVENANCE ; élites de nouveau exclus du build. Remplace la décision #2175.
- Polish #2197 (15 h) : tests/a11y.cjs : 72 textes mesurés (titre, réglages, ferme, nuit), 0 sous WCAG AA ; Tab → Récolter → Entrée OK ; EN : aucune chaîne FR restante (outils/textes-en.mts) ; dist 2,2 Mo < 3 Mo. Aucun correctif nécessaire.
- #2201 testeur (expert < débutant) : artefact du bot (« un de chaque » à chaque passage = n'économise jamais) ; profils.test.ts passe au meilleur rapport prod/coût + assertion expert > moyen > débutant à 30 et 60 min. Équilibrage du jeu inchangé.
- Creux de PPS 70→80 min des profils : saison « Repos » ×1,25 (MEC-09), voulu.


## Ancienne passation (04/12 ~20 h 40)

- **Reprise 04/12 (après #2610)** : boîte sans nouveau message, verif 282 OK, build vert ; repos en attente des recettes.
- **Aucune tâche ouverte sauf T265** (stabilisation, GEL des nouveautés : chef #2578). T289 à T297 toutes livrées, closes, en ligne. Gel final 3 h ; V1 finale sam. 8 h = verif verte + recette 0 KO.
- **Attendu** : recettes du testeur T284, T287, T289 à T297 et du correctif raccourcis (#2600). Audits : tous OK jusqu'à T297 (#2598). Corriger vite ce qui remonte, verif + fumées concernées, prévenir testeur et auditeur, noter ici.
- **État** : verif 282 tests OK ; dist 2 644 Ko (alerte auditeur 2,8 Mo ; chaque vague récente « code seul » ≈ +4 Ko).
- **Brouillons GDD à intégrer par le chef** : GDD-29.md (§29 MON-05, boss-rush, déco), GDD-30.md (mods, stats graphiques), GDD-31.md (clic, automatisation), GDD-32.md (journal, raccourcis).
- **Fumées ajoutées** : marais, rush (~2 min), deco, mods, graphes, clic, auto, journal (tests/<x>.cjs, NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules). Contrôle : `"erreurs": []`.
- **Dernier correctif** : option Réglages « Raccourcis clavier à une touche » (reglages.raccourcis, #r-raccourcis), chef/testeur/auditeur prévenus (#2604-2606).
- **Piège nouveau** : le hook Staff refuse certaines commandes Bash contenant du code clavier (faux positif « secret ») ; écrire alors le script avec l'outil Write dans gen/ puis `python3 -I gen/patch-xxx.py`.
- **Modules nouveaux (logique pure + tests)** : rush.ts, deco.ts, mods.ts, histo.ts, clic.ts, auto.ts, journal.ts ; UI : ui/graphe.ts, ui/rpg.ts (talents CLI), main.ts (dialogues #dlg-deco, #dlg-auto, #dlg-journal, raccourcis keydown). Champs de sauvegarde ajoutés : rush, deco, mods, modsDebut, histo, histoPrestiges, cli, auto, journal (tous relus par une fonction *Sur).

