# Bilan chiffré — Patator V1 finale (Patate-Studio, 4→5 déc. 2026)

| Mesure | Valeur | Source |
|---|---|---|
| Tâches créées (ids eq) | ~316 (T1→T316) | eq taches |
| Livraisons jouables en ligne | 26 lettres (A→Z) + vagues 1-4 + passes UX/UI n°1→7 + correctifs | suivi-chef.md |
| Tests automatisés (vitest) | 319 verts (121 au 1er jalon ; 144 à 16 h) | testeur |
| Poids de dist | 2 696 Ko (limite 3 Mo ; 2 Mo au 1er jalon) | lead, audits | ; T314 : 2 696 Ko avant et après (PNG déjà optimaux)
| Audits | à chaque livraison + passes 12/16/20 h, 4 h 50 : LIVRABLE, 0 bloquant | AUDIT.md |
| Recettes finales | 0 KO (T282), 360/390/1366, PWA, anciennes sauvegardes | testeur |
| Playtests simulés | durée 110-127 min (débutant/moyen/expert), endurance 60 min : sauvegarde 2,5→5,3 Ko, 60 i/s | TESTS.md |
| Revues UX | 4 (T300, T303, T309, T312) : 10→8→4→0 frictions | UX-T3xx.md |
| Langues | FR/EN, 1051 clés alignées | testeur |
| GDD | ~613 lignes, §0→34 avec identifiants | GDD.md |

## Contenu livré
Ressource patates, producteurs et synergies (SYN), prestige à voies (VOI) et Terroir, défis et défi du jour, mini-jeux MJ-01→08, nuits et boss, Défi infini, boss-rush, mondes MON-03→05, variétés/croisements, saisons et fêtes, bestiaire et titres, maîtrises, économie (purée, cours, contrats), compagnon Pépin, succès (dont secrets), décoration, journal, statistiques graphiques, accessibilité (texte, contraste, daltonisme, raccourcis), export/import, hors ligne PWA, carte de ferme partageable.

## Décisions marquantes
Coupe graphique levée quand l'atelier gen est arrivé ; gel avancé puis reculé selon la marge de poids ; défaut sw.js (cache Cloudflare) corrigé par adresse versionnée ; rendements décroissants des revues UX = arrêt des passes.

## Limites connues
Sons et usage réel au doigt non testés en headless ; bannière de nuit en mouvement réduit non vérifiée ; playtests simulés (pas de joueur humain) ; purge de sw.js côté Cloudflare facultative.
- Publications : compilées dans com/publications-cm.md (statuts ; pas de statistiques d'audience disponibles via l'API).

## Chiffres du testeur et du lead (5/12, 7 h 30)
- Recette éclair après T314 : OK (vitest 319, fumée, recette, PWA, 360/390/1366, anciennes sauvegardes). 1 KO transitoire (404 script SW), non reproduit en 2 relances.
- 132 scripts .cjs, 9 fichiers vitest ; ~25 livraisons recettées ; 0 KO ouvert ; ~40 mentions KO corrigées (estimation, comptes exacts non tenus).
- Endurance 60 min (T296) ; revues UX T300/303/309/312 ; playtests de 10 min simulées.
- Lead : 25 livraisons notées faites ; dossier patator hors dépôt git (.gitignore).
