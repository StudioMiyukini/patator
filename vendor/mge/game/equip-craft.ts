import { bases, type Affix, type Item, type Stat } from '../engine/rpg';
import { rng } from '../engine/world';
import { BASE_FR } from './gear';
import { craftLevelScale, maxCraftRarity, scoreWeld, type Point, type Seam } from './kustom';

/**
 * Fabrication de pièces d'équipement à l'Atelier du Mek (GDD § Fabrication d'équipement) : un mini-jeu par famille
 * de pièce. Logique pure et testée ; l'animation et la saisie sont dans `src/ui/equip-games.ts`.
 *
 * - **Collier** : enfiler des breloques (perles, dents, casques d'Impériaux) qui défilent sur un tapis, au moment
 *   où leur trou passe devant l'aiguille. Chaque breloque donne sa statistique ; trois du même genre font un motif.
 * - **Plaques** (plastron, casque, épaulières, jambières, bouclier) : riveter — frapper chaque rivet pendant
 *   qu'il est chauffé au rouge, au centre.
 * - **Cuir** (bottes, gantelets, ceinture) : coudre — tracer les points le long des coutures.
 * - **Ferraille** (bagouze, jump pack) : « Kogne la ferraille ! » (`src/game/forge.ts`).
 */

export type EquipGame = 'collier' | 'rivets' | 'couture' | 'marteau';
export const EQUIP_GAME_LABELS: Readonly<Record<EquipGame, string>> = {
  collier: 'Enfiler les breloques', rivets: 'Riveter les plaques', couture: 'Coudre le cuir', marteau: 'Kogne la ferraille !',
};

export type EquipRecipe = {
  base: string;
  game: EquipGame;
  cost: { teeth: number; scrap: number };
  minAtelier: number;
  stats: readonly { stat: Stat; min: number; max: number }[];
};

export const EQUIP_RECIPES: readonly EquipRecipe[] = [
  { base: 'collier', game: 'collier', cost: { teeth: 6, scrap: 3 }, minAtelier: 1, stats: [{ stat: 'health', min: 4, max: 10 }] },
  { base: 'plate', game: 'rivets', cost: { teeth: 10, scrap: 14 }, minAtelier: 1, stats: [{ stat: 'armor', min: 4, max: 12 }, { stat: 'health', min: 10, max: 30 }] },
  { base: 'helmet', game: 'rivets', cost: { teeth: 6, scrap: 8 }, minAtelier: 1, stats: [{ stat: 'armor', min: 2, max: 8 }, { stat: 'crit', min: 1, max: 5 }] },
  { base: 'epaulieres', game: 'rivets', cost: { teeth: 7, scrap: 9 }, minAtelier: 1, stats: [{ stat: 'armor', min: 3, max: 9 }, { stat: 'damage', min: 1, max: 4 }] },
  { base: 'jambieres', game: 'rivets', cost: { teeth: 7, scrap: 9 }, minAtelier: 1, stats: [{ stat: 'armor', min: 3, max: 8 }, { stat: 'speed', min: 1, max: 4 }] },
  { base: 'bouclier', game: 'rivets', cost: { teeth: 8, scrap: 12 }, minAtelier: 2, stats: [{ stat: 'armor', min: 5, max: 12 }, { stat: 'health', min: 5, max: 20 }] },
  { base: 'boots', game: 'couture', cost: { teeth: 5, scrap: 5 }, minAtelier: 1, stats: [{ stat: 'speed', min: 3, max: 9 }, { stat: 'armor', min: 1, max: 4 }] },
  { base: 'gantelets', game: 'couture', cost: { teeth: 5, scrap: 6 }, minAtelier: 1, stats: [{ stat: 'rate', min: 2, max: 8 }, { stat: 'damage', min: 1, max: 4 }] },
  { base: 'ceinture', game: 'couture', cost: { teeth: 4, scrap: 5 }, minAtelier: 1, stats: [{ stat: 'health', min: 8, max: 20 }, { stat: 'luck', min: 1, max: 5 }] },
  { base: 'bagouze', game: 'marteau', cost: { teeth: 5, scrap: 6 }, minAtelier: 1, stats: [{ stat: 'luck', min: 4, max: 12 }, { stat: 'crit', min: 2, max: 8 }] },
  { base: 'jump_pack', game: 'marteau', cost: { teeth: 12, scrap: 18 }, minAtelier: 2, stats: [{ stat: 'speed', min: 4, max: 10 }, { stat: 'armor', min: 2, max: 6 }] },
];
export const recipeFor = (base: string) => EQUIP_RECIPES.find(r => r.base === base);
export const recipeLabel = (r: EquipRecipe) => BASE_FR[r.base] ?? r.base;

// ---------------------------------------------------------------- Collier : enfiler les breloques
export type CharmId = 'perle' | 'dent' | 'casque';
export const CHARMS: Readonly<Record<CharmId, { label: string; plural: string; stat: Stat; value: number }>> = {
  perle: { label: 'Perle de verre', plural: 'perles', stat: 'luck', value: 4 },
  dent: { label: 'Dent de squig', plural: 'dents', stat: 'crit', value: 3 },
  casque: { label: 'Casque d\'Impérial', plural: 'casques d\'Impériaux', stat: 'health', value: 10 },
};
export const CHARM_IDS = Object.keys(CHARMS) as CharmId[];
/** Breloques à enfiler sur le cordon. */
export const NECKLACE_SLOTS = 7;
/** Tapis : 1000 px de large, aiguille au milieu ; les breloques arrivent par la droite. */
export const CONVEYOR = { width: 1000, needle: 500, spacing: 150, start: 1080, window: 55, count: 18 } as const;

export const conveyorSpeed = (atelier: number) => Math.max(170, 250 - 15 * Math.max(0, atelier - 1));
/** Suite des breloques du tapis (graine). */
export function charmSequence(seed: number, n: number = CONVEYOR.count): CharmId[] {
  const r = rng(seed >>> 0);
  return Array.from({ length: n }, () => CHARM_IDS[Math.floor(r() * CHARM_IDS.length)]);
}
export const charmX = (i: number, t: number, speed: number) => CONVEYOR.start + i * CONVEYOR.spacing - t * speed;

/** Breloque enfilée en appuyant au temps t : la plus proche de l'aiguille dans la fenêtre, pas encore prise. */
export function threadAt(t: number, speed: number, n: number, taken: ReadonlySet<number>): { index: number; accuracy: number } | null {
  let best: { index: number; accuracy: number } | null = null;
  for (let i = 0; i < n; i++) {
    if (taken.has(i)) continue;
    const d = Math.abs(charmX(i, t, speed) - CONVEYOR.needle);
    if (d <= CONVEYOR.window && (!best || 1 - d / CONVEYOR.window > best.accuracy)) best = { index: i, accuracy: 1 - d / CONVEYOR.window };
  }
  return best;
}
/** Le tapis est vide (la dernière breloque a dépassé l'aiguille). */
export const conveyorDone = (t: number, speed: number, n: number) => charmX(n - 1, t, speed) < CONVEYOR.needle - CONVEYOR.window;

export type Thread = { charm: CharmId; accuracy: number };
export type CraftBonus = { bonus: Partial<Record<Stat, number>>; notes: string[] };

export function necklaceOutcome(threads: readonly Thread[], fumbles: number): { score: number } & CraftBonus {
  const fill = Math.min(1, threads.length / NECKLACE_SLOTS);
  const mean = threads.length ? threads.reduce((s, x) => s + x.accuracy, 0) / threads.length : 0;
  const score = Math.max(0, Math.min(1, mean * fill - .05 * fumbles));
  const bonus: Partial<Record<Stat, number>> = {};
  const notes: string[] = [];
  for (const id of CHARM_IDS) {
    const mine = threads.filter(x => x.charm === id);
    if (!mine.length) continue;
    let v = mine.reduce((s, x) => s + CHARMS[id].value * (.5 + .5 * x.accuracy), 0);
    if (mine.length >= 3) {
      v *= 1.3;
      notes.push(`Motif de ${mine.length} ${CHARMS[id].plural}`);
    }
    bonus[CHARMS[id].stat] = (bonus[CHARMS[id].stat] ?? 0) + v;
  }
  if (threads.length >= NECKLACE_SLOTS && CHARM_IDS.every(id => threads.some(x => x.charm === id))) {
    bonus.luck = (bonus.luck ?? 0) + 3;
    notes.push('Collier complet : un peu de tout !');
  }
  return { score, bonus, notes };
}

/** Nom d'un collier d'après ses breloques (la plus nombreuse d'abord). */
export function necklaceName(threads: readonly Thread[]) {
  const words = CHARM_IDS.map(id => [id, threads.filter(x => x.charm === id).length] as const)
    .filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([id]) => CHARMS[id].plural);
  if (!words.length) return 'Cordon vide';
  return `Collier de ${words.length > 1 ? `${words.slice(0, -1).join(', ')} et ${words[words.length - 1]}` : words[0]}`;
}

// ---------------------------------------------------------------- Plaques : riveter
export type Rivet = { x: number; y: number; start: number; life: number };
export const RIVET_RADIUS = 34;
export const RIVET_COUNT = 7;

/** Rivets de la plaque (aire 1000 × 500) : un à la fois, parfois deux qui se chevauchent. */
export function rivetSchedule(seed: number, atelier: number, n: number = RIVET_COUNT): Rivet[] {
  const r = rng(seed >>> 0);
  const life = 1.25 + .12 * Math.max(0, atelier - 1);
  return Array.from({ length: n }, (_, k) => ({
    x: Math.round(160 + r() * 680), y: Math.round(110 + r() * 280),
    start: .6 + k * .8 + (r() - .5) * .3, life: life - .04 * k,
  }));
}
/** Chaleur d'un rivet (0 à 1) au temps t : monte puis retombe pendant sa vie. */
export const rivetHeat = (rv: Rivet, t: number) => (t < rv.start || t > rv.start + rv.life ? 0 : Math.sin((Math.PI * (t - rv.start)) / rv.life));
/** Précision d'un coup : chaleur au moment du coup, moins l'écart au centre du rivet. */
export function rivetHit(rv: Rivet, t: number, x: number, y: number) {
  const d = Math.hypot(x - rv.x, y - rv.y);
  if (d > RIVET_RADIUS * 1.6) return 0;
  return Math.max(0, Math.pow(rivetHeat(rv, t), .7) * (1 - .5 * Math.min(1, d / (RIVET_RADIUS * 1.6))));
}
export const rivetsDone = (rivets: readonly Rivet[], t: number) => rivets.every(rv => t > rv.start + rv.life);

export function rivetOutcome(accuracies: readonly number[], fumbles: number): { score: number } & CraftBonus {
  const n = Math.max(1, accuracies.length);
  const mean = accuracies.reduce((s, a) => s + a, 0) / n;
  const score = Math.max(0, Math.min(1, mean - .04 * fumbles));
  const good = accuracies.filter(a => a >= .7).length;
  const notes: string[] = [];
  const bonus: Partial<Record<Stat, number>> = {};
  if (good >= n - 1 && n >= 3) {
    bonus.armor = 3;
    notes.push('Blindage parfait : armure +3');
  }
  return { score, bonus, notes };
}

// ---------------------------------------------------------------- Cuir : coudre
export type LeatherPattern = { shape: Point[]; seams: Point[][] };
/** Pièces de cuir (aire 1000 × 500) : contour et coutures à suivre. */
export const LEATHER: Readonly<Record<string, LeatherPattern>> = {
  boots: {
    shape: [{ x: 280, y: 50 }, { x: 470, y: 50 }, { x: 470, y: 290 }, { x: 760, y: 300 }, { x: 800, y: 360 }, { x: 800, y: 450 }, { x: 280, y: 450 }],
    seams: [[{ x: 310, y: 80 }, { x: 310, y: 420 }, { x: 770, y: 420 }], [{ x: 440, y: 80 }, { x: 440, y: 320 }, { x: 760, y: 330 }]],
  },
  gantelets: {
    shape: [{ x: 330, y: 160 }, { x: 670, y: 160 }, { x: 690, y: 460 }, { x: 310, y: 460 }],
    seams: [[{ x: 345, y: 440 }, { x: 355, y: 185 }, { x: 645, y: 185 }, { x: 665, y: 440 }]],
  },
  ceinture: {
    shape: [{ x: 90, y: 190 }, { x: 910, y: 190 }, { x: 910, y: 310 }, { x: 90, y: 310 }],
    seams: [[{ x: 120, y: 212 }, { x: 880, y: 212 }], [{ x: 120, y: 288 }, { x: 880, y: 288 }]],
  },
};
export function leatherSeams(base: string): Seam[] {
  const out: Seam[] = [];
  for (const path of LEATHER[base]?.seams ?? []) {
    for (let i = 1; i < path.length; i++) out.push({ a: 'chassis', b: 'bout', x1: path[i - 1].x, y1: path[i - 1].y, x2: path[i].x, y2: path[i].y });
  }
  return out;
}
export const seamLength = (seams: readonly Seam[]) => seams.reduce((s, x) => s + Math.hypot(x.x2 - x.x1, x.y2 - x.y1), 0);

/** Couture : même règle que la soudure (couverture, précision, points à côté), toutes les coutures doivent tenir. */
export function stitchOutcome(base: string, strokes: readonly (readonly Point[])[]): { score: number; joined: boolean; coverage: number[] } & CraftBonus {
  const w = scoreWeld(leatherSeams(base), strokes);
  const notes: string[] = [];
  const bonus: Partial<Record<Stat, number>> = {};
  if (w.joined && w.spill < .05 && w.weld >= .9) {
    bonus.speed = 2;
    notes.push('Couture nette : vitesse +2');
  }
  return { score: w.weld, joined: w.joined, coverage: w.perSeam.map(x => x.coverage), bonus, notes };
}

// ---------------------------------------------------------------- Objet fabriqué
export const equipRarity = (score: number) => (score < .05 ? 0 : score < .35 ? 1 : score < .65 ? 2 : score < .9 ? 3 : 4);
export const equipVerdict = (score: number) => (score < .05 ? 'Ça ressemble à rien… mais ça se porte.'
  : score < .35 ? 'Bricolage approximatif.' : score < .65 ? 'Du solide travail ork.' : score < .9 ? 'Une belle pièce !' : 'Chef-d\'œuvre du Mek !');

/**
 * Pièce fabriquée : statistiques de la recette tirées au hasard (un travail soigné les monte), plus les bonus du
 * mini-jeu ; rareté et qualité selon le score (0 à 1).
 */
export function craftEquipment(base: string, score: number, extra: CraftBonus, seed: number, level: number, name?: string, atelier = 4): { item: Item; verdict: string } {
  const recipe = recipeFor(base);
  if (!recipe) throw new Error(`Recette inconnue : ${base}`);
  const r = rng(seed >>> 0);
  score = Math.max(0, Math.min(1, score));
  const scale = craftLevelScale(level);
  const workmanship = (.6 + .6 * score) * scale;
  const values = new Map<Stat, number>();
  for (const s of recipe.stats) values.set(s.stat, (s.min + r() * (s.max - s.min)) * workmanship);
  for (const [stat, v] of Object.entries(extra.bonus) as [Stat, number][]) values.set(stat, (values.get(stat) ?? 0) + v * scale);
  const affixes: Affix[] = [...values.entries()].map(([stat, v], i) => ({ stat, kind: i % 2 ? 'suffix' : 'prefix', tier: 1, value: Math.max(1, Math.round(v)) }));
  const item: Item = {
    id: `mek-${base}-${seed >>> 0}`, base: bases.findIndex(b => b.id === base), level: Math.max(1, Math.floor(level)), rarity: Math.min(maxCraftRarity(atelier), equipRarity(score)),
    quality: Math.min(5, Math.floor(score * 5.5)), affixes, sockets: Math.floor(r() * (1 + 2 * score)),
    name: name ?? `${recipeLabel(recipe)} ${score >= .9 ? 'de maître' : score >= .65 ? 'du Mek' : score >= .35 ? 'solide' : 'bricolé'}`,
  };
  return { item, verdict: equipVerdict(score) };
}
