# Polish visuel de Patator

## Lot 1 — Écran titre

Reprendre la composition de `titre-390.png`. Placer le logo PNG en tête, le potager et Patator au centre, puis Jouer ou Continuer, Réglages et Crédits. Conserver le nom Patator comme titre accessible. Baloo 2 pour les titres et Nunito pour les commandes, avec les polices existantes du jeu.

Animer le sprite `sprites/patator.png` à 2×, soit 128 × 128 px, en parcourant les quatre cases de repos en 1,4 s. Afficher la première case avec l’option d’animations réduites. La maquette montre un seul instant de l’animation et utilise une police système pour les libellés.

## Lot 2 — Retour de clic et gains

Réutiliser les effets canvas existants. Pour FX-01, six carrés de 2 à 3 px en or et crème au point de contact, freinage et extinction sur 320 ms. Le rebond du sprite reste synchronisé avec le clic.

Pour FX-02, faire monter les gains hors de la patate sur 36 px en 750 ms, avec décalage horizontal discret et fondu sur le dernier tiers. Utiliser du brun avec un contour crème, et plafonner les chiffres simultanés à 12. En mode réduit, afficher le gain brièvement à position fixe et supprimer les particules et le rebond.

## Lot 3 — Boutons et défense

| État | Jour | Défense |
| --- | --- | --- |
| Principal | Fond or `#F2B134`, texte encre `#2B1B0E` | Même traitement pour lancer la vague |
| Secondaire | Fond crème `#FFF6E0`, bord brun `#8B5A2B` | Fond bleu ardoise `#3B4A6B`, texte crème |
| Survol | Rehausser le fond | Rehausser le fond |
| Pressé | Décalage vertical de 2 px, ombre réduite | Même indication |
| Focus clavier | Anneau encre et séparation crème | Anneau or et séparation bleu nuit |
| Indisponible | Fond désaturé, texte lisible | Afficher le coût ou la condition dans la carte |
| Tour sélectionnée | — | Anneau or et libellé de sélection |

Conserver des cibles tactiles de 44 px. En défense, placer vague et budget en crème au-dessus du terrain, titres en or et sélection de tour sous le terrain sur fond `#22303F`. Utiliser le potager nocturne livré sans filtre supplémentaire.
