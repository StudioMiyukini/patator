# EQUILIBRAGE (généré par tests/equilibrage.test.ts)

## Producteurs : coût du 1er, du 10e, du 25e ; amortissement (s) = coût/prod

| id | base | prod/s | n=0 | n=10 | n=25 | amort. 1er | amort. 25e |
|-|-|-|-|-|-|-|-|
| OBJ-01 | 15 | 0.3 | 15 | 61 | 494 | 50 | 1433.3 |
| OBJ-02 | 100 | 3 | 100 | 405 | 3292 | 33.3 | 954.3 |
| OBJ-03 | 600 | 24 | 600 | 2428 | 19752 | 25 | 715.7 |
| OBJ-04 | 20000 | 141 | 20000 | 80912 | 658380 | 141.8 | 4060.3 |
| OBJ-05 | 130000 | 780 | 130000 | 525923 | 4.28e+6 | 166.7 | 4770.9 |
| OBJ-06 | 255000 | 1500 | 255000 | 1.03e+6 | 8.39e+6 | 170 | 4866.3 |
| OBJ-07 | 1.25e+6 | 7000 | 1.25e+6 | 5.06e+6 | 4.11e+7 | 178.6 | 5111.6 |
| OBJ-08 | 6.50e+6 | 32000 | 6.50e+6 | 2.63e+7 | 2.14e+8 | 203.1 | 5814.5 |
| OBJ-09 | 3.20e+7 | 150000 | 3.20e+7 | 1.29e+8 | 1.05e+9 | 213.3 | 6106.7 |

## Améliorations (coût)
UPG-01=100, UPG-02=500, UPG-03=1000, UPG-04=5000, UPG-05=55000, UPG-06=250000

## XP / niveaux (xpBase 2000) : patates cumulées pour le niveau n
N1=2000, N5=50000, N10=200000, N15=450000, N20=800000, N30=1.80e+6
Prestige : seuil 1.00e+6, graines = ⌊√(cumul/seuil)⌋ : 1 M→1, 4 M→2, 100 M→10, 1 G→31.

## Quêtes : cible, récompense
- QUE-01 clics≥100 → {"secondesPPS":60}
- QUE-02 OBJ-01≥10 → {"eqp":"EQP-01"}
- QUE-03 OBJ-02≥5 → {"secondesPPS":120}
- QUE-04 nuits≥1 → {"eqp":"EQP-02"}
- QUE-05 cumul≥1.00e+6 → {"graines":1}
- QUE-06 nuits≥3 → {"eqp":"EQP-05"}
- QUE-07 marches≥1 → {"secondesPPS":90}
- QUE-08 varietes≥3 → {"eqp":"EQP-04"}
- QUE-09 marches≥10 → {"eqp":"EQP-03"}
- QUE-10 varietes≥8 → {"eqp":"EQP-08"}
- QUE-11 OBJ-03≥5 → {"secondesPPS":120}
- QUE-12 saisons≥1 → {"graines":1}
- QUE-13 niveau≥10 → {"eqp":"EQP-06"}
- QUE-14 varietes≥12 → {"graines":2}
- QUE-15 saisons≥3 → {"eqp":"EQP-07"}
- QUE-16 nuits≥7 → {"graines":2}
- QUE-17 nuits≥10 → {"secondesPPS":600}
- QUE-18 marches≥25 → {"secondesPPS":300}
- QUE-19 rares≥6 → {"graines":2}
- QUE-20 bossTues≥3 → {"graines":2}
- QUE-21 niveau≥40 → {"graines":3}

## Tours : coût base / s de PPS, DPS (dégâts×cadence), dégâts par niveau (×1,6, coût ×2)

| tour | base | sPPS | DPS n1 | DPS n4 | DPS n1 par patate de base |
|-|-|-|-|-|-|
| epouvantail | 40 | 15 | 9.6 | 39.3 | 0.2 |
| arroseur | 80 | 30 | 7.2 | 29.5 | 0.1 |
| poule | 120 | 45 | 18 | 73.7 | 0.2 |
| piege | 60 | 20 | 35 | 143.4 | 0.6 |
| ruche | 100 | 35 | 0 | 0 | 0 |

## Vagues : PV total par nuit (PV × 1,1^(n−1))

N1=840, N2=1853.2, N3=2758.1, N5=6073.5, N8=8234.1, N10=15305.6, N15=35616.1

## Fuites simulées (victoire si ≤ 2)

- 4 tours n1 : nuits 1-12 → 0 4 5 21 41 47 78 78 104 118 118 136
- 8 tours n1 : nuits 1-12 → 0 0 0 5 9 5 21 13 47 57 61 96
- 8 tours n2 : nuits 1-12 → 0 0 0 5 4 0 3 0 8 10 8 23
- 8 tours n3 : nuits 1-12 → 0 0 0 0 0 0 0 0 0 5 0 5
- 8 tours n4 : nuits 1-12 → 0 0 0 0 0 0 0 0 0 0 0 0

## Durée totale simulée (T256) — bot, 3 profils, mini-jeux + nuits + croisements + quêtes + talents

Fin = 15 quêtes rendues (3 saisons, 12 variétés, niveau 10, 5 nuits). Plafond de simulation 6 h.

- **débutant** : {"QUE-01":3.3,"QUE-07":4,"contrat 1":10.5,"nuit1W":11.7,"QUE-11":11.7,"1M cumul (min)":11.7,"prestige 1 (min)":11.7,"QUE-12":11.8,"QUE-13":11.8,"5 quêtes":11.8,"QUE-08":14,"contrat 2":18.6,"prestige 2 (min)":19.6,"nuit2W":25.6,"contrat 3":25.6,"prestige 3 (min)":27.6,"contrat 4":33.6,"nuit3W":35.6,"QUE-02":39.6,"QUE-03":39.6,"QUE-04":39.6,"QUE-05":39.6,"10 quêtes":39.6,"QUE-06":39.6,"contrat 5":42.8,"nuit4W":45.9,"QUE-09":45.9,"QUE-10":45.9,"contrat 6":50.2,"nuit5W":56.3,"QUE-14":56.3,"12 variétés":56.3,"5 nuits gagnées":56.3,"QUE-15":56.3,"15 quêtes":56.3,"contrat 7":60.3,"nuit6W":66.6,"contrat 8":72.1,"nuit7W":77.2,"QUE-16":77.2,"QUE-20":77.2,"QUE-21":77.2,"contrat 9":83,"nuit8W":87.8,"nuit9W":98.9,"contrat 10":98.9,"nuit10W":110.2,"QUE-17":110.2,"FIN V1 (min)":110.2,"fin simulée (min)":110.2} ; quêtes 19/15, saisons 3, nuits 10/10 gagnées, variétés 12, PPS final 9522174, graines 29 (+244 gagnables, cumul 6.0e+10)
- **moyen** : {"QUE-01":0.7,"QUE-07":1.3,"QUE-11":2.7,"QUE-02":3.7,"QUE-03":3.7,"5 quêtes":3.7,"contrat 1":4.5,"1M cumul (min)":4.7,"prestige 1 (min)":4.7,"QUE-12":4.7,"QUE-13":4.7,"QUE-08":8.7,"nuit1W":10.6,"QUE-04":10.6,"prestige 2 (min)":10.6,"QUE-05":10.6,"10 quêtes":10.6,"prestige 3 (min)":14.4,"contrat 2":19.5,"nuit2W":21.2,"contrat 3":26.7,"nuit3W":31.1,"QUE-06":31.1,"contrat 4":34.6,"QUE-14":38.4,"12 variétés":38.4,"QUE-15":38.4,"QUE-09":39.1,"QUE-10":39.1,"15 quêtes":39.1,"contrat 5":45.9,"nuit4W":48.3,"contrat 6":57.7,"nuit5W":60.1,"5 nuits gagnées":60.1,"nuit6W":71.2,"contrat 7":71.2,"contrat 8":84.4,"nuit7W":86.9,"QUE-16":86.9,"QUE-20":86.9,"QUE-21":86.9,"nuit8W":99.5,"contrat 9":99.5,"QUE-18":103.5,"nuit9W":112,"contrat 10":112,"nuit10W":123.3,"contrat 11":123.3,"QUE-17":123.3,"FIN V1 (min)":123.3,"fin simulée (min)":123.3} ; quêtes 20/15, saisons 3, nuits 10/10 gagnées, variétés 12, PPS final 16663348, graines 30 (+390 gagnables, cumul 1.5e+11)
- **expert** : {"QUE-07":0.3,"QUE-01":0.3,"QUE-11":0.6,"QUE-02":0.9,"QUE-03":0.9,"5 quêtes":0.9,"contrat 1":1.3,"1M cumul (min)":1.3,"prestige 1 (min)":1.3,"QUE-12":1.3,"QUE-13":1.3,"prestige 2 (min)":3.2,"prestige 3 (min)":5.5,"QUE-08":6.3,"contrat 2":7.5,"nuit1W":10.4,"QUE-04":10.4,"QUE-05":10.4,"10 quêtes":10.4,"contrat 3":15.2,"contrat 4":23.5,"nuit2W":25.2,"QUE-14":34.5,"12 variétés":34.5,"QUE-15":34.5,"contrat 5":34.8,"nuit3W":36.7,"QUE-06":36.7,"QUE-09":37.2,"QUE-10":37.2,"15 quêtes":37.2,"contrat 6":46.6,"nuit4W":49.1,"contrat 7":59.2,"nuit5W":61.7,"5 nuits gagnées":61.7,"contrat 8":72.3,"nuit6W":74.7,"nuit7W":86.2,"contrat 9":86.2,"QUE-16":86.2,"QUE-20":86.2,"QUE-21":86.2,"nuit8W":98.9,"QUE-18":98.9,"contrat 10":99.3,"nuit9W":109.9,"contrat 11":111.6,"FIN V1 (min)":111.6,"fin simulée (min)":111.6} ; quêtes 19/15, saisons 3, nuits 9/9 gagnées, variétés 12, PPS final 7563250, graines 29 (+396 gagnables, cumul 1.6e+11)

Lecture (rév. recharge de nuit 8 min) : bot "idéal" qui lance chaque nuit dès qu'elle est finançable (bourse entière) : fin 40-56 min. Planchers : 12 croisements × 180 s ≈ 36 min ; 3 nuits gagnées ≥ 1re nuit + 16 min. Avec une bourse partielle (60 %) ou des nuits espacées de 10 min, 44-164 min : très variable (coût des tours indexé sur la PPS du moment, bonus temporaires inclus). Un joueur humain moyen est plus lent que le bot (hésitation, mini-jeux ratés, pas de saisons optimales) : le 120 min humain n'est pas atteignable par simulation, à valider en playtest réel.
