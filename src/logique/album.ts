/* MSCM
@id     patator.logique.album
@do     tenir_l_album_des_varietes_et_ses_bonus
@role   logique
@layer  domaine
@human  Album de 32 variétés (GDD §22.2, T236) : 12 hybrides (croisement) + 12 rares (marché ≥ 80 %, boss de nuit) + 8 de 2e génération (T275) ; +3 % de production par page de 6 complète. Pur, aléa injectable.
*/
import { ALBUM, MARCHE, RARES, type RareId } from '../donnees/contenu';

export interface EtatAlbum { varietes: string[]; varietes2?: string[]; rares: RareId[] }

const connues = (e: EtatAlbum) => new Set<string>([...e.varietes, ...(e.varietes2 ?? []), ...e.rares]);
export const pagesAlbum = (e: EtatAlbum): number => {
  const k = connues(e);
  return ALBUM.pages.filter((p) => p.every((v) => k.has(v))).length;
};
export const multAlbum = (e: EtatAlbum): number => 1 + ALBUM.bonusPage * pagesAlbum(e);

/** ajoute une rare au hasard parmi les manquantes ; null si l'album des rares est complet */
export function gagnerRare(e: EtatAlbum, alea: () => number = Math.random): RareId | null {
  const manque = RARES.filter((r) => !e.rares.includes(r));
  if (!manque.length) return null;
  const r = manque[Math.min(manque.length - 1, Math.floor(alea() * manque.length))];
  e.rares.push(r);
  return r;
}

/** marché terminé : une rare si la précision moyenne atteint ALBUM.seuilMarche */
export const rareMarche = (e: EtatAlbum, score: number, alea: () => number = Math.random): RareId | null =>
  score / MARCHE.lots >= ALBUM.seuilMarche ? gagnerRare(e, alea) : null;

export const raresSures = (brut: unknown): RareId[] =>
  Array.isArray(brut) ? [...new Set(brut.filter((x): x is RareId => (RARES as readonly unknown[]).includes(x)))] : [];
