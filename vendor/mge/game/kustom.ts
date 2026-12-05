import { bases, type Affix, type Item, type Stat } from '../engine/rpg';
import { rng } from '../engine/world';
import { forgeOutcome } from './forge';

/**
 * Armes kustom (GDD § Armes kustom) : le Mek **soude des pièces** pour en faire une arme typiquement ork, aux stats
 * franchement aléatoires. Logique pure et testée ; les mini-jeux sont joués par l'écran Atelier du Mek
 * (`src/ui/screens.ts`, dessin de l'établi dans `src/ui/kustom-bench.ts`).
 *
 * Phases : 1. choisir les pièces (châssis, bout qui fait mal, mékanisme, bidouille facultative) ;
 * 2. les **marteler** (trois coups chronométrés, comme « Kogne la ferraille ! ») ; 3. les **souder** (dessiner les
 * cordons le long des bords communs des pièces posées sur l'établi) ; 4. les **peindre** (chaque couleur a son bonus ork, doublé
 * pour la couleur du clan du joueur).
 */

export type PartSlot = 'chassis' | 'bout' | 'meka' | 'bidouille';
export const PART_SLOTS: readonly PartSlot[] = ['chassis', 'bout', 'meka', 'bidouille'];
export const PART_SLOT_LABELS: Readonly<Record<PartSlot, string>> = {
  chassis: 'Châssis', bout: 'Bout qui fait mal', meka: 'Mékanisme', bidouille: 'Bidouille (facultative)',
};

export type Part = {
  id: string;
  slot: PartSlot;
  label: string;
  description: string;
  cost: { teeth: number; scrap: number };
  /** Niveau d'Atelier du Mek requis. */
  minAtelier: number;
  /** Châssis : base d'arme produite (index de `bases`). */
  base?: number;
  /** Fourchettes de statistiques (tirées au hasard à l'assemblage). */
  stats: readonly { stat: Stat; min: number; max: number }[];
  /** Mot du nom de l'arme. */
  word: string;
};

const baseIndex = (id: string) => bases.findIndex(b => b.id === id);

export const PARTS: readonly Part[] = [
  // Châssis : le type d'arme.
  { id: 'carcasse_shoota', slot: 'chassis', label: 'Carcasse de shoota', description: 'Le fusil ork de base, solide et bruyant.', cost: { teeth: 4, scrap: 6 }, minAtelier: 1, base: baseIndex('shoota'), stats: [{ stat: 'damage', min: 2, max: 8 }], word: 'Shoota' },
  { id: 'carcasse_slugga', slot: 'chassis', label: 'Carcasse de slugga', description: 'Pistolet léger : tire vite, frappe moins fort.', cost: { teeth: 3, scrap: 4 }, minAtelier: 1, base: baseIndex('slugga'), stats: [{ stat: 'rate', min: 4, max: 12 }], word: 'Slugga' },
  { id: 'lame_kikoup', slot: 'chassis', label: 'Lame de kikoup', description: 'Une plaque de blindage aiguisée : pour le corps à corps.', cost: { teeth: 4, scrap: 7 }, minAtelier: 1, base: baseIndex('choppa'), stats: [{ stat: 'damage', min: 4, max: 12 }], word: 'Kikoup' },
  { id: 'tube_deffgun', slot: 'chassis', label: 'Tube de deffgun', description: 'Un canon lourd récupéré sur une épave.', cost: { teeth: 8, scrap: 14 }, minAtelier: 2, base: baseIndex('deffgun'), stats: [{ stat: 'damage', min: 6, max: 16 }], word: 'Deffgun' },
  // Bout qui fait mal.
  { id: 'canon_long', slot: 'bout', label: 'Canon rallongé', description: 'Plus long, donc plus méchant.', cost: { teeth: 2, scrap: 5 }, minAtelier: 1, stats: [{ stat: 'damage', min: 3, max: 14 }, { stat: 'penetration', min: 2, max: 10 }], word: 'à canon long' },
  { id: 'double_canon', slot: 'bout', label: 'Double canon', description: 'Deux fois plus de dakka.', cost: { teeth: 3, scrap: 6 }, minAtelier: 1, stats: [{ stat: 'rate', min: 6, max: 20 }], word: 'à double canon' },
  { id: 'dents_de_scie', slot: 'bout', label: 'Dents de scie', description: 'Pour déchiqueter (et faire mal en mêlée).', cost: { teeth: 3, scrap: 4 }, minAtelier: 1, stats: [{ stat: 'crit', min: 4, max: 16 }, { stat: 'damage', min: 1, max: 6 }], word: 'qui scie' },
  { id: 'rokkit_soude', slot: 'bout', label: 'Rokkit soudé', description: 'Un lance-rokkit bricolé dessus. Imprévisible.', cost: { teeth: 6, scrap: 10 }, minAtelier: 2, stats: [{ stat: 'damage', min: 0, max: 28 }], word: 'à rokkit' },
  // Mékanisme.
  { id: 'bande_munitions', slot: 'meka', label: 'Bande de munitions', description: 'Alimentation continue : ça crache.', cost: { teeth: 2, scrap: 5 }, minAtelier: 1, stats: [{ stat: 'rate', min: 5, max: 15 }], word: 'qui crache' },
  { id: 'barillet', slot: 'meka', label: 'Barillet bricolé', description: 'Tourne, et parfois touche juste.', cost: { teeth: 2, scrap: 6 }, minAtelier: 1, stats: [{ stat: 'rate', min: 2, max: 8 }, { stat: 'crit', min: 2, max: 10 }], word: 'à barillet' },
  { id: 'gachette_chanceuse', slot: 'meka', label: 'Gâchette porte-bonheur', description: 'Un vieux bout de squig séché porte chance.', cost: { teeth: 4, scrap: 3 }, minAtelier: 1, stats: [{ stat: 'luck', min: 5, max: 25 }], word: 'porte-bonheur' },
  { id: 'turbo_gaz', slot: 'meka', label: 'Turbo à gaz', description: 'Un réservoir qui pousse… le porteur aussi.', cost: { teeth: 4, scrap: 8 }, minAtelier: 2, stats: [{ stat: 'speed', min: 3, max: 12 }, { stat: 'rate', min: 0, max: 8 }], word: 'turbo' },
  // Bidouilles facultatives.
  { id: 'pointes', slot: 'bidouille', label: 'Pointes partout', description: 'Ça protège (un peu) et ça fait peur.', cost: { teeth: 2, scrap: 3 }, minAtelier: 1, stats: [{ stat: 'armor', min: 2, max: 10 }], word: 'à pointes' },
  { id: 'lunette', slot: 'bidouille', label: 'Lunette (fêlée)', description: 'Pour viser… en théorie.', cost: { teeth: 3, scrap: 4 }, minAtelier: 1, stats: [{ stat: 'crit', min: 3, max: 12 }], word: 'à lunette' },
  { id: 'burna', slot: 'bidouille', label: 'Burna soudé', description: 'Un lance-flammes en plus. Pourquoi pas.', cost: { teeth: 5, scrap: 8 }, minAtelier: 2, stats: [{ stat: 'damage', min: 3, max: 15 }], word: 'qui brûle' },
  { id: 'champ_kustom', slot: 'bidouille', label: 'Champ de force kustom', description: 'Le Mek jure que ça marche.', cost: { teeth: 8, scrap: 12 }, minAtelier: 3, stats: [{ stat: 'health', min: 5, max: 30 }, { stat: 'armor', min: 2, max: 8 }], word: 'à champ de force' },
];

export const partById = (id: string) => PARTS.find(p => p.id === id);

export type Paint = { label: string; color: string; motto: string; stat: Stat; value: number; clan: string };
export const PAINTS: Readonly<Record<string, Paint>> = {
  rouge: { label: 'Rouge', color: '#c8251d', motto: 'Les rouges vont plus vite !', stat: 'rate', value: 8, clan: 'evil_sunz' },
  jaune: { label: 'Jaune', color: '#f2c230', motto: 'La couleur des riches (Bad Moons).', stat: 'luck', value: 10, clan: 'bad_moons' },
  noir: { label: 'Noir', color: '#1b1b1b', motto: 'Les plus méchants (Goffs).', stat: 'damage', value: 6, clan: 'goffs' },
  bleu: { label: 'Bleu', color: '#2f6fd0', motto: 'Le bleu porte chance (Deathskulls).', stat: 'crit', value: 8, clan: 'deathskulls' },
  vert: { label: 'Vert camouflage', color: '#5d6b3a', motto: 'On le voit pas venir (Blood Axes).', stat: 'speed', value: 6, clan: 'blood_axes' },
};

export type Selection = Partial<Record<PartSlot, string>>;

/** Pièces choisies valides ? (un châssis, un bout, un mékanisme ; bidouille facultative ; niveau d'atelier). */
export function checkSelection(sel: Selection, atelier: number): { ok: true; parts: Part[] } | { ok: false; reason: string } {
  const parts: Part[] = [];
  for (const slot of PART_SLOTS) {
    const id = sel[slot];
    if (!id) {
      if (slot === 'bidouille') continue;
      return { ok: false, reason: `Choisis : ${PART_SLOT_LABELS[slot]}.` };
    }
    const p = partById(id);
    if (!p || p.slot !== slot) return { ok: false, reason: 'Pièce inconnue.' };
    if (atelier < p.minAtelier) return { ok: false, reason: `${p.label} : Atelier du Mek niveau ${p.minAtelier} requis.` };
    parts.push(p);
  }
  return { ok: true, parts };
}

export const selectionCost = (parts: readonly Part[]) =>
  parts.reduce((c, p) => ({ teeth: c.teeth + p.cost.teeth, scrap: c.scrap + p.cost.scrap }), { teeth: 0, scrap: 0 });

// ---------------------------------------------------------------- Établi et soudure (mini-jeu)
/**
 * Établi de 1000 × 560 : les pièces y sont posées bord à bord ; chaque bord commun est une **jointure** à souder.
 * Le joueur dessine des cordons de soudure (tracés au doigt ou à la souris) le long des jointures ; une jointure
 * est soudée quand son cordon la couvre assez. Le score tient compte de la couverture, de la précision (le cordon
 * doit suivre la jointure) et des bavures (soudure à côté).
 */
export const BENCH = { w: 1000, h: 560 } as const;
export type Rect = { x: number; y: number; w: number; h: number };
export type Point = { x: number; y: number };
export type Seam = { a: PartSlot; b: PartSlot; x1: number; y1: number; x2: number; y2: number };

/** Place des pièces : châssis au centre, bout à droite, mékanisme dessous, bidouille dessus. */
export const BENCH_RECTS: Readonly<Record<PartSlot, Rect>> = {
  chassis: { x: 250, y: 220, w: 380, h: 120 },
  bout: { x: 630, y: 240, w: 250, h: 80 },
  meka: { x: 330, y: 340, w: 200, h: 120 },
  bidouille: { x: 390, y: 130, w: 160, h: 90 },
};

export function benchLayout(parts: readonly Part[]) {
  return parts.map(part => ({ part, rect: BENCH_RECTS[part.slot] }));
}

/** Jointures entre le châssis et chacune des autres pièces (segment du bord commun). */
export function seamsOf(parts: readonly Part[]): Seam[] {
  const c = BENCH_RECTS.chassis;
  const out: Seam[] = [];
  for (const p of parts) {
    const r = BENCH_RECTS[p.slot];
    if (p.slot === 'bout') out.push({ a: 'chassis', b: 'bout', x1: c.x + c.w, y1: r.y, x2: c.x + c.w, y2: r.y + r.h });
    if (p.slot === 'meka') out.push({ a: 'chassis', b: 'meka', x1: r.x, y1: c.y + c.h, x2: r.x + r.w, y2: c.y + c.h });
    if (p.slot === 'bidouille') out.push({ a: 'chassis', b: 'bidouille', x1: r.x, y1: c.y, x2: r.x + r.w, y2: c.y });
  }
  return out;
}

const distToSegment = (p: Point, a: Point, b: Point) => {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
};

/** Distance d'un point au tracé (suite de segments) le plus proche. */
function distToStrokes(p: Point, strokes: readonly (readonly Point[])[]) {
  let best = Infinity;
  for (const s of strokes) {
    if (s.length === 1) best = Math.min(best, Math.hypot(p.x - s[0].x, p.y - s[0].y));
    for (let i = 1; i < s.length; i++) best = Math.min(best, distToSegment(p, s[i - 1], s[i]));
  }
  return best;
}

/** Tolérance (px d'établi) : un point de la jointure est soudé si un cordon passe à moins de cette distance. */
export const WELD_TOLERANCE = 14;
/** Couverture minimale pour qu'une jointure tienne. */
export const SEAM_JOINED = .6;

export type WeldScore = { perSeam: { coverage: number; accuracy: number; score: number; joined: boolean }[]; spill: number; weld: number; joined: boolean };

export function scoreWeld(seams: readonly Seam[], strokes: readonly (readonly Point[])[]): WeldScore {
  const perSeam = seams.map(seam => {
    const a = { x: seam.x1, y: seam.y1 }, b = { x: seam.x2, y: seam.y2 };
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(2, Math.ceil(len / 6));
    let covered = 0;
    for (let k = 0; k <= n; k++) {
      const p = { x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n };
      if (distToStrokes(p, strokes) <= WELD_TOLERANCE) covered++;
    }
    const coverage = covered / (n + 1);
    // Précision : distance moyenne à la jointure des points de cordon proches d'elle.
    let sum = 0, count = 0;
    for (const s of strokes) for (const p of s) {
      const d = distToSegment(p, a, b);
      if (d <= WELD_TOLERANCE * 3) { sum += d; count++; }
    }
    const accuracy = count ? Math.max(0, 1 - sum / count / (WELD_TOLERANCE * 1.5)) : 0;
    const score = coverage * (.6 + .4 * accuracy);
    return { coverage, accuracy, score, joined: coverage >= SEAM_JOINED };
  });
  // Bavures : part des points de cordon loin de toute jointure.
  let total = 0, far = 0;
  for (const s of strokes) for (const p of s) {
    total++;
    if (seams.every(seam => distToSegment(p, { x: seam.x1, y: seam.y1 }, { x: seam.x2, y: seam.y2 }) > WELD_TOLERANCE * 3)) far++;
  }
  const spill = total ? far / total : 0;
  const mean = perSeam.length ? perSeam.reduce((t, x) => t + x.score, 0) / perSeam.length : 0;
  return { perSeam, spill, weld: Math.max(0, mean * (1 - .5 * spill)), joined: perSeam.length > 0 && perSeam.every(x => x.joined) };
}

// ---------------------------------------------------------------- Assemblage

export type KustomResult = { item: Item; lucky: Stat[]; verdict: string };

/**
 * Assemble l'arme. Stats : pour chaque pièce, chaque fourchette est tirée au hasard (graine), avec 20 % de chance
 * d'un « ça marche mieux que prévu ! » (×1,5) ; elles sont pondérées par la qualité du martelage et de la soudure.
 * Rareté : rare, +1 pour une belle soudure (≥ 70 %), +1 si en plus le martelage est excellent (≥ 85 %).
 */
/**
 * Équilibrage de la fabrication (audit G3) : les statistiques des pièces suivent le niveau du joueur (×0,44 au
 * niveau 1, ×1 au niveau 15, ×3 au plus) et la rareté est plafonnée par l'atelier (niveau 1 : rare, 2 : épique,
 * 3 et plus : légendaire).
 */
export const craftLevelScale = (level: number) => Math.min(3, .4 + .04 * Math.max(1, level));
export const maxCraftRarity = (atelier: number) => Math.max(2, Math.min(4, 1 + Math.floor(atelier)));

export function assembleKustom(
  parts: readonly Part[], hammer: readonly number[], weld: number, paintId: string, seed: number, level: number, clan?: string, atelier = 4,
): KustomResult {
  const r = rng(seed >>> 0);
  const forge = forgeOutcome(hammer);
  const workmanship = (.6 + .25 * forge.score + .25 * Math.max(0, Math.min(1, weld))) * craftLevelScale(level);
  const values = new Map<Stat, number>();
  const lucky: Stat[] = [];
  for (const p of parts) for (const s of p.stats) {
    let v = s.min + r() * (s.max - s.min);
    if (r() < .2) {
      v *= 1.5;
      lucky.push(s.stat);
    }
    values.set(s.stat, (values.get(s.stat) ?? 0) + v * workmanship);
  }
  const paint = PAINTS[paintId] ?? PAINTS.rouge;
  const paintValue = paint.value * (paint.clan === clan ? 2 : 1);
  values.set(paint.stat, (values.get(paint.stat) ?? 0) + paintValue);
  const affixes: Affix[] = [...values.entries()].map(([stat, v], i) => ({ stat, kind: i % 2 ? 'suffix' : 'prefix', tier: 1, value: Math.max(1, Math.round(v)) }));
  const rarity = Math.min(maxCraftRarity(atelier), 2 + (weld >= .7 ? 1 : 0) + (weld >= .7 && forge.score >= .85 ? 1 : 0));
  const chassis = parts.find(p => p.slot === 'chassis')!;
  const words = [chassis.word, ...parts.filter(p => p.slot !== 'chassis').map(p => p.word)];
  const name = `${words[0]} kustom ${words.slice(1, 3).join(' ')} ${paint.label.toLowerCase().split(' ')[0]}`.replace(/\s+/g, ' ').trim();
  const item: Item = {
    id: `kustom-${seed >>> 0}`, base: chassis.base!, level: Math.max(1, Math.floor(level)), rarity,
    quality: forge.minQuality, affixes, sockets: Math.floor(r() * 3), name, paint: paintId,
  };
  const verdict = forge.junk ? 'Ça tient avec du fil de fer… mais ça tire !'
    : rarity >= 4 ? 'Une merveille de Mek : tout le camp en parle !'
      : lucky.length ? 'Ça marche mieux que prévu !' : rarity >= 3 ? 'Une belle pièce kustom.' : 'Ça fera l\'affaire.';
  return { item, lucky, verdict };
}
