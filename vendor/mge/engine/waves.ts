/*
 * @id     mge.engine.waves
 * @do     generer_vagues
 * @role   moteur
 * @layer  domaine
 * @human  Générateur de vagues d'ennemis, pur et déterministe (graine) : chaque vague reçoit un budget de points
 *         (courbe de difficulté) qu'elle dépense en ennemis pondérés et débloqués au fil des vagues, avec un boss
 *         toutes les N vagues. Le directeur enchaîne repos → apparitions → attente de la fin → repos et émet des
 *         événements (début de vague, apparition, vague nettoyée, toutes terminées). Aucun lien avec le rendu.
 */
import { rng } from './world';

export type WaveEnemy = {
  type: string;
  /** Points dépensés par cet ennemi sur le budget de la vague. */
  cost: number;
  /** Fréquence relative parmi les ennemis abordables (défaut 1). */
  weight?: number;
  /** Première vague où il peut apparaître (défaut 1). */
  minWave?: number;
  /** Dernière vague où il peut apparaître (défaut : toujours). */
  maxWave?: number;
};

export type WaveConfig = {
  enemies: readonly WaveEnemy[];
  /** Budget de la vague 1. */
  baseBudget: number;
  /** Croissance du budget par vague (multiplicative : 1.15 = +15 % par vague). Ignorée si `curve` est fourni. */
  growth?: number;
  /** Courbe de difficulté personnalisée : budget de la vague n (n ≥ 1). */
  curve?: (wave: number) => number;
  /** Intervalle entre deux apparitions (s) à la vague 1 ; raccourcit de `intervalDecay` par vague (plancher `minInterval`). */
  interval: number;
  intervalDecay?: number;
  minInterval?: number;
  /** Repos entre deux vagues (s). */
  rest: number;
  /** Boss : type et fréquence (toutes les `every` vagues, en fin de vague). */
  boss?: { type: string; every: number };
  /** Nombre de vagues (défaut : infini). */
  count?: number;
  /** Multiplicateur de PV des ennemis par vague (défaut : 1 + 8 % par vague). */
  hpScale?: (wave: number) => number;
  seed?: number;
  /** Lignes d'apparition (indices) : réparties en tourniquet si > 1. */
  lanes?: number;
};

export type Spawn = { type: string; at: number; lane: number; hpScale: number; boss?: boolean };
export type Wave = { index: number; budget: number; spawns: Spawn[]; duration: number };

/** Budget de points d'une vague (≥ 1). */
export function waveBudget(cfg: WaveConfig, index: number) {
  const b = cfg.curve ? cfg.curve(index) : cfg.baseBudget * Math.pow(cfg.growth ?? 1.15, index - 1);
  return Math.max(1, Math.round(b));
}

/**
 * Composition d'une vague (déterministe pour une graine et un indice donnés) : tirages pondérés parmi les ennemis
 * débloqués et abordables jusqu'à épuisement du budget, puis le boss éventuel.
 */
export function planWave(cfg: WaveConfig, index: number): Wave {
  const random = rng(((cfg.seed ?? 1) * 7919 + index * 104729) >>> 0);
  const budget = waveBudget(cfg, index);
  const pool = cfg.enemies.filter(e => (e.minWave ?? 1) <= index && (e.maxWave ?? Infinity) >= index && e.cost > 0);
  const interval = Math.max(cfg.minInterval ?? .2, cfg.interval * Math.pow(1 - (cfg.intervalDecay ?? .03), index - 1));
  const hp = cfg.hpScale ? cfg.hpScale(index) : 1 + .08 * (index - 1);
  const lanes = Math.max(1, cfg.lanes ?? 1);
  const spawns: Spawn[] = [];
  let left = budget, t = 0;
  for (let guard = 0; guard < 10000; guard++) {
    const affordable = pool.filter(e => e.cost <= left);
    if (!affordable.length) break;
    const total = affordable.reduce((s, e) => s + (e.weight ?? 1), 0);
    let r = random() * total;
    let pick = affordable[affordable.length - 1];
    for (const e of affordable) { r -= e.weight ?? 1; if (r <= 0) { pick = e; break; } }
    spawns.push({ type: pick.type, at: t, lane: spawns.length % lanes, hpScale: hp });
    left -= pick.cost;
    t += interval;
  }
  if (cfg.boss && cfg.boss.every > 0 && index % cfg.boss.every === 0) {
    spawns.push({ type: cfg.boss.type, at: t + interval, lane: 0, hpScale: hp, boss: true });
    t += interval;
  }
  return { index, budget, spawns, duration: t };
}

export type WaveEvent =
  | { type: 'waveStart'; wave: Wave }
  | { type: 'spawn'; wave: number; spawn: Spawn }
  | { type: 'waveCleared'; wave: number }
  | { type: 'allCleared'; waves: number };

export type DirectorState = 'idle' | 'rest' | 'spawning' | 'fighting' | 'done';

/**
 * Directeur de vagues : machine à états repos → apparitions → combat (jusqu'à ce que `alive` tombe à 0) → repos.
 * `update(dt, alive)` renvoie les événements de l'image (aussi transmis à `onEvent`).
 */
export class WaveDirector {
  state: DirectorState = 'idle';
  wave = 0;
  /** Temps restant du repos en cours (s). */
  restLeft = 0;
  private current?: Wave;
  private clock = 0;
  private next = 0;

  constructor(readonly config: WaveConfig, readonly onEvent?: (e: WaveEvent) => void) {}

  /** Lance la première vague après `delay` secondes de repos (défaut : le repos de la config). */
  start(delay = this.config.rest) {
    this.state = 'rest';
    this.restLeft = delay;
  }

  /** Le joueur appelle la vague suivante sans attendre la fin du repos (bonus classique de tower defense). */
  skipRest() {
    if (this.state === 'rest') this.restLeft = 0;
  }

  /** Progression de la vague en cours (0 → 1, apparitions comprises). */
  progress() {
    if (!this.current) return 0;
    return this.current.spawns.length ? Math.min(1, this.next / this.current.spawns.length) : 1;
  }

  update(dt: number, alive: number): WaveEvent[] {
    const events: WaveEvent[] = [];
    const emit = (e: WaveEvent) => { events.push(e); this.onEvent?.(e); };
    if (this.state === 'rest') {
      this.restLeft -= dt;
      if (this.restLeft <= 0) {
        this.wave++;
        this.current = planWave(this.config, this.wave);
        this.clock = 0;
        this.next = 0;
        this.state = 'spawning';
        emit({ type: 'waveStart', wave: this.current });
        dt = -this.restLeft;                         // le surplus de temps sert déjà aux apparitions
        this.restLeft = 0;
      }
    }
    if (this.state === 'spawning' && this.current) {
      this.clock += dt;
      const spawns = this.current.spawns;
      while (this.next < spawns.length && spawns[this.next].at <= this.clock + 1e-9) {
        emit({ type: 'spawn', wave: this.wave, spawn: spawns[this.next++] });
        alive++;
      }
      if (this.next >= spawns.length) this.state = 'fighting';
    }
    if (this.state === 'fighting' && alive <= 0) {
      emit({ type: 'waveCleared', wave: this.wave });
      if (this.config.count && this.wave >= this.config.count) {
        this.state = 'done';
        emit({ type: 'allCleared', waves: this.wave });
      } else {
        this.state = 'rest';
        this.restLeft = this.config.rest;
      }
    }
    return events;
  }
}
