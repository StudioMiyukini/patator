/**
@id patator.logique.histo
@do Historique pour les statistiques graphiques : production échantillonnée toutes les HISTO.pasS secondes de jeu (compressée au-delà de HISTO.max points) et prestiges (temps, graines) (T293, GDD §30.2).
@role logique
@layer domaine
@human Pur. Appelé par tick (échantillon) et nouvelleSaison (prestige). Taille bornée : la sauvegarde reste petite.
*/
export const HISTO = { pasS: 60, max: 240, maxPrestiges: 100 };
export interface PointHisto { t: number; p: number }
export interface PrestigeHisto { t: number; g: number }
export interface EtatHisto { temps: number; histo: PointHisto[]; histoPrestiges: PrestigeHisto[] }

/** ajoute un point si le pas est écoulé ; au-delà de max, garde un point sur deux (pas doublé) */
export function echantillonner(e: EtatHisto, pps: () => number): boolean {
  const h = e.histo;
  const pas = h.length >= 2 ? Math.max(HISTO.pasS, h[1].t - h[0].t) : HISTO.pasS;
  if (h.length && e.temps < h[h.length - 1].t + pas) return false;
  h.push({ t: e.temps, p: Math.max(0, pps()) });
  if (h.length > HISTO.max) e.histo = h.filter((_, i) => i % 2 === 0 || i === h.length - 1);
  return true;
}

export function noterPrestige(e: EtatHisto, g: number): void {
  e.histoPrestiges.push({ t: e.temps, g });
  if (e.histoPrestiges.length > HISTO.maxPrestiges) e.histoPrestiges.shift();
}

const fini = (x: unknown) => typeof x === 'number' && Number.isFinite(x) && x >= 0;
export function histoSur(brut: unknown, temps: number): PointHisto[] {
  if (!Array.isArray(brut)) return [];
  return brut.filter((x): x is PointHisto => !!x && fini(x.t) && fini(x.p)).slice(-HISTO.max)
    .map((x) => ({ t: Math.min(x.t, temps), p: Math.min(x.p, 1e300) }));
}
export function prestigesSur(brut: unknown, temps: number): PrestigeHisto[] {
  if (!Array.isArray(brut)) return [];
  return brut.filter((x): x is PrestigeHisto => !!x && fini(x.t) && fini(x.g)).slice(-HISTO.maxPrestiges)
    .map((x) => ({ t: Math.min(x.t, temps), g: Math.min(Math.floor(x.g), 1e15) }));
}

/** points d'une courbe en échelle log10 dans un cadre w×h (marge m) ; renvoie aussi les bornes */
export function cadrer(pts: PointHisto[], w: number, h: number, m = 0): { x: number; y: number }[] {
  if (!pts.length) return [];
  const t0 = pts[0].t, t1 = Math.max(t0 + 1, pts[pts.length - 1].t);
  const lg = (p: number) => Math.log10(Math.max(1, p));
  const hi = Math.max(1, ...pts.map((q) => lg(q.p)));
  return pts.map((q) => ({ x: m + ((q.t - t0) / (t1 - t0)) * (w - 2 * m), y: h - m - (lg(q.p) / hi) * (h - 2 * m) }));
}
