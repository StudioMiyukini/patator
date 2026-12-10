/* MSCM
@id     patator.donnees.rush
@do     declarer_le_boss_rush
@role   donnees
@layer  donnees
@human  T290 (GDD §29.4) : boss-rush hebdomadaire. Réglages du score, des graines par semaine et des récompenses uniques BRU-01..03.
*/
import type { VermineId } from './nuit';

export const RUSH = {
  /** ouvert après la nuit 5 (le joueur a déjà vu le Mildiou-roi) */
  nuitsMin: 5,
  boss: ['mildiou', 'rat-garou', 'limace-reine'] as VermineId[],
  /** secondes entre deux boss */
  espacementS: 30,
  pointsBoss: 1000, pointsTue: 10, penaliteFuite: 100,
  /** graines d'or : une par boss vaincu, au plus grainesSemaine par semaine */
  grainesSemaine: 3,
  classement: 5,
};
export type RecId = 'BRU-01' | 'BRU-02' | 'BRU-03';
export const REC_IDS: RecId[] = ['BRU-01', 'BRU-02', 'BRU-03'];
/** boss = boss vaincus en un seul rush ; semaines = semaines où les 3 boss sont tombés */
export const RECOMPENSES: Record<RecId, { mesure: 'boss' | 'semaines'; cible: number }> = {
  'BRU-01': { mesure: 'boss', cible: 1 },
  'BRU-02': { mesure: 'boss', cible: 3 },
  'BRU-03': { mesure: 'semaines', cible: 3 },
};
