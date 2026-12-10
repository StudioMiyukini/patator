/* MSCM
@id     patator.logique.rpg
@do     calculer_niveau_et_talents_du_fermier
@role   logique
@layer  domaine
@human  MEC-13 (GDD §21.3) : niveau de fermier tiré de l'XP (√), points de talent, effets des 3 talents. Pur.
*/
import { RPG, TALENTS, type TalId } from '../donnees/contenu';
import { CLIC } from '../donnees/clic';

export interface EtatRpg { xp: number; talents: Record<TalId, number>; cli?: readonly string[] }

export const niveauDe = (xp: number): number => Math.floor(Math.sqrt(Math.max(0, xp) / RPG.xpBase));
/** XP nécessaire pour atteindre le niveau n */
export const xpPour = (n: number): number => n * n * RPG.xpBase;

/** T294 : les talents de clic coûtent CLIC.cout points chacun */
export const pointsDepenses = (e: EtatRpg): number => TALENTS.reduce((s, t) => s + e.talents[t], 0) + (e.cli?.length ?? 0) * CLIC.cout;
export const pointsLibres = (e: EtatRpg): number => Math.max(0, niveauDe(e.xp) - pointsDepenses(e));

export function peutMonter(e: EtatRpg, t: TalId): boolean {
  return pointsLibres(e) > 0 && e.talents[t] < RPG.talents[t].max;
}

export function monterTalent(e: EtatRpg, t: TalId): boolean {
  if (!peutMonter(e, t)) return false;
  e.talents[t]++;
  return true;
}

export const multClicTalent = (e: EtatRpg): number => 1 + RPG.talents['TAL-01'].pas * e.talents['TAL-01'];
export const multProdTalent = (e: EtatRpg): number => 1 + RPG.talents['TAL-02'].pas * e.talents['TAL-02'];
/** remise (0..1) sur le coût des tours de nuit */
export const remiseDefense = (e: EtatRpg): number => RPG.talents['TAL-03'].pas * e.talents['TAL-03'];

/** talents lus d'une sauvegarde : entiers bornés ; total ramené au niveau sinon remis à zéro */
export function talentsSurs(brut: unknown, xp: number): Record<TalId, number> {
  const r = { 'TAL-01': 0, 'TAL-02': 0, 'TAL-03': 0 } as Record<TalId, number>;
  if (!brut || typeof brut !== 'object') return r;
  for (const t of TALENTS) {
    const v = (brut as Record<string, unknown>)[t];
    if (typeof v === 'number' && Number.isFinite(v)) r[t] = Math.min(RPG.talents[t].max, Math.max(0, Math.floor(v)));
  }
  if (pointsDepenses({ xp, talents: r }) > niveauDe(xp)) for (const t of TALENTS) r[t] = 0;
  return r;
}
