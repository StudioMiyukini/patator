/* MSCM
@id     patator.donnees.quetes
@do     declarer_pnj_quetes_et_equipement
@role   donnees
@layer  donnees
@human  PNJ-01..03 et leurs 21 quêtes enchaînées (15 + 6 de fin, T258) (GDD §22.3, MEC-14), récompenses (patates en secondes de PPS, graines d'or, équipement EQP-01..08). Textes dans lang-fr/en (PNJ, QUETES).
*/
export const PNJ = ['rosalie', 'bartholome', 'vieux-tubercule'] as const;
export type PnjId = typeof PNJ[number];

/** EQP-01..04 communs, 05..08 rares, dans l'ordre chapeau, bottes, écharpe, sac (assets/LISEZMOI.md T239) */
export const EQP_IDS = ['EQP-01', 'EQP-02', 'EQP-03', 'EQP-04', 'EQP-05', 'EQP-06', 'EQP-07', 'EQP-08'] as const;
export type EqpId = typeof EQP_IDS[number];

/** grandeur mesurée par une quête (lue dans l'état, jamais remise à zéro sauf objets au prestige) */
export type Mesure = 'clics' | 'cumul' | 'OBJ-01' | 'OBJ-02' | 'OBJ-03' | 'nuits' | 'marches' | 'varietes' | 'saisons' | 'niveau' | 'rares' | 'bossTues';

export interface Quete {
  id: string;
  pnj: PnjId;
  mesure: Mesure;
  cible: number;
  recompense: { secondesPPS?: number; graines?: number; eqp?: EqpId };
}

export const QUETES: Quete[] = [
  // PNJ-01 Rosalie la fermière : clics, achats, nuit gagnée
  { id: 'QUE-01', pnj: 'rosalie', mesure: 'clics', cible: 100, recompense: { secondesPPS: 60 } },
  { id: 'QUE-02', pnj: 'rosalie', mesure: 'OBJ-01', cible: 10, recompense: { eqp: 'EQP-01' } },
  { id: 'QUE-03', pnj: 'rosalie', mesure: 'OBJ-02', cible: 5, recompense: { secondesPPS: 120 } },
  { id: 'QUE-04', pnj: 'rosalie', mesure: 'nuits', cible: 1, recompense: { eqp: 'EQP-02' } },
  { id: 'QUE-05', pnj: 'rosalie', mesure: 'cumul', cible: 1e6, recompense: { graines: 1 } },
  { id: 'QUE-06', pnj: 'rosalie', mesure: 'nuits', cible: 3, recompense: { eqp: 'EQP-05' } },
  // PNJ-02 Maître Bartholomé : enchères, variétés
  { id: 'QUE-07', pnj: 'bartholome', mesure: 'marches', cible: 1, recompense: { secondesPPS: 90 } },
  { id: 'QUE-08', pnj: 'bartholome', mesure: 'varietes', cible: 3, recompense: { eqp: 'EQP-04' } },
  { id: 'QUE-09', pnj: 'bartholome', mesure: 'marches', cible: 10, recompense: { eqp: 'EQP-03' } },
  { id: 'QUE-10', pnj: 'bartholome', mesure: 'varietes', cible: 8, recompense: { eqp: 'EQP-08' } },
  // PNJ-03 Vieux Tubercule : prestige, album, sagesse
  { id: 'QUE-11', pnj: 'vieux-tubercule', mesure: 'OBJ-03', cible: 5, recompense: { secondesPPS: 120 } },
  { id: 'QUE-12', pnj: 'vieux-tubercule', mesure: 'saisons', cible: 1, recompense: { graines: 1 } },
  { id: 'QUE-13', pnj: 'vieux-tubercule', mesure: 'niveau', cible: 10, recompense: { eqp: 'EQP-06' } },
  { id: 'QUE-14', pnj: 'vieux-tubercule', mesure: 'varietes', cible: 12, recompense: { graines: 2 } },
  { id: 'QUE-15', pnj: 'vieux-tubercule', mesure: 'saisons', cible: 3, recompense: { eqp: 'EQP-07' } },
  // T258 quêtes de fin (épilogue, après la Fin de V1 qui reste à 15 quêtes) : 2 par PNJ, à la suite de leur chaîne
  { id: 'QUE-16', pnj: 'rosalie', mesure: 'nuits', cible: 7, recompense: { graines: 2 } },
  { id: 'QUE-17', pnj: 'rosalie', mesure: 'nuits', cible: 10, recompense: { secondesPPS: 600 } },
  { id: 'QUE-18', pnj: 'bartholome', mesure: 'marches', cible: 25, recompense: { secondesPPS: 300 } },
  { id: 'QUE-19', pnj: 'bartholome', mesure: 'rares', cible: 6, recompense: { graines: 2 } },
  { id: 'QUE-20', pnj: 'vieux-tubercule', mesure: 'bossTues', cible: 3, recompense: { graines: 2 } },
  { id: 'QUE-21', pnj: 'vieux-tubercule', mesure: 'niveau', cible: 40, recompense: { graines: 3 } },
];
export const QUETE_IDS = QUETES.map((q) => q.id);
export const QUETES_RECOMPENSE_MIN = 100;

/** MEC-15 : emplacements visibles sur Patator (ordre de dessin : du corps vers le dessus) */
export const SLOTS = ['bottes', 'sac', 'echarpe', 'chapeau'] as const;
export type Slot = typeof SLOTS[number];
export type Effet = 'clic' | 'pps' | 'defense';
/** bonus (fraction) quand la pièce est portée ; fichier = calque sprites/equipement/<fichier>.png et icône ui/equipement/<fichier>.png */
export const EQUIPEMENTS: Record<EqpId, { slot: Slot; rare: boolean; effet: Effet; bonus: number; fichier: string }> = {
  'EQP-01': { slot: 'chapeau', rare: false, effet: 'clic', bonus: 0.04, fichier: 'chapeau-commun' },
  'EQP-02': { slot: 'bottes', rare: false, effet: 'defense', bonus: 0.03, fichier: 'bottes-commun' },
  'EQP-03': { slot: 'echarpe', rare: false, effet: 'pps', bonus: 0.03, fichier: 'echarpe-commun' },
  'EQP-04': { slot: 'sac', rare: false, effet: 'pps', bonus: 0.02, fichier: 'sac-commun' },
  'EQP-05': { slot: 'chapeau', rare: true, effet: 'clic', bonus: 0.08, fichier: 'chapeau-rare' },
  'EQP-06': { slot: 'bottes', rare: true, effet: 'defense', bonus: 0.06, fichier: 'bottes-rare' },
  'EQP-07': { slot: 'echarpe', rare: true, effet: 'pps', bonus: 0.06, fichier: 'echarpe-rare' },
  'EQP-08': { slot: 'sac', rare: true, effet: 'pps', bonus: 0.05, fichier: 'sac-rare' },
};
