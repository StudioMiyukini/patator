/*
 * @id     mge.engine.towers
 * @do     tours_defense
 * @role   moteur
 * @layer  domaine
 * @human  Tours de défense génériques, pures et sans DOM : niveaux d'amélioration (portée, cadence, dégâts, vitesse
 *         des projectiles, éclaboussure, ralentissement, coût), modes de ciblage (premier, dernier, plus proche, plus
 *         fort, plus faible), visée anticipée (point d'interception d'une cible mobile), système de projectiles
 *         (tir instantané ou balle), revente. Les cibles sont de simples objets : l'appelant les fait vivre.
 */

export type TargetMode = 'first' | 'last' | 'nearest' | 'strongest' | 'weakest';
export const TARGET_MODES: readonly TargetMode[] = ['first', 'last', 'nearest', 'strongest', 'weakest'];

export type TowerLevel = {
  /** Portée (même unité que les positions). */
  range: number;
  /** Tirs par seconde. */
  rate: number;
  damage: number;
  /** Vitesse des projectiles ; 0 = tir instantané (laser, éclair). */
  projectileSpeed: number;
  /** Rayon des dégâts de zone à l'impact (0 = cible seule). */
  splash?: number;
  /** Ralentissement infligé : multiplicateur de vitesse et durée (s). */
  slow?: { factor: number; duration: number };
  /** Coût de ce niveau (achat pour le niveau 0, amélioration ensuite). */
  cost: number;
};

export type TowerDef = { id: string; levels: readonly TowerLevel[]; /** Ciblage par défaut. */ mode?: TargetMode };

/** Cible vue par une tour. `progress` : avancée sur le parcours (plus grand = plus près de la sortie). */
export type TowerTarget = { id: number; x: number; y: number; vx?: number; vy?: number; hp: number; progress?: number; alive?: boolean };

export type Shot = {
  tower: number;
  target: number;
  x: number; y: number;
  vx: number; vy: number;
  /** Point visé (interception calculée au tir). */
  aimX: number; aimY: number;
  damage: number;
  splash: number;
  slow?: { factor: number; duration: number };
  /** Durée de vie restante (s). */
  life: number;
  /** Suit sa cible (missile) au lieu d'aller au point visé. */
  homing: boolean;
};

export type Hit = { tower: number; target: number; damage: number; x: number; y: number; splash: number; slow?: { factor: number; duration: number } };

/**
 * Point d'interception d'une cible mobile par un projectile de vitesse `speed` partant de `from`.
 * Renvoie la position actuelle de la cible si elle est immobile, ou si l'interception est impossible.
 */
export function leadTarget(from: { x: number; y: number }, t: TowerTarget, speed: number) {
  const vx = t.vx ?? 0, vy = t.vy ?? 0;
  if (speed <= 0 || (!vx && !vy)) return { x: t.x, y: t.y, time: 0 };
  const dx = t.x - from.x, dy = t.y - from.y;
  const a = vx * vx + vy * vy - speed * speed;
  const b = 2 * (dx * vx + dy * vy);
  const c = dx * dx + dy * dy;
  let time: number;
  if (Math.abs(a) < 1e-9) time = b !== 0 ? -c / b : -1;
  else {
    const disc = b * b - 4 * a * c;
    if (disc < 0) return { x: t.x, y: t.y, time: 0 };
    const s = Math.sqrt(disc);
    const t1 = (-b - s) / (2 * a), t2 = (-b + s) / (2 * a);
    time = Math.min(t1, t2) > 0 ? Math.min(t1, t2) : Math.max(t1, t2);
  }
  if (!(time > 0)) return { x: t.x, y: t.y, time: 0 };
  return { x: t.x + vx * time, y: t.y + vy * time, time };
}

let nextTowerId = 1;

export class Tower {
  readonly id = nextTowerId++;
  level = 0;
  mode: TargetMode;
  cooldown = 0;
  /** Total investi (achat + améliorations), pour la revente. */
  spent: number;
  /** Cible du dernier tir (pour l'orientation du sprite). */
  lastTarget?: number;
  /** Angle de visée courant (radians), pour faire tourner la tourelle. */
  angle = 0;

  constructor(readonly def: TowerDef, public x: number, public y: number) {
    this.mode = def.mode ?? 'first';
    this.spent = def.levels[0].cost;
  }

  get stats(): TowerLevel {
    return this.def.levels[this.level];
  }

  /** Prix de l'amélioration suivante, ou `undefined` au niveau maximal. */
  upgradeCost() {
    return this.def.levels[this.level + 1]?.cost;
  }

  /** Améliore la tour si le budget suffit ; renvoie le prix payé (0 si impossible). */
  upgrade(budget = Infinity) {
    const cost = this.upgradeCost();
    if (cost === undefined || cost > budget) return 0;
    this.level++;
    this.spent += cost;
    return cost;
  }

  /** Valeur de revente (par défaut 70 % de l'investi). */
  sellValue(ratio = .7) {
    return Math.floor(this.spent * ratio + 1e-9);                 // 90 × 0,7 = 62,999… en flottant : on veut 63
  }

  inRange(t: TowerTarget) {
    const r = this.stats.range;
    return (t.x - this.x) ** 2 + (t.y - this.y) ** 2 <= r * r;
  }

  /** Choisit une cible à portée selon le mode ; `canSee` filtre en plus (ligne de vue). */
  pick(targets: Iterable<TowerTarget>, canSee?: (t: TowerTarget) => boolean): TowerTarget | undefined {
    let best: TowerTarget | undefined, score = -Infinity;
    for (const t of targets) {
      if (t.alive === false || t.hp <= 0 || !this.inRange(t) || (canSee && !canSee(t))) continue;
      const d2 = (t.x - this.x) ** 2 + (t.y - this.y) ** 2;
      const p = t.progress ?? 0;
      const s = this.mode === 'first' ? p : this.mode === 'last' ? -p : this.mode === 'nearest' ? -d2
        : this.mode === 'strongest' ? t.hp : -t.hp;
      // Égalité : la plus avancée, puis l'identifiant le plus petit (déterministe).
      if (s > score || (s === score && best && (p > (best.progress ?? 0) || (p === (best.progress ?? 0) && t.id < best.id)))) {
        best = t;
        score = s;
      }
    }
    return best;
  }

  /**
   * Avance d'un pas : recharge, choisit une cible et tire (plusieurs tirs si `dt` couvre plusieurs périodes).
   * Les tirs sont ajoutés à `out` (à confier à un {@link ProjectileSystem}).
   */
  update(dt: number, targets: readonly TowerTarget[], out: Shot[], options: { canSee?: (t: TowerTarget) => boolean; homing?: boolean } = {}) {
    this.cooldown -= dt;
    const st = this.stats;
    if (st.rate <= 0) return;
    while (this.cooldown <= 0) {
      const target = this.pick(targets, options.canSee);
      if (!target) { this.cooldown = Math.max(this.cooldown, 0); return; }
      const aim = leadTarget(this, target, st.projectileSpeed);
      this.angle = Math.atan2(aim.y - this.y, aim.x - this.x);
      this.lastTarget = target.id;
      const dx = aim.x - this.x, dy = aim.y - this.y, d = Math.hypot(dx, dy) || 1;
      const speed = st.projectileSpeed;
      out.push({
        tower: this.id, target: target.id, x: this.x, y: this.y,
        vx: speed ? (dx / d) * speed : 0, vy: speed ? (dy / d) * speed : 0, aimX: aim.x, aimY: aim.y,
        damage: st.damage, splash: st.splash ?? 0, slow: st.slow,
        life: speed ? (d / speed) * 1.5 + .1 : 0, homing: !!options.homing,
      });
      this.cooldown += 1 / st.rate;
    }
  }
}

/**
 * Projectiles des tours : instantanés (touchent au tir) ou balles qui volent vers le point visé (ou suivent leur cible).
 * `update` renvoie les impacts, avec la liste des cibles touchées par l'éclaboussure.
 */
export class ProjectileSystem {
  shots: Shot[] = [];
  /** Rayon de contact d'une balle avec sa cible. */
  hitRadius = .35;

  add(shots: readonly Shot[]) {
    for (const s of shots) this.shots.push(s);
  }

  update(dt: number, targets: readonly TowerTarget[]): (Hit & { victims: number[] })[] {
    const byId = new Map<number, TowerTarget>();
    for (const t of targets) byId.set(t.id, t);
    const hits: (Hit & { victims: number[] })[] = [];
    const impact = (s: Shot, x: number, y: number, direct?: TowerTarget) => {
      const victims: number[] = [];
      if (s.splash > 0) {
        for (const t of targets) if (t.alive !== false && t.hp > 0 && (t.x - x) ** 2 + (t.y - y) ** 2 <= s.splash * s.splash) victims.push(t.id);
      } else if (direct && direct.alive !== false && direct.hp > 0) victims.push(direct.id);
      hits.push({ tower: s.tower, target: s.target, damage: s.damage, x, y, splash: s.splash, slow: s.slow, victims });
    };
    const keep: Shot[] = [];
    for (const s of this.shots) {
      const target = byId.get(s.target);
      if (s.life <= 0 && s.vx === 0 && s.vy === 0) {                  // tir instantané
        impact(s, target?.x ?? s.aimX, target?.y ?? s.aimY, target);
        continue;
      }
      if (s.homing && target && target.hp > 0 && target.alive !== false) {
        const sp = Math.hypot(s.vx, s.vy), dx = target.x - s.x, dy = target.y - s.y, d = Math.hypot(dx, dy) || 1;
        s.vx = (dx / d) * sp;
        s.vy = (dy / d) * sp;
      }
      const step = Math.hypot(s.vx, s.vy) * dt;
      // Contact avec la cible le long du déplacement de l'image (pas de traversée à grande vitesse).
      if (target && target.hp > 0 && target.alive !== false) {
        const ex = s.x + s.vx * dt, ey = s.y + s.vy * dt;
        const t = closestT(s.x, s.y, ex, ey, target.x, target.y);
        const px = s.x + (ex - s.x) * t, py = s.y + (ey - s.y) * t;
        if ((px - target.x) ** 2 + (py - target.y) ** 2 <= this.hitRadius * this.hitRadius) { impact(s, px, py, target); continue; }
      }
      // Arrivée au point visé (cible morte ou esquivée) : impact au sol (utile pour l'éclaboussure).
      const toAim = Math.hypot(s.aimX - s.x, s.aimY - s.y);
      if (!s.homing && toAim <= step) { impact(s, s.aimX, s.aimY); continue; }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life > 0) keep.push(s);
    }
    this.shots = keep;
    return hits;
  }
}

function closestT(ax: number, ay: number, bx: number, by: number, px: number, py: number) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  return l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
}

/**
 * Effets de ralentissement en cours par cible : le plus fort l'emporte, chacun expire après sa durée.
 * `factor(id)` donne le multiplicateur de vitesse courant (1 = normal).
 */
export class SlowEffects {
  private slows = new Map<number, { factor: number; left: number }[]>();

  apply(id: number, slow: { factor: number; duration: number }) {
    const list = this.slows.get(id) ?? [];
    list.push({ factor: slow.factor, left: slow.duration });
    this.slows.set(id, list);
  }

  update(dt: number) {
    for (const [id, list] of this.slows) {
      const kept = list.filter(s => (s.left -= dt) > 0);
      if (kept.length) this.slows.set(id, kept); else this.slows.delete(id);
    }
  }

  factor(id: number) {
    const list = this.slows.get(id);
    return list ? Math.min(...list.map(s => s.factor)) : 1;
  }
}
