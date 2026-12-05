/**
@id patator.logique.mods
@do Modificateurs de partie : règles actives pendant la saison (clic, production, coûts, améliorations) et bonus de graines au prestige suivant (T292, GDD §30.1).
@role logique
@layer domaine
@human Pur. Les mods se choisissent au prestige (nouvelleSaison) ; e.modsDebut = temps de début de la saison modifiée (MOD-06).
*/
import { MODS, MOD_IDS, type ModId } from '../donnees/mods';

export interface EtatMods { mods: ModId[]; modsDebut: number; temps: number }
export const modActif = (e: Pick<EtatMods, 'mods'>, id: ModId): boolean => (e.mods ?? []).includes(id);
const produit = (e: Pick<EtatMods, 'mods'>, k: 'clic' | 'pps' | 'cout') => (e.mods ?? []).reduce((m, id) => m * (MODS[id][k] ?? 1), 1);
export const multClicMods = (e: Pick<EtatMods, 'mods'>) => produit(e, 'clic');
export const multPpsMods = (e: Pick<EtatMods, 'mods'>) => produit(e, 'pps');
export const multCoutMods = (e: Pick<EtatMods, 'mods'>) => produit(e, 'cout');
export const sansAmelioration = (e: Pick<EtatMods, 'mods'>) => (e.mods ?? []).some((id) => MODS[id].sansAmelioration);

/** bonus de graines des mods de la saison en cours (MOD-06 : seulement si la saison est assez courte) */
export function bonusMods(e: EtatMods): number {
  return (e.mods ?? []).reduce((s, id) => {
    const m = MODS[id];
    return s + (m.dureeMaxS !== undefined && e.temps - e.modsDebut > m.dureeMaxS ? 0 : m.bonus);
  }, 0);
}
/** bonus annoncé d'une sélection (avant de jouer : MOD-06 compté) */
export const bonusChoix = (ids: readonly ModId[]): number => modsSur(ids).reduce((s, id) => s + MODS[id].bonus, 0);

export function modsSur(brut: unknown): ModId[] {
  return Array.isArray(brut) ? MOD_IDS.filter((id) => brut.includes(id)) : [];
}
