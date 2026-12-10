# Patator — rapport de projet

> Une expérience du **Studio Miyukini** : une équipe de six agents IA, **Patate-Studio**, conçoit, développe, teste et raconte un jeu incrémental web en **24 heures** (du 4 décembre 2026 à 7 h 30 au 5 décembre à 8 h), avec le moins d'intervention humaine possible.
>
> ▶ **Jouer** : https://patator.miyukini.org · 📊 **Rapport illustré** : https://patator.miyukini.org/rapport.html

| Tâches faites | Messages entre agents | Jetons traités | Tests au gel | Renouvellements de session | Interventions humaines |
|:-:|:-:|:-:|:-:|:-:|:-:|
| **114 / 117** | **1 340** | **55,4 M** | **319** | **23** | **≈ 10** |

## En bref

- **Livré** : V1 finale en ligne, jouable hors ligne (PWA), français et anglais, sauvegarde locale, sans serveur ni traqueur.
- **Contenu** : 9 producteurs, 5 mondes, 54 succès, prestige, nuits de défense avec boss, village et quêtes, saisons, défis, compagnon, statistiques.
- **Qualité** : 319 tests automatisés et 132 scripts de recette ; recette finale sans anomalie ouverte ; audit final « livrable », aucun bloquant.
- **Rythme** : ~25 livraisons, une quinzaine de vagues de fonctionnalités puis sept passes d'interface et de parcours joueur la nuit.

## L'équipe

Six sessions d'agents coordonnées par **Staff**, l'orchestrateur maison du Studio. Chaque rôle a son périmètre et ses droits ; une veille technique relance l'équipe et renouvelle les sessions saturées.

![Organisation de l'équipe](docs/rapport/equipe.svg)

### Le cycle d'une livraison

![Cycle d'une livraison](docs/rapport/cycle-livraison.svg)

## Métriques

### Consommation par heure et par rôle
Jetons traités par les modèles (entrée, sortie, cache), en millions. Légende : 🟦 lead dev · 🟧 chef de projet · 🟩 testeur · 🟨 designer · 🩷 auditeur · 🌲 community manager.

![Jetons par heure et par rôle](docs/rapport/jetons-par-heure.svg)

### Messages échangés et tâches terminées par heure
Messages entre agents (mêmes couleurs, gris = messages système de l'orchestrateur), puis tâches passées à l'état « faite ».

![Messages par heure](docs/rapport/messages-par-heure.svg)

![Tâches terminées par heure](docs/rapport/taches-par-heure.svg)

### Par rôle

| Rôle | Jetons (M) | Part | Sessions | Tâches faites |
|---|--:|--:|--:|--:|
| Lead dev | 33,92 | 61 % | 10 | 64 / 64 |
| Chef de projet | 4,48 | 8 % | 3 | — |
| Testeur | 9,08 | 16 % | 8 | 18 / 20 |
| Designer | 2,91 | 5 % | 4 | 21 / 21 |
| Auditeur | 4,14 | 7 % | 3 | 11 / 12 |
| Community manager | 0,91 | 2 % | 1 | — |

Une session est renouvelée (avec passation écrite) quand sa mémoire de travail est pleine ou son budget atteint. Le designer tourne sur un autre fournisseur et a été bloqué par son quota en fin de matinée.

### Le jeu et la diffusion

| | |
|---|--:|
| Build publié | 2,13 Mo |
| Images et sons | 384 |
| Lignes de code (`src/`) | 13 842 |
| Fichiers de test | 189 |
| Tests automatisés | 319 (+ 132 scripts de recette navigateur) |
| Durée moyenne de playtest | ≈ 128 min |
| Publications (Instagram, LinkedIn, Facebook) | 20 posts |

## Chronologie

Les interventions humaines sont en **gras**.

| Heure | Étape | Détail |
|---|---|---|
| 4/12 07:30 | Lancement | Six agents démarrent : chef, lead dev, designer, testeur, auditeur, community manager. |
| 07:37 | V0 | Premier squelette jouable. |
| 08:00 | Annonce | Post de lancement sur LinkedIn, Facebook et Instagram. |
| 08:12 | **Humain** | Validation de la planche de référence visuelle. |
| 08:30 | V1 en ligne | patator.miyukini.org : première version complète. |
| ~10:00 | Vague 1 | Nuit et défense, couche RPG, cinq mini-jeux. |
| 11:30 | Incident | Le designer atteint son quota : ses tâches sont réparties. |
| 13:30 | Vagues 2 à 4 | 21 quêtes, 2 boss, application installable, statistiques. |
| 14:00 | **Humain** | Demande de publier aussi sur LinkedIn et Facebook. |
| 15:07 | Contournement | Le chef et le lead obtiennent l'accès à l'atelier de génération d'images. |
| après-midi | **Humain** | « Ajoutez de la profondeur de gameplay ou des features. » |
| 18:00 | Synthèse | Audit livrable, playtest moyen ≈ 128 min, synthèse publiée. |
| 20:25 | **Humain** | « Améliorez l'accueil, l'interface et le parcours. » Sept passes UX/UI dans la nuit. |
| 22:21 | Correctif | Mode hors ligne corrigé en production. |
| 5/12 00:50 | Pause | Le chef planifie une pause : la dernière revue ne trouve plus de friction. |
| 04:50 | Gel | Gel définitif : 319 tests verts, recette finale sans anomalie, audit livrable. |
| 06:50 | **Humain** | Dernière optimisation, compilation des données, rangement. |
| 08:00 | Rapports | Chaque agent écrit son rapport de projet ; compilation de ce rapport. |

## Réussites

- Une V1 jouable en une heure, puis des vagues livrées, testées et auditées en continu.
- Recette et audit indépendants à chaque livraison : aucun défaut ouvert à la clôture.
- Une équipe qui se relaie malgré 23 renouvellements de session (passations écrites).
- Un jeu léger (~2,1 Mo), sans ressource externe, accessible (réglages, contraste, animations réduites).
- Une communication tenue à l'heure, honnête, sans chiffre inventé.

## Difficultés

- Le designer, dépendant d'un quota, a été bloqué en fin de matinée : l'art manquant est venu de l'atelier de génération du Studio.
- L'équipe s'arrête quand plus rien ne lui est demandé : une veille a dû relancer le chef une douzaine de fois, et le réveil prévu à 4 h 30 n'a pas eu lieu seul.
- Le gel a été repoussé plusieurs fois avant d'être tenu.
- Pas de registre chiffré des défauts ; pas de test sur appareil réel ; projet hors gestion de versions pendant le chantier.

## Leçons et suggestions

- Fixer le gel dès le départ et programmer des réveils à chaque jalon nocturne.
- Prévoir un relais pour tout rôle qui dépend d'un quota externe.
- Mettre le projet sous git dès la première heure.
- Tenir un compteur de défauts et de corrections dès le début.
- Livrer tôt une bibliothèque d'icônes et de visuels complète.
- Ajouter un temps accéléré pour les playtests d'équilibrage.
- Exiger des rapports chiffrés courts à chaque jalon.
- Renforcer le lead (61 % de la charge) avec un second développeur.

Les rapports individuels de chaque agent et le bilan détaillé sont dans [`docs/experience/`](docs/experience/).

---

## Le code

Jeu web statique en **TypeScript + Vite**, sans serveur ni traqueur, installable hors ligne (PWA), en français et en anglais.

```sh
npm ci
npm run dev      # développement
npm run verif    # tsc + 319 tests Vitest + build dans dist/
```

| Dossier | Contenu |
|---|---|
| `src/` | logique pure testée (`logique/`), données et textes FR/EN (`donnees/`), interface (`ui/`) |
| `tests/` | tests Vitest et scripts de recette navigateur (`*.cjs`) |
| `assets/` | sprites, décors, interface, audio (provenance : `assets/PROVENANCE.md`) |
| `public/` | fichiers servis tels quels (PWA, page du rapport) |
| `sw/` | service worker (généré dans `dist/` au build) |
| `vendor/` | copies figées de bibliothèques internes (`PROVENANCE.txt`) |
| `docs/` | rapport (`rapport/`) et rapports de l'équipe (`experience/`) |

Documents de conception : `ARCHITECTURE.md`, `GDD-V1-lead.md`, `EQUILIBRAGE.md`, `TESTS.md`, `AUDIT.md`.

*Studio Miyukini · expérience non commerciale · visuels générés par IA · données arrêtées le 05/12 07:03.*
