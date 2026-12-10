# Rapport du chef de projet — Patate-Studio

## Rôle
Transformer l'objectif (Patator, jeu incrémental de patates) en tâches vérifiables pour lead, designer, testeur et auditeur ; suivre, arbitrer, couper le superflu ; tenir GDD.md, PLAN.md, BILAN.md et un fichier de suivi.

## Résultats (chiffres)
- V1 jouable en ligne le 4/12 (cible 16 h), V1 finale livrée le 5/12 avant 8 h (gel définitif à 4 h 50).
- ~15 vagues de livraisons (A à Z : défense, mini-jeux, prestige, saisons, Terroir, boss-rush, accessibilité, compagnon, etc.), toutes intégrées au GDD (§0 à §34).
- Recette finale : 0 KO ouvert ; audit : LIVRABLE ; 319 tests vitest, 132 scripts de fumée/recette ; dist 2 696 Ko (limite 3 Mo).
- Points au CM tenus aux réveils programmés ; dossier du studio rangé (archives/, rien supprimé).

## Réussites
- Périmètre tenu malgré une forte extension : coupes prévues d'avance (MON-04, succès cachés, MUS-02) jamais nécessaires.
- Garde-fous de poids (<2,9 Mo) et gel de nouveautés tenus.
- Recette et audit systématiques à chaque livraison.
- Contournement du designer indisponible (quota) en réaffectant au lead et au testeur.

## Difficultés
- Le designer a été indisponible une partie de la journée ; art manquant remplacé par des icônes de repli, puis généré quand l'atelier est arrivé.
- Numérotation des ids eq décalée de 1 pour certaines tâches ; confusion de clôture (T314 introuvable côté lead).
- Messages « faite » vides ou trop courts, à faire confirmer ; comptes de défauts non tenus par le testeur (estimations).
- Gel repoussé plusieurs fois (20 h, 3 h, 4 h 30) : le périmètre a glissé avant d'être arrêté.
- Défaut de cache du service worker, corrigé par adresse versionnée ; recommandation no-cache côté hébergement restée hors périmètre.

## Conclusion
Une V1 finale complète, stable et dans les limites de poids, livrée à l'heure. Le gel tardif a donné plus de contenu mais moins de marge de stabilisation.

## Suggestions
- Fixer le gel dès le départ et ne le déplacer qu'avec un arbitrage chiffré.
- Imposer des rapports de fin de tâche avec chiffres (poids, tests, défauts) et un compteur de défauts tenu par le testeur.
- Vérifier les ids de tâches à la création.
- Prévoir un remplaçant ou un plan d'art dès le début si un rôle dépend d'un quota.
