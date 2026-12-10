import { rng, type Obstacle } from './world';

/**
 * Décor : habillage visuel des obstacles, sans effet sur la simulation.
 *
 * Chaque obstacle reçoit, dans un tableau parallèle (même index), un type d'élément (`kind`) tiré de façon
 * déterministe dans un catalogue fourni par le jeu, et une valeur de variante. Les obstacles eux-mêmes ne sont
 * pas modifiés : collisions, navigation et empreinte de simulation restent identiques.
 * Le rendu cherche ensuite dans un atlas (PNG + JSON) une image pour ce `kind` ; s'il n'y en a pas, il affiche
 * une primitive de repli.
 */

export type DecorKind = {
  /** Identifiant partagé avec l'atlas (ex. `rocher`). */
  kind: string;
  /** Poids relatif du tirage. */
  weight: number;
  /** Rayons d'obstacle (mètres) pour lesquels cet élément convient. */
  radius: readonly [number, number];
  /** Élément posé à plat au sol (cratère…), sans volume. */
  flat?: boolean;
  /** Couleur de la primitive de repli. */
  color?: number;
};

export type DecorCatalog = readonly DecorKind[];

export type DecorPlacement = {
  kind: string;
  /** Valeur dans [0, 1[ qui choisit la variante d'image, stable pour une graine donnée. */
  variant: number;
  flat: boolean;
  color: number;
};

const FALLBACK_COLOR = 0x514a3e;

/** `kind` d'un obstacle qui ne se dessine pas (partie d'une pièce dessinée par un autre obstacle). */
export const INVISIBLE_DECOR = '_';

/** Graine du décor dérivée de celle du monde, pour ne pas consommer le générateur de la simulation. */
export const decorSeed = (seed: number) => (seed ^ 0x9e3779b9) >>> 0;

export function placeDecor(
  obstacles: readonly Obstacle[], seed: number, catalog: DecorCatalog, hints?: readonly (string | undefined)[],
): DecorPlacement[] {
  const random = rng(decorSeed(seed));
  const usable = catalog.filter(k => k.weight > 0);
  return obstacles.map((o, i) => {
    const pickRoll = random();
    const variant = random();
    // Indication du générateur de niveau (palissade d'un camp, rochers de falaise…) si le catalogue la connaît.
    const hint = hints?.[i];
    const hinted = hint !== undefined ? catalog.find(k => k.kind === hint) : undefined;
    if (hinted) return { kind: hinted.kind, variant, flat: hinted.flat ?? false, color: hinted.color ?? FALLBACK_COLOR };
    // Indication hors catalogue du biome (atlas supplémentaire, ex. bâtiments du camp) : gardée telle quelle.
    if (hint) return { kind: hint, variant, flat: false, color: FALLBACK_COLOR };
    const fitting = usable.filter(k => o.r >= k.radius[0] && o.r <= k.radius[1]);
    const pool = fitting.length ? fitting : usable;
    if (!pool.length) {
      return { kind: 'obstacle', variant, flat: false, color: FALLBACK_COLOR };
    }
    const total = pool.reduce((sum, k) => sum + k.weight, 0);
    let roll = pickRoll * total;
    let chosen = pool[pool.length - 1];
    for (const k of pool) {
      roll -= k.weight;
      if (roll < 0) {
        chosen = k;
        break;
      }
    }
    return { kind: chosen.kind, variant, flat: chosen.flat ?? false, color: chosen.color ?? FALLBACK_COLOR };
  });
}

export type DecorFrame = {
  name: string;
  kind: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pivotX: number;
  pivotY: number;
  footprint: number;
  flat: boolean;
};

export type DecorAtlas = {
  image: string;
  pixelsPerMeter: number;
  frames: DecorFrame[];
  byKind: Map<string, DecorFrame[]>;
};

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/**
 * Valide un JSON d'atlas de décor (format convenu avec le design, version 1).
 * Lève une erreur explicite plutôt que d'afficher un atlas incohérent.
 */
export function parseDecorAtlas(raw: unknown): DecorAtlas {
  if (!raw || typeof raw !== 'object') throw Error('atlas de décor : objet attendu');
  const o = raw as Record<string, unknown>;
  if (o.version !== 1) throw Error(`atlas de décor : version ${String(o.version)} non prise en charge`);
  if (typeof o.image !== 'string' || !/^[\w.-]+\.(png|webp)$/i.test(o.image)) {
    throw Error('atlas de décor : nom d\'image invalide');
  }
  if (!finite(o.pixelsPerMeter) || o.pixelsPerMeter <= 0) throw Error('atlas de décor : pixelsPerMeter invalide');
  if (!o.frames || typeof o.frames !== 'object') throw Error('atlas de décor : frames manquantes');

  const frames: DecorFrame[] = [];
  for (const [name, value] of Object.entries(o.frames as Record<string, unknown>)) {
    const f = value as Record<string, unknown>;
    if (!f || typeof f !== 'object' || typeof f.kind !== 'string' || !f.kind) {
      throw Error(`atlas de décor : frame ${name} sans kind`);
    }
    for (const key of ['x', 'y', 'w', 'h', 'pivotX', 'pivotY'] as const) {
      if (!finite(f[key]) || (f[key] as number) < 0) throw Error(`atlas de décor : ${name}.${key} invalide`);
    }
    if ((f.w as number) <= 0 || (f.h as number) <= 0) throw Error(`atlas de décor : ${name} de taille nulle`);
    if ((f.pivotX as number) > (f.w as number) || (f.pivotY as number) > (f.h as number)) {
      throw Error(`atlas de décor : pivot hors du cadre pour ${name}`);
    }
    frames.push({
      name,
      kind: f.kind,
      x: f.x as number,
      y: f.y as number,
      w: f.w as number,
      h: f.h as number,
      pivotX: f.pivotX as number,
      pivotY: f.pivotY as number,
      footprint: finite(f.footprint) && f.footprint > 0 ? f.footprint : 1,
      flat: f.flat === true,
    });
  }
  if (!frames.length) throw Error('atlas de décor : aucune frame');

  frames.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const byKind = new Map<string, DecorFrame[]>();
  for (const frame of frames) {
    const list = byKind.get(frame.kind) ?? [];
    list.push(frame);
    byKind.set(frame.kind, list);
  }
  return { image: o.image, pixelsPerMeter: o.pixelsPerMeter, frames, byKind };
}

/** Image retenue pour un placement, ou `undefined` si l'atlas n'a rien pour ce kind (repli sur primitive). */
export function frameFor(atlas: DecorAtlas | undefined, placement: DecorPlacement): DecorFrame | undefined {
  const list = atlas?.byKind.get(placement.kind);
  if (!list?.length) return undefined;
  return list[Math.min(list.length - 1, Math.floor(placement.variant * list.length))];
}
