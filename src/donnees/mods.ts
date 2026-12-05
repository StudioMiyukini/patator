/* MSCM
@id     patator.donnees.mods
@do     declarer_les_modificateurs_de_partie
@role   donnees
@layer  donnees
@human  T292 (GDD §30.1) : règles spéciales MOD-01..06 choisies au prestige pour la saison suivante ; chacune ajoute un bonus aux graines d'or du prestige suivant.
*/
export type ModId = 'MOD-01' | 'MOD-02' | 'MOD-03' | 'MOD-04' | 'MOD-05' | 'MOD-06';
export const MOD_IDS: ModId[] = ['MOD-01', 'MOD-02', 'MOD-03', 'MOD-04', 'MOD-05', 'MOD-06'];
export interface Mod {
  /** bonus de graines (0,2 = +20 %) */
  bonus: number;
  clic?: number; pps?: number; cout?: number; sansAmelioration?: boolean;
  /** MOD-06 : bonus seulement si la saison dure au plus dureeMaxS */
  dureeMaxS?: number;
}
export const MODS: Record<ModId, Mod> = {
  'MOD-01': { bonus: 0.1, clic: 0.5 },
  'MOD-02': { bonus: 0.2, pps: 0.75 },
  'MOD-03': { bonus: 0.2, cout: 1.5 },
  'MOD-04': { bonus: 0.3, clic: 0 },
  'MOD-05': { bonus: 0.4, sansAmelioration: true },
  'MOD-06': { bonus: 0.5, dureeMaxS: 1800 },
};
