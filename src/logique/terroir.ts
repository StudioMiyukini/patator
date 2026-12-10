/**
@id patator.logique.terroir
@do Méta-prestige « Terroir » (T280, GDD §26.3) : fonder un terroir contre ses graines d'or, points de terroir, bonus permanents TER-01..05.
@role logique
@layer domaine
@human 2e niveau de prestige : remet à zéro graines d'or et voies (en plus d'une saison) ; garde tout le reste. Pur.
*/
import { TERROIR, TER_IDS, type TerId } from '../donnees/vague5';

export interface EtatTerroir {
  graines: number;
  terroirs: number;
  pointsTerroir: number;
  terroir: Record<TerId, number>;
}

export const niveauTer = (e: EtatTerroir, id: TerId): number => e.terroir?.[id] ?? 0;
export const terroirVisible = (e: EtatTerroir): boolean => e.terroirs > 0 || e.graines >= TERROIR.seuilVisible;
export const pointsGagnables = (e: EtatTerroir): number => (e.graines >= TERROIR.seuil ? Math.floor(Math.sqrt(e.graines / TERROIR.diviseur)) : 0);

/** coût du prochain niveau d'un bonus (null au niveau max) */
export const coutTer = (e: EtatTerroir, id: TerId): number | null => (niveauTer(e, id) >= TERROIR.niveauMax ? null : niveauTer(e, id) + 1);

export function acheterTer(e: EtatTerroir, id: TerId): boolean {
  const c = coutTer(e, id);
  if (c === null || e.pointsTerroir < c) return false;
  e.pointsTerroir -= c;
  e.terroir[id] = niveauTer(e, id) + 1;
  return true;
}

/** effets */
export const multProdTerroir = (e: EtatTerroir): number => (1 + TERROIR.prodParTerroir * e.terroirs) * (1 + TERROIR.effets['TER-01'] * niveauTer(e, 'TER-01'));
export const multGrainesTerroir = (e: EtatTerroir): number => 1 + TERROIR.effets['TER-02'] * niveauTer(e, 'TER-02');
export const multClicTerroir = (e: EtatTerroir): number => 1 + TERROIR.effets['TER-03'] * niveauTer(e, 'TER-03');
export const multButinTerroir = (e: EtatTerroir): number => 1 + TERROIR.effets['TER-04'] * niveauTer(e, 'TER-04');
/** TER-05 : patates de départ de chaque saison */
export const departTerroir = (e: EtatTerroir): number => (niveauTer(e, 'TER-05') ? 10 ** (2 + 2 * niveauTer(e, 'TER-05')) : 0);

export const totalNiveauxTer = (e: EtatTerroir): number => TER_IDS.reduce((s, id) => s + niveauTer(e, id), 0);

/** niveaux lus d'une sauvegarde : bornés 0..niveauMax */
export function terroirSur(brut: unknown): Record<TerId, number> {
  const b = (brut && typeof brut === 'object' ? brut : {}) as Record<string, unknown>;
  return Object.fromEntries(TER_IDS.map((id) => {
    const v = Number(b[id]);
    return [id, Number.isFinite(v) ? Math.max(0, Math.min(TERROIR.niveauMax, Math.floor(v))) : 0];
  })) as Record<TerId, number>;
}
