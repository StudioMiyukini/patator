import { rng, type Vec, type Biome, type Obstacle } from './world';

export class SpatialHash<T extends Vec> {
  private columns = new Map<number, Map<number, T[]>>();
  private freeColumns: Map<number, T[]>[] = [];
  private freeCells: T[][] = [];

  constructor(readonly size = 8) {
    if (!Number.isFinite(size) || size <= 0) {
      throw Error('invalid cell size');
    }
  }

  clear() {
    for (const column of this.columns.values()) {
      for (const cell of column.values()) {
        cell.length = 0;
        this.freeCells.push(cell);
      }
      column.clear();
      this.freeColumns.push(column);
    }
    this.columns.clear();
  }

  insert(v: T) {
    const x = Math.floor(v.x / this.size);
    const z = Math.floor(v.z / this.size);
    let column = this.columns.get(x);
    if (!column) {
      column = this.freeColumns.pop() ?? new Map();
      this.columns.set(x, column);
    }
    let cell = column.get(z);
    if (!cell) {
      cell = this.freeCells.pop() ?? [];
      column.set(z, cell);
    }
    cell.push(v);
  }

  /** Collecte les cellules recouvertes. L'appelant applique le test géométrique exact. */
  queryBounds(minX: number, minZ: number, maxX: number, maxZ: number, out: T[]) {
    out.length = 0;
    if (!Number.isFinite(minX) || !Number.isFinite(minZ) || !Number.isFinite(maxX) || !Number.isFinite(maxZ)) {
      return out;
    }

    const firstX = Math.floor(minX / this.size);
    const firstZ = Math.floor(minZ / this.size);
    const lastX = Math.floor(maxX / this.size);
    const lastZ = Math.floor(maxZ / this.size);
    const width = lastX - firstX + 1;
    const depth = lastZ - firstZ + 1;
    if (width <= 0 || depth <= 0) {
      return out;
    }

    // Un grand segment parcourt les cellules occupées sans visiter tout le vide.
    if (width > this.columns.size || depth > 32) {
      for (const [x, column] of this.columns) {
        if (x < firstX || x > lastX) continue;
        for (const [z, cell] of column) {
          if (z < firstZ || z > lastZ) continue;
          for (const v of cell) out.push(v);
        }
      }
      return out;
    }

    for (let dx = 0; dx < width; dx++) {
      const column = this.columns.get(firstX + dx);
      if (!column) continue;
      for (let dz = 0; dz < depth; dz++) {
        const cell = column.get(firstZ + dz);
        if (!cell) continue;
        for (const v of cell) out.push(v);
      }
    }
    return out;
  }

  query(p: Vec, r: number) {
    if (r < 0) return [];
    const candidates = this.queryBounds(p.x - r, p.z - r, p.x + r, p.z + r, []);
    return candidates.filter(v => Math.hypot(v.x - p.x, v.z - p.z) <= r);
  }
}

export type Chunk = {
  x: number;
  z: number;
  biome: Biome;
  obstacles: Obstacle[];
};

export class ChunkWorld {
  readonly active = new Map<string, Chunk>();

  constructor(readonly seed: number, readonly size = 32) {}

  generate(x: number, z: number): Chunk {
    const r = rng(this.seed ^ Math.imul(x, 73856093) ^ Math.imul(z, 19349663));
    const biome = (['desert', 'forest', 'snow', 'volcanic'] as const)[Math.floor(r() * 4)];
    const obstacles = Array.from({ length: 12 }, () => ({
      x: (x + r()) * this.size,
      z: (z + r()) * this.size,
      r: .5 + r(),
    }));
    return { x, z, biome, obstacles };
  }

  update(p: Vec, radius = 1) {
    const cx = Math.floor(p.x / this.size);
    const cz = Math.floor(p.z / this.size);
    const wanted = new Set<string>();

    for (let x = cx - radius; x <= cx + radius; x++) {
      for (let z = cz - radius; z <= cz + radius; z++) {
        const k = `${x},${z}`;
        wanted.add(k);
        if (!this.active.has(k)) {
          this.active.set(k, this.generate(x, z));
        }
      }
    }

    for (const k of this.active.keys()) {
      if (!wanted.has(k)) {
        this.active.delete(k);
      }
    }

    return [...this.active.values()];
  }
}
