/* MSCM
@id     asm.loader
@do     charger_atlas_asm_et_composer_equipement_pour_mge
@role   rendu
@layer  render
@human  Chargeur d'Atlas de sprites Miyukini (ASM v1) pour MGE, sans DOM (testable en Node). Compile les clips
        (animation × direction, miroirs et replis résolus, squelette miroir), choisit la direction avec
        `direction8` de MGE, fournit l'`Animation` de MGE, les événements par image (pas, impact, tir : son et
        pixelfx), la composition personnage + équipement sur les points du squelette (rotation, ordre z), la
        conversion vers l'atlas de personnages v1 de MGE (render/actors.ts), et l'autotile des tilesets.
        PROPOSITION : dans MGE, remplacer l'import de './mge' par '../engine/runtime' et poser ce fichier dans
        src/render/. Standard : /srv/app/staff/bibliotheque/sprites/STANDARD-ASM.md
*/
import { Animation, direction8 } from './mge';

// ---------------------------------------------------------------- types du format
export const DIRECTIONS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'] as const;
export type Direction = typeof DIRECTIONS[number];
export type PointSq = { x: number; y: number; a?: number; z?: number };
export type Squelette = Partial<Record<string, PointSq>>;
export type ImageASM = {
  x?: number; y?: number; l?: number; h?: number; duree?: number; evenements?: string[];
  squelette?: Squelette; attache?: { x: number; y: number };
};
export type EntreeDirection = { ligne?: number; images?: ImageASM[]; miroir_de?: Direction; repli_de?: Direction };
export type AnimationASM = { ips: number; boucle: boolean; au_sol?: boolean; mge?: string; directions: Partial<Record<Direction, EntreeDirection>> };
export type Tuile = { x: number; y: number; poids?: number };
export type AtlasASM = {
  asm: 1; type: string; id: string; version: string; image: string;
  cadre: { l: number; h: number }; pivot?: { x: number; y: number }; echelle?: number; pixels_par_metre?: number;
  palette: { couleurs: string[]; max: number; alpha: 'binaire' };
  directions?: { nombre: 1 | 4 | 8 }; disposition?: 'grille' | 'libre'; rendu?: 'ancrage' | 'complet';
  emplacement?: string; attache?: { x: number; y: number }; angle?: number; niveaux?: number;
  animations?: Record<string, AnimationASM>;
  tuiles?: { voisins: 4 | 8; terrains: Record<string, { autotile?: boolean; masques?: Record<string, Tuile[]>; images?: Tuile[]; role?: string; lie_a?: string[]; ips?: number }> };
};

// ---------------------------------------------------------------- forme compilée
export type ImageCompilee = {
  x: number; y: number; l: number; h: number;
  /** Début et durée de l'image dans le clip (ms). */
  debut: number; duree: number;
  evenements: readonly string[];
  /** Ancre au sol dans le cadre (déjà retournée pour un miroir). */
  pivotX: number; pivotY: number;
  squelette?: Squelette;
  attache?: { x: number; y: number };
};
export type Clip = {
  anim: string; direction: number; images: ImageCompilee[]; total: number; ips: number; boucle: boolean;
  /** Dessiner retourné horizontalement (direction obtenue en miroir). */
  miroir: boolean;
  /** Direction réellement dessinée quand l'atlas déclare un repli (à produire). */
  repliDe?: number;
};
export type AtlasCompile = { brut: AtlasASM; clips: Map<string, Clip>; animations: string[] };

const cle = (anim: string, d: number) => `${anim}|${d}`;
const POINTS_MIROIR = (nom: string) => (nom.endsWith('_g') ? nom.slice(0, -2) + '_d' : nom.endsWith('_d') ? nom.slice(0, -2) + '_g' : nom);

/** Squelette retourné : x' = largeur − x, angle opposé, gauche ↔ droite (la main droite reste la vraie main droite). */
export function squeletteMiroir(sq: Squelette | undefined, largeur: number): Squelette | undefined {
  if (!sq) return sq;
  const out: Squelette = {};
  for (const [nom, p] of Object.entries(sq)) if (p) out[POINTS_MIROIR(nom)] = { ...p, x: largeur - p.x, a: -(p.a ?? 0) };
  return out;
}

/** Contrôle minimal (le contrôle complet est fait en amont par asm-valider) puis compilation des clips. */
export function chargerASM(raw: unknown): AtlasCompile {
  const a = raw as AtlasASM;
  if (!a || typeof a !== 'object' || a.asm !== 1) throw Error('ASM : version 1 attendue (champ « asm »)');
  if (typeof a.image !== 'string' || !a.cadre || !(a.cadre.l > 0) || !(a.cadre.h > 0)) throw Error('ASM : image ou cadre invalide');
  const clips = new Map<string, Clip>();
  if (a.type === 'tuiles') return { brut: a, clips, animations: [] };
  if (!a.animations || !a.pivot) throw Error('ASM : animations et pivot obligatoires');
  const { l, h } = a.cadre;
  const n = a.directions?.nombre ?? 8;
  for (const [anim, an] of Object.entries(a.animations)) {
    const compiler = (d: Direction): Clip | undefined => {
      const e = an.directions[d];
      if (!e?.images) return undefined;
      let t = 0;
      const images = e.images.map((im, k) => {
        const duree = im.duree ?? Math.round(1000 / an.ips);
        const r = a.disposition === 'grille' ? { x: k * l, y: (e.ligne ?? 0) * h, l, h } : { x: im.x ?? 0, y: im.y ?? 0, l: im.l ?? l, h: im.h ?? h };
        const out: ImageCompilee = { ...r, debut: t, duree, evenements: im.evenements ?? [], pivotX: a.pivot!.x, pivotY: a.pivot!.y, squelette: im.squelette, attache: im.attache ?? a.attache };
        t += duree;
        return out;
      });
      return { anim, direction: DIRECTIONS.indexOf(d), images, total: t, ips: an.ips, boucle: an.boucle, miroir: false };
    };
    const dessines = new Map<Direction, Clip>();
    for (const d of DIRECTIONS) { const c = compiler(d); if (c) dessines.set(d, c); }
    for (const d of DIRECTIONS) {
      const k = DIRECTIONS.indexOf(d);
      const e = an.directions[d];
      let clip = dessines.get(d);
      if (!clip && e?.miroir_de && dessines.get(e.miroir_de)) {
        const src = dessines.get(e.miroir_de)!;
        clip = {
          ...src, direction: k, miroir: true,
          images: src.images.map((im) => ({
            ...im, pivotX: im.l - im.pivotX, squelette: squeletteMiroir(im.squelette, im.l),
            attache: im.attache && { x: im.l - im.attache.x, y: im.attache.y },
          })),
        };
      } else if (!clip && e?.repli_de) {
        const src = dessines.get(e.repli_de);
        if (src) clip = { ...src, direction: k, repliDe: src.direction };
      } else if (!clip && n === 4 && k % 2 === 1) {
        // Atlas à 4 directions : diagonales → direction horizontale voisine (E ou W).
        const v = DIRECTIONS[k === 1 || k === 3 ? 2 : 6];
        const src = dessines.get(v);
        if (src) clip = { ...src, direction: k, repliDe: src.direction };
      } else if (!clip && n === 1) {
        const src = dessines.get('S');
        if (src) clip = { ...src, direction: k, repliDe: 0 };
      }
      if (clip) clips.set(cle(anim, k), clip);
    }
    // Second passage : diagonales d'un atlas à 4 directions dont la voisine est elle-même un miroir.
    if (n === 4) for (const k of [5, 7]) if (!clips.has(cle(anim, k)) && clips.has(cle(anim, 6))) clips.set(cle(anim, k), { ...clips.get(cle(anim, 6))!, direction: k, repliDe: 6 });
  }
  return { brut: a, clips, animations: Object.keys(a.animations) };
}

/**
 * Clip d'une animation dans une direction (0–7, ordre ASM). Niveau (tours) : « anim@n », sinon le plus haut niveau
 * inférieur. Animation absente : `repos`, puis la première animation de l'atlas.
 */
export function clipDe(atlas: AtlasCompile, anim: string, direction: number, niveau = 1): Clip | undefined {
  const d = ((direction % 8) + 8) % 8;
  for (let n = niveau; n >= 1; n--) {
    const c = atlas.clips.get(cle(n === 1 ? anim : `${anim}@${n}`, d));
    if (c) return c;
  }
  if (anim !== 'repos') return clipDe(atlas, 'repos', d, niveau) ?? atlas.clips.get(cle(atlas.animations[0], d));
  return undefined;
}

// ---------------------------------------------------------------- directions
/** Direction ASM d'un vecteur à l'écran (x vers la droite, y vers le bas) : c'est `direction8` de MGE. */
export const directionEcran = (dx: number, dy: number) => direction8(dx, dy);
/** Direction ASM d'un déplacement dans le monde de MGE (projection isométrique de render/iso.ts). */
export const directionMonde = (dx: number, dz: number) => direction8(dx - dz, (dx + dz) / 2);
/** Index de direction des atlas de personnages de MGE (screenDirection8 : 0 bas, 1 bas-gauche…) ↔ index ASM. */
export const versDirectionMGE = (d: number) => (8 - d) % 8;
export const depuisDirectionMGE = (m: number) => (8 - m) % 8;

// ---------------------------------------------------------------- temps et événements
/** `Animation` de MGE (cadence constante = ips du clip). */
export const animationMGE = (clip: Clip) => new Animation(clip.images.length, clip.ips, clip.boucle);

/** Index de l'image au temps t (s), en suivant les durées par image. */
export function imageA(clip: Clip, t: number): number {
  let ms = Math.max(0, t) * 1000;
  if (clip.boucle) ms %= clip.total;
  else if (ms >= clip.total) return clip.images.length - 1;
  for (let k = clip.images.length - 1; k >= 0; k--) if (ms >= clip.images[k].debut) return k;
  return 0;
}

/**
 * Événements des images qui commencent dans l'intervalle ]t0, t1] (s) : à appeler à chaque pas de la boucle fixe
 * pour jouer le son du pas, déclencher l'effet pixelfx de l'impact, lancer le projectile du tir.
 * Une image qui commence à 0 est signalée au démarrage (t0 < 0) et à chaque tour de boucle.
 */
export function evenementsEntre(clip: Clip, t0: number, t1: number): { image: number; evenement: string }[] {
  const out: { image: number; evenement: string }[] = [];
  if (t1 <= t0) return out;
  const a = t0 * 1000, b = t1 * 1000;
  const tours = clip.boucle ? [Math.floor(Math.max(0, a) / clip.total), Math.floor(b / clip.total)] : [0, 0];
  for (let tour = tours[0]; tour <= tours[1]; tour++) {
    clip.images.forEach((im, k) => {
      const t = tour * clip.total + im.debut;
      if (t > a && t <= b) for (const e of im.evenements) out.push({ image: k, evenement: e });
      else if (t === 0 && a < 0 && b >= 0) for (const e of im.evenements) out.push({ image: k, evenement: e });
    });
  }
  return out;
}

// ---------------------------------------------------------------- composition avec l'équipement
/** Emplacement d'équipement → point(s) du squelette. */
export const POINT_D_EMPLACEMENT: Readonly<Record<string, readonly string[]>> = {
  tete: ['tete'], cou: ['cou'], torse: ['torse'], dos: ['dos'], ceinture: ['ceinture'], main_d: ['main_d'], main_g: ['main_g'], pieds: ['pied_g', 'pied_d'],
};

/** Ordre de dessin : un rectangle de l'image source posé autour d'un point, relatif au point au sol (pixels d'atlas). */
export type Commande = {
  atlas: string; sx: number; sy: number; sl: number; sh: number;
  /** Position du point d'origine (relatif au sol du personnage) et décalage de l'image depuis cette origine. */
  x: number; y: number; ox: number; oy: number;
  /** Rotation autour de l'origine (radians), retournement horizontal, profondeur. */
  angle: number; miroir: boolean; z: number;
};

export type Etat = { anim: string; direction: number; t: number; niveau?: number };

/**
 * Personnage + équipements à l'image courante, triés du fond vers l'avant (z croissant, le corps à z = 0).
 * Un atlas « complet » sans squelette, ou un point absent, n'accroche pas l'équipement (il est ignoré).
 */
export function composer(perso: AtlasCompile, etat: Etat, equipements: readonly AtlasCompile[] = []): Commande[] {
  const clip = clipDe(perso, etat.anim, etat.direction, etat.niveau);
  if (!clip) return [];
  const im = clip.images[imageA(clip, etat.t)];
  const out: (Commande & { rang: number })[] = [{
    atlas: perso.brut.id, sx: im.x, sy: im.y, sl: im.l, sh: im.h, x: 0, y: 0, ox: -im.pivotX, oy: -im.pivotY,
    angle: 0, miroir: clip.miroir, z: 0, rang: 0,
  }];
  equipements.forEach((eq, rang) => {
    const points = POINT_D_EMPLACEMENT[eq.brut.emplacement ?? ''] ?? [];
    const ec = clipDe(eq, eq.animations[0], etat.direction);
    if (!ec) return;
    const ei = ec.images[imageA(ec, etat.t)];
    const at = ei.attache ?? eq.brut.attache ?? { x: ei.l / 2, y: ei.h / 2 };
    for (const nom of points) {
      const p = im.squelette?.[nom];
      if (!p) continue;
      out.push({
        atlas: eq.brut.id, sx: ei.x, sy: ei.y, sl: ei.l, sh: ei.h,
        x: p.x - im.pivotX, y: p.y - im.pivotY, ox: -at.x, oy: -at.y,
        angle: (((p.a ?? 0) + (eq.brut.angle ?? 0)) * Math.PI) / 180, miroir: ec.miroir, z: p.z ?? 0, rang: rang + 1,
      });
    }
  });
  // Tri stable : z, puis ordre de déclaration (le corps passe avant un objet de même z).
  return out.sort((a, b) => a.z - b.z || a.rang - b.rang).map(({ rang: _r, ...c }) => c);
}

/** Contexte 2D minimal (CanvasRenderingContext2D en convient). */
export type Ctx2D = {
  save(): void; restore(): void; translate(x: number, y: number): void; rotate(a: number): void; scale(x: number, y: number): void;
  drawImage(img: unknown, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number): void;
};

/** Dessine les commandes au point au sol (x, y) de l'écran, à l'échelle entière `e`. */
export function dessiner(ctx: Ctx2D, cmds: readonly Commande[], images: Readonly<Record<string, unknown>>, x: number, y: number, e = 1) {
  for (const c of cmds) {
    const img = images[c.atlas];
    if (!img) continue;
    ctx.save();
    ctx.translate(Math.round(x + c.x * e), Math.round(y + c.y * e));
    if (c.angle) ctx.rotate(c.angle);
    if (c.miroir) ctx.scale(-1, 1);
    // Retourné : l'image est posée à −(l + ox) pour que son origine (pivot, attache retournés) tombe sur le point.
    ctx.drawImage(img, c.sx, c.sy, c.sl, c.sh, (c.miroir ? -(c.sl + c.ox) : c.ox) * e, c.oy * e, c.sl * e, c.sh * e);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- vers l'atlas de personnages de MGE
const MGE_PAR_ANIM: Readonly<Record<string, string>> = { repos: 'idle', marche: 'walk', course: 'walk', attaque: 'attack_melee', tir: 'attack_ranged', mort: 'death' };

/**
 * Atlas de personnages v1 de MGE (render/actors.ts → parseActorAtlas) : MGE ne retourne rien au rendu, donc les
 * directions en miroir pointent dans une feuille doublée [image | image retournée] (voir `feuilleAvecMiroir`).
 * `largeurImage` : largeur de la feuille ASM d'origine.
 */
export function versActorAtlasMGE(atlas: AtlasCompile, largeurImage: number, nomImage = atlas.brut.image) {
  const frames: Record<string, unknown> = {};
  for (const clip of atlas.clips.values()) {
    const an = atlas.brut.animations![clip.anim];
    const mge = an.mge ?? MGE_PAR_ANIM[clip.anim];
    if (!mge || (clip.anim === 'course' && atlas.clips.has(cle('marche', clip.direction)))) continue;
    const dir = versDirectionMGE(clip.direction);
    clip.images.forEach((im, k) => {
      const x = clip.miroir ? 2 * largeurImage - im.x - im.l : im.x;
      frames[`${mge}_${dir}_${k}`] = {
        direction: dir, anim: mge, frame: k, duration: im.duree, loop: clip.boucle,
        x, y: im.y, w: im.l, h: im.h, pivotX: im.pivotX, pivotY: im.pivotY,
      };
    });
  }
  return { version: 1, image: nomImage, pixelsPerMeter: atlas.brut.pixels_par_metre ?? 64, frames };
}

/** Feuille doublée pour MGE : l'image puis sa copie retournée à droite (navigateur ; aucun retournement au rendu). */
export function feuilleAvecMiroir(img: { width: number; height: number }, creer: (l: number, h: number) => { getContext(t: '2d'): Ctx2D | null }) {
  const c = creer(img.width * 2, img.height);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, img.width, img.height);
  ctx.save(); ctx.translate(img.width * 2, 0); ctx.scale(-1, 1);
  ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, img.width, img.height);
  ctx.restore();
  return c;
}

// ---------------------------------------------------------------- tilesets (autotile)
/** Masque 8 voisins réduit (« blob ») : un coin ne compte que si ses deux côtés sont présents. */
export function reduireMasque8(m: number) {
  let r = m & (1 | 4 | 16 | 64);
  if (m & 2 && m & 1 && m & 4) r |= 2;
  if (m & 8 && m & 4 && m & 16) r |= 8;
  if (m & 32 && m & 16 && m & 64) r |= 32;
  if (m & 128 && m & 64 && m & 1) r |= 128;
  return r;
}

const VOISINS8: readonly [number, number, number][] = [[0, -1, 1], [1, -1, 2], [1, 0, 4], [1, 1, 8], [0, 1, 16], [-1, 1, 32], [-1, 0, 64], [-1, -1, 128]];
const VOISINS4: readonly [number, number, number][] = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]];

/** Masque d'une case (x vers la droite, y vers le bas de la grille) : `pareil(x, y)` dit si la case voisine est du même terrain. */
export function masqueAutotile(voisins: 4 | 8, x: number, y: number, pareil: (x: number, y: number) => boolean) {
  let m = 0;
  for (const [dx, dy, bit] of voisins === 4 ? VOISINS4 : VOISINS8) if (pareil(x + dx, y + dy)) m |= bit;
  return voisins === 8 ? reduireMasque8(m) : m;
}

/** Tuile à dessiner pour un terrain et un masque ; `hasard` ∈ [0, 1[ choisit la variante (pondérée). */
export function tuileDe(atlas: AtlasCompile, terrain: string, masque: number, hasard = 0): Tuile | undefined {
  const t = atlas.brut.tuiles?.terrains[terrain];
  if (!t) return undefined;
  const liste = t.autotile ? t.masques?.[String(masque)] ?? t.masques?.['0'] : t.images;
  if (!liste?.length) return undefined;
  const total = liste.reduce((s, v) => s + (v.poids ?? 1), 0);
  let r = hasard * total;
  for (const v of liste) { r -= v.poids ?? 1; if (r < 0) return v; }
  return liste[liste.length - 1];
}

/** Stade de culture (0 → dernier) selon la progression 0 → 1. */
export function stadeDe(atlas: AtlasCompile, terrain: string, progression: number): Tuile | undefined {
  const imgs = atlas.brut.tuiles?.terrains[terrain]?.images;
  if (!imgs?.length) return undefined;
  return imgs[Math.min(imgs.length - 1, Math.floor(Math.max(0, progression) * imgs.length))];
}
