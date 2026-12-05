import { addTrophy, Inventory, levelForXP, damage, meleeProfile, trophyPercents, GEAR, TROPHY_IDS, type Item, type Trophy, type TrophyReserve } from './engine/rpg';
import { SpatialHash } from './engine/spatial';
import { ECS, Events } from './engine/ecs';
import { GridNavigation, Navigation, rng, segmentCircleTime, type Bounds, type PathFinder } from './engine/world';

export type Vec = {
  x: number;
  z: number;
};

export const norm = (v: Vec): Vec => {
  const n = Math.hypot(v.x, v.z);
  return n > 0 ? { x: v.x / n, z: v.z / n } : { x: 0, z: 0 };
};

export type Actor = {
  id: number;
  pos: Vec;
  hp: number;
  faction: string;
  cooldown: number;
  /** Type d'ennemi (clé de `config.enemyTypes`) ; absent : gabarit de la faction. */
  type?: string;
};

export type Shot = {
  pos: Vec;
  vel: Vec;
  life: number;
  faction: Actor['faction'];
  /** Dégâts portés par le projectile (types d'ennemis) ; absent : dégâts de la faction. */
  damage?: number;
  /** Tireur, s'il s'agit d'un suiveur (attribution des victimes). */
  owner?: number;
};

export type Obstacle = {
  x: number;
  z: number;
  r: number;
};

type IndexedEnemy = Vec & { actor: Actor; order: number };

export type ActorTemplate = {
  hp: number;
  speed: number;
  stopDistance: number;
  range: number;
  cadence: number;
  attack: 'melee' | 'projectile';
  damage: number;
};

/** Type d'ennemi : gabarit de combat + faction, poids d'apparition et récompense. */
export type EnemyType = ActorTemplate & { faction: string; weight: number; xp?: number; elite?: boolean };

export type DropKind = 'item' | 'teeth' | 'scrap' | 'stimm' | 'trophy';
export type Drop = { id: number; pos: Vec; kind: DropKind; amount: number; item?: Item; trophy?: Trophy; age: number; /** Ne disparaît pas (objet rendu au chef). */ keep?: boolean };
export type SkillName = 'dash' | 'grenade' | 'heal' | 'waaagh';
export const SKILLS: readonly SkillName[] = ['dash', 'grenade', 'heal', 'waaagh'];
export type Grenade = { pos: Vec; vel: Vec; fuse: number };
export type EffectKind = 'explosion' | 'heal' | 'dash' | 'pickup' | 'waaagh' | 'hit' | 'slash';
export type Effect = { kind: EffectKind; pos: Vec; time: number; duration: number; radius: number; /** Coup de mêlée : direction et ouverture (degrés). */ dir?: Vec; arc?: number };
export type AnimState = { moving: boolean; attack: number; hit: number; facing: Vec };

export type DropRules = {
  /** Rayon de ramassage automatique autour du joueur (m). */
  pickupRadius: number;
  /** Dents laissées à chaque élimination [min, max]. */
  teeth: readonly [number, number];
  itemChance: number;
  stimmChance: number;
  scrapChance: number;
  /** Chance qu'un ennemi lâche un trophée à enchâsser (facultatif ; une élite en lâche toujours un). */
  trophyChance?: number;
  /** Durée de vie d'un butin au sol (s). */
  lifetime: number;
};

export type SkillRules = {
  dash: { cooldown: number; speed: number; duration: number };
  grenade: { cooldown: number; range: number; fuse: number; radius: number; damage: number };
  heal: { cooldown: number; amount: number; maxStimms: number; startStimms: number };
  waaagh: { max: number; perKill: number; duration: number; damageMul: number; speedMul: number };
};

export type GameConfig = {
  playerFaction: string;
  factions: Readonly<Record<string, ActorTemplate>>;
  spawn: {
    factions: readonly string[];
    initial: number;
    max: number;
    interval: number;
    radius: number;
    attempts: number;
    clearance: number;
    initialCooldown: number;
    /** Types tirés à l'apparition (pondérés par `weight`), si `enemyTypes` est fourni. */
    types?: readonly string[];
  };
  arena: {
    limit: number;
    gridSize: number;
    actorClearance: number;
    obstacles: (seed: number) => Obstacle[];
    /** Limites rectangulaires (niveaux) : remplacent le carré ±limit et la navigation de l'arène. */
    bounds?: Bounds;
  };
  /** Rayon d'alerte (niveaux) : un ennemi reste en place tant que le joueur est plus loin ; une meute se réveille ensemble. */
  aggroRadius?: number;
  /**
   * Champ de vision des ennemis (niveaux, avec `aggroRadius`) : un ennemi endormi ne s'éveille qu'en voyant le
   * joueur ou un suiveur — dans le rayon d'aggro, sans obstacle entre eux, dans son cône de vision (ou tout près :
   * il l'entend). Éveillé, il ne tire qu'avec une ligne de tir dégagée ; s'il perd sa cible de vue, il va
   * jusqu'au dernier endroit où il l'a vue, puis abandonne après `forget` secondes.
   */
  vision?: { fov: number; hearing: number; pursuit: number; forget: number };
  /** Types d'ennemis (facultatif) ; avec `spawn.types`, remplacent le tirage par faction. */
  enemyTypes?: Readonly<Record<string, EnemyType>>;
  /** Butin au sol à ramasser (facultatif) ; sinon l'objet va directement dans l'inventaire. */
  drops?: DropRules;
  /** Compétences du joueur (facultatif). */
  skills?: SkillRules;
  projectile: { speed: number; life: number; offset: number; targetRadius: number };
  rewards: { xp: number; lootSeed: number; rollLoot: (seed: number, level: number, luck: number) => Item };
};

/**
 * Modificateurs du joueur (attributs, clan) appliqués par le monde. Les valeurs neutres (`NEUTRAL_MODS`) ne
 * changent rien à la simulation : l'empreinte de référence reste identique.
 */
/**
 * Affixes d'élite (GDD § Ennemis d'élite) : une meute d'élite reçoit un affixe qui change sa façon de combattre.
 * Un ennemi d'élite tué lâche en plus un objet (chance de butin +100) et des dents.
 */
export type EliteAffix = 'rapide' | 'blinde' | 'enrage' | 'regenerant' | 'explosif';
export const ELITE_AFFIXES: Readonly<Record<EliteAffix, { label: string; description: string }>> = {
  rapide: { label: 'Rapide', description: 'Se déplace 35 % plus vite.' },
  blinde: { label: 'Blindé', description: '60 % de PV en plus.' },
  enrage: { label: 'Enragé', description: '35 % de dégâts en plus.' },
  regenerant: { label: 'Régénérant', description: 'Récupère 3 % de ses PV par seconde.' },
  explosif: { label: 'Explosif', description: 'Explose à sa mort (2,6 m).' },
};
export const ELITE_AFFIX_IDS = Object.keys(ELITE_AFFIXES) as EliteAffix[];
export const ELITE_RULES = { speedMul: 1.35, hpMul: 1.6, damageMul: 1.35, regen: .03, blastRadius: 2.6, blastDamage: 30, lootLuck: 100 } as const;

/** Récompenses par palier de profondeur au-delà du premier (voir `World.rewardDepth`). */
export const DEPTH_REWARD = { perDepth: .15, itemLevels: 2, luck: 30 } as const;

export type PlayerMods = {
  hpBonus: number;
  hpMul: number;
  /** Dégâts au corps à corps (Muscle, clan). */
  meleeMul: number;
  armor: number;
  speedMul: number;
  damageMul: number;
  rateMul: number;
  luck: number;
  waaaghGainMul: number;
  waaaghDurationMul: number;
  waaaghDamageBonus: number;
  grenadeDamageMul: number;
  grenadeRadiusMul: number;
  grenadeCooldownMul: number;
  dashCooldownMul: number;
  healMul: number;
  extraStimms: number;
  teethMul: number;
  scrapMul: number;
  /** Discrétion : réduit la distance à laquelle les ennemis voient le joueur (0 à 1). */
  stealth: number;
  /** Aura de chef autour du joueur (rayon en m) et bonus des suiveurs dedans. */
  auraRadius: number;
  auraDamage: number;
  auraArmor: number;
};

export const NEUTRAL_MODS: Readonly<PlayerMods> = {
  hpBonus: 0, hpMul: 1, meleeMul: 1, armor: 0, speedMul: 1, damageMul: 1, rateMul: 1, luck: 0,
  waaaghGainMul: 1, waaaghDurationMul: 1, waaaghDamageBonus: 0,
  grenadeDamageMul: 1, grenadeRadiusMul: 1, grenadeCooldownMul: 1, dashCooldownMul: 1,
  healMul: 1, extraStimms: 0, teethMul: 1, scrapMul: 1, stealth: 0,
  auraRadius: 0, auraDamage: 0, auraArmor: 0,
};

/**
 * Gabarit propre d'un suiveur. `invulnerable` : ne prend aucun dégât et n'est ni ciblé ni touché par l'ennemi
 * (squigs) ; `passive` : suit sans combattre (squig mule, renifleur) ; `bomb` : fonce, explose en zone, revient
 * après `cooldown` secondes (squig bombe).
 */
export type AllyStats = Partial<ActorTemplate> & {
  armor?: number;
  stubborn?: boolean;
  invulnerable?: boolean;
  passive?: boolean;
  bomb?: { radius: number; cooldown: number };
  /** Immobile : totem du camp (avec `passive`, ne combat pas) ou tour de guet (tire sans bouger). */
  anchored?: boolean;
  /**
   * Garde du camp : tient son poste au lieu de suivre le joueur, flâne autour (vie du camp) et défend les ennemis
   * à moins de 14 m de son poste.
   */
  post?: Vec;
};
type AllyTemplate = ActorTemplate & AllyStats & { armor: number };

/** Événements du monde (lecture seule pour l'extérieur : codex, sons, interface). */
export type WorldEvent =
  | { type: 'death'; id: number; faction: string; enemyType?: string; xp?: number; by?: number }
  | { type: 'spawn'; id: number; faction: string; enemyType?: string }
  | { type: 'pickup'; kind: DropKind; amount: number; item?: Item; trophy?: Trophy }
  | { type: 'skill'; skill: SkillName }
  | { type: 'allyDeath'; id: number; allyType: string }
  /** Tir du joueur ; coup reçu par le joueur (sons, retour haptique). */
  | { type: 'shot' }
  | { type: 'hurt'; amount: number };

export class World {
  readonly inventory = new Inventory();
  xp = 0;
  lootSeed: number;

  get level() {
    return levelForXP(this.xp);
  }

  readonly ecs = new ECS();
  readonly events = new Events<WorldEvent>();
  nav: PathFinder;
  private random: () => number;
  private obstacleIndex = new SpatialHash<Obstacle>(4);
  private obstacleCandidates: Obstacle[] = [];
  private obstacleRadius = 0;
  private enemyIndex = new SpatialHash<IndexedEnemy>(4);
  private indexedEnemies: IndexedEnemy[] = [];
  private enemyCandidates: IndexedEnemy[] = [];
  private paths = new Map<number, { time: number; points: Vec[] }>();
  player: Actor;
  enemies: Actor[] = [];
  /** Suiveurs du joueur (bande) : même faction que lui, types tirés de `enemyTypes`. */
  allies: Actor[] = [];
  shots: Shot[] = [];
  obstacles: Obstacle[] = [];
  kills = 0;
  next = 1;
  spawnTimer = 0;

  // Systèmes de jeu facultatifs (actifs selon la configuration).
  teeth = 0;
  /** Multiplicateur des dents ramassées (bonus de bande, ex. trait « Pillard »). */
  teethMultiplier = 1;
  /** Trophées en réserve (à enchâsser dans les châsses des objets). */
  trophies: TrophyReserve = {};
  /**
   * Profondeur du niveau pour les récompenses (expédition) : par palier au-delà du 1er, +15 % d'XP, de dents et
   * de ferraille, +2 niveaux d'objet et +30 de chance de butin. 1 : aucun effet (empreinte inchangée).
   */
  rewardDepth = 1;
  depthRewardMul() { return 1 + DEPTH_REWARD.perDepth * Math.max(0, this.rewardDepth - 1); }
  /** Niveau des objets lâchés (niveau du joueur + bonus de profondeur, 100 au plus). */
  lootLevel() { return Math.min(100, this.level + DEPTH_REWARD.itemLevels * Math.max(0, this.rewardDepth - 1)); }
  lootLuck() { return this.inventory.stats().luck + this.mods.luck + DEPTH_REWARD.luck * Math.max(0, this.rewardDepth - 1); }
  /** Mode corps à corps : l'attaque du joueur devient un coup en arc devant lui (au lieu d'un tir). */
  meleeMode = false;
  /** Modificateurs du joueur (attributs, clan) : voir `setPlayerMods`. */
  mods: PlayerMods = { ...NEUTRAL_MODS };
  stimms = 0;
  waaagh = 0;
  waaaghTime = 0;
  dashTime = 0;
  drops: Drop[] = [];
  grenades: Grenade[] = [];
  effects: Effect[] = [];
  /** État d'animation par acteur (rendu) : tenu hors des acteurs pour ne pas changer la simulation. */
  readonly anim = new Map<number, AnimState>();
  private dashDir: Vec = { x: 0, z: 1 };
  private cooldowns: Record<SkillName, number> = { dash: 0, grenade: 0, heal: 0, waaagh: 0 };
  private pending: SkillName[] = [];
  private dropRandom: () => number;
  private nextDrop = 1;
  /** Ennemis placés par un niveau : facteur de dégâts, meute, éveil. */
  private damageScale = new Map<number, number>();
  /** Affixe d'élite par ennemi (et vitesse propre). */
  private eliteOf = new Map<number, EliteAffix>();
  /** Horloge de flânerie des gardes du camp. */
  private guardTime = 0;
  private speedScale = new Map<number, number>();
  private packOf = new Map<number, string>();
  private awake = new Set<number>();
  private maxHp = new Map<number, number>();
  /** Rang de chaque suiveur dans la formation autour du joueur. */
  private slotOf = new Map<number, number>();
  private allyPaths = new Map<number, { time: number; points: Vec[] }>();
  private allyStuck = new Map<number, number>();
  /** Gabarit propre d'un suiveur (niveau, équipement) et son armure. */
  private allyTemplates = new Map<number, AllyTemplate>();
  /** Squig bombe : temps avant son retour après une explosion (absent du terrain tant qu'il recharge). */
  private bombRecharge = new Map<number, number>();
  /** Dernier suiveur ayant blessé un ennemi (victime attribuée au suiveur, sinon au joueur). */
  private lastHitBy = new Map<number, number>();
  /** Vision : dernier endroit où l'ennemi a vu sa cible, temps passé sans la voir, PV au moment de s'endormir. */
  private lastSeen = new Map<number, Vec>();
  private unseenTime = new Map<number, number>();
  private sleepHp = new Map<number, number>();

  constructor(readonly config: GameConfig, seed = 42, initialEnemies = config.spawn.initial) {
    this.random = rng(seed);
    // Générateur séparé pour le butin : ne décale pas celui de la simulation.
    this.dropRandom = rng((seed ^ 0x51ed270b) >>> 0);
    this.stimms = config.skills?.heal.startStimms ?? 0;
    this.lootSeed = config.rewards.lootSeed;
    this.player = {
      id: 0, pos: { x: 0, z: 0 }, hp: config.factions[config.playerFaction].hp,
      faction: config.playerFaction, cooldown: 0,
    };
    this.obstacles = config.arena.obstacles(seed);
    this.nav = config.arena.bounds
      ? new GridNavigation(this.obstacles, config.arena.bounds)
      : new Navigation(this.obstacles, config.arena.gridSize);
    this.ecs.set(this.ecs.create(), 'actor', this.player);
    this.indexObstacles();
    for (let i = 0; i < initialEnemies; i++) {
      this.spawnIndexed();
    }
  }

  /** Liste d'obstacles déjà indexée (même tableau, même longueur) : pas de reconstruction à chaque pas. */
  private indexedObstacles: readonly Obstacle[] | null = null;
  private indexedCount = -1;

  private indexObstacles() {
    if (this.indexedObstacles === this.obstacles && this.indexedCount === this.obstacles.length) return;
    this.indexedObstacles = this.obstacles;
    this.indexedCount = this.obstacles.length;
    this.obstacleIndex.clear();
    this.obstacleRadius = 0;
    for (const obstacle of this.obstacles) {
      this.obstacleIndex.insert(obstacle);
      this.obstacleRadius = Math.max(this.obstacleRadius, obstacle.r);
    }
  }

  private blocked(pos: Vec, padding: number) {
    const radius = this.obstacleRadius + padding;
    const nearby = this.obstacleIndex.queryBounds(
      pos.x - radius, pos.z - radius, pos.x + radius, pos.z + radius, this.obstacleCandidates,
    );
    for (const obstacle of nearby) {
      if (Math.hypot(pos.x - obstacle.x, pos.z - obstacle.z) < obstacle.r + padding) return true;
    }
    return false;
  }

  private indexEnemies() {
    this.enemyIndex.clear();
    this.indexedEnemies.length = Math.min(this.indexedEnemies.length, this.enemies.length);
    for (let order = 0; order < this.enemies.length; order++) {
      const actor = this.enemies[order];
      const entry = this.indexedEnemies[order] ?? { x: 0, z: 0, actor, order };
      entry.x = actor.pos.x;
      entry.z = actor.pos.z;
      entry.actor = actor;
      this.indexedEnemies[order] = entry;
      this.enemyIndex.insert(entry);
    }
  }

  spawn() {
    this.indexObstacles();
    this.spawnIndexed();
  }

  private spawnIndexed() {
    const rules = this.config.spawn;
    if (rules.factions.length === 0) return;
    for (let i = 0; i < rules.attempts; i++) {
      const angle = this.random() * Math.PI * 2;
      const pos = { x: Math.cos(angle) * rules.radius, z: Math.sin(angle) * rules.radius };
      if (this.blocked(pos, rules.clearance)) {
        continue;
      }

      const id = this.ecs.create();
      const types = this.config.enemyTypes;
      let actor: Actor;
      if (types && rules.types?.length) {
        const pool = rules.types;
        const total = pool.reduce((sum, k) => sum + Math.max(0, types[k].weight), 0);
        let roll = this.random() * total;
        let type = pool[pool.length - 1];
        for (const k of pool) {
          roll -= Math.max(0, types[k].weight);
          if (roll < 0) {
            type = k;
            break;
          }
        }
        const def = types[type];
        actor = { id, pos, hp: def.hp, faction: def.faction, cooldown: rules.initialCooldown, type };
      } else {
        const faction = rules.factions[Math.floor(this.random() * rules.factions.length)];
        actor = { id, pos, hp: this.config.factions[faction].hp, faction, cooldown: rules.initialCooldown };
      }
      this.ecs.set(id, 'actor', actor);
      this.enemies.push(actor);
      this.events.emit({ type: 'spawn', id, faction: actor.faction, enemyType: actor.type });
      return;
    }
  }

  /** Gabarit de combat d'un acteur : son type d'ennemi s'il en a un, sinon sa faction. */
  templateOf(a: Actor): ActorTemplate {
    if (this.allyTemplates.size) {
      const own = this.allyTemplates.get(a.id);
      if (own) return own;
    }
    return (a.type && this.config.enemyTypes?.[a.type]) || this.config.factions[a.faction];
  }

  /** Demande une compétence ; elle est appliquée au début du prochain pas (déterminisme). */
  use(skill: SkillName) {
    if (this.config.skills && !this.pending.includes(skill)) this.pending.push(skill);
  }

  /** État d'une compétence pour l'interface : prête, part de recharge restante (0..1), charges. */
  skillState(skill: SkillName) {
    const rules = this.config.skills;
    if (!rules) return { available: false, ready: false, cooldown: 0, charges: 0 };
    const total = skill === 'waaagh' ? 0 : rules[skill].cooldown;
    const left = this.cooldowns[skill];
    const charges = skill === 'heal' ? this.stimms : skill === 'waaagh' ? Math.floor(this.waaagh / rules.waaagh.max) : 1;
    const active = skill === 'waaagh' ? this.waaaghTime > 0 : skill === 'dash' ? this.dashTime > 0 : false;
    const ready = left <= 0 && !active && charges > 0 && (skill !== 'heal' || this.player.hp < this.config.factions[this.config.playerFaction].hp);
    return { available: true, ready, cooldown: total > 0 ? Math.max(0, left) / total : 0, charges };
  }

  private animOf(a: Actor) {
    let s = this.anim.get(a.id);
    if (!s) {
      s = { moving: false, attack: 0, hit: 0, facing: { x: 1, z: 1 } };
      this.anim.set(a.id, s);
    }
    return s;
  }

  private effect(kind: EffectKind, pos: Vec, duration: number, radius = 1) {
    this.effects.push({ kind, pos: { x: pos.x, z: pos.z }, time: 0, duration, radius });
  }

  private applySkills(m: Vec, aim: Vec) {
    const rules = this.config.skills;
    if (!rules || this.pending.length === 0) return;
    const maxHp = this.playerMaxHp();
    for (const skill of this.pending) {
      if (!this.skillState(skill).ready) continue;
      const p = this.player.pos;
      if (skill === 'dash') {
        const dir = Math.hypot(m.x, m.z) > .1 ? norm(m) : Math.hypot(aim.x, aim.z) > .1 ? norm(aim) : this.animOf(this.player).facing;
        this.dashDir = { x: dir.x, z: dir.z };
        this.dashTime = rules.dash.duration;
        this.cooldowns.dash = rules.dash.cooldown * this.mods.dashCooldownMul;
        this.effect('dash', p, rules.dash.duration + .2);
      } else if (skill === 'grenade') {
        const dir = Math.hypot(aim.x, aim.z) > .1 ? norm(aim) : this.animOf(this.player).facing;
        const g = rules.grenade;
        this.grenades.push({ pos: { x: p.x, z: p.z }, vel: { x: dir.x * g.range / g.fuse, z: dir.z * g.range / g.fuse }, fuse: g.fuse });
        this.cooldowns.grenade = g.cooldown * this.mods.grenadeCooldownMul;
      } else if (skill === 'heal') {
        this.stimms--;
        this.player.hp = Math.min(maxHp, this.player.hp + rules.heal.amount * this.mods.healMul);
        this.cooldowns.heal = rules.heal.cooldown;
        this.effect('heal', p, .8);
      } else if (skill === 'waaagh') {
        this.waaagh = 0;
        this.waaaghTime = rules.waaagh.duration * this.mods.waaaghDurationMul;
        this.effect('waaagh', p, 1.2, 3);
      }
      this.events.emit({ type: 'skill', skill });
    }
    this.pending.length = 0;
  }

  private explode(g: Grenade) {
    const rules = this.config.skills?.grenade;
    if (!rules) return;
    const radius = rules.radius * this.mods.grenadeRadiusMul;
    for (const e of this.enemies) {
      if (e.hp > 0 && Math.hypot(e.pos.x - g.pos.x, e.pos.z - g.pos.z) <= radius) {
        e.hp -= rules.damage * this.mods.grenadeDamageMul * this.damageMul();
        this.animOf(e).hit = .25;
      }
    }
    this.effect('explosion', g.pos, .6, radius);
  }

  private damageMul() {
    return this.waaaghTime > 0 ? (this.config.skills?.waaagh.damageMul ?? 1) + this.mods.waaaghDamageBonus : 1;
  }

  private dropLoot(e: Actor) {
    const rules = this.config.drops;
    if (!rules) return;
    const r = this.dropRandom;
    const place = () => {
      const a = r() * Math.PI * 2;
      const d = .3 + r() * .8;
      return { x: e.pos.x + Math.cos(a) * d, z: e.pos.z + Math.sin(a) * d };
    };
    const add = (kind: DropKind, amount: number, item?: Item) =>
      this.drops.push({ id: this.nextDrop++, pos: place(), kind, amount, item, age: 0 });
    const [min, max] = rules.teeth;
    add('teeth', min + Math.floor(r() * (max - min + 1)));
    if (r() < rules.itemChance) {
      add('item', 1, this.config.rewards.rollLoot(this.lootSeed++, this.lootLevel(), this.lootLuck()));
    }
    if (r() < rules.stimmChance) add('stimm', 1);
    if (r() < rules.scrapChance) add('scrap', 1 + Math.floor(r() * 3));
    // Trophée (seulement si la règle existe : la configuration de base et son empreinte ne changent pas).
    if (rules.trophyChance && r() < rules.trophyChance) {
      this.drops.push({ id: this.nextDrop++, pos: place(), kind: 'trophy', amount: 1, trophy: { id: TROPHY_IDS[Math.floor(r() * TROPHY_IDS.length)], tier: this.rewardDepth >= 4 ? 2 : 1 }, age: 0 });
    }
  }

  private collectDrops(dt: number) {
    const rules = this.config.drops;
    if (!rules) return;
    const maxStimms = (this.config.skills?.heal.maxStimms ?? Infinity) + this.mods.extraStimms;
    const p = this.player.pos;
    this.drops = this.drops.filter(d => {
      d.age += dt;
      if (Math.hypot(d.pos.x - p.x, d.pos.z - p.z) <= rules.pickupRadius) {
        let taken = true;
        const depthMul = this.depthRewardMul();
        if (d.kind === 'teeth') this.teeth += this.teethMultiplier * depthMul === 1 ? d.amount : Math.round(d.amount * this.teethMultiplier * depthMul);
        else if (d.kind === 'scrap') this.inventory.scrap += this.mods.scrapMul * depthMul === 1 ? d.amount : Math.round(d.amount * this.mods.scrapMul * depthMul);
        else if (d.kind === 'stimm') taken = this.stimms < maxStimms && (this.stimms += d.amount) > 0;
        else if (d.kind === 'trophy' && d.trophy) addTrophy(this.trophies, d.trophy);
        else if (d.item) taken = this.inventory.add(d.item);
        if (taken) {
          this.effect('pickup', d.pos, .35, .5);
          this.events.emit({ type: 'pickup', kind: d.kind, amount: d.amount, item: d.item, trophy: d.trophy });
          return false;
        }
      }
      return d.keep || d.age < rules.lifetime;
    });
  }

  /**
   * Place un ennemi d'un type donné (niveaux) : PV et dégâts multipliés par `scale` (profondeur), meute facultative
   * (toute la meute s'éveille ensemble). Rend l'acteur créé.
   */
  addEnemy(type: string, pos: Vec, options: { hpScale?: number; damageScale?: number; pack?: string; affix?: EliteAffix } = {}): Actor | undefined {
    const def = this.config.enemyTypes?.[type];
    if (!def) return undefined;
    const id = this.ecs.create();
    const affix = options.affix;
    const hp = Math.round(def.hp * (options.hpScale ?? 1) * (affix === 'blinde' ? ELITE_RULES.hpMul : 1));
    if (affix) {
      this.eliteOf.set(id, affix);
      if (affix === 'rapide') this.speedScale.set(id, ELITE_RULES.speedMul);
      if (affix === 'enrage') options = { ...options, damageScale: (options.damageScale ?? 1) * ELITE_RULES.damageMul };
    }
    const actor: Actor = { id, pos: { x: pos.x, z: pos.z }, hp, faction: def.faction, cooldown: this.config.spawn.initialCooldown, type };
    this.ecs.set(id, 'actor', actor);
    this.enemies.push(actor);
    this.maxHp.set(id, hp);
    if (options.damageScale && options.damageScale !== 1) this.damageScale.set(id, options.damageScale);
    if (options.pack) this.packOf.set(id, options.pack);
    if (this.config.vision) {
      // Regard initial déterministe (angle d'or par identifiant) : les sentinelles ne regardent pas toutes au même endroit.
      const angle = id * 2.399963;
      this.animOf(actor).facing = { x: Math.cos(angle), z: Math.sin(angle) };
    }
    this.events.emit({ type: 'spawn', id, faction: actor.faction, enemyType: type });
    return actor;
  }

  /** Affixe d'élite d'un ennemi (rendu, tests). */
  eliteAffix(id: number) {
    return this.eliteOf.get(id);
  }

  /** Meute d'un ennemi placé par un niveau (objectifs « éliminer la garde »). */
  packId(id: number) {
    return this.packOf.get(id);
  }

  isAwake(id: number) {
    return this.config.aggroRadius === undefined || this.awake.has(id);
  }

  /** Ajoute un suiveur (gabarit d'un type d'ennemi, faction du joueur) près de lui. N'utilise pas le générateur aléatoire. */
  addAlly(type: string, pos?: Vec, stats?: AllyStats): Actor | undefined {
    const def = this.config.enemyTypes?.[type];
    if (!def) return undefined;
    const id = this.ecs.create();
    let slot = 0;
    while ([...this.slotOf.values()].includes(slot)) slot++;
    if (stats) this.allyTemplates.set(id, { ...def, ...stats, armor: stats.armor ?? 0 });
    const hp = stats?.hp ?? def.hp;
    const ally: Actor = { id, pos: pos ? { ...pos } : this.slotPosition(slot), hp, faction: this.config.playerFaction, cooldown: .5, type };
    this.ecs.set(id, 'actor', ally);
    this.allies.push(ally);
    this.slotOf.set(id, slot);
    return ally;
  }

  /** Remplace les obstacles (construction dans le camp) : index et navigation reconstruits. */
  replaceObstacles(obstacles: Obstacle[]) {
    this.obstacles = obstacles;
    const { bounds, gridSize } = this.config.arena;
    this.nav = bounds ? new GridNavigation(this.obstacles, bounds) : new Navigation(this.obstacles, gridSize);
    this.paths.clear();
    this.allyPaths.clear();
    this.indexObstacles();
  }

  /** Applique les modificateurs du joueur ; `heal` remet ses PV au nouveau maximum (début de niveau). */
  setPlayerMods(mods: PlayerMods, heal = false) {
    const before = this.playerMaxHp();
    this.mods = { ...mods };
    const after = this.playerMaxHp();
    this.player.hp = heal ? after : Math.min(after, this.player.hp + Math.max(0, after - before));
  }

  /** PV maximum du joueur (faction + Muscle, × clan). */
  playerMaxHp() {
    const gearHp = Math.max(0, this.inventory.stats().health - GEAR.baseHealth);
    const pct = trophyPercents(Object.values(this.inventory.equipped)).health ?? 0;
    return (this.config.factions[this.config.playerFaction].hp + this.mods.hpBonus + gearHp) * this.mods.hpMul * (1 + pct / 100);
  }

  /**
   * Dégâts d'un coup du joueur sur un ennemi, avec les statistiques d'équipement : pénétration contre les ennemis
   * lourds, puis critique. Le tirage du critique n'a lieu que si le joueur a du critique (empreinte inchangée sinon).
   */
  private playerHit(base: number, target: Actor) {
    const s = this.inventory.stats();
    let d = base;
    if (s.penetration > 0 && this.templateOf(target).hp >= GEAR.heavyHp) d *= 1 + s.penetration / 100;
    if (s.crit > 0 && this.random() < Math.min(GEAR.critCap, s.crit / 100)) {
      d *= GEAR.critMul;
      this.crits++;
    }
    return d;
  }
  /** Coups critiques portés par le joueur (affichage, tests). */
  crits = 0;

  /** Armure du joueur : équipement + Muscle et clan. */
  private playerArmor() {
    return this.inventory.stats().armor + this.mods.armor;
  }

  /**
   * Corps à corps du joueur : coups automatiques dans un arc devant lui (direction visée, sinon son regard), dès
   * qu'un ennemi est dans l'arc, ou en continu tant qu'il vise. Allonge, ouverture, dégâts et cadence selon l'arme.
   */
  private meleeStep(aim: Vec, shoot: boolean) {
    if (this.player.cooldown > 0) return;
    const anim = this.animOf(this.player);
    const aiming = shoot && Math.hypot(aim.x, aim.z) > .1;
    const dir = aiming ? norm(aim) : norm(anim.facing);
    const profile = meleeProfile(this.inventory.equipped.weapon);
    const reach = profile.reach + this.config.projectile.targetRadius;
    const cosHalf = Math.cos((profile.arc / 2) * Math.PI / 180);
    const p = this.player.pos;
    const victims: Actor[] = [];
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const dx = e.pos.x - p.x, dz = e.pos.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d > reach) continue;
      // Collé au joueur : touché quelle que soit la direction.
      if (d > .6 && (dx * dir.x + dz * dir.z) / d < cosHalf) continue;
      victims.push(e);
    }
    if (!victims.length && !aiming) return;
    const stats = this.inventory.stats(this.config.factions[this.config.playerFaction].damage);
    const hit = stats.damage * profile.damageMul * this.mods.meleeMul * this.damageMul();
    for (const e of victims) {
      e.hp -= this.playerHit(hit, e);
      this.animOf(e).hit = .2;
      if (this.lastHitBy.size) this.lastHitBy.delete(e.id);
    }
    this.player.cooldown = profile.cadence;
    anim.attack = .3;
    anim.facing = { x: dir.x, z: dir.z };
    this.effects.push({ kind: 'slash', pos: { x: p.x, z: p.z }, time: 0, duration: .22, radius: profile.reach, dir: { x: dir.x, z: dir.z }, arc: profile.arc });
  }

  private anchoredFire(a: Actor, own: AllyTemplate) {
    let target: Actor | undefined;
    let best = own.range;
    for (const e of this.enemies) {
      if (e.hp <= 0 || !this.isAwake(e.id)) continue;
      const d = Math.hypot(e.pos.x - a.pos.x, e.pos.z - a.pos.z);
      if (d < best && this.lineClear(a.pos, e.pos)) {
        best = d;
        target = e;
      }
    }
    if (target) this.fire(a, norm({ x: target.pos.x - a.pos.x, z: target.pos.z - a.pos.z }));
  }

  /** Suiveur que l'ennemi peut cibler et toucher (pas les squigs). */
  private targetable(a: Actor) {
    return !this.allyTemplates.get(a.id)?.invulnerable;
  }

  /** Suiveur momentanément absent du terrain (squig bombe en recharge) : non dessiné. */
  allyHidden(id: number) {
    return (this.bombRecharge.get(id) ?? 0) > 0;
  }

  /** Explosion d'un squig bombe : dégâts de zone aux ennemis (victimes attribuées au squig), puis retour différé. */
  private bombBlast(a: Actor, own: AllyTemplate) {
    const bomb = own.bomb!;
    for (const e of this.enemies) {
      if (e.hp > 0 && Math.hypot(e.pos.x - a.pos.x, e.pos.z - a.pos.z) <= bomb.radius) {
        e.hp -= own.damage;
        this.lastHitBy.set(e.id, a.id);
        this.animOf(e).hit = .25;
      }
    }
    this.effect('explosion', a.pos, .6, bomb.radius);
    this.bombRecharge.set(a.id, bomb.cooldown);
    a.pos = this.slotPosition(this.slotOf.get(a.id) ?? 0);
    this.allyPaths.delete(a.id);
  }

  /** Suiveur dans l'aura de chef du joueur. */
  private inAura(a: Actor) {
    return this.mods.auraRadius > 0 && Math.hypot(a.pos.x - this.player.pos.x, a.pos.z - this.player.pos.z) <= this.mods.auraRadius;
  }

  /** Dégâts subis par un suiveur : armure, et « têtu » (−15 % sous 30 % de PV). */
  private hurtAlly(a: Actor, amount: number) {
    const own = this.allyTemplates.get(a.id);
    if (own?.invulnerable) return;
    let dealt = damage(amount, (own?.armor ?? 0) + (this.inAura(a) ? this.mods.auraArmor : 0));
    if (own?.stubborn && a.hp < own.hp * .3) dealt *= .85;
    a.hp -= dealt;
  }

  /** Pose un objet au sol (ex. équipement rendu par un membre renvoyé quand l'inventaire est plein). */
  dropItem(item: Item, pos: Vec) {
    this.drops.push({ id: this.nextDrop++, pos: { x: pos.x, z: pos.z }, kind: 'item', amount: 1, item, age: 0, keep: true });
  }

  /** Renvoie un suiveur (sans mort ni récompense). */
  removeAlly(id: number) {
    const i = this.allies.findIndex(a => a.id === id);
    if (i < 0) return false;
    this.allies.splice(i, 1);
    this.forgetAlly(id);
    return true;
  }

  private forgetAlly(id: number) {
    this.ecs.destroy(id);
    this.slotOf.delete(id);
    this.allyTemplates.delete(id);
    this.bombRecharge.delete(id);
    this.allyPaths.delete(id);
    this.allyStuck.delete(id);
    this.anim.delete(id);
  }

  /**
   * Déplacement d'un suiveur vers un but : en ligne droite de près, sinon le long d'un chemin recalculé à pas fixe
   * (sans aléa). Bloqué plus d'une seconde : rejoint sa place près du joueur si elle est libre.
   */
  private allyMove(a: Actor, goal: Vec, speed: number, dt: number): Vec {
    let step = goal;
    if (Math.hypot(goal.x - a.pos.x, goal.z - a.pos.z) > 2.5) {
      let p = this.allyPaths.get(a.id);
      if (!p || p.time <= 0) {
        p = { time: .5, points: this.nav.path(a.pos, goal) };
        this.allyPaths.set(a.id, p);
      }
      p.time -= dt;
      while (p.points.length && Math.hypot(p.points[0].x - a.pos.x, p.points[0].z - a.pos.z) < .5) p.points.shift();
      if (p.points.length) step = p.points[0];
    }
    const n = norm({ x: step.x - a.pos.x, z: step.z - a.pos.z });
    const before = { ...a.pos };
    this.moveIndexed(a, { x: n.x * speed, z: n.z * speed }, dt);
    const moved = Math.hypot(a.pos.x - before.x, a.pos.z - before.z);
    // Bloqué loin du but seulement (au contact, un corps-à-corps immobile n'est pas coincé).
    const far = Math.hypot(goal.x - a.pos.x, goal.z - a.pos.z) > 2.5;
    const stuck = far && moved < speed * dt * .2 ? (this.allyStuck.get(a.id) ?? 0) + dt : 0;
    this.allyStuck.set(a.id, stuck);
    if (stuck > 1) {
      const home = this.slotPosition(this.slotOf.get(a.id) ?? 0);
      if (!this.blocked(home, this.config.arena.actorClearance)) a.pos = home;
      this.allyStuck.set(a.id, 0);
      this.allyPaths.delete(a.id);
    }
    return n;
  }

  /** Aucun obstacle entre deux points (ligne de tir). */
  private lineClear(from: Vec, to: Vec) {
    const r = this.obstacleRadius;
    const nearby = this.obstacleIndex.queryBounds(
      Math.min(from.x, to.x) - r, Math.min(from.z, to.z) - r, Math.max(from.x, to.x) + r, Math.max(from.z, to.z) + r,
      this.obstacleCandidates,
    );
    for (const o of nearby) {
      // Le tireur posté dans son propre obstacle (tour de guet) voit par-dessus.
      if (Math.hypot(from.x - o.x, from.z - o.z) < o.r) continue;
      if (segmentCircleTime(from, to, o, o.r) !== null) return false;
    }
    return true;
  }

  /** Place de formation : anneaux successifs (4, puis 8…) autour du joueur. */
  private slotPosition(slot: number): Vec {
    const ring = slot < 4 ? 0 : 1 + Math.floor((slot - 4) / 8);
    const index = ring === 0 ? slot : (slot - 4) % 8;
    const count = ring === 0 ? 4 : 8;
    const angle = (index / count) * Math.PI * 2 + Math.PI / 4 + ring * .3;
    const radius = 1.8 + ring * 1.4;
    return { x: this.player.pos.x + Math.cos(angle) * radius, z: this.player.pos.z + Math.sin(angle) * radius };
  }

  /** IA des suiveurs : défendre le joueur (cible éveillée la plus proche à portée), sinon tenir la formation. */
  private stepAllies(dt: number) {
    const leash = 12;
    for (const a of this.allies) {
      const template = this.templateOf(a);
      const anim = this.animOf(a);
      anim.attack = Math.max(0, anim.attack - dt);
      anim.hit = Math.max(0, anim.hit - dt);
      anim.moving = false;
      a.cooldown -= dt;
      const own = this.allyTemplates.get(a.id);
      if (own?.anchored) {
        // Fixe : le totem ne fait rien ; une tour de guet tire sur l'ennemi éveillé le plus proche, sans bouger.
        if (!own.passive) this.anchoredFire(a, own);
        continue;
      }
      const recharge = this.bombRecharge.get(a.id);
      if (recharge !== undefined) {
        // Squig bombe absent : il revient à sa place près du joueur à la fin du délai.
        if (recharge - dt > 0) {
          this.bombRecharge.set(a.id, recharge - dt);
          a.pos = this.slotPosition(this.slotOf.get(a.id) ?? 0);
          continue;
        }
        this.bombRecharge.delete(a.id);
      }
      const post = own?.post;
      const centre = post ?? this.player.pos;
      let target: Actor | undefined;
      let best = Infinity;
      for (const e of this.enemies) {
        if (own?.passive) break;
        if (e.hp <= 0 || !this.isAwake(e.id)) continue;
        if (Math.hypot(e.pos.x - centre.x, e.pos.z - centre.z) > (post ? 14 : leash)) continue;
        const d = Math.hypot(e.pos.x - a.pos.x, e.pos.z - a.pos.z);
        if (d < best) {
          best = d;
          target = e;
        }
      }
      if (post && !target) {
        // Garde sans ennemi : flâne lentement autour de son poste (le camp vit).
        this.guardTime += dt / Math.max(1, this.allies.length);
        const phase = this.guardTime * .35 + a.id * 1.7;
        const spot = { x: post.x + Math.cos(phase) * 1.6, z: post.z + Math.sin(phase * .8) * 1.2 };
        const dg = Math.hypot(spot.x - a.pos.x, spot.z - a.pos.z);
        if (dg > 6) a.pos = { ...spot };
        else if (dg > .3) {
          anim.facing = this.allyMove(a, spot, template.speed * .35, dt);
          anim.moving = true;
        }
        continue;
      }
      const toPlayer = Math.hypot(this.player.pos.x - a.pos.x, this.player.pos.z - a.pos.z);
      if (post && toPlayer > 0 && Math.hypot(post.x - a.pos.x, post.z - a.pos.z) > 22) {
        // Garde emporté trop loin par la poursuite : revient à son poste.
        a.pos = { ...post };
        continue;
      }
      if (!post && toPlayer > 24) {
        // Coincé ou distancé : rejoint sa place près du joueur si elle est libre.
        const home = this.slotPosition(this.slotOf.get(a.id) ?? 0);
        if (!this.blocked(home, this.config.arena.actorClearance)) a.pos = home;
        continue;
      }
      if (target) {
        const d = { x: target.pos.x - a.pos.x, z: target.pos.z - a.pos.z };
        const n = norm(d);
        anim.facing = n;
        if (own?.bomb) {
          // Squig bombe : fonce sur la cible et explose au contact.
          if (best <= template.range) this.bombBlast(a, own);
          else {
            this.allyMove(a, target.pos, template.speed, dt);
            anim.moving = true;
          }
          continue;
        }
        // Tireur sans ligne de tir (rocher, mur) : se rapproche en contournant au lieu de tirer dans le décor.
        const ranged = template.attack !== 'melee';
        const clear = !ranged || this.lineClear(a.pos, target.pos);
        const reach = Math.max(template.range, template.stopDistance + .6);
        if (!clear || best > (ranged ? template.stopDistance : reach * .8)) {
          // Squig d'attaque : charge (vitesse +50 %) tant qu'il est loin de sa proie.
          const charge = own?.invulnerable && !ranged && best > 3 ? 1.5 : 1;
          this.allyMove(a, target.pos, template.speed * charge, dt);
          anim.moving = true;
        }
        if (clear && best < reach) {
          if (template.attack === 'melee') {
            if (a.cooldown <= 0) {
              target.hp -= template.damage * (this.inAura(a) ? 1 + this.mods.auraDamage : 1);
              this.lastHitBy.set(target.id, a.id);
              a.cooldown = template.cadence;
              anim.attack = .3;
              this.animOf(target).hit = .2;
            }
          } else {
            this.fire(a, n);
          }
        }
        continue;
      }
      const home = this.slotPosition(this.slotOf.get(a.id) ?? 0);
      const dh = Math.hypot(home.x - a.pos.x, home.z - a.pos.z);
      if (dh > .6) {
        // Rattrape le joueur : plus rapide que lui quand il est distancé.
        const speed = Math.max(template.speed, this.templateOf(this.player).speed) * (dh > 3 ? 1.35 : Math.min(1, dh / 2));
        const n = this.allyMove(a, dh > 2.5 ? this.player.pos : home, speed, dt);
        anim.moving = true;
        anim.facing = n;
      }
    }
  }

  private wake(e: Actor, seen?: Vec) {
    if (this.awake.has(e.id)) return;
    this.awake.add(e.id);
    if (seen) this.alert(e, seen);
    const pack = this.packOf.get(e.id);
    if (!pack) return;
    for (const other of this.enemies) {
      if (this.packOf.get(other.id) !== pack || this.awake.has(other.id)) continue;
      this.awake.add(other.id);
      if (seen) this.alert(other, seen);
    }
  }

  private alert(e: Actor, seen: Vec) {
    this.lastSeen.set(e.id, { x: seen.x, z: seen.z });
    this.unseenTime.set(e.id, 0);
  }

  /** L'ennemi voit-il la cible ? Distance, cône de vision (sauf s'il l'entend de tout près), aucun obstacle entre eux. */
  private sees(e: Actor, target: Vec, dist: number, range: number, cone: boolean) {
    const v = this.config.vision!;
    if (target === this.player.pos) range *= 1 - this.mods.stealth;
    if (dist > range) return false;
    if (cone && dist > v.hearing) {
      const f = this.animOf(e).facing;
      const fl = Math.hypot(f.x, f.z) || 1;
      const cos = ((target.x - e.pos.x) * f.x + (target.z - e.pos.z) * f.z) / (fl * (dist || 1));
      if (cos < Math.cos((v.fov / 2) * Math.PI / 180)) return false;
    }
    return this.lineClear(e.pos, target);
  }

  steer(e: Actor, dt: number, goal: Vec = this.player.pos): Vec {
    let p = this.paths.get(e.id);
    if (!p || p.time <= 0) {
      p = { time: .6 + this.random() * .4, points: this.nav.path(e.pos, goal) };
      this.paths.set(e.id, p);
    }
    p.time -= dt;
    while (p.points.length && Math.hypot(p.points[0].x - e.pos.x, p.points[0].z - e.pos.z) < .35) {
      p.points.shift();
    }
    const target = p.points[0] ?? goal;
    return norm({ x: target.x - e.pos.x, z: target.z - e.pos.z });
  }

  move(a: Actor, v: Vec, dt: number) {
    this.indexObstacles();
    this.moveIndexed(a, v, dt);
  }

  private moveIndexed(a: Actor, v: Vec, dt: number) {
    const { limit, actorClearance, bounds } = this.config.arena;
    for (const k of ['x', 'z'] as const) {
      const lo = bounds ? (k === 'x' ? bounds.minX : bounds.minZ) : -limit;
      const hi = bounds ? (k === 'x' ? bounds.maxX : bounds.maxZ) : limit;
      const p = { ...a.pos, [k]: Math.max(lo, Math.min(hi, a.pos[k] + v[k] * dt)) };
      if (!this.blocked(p, actorClearance)) {
        a.pos = p;
      }
    }
  }

  fire(a: Actor, d: Vec) {
    if (a.cooldown > 0) {
      return;
    }
    const template = this.templateOf(a);
    a.cooldown = a === this.player ? template.cadence / (this.mods.rateMul * (1 + Math.max(0, this.inventory.stats().rate) / 100)) : template.cadence;
    if (a === this.player) this.events.emit({ type: 'shot' });
    const { speed, life } = this.config.projectile;
    // Tour de guet : le tir part hors de son propre obstacle.
    const offset = this.allyTemplates.size && this.allyTemplates.get(a.id)?.anchored ? 1.4 : this.config.projectile.offset;
    const shot: Shot = {
      pos: { x: a.pos.x + d.x * offset, z: a.pos.z + d.z * offset },
      vel: { x: d.x * speed, z: d.z * speed },
      life,
      faction: a.faction,
    };
    if (a.type) shot.damage = template.damage * (this.damageScale.get(a.id) ?? 1);
    if (a.faction === this.config.playerFaction && a !== this.player) {
      shot.owner = a.id;
      if (shot.damage !== undefined && this.inAura(a)) shot.damage *= 1 + this.mods.auraDamage;
    }
    this.shots.push(shot);
    const anim = this.animOf(a);
    anim.attack = .2;
    anim.facing = { x: d.x, z: d.z };
  }

  step(dt: number, m: Vec, aim: Vec, shoot: boolean) {
    if (this.player.hp <= 0) {
      return;
    }

    this.indexObstacles();
    const { factions, playerFaction, projectile: { targetRadius } } = this.config;
    const playerTemplate = factions[playerFaction];
    const skills = this.config.skills;
    if (skills) {
      for (const k of SKILLS) this.cooldowns[k] -= dt;
      this.applySkills(m, aim);
      this.waaaghTime = Math.max(0, this.waaaghTime - dt);
    }
    this.player.cooldown -= dt;
    const playerAnim = this.animOf(this.player);
    playerAnim.attack = Math.max(0, playerAnim.attack - dt);
    playerAnim.hit = Math.max(0, playerAnim.hit - dt);
    const hpBefore = this.player.hp;
    if (this.dashTime > 0 && skills) {
      const travel = Math.min(dt, this.dashTime);
      this.dashTime -= travel;
      this.moveIndexed(this.player, { x: this.dashDir.x * skills.dash.speed, z: this.dashDir.z * skills.dash.speed }, travel);
      playerAnim.moving = true;
    } else {
      const speedMul = this.waaaghTime > 0 ? skills?.waaagh.speedMul ?? 1 : 1;
      const gearSpeed = (1 + Math.max(0, this.inventory.stats().speed - GEAR.baseSpeed) / 100) * (1 + (trophyPercents(Object.values(this.inventory.equipped)).speed ?? 0) / 100);
      const speed = playerTemplate.speed * this.mods.speedMul * speedMul * gearSpeed;
      this.moveIndexed(this.player, { x: m.x * speed, z: m.z * speed }, dt);
      playerAnim.moving = Math.hypot(m.x, m.z) > .1;
      if (playerAnim.moving) playerAnim.facing = norm(m);
    }
    if (this.meleeMode) this.meleeStep(aim, shoot);
    else if (shoot && Math.hypot(aim.x, aim.z) > .1) {
      this.fire(this.player, norm(aim));
    }
    if (this.allies.length) this.stepAllies(dt);

    for (const e of this.enemies) {
      const template = this.templateOf(e);
      const anim = this.animOf(e);
      anim.attack = Math.max(0, anim.attack - dt);
      anim.hit = Math.max(0, anim.hit - dt);
      anim.moving = false;
      e.cooldown -= dt;
      const toPlayer = Math.hypot(this.player.pos.x - e.pos.x, this.player.pos.z - e.pos.z);
      // Cible : le joueur, ou un suiveur nettement plus proche que lui.
      let foe: Actor = this.player;
      let dist = toPlayer;
      for (const a of this.allies) {
        if (!this.targetable(a)) continue;
        const da = Math.hypot(a.pos.x - e.pos.x, a.pos.z - e.pos.z);
        if (da + 1.5 < dist) {
          dist = da;
          foe = a;
        }
      }
      const n = norm({ x: foe.pos.x - e.pos.x, z: foe.pos.z - e.pos.z });
      const vision = this.config.vision;
      const aggro = this.config.aggroRadius;
      let visible = true;
      if (vision && aggro !== undefined) {
        const hurt = e.hp < (this.sleepHp.get(e.id) ?? this.maxHp.get(e.id) ?? template.hp);
        if (!this.awake.has(e.id)) {
          // Endormi : ne s'éveille qu'en voyant le joueur ou le suiveur le plus proche, ou blessé (il entend le tireur).
          const spotted = this.sees(e, foe.pos, dist, aggro, true) ? foe.pos
            : foe !== this.player && this.sees(e, this.player.pos, toPlayer, aggro, true) ? this.player.pos : undefined;
          if (spotted) this.wake(e, spotted);
          else if (hurt) this.wake(e, this.player.pos);
          else continue;
        }
        visible = this.sees(e, foe.pos, dist, vision.pursuit, false);
        if (visible) this.alert(e, foe.pos);
        else {
          const lost = (this.unseenTime.get(e.id) ?? 0) + dt;
          this.unseenTime.set(e.id, lost);
          const last = this.lastSeen.get(e.id);
          const toLast = last ? Math.hypot(last.x - e.pos.x, last.z - e.pos.z) : 0;
          if (lost > vision.forget || !last) {
            // Cible perdue : se rendort sur place (réveillable à nouveau par la vue ou une blessure).
            this.awake.delete(e.id);
            this.sleepHp.set(e.id, e.hp);
            this.lastSeen.delete(e.id);
            this.paths.delete(e.id);
            continue;
          }
          if (toLast > .8) {
            const v = this.steer(e, dt, last);
            this.moveIndexed(e, { x: v.x * template.speed * (this.speedScale.get(e.id) ?? 1), z: v.z * template.speed * (this.speedScale.get(e.id) ?? 1) }, dt);
            anim.moving = true;
            anim.facing = { x: v.x, z: v.z };
          }
          continue;
        }
      } else if (aggro !== undefined && !this.awake.has(e.id)) {
        // Endormi : s'éveille si le joueur (ou un suiveur) approche ou s'il a été blessé ; sinon ne fait rien.
        if (dist <= aggro || e.hp < (this.maxHp.get(e.id) ?? this.templateOf(e).hp)) this.wake(e);
        else continue;
      }
      if (dist > template.stopDistance) {
        const v = this.steer(e, dt, foe.pos);
        this.moveIndexed(e, { x: v.x * template.speed * (this.speedScale.get(e.id) ?? 1), z: v.z * template.speed * (this.speedScale.get(e.id) ?? 1) }, dt);
        anim.moving = true;
        anim.facing = { x: v.x, z: v.z };
      }
      if (dist < template.range) {
        if (template.attack === 'melee') {
          if (e.cooldown <= 0) {
            const dealt = template.damage * (this.damageScale.get(e.id) ?? 1);
            if (foe !== this.player) {
              this.hurtAlly(foe, dealt);
              this.animOf(foe).hit = .2;
            } else if (this.dashTime <= 0) {
              const taken = damage(dealt, this.playerArmor());
              this.player.hp -= taken;
              this.events.emit({ type: 'hurt', amount: taken });
            }
            e.cooldown = template.cadence;
            anim.attack = .3;
            anim.facing = n;
          }
        } else {
          this.fire(e, n);
        }
      }
    }

    let enemiesIndexed = false;
    for (const s of this.shots) {
      if (s.life <= 0) {
        continue;
      }
      const old = { ...s.pos };
      const travel = Math.min(dt, s.life);
      s.life -= travel;
      s.pos.x += s.vel.x * travel;
      s.pos.z += s.vel.z * travel;

      const minX = Math.min(old.x, s.pos.x);
      const minZ = Math.min(old.z, s.pos.z);
      const maxX = Math.max(old.x, s.pos.x);
      const maxZ = Math.max(old.z, s.pos.z);
      const r = this.obstacleRadius;
      const obstacles = this.obstacleIndex.queryBounds(
        minX - r, minZ - r, maxX + r, maxZ + r, this.obstacleCandidates,
      );
      let first = Infinity;
      for (const o of obstacles) {
        const t = segmentCircleTime(old, s.pos, o, o.r);
        if (t !== null && t < first) {
          first = t;
        }
      }

      let hit: Actor | undefined;
      if (s.faction === playerFaction) {
        if (!enemiesIndexed) {
          this.indexEnemies();
          enemiesIndexed = true;
        }
        const candidates = this.enemyIndex.queryBounds(
          minX - targetRadius, minZ - targetRadius,
          maxX + targetRadius, maxZ + targetRadius, this.enemyCandidates,
        );
        let firstOrder = Infinity;
        for (const { actor, order } of candidates) {
          const t = actor.hp > 0 ? segmentCircleTime(old, s.pos, actor.pos, targetRadius) : null;
          // L'ordre du tableau est celui des identifiants en jeu normal.
          if (t !== null && (t < first || (hit && t === first && order < firstOrder))) {
            first = t;
            firstOrder = order;
            hit = actor;
          }
        }
      } else if (this.player.hp > 0) {
        const t = segmentCircleTime(old, s.pos, this.player.pos, targetRadius);
        if (t !== null && t < first) {
          first = t;
          hit = this.player;
        }
        for (const a of this.allies) {
          const ta = a.hp > 0 && this.targetable(a) ? segmentCircleTime(old, s.pos, a.pos, targetRadius) : null;
          if (ta !== null && ta < first) {
            first = ta;
            hit = a;
          }
        }
      }

      if (first < Infinity) {
        if (hit) {
          const stats = this.inventory.stats(playerTemplate.damage);
          if (s.faction === playerFaction) {
            // Tir d'un suiveur : ses propres dégâts ; tir du joueur : son arme.
            hit.hp -= s.damage !== undefined ? s.damage : this.playerHit((skills ? stats.damage * this.damageMul() : stats.damage) * this.mods.damageMul, hit);
            if (s.owner !== undefined) this.lastHitBy.set(hit.id, s.owner);
            else if (this.lastHitBy.size) this.lastHitBy.delete(hit.id);
          } else if (hit !== this.player) {
            this.hurtAlly(hit, s.damage ?? factions[s.faction].damage);
          } else if (!(skills && this.dashTime > 0)) {
            const taken = damage(s.damage ?? factions[s.faction].damage, stats.armor + this.mods.armor);
            hit.hp -= taken;
            this.events.emit({ type: 'hurt', amount: taken });
          }
          this.animOf(hit).hit = .2;
        }
        s.life = 0;
      }
    }

    this.shots = this.shots.filter(s => s.life > 0);

    if (skills && this.grenades.length) {
      this.grenades = this.grenades.filter(g => {
        const travel = Math.min(dt, g.fuse);
        g.fuse -= travel;
        const next = { x: g.pos.x + g.vel.x * travel, z: g.pos.z + g.vel.z * travel };
        if (!this.blocked(next, .2)) g.pos = next;
        if (g.fuse <= 0) {
          this.explode(g);
          return false;
        }
        return true;
      });
    }

    // Élites « Régénérant » : récupèrent une part de leurs PV par seconde (tant qu'elles vivent).
    if (this.eliteOf.size) {
      for (const e of this.enemies) {
        if (e.hp > 0 && this.eliteOf.get(e.id) === 'regenerant') {
          const max = this.maxHp.get(e.id) ?? this.templateOf(e).hp;
          e.hp = Math.min(max, e.hp + max * ELITE_RULES.regen * dt);
        }
      }
    }
    const rewards = this.config.rewards;
    for (const e of this.enemies) {
      if (e.hp <= 0) {
        const baseXp = (e.type && this.config.enemyTypes?.[e.type]?.xp) || rewards.xp;
        const gained = this.rewardDepth > 1 ? Math.round(baseXp * this.depthRewardMul()) : baseXp;
        this.xp += gained;
        if (this.config.drops) this.dropLoot(e);
        else this.inventory.add(rewards.rollLoot(this.lootSeed++, this.lootLevel(), this.lootLuck()));
        const affix = this.eliteOf.get(e.id);
        if (affix) {
          // Élite : un objet de plus (chance accrue) ; « Explosif » saute à sa mort.
          if (this.config.drops) this.drops.push({ id: this.nextDrop++, pos: { x: e.pos.x, z: e.pos.z }, kind: 'item', amount: 1, item: rewards.rollLoot(this.lootSeed++, this.lootLevel(), this.lootLuck() + ELITE_RULES.lootLuck), age: 0 });
          // Élite : un trophée taillé (parfait en profondeur 4 et plus).
          if (this.config.drops) this.drops.push({ id: this.nextDrop++, pos: { x: e.pos.x + .6, z: e.pos.z }, kind: 'trophy', amount: 1, trophy: { id: TROPHY_IDS[(e.id * 7 + this.lootSeed) % TROPHY_IDS.length], tier: this.rewardDepth >= 4 ? 3 : 2 }, age: 0 });
          if (affix === 'explosif') {
            this.effect('explosion', e.pos, .6, ELITE_RULES.blastRadius);
            if (Math.hypot(this.player.pos.x - e.pos.x, this.player.pos.z - e.pos.z) <= ELITE_RULES.blastRadius && !(skills && this.dashTime > 0)) {
              const taken = damage(ELITE_RULES.blastDamage * (this.damageScale.get(e.id) ?? 1), this.playerArmor());
              this.player.hp -= taken;
              this.events.emit({ type: 'hurt', amount: taken });
            }
          }
          this.eliteOf.delete(e.id);
          this.speedScale.delete(e.id);
        }
        if (skills && this.waaaghTime <= 0) this.waaagh = Math.min(skills.waaagh.max, this.waaagh + skills.waaagh.perKill * this.mods.waaaghGainMul);
        this.ecs.destroy(e.id);
        this.paths.delete(e.id);
        this.anim.delete(e.id);
        this.damageScale.delete(e.id);
        this.awake.delete(e.id);
        this.maxHp.delete(e.id);
        this.lastSeen.delete(e.id);
        this.unseenTime.delete(e.id);
        this.sleepHp.delete(e.id);
        const by = this.lastHitBy.get(e.id);
        this.lastHitBy.delete(e.id);
        this.events.emit({ type: 'death', id: e.id, faction: e.faction, enemyType: e.type, xp: gained, by });
      }
    }
    this.collectDrops(dt);
    if (this.effects.length) {
      this.effects = this.effects.filter(fx => (fx.time += dt) < fx.duration);
    }
    if (this.player.hp < hpBefore) playerAnim.hit = .25;

    if (this.allies.length) {
      for (const a of this.allies) {
        if (a.hp <= 0) {
          this.forgetAlly(a.id);
          this.events.emit({ type: 'allyDeath', id: a.id, allyType: a.type ?? '' });
        }
      }
      this.allies = this.allies.filter(a => a.hp > 0);
    }
    const before = this.enemies.length;
    this.enemies = this.enemies.filter(e => e.hp > 0);
    this.kills += before - this.enemies.length;

    this.spawnTimer += dt;
    const spawn = this.config.spawn;
    if (this.spawnTimer > spawn.interval && this.enemies.length < spawn.max) {
      this.spawnIndexed();
      this.spawnTimer = 0;
    }
  }
}
