import { bases, equipSlotFor, qualities, rarities, trophyName, TROPHIES, TROPHY_PCT, type Item, type Stat } from '../engine/rpg';

/**
 * Équipement et inventaire du joueur : libellés et comparaisons (pur, testé) pour les menus Équipement et
 * Inventaire. Les règles (emplacements, capacité) restent dans `src/engine/rpg.ts` et `src/game/warband.ts`.
 */

export const BASE_FR: Readonly<Record<string, string>> = {
  shoota: 'Fusil ork', slugga: 'Pistolet ork', deffgun: 'Canon lourd', choppa: 'Kikoup', plate: 'Plastron', helmet: 'Casque',
  boots: 'Bottes cloutées', bouclier: 'Bouclier', epaulieres: 'Épaulières à pointes', gantelets: 'Gantelets', ceinture: 'Porte-grenades',
  jambieres: 'Jambières', collier: 'Collier de dents', bagouze: 'Bagouze', jump_pack: 'Jump pack',
};
export const RARITY_FR = ['Commun', 'Magique', 'Rare', 'Épique', 'Légendaire'] as const;
export const RARITY_KEYS = ['commun', 'magique', 'rare', 'epique', 'legendaire'] as const;
/** Couleur de chaque rareté (interface et rendu). */
export const RARITY_COLORS = ['#d8d2c4', '#5aa0ff', '#ffd34d', '#b46cff', '#ff8a2a'] as const;
export const STAT_FR: Readonly<Record<Stat, string>> = {
  damage: 'Dégâts', armor: 'Armure', health: 'PV', speed: 'Vitesse', rate: 'Cadence', crit: 'Critique', penetration: 'Pénétration', luck: 'Chance',
};

export const itemName = (i: Item) => (typeof i.name === 'string' && i.name ? i.name : BASE_FR[bases[i.base]?.id] ?? 'Objet');
export const rarityName = (i: Item) => RARITY_FR[i.rarity] ?? rarities[i.rarity];

/** Valeurs portées par un objet : dégâts de l'arme ou armure de base, plus ses affixes (par statistique). */
export function itemValues(i: Item): Partial<Record<Stat, number>> {
  const b = bases[i.base];
  const q = 1 + qualities[i.quality];
  const v: Partial<Record<Stat, number>> = {};
  if (b.slot === 'weapon') v.damage = +(b.damage * (1 + i.level * .04) * q).toFixed(1);
  else if (b.armor) v.armor = +(b.armor * q).toFixed(1);
  for (const a of i.affixes) v[a.stat] = +((v[a.stat] ?? 0) + a.value).toFixed(1);
  return v;
}

/** Lignes descriptives d'un objet (détail de l'inventaire). */
export function itemLines(i: Item): string[] {
  const lines = [`${rarityName(i)} · niveau ${i.level} · qualité ${qualities[i.quality] >= 0 ? '+' : ''}${Math.round(qualities[i.quality] * 100)} %`];
  const v = itemValues(i);
  const b = bases[i.base];
  if (b.slot === 'weapon' && v.damage !== undefined) lines.push(`Dégâts de l'arme ${v.damage}`);
  else if (b.armor) lines.push(`Armure ${+(b.armor * (1 + qualities[i.quality])).toFixed(1)}`);
  for (const a of i.affixes) lines.push(`${STAT_FR[a.stat]} +${a.value}`);
  for (const tr of i.trophies ?? []) lines.push(`${trophyName(tr)} : +${TROPHY_PCT[tr.tier]} % ${STAT_FR[TROPHIES[tr.id].stat]}`);
  const free = i.sockets - (i.trophies?.length ?? 0);
  if (free > 0) lines.push(`${free} châsse${free > 1 ? 's' : ''} libre${free > 1 ? 's' : ''}`);
  return lines;
}

/**
 * Comparaison d'un objet avec celui qu'il remplacerait (même place ; bague : la place que choisirait l'équipement).
 * Rend les écarts par statistique (positif : gain), triés, sans les écarts nuls.
 */
export function compareWithEquipped(item: Item, equipped: Readonly<Partial<Record<string, Item>>>): { slot: string; replaced?: Item; deltas: [Stat, number][] } {
  const slot = equipSlotFor(item, equipped);
  const replaced = equipped[slot];
  const now = itemValues(item);
  const before = replaced ? itemValues(replaced) : {};
  const stats = new Set([...Object.keys(now), ...Object.keys(before)] as Stat[]);
  const deltas: [Stat, number][] = [];
  for (const s of stats) {
    const d = +((now[s] ?? 0) - (before[s] ?? 0)).toFixed(1);
    if (d !== 0) deltas.push([s, d]);
  }
  deltas.sort((a, b) => b[1] - a[1]);
  return { slot, replaced, deltas };
}

/** Ferraille obtenue en recyclant un objet (même règle que `Inventory.recycle`). */
export const recycleValue = (i: Item) => 1 + i.rarity;
