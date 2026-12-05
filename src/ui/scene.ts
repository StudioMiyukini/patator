/* MSCM
@id     patator.ui.scene
@do     dessiner_champ_patate_et_gaston
@role   rendu
@layer  ui
@human  Canvas du champ (ECR-02) : décor, ouvriers visibles par achat, Patator cliquable (MEC-01), Gaston (MEC-08), « +N » et éclats. Formes de repli tant que les sprites manquent.
*/
import { EQUIPEMENTS } from '../donnees/quetes';
import { porteSur } from '../logique/equipement';
import { titreActif } from '../logique/collection';
import { TITRES } from '../donnees/vague5';
import { mondeDe, saisonCourante, type Etat } from '../logique/economie';
import { formater } from '../logique/format';
import type { ObjId } from '../donnees/contenu';
import { image } from './ressources';
import { DECO_EMPLACEMENTS } from '../donnees/deco';

export const L = 390;
export const H = 300;
const PATATE = { x: L / 2, y: 128, r: 58 };

interface Flottant { x: number; y: number; txt: string; vie: number; dx: number; d: number }
/** particule pixel : vie restante / durée d (s), gravité g (px/s²) */
interface Eclat { x: number; y: number; vx: number; vy: number; vie: number; c: string; t: number; d?: number; g?: number }
const FX1 = { vieS: 0.32, frein: 8 };
const FX2 = { vieS: 0.75, montee: 36, max: 12, reduitS: 0.5 };

/** Sprites : bandes horizontales, une ligne par animation (convention transmise au designer). */
const SPRITES: Record<string, { f: string; w: number; h: number; n: number[] }> = {
  patator: { f: 'sprites/patator.png', w: 64, h: 64, n: [4, 4] },
  'OBJ-01': { f: 'sprites/arrosoir.png', w: 32, h: 32, n: [4] },
  'OBJ-02': { f: 'sprites/tonton.png', w: 32, h: 48, n: [6] },
  'OBJ-03': { f: 'sprites/tracteur.png', w: 64, h: 48, n: [4] },
  'OBJ-04': { f: 'sprites/serre.png', w: 64, h: 64, n: [4] },
  'OBJ-05': { f: 'sprites/usine.png', w: 64, h: 64, n: [4] },
  'OBJ-06': { f: 'sprites/four-a-gratin.png', w: 64, h: 64, n: [1] },
  'OBJ-07': { f: 'sprites/moulin-a-puree.png', w: 64, h: 64, n: [1] },
  'OBJ-08': { f: 'sprites/tourbiere.png', w: 64, h: 64, n: [1] },
  'OBJ-09': { f: 'sprites/etang-nenuphars.png', w: 64, h: 64, n: [1] },
  gaston: { f: 'sprites/gaston.png', w: 32, h: 32, n: [4, 2] },
  // MEC-15 : calques d'équipement, mêmes poses que patator.png (T239)
  ...Object.fromEntries(Object.values(EQUIPEMENTS).map((q) => [q.fichier, { f: `sprites/equipement/${q.fichier}.png`, w: 64, h: 64, n: [4, 4] }])),
};
const REPLI: Record<ObjId, string> = { 'OBJ-01': '🚿', 'OBJ-02': '👨‍🌾', 'OBJ-03': '🚜', 'OBJ-04': '🏡', 'OBJ-05': '🏭', 'OBJ-06': '🔥', 'OBJ-07': '🌬️', 'OBJ-08': '🪴', 'OBJ-09': '🪷' };
/** du fond vers l'avant ; x0 = abscisse du premier exemplaire */
const RANGS: { id: ObjId; y: number; max: number; pas: number; x0?: number }[] = [
  // revue designer T229 : usines groupées à droite, à l'écart de Patator (bord droit ≈ 253) ; serres dans le champ
  // T236 : four et moulin au fond à gauche (la colonne de droite porte les boutons)
  { id: 'OBJ-07', y: 152, max: 1, pas: 0, x0: 96 },
  { id: 'OBJ-06', y: 160, max: 1, pas: 0, x0: 34 },
  { id: 'OBJ-05', y: 182, max: 3, pas: 30, x0: 290 },
  { id: 'OBJ-04', y: 196, max: 4, pas: 96, x0: 40 },
  { id: 'OBJ-03', y: 228, max: 6, pas: 64 },
  { id: 'OBJ-02', y: 258, max: 10, pas: 38 },
  { id: 'OBJ-01', y: 284, max: 14, pas: 27 },
  // T289 : cultures du marais au premier plan, sur les mares du décor (le fond est couvert par Patator et les boutons)
  { id: 'OBJ-08', y: 300, max: 1, pas: 0, x0: 64 },
  { id: 'OBJ-09', y: 304, max: 1, pas: 0, x0: 196 },
];
export const SAISONS_DECOR = ['semis', 'pousse', 'recolte', 'repos'] as const;
const TEINTES = ['rgba(180,230,140,0.10)', 'rgba(95,168,58,0.12)', 'rgba(242,177,52,0.16)', 'rgba(120,140,200,0.14)'];

export class Scene {
  private ctx: CanvasRenderingContext2D;
  private flottants: Flottant[] = [];
  private eclats: Eclat[] = [];
  private rebond = 0;
  private t = 0;
  gastonPos = { x: 300, y: 250 };
  animReduites = false;
  /** T237 : intensité des secousses (réglage 0..1) et amplitude courante (px) */
  intensiteSecousse = 0.6;
  private secousse = 0;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.redimensionner();
  }

  redimensionner(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.canvas.width = L * dpr;
    this.canvas.height = H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  /** Coordonnées logiques d'un événement pointeur. */
  point(ev: PointerEvent): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * L, y: ((ev.clientY - r.top) / r.height) * H };
  }
  surPatate(p: { x: number; y: number }): boolean {
    return Math.hypot(p.x - PATATE.x, (p.y - PATATE.y) * 1.15) < PATATE.r + 8;
  }
  surGaston(p: { x: number; y: number }): boolean {
    return Math.hypot(p.x - this.gastonPos.x, p.y - this.gastonPos.y) < 34;
  }
  placerGaston(): void {
    this.gastonPos = { x: 40 + Math.random() * (L - 80), y: 215 + Math.random() * 65 };
  }

  clic(p: { x: number; y: number }, gain: number, langue: Etat['reglages']['langue']): void {
    // FX-02 (POLISH.md) : +N qui monte de 36 px en 750 ms, 12 au plus ; en mode réduit, fixe et bref
    const txt = '+' + formater(gain, langue, 1);
    if (this.animReduites) {
      this.flottants.push({ x: PATATE.x, y: PATATE.y - PATATE.r - 6, txt, vie: FX2.reduitS, dx: 0, d: FX2.reduitS });
    } else {
      this.flottants.push({ x: p.x, y: p.y - 10, txt, vie: FX2.vieS, dx: (Math.random() - 0.5) * 16, d: FX2.vieS });
    }
    if (this.flottants.length > FX2.max) this.flottants.splice(0, this.flottants.length - FX2.max);
    if (this.animReduites) return;
    this.rebond = 1;
    // FX-01 : six carrés or/crème de 2 à 3 px, freinés, éteints en 320 ms
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 70 + Math.random() * 70;
      this.eclats.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: FX1.vieS, c: i % 2 ? '#F2B134' : '#FFF6E0', t: 2 + (i % 2) });
    }
  }

  private sprite(nom: string, ligne: number, x: number, y: number, echelle: number): boolean {
    const s = SPRITES[nom];
    const img = s && image(s.f);
    if (!img) return false;
    const n = s.n[ligne] ?? 1;
    const f = this.animReduites ? 0 : Math.floor(this.t * 6) % n;
    const w = s.w * echelle;
    const h = s.h * echelle;
    this.ctx.drawImage(img, f * s.w, ligne * s.h, s.w, s.h, Math.round(x - w / 2), Math.round(y - h), w, h);
    return true;
  }

  private decor(e: Etat): void {
    const c = this.ctx;
    // T236 : décor du monde courant ; les décors 2:1 (780×390) sont recadrés au centre au format de la scène
    // T237 : au Potager, décor de la saison en cours (T244), teinte inutile ; ailleurs, décor du monde + teinte
    const monde = mondeDe(e);
    const deSaison = monde.id === 'MON-01' ? image(`decor/potager-${SAISONS_DECOR[saisonCourante(e.temps)]}.webp`) : null;
    const img = deSaison ?? image(monde.decor) ?? image('decor/potager.png');
    if (img) {
      const sw = Math.min(img.width, (img.height * L) / H);
      c.drawImage(img, (img.width - sw) / 2, 0, sw, img.height, 0, 0, L, H);
    } else {
      c.fillStyle = '#BFE6F2';
      c.fillRect(0, 0, L, H);
      c.fillStyle = '#5FA83A';
      c.fillRect(0, 175, L, H - 175);
      c.fillStyle = '#3E7B27';
      for (let y = 190; y < H; y += 22) c.fillRect(0, y, L, 5);
      c.fillStyle = '#FFF6E0';
      c.beginPath();
      c.arc(330, 40, 20, 0, Math.PI * 2);
      c.fill();
    }
    if (deSaison) return;
    c.fillStyle = TEINTES[saisonCourante(e.temps)];
    c.fillRect(0, 0, L, H);
  }

  /** T291 : ornements posés (32 px, pied sur l'emplacement) */
  private ornements(e: Etat): void {
    e.deco.forEach((id, i) => {
      const img = id ? image(`sprites/ornements/orn-${id.slice(-2)}.png`) : null;
      if (!img) return;
      const p = DECO_EMPLACEMENTS[i];
      this.ctx.drawImage(img, Math.round(p.x - 16), Math.round(p.y - 32));
    });
  }

  /** T281 : fanion du titre porté (couleur du titre), sous le bandeau */
  private fanion(e: Etat): void {
    const t = titreActif(e);
    if (!t) return;
    const c = this.ctx;
    // à gauche de la patate, au-dessus de la clôture : zone libre des boutons posés sur la scène
    const x = 112;
    const y = 96;
    const vent = this.animReduites ? 0 : Math.sin(this.t * 4) * 2;
    c.fillStyle = '#5a3b22';
    c.fillRect(x, y, 3, 34);
    c.fillStyle = TITRES[t].couleur;
    c.beginPath();
    c.moveTo(x + 3, y);
    c.lineTo(x + 25, y + 7 + vent);
    c.lineTo(x + 3, y + 14);
    c.closePath();
    c.fill();
    c.strokeStyle = '#2b2118';
    c.lineWidth = 1;
    c.stroke();
  }

  private ouvriers(e: Etat): void {
    const c = this.ctx;
    for (const r of RANGS) {
      const n = Math.min(e.objets[r.id], r.max);
      for (let i = 0; i < n; i++) {
        const x = (r.x0 ?? 18) + ((i * r.pas) % (L - 30)) + (r.y % 7);
        const dy = this.animReduites ? 0 : Math.sin(this.t * 3 + i) * 1.5;
        if (!this.sprite(r.id, 0, x, r.y + dy, 1)) {
          c.font = r.id >= 'OBJ-04' ? '34px sans-serif' : '22px sans-serif';
          c.textAlign = 'center';
          c.fillText(REPLI[r.id], x, r.y + dy);
        }
      }
    }
  }

  private patate(e: Etat): void {
    const c = this.ctx;
    const respire = this.animReduites ? 0 : Math.sin(this.t * 2.5) * 0.03;
    const s = 1 + respire + this.rebond * 0.15;
    const ligne = this.rebond > 0.3 ? 1 : 0;
    c.save();
    c.translate(PATATE.x, PATATE.y + PATATE.r);
    c.scale(s + this.rebond * 0.05, s - this.rebond * 0.08);
    const corps = this.sprite('patator', ligne, 0, 0, 2);
    if (corps) for (const id of porteSur(e)) this.sprite(EQUIPEMENTS[id].fichier, ligne, 0, 0, 2);
    if (!corps) {
      c.translate(0, -PATATE.r);
      c.fillStyle = '#C8935A';
      c.strokeStyle = '#8B5A2B';
      c.lineWidth = 4;
      c.beginPath();
      c.ellipse(0, 0, PATATE.r, PATATE.r * 0.82, -0.15, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#A9743F';
      for (const [x, y] of [[-30, -25], [25, 20], [35, -15], [-20, 30]]) {
        c.beginPath();
        c.arc(x, y, 4, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = '#2B1B0E';
      const yeux = e.clics > 0 && this.rebond > 0.3 ? 2 : 7;
      c.fillRect(-20, -10, 7, yeux);
      c.fillRect(13, -10, 7, yeux);
      c.fillStyle = '#F29C9C';
      c.fillRect(-30, 6, 10, 5);
      c.fillRect(20, 6, 10, 5);
      c.strokeStyle = '#2B1B0E';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 6, 8, 0.2, Math.PI - 0.2);
      c.stroke();
    }
    c.restore();
  }

  private gaston(e: Etat): void {
    if (!e.gaston.visible) return;
    const c = this.ctx;
    const { x, y } = this.gastonPos;
    const sortie = e.gaston.fin - e.temps > 5.4 ? 0 : 1;
    const dy = this.animReduites ? 0 : Math.sin(this.t * 8) * 3;
    c.fillStyle = 'rgba(242,177,52,0.35)';
    c.beginPath();
    c.arc(x, y - 14, 28 + (this.animReduites ? 0 : Math.sin(this.t * 6) * 3), 0, Math.PI * 2);
    c.fill();
    if (!this.sprite('gaston', sortie, x, y + dy, 1.5)) {
      c.font = '34px sans-serif';
      c.textAlign = 'center';
      c.fillText('🪱', x, y + dy);
    }
  }

  dessiner(e: Etat, dt: number): void {
    this.t += dt;
    this.rebond = Math.max(0, this.rebond - dt * 5);
    const c = this.ctx;
    c.clearRect(0, 0, L, H);
    this.secousse *= Math.exp(-8 * dt);
    if (this.secousse < 0.3) this.secousse = 0;
    c.save();
    if (this.secousse > 0) c.translate(Math.round((Math.random() * 2 - 1) * this.secousse), Math.round((Math.random() * 2 - 1) * this.secousse));
    this.decor(e);
    this.fanion(e);
    this.ouvriers(e);
    this.ornements(e);
    this.patate(e);
    this.gaston(e);
    for (const p of this.eclats) {
      p.vie -= dt;
      const k = Math.exp(-FX1.frein * dt);
      p.vx *= p.g ? 1 : k;
      p.vy = p.g ? p.vy + p.g * dt : p.vy * k;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      c.globalAlpha = Math.max(0, Math.min(1, (p.vie / (p.d ?? FX1.vieS)) * (p.g ? 2 : 1)));
      c.fillStyle = p.c;
      c.fillRect(Math.round(p.x), Math.round(p.y), p.t, p.t);
    }
    c.globalAlpha = 1;
    this.eclats = this.eclats.filter((p) => p.vie > 0);
    c.textAlign = 'center';
    c.font = 'bold 20px "Baloo 2", Nunito, sans-serif';
    c.lineWidth = 4;
    for (const f of this.flottants) {
      f.vie -= dt;
      const u = 1 - Math.max(0, f.vie) / f.d; // 0 → 1
      const x = f.x + f.dx * u;
      const y = f.y - (this.animReduites ? 0 : FX2.montee * u);
      c.globalAlpha = u < 2 / 3 ? 1 : Math.max(0, (1 - u) * 3);
      c.strokeStyle = '#FFF6E0';
      c.strokeText(f.txt, x, y);
      c.fillStyle = '#8B5A2B';
      c.fillText(f.txt, x, y);
    }
    c.globalAlpha = 1;
    this.flottants = this.flottants.filter((f) => f.vie > 0);
    c.restore();
  }

  /** T237 : secousse de l'écran (force en px), pondérée par le réglage ; rien en animations réduites */
  secouer(force: number): void {
    if (this.animReduites) return;
    this.secousse = Math.max(this.secousse, force * this.intensiteSecousse);
  }

  /** T237 pixelfx : gerbe de carrés pixel qui retombent (achat, succès) */
  gerbe(x: number, y: number, n: number, couleurs: string[], vitesse = 120, duree = 0.9): void {
    if (this.animReduites) return;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const v = vitesse * (0.5 + Math.random());
      this.eclats.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: duree, d: duree, g: 320, c: couleurs[i % couleurs.length], t: 2 + (i % 3) });
    }
    if (this.eclats.length > 260) this.eclats.splice(0, this.eclats.length - 260);
  }

  /** gerbe à l'endroit du dernier exemplaire visible d'un producteur acheté */
  achat(e: Etat, id: ObjId): void {
    const r = RANGS.find((x) => x.id === id);
    if (!r) return;
    const i = Math.max(0, Math.min(e.objets[id], r.max) - 1);
    const x = (r.x0 ?? 18) + ((i * r.pas) % (L - 30)) + (r.y % 7);
    this.gerbe(x, r.y - 16, 14, ['#F2B134', '#FFF6E0', '#7BC950']);
    this.secouer(1.5);
  }

  /** confettis sur toute la largeur (succès, nouveau monde, quête) */
  fete(): void {
    for (let k = 0; k < 5; k++) this.gerbe(40 + k * 77, H * 0.45, 10, ['#F2B134', '#E85D75', '#7BC950', '#4AA3DF', '#FFF6E0'], 170, 1.3);
    this.secouer(3);
  }
}
