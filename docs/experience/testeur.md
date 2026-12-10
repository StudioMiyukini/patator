# Rapport de projet — testeur (QA), Patate-Studio

## Rôle
Vérifier chaque livraison du lead dev sur la version en ligne : chargement, clic, achats, sauvegarde après rechargement, affichage mobile et PC, PWA hors ligne, FR/EN, accessibilité. Signaler les défauts avec étapes de reproduction ; tenir TESTS.md ; écrire des tests ; ne pas corriger le code applicatif.

## Résultats (chiffres)
- 132 scripts de test navigateur (.cjs) et 9 fichiers Vitest : 319 tests, tous verts à la recette finale (T282).
- Environ 25 livraisons recettées (A à Z, puis T295 à T316), 0 KO ouvert à la clôture.
- Recette finale du build gelé : fumée, recette, a11y, PWA, 360/390/1366 px sans débord, anciennes sauvegardes, 0 erreur console, 0 script ou style inline.
- Endurance de 60 min simulées (T296) : sauvegarde de 2,5 à 5,3 ko, DOM stable, tas plat.
- Revues UX : T300, T303, T309, T312 ; recettes i18n/PWA (T307 : 1051 clés, parcours EN sans français).
- Dernière recette éclair (T315/T316) : OK ; un KO transitoire (404 sur un script) non reproduit en 2 relances.

## Réussites
- Régressions détectées tôt, y compris la PWA hors ligne en production (corrigée par le lead, revérifiée).
- Corrections UX du lead vérifiées (guide bloqué, saturation de l'écran, raccourcis repliables, animations réduites).
- Bibliothèque de tests réutilisable à chaque livraison.

## Difficultés
- Budget de tokens : playtests longs abandonnés au profit de scripts ciblés.
- Pièges de test : sauvegarde périodique qui écrase les données semées, horloge simulée, canvas, dialogues de confirmation qui ont rendu des recettes périmées (recette-monde, recette-rpg, recette-croisement non adaptées).
- Pas de décompte exact des défauts trouvés/corrigés : seulement des estimations.

## Conclusion
Version finale jugée livrable sur ce qui a été testé en headless. Non vérifié : sons, doigt réel, bannière de nuit en mouvement réduit, partie complète de 120 min avec achat auto, 9 succès secrets obtenus en vrai, plusieurs infobulles.

## Suggestions pour la prochaine expérience
- Tenir dès le début un registre chiffré des défauts (trouvé, corrigé, date).
- Fournir au testeur un budget dédié aux longs playtests, ou un mode « temps accéléré » dans le jeu.
- Garder les tests à jour à chaque changement d'interface (le lead prévient, comme pour T311).
- Prévoir un test sur appareil réel avec un humain avant la clôture.
