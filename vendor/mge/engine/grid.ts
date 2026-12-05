/*
 * @id     mge.engine.grid
 * @do     grille_chemins
 * @role   moteur
 * @layer  domaine
 * @human  Grille de cases à coûts (case bloquée = Infinity) et ses outils de déplacement, purs et sans DOM :
 *         A* (4 ou 8 voisins, pas de coupe de coin, tas binaire), lissage de chemin par ligne de vue, ligne de vue
 *         « supercover », et champ de flux (flow field) pour déplacer des centaines d'unités vers une ou plusieurs
 *         cibles avec un seul calcul. Coordonnées en cases entières (x vers la droite, y vers le bas).
 */

export type Cell = { x: number; y: number };

/** Grille de coûts : 1 = sol normal, > 1 = plus lent (boue, sable), Infinity = infranchissable. */
export class Grid {
  readonly cost: Float32Array;

  constructor(readonly width: number, readonly height: number, fill = 1) {
    if (!(width > 0 && height > 0) || !Number.isInteger(width) || !Number.isInteger(height)) throw Error('grille : dimensions invalides');
    this.cost = new Float32Array(width * height).fill(fill);
  }

  /**
   * Grille depuis des lignes de texte : `#` bloqué, `.` ou espace = 1, chiffre 1–9 = coût, autre caractère : `legend`.
   * Pratique pour les niveaux écrits à la main et les tests.
   */
  static fromRows(rows: readonly string[], legend: Readonly<Record<string, number>> = {}) {
    const g = new Grid(Math.max(...rows.map(r => r.length)), rows.length);
    rows.forEach((row, y) => {
      for (let x = 0; x < g.width; x++) {
        const c = row[x] ?? '.';
        g.cost[y * g.width + x] = c in legend ? legend[c] : c === '#' ? Infinity : c >= '1' && c <= '9' ? Number(c) : 1;
      }
    });
    return g;
  }

  inside(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  index(x: number, y: number) {
    return y * this.width + x;
  }

  costAt(x: number, y: number) {
    return this.inside(x, y) ? this.cost[y * this.width + x] : Infinity;
  }

  walkable(x: number, y: number) {
    return this.costAt(x, y) !== Infinity;
  }

  setCost(x: number, y: number, cost: number) {
    if (this.inside(x, y)) this.cost[y * this.width + x] = cost;
  }

  block(x: number, y: number, blocked = true) {
    this.setCost(x, y, blocked ? Infinity : 1);
  }

  /** Copie indépendante (tester une tour avant de la poser sans casser la grille). */
  clone() {
    const g = new Grid(this.width, this.height);
    g.cost.set(this.cost);
    return g;
  }
}

/** Tas binaire minimal sur des indices de case (priorité flottante). */
export class MinHeap {
  private items: number[] = [];
  private prio: number[] = [];

  get size() {
    return this.items.length;
  }

  push(item: number, priority: number) {
    const a = this.items, p = this.prio;
    let i = a.length;
    a.push(item);
    p.push(priority);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (p[parent] <= priority) break;
      a[i] = a[parent]; p[i] = p[parent];
      i = parent;
    }
    a[i] = item; p[i] = priority;
  }

  pop(): number {
    const a = this.items, p = this.prio;
    const top = a[0];
    const lastItem = a.pop()!, lastPrio = p.pop()!;
    if (a.length) {
      let i = 0;
      const n = a.length;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i, mp = lastPrio;
        if (l < n && p[l] < mp) { m = l; mp = p[l]; }
        if (r < n && p[r] < mp) { m = r; mp = p[r]; }
        if (m === i) break;
        a[i] = a[m]; p[i] = p[m];
        i = m;
      }
      a[i] = lastItem; p[i] = lastPrio;
    }
    return top;
  }
}

const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const SQRT2 = Math.SQRT2;

export type PathOptions = {
  /** Déplacements en diagonale (défaut : vrai). Jamais à travers un coin bloqué. */
  diagonal?: boolean;
  /** Garde-fou : nombre maximal de cases explorées (défaut : toute la grille). */
  maxIterations?: number;
};

/** Le pas (dx, dy) depuis (x, y) est-il permis ? (diagonale : les deux cases latérales doivent être libres). */
function stepAllowed(g: Grid, x: number, y: number, dx: number, dy: number) {
  if (!g.walkable(x + dx, y + dy)) return false;
  return dx === 0 || dy === 0 || (g.walkable(x + dx, y) && g.walkable(x, y + dy));
}

/**
 * A* de `start` à `goal` (cases comprises). Coût d'un pas = coût de la case d'arrivée × longueur du pas (1 ou √2).
 * Renvoie `null` si le but est inatteignable ou bloqué.
 */
export function findPath(g: Grid, start: Cell, goal: Cell, options: PathOptions = {}): Cell[] | null {
  if (!g.walkable(start.x, start.y) || !g.walkable(goal.x, goal.y)) return null;
  const diagonal = options.diagonal ?? true;
  const n = g.width * g.height;
  const limit = options.maxIterations ?? n;
  const gScore = new Float64Array(n).fill(Infinity);
  const from = new Int32Array(n).fill(-1);
  const closed = new Uint8Array(n);
  const s = g.index(start.x, start.y), t = g.index(goal.x, goal.y);
  // Heuristique admissible : octile (8 voisins) ou Manhattan (4), × coût minimal de la grille.
  let minCost = Infinity;
  for (let i = 0; i < n; i++) if (g.cost[i] < minCost) minCost = g.cost[i];
  const h = (x: number, y: number) => {
    const dx = Math.abs(x - goal.x), dy = Math.abs(y - goal.y);
    return minCost * (diagonal ? Math.max(dx, dy) + (SQRT2 - 1) * Math.min(dx, dy) : dx + dy);
  };
  const open = new MinHeap();
  gScore[s] = 0;
  open.push(s, h(start.x, start.y));
  let iterations = 0;
  const dirs = diagonal ? 8 : 4;
  while (open.size && iterations++ < limit) {
    const cur = open.pop();
    if (closed[cur]) continue;
    if (cur === t) break;
    closed[cur] = 1;
    const cx = cur % g.width, cy = (cur - cx) / g.width;
    for (let k = 0; k < dirs; k++) {
      const [dx, dy] = DIRS8[k];
      if (!stepAllowed(g, cx, cy, dx, dy)) continue;
      const nx = cx + dx, ny = cy + dy, ni = ny * g.width + nx;
      if (closed[ni]) continue;
      const tentative = gScore[cur] + g.cost[ni] * (dx && dy ? SQRT2 : 1);
      if (tentative < gScore[ni]) {
        gScore[ni] = tentative;
        from[ni] = cur;
        open.push(ni, tentative + h(nx, ny));
      }
    }
  }
  if (s !== t && from[t] < 0) return null;
  const path: Cell[] = [];
  for (let i = t; i !== -1; i = i === s ? -1 : from[i]) path.push({ x: i % g.width, y: Math.floor(i / g.width) });
  return path.reverse();
}

/** Coût total d'un chemin (pour comparer des itinéraires, chiffrer une tour qui allonge le parcours…). */
export function pathCost(g: Grid, path: readonly Cell[]) {
  let c = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    c += g.costAt(b.x, b.y) * (a.x !== b.x && a.y !== b.y ? SQRT2 : 1);
  }
  return c;
}

/**
 * Ligne de vue entre deux cases : toutes les cases traversées par le segment (« supercover », coins compris)
 * doivent être franchissables. Sert au tir des tours et au lissage des chemins.
 */
export function lineOfSight(g: Grid, a: Cell, b: Cell) {
  let x = a.x, y = a.y;
  const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
  const sx = b.x > a.x ? 1 : -1, sy = b.y > a.y ? 1 : -1;
  if (!g.walkable(x, y)) return false;
  let ix = 0, iy = 0;
  while (ix < dx || iy < dy) {
    const decision = (1 + 2 * ix) * dy - (1 + 2 * iy) * dx;
    if (decision === 0) {
      // Passage exact par un coin : les deux cases voisines doivent être libres.
      if (!g.walkable(x + sx, y) || !g.walkable(x, y + sy)) return false;
      x += sx; y += sy; ix++; iy++;
    } else if (decision < 0) { x += sx; ix++; } else { y += sy; iy++; }
    if (!g.walkable(x, y)) return false;
  }
  return true;
}

/**
 * Lissage « tirer la ficelle » : garde seulement les points tournants nécessaires (ligne de vue de l'un à l'autre),
 * pour des déplacements naturels au lieu des zigzags de la grille. Ne lisse pas à travers les cases chères.
 */
export function smoothPath(g: Grid, path: readonly Cell[]): Cell[] {
  if (path.length < 3) return path.slice();
  const out: Cell[] = [path[0]];
  let anchor = 0;
  for (let i = 2; i < path.length; i++) {
    const uniform = g.costAt(path[i].x, path[i].y) === g.costAt(path[anchor].x, path[anchor].y);
    if (!uniform || !lineOfSight(g, path[anchor], path[i])) {
      out.push(path[i - 1]);
      anchor = i - 1;
    }
  }
  out.push(path[path.length - 1]);
  return out;
}

/**
 * Champ de flux : distance (pondérée par les coûts) de chaque case à la cible la plus proche, et direction du pas
 * suivant. Un seul calcul (Dijkstra) pour toutes les unités ; à refaire quand la grille ou les cibles changent.
 */
export class FlowField {
  /** Distance à la cible la plus proche (Infinity : inatteignable). */
  readonly distance: Float32Array;
  /** Pas suivant par case (−1, 0 ou 1 ; 0/0 sur une cible ou une case inatteignable). */
  readonly dirX: Int8Array;
  readonly dirY: Int8Array;

  constructor(readonly grid: Grid, targets: readonly Cell[], options: { diagonal?: boolean } = {}) {
    const g = grid, n = g.width * g.height;
    const diagonal = options.diagonal ?? true;
    this.distance = new Float32Array(n).fill(Infinity);
    this.dirX = new Int8Array(n);
    this.dirY = new Int8Array(n);
    const dist = this.distance;
    const open = new MinHeap();
    for (const t of targets) {
      if (!g.walkable(t.x, t.y)) continue;
      dist[g.index(t.x, t.y)] = 0;
      open.push(g.index(t.x, t.y), 0);
    }
    const dirs = diagonal ? 8 : 4;
    const done = new Uint8Array(n);
    while (open.size) {
      const cur = open.pop();
      if (done[cur]) continue;
      done[cur] = 1;
      const cx = cur % g.width, cy = (cur - cx) / g.width;
      // Propagation à rebours : entrer dans `cur` depuis un voisin coûte le coût de `cur`.
      for (let k = 0; k < dirs; k++) {
        const [dx, dy] = DIRS8[k];
        const nx = cx + dx, ny = cy + dy;
        if (!g.walkable(nx, ny) || !stepAllowed(g, nx, ny, -dx, -dy)) continue;
        const ni = ny * g.width + nx;
        const d = dist[cur] + g.cost[cur] * (dx && dy ? SQRT2 : 1);
        if (d < dist[ni]) {
          dist[ni] = d;
          this.dirX[ni] = -dx;
          this.dirY[ni] = -dy;
          open.push(ni, d);
        }
      }
    }
  }

  /** Direction du pas suivant depuis une case (0, 0 sur une cible, hors grille ou si inatteignable). */
  direction(x: number, y: number): Cell {
    if (!this.grid.inside(x, y)) return { x: 0, y: 0 };
    const i = this.grid.index(x, y);
    return { x: this.dirX[i], y: this.dirY[i] };
  }

  distanceAt(x: number, y: number) {
    return this.grid.inside(x, y) ? this.distance[this.grid.index(x, y)] : Infinity;
  }

  /**
   * Direction continue (normalisée) pour une position en cases fractionnaires : moyenne pondérée des directions des
   * quatre cases voisines — des déplacements fluides au lieu de virages à 45°.
   */
  sample(px: number, py: number): { x: number; y: number } {
    const x0 = Math.floor(px - .5), y0 = Math.floor(py - .5);
    const fx = px - .5 - x0, fy = py - .5 - y0;
    let vx = 0, vy = 0;
    for (const [ox, oy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]] as const) {
      const d = this.direction(x0 + ox, y0 + oy);
      const len = Math.hypot(d.x, d.y) || 1;
      vx += (d.x / len) * w;
      vy += (d.y / len) * w;
    }
    const len = Math.hypot(vx, vy);
    if (len < 1e-6) {
      const d = this.direction(Math.floor(px), Math.floor(py));
      const l = Math.hypot(d.x, d.y) || 1;
      return { x: d.x / l, y: d.y / l };
    }
    return { x: vx / len, y: vy / len };
  }

  /** Chemin de case en case en suivant le champ (pour l'aperçu du parcours ennemi d'un tower defense). */
  trace(from: Cell, maxSteps = this.grid.width * this.grid.height): Cell[] {
    const out: Cell[] = [{ ...from }];
    let { x, y } = from;
    for (let k = 0; k < maxSteps; k++) {
      const d = this.direction(x, y);
      if (!d.x && !d.y) break;
      x += d.x; y += d.y;
      out.push({ x, y });
    }
    return out;
  }
}
