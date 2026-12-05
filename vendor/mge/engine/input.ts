/*
 * @id     mge.engine.input
 * @do     actions_joueur
 * @role   moteur
 * @layer  domaine
 * @human  Entrées par actions, pures : le jeu parle d'« attaque » ou de « saut », jamais de touches. Une action
 *         reçoit plusieurs entrées (clavier, souris, manette, bouton tactile), se lit en « maintenue / pressée cette
 *         image / relâchée », garde un tampon (une pression juste avant de pouvoir agir compte quand même), donne des
 *         axes (gauche/droite → −1..1), se réaffecte et se sauvegarde. L'adaptateur DOM ne fait qu'appeler `feed`.
 *         Contient aussi un réservoir d'objets (pool) pour éviter les allocations dans la boucle de jeu.
 */

export type Bindings = Record<string, string[]>;

export class ActionMap {
  private bindings = new Map<string, Set<string>>();
  private down = new Set<string>();
  private now = new Set<string>();
  private before = new Set<string>();
  /** Instant (s) de la dernière pression de chaque action, pour le tampon. */
  private pressedAt = new Map<string, number>();
  private consumed = new Set<string>();
  private time = 0;

  constructor(bindings: Bindings = {}) {
    this.load(bindings);
  }

  /** Lie une action à des entrées (`'KeyW'`, `'Mouse0'`, `'Pad0:A'`, `'Touch:jump'`…). */
  bind(action: string, ...inputs: string[]) {
    const set = this.bindings.get(action) ?? new Set<string>();
    for (const i of inputs) set.add(i);
    this.bindings.set(action, set);
    return this;
  }

  unbind(action: string, input?: string) {
    if (input) this.bindings.get(action)?.delete(input);
    else this.bindings.delete(action);
  }

  /** Réaffecte : l'entrée quitte toute autre action puis remplace celles de `action` (écran de réglages). */
  rebind(action: string, input: string) {
    for (const set of this.bindings.values()) set.delete(input);
    this.bindings.set(action, new Set([input]));
  }

  /** Signale l'état d'une entrée physique (appelé par l'adaptateur clavier / souris / manette / tactile). */
  feed(input: string, pressed: boolean) {
    if (pressed) this.down.add(input); else this.down.delete(input);
  }

  /** Relâche tout (perte de focus de la fenêtre : évite les touches « collées »). */
  releaseAll() {
    this.down.clear();
  }

  /** À appeler une fois par image de jeu, avant de lire les actions. */
  update(dt: number) {
    this.time += dt;
    [this.before, this.now] = [this.now, this.before];
    this.now.clear();
    for (const [action, inputs] of this.bindings) {
      for (const i of inputs) if (this.down.has(i)) { this.now.add(action); break; }
      if (this.now.has(action) && !this.before.has(action)) { this.pressedAt.set(action, this.time); this.consumed.delete(action); }
    }
  }

  held(action: string) {
    return this.now.has(action);
  }

  pressed(action: string) {
    return this.now.has(action) && !this.before.has(action);
  }

  released(action: string) {
    return !this.now.has(action) && this.before.has(action);
  }

  /**
   * Pression tamponnée : vrai si l'action a été pressée il y a moins de `window` secondes et pas encore consommée.
   * Le saut pressé 0,1 s avant d'atterrir part quand même ; `consume` empêche de le déclencher deux fois.
   */
  buffered(action: string, window = .12) {
    const at = this.pressedAt.get(action);
    return at !== undefined && !this.consumed.has(action) && this.time - at <= window;
  }

  consume(action: string) {
    this.consumed.add(action);
  }

  /** Axe −1..1 à partir de deux actions (gauche / droite, haut / bas). */
  axis(negative: string, positive: string) {
    return (this.held(positive) ? 1 : 0) - (this.held(negative) ? 1 : 0);
  }

  /** Vecteur de déplacement normalisé (diagonales pas plus rapides). */
  vector(left: string, right: string, up: string, down: string) {
    const x = this.axis(left, right), y = this.axis(up, down), l = Math.hypot(x, y);
    return l > 1 ? { x: x / l, y: y / l } : { x, y };
  }

  save(): Bindings {
    const out: Bindings = {};
    for (const [a, set] of this.bindings) out[a] = [...set];
    return out;
  }

  load(bindings: Bindings) {
    this.bindings.clear();
    for (const [a, inputs] of Object.entries(bindings)) this.bind(a, ...inputs);
  }
}

/** Zone morte radiale d'un stick analogique (supprime la dérive, garde toute la plage utile). */
export function deadzone(x: number, y: number, dead = .18) {
  const l = Math.hypot(x, y);
  if (l < dead) return { x: 0, y: 0 };
  const k = Math.min(1, (l - dead) / (1 - dead)) / l;
  return { x: x * k, y: y * k };
}

/** Réservoir d'objets réutilisés (projectiles, particules, chiffres de dégâts) : pas de ramasse-miettes en combat. */
export class Pool<T> {
  private free: T[] = [];
  /** Objets actuellement prêtés. */
  live = 0;

  constructor(private create: () => T, private reset?: (item: T) => void, prefill = 0) {
    for (let i = 0; i < prefill; i++) this.free.push(create());
  }

  get available() {
    return this.free.length;
  }

  acquire(): T {
    this.live++;
    return this.free.pop() ?? this.create();
  }

  release(item: T) {
    this.reset?.(item);
    this.live = Math.max(0, this.live - 1);
    this.free.push(item);
  }
}
