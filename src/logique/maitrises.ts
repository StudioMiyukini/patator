/**
@id patator.logique.maitrises
@do Maîtrises MAI-01..08 (2e arbre de talents) : points de savoir-faire, choix exclusifs par rang, respécialisation payante en graines, valeurs d'effet (GDD §24.3).
@role logique
@layer domaine
*/
import { MAITRISES, MAI_IDS, RESPEC, type MaiId } from '../donnees/vague5';
import type { Etat } from './economie';

export const aMaitrise = (e: Etat, id: MaiId): boolean => e.maitrises.includes(id);
/** valeur de la maîtrise si choisie, sinon neutre (1, ou 0 pour un bonus additif) */
export const valMaitrise = (e: Etat, id: MaiId, neutre = 1): number => (aMaitrise(e, id) ? MAITRISES[id].val : neutre);

const depenses = (ids: MaiId[]) => ids.reduce((s, id) => s + MAITRISES[id].rang, 0);
export const pointsMaitrise = (e: Etat): number => Math.max(0, e.savoir - depenses(e.maitrises));
const rangPris = (ids: MaiId[], r: number) => ids.some((id) => MAITRISES[id].rang === r);

export function peutChoisir(e: Etat, id: MaiId): boolean {
  const r = MAITRISES[id].rang;
  return !rangPris(e.maitrises, r) && (r === 1 || rangPris(e.maitrises, r - 1)) && pointsMaitrise(e) >= r;
}

export function choisirMaitrise(e: Etat, id: MaiId): boolean {
  if (!peutChoisir(e, id)) return false;
  e.maitrises = [...e.maitrises, id];
  return true;
}

export function respecialiser(e: Etat): boolean {
  if (!e.maitrises.length || e.graines < RESPEC.graines) return false;
  e.graines -= RESPEC.graines;
  e.maitrises = [];
  return true;
}

/** sauvegarde : ids connus, un par rang, chaîne continue depuis le rang 1, dans la limite des points */
export function maitrisesSures(brut: unknown, savoir: number): MaiId[] {
  if (!Array.isArray(brut)) return [];
  const ids = brut.filter((x): x is MaiId => MAI_IDS.includes(x as MaiId)).sort((a, b) => MAITRISES[a].rang - MAITRISES[b].rang);
  const ok: MaiId[] = [];
  for (const id of ids) {
    const r = MAITRISES[id].rang;
    if (rangPris(ok, r) || (r > 1 && !rangPris(ok, r - 1)) || depenses([...ok, id]) > savoir) continue;
    ok.push(id);
  }
  return ok;
}
