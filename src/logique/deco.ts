/**
@id patator.logique.deco
@do Ornements de la ferme : déblocage (succès, titres, boss-rush, terroir), placement sur les emplacements (un exemplaire par ornement), relecture de sauvegarde (T291, GDD §29.5).
@role logique
@layer domaine
@human Pur. Un ornement placé reste affiché même si sa condition cesse (titre perdu) : c'est un souvenir.
*/
import { DECO_EMPLACEMENTS, ORNEMENTS, ORN_IDS, type OrnId } from '../donnees/deco';
import { titresObtenus } from './collection';
import type { Etat } from './economie';

export type Deco = (OrnId | null)[];
export const decoVide = (): Deco => DECO_EMPLACEMENTS.map(() => null);

export function ornementDebloque(e: Etat, id: OrnId): boolean {
  const c = ORNEMENTS[id];
  if (c.mesure === 'rush') return e.rush.recompenses.includes(c.cible);
  const v = c.mesure === 'succes' ? e.succes.length : c.mesure === 'titres' ? titresObtenus(e).length : e.terroirs ?? 0;
  return v >= c.cible;
}
export const ornementsDebloques = (e: Etat): OrnId[] => ORN_IDS.filter((id) => ornementDebloque(e, id));

/** pose id (ou retire avec null) sur l'emplacement i ; un ornement déjà posé ailleurs est déplacé */
export function placerOrnement(e: Etat, i: number, id: OrnId | null): boolean {
  if (!Number.isInteger(i) || i < 0 || i >= DECO_EMPLACEMENTS.length) return false;
  if (id !== null && !ornementDebloque(e, id)) return false;
  if (id !== null) e.deco = e.deco.map((x) => (x === id ? null : x));
  e.deco[i] = id;
  return true;
}

export function decoSur(brut: unknown): Deco {
  const b = Array.isArray(brut) ? brut : [];
  const vus = new Set<OrnId>();
  return DECO_EMPLACEMENTS.map((_, i) => {
    const x = b[i] as OrnId;
    if (!ORN_IDS.includes(x) || vus.has(x)) return null;
    vus.add(x);
    return x;
  });
}
