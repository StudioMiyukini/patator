# Fin de V1

Utiliser `decor/fin-v1.webp` (780 × 390) en tête, au ratio 2:1, avec le groupe de personnages visible. Sous l’illustration, afficher le titre « Belle récolte ! » / “Great harvest!” puis les statistiques dans un panneau crème. Un bouton « Continuer à jouer » / “Keep playing” ferme l’écran.
Maquette à l’échelle 2× d’un écran de 390 px dans `revue/fin-v1-maquette.webp`. Les tirets figurent les données de partie. La maquette raster utilise Lato, disponible localement.

| Libellé français | Libellé anglais | Valeur |
| --- | --- | --- |
| Patates récoltées | Potatoes harvested | `cumul` de la saison |
| Nuits gagnées | Nights won | `nuits` |
| Variétés découvertes | Varieties discovered | `varietes.length + rares.length`, sur 24 |
| Quêtes terminées | Quests completed | `quetes.length`, sur 15 |

Titres Baloo 2, chiffres et libellés Nunito. Encre #2B1B0E sur crème #FFF6E0, bordures brun #8B5A2B, action or #F2B134. Deux colonnes de statistiques à 390 px, libellé sous chaque chiffre. À la fin de la saison, lire les statistiques avant la réinitialisation de la sauvegarde. Réutiliser le formatage numérique du jeu. L’illustration et les statistiques se succèdent dans le même ordre de lecture.
