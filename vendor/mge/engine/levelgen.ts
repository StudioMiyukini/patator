import { GridNavigation, rng, type Bounds, type Obstacle, type Vec } from './world';

/**
 * Générateur de niveaux par tuiles, à la manière de Diablo II — générique et déterministe (graine → même niveau).
 *
 * 1. Grille `cols × rows` de cellules carrées de `tileSize` mètres.
 * 2. **Fil conducteur** : chemin principal sans recoupement de l'entrée à la sortie (longueur bornée), avec des
 *    **jalons** à des fractions du chemin (camp, relais, boss…) fournis par le jeu.
 * 3. **Embranchements** courts terminés en cul-de-sac (meutes d'élite, butin).
 * 4. Murs sur chaque bord de cellule utilisée, avec une **ouverture** vers chaque voisine reliée : les cellules non
 *    reliées restent fermées (labyrinthe), les cellules inutilisées sont inaccessibles.
 * 5. Intérieur des tuiles construit par le jeu (`TileTemplate.build`) ; tout obstacle posé sur la « colonne
 *    vertébrale » (centre ↔ ouvertures) est refusé : l'entrée et la sortie restent **toujours reliées**.
 * 6. Meutes d'ennemis décidées par le jeu (`packsFor`) et posées sur des points libres de leur cellule.
 */

/** 0 = nord (z−), 1 = est (x+), 2 = sud (z+), 3 = ouest (x−). */
export type Side = 0 | 1 | 2 | 3;
const DX = [0, 1, 0, -1];
const DZ = [-1, 0, 1, 0];
const OPPOSITE: readonly Side[] = [2, 3, 0, 1];

export type LevelCell = {
  index: number;
  cx: number;
  cz: number;
  /** `start`, `path`, `exit`, `branch`, `deadend` ou un rôle de jalon (`camp`, `boss`…). */
  role: string;
  /** Position sur le chemin principal (0 = départ), ou celle de la cellule d'où part l'embranchement. */
  pathIndex: number;
  /** Avancement 0..1 le long du fil conducteur (difficulté croissante). */
  progress: number;
  onPath: boolean;
  open: [boolean, boolean, boolean, boolean];
  /** Côtés fusionnés avec la voisine (grand espace) : aucun mur, pas même une ouverture. */
  merged: [boolean, boolean, boolean, boolean];
  template: string;
  center: Vec;
};

export type PackSpec = { types: readonly string[]; elite?: boolean; tag?: string };
export type Pack = { id: string; cell: number; role: string; progress: number; elite: boolean; tag?: string; members: { type: string; pos: Vec }[] };

export type TileContext = {
  cell: Readonly<LevelCell>;
  random: () => number;
  size: number;
  /** Coin nord-ouest de la cellule (mètres). */
  origin: Vec;
  /** Pose un obstacle (coordonnées monde) ; refusé (false) s'il gêne le passage ou sort de la cellule. */
  obstacle: (x: number, z: number, r: number, kind?: string) => boolean;
  /** Raccourci : obstacle en coordonnées locales 0..size. */
  local: (lx: number, lz: number, r: number, kind?: string) => boolean;
};

export type TileTemplate = {
  id: string;
  /** Rôles de cellule acceptés (`*` = tous). */
  roles: readonly string[];
  weight: number;
  build: (ctx: TileContext) => void;
};

export type LevelSpec = {
  seed: number;
  cols: number;
  rows: number;
  tileSize: number;
  pathLength: readonly [number, number];
  branches: number;
  branchLength: readonly [number, number];
  /** Jalons sur le chemin principal : `at` = fraction 0..1 (1 = juste avant la sortie). */
  milestones: readonly { role: string; at: number }[];
  templates: readonly TileTemplate[];
  /** Murs de bord : rayon et espacement des « blocs », largeur d'ouverture, type de décor. */
  wall: { radius: number; spacing: number; gap: number; kind?: string };
  /** Largeur libre garantie autour de la colonne vertébrale (m). */
  corridor: number;
  /** Rayon autour de l'entrée sans aucun ennemi (défaut : 0,75 × taille de tuile). À garder au-delà du rayon d'aggro. */
  safeRadius?: number;
  packsFor: (cell: Readonly<LevelCell>, random: () => number) => readonly PackSpec[];
  /**
   * Grands espaces, de temps en temps : une cellule du chemin s'élargit en un bloc de 2 × 2 (parfois 3 × 2) tuiles
   * sans murs intérieurs. `chance` par cellule du chemin, `max` par niveau. Les nouvelles cellules ont le rôle
   * `plaza`.
   */
  openAreas?: { chance: number; max: number };
};

export type Level = {
  spec: Pick<LevelSpec, 'seed' | 'cols' | 'rows' | 'tileSize'>;
  bounds: Bounds;
  cells: LevelCell[];
  /** Index de grille → cellule utilisée (ou undefined). */
  grid: (LevelCell | undefined)[];
  /** Indices de grille du chemin principal, du départ à la sortie. */
  path: number[];
  start: Vec;
  exit: Vec;
  obstacles: Obstacle[];
  /** Type de décor suggéré par obstacle (même index), pour l'habillage. */
  decorHints: (string | undefined)[];
  packs: Pack[];
  /** Centre de la cellule de chaque jalon (`camp`, `boss`…). */
  marks: Record<string, Vec>;
};

const distToSegment = (p: Vec, a: Vec, b: Vec) => {
  const x = b.x - a.x, z = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1)));
  return Math.hypot(a.x + x * t - p.x, a.z + z * t - p.z);
};

/** Choix pondéré déterministe. */
function pick<T extends { weight: number }>(items: readonly T[], random: () => number): T | undefined {
  const total = items.reduce((s, i) => s + Math.max(0, i.weight), 0);
  if (total <= 0) return items[0];
  let roll = random() * total;
  for (const i of items) {
    roll -= Math.max(0, i.weight);
    if (roll < 0) return i;
  }
  return items[items.length - 1];
}

export function generateLevel(spec: LevelSpec): Level {
  const { cols, rows, tileSize: size } = spec;
  const random = rng(spec.seed);
  const idx = (x: number, z: number) => z * cols + x;
  const inside = (x: number, z: number) => x >= 0 && z >= 0 && x < cols && z < rows;

  // ---------------------------------------------------------------- 1. Chemin principal (marche sans recoupement)
  const [minLen, maxLen] = spec.pathLength;
  const wanted = Math.min(cols * rows, minLen + Math.floor(random() * (maxLen - minLen + 1)));
  let path: number[] = [];
  for (let attempt = 0; attempt < 400 && path.length < wanted; attempt++) {
    const sx = Math.floor(random() * Math.max(1, Math.floor(cols / 3)));
    const sz = Math.floor(random() * rows);
    const trail = [idx(sx, sz)];
    const used = new Set(trail);
    while (trail.length < wanted) {
      const cur = trail[trail.length - 1];
      const x = cur % cols, z = Math.floor(cur / cols);
      const options: { side: Side; weight: number }[] = [];
      for (const side of [0, 1, 2, 3] as Side[]) {
        const nx = x + DX[side], nz = z + DZ[side];
        if (!inside(nx, nz) || used.has(idx(nx, nz))) continue;
        // Éviter les culs-de-sac immédiats : préférer les cases qui gardent des voisins libres ; tendance vers l'est.
        let free = 0;
        for (const s2 of [0, 1, 2, 3]) {
          const fx = nx + DX[s2], fz = nz + DZ[s2];
          if (inside(fx, fz) && !used.has(idx(fx, fz))) free++;
        }
        options.push({ side, weight: (1 + free) * (side === 1 ? 2.2 : side === 3 ? .5 : 1) });
      }
      const choice = pick(options, random);
      if (!choice) break;
      const next = idx(x + DX[choice.side], z + DZ[choice.side]);
      trail.push(next);
      used.add(next);
    }
    if (trail.length > path.length) path = trail;
  }

  const cells: LevelCell[] = [];
  const grid: (LevelCell | undefined)[] = new Array(cols * rows);
  const makeCell = (index: number, role: string, pathIndex: number, onPath: boolean): LevelCell => {
    const cx = index % cols, cz = Math.floor(index / cols);
    const cell: LevelCell = {
      index, cx, cz, role, pathIndex, onPath, progress: path.length > 1 ? pathIndex / (path.length - 1) : 0,
      open: [false, false, false, false], merged: [false, false, false, false], template: '', center: { x: (cx + .5) * size, z: (cz + .5) * size },
    };
    grid[index] = cell;
    cells.push(cell);
    return cell;
  };
  const link = (a: LevelCell, b: LevelCell, merge = false) => {
    for (const side of [0, 1, 2, 3] as Side[]) {
      if (a.cx + DX[side] === b.cx && a.cz + DZ[side] === b.cz) {
        a.open[side] = true;
        b.open[OPPOSITE[side]] = true;
        if (merge) {
          a.merged[side] = true;
          b.merged[OPPOSITE[side]] = true;
        }
      }
    }
  };

  path.forEach((index, i) => makeCell(index, i === 0 ? 'start' : i === path.length - 1 ? 'exit' : 'path', i, true));
  for (let i = 1; i < path.length; i++) link(grid[path[i - 1]]!, grid[path[i]]!);

  // ---------------------------------------------------------------- 2. Jalons du fil conducteur
  const taken = new Set<number>([0, path.length - 1]);
  for (const m of spec.milestones) {
    let at = Math.round(m.at * (path.length - 2));
    at = Math.max(1, Math.min(path.length - 2, at));
    for (let d = 0; d < path.length && taken.has(at); d++) at = Math.max(1, Math.min(path.length - 2, at + (d % 2 ? -d : d)));
    if (taken.has(at) || path.length < 3) continue;
    taken.add(at);
    grid[path[at]]!.role = m.role;
  }

  // ---------------------------------------------------------------- 3. Embranchements (culs-de-sac)
  for (let b = 0; b < spec.branches; b++) {
    const roots = path.slice(1, -1).filter(i => {
      const c = grid[i]!;
      return c.role === 'path' && [0, 1, 2, 3].some(s => inside(c.cx + DX[s], c.cz + DZ[s]) && !grid[idx(c.cx + DX[s], c.cz + DZ[s])]);
    });
    if (!roots.length) break;
    let cur = grid[roots[Math.floor(random() * roots.length)]]!;
    const length = spec.branchLength[0] + Math.floor(random() * (spec.branchLength[1] - spec.branchLength[0] + 1));
    const root = cur;
    for (let step = 0; step < length; step++) {
      const options = ([0, 1, 2, 3] as Side[]).filter(s => inside(cur.cx + DX[s], cur.cz + DZ[s]) && !grid[idx(cur.cx + DX[s], cur.cz + DZ[s])]);
      if (!options.length) break;
      const side = options[Math.floor(random() * options.length)];
      const next = makeCell(idx(cur.cx + DX[side], cur.cz + DZ[side]), 'branch', root.pathIndex, false);
      next.progress = root.progress;
      link(cur, next);
      cur = next;
    }
    if (cur !== root) cur.role = 'deadend';
  }

  // ---------------------------------------------------------------- 3 bis. Grands espaces (de temps en temps)
  if (spec.openAreas) {
    let made = 0;
    for (let i = 1; i < path.length - 1 && made < spec.openAreas.max; i++) {
      const c = grid[path[i]]!;
      if (c.role !== 'path' || random() >= spec.openAreas.chance) continue;
      // Cellules déjà utilisées admises dans le bloc : la cellule elle-même et ses voisines de chemin.
      const allowed = new Set([path[i], path[i - 1], path[i + 1]].filter(k => grid[k]?.role === 'path' || k === path[i]));
      const big = random() < .35;
      const turn = Math.floor(random() * 8);
      for (let o = 0; o < 8; o++) {
        const v = (o + turn) % 8;
        const sx = v & 1 ? -1 : 1, sz = v & 2 ? -1 : 1;
        const [w, h] = big ? (v & 4 ? [3, 2] : [2, 3]) : [2, 2];
        const block: number[] = [];
        let ok = true;
        for (let a = 0; a < w && ok; a++) for (let b = 0; b < h && ok; b++) {
          const x = c.cx + sx * a, z = c.cz + sz * b;
          if (!inside(x, z)) { ok = false; break; }
          const k = idx(x, z);
          if (grid[k] && !allowed.has(k)) ok = false;
          else block.push(k);
        }
        if (!ok) continue;
        for (const k of block) if (!grid[k]) Object.assign(makeCell(k, 'plaza', c.pathIndex, false), { progress: c.progress });
        for (const k of block) for (const n of block) {
          const A = grid[k]!, B = grid[n]!;
          if (k < n && Math.abs(A.cx - B.cx) + Math.abs(A.cz - B.cz) === 1) link(A, B, true);
        }
        made++;
        break;
      }
    }
  }

  // ---------------------------------------------------------------- 4. Murs avec ouvertures
  const obstacles: Obstacle[] = [];
  const decorHints: (string | undefined)[] = [];
  const addObstacle = (x: number, z: number, r: number, kind?: string) => {
    obstacles.push({ x, z, r });
    decorHints.push(kind);
  };
  const { radius: wr, spacing, gap, kind: wallKind } = spec.wall;
  const wall = (ax: number, az: number, bx: number, bz: number, opening: boolean) => {
    const length = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(length / spacing));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      if (opening && Math.abs(t - .5) * length < gap / 2) continue;
      addObstacle(ax + (bx - ax) * t, az + (bz - az) * t, wr, wallKind);
    }
  };
  for (const c of cells) {
    const x0 = c.cx * size, z0 = c.cz * size, x1 = x0 + size, z1 = z0 + size;
    // Chaque bord partagé n'est construit qu'une fois : nord et ouest toujours, est et sud seulement en limite.
    if (!c.merged[0]) wall(x0, z0, x1, z0, c.open[0]);
    if (!c.merged[3]) wall(x0, z0, x0, z1, c.open[3]);
    const east = inside(c.cx + 1, c.cz) ? grid[idx(c.cx + 1, c.cz)] : undefined;
    const south = inside(c.cx, c.cz + 1) ? grid[idx(c.cx, c.cz + 1)] : undefined;
    if (!east) wall(x1, z0, x1, z1, false);
    if (!south) wall(x0, z1, x1, z1, false);
  }

  // ---------------------------------------------------------------- 5. Intérieur des tuiles (colonne vertébrale protégée)
  const wallCount = obstacles.length;
  for (const c of cells) {
    const candidates = spec.templates.filter(t => t.roles.includes(c.role) || t.roles.includes('*'));
    const template = pick(candidates, random);
    c.template = template?.id ?? '';
    if (!template) continue;
    const origin = { x: c.cx * size, z: c.cz * size };
    const spine = ([0, 1, 2, 3] as Side[]).filter(s => c.open[s]).map(s => ({
      x: c.center.x + DX[s] * size / 2, z: c.center.z + DZ[s] * size / 2,
    }));
    const margin = spec.wall.radius + .6;
    const obstacle = (x: number, z: number, r: number, kind?: string) => {
      if (x - r < origin.x + margin || x + r > origin.x + size - margin || z - r < origin.z + margin || z + r > origin.z + size - margin) return false;
      if (Math.hypot(x - c.center.x, z - c.center.z) < r + spec.corridor) return false;
      for (const end of spine) if (distToSegment({ x, z }, c.center, end) < r + spec.corridor) return false;
      for (let i = wallCount; i < obstacles.length; i++) {
        const o = obstacles[i];
        if (Math.hypot(o.x - x, o.z - z) < o.r + r + .3) return false;
      }
      addObstacle(x, z, r, kind);
      return true;
    };
    template.build({
      cell: c, random, size, origin, obstacle,
      local: (lx, lz, r, kind) => obstacle(origin.x + lx, origin.z + lz, r, kind),
    });
  }

  // ---------------------------------------------------------------- 6. Meutes d'ennemis
  const start = { ...grid[path[0]]!.center };
  const exit = { ...grid[path[path.length - 1]]!.center };
  // Zone réellement accessible depuis l'entrée : aucun ennemi dans une poche fermée par le décor.
  const levelBounds = { minX: 0, maxX: cols * size, minZ: 0, maxZ: rows * size };
  const reachNav = new GridNavigation(obstacles, levelBounds, .6);
  const reachable = reachNav.reachableFrom(start);
  const isFree = (p: Vec, clearance: number) => {
    if (!reachable[reachNav.cell(p)]) return false;
    for (const o of obstacles) if (Math.hypot(o.x - p.x, o.z - p.z) < o.r + clearance) return false;
    return true;
  };
  // Aucun ennemi dans le rayon de sécurité de l'entrée (le joueur ne réveille rien en apparaissant).
  const safeRadius = spec.safeRadius ?? size * .75;
  const packs: Pack[] = [];
  let packNumber = 0;
  for (const c of cells) {
    if (c.role === 'start') continue;
    const specs = spec.packsFor(c, random);
    for (const ps of specs) {
      const origin = { x: c.cx * size, z: c.cz * size };
      let anchor: Vec | undefined;
      for (let attempt = 0; attempt < 80 && !anchor; attempt++) {
        const p = { x: origin.x + size * (.2 + random() * .6), z: origin.z + size * (.2 + random() * .6) };
        if (isFree(p, 1.4) && Math.hypot(p.x - start.x, p.z - start.z) > safeRadius + 2.8) anchor = p;
      }
      // Meute d'objectif (marquée) : jamais abandonnée ; le centre de la tuile est toujours libre et atteignable.
      if (!anchor && ps.tag) anchor = { ...c.center };
      if (!anchor) continue;
      const members: Pack['members'] = [];
      ps.types.forEach((type, k) => {
        let pos = { ...anchor! };
        for (let attempt = 0; attempt < 16; attempt++) {
          const a = random() * Math.PI * 2, d = k === 0 ? 0 : 1 + random() * 1.8;
          const p = { x: anchor!.x + Math.cos(a) * d, z: anchor!.z + Math.sin(a) * d };
          if (isFree(p, .8)) {
            pos = p;
            break;
          }
        }
        members.push({ type, pos });
      });
      packs.push({ id: `p${packNumber++}`, cell: c.index, role: c.role, progress: c.progress, elite: ps.elite === true, tag: ps.tag, members });
    }
  }

  const marks: Record<string, Vec> = {};
  for (const c of cells) if (c.onPath && !['path', 'start', 'exit'].includes(c.role)) marks[c.role] = { ...c.center };
  marks.start = start;
  marks.exit = exit;

  return {
    spec: { seed: spec.seed, cols, rows, tileSize: size },
    bounds: { minX: 0, maxX: cols * size, minZ: 0, maxZ: rows * size },
    cells, grid, path, start, exit, obstacles, decorHints, packs, marks,
  };
}
