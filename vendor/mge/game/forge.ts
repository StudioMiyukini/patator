/**
 * Mini-jeu de fabrication de l'Atelier du Mek : « Kogne la ferraille ! » (logique pure, testée ; l'animation et
 * la saisie sont dans `src/ui/screens.ts`).
 *
 * Trois coups de marteau : une aiguille va et vient sur une barre ; il faut frapper quand elle passe dans la zone
 * chaude. À chaque coup la zone rétrécit et l'aiguille accélère ; un grand atelier élargit la zone. La précision
 * donne à l'objet fabriqué un bonus de rareté (chance) et une qualité minimale. Trois ratés : camelote.
 */

export const FORGE_STRIKES = 3;

/** Zone chaude et vitesse de l'aiguille pour un coup (0, 1, 2) : largeur en fraction de la barre, allers-retours par seconde. */
export function forgeZone(atelier: number, strike: number) {
  const width = Math.max(.08, (.3 - .07 * strike) * (1 + .12 * Math.max(0, atelier - 1)));
  const speed = .55 + .25 * strike;
  return { width, speed };
}

/** Position de l'aiguille (0 à 1) au temps t (s) : aller-retour régulier. */
export function needleAt(t: number, speed: number) {
  const phase = (t * speed) % 2;
  return phase < 1 ? phase : 2 - phase;
}

/** Précision d'une frappe : 1 au centre de la zone, 0 sur ses bords ou en dehors. */
export function strikeAccuracy(needle: number, center: number, width: number) {
  const d = Math.abs(needle - center);
  return d >= width / 2 ? 0 : 1 - d / (width / 2);
}

export const strikeLabel = (accuracy: number) => (accuracy >= .85 ? 'PARFAIT !' : accuracy >= .4 ? 'Bon coup' : accuracy > 0 ? 'De justesse' : 'Raté !');

/** Centre de la zone chaude d'un coup (déterministe, varie d'un coup à l'autre). */
export function zoneCenter(seed: number, strike: number, width: number) {
  const h = Math.imul((seed ^ Math.imul(strike + 1, 0x9e3779b9)) >>> 0, 2654435761) >>> 0;
  return width / 2 + ((h % 1000) / 1000) * (1 - width);
}

export type ForgeOutcome = {
  score: number;
  /** Chance de rareté ajoutée au tirage. */
  luck: number;
  /** Indice de qualité minimal (0 à 5, voir `qualities`). */
  minQuality: number;
  /** Essais du Mek : on garde le plus rare (1 pour un travail moyen, jusqu'à 5 pour un chef-d'œuvre). */
  rolls: number;
  /** Trois ratés : l'objet est de la camelote (qualité minimale, pas de bonus). */
  junk: boolean;
  verdict: string;
};

export function forgeOutcome(accuracies: readonly number[]): ForgeOutcome {
  const score = accuracies.length ? accuracies.reduce((s, a) => s + Math.max(0, Math.min(1, a)), 0) / accuracies.length : 0;
  const junk = accuracies.length > 0 && accuracies.every(a => a <= 0);
  const perfect = accuracies.filter(a => a >= .85).length;
  return {
    score,
    luck: junk ? 0 : Math.round(200 * score + (perfect === FORGE_STRIKES ? 150 : 0)),
    minQuality: junk ? 0 : Math.min(5, Math.floor(score * 5.5)),
    rolls: junk ? 1 : 1 + Math.floor(score * 3) + (perfect === FORGE_STRIKES ? 1 : 0),
    junk,
    verdict: junk ? 'Ça a pété… le Mek sauve ce qu\'il peut.' : perfect === FORGE_STRIKES ? 'Chef-d\'œuvre du Mek !' : score >= .6 ? 'Du beau travail ork.' : score >= .3 ? 'Ça tiendra… sûrement.' : 'Bricolage approximatif.',
  };
}
