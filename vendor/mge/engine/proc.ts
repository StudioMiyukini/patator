/*
 * @id     mge.engine.proc
 * @do     generation_procedurale
 * @role   moteur
 * @layer  domaine
 * @human  Génération procédurale, pure et à graine (mêmes graines → mêmes mondes) : générateur aléatoire de qualité
 *         (mulberry32 : entiers, plages, tirages, mélange), table de butin pondérée, bruit de Perlin 2D et fBm
 *         (terrains, biomes, nuages), échantillonnage de Poisson (décor réparti sans paquets ni trous).
 */

/** Aléatoire à graine (mulberry32) avec les utilitaires courants. */
export class Random {
  private s: number;

  constructor(seed = 1) {
    this.s = seed >>> 0;
  }

  /** Flottant dans [0, 1). */
  next() {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min: number, max: number) {
    return min + (max - min) * this.next();
  }

  /** Entier dans [min, max] (bornes comprises). */
  int(min: number, max: number) {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  chance(p: number) {
    return this.next() < p;
  }

  pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.next() * list.length)];
  }

  /** Mélange de Fisher-Yates (copie). */
  shuffle<T>(list: readonly T[]): T[] {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /** Loi normale (Box-Muller) : dégâts variables, tailles naturelles. */
  gaussian(mean = 0, sd = 1) {
    const u = 1 - this.next(), v = this.next();
    return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  /** Sous-générateur indépendant (une graine par chunk, par niveau…). */
  fork(salt: number) {
    return new Random((Math.imul(this.s ^ salt, 0x9e3779b1) ^ salt) >>> 0);
  }
}

/** Table pondérée (butin, rencontres) : `pick` en O(log n). */
export class WeightedTable<T> {
  private items: T[] = [];
  private cumulative: number[] = [];
  total = 0;

  constructor(entries: readonly (readonly [T, number])[] = []) {
    for (const [item, w] of entries) this.add(item, w);
  }

  add(item: T, weight: number) {
    if (!(weight > 0)) return this;
    this.total += weight;
    this.items.push(item);
    this.cumulative.push(this.total);
    return this;
  }

  pick(random: Random | (() => number)): T {
    if (!this.items.length) throw Error('table pondérée vide');
    const r = (typeof random === 'function' ? random() : random.next()) * this.total;
    let lo = 0, hi = this.cumulative.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (this.cumulative[mid] > r) hi = mid; else lo = mid + 1; }
    return this.items[lo];
  }

  /** Probabilité de chaque entrée (affichage des chances de butin). */
  odds(): [T, number][] {
    return this.items.map((it, i) => [it, (this.cumulative[i] - (i ? this.cumulative[i - 1] : 0)) / this.total]);
  }
}

/** Bruit de Perlin 2D à graine (valeurs dans environ [-1, 1]). */
export class Perlin {
  private perm = new Uint8Array(512);

  constructor(seed = 1) {
    const r = new Random(seed);
    const p = r.shuffle(Array.from({ length: 256 }, (_, i) => i));
    for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];
  }

  noise(x: number, y: number) {
    const xi = Math.floor(x) & 255, yi = Math.floor(y) & 255;
    const xf = x - Math.floor(x), yf = y - Math.floor(y);
    const u = fade(xf), v = fade(yf);
    const p = this.perm;
    const aa = p[p[xi] + yi], ab = p[p[xi] + yi + 1], ba = p[p[xi + 1] + yi], bb = p[p[xi + 1] + yi + 1];
    const x1 = lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u);
    const x2 = lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u);
    return lerp(x1, x2, v) * 1.414;
  }

  /** Bruit fractal (fBm) : `octaves` couches de détails, normalisé dans environ [-1, 1]. */
  fbm(x: number, y: number, octaves = 4, lacunarity = 2, gain = .5) {
    let amp = 1, freq = 1, sum = 0, norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * this.noise(x * freq, y * freq);
      norm += amp;
      amp *= gain;
      freq *= lacunarity;
    }
    return sum / norm;
  }
}

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function grad(h: number, x: number, y: number) {
  switch (h & 7) {
    case 0: return x + y; case 1: return -x + y; case 2: return x - y; case 3: return -x - y;
    case 4: return x; case 5: return -x; case 6: return y; default: return -y;
  }
}

/**
 * Échantillonnage de Poisson (Bridson) dans un rectangle : points espacés d'au moins `minDist`, répartis sans
 * paquets ni grands vides (arbres, rochers, ressources). `accept` peut refuser des zones (eau, routes).
 */
export function poissonDisk(width: number, height: number, minDist: number, random: Random, accept?: (x: number, y: number) => boolean, tries = 30) {
  const cell = minDist / Math.SQRT2;
  const gw = Math.ceil(width / cell), gh = Math.ceil(height / cell);
  const grid = new Int32Array(gw * gh).fill(-1);
  const pts: { x: number; y: number }[] = [];
  const active: number[] = [];
  const put = (x: number, y: number) => {
    pts.push({ x, y });
    active.push(pts.length - 1);
    grid[Math.floor(y / cell) * gw + Math.floor(x / cell)] = pts.length - 1;
  };
  const ok = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height || (accept && !accept(x, y))) return false;
    const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
    for (let j = Math.max(0, gy - 2); j <= Math.min(gh - 1, gy + 2); j++)
      for (let i = Math.max(0, gx - 2); i <= Math.min(gw - 1, gx + 2); i++) {
        const k = grid[j * gw + i];
        if (k >= 0 && (pts[k].x - x) ** 2 + (pts[k].y - y) ** 2 < minDist * minDist) return false;
      }
    return true;
  };
  for (let k = 0; k < 50 && !pts.length; k++) {
    const x = random.range(0, width), y = random.range(0, height);
    if (!accept || accept(x, y)) put(x, y);
  }
  while (active.length) {
    const ai = random.int(0, active.length - 1), p = pts[active[ai]];
    let placed = false;
    for (let t = 0; t < tries; t++) {
      const ang = random.range(0, Math.PI * 2), r = random.range(minDist, 2 * minDist);
      const x = p.x + Math.cos(ang) * r, y = p.y + Math.sin(ang) * r;
      if (ok(x, y)) { put(x, y); placed = true; break; }
    }
    if (!placed) active.splice(ai, 1);
  }
  return pts;
}
