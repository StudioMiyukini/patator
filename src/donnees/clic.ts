/* MSCM
@id     patator.donnees.clic
@do     declarer_combos_critiques_et_talents_de_clic
@role   donnees
@layer  donnees
@human  T294 (GDD §31.1) : combo (clics rapprochés), coups critiques, 3 talents de clic à 2 rangs CLI-01..06 payés en points de fermier.
*/
export const CLIC = {
  /** +comboPas par clic de la série, jusqu'à comboMax clics (×1,5 ; CLI-01 : ×2) */
  comboPas: 0.02, comboMax: 25, comboMaxRythme: 50,
  /** la série retombe après delaiS secondes sans clic (CLI-02 : 2 s) */
  delaiS: 1, delaiRythme: 2,
  /** critique : chance (CLI-03/04 +5 points chacun) et multiplicateur (CLI-05 : ×20) */
  critChance: 0.05, critChanceRang: 0.05, critMult: 10, critMultMaitre: 20,
  /** CLI-06 : un critique ajoute critCombo clics à la série */
  critCombo: 5,
  /** coût d'un rang en points de fermier */
  cout: 5,
};
export type CliId = 'CLI-01' | 'CLI-02' | 'CLI-03' | 'CLI-04' | 'CLI-05' | 'CLI-06';
export const CLI_IDS: CliId[] = ['CLI-01', 'CLI-02', 'CLI-03', 'CLI-04', 'CLI-05', 'CLI-06'];
/** rang 2 d'un talent : exige le rang 1 */
export const CLI_PREREQ: Partial<Record<CliId, CliId>> = { 'CLI-02': 'CLI-01', 'CLI-04': 'CLI-03', 'CLI-06': 'CLI-05' };
