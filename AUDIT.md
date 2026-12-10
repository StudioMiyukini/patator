# AUDIT Patator : passe finale T283 (5/12, 4 h 50), V1 finale de 8 h

## Passation (suivi-auditeur.md refusé : lecture seule, tout est ici)
**Fait** : passe finale T283 (LIVRABLE, 0 bloquant) ; revues UI T301 et T304 appliquées par le lead ; livraisons relues jusqu'à T313, #2606, #2762 ; T314/T315 (rangement) audit éclair OK (archives/, ARCHIVES.md, rien de supprimé, `patator/` et `dist/` intacts, aucun secret trouvé).
**En cours** : rien. `dist/` = 2 696 Ko (alerte chef 2,85 Mo, limite 3 Mo).
**Prochain pas** : si une livraison arrive avant 8 h, contrôle éclair (0 innerHTML/eval/URL de requête dans `src/` hors `vendor/`, champs de sauvegarde filtrés, poids, CSP), mise à jour d'AUDIT.md, message au lead et au chef.
**Pièges** : j'écris seulement AUDIT.md. Les `eq dire a,b` groupés n'arrivent pas au lead : envoyer au lead séparément.

## Verdict
**LIVRABLE** (retouches mineures, aucune bloquante).

## Bloquant
- Aucun.

## À corriger (mineur)
1. `Cache-Control` de `sw.js` : Cloudflare le sert en `max-age=14400`. Atténué par l'adresse versionnée `sw.js?v=` et le manifest `?v=` (#2762) ; reste à passer l'en-tête d'origine en `no-cache` dans `statique.mjs` (hors dossier du lead, responsable de la mise en ligne). Non vérifié en ligne.
2. `aria-label="Chargement…"` de `#chargement` (`index.html:24`) en dur en français.
3. Manifest : `id` facultatif ; paires d'images à deux hashs à confirmer.

## Contrôles de la passe finale
- **Code client** : 0 `innerHTML`, `insertAdjacent`, `eval`, `new Function`, `document.write` dans `src/` (hors `vendor/`) ; seule URL : constante d'espace de noms SVG (`ui/compagnon.ts:10`). DOM en `createElement`/`textContent`/`replaceChildren`.
- **`dist/`** : seules URL absolues : `og:url` et `og:image` (`dist/index.html:17-18`) et l'espace de noms SVG ; aucune ressource externe. CSP meta stricte (`default-src 'self'`, `script-src 'self'`, `style-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`). `gen/` absent.
- **Poids** : 2 696 Ko ; marge 0,15 Mo ; aucun fichier > 400 Ko.
- **Sauvegarde et migrations** : clé `patator.save.v1`, migration douce par défauts à l'absence (`sauvegarde.ts:47`), JSON corrompu mis de côté et téléchargeable en Blob `text/plain` (T305) ; champs en liste blanche, regex ou bornes dans `deserialiser()` ; `NOUVEAUTES` filtrée à l'import (`sauvegarde.ts:97`) ; import limité à 1 Mo ; clé d'interface `patator.raccourcis` en liste blanche hors sauvegarde. Aucune livraison de la nuit (T298 à T313) n'ajoute de champ de sauvegarde.
- **Service worker** : GET et même origine ; purge des anciens caches `patator-*` ; installation fichier par fichier (`allSettled`) ; navigation réseau d'abord.
- **Originalité et droits** : provenance dans `assets/PROVENANCE.md` (173 lignes) ; 0 nom de jeu ou de marque (seul commentaire « Diablo II » dans `vendor/mge/engine/levelgen.ts:4`, hors build) ; notes de version et succès SUC-45 à SUC-54 originaux ; licence : usage non commercial (Miyukini).
- **Accessibilité** : `lang="fr"`, `aria-label`, tablist/tab/tabpanel, `aria-live`, `<dialog>` natifs (confirmations en `showModal`), réglages en `fieldset`/`legend`, raccourcis désactivables (WCAG 2.1.4), ⚙ traduisible, boutons emoji avec `aria-label` et `title` FR/EN (annoncé par le lead), reduced-motion, `:focus-visible`, texte 130 %, contraste élevé, daltonien ; contrastes mesurés par le lead (non relancés par moi). Tailles tactiles ≥ 44 px sur les captures.

## Livraisons relues sans bloquant
T217 à T259, lots #1849, #2176, T266, A à S, T292 à T299, T302, T305, T306, T308, T310, T311, T313, correctif #2606 (raccourcis), #2762 (sw.js), retouches UX (#2666, #2678, T304).

## Revues UI/UX
- T301 (10 recommandations) : 1, 2, 3, 5, 6, 7, 8 appliquées ; 4, 9, 10 écartées et justifiées (`GDD-34.md` §34.2).
- T304 (8 recommandations) : 1 à 7 appliquées, la 8 déjà conforme.

## Non vérifié par moi (lecture seule)
Tests du lead non relancés ; fps et mémoire mobile ; en-têtes HTTP en ligne ; textes EN relus par sondage ; équilibrage des ajouts ; budgets de terroir et de maîtrises.

## À noter (accepté)
- Plafonds et budgets de sauvegarde modifiables en local (jeu hors ligne, sans classement en ligne) ; `decoSur` accepte un ornement non débloqué (cosmétique) ; plafond de graines Rush par semaine modifiable en sauvegarde locale.
- Sons générés par WebAudio ; `.ogg` optionnels même origine avec repli ; aucune police embarquée (écart à la charte Baloo 2 / Nunito accepté, repli système).
