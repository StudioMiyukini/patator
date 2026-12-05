export type Vec = {
  x: number;
  z: number;
};

export type Obstacle = Vec & { r: number };

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const biomes = {
  desert: { ground: 0x9e7950, sky: 0x9b8060 },
  forest: { ground: 0x435b32, sky: 0x71856c },
  snow: { ground: 0xc9dce0, sky: 0xaabdcf },
  volcanic: { ground: 0x44332f, sky: 0x795044 },
};

export type Biome = keyof typeof biomes;

export function terrain(seed: number, biome: Biome): Obstacle[] {
  const random = rng(seed);
  const result: Obstacle[] = [];
  for (let i = 0; i < 60; i++) {
    const x = random() * 54 - 27;
    const z = random() * 54 - 27;
    const r = .65 + random() * 1.1;
    if (Math.hypot(x, z) < 4 || result.some(o => Math.hypot(x - o.x, z - o.z) < r + o.r + 1)) {
      continue;
    }
    result.push({ x, z, r: r * (biome === 'forest' ? 1.1 : 1) });
  }
  return result;
}

export class Navigation {
  private blocked = new Set<number>();
  constructor(obstacles: Obstacle[], readonly size = 60) {
    const center = (size - 1) / 2;
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        if (obstacles.some(o => Math.hypot(x - center - o.x, z - center - o.z) < o.r + .7)) {
          this.blocked.add(z * size + x);
        }
      }
    }
  }

  cell(p: Vec) {
    const size = this.size;
    const half = size / 2;
    return (
      Math.max(0, Math.min(size - 1, Math.floor(p.z + half))) * size +
      Math.max(0, Math.min(size - 1, Math.floor(p.x + half)))
    );
  }

  point(i: number): Vec {
    const center = (this.size - 1) / 2;
    return { x: i % this.size - center, z: Math.floor(i / this.size) - center };
  }

  path(from: Vec, to: Vec): Vec[] {
    const size = this.size;
    const start = this.cell(from);
    const goal = this.cell(to);
    if (this.blocked.has(goal)) {
      return [];
    }

    const open = new Set([start]);
    const prev = new Map<number, number>();
    const g = new Map([[start, 0]]);
    const h = (i: number) => Math.abs(i % size - goal % size) + Math.abs(Math.floor(i / size) - Math.floor(goal / size));

    while (open.size) {
      let cur = -1;
      let best = Infinity;
      for (const i of open) {
        const f = g.get(i)! + h(i);
        if (f < best) {
          best = f;
          cur = i;
        }
      }

      if (cur === goal) {
        const out: Vec[] = [];
        while (cur !== start) {
          out.push(this.point(cur));
          cur = prev.get(cur)!;
        }
        return out.reverse();
      }

      open.delete(cur);
      const x = cur % size;
      const z = Math.floor(cur / size);
      for (const n of [x > 0 ? cur - 1 : -1, x < size - 1 ? cur + 1 : -1, z > 0 ? cur - size : -1, z < size - 1 ? cur + size : -1]) {
        if (n < 0 || this.blocked.has(n)) {
          continue;
        }
        const cost = g.get(cur)! + 1;
        if (cost < (g.get(n) ?? Infinity)) {
          g.set(n, cost);
          prev.set(n, cur);
          open.add(n);
        }
      }
    }

    return [];
  }
}

/** Rectangle de monde (mètres). */
export type Bounds = { minX: number; maxX: number; minZ: number; maxZ: number };

/** Interface commune des navigations (arène historique et niveaux). */
export interface PathFinder {
  path(from: Vec, to: Vec): Vec[];
}

/**
 * Navigation des niveaux : grille de 1 m sur un rectangle quelconque, obstacles rastérisés (seules les cellules
 * proches de chaque obstacle sont testées), A* avec file de priorité binaire, départage déterministe par ordre
 * d'insertion, et plafond de nœuds explorés (un ennemi bloqué ne fige pas la partie).
 * La classe `Navigation` (arène de 60 m) reste inchangée pour la compatibilité.
 */
export class GridNavigation implements PathFinder {
  readonly cols: number;
  readonly rows: number;
  private readonly blocked: Uint8Array;

  constructor(obstacles: readonly Obstacle[], readonly bounds: Bounds, readonly clearance = .7, readonly maxNodes = 6000) {
    this.cols = Math.max(1, Math.ceil(bounds.maxX - bounds.minX));
    this.rows = Math.max(1, Math.ceil(bounds.maxZ - bounds.minZ));
    this.blocked = new Uint8Array(this.cols * this.rows);
    for (const o of obstacles) {
      const reach = o.r + clearance;
      const x0 = Math.max(0, Math.floor(o.x - reach - bounds.minX));
      const x1 = Math.min(this.cols - 1, Math.floor(o.x + reach - bounds.minX));
      const z0 = Math.max(0, Math.floor(o.z - reach - bounds.minZ));
      const z1 = Math.min(this.rows - 1, Math.floor(o.z + reach - bounds.minZ));
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) {
          const cx = bounds.minX + x + .5;
          const cz = bounds.minZ + z + .5;
          if (Math.hypot(cx - o.x, cz - o.z) < reach) this.blocked[z * this.cols + x] = 1;
        }
      }
    }
  }

  cell(p: Vec) {
    const x = Math.max(0, Math.min(this.cols - 1, Math.floor(p.x - this.bounds.minX)));
    const z = Math.max(0, Math.min(this.rows - 1, Math.floor(p.z - this.bounds.minZ)));
    return z * this.cols + x;
  }

  point(i: number): Vec {
    return { x: this.bounds.minX + (i % this.cols) + .5, z: this.bounds.minZ + Math.floor(i / this.cols) + .5 };
  }

  isBlocked(p: Vec) {
    return this.blocked[this.cell(p)] === 1;
  }

  /** Cellules atteignables depuis un point (parcours en largeur, 4 voisins) : 1 = atteignable. */
  reachableFrom(p: Vec): Uint8Array {
    const seen = new Uint8Array(this.cols * this.rows);
    const start = this.cell(p);
    if (this.blocked[start]) return seen;
    const queue = [start];
    seen[start] = 1;
    for (let q = 0; q < queue.length; q++) {
      const cur = queue[q];
      const x = cur % this.cols, z = Math.floor(cur / this.cols);
      const next = [x > 0 ? cur - 1 : -1, x < this.cols - 1 ? cur + 1 : -1, z > 0 ? cur - this.cols : -1, z < this.rows - 1 ? cur + this.cols : -1];
      for (const n of next) {
        if (n >= 0 && !seen[n] && !this.blocked[n]) {
          seen[n] = 1;
          queue.push(n);
        }
      }
    }
    return seen;
  }

  /** Cellule libre la plus proche (anneaux de distance croissante, ordre fixe), ou -1 au-delà de `radius`. */
  nearestFree(i: number, radius: number) {
    const x0 = i % this.cols, z0 = Math.floor(i / this.cols);
    for (let r = 1; r <= radius; r++) {
      let best = -1, bestD = Infinity;
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const x = x0 + dx, z = z0 + dz;
        if (x < 0 || z < 0 || x >= this.cols || z >= this.rows) continue;
        const n = z * this.cols + x;
        const d = dx * dx + dz * dz;
        if (!this.blocked[n] && d < bestD) { best = n; bestD = d; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }

  path(from: Vec, to: Vec): Vec[] {
    const cols = this.cols;
    const start = this.cell(from);
    let goal = this.cell(to);
    // But dans une cellule bloquée (cible collée à un mur, la marge de navigation dépasse son rayon) : on vise la
    // cellule libre la plus proche au lieu de renoncer (l'acteur fonçait sinon droit dans l'obstacle).
    if (this.blocked[goal]) goal = this.nearestFree(goal, 2);
    if (goal < 0 || start === goal) return [];
    const gx = goal % cols;
    const gz = Math.floor(goal / cols);
    const h = (i: number) => Math.abs((i % cols) - gx) + Math.abs(Math.floor(i / cols) - gz);
    const g = new Map<number, number>([[start, 0]]);
    const prev = new Map<number, number>();
    const closed = new Set<number>();
    // Tas binaire de [f, ordre, cellule] : départage par ordre d'insertion (déterministe).
    const heap: [number, number, number][] = [];
    let order = 0;
    const push = (f: number, i: number) => {
      heap.push([f, order++, i]);
      let k = heap.length - 1;
      while (k > 0) {
        const parent = (k - 1) >> 1;
        const a = heap[parent], b = heap[k];
        if (a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])) break;
        heap[parent] = b;
        heap[k] = a;
        k = parent;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1, r = l + 1;
          let m = k;
          const less = (a: [number, number, number], b: [number, number, number]) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
          if (l < heap.length && less(heap[l], heap[m])) m = l;
          if (r < heap.length && less(heap[r], heap[m])) m = r;
          if (m === k) break;
          [heap[k], heap[m]] = [heap[m], heap[k]];
          k = m;
        }
      }
      return top;
    };
    push(h(start), start);
    let explored = 0;
    while (heap.length) {
      const [, , cur] = pop();
      if (closed.has(cur)) continue;
      if (cur === goal) {
        const out: Vec[] = [];
        let c = cur;
        while (c !== start) {
          out.push(this.point(c));
          c = prev.get(c)!;
        }
        return out.reverse();
      }
      closed.add(cur);
      if (++explored > this.maxNodes) return [];
      const x = cur % cols;
      const z = Math.floor(cur / cols);
      const neighbours = [x > 0 ? cur - 1 : -1, x < cols - 1 ? cur + 1 : -1, z > 0 ? cur - cols : -1, z < this.rows - 1 ? cur + cols : -1];
      for (const n of neighbours) {
        if (n < 0 || this.blocked[n] || closed.has(n)) continue;
        const cost = g.get(cur)! + 1;
        if (cost < (g.get(n) ?? Infinity)) {
          g.set(n, cost);
          prev.set(n, cur);
          push(cost + h(n), n);
        }
      }
    }
    return [];
  }
}

export function segmentHit(a: Vec, b: Vec, c: Vec, r: number) {
  const x = b.x - a.x;
  const z = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((c.x - a.x) * x + (c.z - a.z) * z) / (x * x + z * z || 1)));
  return Math.hypot(a.x + x * t - c.x, a.z + z * t - c.z) <= r;
}

/** Première intersection le long d'un segment, ou null si le cercle n'est pas touché. */
export function segmentCircleTime(a: Vec, b: Vec, c: Vec, r: number): number | null {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const fx = a.x - c.x;
  const fz = a.z - c.z;

  const start = fx * fx + fz * fz - r * r;
  if (start <= 0) {
    return 0;
  }

  const length = dx * dx + dz * dz;
  if (length === 0) {
    return null;
  }

  const dot = fx * dx + fz * dz;
  const discriminant = dot * dot - length * start;
  if (discriminant < 0) {
    return null;
  }

  const t = (-dot - Math.sqrt(discriminant)) / length;
  return t >= 0 && t <= 1 ? t : null;
}
