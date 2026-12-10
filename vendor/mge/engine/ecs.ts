export class ECS {
  private next = 0;
  readonly alive = new Set<number>();
  private stores = new Map<string, Map<number, unknown>>();

  create() {
    const id = this.next++;
    this.alive.add(id);
    return id;
  }

  set<T>(id: number, key: string, value: T) {
    if (!this.alive.has(id)) {
      throw Error('Unknown entity');
    }
    let s = this.stores.get(key);
    if (!s) {
      this.stores.set(key, s = new Map());
    }
    s.set(id, value);
    return value;
  }

  get<T>(id: number, key: string): T | undefined {
    return this.stores.get(key)?.get(id) as T | undefined;
  }

  destroy(id: number) {
    this.alive.delete(id);
    for (const s of this.stores.values()) {
      s.delete(id);
    }
  }

  query(...keys: string[]) {
    return [...this.alive].filter(id => keys.every(k => this.stores.get(k)?.has(id)));
  }
}

export class Events<T> {
  private listeners = new Set<(event: T) => void>();

  subscribe(fn: (event: T) => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(event: T) {
    for (const fn of [...this.listeners]) {
      fn(event);
    }
  }
}
