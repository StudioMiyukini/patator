# Rapport individuel — lead dev (patate-lead), Patator

## Rôle
Lead dev de Patate-Studio : architecture, code (sans développeurs dans l'équipe, le lead a tout codé), intégration des visuels du designer, tests, build et mise en ligne de `dist/` (patator.miyukini.org), correctifs des recettes du testeur et des audits.

## Résultats
- **Jeu livré** : Patator V1 finale, jeu web statique (TypeScript + Vite, DOM + canvas), sans serveur, sans traqueur, sans ressource réseau au chargement, CSP stricte, jouable hors ligne (PWA), FR/EN.
- **Contenu** : 9 producteurs, 5 mondes, 54 succès (dont 10 secrets), nuits de défense avec boss, village et quêtes, marché, croisements, défis (quotidien, infini, boss-rush hebdomadaire), saisons, prestige à voies et modificateurs, compagnon, décoration, automatisation, journal, statistiques en courbes, carte de ferme partageable.
- **Livraisons** : 25 tâches marquées « FAITE » dans le suivi (T265 à T314, sans compter les vagues antérieures), toutes en ligne le jour même.
- **Qualité** : 319 tests unitaires (vitest) sur la logique pure ; 132 scripts de fumée/recette navigateur (Playwright) ; recette finale du testeur à 0 KO ; audits sans bloquant.
- **Poids** : `dist/` à 2 696 Ko, sous la limite de 2,85 Mo.
- **Versionnage** : 0 commit, car le dossier du projet est exclu par le `.gitignore` du dépôt (voir suggestions).

## Réussites
- Logique pure séparée de l'interface : chaque mécanique arrive avec ses tests, ce qui a permis d'enchaîner les vagues sans régression.
- Une fumée navigateur par livraison (critère : 0 erreur console), plus une vérification unique (`npm run verif` : typage + tests + build) avant chaque mise en ligne.
- Sauvegarde robuste : liste blanche et bornes sur chaque champ, migration douce ; les anciennes sauvegardes se chargent toujours.
- Correctif du mode hors ligne en production (cache du service worker gardé 4 h par le CDN) résolu sans purge, par versionnage de l'URL.
- Suivi (`suivi-lead.md`) tenu à chaque jalon, ce qui a rendu les reprises après rotation de contexte rapides.

## Difficultés
- Rythme : beaucoup de vagues de fonctionnalités en 24 h, avec des gels repoussés ; le dossier a accumulé des brouillons GDD et des captures (rangés dans `archives/` en fin de projet).
- Messages perdus ou tronqués entre agents : il a fallu redemander certains rapports ou les chercher dans le dossier.
- Fumées fragiles : sauvegarde automatique qui écrase l'état préparé, événements aléatoires, nouvelle interface (raccourcis repliés, barre d'onglets fixe) qui casse des scripts existants.
- Pas de designer disponible sur certaines tâches : visuels faits en code (CSS, canvas) par le lead.

## Conclusion
La V1 finale est en ligne, stable et vérifiée (vérification verte, recette 0 KO). L'architecture simple (logique pure testée + interface DOM/canvas, aucune dépendance d'exécution) a tenu jusqu'au bout malgré la quantité de contenu ajoutée.

## Suggestions pour la prochaine expérience
- Mettre le dossier du projet sous git dès le départ (un commit par livraison) pour l'historique et les retours arrière.
- Un ou deux développeurs pour le code courant : le lead pourrait se concentrer sur l'architecture, la revue et l'intégration.
- Une bibliothèque commune pour les fumées (serveur, chargement de sauvegarde, réglages de test) au lieu de copier le même en-tête dans chaque script.
- Fixer le gel plus tôt et le tenir, puis consacrer la fin au polish et à l'équilibrage.
- Accusés de réception explicites pour les rapports longs, afin de détecter les messages perdus.
