/* MSCM
@id     patator.donnees.auto
@do     declarer_les_regles_d_automatisation
@role   donnees
@layer  donnees
@human  T295 (GDD §31.2) : AUT-01 producteurs auto (priorité), AUT-02 réserve, AUT-03 plafond par producteur, AUT-04 améliorations auto. Ouvert après le 1er prestige.
*/
export type Priorite = 'rendement' | 'prix' | 'recent';
export const PRIORITES: Priorite[] = ['rendement', 'prix', 'recent'];
export const RESERVES = [0, 25, 50, 75];
export const PLAFONDS = [0, 10, 25, 50, 100];
export const AUTO = { saisonsMin: 1, periodeS: 1 };
