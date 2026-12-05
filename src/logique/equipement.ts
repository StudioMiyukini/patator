/* MSCM
@id     patator.logique.equipement
@do     porter_l_equipement_et_calculer_ses_bonus
@role   logique
@layer  domaine
@human  MEC-15 (GDD §22.3) : une pièce portée par emplacement parmi celles possédées ; bonus clic / production / défense (remise sur les tours). Pur.
*/
import { EQUIPEMENTS, EQP_IDS, SLOTS, type EqpId, type Effet, type Slot } from '../donnees/quetes';
import { remiseDefense, type EtatRpg } from './rpg';

export interface EtatEquipement { equipement: EqpId[]; porte: Partial<Record<Slot, EqpId>> }

/** porte la pièce (remplace celle de l'emplacement) ou la retire si déjà portée ; false si non possédée */
export function equiper(e: EtatEquipement, id: EqpId): boolean {
  if (!e.equipement.includes(id)) return false;
  const s = EQUIPEMENTS[id].slot;
  if (e.porte[s] === id) delete e.porte[s];
  else e.porte[s] = id;
  return true;
}

export const porteSur = (e: EtatEquipement): EqpId[] => SLOTS.map((s) => e.porte[s]).filter((x): x is EqpId => !!x);

export function bonusEquipement(e: EtatEquipement): Record<Effet, number> {
  const b: Record<Effet, number> = { clic: 0, pps: 0, defense: 0 };
  for (const id of porteSur(e)) b[EQUIPEMENTS[id].effet] += EQUIPEMENTS[id].bonus;
  return b;
}

/** remise sur les tours : talent TAL-03 + équipement */
export const remiseTotale = (e: EtatEquipement & EtatRpg): number => remiseDefense(e) + bonusEquipement(e).defense;

/** porté lu d'une sauvegarde : seulement des pièces possédées, à leur emplacement */
export function porteSure(brut: unknown, possede: EqpId[]): Partial<Record<Slot, EqpId>> {
  const r: Partial<Record<Slot, EqpId>> = {};
  if (!brut || typeof brut !== 'object') return r;
  for (const s of SLOTS) {
    const id = (brut as Record<string, unknown>)[s];
    if ((EQP_IDS as readonly unknown[]).includes(id) && possede.includes(id as EqpId) && EQUIPEMENTS[id as EqpId].slot === s) r[s] = id as EqpId;
  }
  return r;
}
