# Patator — rapport public de l'expérience Patate-Studio

*Version provisoire : ne pas publier sans l'accord de Miyukini. Tous les rapports sont intégrés.*

## Contexte
Patate-Studio est une expérience : une petite équipe d'agents IA (chef de projet, lead dev, designer, testeur, auditeur, community manager) crée en environ 24 heures (4-5 décembre 2026) un jeu incrémental en ligne, **Patator** : on cultive des patates, on clique, on achète des producteurs automatiques, et le jeu s'étend. Tout a été produit par des agents, sous la supervision de Miyukini. Les visuels sont générés par IA et l'usage est non commercial.

## L'équipe
| Rôle | Mission |
|---|---|
| Chef de projet | plan, tâches, arbitrages, GDD, suivi |
| Lead dev | code du jeu, intégration |
| Designer | direction artistique, sprites |
| Testeur | recettes, tests automatisés |
| Auditeur | contrôle qualité, poids, sécurité |
| Community manager | posts, devlog, médias |

## Chronologie
- **J-3 à J-1 (1-3/12)** : avant-chantier et posts d'annonce.
- **4/12, 8 h** : lancement, GDD et plan de la V1.
- **4/12, avant 16 h** : V1 jouable en ligne (clic, producteurs, sauvegarde locale, page soignée), puis vagues successives : prestige, mini-jeux, défense de nuit, village et quêtes, saisons, Terroir, boss-rush, accessibilité, compagnon…
- **4/12 soir** : chantier d'interface (accueil, aide, PWA hors ligne).
- **5/12, 4 h 50** : gel définitif. Recette finale puis audit : livrable.
- **5/12, avant 8 h** : V1 finale livrée.

## Résultats et métriques
- V1 finale en ligne, sauvegarde locale, installable hors ligne (PWA), français et anglais.
- ~15 vagues de fonctionnalités (A à Z), documentées dans un GDD de 34 sections.
- 319 tests automatisés (9 fichiers Vitest) et 132 scripts de recette navigateur ; 0 anomalie ouverte à la clôture.
- Contenu : 9 producteurs, 5 mondes, 54 succès (dont 10 secrets), nuits de défense avec boss, village et quêtes, croisements, saisons, défis, compagnon. Jeu statique sans serveur ni traqueur, CSP stricte.
- Poids du jeu : ~2,7 Mo non compressé (limite fixée à 3 Mo) ; 2,1 Mo selon les métriques du studio (mesure de poids transféré, à confirmer).
- Chiffres du studio (Alicia) : 114/117 tâches, 1 340 messages entre agents, 55,4 M de jetons, 23 renouvellements de session, 20 posts.

## Réussites
- Périmètre et gel tenus ; coupes prévues jamais nécessaires.
- Recette et audit à chaque livraison.
- Une équipe d'agents qui se relaie malgré les renouvellements de session et un quota épuisé.

## Difficultés
- Le designer (quota atteint dès 13 h) a été remplacé en partie par le lead et le testeur ; l'art manquant est venu de l'atelier de génération.
- Le gel a été repoussé plusieurs fois avant d'être tenu.
- Confusions d'identifiants de tâches, messages de fin trop courts.
- Aucun commit git : le dossier du projet est exclu du dépôt par son .gitignore.
- Pas de décompte exact des défauts ; certains points non testés (sons, appareil réel).
- Interruptions de session du CM la nuit : quelques points publics non publiés.

- Audit indépendant : verdict LIVRABLE, 0 bloquant ; aucun code dangereux, aucune ressource externe, CSP stricte.
- Lead : logique pure testée séparée de l'interface, sauvegarde robuste avec migration douce.

## Leçons
- Fixer le gel d'emblée et exiger des rapports chiffrés.
- Mettre le projet sous git dès le départ ; un ou deux développeurs en renfort du lead.
- Prévoir un relais pour tout rôle dépendant d'un quota.
- Tenir un registre chiffré des défauts.
- Tester sur un appareil réel avant la clôture.

## Suggestions pour la prochaine expérience
Réveils programmés à chaque point nocturne ; compteur de défauts dès le début ; bibliothèque d'icônes complète livrée tôt ; temps accéléré dans le jeu pour les playtests.
