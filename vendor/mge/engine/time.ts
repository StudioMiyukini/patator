/*
 * @id     mge.engine.time
 * @do     temps_interpolations
 * @role   moteur
 * @layer  domaine
 * @human  Le temps du jeu, pur et sans DOM : courbes d'accélération (easing), interpolations de propriétés (tweens :
 *         délai, aller-retour, répétitions, enchaînement), minuteurs sur l'horloge de jeu (après, tous les, annulation,
 *         pause, ralenti / accéléré). Tout avance par `update(dt)` : figé en pause, cohérent avec la boucle fixe.
 */

export type Ease = (t: number) => number;

const bounceOut: Ease = t => {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375;
  return n * (t -= 2.625 / d) * t + .984375;
};

/** Courbes classiques (t de 0 à 1 → 0 à 1). */
export const EASE = {
  linear: (t => t) as Ease,
  inQuad: (t => t * t) as Ease,
  outQuad: (t => 1 - (1 - t) * (1 - t)) as Ease,
  inOutQuad: (t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2) as Ease,
  inCubic: (t => t ** 3) as Ease,
  outCubic: (t => 1 - (1 - t) ** 3) as Ease,
  inOutCubic: (t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) as Ease,
  outQuart: (t => 1 - (1 - t) ** 4) as Ease,
  inSine: (t => 1 - Math.cos((t * Math.PI) / 2)) as Ease,
  outSine: (t => Math.sin((t * Math.PI) / 2)) as Ease,
  inOutSine: (t => -(Math.cos(Math.PI * t) - 1) / 2) as Ease,
  outExpo: (t => t === 1 ? 1 : 1 - 2 ** (-10 * t)) as Ease,
  inBack: (t => 2.70158 * t ** 3 - 1.70158 * t * t) as Ease,
  outBack: (t => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2) as Ease,
  outElastic: (t => t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - .75) * ((2 * Math.PI) / 3)) + 1) as Ease,
  outBounce: bounceOut,
  inBounce: (t => 1 - bounceOut(1 - t)) as Ease,
} as const;
export type EaseName = keyof typeof EASE;

/** Interpolation linéaire, inverse et remappage (utilitaires de base). */
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const invLerp = (a: number, b: number, v: number) => (a === b ? 0 : (v - a) / (b - a));
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** Rapprochement exponentiel indépendant du nombre d'images (suivi de caméra, jauges) : `rate` = 1/s. */
export const damp = (current: number, target: number, rate: number, dt: number) => lerp(current, target, 1 - Math.exp(-rate * dt));

export type TweenOptions = {
  ease?: EaseName | Ease;
  delay?: number;
  /** Aller-retour (la valeur revient au départ). */
  yoyo?: boolean;
  /** Répétitions supplémentaires (Infinity : en boucle). */
  repeat?: number;
  onUpdate?: (t: number) => void;
  onComplete?: () => void;
};

type TweenEntry = {
  id: number;
  target: Record<string, number>;
  from: Record<string, number>;
  to: Record<string, number>;
  duration: number;
  time: number;
  delay: number;
  ease: Ease;
  yoyo: boolean;
  repeat: number;
  forward: boolean;
  onUpdate?: (t: number) => void;
  onComplete?: () => void;
  next?: () => void;
};

/** Gestionnaire d'interpolations : `to(obj, { x: 10 }, 0.4, { ease: 'outBack' })` anime les nombres d'un objet. */
export class Tweener {
  private list: TweenEntry[] = [];
  private seq = 1;

  get active() {
    return this.list.length;
  }

  to<T extends object>(target: T, props: Partial<Record<keyof T, number>>, duration: number, options: TweenOptions = {}) {
    const t = target as unknown as Record<string, number>;
    const from: Record<string, number> = {}, to: Record<string, number> = {};
    for (const [k, v] of Object.entries(props)) { from[k] = t[k]; to[k] = v as number; }
    const ease = typeof options.ease === 'function' ? options.ease : EASE[options.ease ?? 'outQuad'];
    const id = this.seq++;
    const entry: TweenEntry = {
      id, target: t, from, to, duration: Math.max(1e-6, duration), time: 0, delay: options.delay ?? 0, ease,
      yoyo: !!options.yoyo, repeat: options.repeat ?? 0, forward: true, onUpdate: options.onUpdate, onComplete: options.onComplete,
    };
    this.list.push(entry);
    const handle = {
      id,
      /** Enchaîne une autre interpolation à la fin de celle-ci. */
      then: (fn: () => void) => { entry.next = fn; return handle; },
    };
    return handle;
  }

  /** Annule une interpolation (par identifiant) ou toutes celles d'un objet. */
  cancel(what: number | object) {
    this.list = this.list.filter(e => (typeof what === 'number' ? e.id !== what : e.target !== what));
  }

  update(dt: number) {
    const done: TweenEntry[] = [];
    for (const e of this.list) {
      let left = dt;
      if (e.delay > 0) { const d = Math.min(e.delay, left); e.delay -= d; left -= d; if (e.delay > 0) continue; }
      e.time += left;
      while (e.time >= e.duration) {
        this.apply(e, 1);
        if (e.repeat <= 0) { done.push(e); break; }
        e.repeat--;
        e.time -= e.duration;
        if (e.yoyo) { e.forward = !e.forward; const tmp = e.from; e.from = e.to; e.to = tmp; }
      }
      if (!done.includes(e)) this.apply(e, e.time / e.duration);
    }
    if (done.length) {
      this.list = this.list.filter(e => !done.includes(e));
      for (const e of done) { e.onComplete?.(); e.next?.(); }
    }
  }

  private apply(e: TweenEntry, t: number) {
    const k = e.ease(Math.min(1, Math.max(0, t)));
    for (const key in e.to) e.target[key] = e.from[key] + (e.to[key] - e.from[key]) * k;
    e.onUpdate?.(k);
  }
}

type Timer = { id: number; at: number; every: number; fn: () => void; left: number };

/**
 * Minuteurs sur l'horloge de jeu : `after(2, fn)`, `every(0.5, fn, 3)`, `cancel(id)`. `timeScale` ralentit ou
 * accélère tout (ralenti d'impact, avance rapide) ; `paused` fige. Ordre de déclenchement stable (instant puis création).
 */
export class Scheduler {
  time = 0;
  timeScale = 1;
  paused = false;
  private timers: Timer[] = [];
  private seq = 1;

  after(seconds: number, fn: () => void) {
    return this.add(seconds, 0, fn, 1);
  }

  /** Répète toutes les `seconds` secondes, `times` fois (défaut : sans fin). */
  every(seconds: number, fn: () => void, times = Infinity) {
    return this.add(seconds, Math.max(1e-6, seconds), fn, times);
  }

  cancel(id: number) {
    this.timers = this.timers.filter(t => t.id !== id);
  }

  clear() {
    this.timers = [];
  }

  get pending() {
    return this.timers.length;
  }

  private add(delay: number, every: number, fn: () => void, times: number) {
    const id = this.seq++;
    this.timers.push({ id, at: this.time + Math.max(0, delay), every, fn, left: times });
    return id;
  }

  /** Avance l'horloge de `dt × timeScale` et déclenche dans l'ordre tout ce qui arrive à échéance. */
  update(dt: number) {
    if (this.paused) return;
    const end = this.time + dt * this.timeScale;
    for (;;) {
      let next: Timer | undefined;
      for (const t of this.timers) if (t.at <= end && (!next || t.at < next.at || (t.at === next.at && t.id < next.id))) next = t;
      if (!next) break;
      this.time = next.at;
      next.left--;
      if (next.left > 0 && next.every > 0) next.at += next.every;
      else this.timers = this.timers.filter(t => t !== next);
      next.fn();
    }
    this.time = end;
  }
}
