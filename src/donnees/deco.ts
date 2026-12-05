/* MSCM
@id     patator.donnees.deco
@do     declarer_les_ornements_de_la_ferme
@role   donnees
@layer  donnees
@human  T291 (GDD §29.5) : ornements ORN-01..08 débloqués par les succès, les titres, le boss-rush et le terroir ; emplacements de la ferme (canvas 390×300, pied du sprite).
*/
import type { RecId } from './rush';

export type OrnId = 'ORN-01' | 'ORN-02' | 'ORN-03' | 'ORN-04' | 'ORN-05' | 'ORN-06' | 'ORN-07' | 'ORN-08';
export const ORN_IDS: OrnId[] = ['ORN-01', 'ORN-02', 'ORN-03', 'ORN-04', 'ORN-05', 'ORN-06', 'ORN-07', 'ORN-08'];
export type CondOrn = { mesure: 'succes' | 'titres' | 'terroirs'; cible: number } | { mesure: 'rush'; cible: RecId };
export const ORNEMENTS: Record<OrnId, CondOrn> = {
  'ORN-01': { mesure: 'succes', cible: 10 },
  'ORN-02': { mesure: 'succes', cible: 25 },
  'ORN-03': { mesure: 'titres', cible: 1 },
  'ORN-04': { mesure: 'titres', cible: 4 },
  'ORN-05': { mesure: 'rush', cible: 'BRU-01' },
  'ORN-06': { mesure: 'rush', cible: 'BRU-02' },
  'ORN-07': { mesure: 'rush', cible: 'BRU-03' },
  'ORN-08': { mesure: 'terroirs', cible: 1 },
};
/** emplacements libres de la ferme (hors Patator, boutons et rangs de producteurs pleins) */
export const DECO_EMPLACEMENTS: { x: number; y: number }[] = [
  { x: 18, y: 298 }, { x: 126, y: 300 }, { x: 262, y: 300 }, { x: 372, y: 188 },
];
