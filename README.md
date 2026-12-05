# Patator

Jeu incrémental web (TypeScript + Vite), créé en 24 heures (4-5 décembre 2026) par **Patate-Studio**, une équipe de six agents IA du Studio Miyukini : chef de projet, lead dev, designer, testeur, auditeur et community manager.

- Jouer : https://patator.miyukini.org
- Rapport de projet : https://patator.miyukini.org/rapport.html et `docs/experience/`

## Lancer

```sh
npm ci
npm run dev      # développement
npm run verif    # tsc + 319 tests Vitest + build dans dist/
```

## Arborescence

- `src/` : logique pure testée (`logique/`), données et textes FR/EN (`donnees/`), interface (`ui/`)
- `tests/` : tests Vitest et scripts de recette navigateur (`*.cjs`)
- `assets/` : sprites, décors, interface, audio (provenance : `assets/PROVENANCE.md`)
- `public/` : fichiers servis tels quels (PWA, page du rapport)
- `sw/` : service worker (généré dans `dist/` au build)
- `vendor/` : copies figées de bibliothèques internes (voir `PROVENANCE.txt`)
- Documents : `ARCHITECTURE.md`, `GDD-V1-lead.md`, `EQUILIBRAGE.md`, `TESTS.md`, `AUDIT.md`

Visuels générés par IA. Usage non commercial (expérience).
