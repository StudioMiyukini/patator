export class FixedLoop {
  private accumulator = 0;

  constructor(readonly step = 1 / 60, readonly maxSteps = 6) {}

  advance(elapsed: number, update: (dt: number) => void) {
    this.accumulator += Math.max(0, Math.min(elapsed, this.step * this.maxSteps));
    let n = 0;
    while (this.accumulator + 1e-10 >= this.step && n < this.maxSteps) {
      update(this.step);
      this.accumulator = Math.max(0, this.accumulator - this.step);
      n++;
    }
    return this.accumulator / this.step;
  }

  reset() {
    this.accumulator = 0;
  }
}

export class Animation {
  time = 0;

  constructor(readonly frames: number, readonly fps: number, readonly loop = true) {
    if (frames < 1 || fps <= 0) {
      throw Error('invalid animation');
    }
  }

  advance(dt: number) {
    this.time += Math.max(0, dt);
    const n = Math.floor(this.time * this.fps);
    return this.loop ? n % this.frames : Math.min(n, this.frames - 1);
  }

  reset() {
    this.time = 0;
  }
}

export function direction8(x: number, z: number) {
  return (Math.round(Math.atan2(x, z) / (Math.PI / 4)) + 8) % 8;
}

export interface StorageAdapter {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

/**
 * Sauvegarde versionnée. À la lecture : migrations de version en version (`migrations[v]` passe de v à v+1),
 * normalisation tolérante (on écarte ce qui est abîmé et on garde le reste), puis validation. Une sauvegarde
 * illisible est copiée dans `<clé>.bak` avant tout : elle n'est jamais écrasée sans copie.
 */
export type SaveOptions = {
  version?: number;
  migrations?: Record<number, (data: unknown) => unknown>;
  normalize?: (data: unknown) => unknown;
};

export class SaveStore<T> {
  readonly version: number;

  constructor(
    private storage: StorageAdapter,
    private key: string,
    private validate: (v: unknown) => v is T,
    private options: SaveOptions = {},
  ) {
    this.version = options.version ?? 1;
  }

  save(data: T) {
    this.storage.setItem(this.key, JSON.stringify({ version: this.version, data }));
  }

  read(): { status: 'missing' | 'unreadable'; backup?: boolean } | { status: 'loaded'; data: T; migrated: boolean } {
    let raw: string | null = null;
    try {
      raw = this.storage.getItem(this.key);
      if (raw === null) {
        return { status: 'missing' };
      }
      const p = JSON.parse(raw);
      let version = p?.version;
      let data: unknown = p?.data;
      if (!Number.isInteger(version) || version < 1 || version > this.version) throw new Error('version');
      const migrated = version < this.version;
      while (version < this.version) {
        const step = this.options.migrations?.[version];
        if (!step) throw new Error(`migration ${version}`);
        data = step(data);
        version++;
      }
      if (this.options.normalize) data = this.options.normalize(data);
      if (this.validate(data)) {
        return { status: 'loaded', data, migrated };
      }
    } catch {}
    return { status: 'unreadable', backup: raw !== null && this.backup(raw) };
  }

  /** Copie de secours d'une sauvegarde illisible (la première copie est gardée). */
  private backup(raw: string) {
    try {
      if (this.storage.getItem(`${this.key}.bak`) === null) this.storage.setItem(`${this.key}.bak`, raw);
      return true;
    } catch {
      return false;
    }
  }

  load(): T | null {
    const result = this.read();
    return result.status === 'loaded' ? result.data : null;
  }
}
