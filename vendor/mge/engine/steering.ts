/*
 * @id     mge.engine.steering
 * @do     pilotage_collisions
 * @role   moteur
 * @layer  domaine
 * @human  Mouvement des unités et collisions 2D, purs : comportements de pilotage de Reynolds (chercher, fuir,
 *         arriver, poursuivre, errer, séparation, cohésion, alignement, évitement d'obstacles) qui renvoient une
 *         force à additionner ; intégration avec vitesse et force maximales ; tests et résolution de collisions
 *         cercle/cercle, cercle/rectangle, rectangle/rectangle, segment/cercle.
 */

export type V2 = { x: number; y: number };

export const v2 = (x = 0, y = 0): V2 => ({ x, y });
export const len = (v: V2) => Math.hypot(v.x, v.y);
export const add = (a: V2, b: V2): V2 => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: V2, b: V2): V2 => ({ x: a.x - b.x, y: a.y - b.y });
export const scale = (v: V2, k: number): V2 => ({ x: v.x * k, y: v.y * k });
export const normalize = (v: V2): V2 => { const l = len(v); return l > 1e-9 ? { x: v.x / l, y: v.y / l } : { x: 0, y: 0 }; };
export const truncate = (v: V2, max: number): V2 => { const l = len(v); return l > max ? scale(v, max / l) : v; };
export const dist = (a: V2, b: V2) => Math.hypot(a.x - b.x, a.y - b.y);

/** Agent piloté. */
export type Agent = {
  pos: V2; vel: V2; maxSpeed: number; maxForce: number; radius?: number;
  /** Temps (s) pour atteindre la vitesse voulue (défaut 0,25) : plus court = plus nerveux. */
  response?: number;
};

/** Force qui amène la vitesse vers `desired` en `response` secondes, plafonnée à la force maximale. */
export function steer(a: Agent, desired: V2): V2 {
  return truncate(scale(sub(desired, a.vel), 1 / (a.response ?? .25)), a.maxForce);
}

/** Va vers la cible à pleine vitesse. */
export function seek(a: Agent, target: V2): V2 {
  return steer(a, scale(normalize(sub(target, a.pos)), a.maxSpeed));
}

export function flee(a: Agent, threat: V2, panicRadius = Infinity): V2 {
  if (dist(a.pos, threat) > panicRadius) return v2();
  return steer(a, scale(normalize(sub(a.pos, threat)), a.maxSpeed));
}

/** Va vers la cible en freinant dans `slowRadius` pour s'y arrêter sans la dépasser. */
export function arrive(a: Agent, target: V2, slowRadius = 2): V2 {
  const to = sub(target, a.pos), d = len(to);
  if (d < 1e-6) return steer(a, v2());
  const speed = d < slowRadius ? a.maxSpeed * (d / slowRadius) : a.maxSpeed;
  return steer(a, scale(to, speed / d));
}

/** Poursuit une cible mobile en visant où elle sera (horizon proportionnel à la distance). */
export function pursue(a: Agent, target: Agent): V2 {
  const t = dist(a.pos, target.pos) / Math.max(1e-6, a.maxSpeed + len(target.vel));
  return seek(a, add(target.pos, scale(target.vel, t)));
}

/** Errance douce : un point sur un cercle devant l'agent dérive au hasard (`random` : 0 → 1, à graine). */
export function wander(a: Agent, state: { angle: number }, random: () => number, jitter = .6, distance = 2, radius = 1): V2 {
  state.angle += (random() * 2 - 1) * jitter;
  const head = len(a.vel) > 1e-6 ? normalize(a.vel) : { x: 1, y: 0 };
  const centre = add(a.pos, scale(head, distance));
  return seek(a, { x: centre.x + Math.cos(state.angle) * radius, y: centre.y + Math.sin(state.angle) * radius });
}

/** Séparation : s'écarter des voisins trop proches (poids inverse de la distance). */
export function separation(a: Agent, neighbours: readonly Agent[], radius: number): V2 {
  let fx = 0, fy = 0, n = 0;
  for (const o of neighbours) {
    if (o === a) continue;
    const dx = a.pos.x - o.pos.x, dy = a.pos.y - o.pos.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < radius) { fx += dx / d / d; fy += dy / d / d; n++; }
  }
  if (!n) return v2();
  return steer(a, scale(normalize({ x: fx, y: fy }), a.maxSpeed));
}

export function cohesion(a: Agent, neighbours: readonly Agent[], radius: number): V2 {
  let cx = 0, cy = 0, n = 0;
  for (const o of neighbours) if (o !== a && dist(a.pos, o.pos) < radius) { cx += o.pos.x; cy += o.pos.y; n++; }
  return n ? seek(a, { x: cx / n, y: cy / n }) : v2();
}

export function alignment(a: Agent, neighbours: readonly Agent[], radius: number): V2 {
  let vx = 0, vy = 0, n = 0;
  for (const o of neighbours) if (o !== a && dist(a.pos, o.pos) < radius) { vx += o.vel.x; vy += o.vel.y; n++; }
  if (!n) return v2();
  return steer(a, scale(normalize({ x: vx, y: vy }), a.maxSpeed));
}

/** Évite les obstacles circulaires sur sa trajectoire (regard à `ahead` secondes). */
export function avoid(a: Agent, obstacles: readonly { x: number; y: number; r: number }[], ahead = .8): V2 {
  const speed = len(a.vel);
  if (speed < 1e-6) return v2();
  const dir = scale(a.vel, 1 / speed), reach = speed * ahead, r = a.radius ?? .5;
  let worst: { x: number; y: number; r: number } | undefined, best = Infinity;
  for (const o of obstacles) {
    const rel = sub(o, a.pos), along = rel.x * dir.x + rel.y * dir.y;
    if (along < 0 || along > reach + o.r) continue;
    const side = Math.abs(rel.x * dir.y - rel.y * dir.x);
    if (side < o.r + r && along < best) { best = along; worst = o; }
  }
  if (!worst) return v2();
  const rel = sub(worst, a.pos);
  // Écart latéral de l'obstacle par rapport à la trajectoire ; on pousse à l'opposé (obstacle pile devant :
  // côté gauche par convention), plus fort s'il est proche.
  const along = rel.x * dir.x + rel.y * dir.y;
  const perp = { x: rel.x - dir.x * along, y: rel.y - dir.y * along };
  const away = len(perp) > 1e-6 ? scale(normalize(perp), -1) : { x: -dir.y, y: dir.x };
  return scale(away, a.maxForce * (1 - best / (reach + worst.r)));
}

/** Somme pondérée de forces, tronquée à la force maximale. */
export function combine(a: Agent, ...weighted: [V2, number][]): V2 {
  let fx = 0, fy = 0;
  for (const [f, w] of weighted) { fx += f.x * w; fy += f.y * w; }
  return truncate({ x: fx, y: fy }, a.maxForce);
}

/** Intègre une force sur `dt` (semi-implicite), vitesse plafonnée. */
export function integrate(a: Agent, force: V2, dt: number) {
  a.vel = truncate(add(a.vel, scale(force, dt)), a.maxSpeed);
  a.pos = add(a.pos, scale(a.vel, dt));
}

// ——— Collisions ———

export type Circle = { x: number; y: number; r: number };
export type Aabb = { x: number; y: number; w: number; h: number };

/** Chevauchement de deux cercles : vecteur pour sortir `a` de `b` (ou `null`). */
export function circleCircle(a: Circle, b: Circle): V2 | null {
  const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy), overlap = a.r + b.r - d;
  if (overlap <= 0) return null;
  return d > 1e-9 ? { x: (dx / d) * overlap, y: (dy / d) * overlap } : { x: overlap, y: 0 };
}

export function aabbAabb(a: Aabb, b: Aabb): V2 | null {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (ox <= 0 || oy <= 0) return null;
  // Sortie par l'axe le moins enfoncé.
  if (ox < oy) return { x: a.x + a.w / 2 < b.x + b.w / 2 ? -ox : ox, y: 0 };
  return { x: 0, y: a.y + a.h / 2 < b.y + b.h / 2 ? -oy : oy };
}

/** Cercle contre rectangle : vecteur pour sortir le cercle (gère le cercle dont le centre est dedans). */
export function circleAabb(c: Circle, b: Aabb): V2 | null {
  const nx = Math.max(b.x, Math.min(c.x, b.x + b.w)), ny = Math.max(b.y, Math.min(c.y, b.y + b.h));
  const dx = c.x - nx, dy = c.y - ny, d = Math.hypot(dx, dy);
  if (d > 0) return d < c.r ? { x: (dx / d) * (c.r - d), y: (dy / d) * (c.r - d) } : null;
  // Centre à l'intérieur : sortie par le bord le plus proche.
  const left = c.x - b.x, right = b.x + b.w - c.x, top = c.y - b.y, bottom = b.y + b.h - c.y;
  const m = Math.min(left, right, top, bottom);
  if (m === left) return { x: -(left + c.r), y: 0 };
  if (m === right) return { x: right + c.r, y: 0 };
  if (m === top) return { x: 0, y: -(top + c.r) };
  return { x: 0, y: bottom + c.r };
}

/** Instant (0 → 1) où le segment ab entre dans le cercle, ou `null` (balles rapides, rayons). */
export function segmentCircle(a: V2, b: V2, c: Circle): number | null {
  const dx = b.x - a.x, dy = b.y - a.y, fx = a.x - c.x, fy = a.y - c.y;
  const A = dx * dx + dy * dy, B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - c.r * c.r;
  if (C <= 0) return 0;
  if (A < 1e-12) return null;
  const disc = B * B - 4 * A * C;
  if (disc < 0) return null;
  const t = (-B - Math.sqrt(disc)) / (2 * A);
  return t >= 0 && t <= 1 ? t : null;
}

/** Point dans un polygone (règle pair-impair) : zones de clic, régions de carte. */
export function pointInPolygon(p: V2, poly: readonly V2[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
