/*
 * @id     mge.engine.camera
 * @do     camera_2d
 * @role   moteur
 * @layer  domaine
 * @human  Caméra 2D pure (sans DOM ni contexte de dessin) : suivi amorti d'une cible avec zone morte et anticipation
 *         du mouvement, bornes du niveau, zoom amorti, secousses par « traumatisme » (bruit lissé, décroissance),
 *         conversions écran ↔ monde et rectangle visible pour ne dessiner que ce qui se voit.
 */
import { damp } from './time';

export type Rect = { x: number; y: number; w: number; h: number };

export class Camera2D {
  /** Centre visé (monde). */
  x = 0;
  y = 0;
  zoom = 1;
  /** Taille de la vue en pixels écran. */
  viewW: number;
  viewH: number;
  /** Bornes du monde (la vue n'en sort pas) ; absentes : libre. */
  bounds?: Rect;
  /** Zone morte (monde, demi-largeur et demi-hauteur) : la cible peut y bouger sans faire bouger la caméra. */
  deadZone = { w: 0, h: 0 };
  /** Raideur du suivi (1/s) ; Infinity = collé à la cible. */
  followRate = 8;
  zoomRate = 6;
  /** Anticipation : la caméra regarde un peu devant la cible (en secondes de sa vitesse). */
  lookAhead = 0;
  /** Secousse maximale en pixels écran et en radians. */
  shakeMax = { offset: 14, angle: .03 };

  private target?: { x: number; y: number };
  private lastTarget?: { x: number; y: number };
  private zoomTarget = 1;
  private trauma = 0;
  private time = 0;
  /** Décalage et rotation de secousse de l'image courante (pixels écran, radians). */
  readonly shake = { x: 0, y: 0, angle: 0 };

  constructor(viewW: number, viewH: number) {
    this.viewW = viewW;
    this.viewH = viewH;
  }

  resize(w: number, h: number) {
    this.viewW = w;
    this.viewH = h;
  }

  follow(target: { x: number; y: number } | undefined, snap = false) {
    this.target = target;
    this.lastTarget = target ? { x: target.x, y: target.y } : undefined;
    if (target && snap) { this.x = target.x; this.y = target.y; this.clampToBounds(); }
  }

  zoomTo(z: number, snap = false) {
    this.zoomTarget = Math.max(.05, z);
    if (snap) this.zoom = this.zoomTarget;
  }

  /** Ajoute du traumatisme (0 → 1) ; la secousse vaut traumatisme² et décroît d'elle-même. */
  addTrauma(amount: number) {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  get traumaLevel() {
    return this.trauma;
  }

  update(dt: number) {
    this.time += dt;
    if (this.target) {
      let tx = this.target.x, ty = this.target.y;
      if (this.lookAhead && this.lastTarget && dt > 0) {
        tx += ((this.target.x - this.lastTarget.x) / dt) * this.lookAhead;
        ty += ((this.target.y - this.lastTarget.y) / dt) * this.lookAhead;
      }
      this.lastTarget = { x: this.target.x, y: this.target.y };
      // Zone morte : on ne vise que l'écart qui dépasse la zone.
      const dx = tx - this.x, dy = ty - this.y;
      const gx = Math.abs(dx) > this.deadZone.w ? dx - Math.sign(dx) * this.deadZone.w : 0;
      const gy = Math.abs(dy) > this.deadZone.h ? dy - Math.sign(dy) * this.deadZone.h : 0;
      if (this.followRate === Infinity) { this.x += gx; this.y += gy; }
      else { this.x = damp(this.x, this.x + gx, this.followRate, dt); this.y = damp(this.y, this.y + gy, this.followRate, dt); }
    }
    this.zoom = damp(this.zoom, this.zoomTarget, this.zoomRate, dt);
    this.clampToBounds();
    // Secousse : bruit lissé (somme de sinus incommensurables), amplitude = traumatisme².
    const s = this.trauma * this.trauma;
    const t = this.time;
    this.shake.x = this.shakeMax.offset * s * (Math.sin(t * 47.3) * .6 + Math.sin(t * 91.7 + 1.3) * .4);
    this.shake.y = this.shakeMax.offset * s * (Math.sin(t * 53.9 + 2.1) * .6 + Math.sin(t * 83.1) * .4);
    this.shake.angle = this.shakeMax.angle * s * Math.sin(t * 37.7 + .7);
    this.trauma = Math.max(0, this.trauma - dt * 1.5);
  }

  private clampToBounds() {
    const b = this.bounds;
    if (!b) return;
    const hw = this.viewW / 2 / this.zoom, hh = this.viewH / 2 / this.zoom;
    this.x = b.w <= hw * 2 ? b.x + b.w / 2 : Math.max(b.x + hw, Math.min(b.x + b.w - hw, this.x));
    this.y = b.h <= hh * 2 ? b.y + b.h / 2 : Math.max(b.y + hh, Math.min(b.y + b.h - hh, this.y));
  }

  /** Monde → écran (pixels), secousse comprise. */
  worldToScreen(wx: number, wy: number) {
    let x = (wx - this.x) * this.zoom, y = (wy - this.y) * this.zoom;
    if (this.shake.angle) {
      const c = Math.cos(this.shake.angle), s = Math.sin(this.shake.angle);
      [x, y] = [x * c - y * s, x * s + y * c];
    }
    return { x: x + this.viewW / 2 + this.shake.x, y: y + this.viewH / 2 + this.shake.y };
  }

  /** Écran → monde (clic, toucher), inverse exact de `worldToScreen`. */
  screenToWorld(sx: number, sy: number) {
    let x = sx - this.viewW / 2 - this.shake.x, y = sy - this.viewH / 2 - this.shake.y;
    if (this.shake.angle) {
      const c = Math.cos(-this.shake.angle), s = Math.sin(-this.shake.angle);
      [x, y] = [x * c - y * s, x * s + y * c];
    }
    return { x: x / this.zoom + this.x, y: y / this.zoom + this.y };
  }

  /** Rectangle du monde visible (avec une marge en unités monde), pour le tri de ce qu'il faut dessiner. */
  visible(margin = 0): Rect {
    const hw = this.viewW / 2 / this.zoom + margin, hh = this.viewH / 2 / this.zoom + margin;
    return { x: this.x - hw, y: this.y - hh, w: hw * 2, h: hh * 2 };
  }

  /** Paramètres de `ctx.setTransform` (Canvas 2D) pour dessiner le monde avec cette caméra. */
  transform(): [number, number, number, number, number, number] {
    const c = Math.cos(this.shake.angle) * this.zoom, s = Math.sin(this.shake.angle) * this.zoom;
    const o = this.worldToScreen(0, 0);
    return [c, s, -s, c, o.x, o.y];
  }
}
