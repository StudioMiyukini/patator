import { rng } from './world';

export type Stat = 'damage' | 'armor' | 'health' | 'speed' | 'rate' | 'crit' | 'penetration' | 'luck';
export const STATS: readonly Stat[] = ['damage', 'armor', 'health', 'speed', 'rate', 'crit', 'penetration', 'luck'];
/**
 * Effet des statistiques d'équipement sur le joueur (`World`) : PV max +1 par point (au-delà de 100), vitesse
 * +1 % par point (au-delà de 7), cadence +1 % par point, critique : 1 % de chance par point (50 % au plus) de
 * frapper à ×1,75, pénétration : +1 % de dégâts par point contre les ennemis lourds (150 PV ou plus).
 */
export const GEAR = { baseHealth: 100, baseSpeed: 7, critMul: 1.75, critCap: .5, heavyHp: 150 } as const;
export type Modifier = { stat: Stat; value: number };

/**
 * Emplacements d'équipement (12 types, 13 places : deux bagues), façon Diablo II adapté aux orks — proposition
 * de la session MGE1 (`assets/ui/inventaire/PROVENANCE.md`) suite à la remarque de l'utilisateur.
 * `ring` est le type d'objet ; il se range en `ring1` ou `ring2`.
 */
export type ItemSlot = 'weapon' | 'offhand' | 'head' | 'shoulders' | 'armor' | 'gloves' | 'belt' | 'legs' | 'feet' | 'neck' | 'ring' | 'back';
export type EquipSlot = Exclude<ItemSlot, 'ring'> | 'ring1' | 'ring2';
export const EQUIP_SLOTS: readonly EquipSlot[] = ['weapon', 'offhand', 'head', 'shoulders', 'armor', 'gloves', 'belt', 'legs', 'feet', 'neck', 'ring1', 'ring2', 'back'];

/**
 * Bases d'objets. Les 7 premières sont les bases historiques (tirage de la configuration de base, empreinte de
 * référence) ; les suivantes ne sont tirées qu'avec le catalogue étendu (`lootExtended`). Ne jamais réordonner :
 * l'index est sauvegardé. `armor` : armure de base des pièces non-armes.
 */
export const bases = [
  { id: 'shoota', slot: 'weapon', damage: 20, armor: 0 },
  { id: 'slugga', slot: 'weapon', damage: 15, armor: 0 },
  { id: 'deffgun', slot: 'weapon', damage: 30, armor: 0 },
  { id: 'choppa', slot: 'weapon', damage: 25, armor: 0 },
  { id: 'plate', slot: 'armor', damage: 0, armor: 5 },
  { id: 'helmet', slot: 'head', damage: 0, armor: 5 },
  { id: 'boots', slot: 'feet', damage: 0, armor: 5 },
  { id: 'bouclier', slot: 'offhand', damage: 0, armor: 6 },
  { id: 'epaulieres', slot: 'shoulders', damage: 0, armor: 4 },
  { id: 'gantelets', slot: 'gloves', damage: 0, armor: 3 },
  { id: 'ceinture', slot: 'belt', damage: 0, armor: 3 },
  { id: 'jambieres', slot: 'legs', damage: 0, armor: 4 },
  { id: 'collier', slot: 'neck', damage: 0, armor: 0 },
  { id: 'bagouze', slot: 'ring', damage: 0, armor: 0 },
  { id: 'jump_pack', slot: 'back', damage: 0, armor: 2 },
] as const satisfies readonly { id: string; slot: ItemSlot; damage: number; armor: number }[];
/**
 * Corps à corps du joueur (mode « mêlée ») : profil selon l'arme portée. `reach` : allonge (m) ; `arc` : ouverture
 * de l'arc devant le joueur (degrés) ; `damageMul` : part des dégâts de l'arme ; `cadence` : délai entre deux coups
 * (s). Le kikoup est fait pour ça ; les flingues frappent à la crosse ; sans arme, aux poings.
 */
export type MeleeProfile = { label: string; reach: number; arc: number; damageMul: number; cadence: number };
export const MELEE_PROFILES: Readonly<Record<string, MeleeProfile>> = {
  fists: { label: 'Poings', reach: 1.6, arc: 100, damageMul: .8, cadence: .45 },
  choppa: { label: 'Kikoup', reach: 2.6, arc: 140, damageMul: 1.5, cadence: .5 },
  slugga: { label: 'Coup de crosse (pistolet)', reach: 1.9, arc: 100, damageMul: .7, cadence: .45 },
  shoota: { label: 'Coup de crosse (fusil)', reach: 2.1, arc: 110, damageMul: .6, cadence: .6 },
  deffgun: { label: 'Coup de canon', reach: 2.4, arc: 120, damageMul: .7, cadence: .8 },
};
export const meleeProfile = (weapon?: Item): MeleeProfile => MELEE_PROFILES[weapon ? bases[weapon.base].id : 'fists'] ?? MELEE_PROFILES.fists;

/** Nombre de bases historiques (tirage de la configuration de base). */
export const CLASSIC_BASES = 7;

/** Place d'équipement où ranger un objet : la bague va dans la première place libre (sinon la première). */
export function equipSlotFor(item: Item, equipped: Readonly<Partial<Record<string, Item>>>): EquipSlot {
  const slot = bases[item.base].slot as ItemSlot;
  if (slot !== 'ring') return slot;
  return !equipped.ring1 ? 'ring1' : !equipped.ring2 ? 'ring2' : 'ring1';
}
export const rarities = ['common', 'magic', 'rare', 'epic', 'legendary'] as const;
export const qualities = [-.3, -.15, 0, .1, .2, .3];

export type Affix = Modifier & {
  kind: 'prefix' | 'suffix';
  tier: number;
};

export type Item = {
  id: string;
  base: number;
  level: number;
  rarity: number;
  quality: number;
  affixes: Affix[];
  sockets: number;
  /** Nom propre (armes kustom soudées par le Mek). */
  name?: string;
  /** Peinture (armes kustom) : clé de `PAINTS` du jeu. */
  paint?: string;
  /** Trophées enchâssés dans les châsses (au plus `sockets`), définitivement. */
  trophies?: Trophy[];
};

/**
 * Trophées à enchâsser (à la Diablo II / Path of Exile) : chacun ajoute un **pourcentage** à une statistique du
 * porteur ; trois qualités (brut, taillé, parfait). Trois trophées identiques se fusionnent en un de qualité
 * supérieure. Ils tombent des ennemis (toujours sur une élite).
 */
export type TrophyId = 'corne_nob' | 'crane_imperial' | 'croc_squig' | 'coeur_grot' | 'rouage_mek' | 'oreille_gretchin' | 'oeil_commissaire' | 'pointe_dentelee';
export type Trophy = { id: TrophyId; tier: 1 | 2 | 3 };
export const TROPHIES: Readonly<Record<TrophyId, { label: string; stat: Stat; feminine?: boolean }>> = {
  corne_nob: { label: 'Corne de Nob', stat: 'damage', feminine: true },
  crane_imperial: { label: 'Crâne d\'Impérial', stat: 'armor' },
  coeur_grot: { label: 'Cœur de grot', stat: 'health' },
  rouage_mek: { label: 'Rouage de Mek', stat: 'rate' },
  croc_squig: { label: 'Croc de squig', stat: 'crit' },
  oreille_gretchin: { label: 'Oreille de gretchin', stat: 'speed', feminine: true },
  oeil_commissaire: { label: 'Œil de commissaire', stat: 'luck' },
  pointe_dentelee: { label: 'Pointe dentelée', stat: 'penetration', feminine: true },
};
export const TROPHY_IDS = Object.keys(TROPHIES) as TrophyId[];
/** Pourcentage par qualité (1 : brut, 2 : taillé, 3 : parfait). */
export const TROPHY_PCT: readonly number[] = [0, 5, 10, 15];
export const trophyKey = (t: Trophy) => `${t.id}:${t.tier}`;
export function trophyName(t: Trophy) {
  const f = TROPHIES[t.id].feminine;
  const q = t.tier === 3 ? (f ? 'parfaite' : 'parfait') : t.tier === 2 ? (f ? 'taillée' : 'taillé') : (f ? 'brute' : 'brut');
  return `${TROPHIES[t.id].label} ${q}`;
}
export const isTrophy = (v: unknown): v is Trophy =>
  !!v && typeof v === 'object' && (v as Trophy).id in TROPHIES && [1, 2, 3].includes((v as Trophy).tier);

/** Réserve de trophées du joueur, par clé `id:qualité` (hors du sac : ils ne prennent pas de place). */
export type TrophyReserve = Record<string, number>;
export const trophyCount = (r: TrophyReserve, t: Trophy) => r[trophyKey(t)] ?? 0;
export function addTrophy(r: TrophyReserve, t: Trophy, n = 1) {
  r[trophyKey(t)] = trophyCount(r, t) + n;
}
function takeTrophy(r: TrophyReserve, t: Trophy, n: number) {
  r[trophyKey(t)] = trophyCount(r, t) - n;
  if (r[trophyKey(t)] <= 0) delete r[trophyKey(t)];
}
/** Fusionne trois trophées identiques en un de qualité supérieure. */
export function fuseTrophies(r: TrophyReserve, t: Trophy) {
  if (t.tier >= 3 || trophyCount(r, t) < 3) return false;
  takeTrophy(r, t, 3);
  addTrophy(r, { id: t.id, tier: (t.tier + 1) as 2 | 3 });
  return true;
}
/** Réserve lue d'une sauvegarde (clés et nombres valides seulement). */
export function normalizeReserve(raw: unknown): TrophyReserve {
  const out: TrophyReserve = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const [id, tier] = k.split(':');
    if (isTrophy({ id, tier: Number(tier) }) && Number.isInteger(v) && (v as number) > 0) out[k] = v as number;
  }
  return out;
}

/** Pourcentages apportés par les trophées des objets portés, par statistique. */
export function trophyPercents(items: readonly Item[]): Partial<Record<Stat, number>> {
  const out: Partial<Record<Stat, number>> = {};
  for (const i of items) for (const t of i.trophies ?? []) {
    const stat = TROPHIES[t.id].stat;
    out[stat] = (out[stat] ?? 0) + TROPHY_PCT[t.tier];
  }
  return out;
}

/** Ferraille pour améliorer la qualité d'un objet d'un cran : 5 × (1 + rareté) (audit G5). */
export const upgradeCost = (i: Item) => 5 * (1 + Math.max(0, i.rarity));

/** Objet valide (sauvegardes, imports) : bornes de base, rareté, qualité, statistiques connues. Seul validateur d'objet. */
export const isItem = (v: unknown): v is Item => {
  const i = v as Item;
  return !!i && typeof i === 'object' &&
    typeof i.id === 'string' &&
    Number.isInteger(i.base) && i.base >= 0 && i.base < bases.length &&
    Number.isInteger(i.rarity) && i.rarity >= 0 && i.rarity < rarities.length &&
    Number.isInteger(i.quality) && i.quality >= 0 && i.quality < qualities.length &&
    Number.isFinite(i.level) &&
    Array.isArray(i.affixes) &&
    i.affixes.every(a => !!a && STATS.includes(a.stat) && Number.isFinite(a.value)) &&
    (i.trophies === undefined || (Array.isArray(i.trophies) && i.trophies.length <= Math.max(0, i.sockets) && i.trophies.every(isTrophy)));
};

const pool: Stat[] = ['damage', 'armor', 'health', 'speed', 'rate', 'crit', 'penetration', 'luck'];

/** Butin du catalogue étendu (toutes les bases, 12 types d'emplacements). */
export const lootExtended = (seed: number, level: number, luck = 0) => loot(seed, level, luck, bases.length);

export function loot(seed: number, level: number, luck = 0, catalog = CLASSIC_BASES): Item {
  const r = rng(seed);
  level = Math.max(1, Math.min(100, Math.floor(level)));
  const weights = [60, 25, 11, 3, 1].map(
    (w, i) => w * (i ? 1 + Math.max(0, luck) / (100 + Math.max(0, luck)) : 1),
  );
  let roll = r() * weights.reduce((a, b) => a + b);
  let rarity = 0;
  while (rarity < 4 && roll >= weights[rarity]) {
    roll -= weights[rarity++];
  }

  const base = Math.floor(r() * Math.max(1, Math.min(bases.length, catalog)));
  const quality = Math.floor(r() * qualities.length);
  const affixes: Affix[] = [];
  const allowed = pool.filter(s => bases[base].slot === 'weapon' || !['damage', 'rate', 'penetration'].includes(s));
  const count = Math.min(allowed.length, [0, 2, 4, 5, 6][rarity]);

  for (let i = 0; i < count; i++) {
    const stat = allowed.splice(Math.floor(r() * allowed.length), 1)[0];
    const best = Math.max(1, 8 - Math.floor((level - 1) / 14));
    const tier = best + Math.floor(r() * (9 - best));
    affixes.push({ stat, kind: i % 2 ? 'suffix' : 'prefix', tier, value: (9 - tier) * 3 + Math.floor(r() * 4) });
  }

  return { id: `${seed >>> 0}`, base, level, rarity, quality, affixes, sockets: Math.floor(r() * 3) };
}

export class Inventory {
  items: Item[] = [];
  equipped: Record<string, Item> = {};
  scrap = 0;
  /** Objet du sac ou porté, par identifiant. */
  find(id: string) {
    return this.items.find(i => i.id === id) ?? Object.values(this.equipped).find(i => i.id === id);
  }
  /** Enchâsse un trophée de la réserve dans une châsse libre d'un objet (sac ou porté). Définitif. */
  socket(itemId: string, t: Trophy, reserve: TrophyReserve) {
    const item = this.find(itemId);
    if (!item || (item.trophies?.length ?? 0) >= item.sockets || trophyCount(reserve, t) < 1) return false;
    takeTrophy(reserve, t, 1);
    item.trophies = [...(item.trophies ?? []), { ...t }];
    return true;
  }

  constructor(public capacity = 60) {}

  add(i: Item) {
    if (
      this.items.length >= this.capacity ||
      this.items.some(x => x.id === i.id) ||
      Object.values(this.equipped).some(x => x.id === i.id)
    ) {
      return false;
    }
    this.items.push(i);
    return true;
  }

  equip(id: string) {
    const index = this.items.findIndex(i => i.id === id);
    if (index < 0) {
      return false;
    }

    const i = this.items.splice(index, 1)[0];
    const slot = equipSlotFor(i, this.equipped);
    const old = this.equipped[slot];
    if (old) {
      this.items.push(old);
    }
    this.equipped[slot] = i;
    return true;
  }

  /** Retire l'objet d'une place d'équipement vers l'inventaire (refusé si l'inventaire est plein). */
  unequip(slot: string) {
    const item = this.equipped[slot];
    if (!item || this.items.length >= this.capacity) return false;
    delete this.equipped[slot];
    this.items.push(item);
    return true;
  }

  recycle(id: string) {
    const index = this.items.findIndex(i => i.id === id);
    if (index < 0) {
      return false;
    }

    this.scrap += 1 + this.items.splice(index, 1)[0].rarity;
    return true;
  }

  upgrade(id: string) {
    const i = this.items.find(x => x.id === id);
    if (!i || i.quality >= qualities.length - 1 || this.scrap < upgradeCost(i)) {
      return false;
    }

    this.scrap -= upgradeCost(i);
    i.quality++;
    return true;
  }

  stats(baseDamage = 20) {
    const s: Record<Stat, number> = {
      damage: baseDamage,
      armor: 0,
      health: 100,
      speed: 7,
      rate: 0,
      crit: 0,
      penetration: 0,
      luck: 0,
    };
    // Base de l'arme d'abord, puis tous les affixes : l'ordre d'équipement ne change rien.
    const items = Object.values(this.equipped);
    for (const i of items) {
      const b = bases[i.base];
      if (b.slot === 'weapon') s.damage = b.damage * (1 + i.level * .04) * (1 + qualities[i.quality]);
      else s.armor += b.armor * (1 + qualities[i.quality]);
    }
    for (const i of items) for (const a of i.affixes) s[a.stat] += a.value;
    // Trophées : pourcentages (PV et vitesse sont appliqués par le monde, sur le joueur).
    const pct = trophyPercents(items);
    for (const [stat, p] of Object.entries(pct) as [Stat, number][]) {
      if (stat !== 'health' && stat !== 'speed') s[stat] *= 1 + p / 100;
    }
    return s;
  }
}

export function damage(base: number, armor: number, penetration = 0) {
  return Math.max(0, base) * 100 / (100 + Math.max(0, armor - penetration));
}

export function levelForXP(xp: number) {
  return Math.min(100, 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 100)));
}

/** Part de la progression du niveau en cours perdue à la mort (joueur et membres de la bande). */
export const DEATH_XP_LOSS = .3;

/**
 * XP après une mort : on perd une partie (`fraction`) de l'XP gagnée **dans le niveau en cours** ; on ne descend
 * jamais sous le seuil du niveau atteint (aucune perte de niveau). `scale` : 100 pour le joueur (seuil du niveau L
 * = 100 × (L − 1)²), 50 pour les membres de la bande (courbe divisée par deux).
 */
export function xpAfterDeath(xp: number, fraction = DEATH_XP_LOSS, scale = 100) {
  const safe = Math.max(0, xp);
  const level = Math.min(100, 1 + Math.floor(Math.sqrt(safe / scale)));
  const floor = scale * (level - 1) ** 2;
  return Math.max(floor, Math.floor(floor + (safe - floor) * (1 - Math.min(1, Math.max(0, fraction)))));
}
