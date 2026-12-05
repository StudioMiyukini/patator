/**
@id patator.logique.auto
@do Règles d'automatisation des achats : producteurs selon une priorité, réserve gardée, plafond par producteur, améliorations ; un achat au plus par période (T295, GDD §31.2).
@role logique
@layer domaine
@human Pur. Appelé par tick ; respecte les contraintes des défis (sans achat) et MOD-05 via acheter/acheterAmelioration.
*/
import { AUTO, PLAFONDS, PRIORITES, RESERVES, type Priorite } from '../donnees/auto';
import { PRODUCTEURS, type ObjId } from '../donnees/contenu';
import { acheter, acheterAmelioration, ameliorationsVisibles, baseObjet, cout, objetsVisibles, type Etat } from './economie';

export interface Auto { producteurs: boolean; priorite: Priorite; reserve: number; plafond: number; ameliorations: boolean; prochain: number }
export const autoVide = (): Auto => ({ producteurs: false, priorite: 'rendement', reserve: 0, plafond: 0, ameliorations: false, prochain: 0 });
export const autoDebloque = (e: Pick<Etat, 'saisonsJouees'>): boolean => e.saisonsJouees >= AUTO.saisonsMin;

export type AchatAuto = { type: 'objet'; id: ObjId } | { type: 'upg'; id: string } | null;

/** un achat au plus, dans le budget (patates hors réserve) */
export function autoAcheter(e: Etat): AchatAuto {
  const a = e.auto;
  if (!autoDebloque(e) || (!a.producteurs && !a.ameliorations)) return null;
  const budget = e.patates * (1 - a.reserve / 100);
  if (a.ameliorations) {
    const u = ameliorationsVisibles(e).filter((x) => x.cout <= budget).sort((x, y) => x.cout - y.cout)[0];
    if (u && acheterAmelioration(e, u.id)) return { type: 'upg', id: u.id };
  }
  if (!a.producteurs) return null;
  const rang = new Map(PRODUCTEURS.map((p, i) => [p.id, i]));
  const choix = objetsVisibles(e)
    .filter((p) => p.debloque(e) && (a.plafond === 0 || e.objets[p.id] < a.plafond))
    .map((p) => ({ p, c: cout(baseObjet(e, p.id), e.objets[p.id]) }))
    .filter((x) => x.c <= budget);
  if (!choix.length) return null;
  const cle = (x: (typeof choix)[number]) => (a.priorite === 'prix' ? -x.c : a.priorite === 'recent' ? rang.get(x.p.id)! : x.p.prod / x.c);
  const best = choix.reduce((m, x) => (cle(x) > cle(m) ? x : m));
  return acheter(e, best.p.id, 1) ? { type: 'objet', id: best.p.id } : null;
}

/** appelé à chaque pas : au plus un achat par AUTO.periodeS de jeu */
export function tickAuto(e: Etat): AchatAuto {
  if (e.temps < e.auto.prochain) return null;
  e.auto.prochain = e.temps + AUTO.periodeS;
  return autoAcheter(e);
}

export function autoSur(brut: unknown, temps: number): Auto {
  const b = (brut && typeof brut === 'object' ? brut : {}) as Record<string, unknown>;
  const dans = <T>(x: unknown, l: readonly T[], d: T): T => (l.includes(x as T) ? (x as T) : d);
  return {
    producteurs: b.producteurs === true,
    priorite: dans(b.priorite, PRIORITES, 'rendement'),
    reserve: dans(b.reserve, RESERVES, 0),
    plafond: dans(b.plafond, PLAFONDS, 0),
    ameliorations: b.ameliorations === true,
    prochain: Math.min(typeof b.prochain === 'number' && Number.isFinite(b.prochain) && b.prochain >= 0 ? b.prochain : 0, temps + AUTO.periodeS),
  };
}
