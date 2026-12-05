/*
 * @id     mge.engine.growth
 * @do     minuteurs_croissance
 * @role   moteur
 * @layer  domaine
 * @human  Minuteurs de croissance (cultures, constructions, fabrications longues) à N stades, calculés à partir
 *         d'horodatages : ils avancent donc aussi hors ligne, sans boucle à faire tourner. Accélérations limitées
 *         dans le temps (arrosage, engrais, bonus), flétrissement si l'on oublie de récolter, plafond de rattrapage
 *         hors ligne, et garde-fous contre une horloge qui recule. Tout est pur et sérialisable en JSON.
 */

export type CropDef = {
  id: string;
  /** Durée de chaque stade (s), du semis à la maturité : [3600, 3600, 7200] = 3 stades, mûr après 4 h. */
  stages: readonly number[];
  /** Temps (s) passé mûr avant de flétrir ; absent : ne flétrit jamais. */
  witherAfter?: number;
  /** Récolte de base. */
  yield?: number;
  /** Repousse après récolte : stade auquel la plante revient (absent : la parcelle se vide). */
  regrowTo?: number;
};

/** Accélération : la croissance va `factor` fois plus vite entre `from` et `to` (ms epoch). */
export type Boost = { from: number; to: number; factor: number };

/** Parcelle (sérialisable) : tout est en millisecondes depuis l'epoch, comme `Date.now()`. */
export type Plot = {
  crop: string;
  plantedAt: number;
  boosts: Boost[];
  /** Avance (s de croissance) déjà acquise, au départ d'une repousse. */
  head: number;
  /** Dernier horodatage vu (anti-retour en arrière de l'horloge). */
  seen: number;
};

export type GrowthOptions = {
  /** Plafond du temps hors ligne pris en compte (s), pour éviter un rattrapage d'une semaine. Défaut : illimité. */
  maxOffline?: number;
};

export type PlotState = {
  /** Stade courant (0 = semis ; `stages.length` = mûr). */
  stage: number;
  /** Avancement dans le stade courant (0 → 1 ; 1 une fois mûr). */
  stageProgress: number;
  /** Avancement total (0 → 1). */
  progress: number;
  ripe: boolean;
  withered: boolean;
  /** Secondes réelles avant maturité au rythme actuel (0 si mûr). */
  remaining: number;
  /** Secondes de croissance acquises. */
  grown: number;
};

export function plant(def: CropDef, now: number): Plot {
  if (!def.stages.length || def.stages.some(s => !(s > 0))) throw Error(`culture ${def.id} : stades invalides`);
  return { crop: def.id, plantedAt: now, boosts: [], head: 0, seen: now };
}

const total = (def: CropDef) => def.stages.reduce((s, d) => s + d, 0);

/**
 * Secondes de croissance entre `a` et `b` (ms), accélérations comprises. Les accélérations qui se chevauchent ne se
 * cumulent pas : la plus forte s'applique sur chaque intervalle.
 */
function grownBetween(boosts: readonly Boost[], a: number, b: number) {
  if (b <= a) return 0;
  const cuts = new Set([a, b]);
  for (const x of boosts) { if (x.from > a && x.from < b) cuts.add(x.from); if (x.to > a && x.to < b) cuts.add(x.to); }
  const pts = [...cuts].sort((p, q) => p - q);
  let s = 0;
  for (let i = 1; i < pts.length; i++) {
    const mid = (pts[i - 1] + pts[i]) / 2;
    let f = 1;
    for (const x of boosts) if (x.from <= mid && mid < x.to) f = Math.max(f, x.factor);
    s += ((pts[i] - pts[i - 1]) / 1000) * f;
  }
  return s;
}

/** Instant effectif : jamais avant le dernier instant vu (horloge reculée), plafonné hors ligne. */
function effectiveNow(plot: Plot, now: number, options: GrowthOptions) {
  let t = Math.max(now, plot.seen);
  if (options.maxOffline !== undefined) t = Math.min(t, plot.seen + options.maxOffline * 1000);
  return t;
}

/** État d'une parcelle à l'instant `now` (pur : ne modifie rien). */
export function stateAt(plot: Plot, def: CropDef, now: number, options: GrowthOptions = {}): PlotState {
  const t = effectiveNow(plot, now, options);
  const need = total(def);
  const grown = plot.head + grownBetween(plot.boosts, plot.plantedAt, t);
  const ripe = grown >= need;
  let stage = 0, acc = 0;
  while (stage < def.stages.length && grown >= acc + def.stages[stage]) acc += def.stages[stage++];
  const stageProgress = ripe ? 1 : (grown - acc) / def.stages[stage];
  let withered = false;
  if (ripe && def.witherAfter !== undefined) {
    // Instant de maturité (en temps réel) : on cherche quand la croissance a atteint `need`.
    const ripeAt = timeToReach(plot, need - plot.head);
    withered = (t - ripeAt) / 1000 >= def.witherAfter;
  }
  // Temps réel restant au rythme actuel (accélération en cours prise en compte jusqu'à sa fin).
  let remaining = 0;
  if (!ripe) remaining = (timeToReach(plot, need - plot.head, t) - t) / 1000;
  return { stage, stageProgress, progress: Math.min(1, grown / need), ripe, withered, remaining, grown };
}

/** Instant (ms) où la croissance depuis la plantation atteint `amount` secondes. */
function timeToReach(plot: Plot, amount: number, from = plot.plantedAt) {
  let have = grownBetween(plot.boosts, plot.plantedAt, from);
  if (have >= amount) {
    // Recherche dichotomique dans le passé.
    let lo = plot.plantedAt, hi = from;
    for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; if (grownBetween(plot.boosts, plot.plantedAt, mid) >= amount) hi = mid; else lo = mid; }
    return hi;
  }
  // Futur : on avance d'intervalle en intervalle (accélérations à venir comprises).
  let t = from;
  const edges = plot.boosts.flatMap(b => [b.from, b.to]).filter(e => e > from).sort((a, b) => a - b);
  for (const e of [...edges, Infinity]) {
    let f = 1;
    const probe = e === Infinity ? t + 1 : (t + e) / 2;
    for (const b of plot.boosts) if (b.from <= probe && probe < b.to) f = Math.max(f, b.factor);
    const gain = e === Infinity ? Infinity : ((e - t) / 1000) * f;
    if (have + gain >= amount) return t + ((amount - have) / f) * 1000;
    have += gain;
    t = e;
  }
  return t;
}

/** Note l'instant vu (à appeler à chaque sauvegarde) : une horloge reculée ensuite ne fera pas régresser la plante. */
export function touch(plot: Plot, now: number) {
  plot.seen = Math.max(plot.seen, now);
}

/** Accélère la croissance (`factor` ×) pendant `duration` secondes à partir de `now` (arrosage, engrais). */
export function boost(plot: Plot, now: number, duration: number, factor: number) {
  plot.boosts.push({ from: now, to: now + duration * 1000, factor });
  // Ménage : les accélérations entièrement passées et déjà comptées restent utiles au calcul ; on garde les 16 dernières.
  if (plot.boosts.length > 16) plot.boosts.splice(0, plot.boosts.length - 16);
  touch(plot, now);
}

/**
 * Récolte : renvoie la quantité (0 si pas mûr ou flétri : la parcelle flétrie est simplement vidée) et l'état
 * suivant de la parcelle (`null` : parcelle vide ; sinon repousse depuis `regrowTo`).
 */
export function harvest(plot: Plot, def: CropDef, now: number, options: GrowthOptions = {}): { amount: number; plot: Plot | null } {
  const s = stateAt(plot, def, now, options);
  if (!s.ripe) return { amount: 0, plot };
  const amount = s.withered ? 0 : def.yield ?? 1;
  if (def.regrowTo === undefined || s.withered) return { amount, plot: null };
  const head = def.stages.slice(0, Math.min(def.regrowTo, def.stages.length - 1)).reduce((a, b) => a + b, 0);
  return { amount, plot: { crop: def.id, plantedAt: now, boosts: [], head, seen: Math.max(now, plot.seen) } };
}
