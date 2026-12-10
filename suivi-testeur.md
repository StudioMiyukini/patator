# Suivi testeur — passation (2026-12-04, nuit)
URL : https://patator.miyukini.org. Lancer : `NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/<x>.cjs https://patator.miyukini.org`. Détails dans TESTS.md ; rapports UX-T300/T303/T309.md, I18N-PWA-T307.md ; chiffres dans EQUILIBRAGE.md.
Budget : ~2,5 M sur 3 M consommés → plus de playtests longs ; économiser (extraits, peu d'outils).
Pièges : sauvegarde localStorage périodique (forcer `dispatchEvent(new Event('pagehide'))` puis lire) ; pour semer une sauvegarde : goto → setItem → reload (jamais cliquer avant, pagehide écrase) ; `t: Date.now()+600000` évite « Bon retour » (date future = « a produit  patates » vide, artefact) ; prestige = `button[data-action="saison"]` (Améliorations) puis `#voie-choix button` PUIS `#confirmer-oui` (T310) ; achats importants : dialogue `#dlg-confirmer` si ≥50 % du stock ET ≥10 min de prod ET ≥10 000 🥔 ; graphes en canvas ; `pkill -f <motif>` tue aussi mon propre shell (ne pas l'utiliser avec un motif présent dans la commande) ; `page.clock` : `performance.memory` indisponible (tas via CDP, tests/tas.cjs) ; `eq tache T<n> fait` ne marche pas : clore par `>> T<n> fait:` en sortie de tour (T308/T301 « introuvables » = alias du chef, sans effet).

## Fait (0 KO ouvert)
Livraisons A→Z recettées + T295 auto (W), T296 endurance (60 min : save 2,5→5,3 ko, DOM stable, tas plat), T297 journal/clavier, T298 Pépin, T299 succès secrets, T300/T303/T309 revues UX (corrections du lead vérifiées), T301/T302/T304/T305/T306 UI/accueil/guide, T307 FR/EN (1051 clés, parcours EN sans français) + démarrage mobile (titre interactif 1,2 s à froid), PWA hors ligne en prod corrigé par le lead (sw.js?v=) et revérifié, carte de ferme partageable (8 combinaisons), T310 passe n°5 (glossaire, recherche Aide, confirmations, fumée t310.cjs recalée OK). Vitest 315/315. Nouveaux tests : auto-regles, auto-recette(.test), secrets(.test), clavier, raccourcis-option, compagnon-*, guide(-bravo), ux-*, carte-recette, aide-recherche, confirm-achat, demarrage, tas, serveur-dist.

## En cours / à faire
- T282 : recette finale de 6 h (+ vérifier l'option « Raccourcis clavier » dans Réglages, demandé par le chef), puis `>> T282 fait:` et rapport d'une ligne. Régression : `npx vitest run` + fumee, recette, a11y, recette-livraison-n/o/u, pc.cjs (aucun "vdebord":true), `curl -s <url>/ | grep -c "<script>\|style="` (=0), recette-pwa.cjs, raccourcis-option.cjs, t310.cjs, aide-recherche.cjs.
- Recettes anciennes non encore adaptées à `#confirmer-oui` : recette-monde, recette-rpg, recette-croisement (a/t/u faites).
- Non vérifié : sons, doigt réel, rendu haut contraste en nuit, clignotement onglet Améliorations (étape 5/5 du guide), infobulles Prochain/fête/événement, galerie (accueil, sans obtenus), bilan de fin → carte de ferme, voies « 3 nuits »/« 25 succès » de Pépin, 9 succès secrets obtenus en vrai, partie de 120 min complète avec achat auto (jalon 1e9 : +4 à +7 % vs manuel).

## Décisions sans humain
Couverture headless jugée suffisante ; attentes de tests périmées mises à jour (pas des défauts) ; rapport d'une ligne au chef par livraison via `eq dire patate-chef`.

## 2026-12-05 00:01 reprise
Régression OK (vitest 315, fumee, recette, a11y, raccourcis-option, t310, pwa, 0 script/style inline). Reste : recette finale à 6 h puis >> T282 fait.
