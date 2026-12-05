# Modules génériques du moteur MGE (src/engine)

Modules **purs** (aucun DOM, aucun rendu, aucune dépendance), en TypeScript, testés par `tests/moteur.cjs` (`npm test`).
Ils ne dépendent que d'eux-mêmes (et de `world.ts` pour `rng`, de `time.ts` pour `damp`) : on peut copier
`src/engine/` dans un autre projet tel quel. Unités libres (cases, mètres, pixels) tant qu'elles sont cohérentes.

| Module | Rôle |
|---|---|
| `grid.ts` | Grille à coûts, A*, ligne de vue, lissage, **champ de flux** |
| `waves.ts` | **Vagues** : budget + courbe de difficulté, déblocages, boss, directeur à événements |
| `towers.ts` | **Tours** : ciblage, cadence, projectiles, visée anticipée, éclaboussure, ralentissement, améliorations |
| `growth.ts` | **Minuteurs de croissance** à stades, hors ligne, accélérations, flétrissement, repousse |
| `time.ts` | Easing, tweens, minuteurs de jeu (pause, ralenti), amortissement |
| `fsm.ts` | Machine à états, arbre de comportement |
| `camera.ts` | Caméra 2D : suivi, zone morte, bornes, zoom, secousses, écran ↔ monde |
| `steering.ts` | Pilotage (Reynolds), collisions 2D |
| `proc.ts` | Aléatoire à graine, tables pondérées, Perlin / fBm, Poisson |
| `input.ts` | Entrées par actions (tampon, axes, réaffectation), réservoir d'objets |

Déjà présents avant : `runtime.ts` (boucle fixe `FixedLoop`, `Animation`, `SaveStore` versionné), `spatial.ts`
(`SpatialHash`, `ChunkWorld`), `ecs.ts` (`ECS`, `Events`), `world.ts` (`rng`, navigation par obstacles), `rpg.ts`.

---

## grid.ts — grille, chemins, champ de flux

```ts
import { Grid, findPath, smoothPath, lineOfSight, FlowField } from './engine/grid';

const g = Grid.fromRows([
  '..........',
  '.####..9..',   // # = mur, 1–9 = coût (9 = boue), . = 1
  '..........',
]);
g.block(5, 2);                         // poser une tour
const path = findPath(g, { x: 0, y: 0 }, { x: 9, y: 2 });   // Cell[] | null (8 voisins, jamais à travers un coin)
const short = smoothPath(g, path!);     // points tournants seulement
lineOfSight(g, a, b);                   // tir des tours, IA

// Des centaines d'ennemis vers la base : un seul calcul.
const field = new FlowField(g, [{ x: 9, y: 1 }]);           // une ou plusieurs cibles
const dir = field.sample(enemy.x, enemy.y);                  // direction lissée (cases fractionnaires)
enemy.x += dir.x * speed * dt; enemy.y += dir.y * speed * dt;
field.distanceAt(x, y);                 // Infinity = inatteignable → refuser une tour qui bloquerait tout
field.trace({ x: 0, y: 0 });            // aperçu du parcours
```

Tower defense : avant de poser une tour, `const test = g.clone(); test.block(x, y);` puis
`new FlowField(test, base).distanceAt(spawn.x, spawn.y) !== Infinity`.

## waves.ts — vagues

```ts
import { WaveDirector, planWave } from './engine/waves';

const director = new WaveDirector({
  enemies: [
    { type: 'grot', cost: 1, weight: 3 },
    { type: 'boy', cost: 3, minWave: 2 },
    { type: 'nob', cost: 8, minWave: 4, weight: .5 },
  ],
  baseBudget: 10, growth: 1.15,        // ou curve: n => 10 + n * n
  interval: .8, intervalDecay: .03, minInterval: .25,
  rest: 8, boss: { type: 'warboss', every: 5 }, count: 20, seed: 42, lanes: 3,
}, e => { if (e.type === 'waveStart') ui.banner(`Vague ${e.wave.index}`); });

director.start();
// Chaque image :
for (const e of director.update(dt, enemies.length)) if (e.type === 'spawn') spawnEnemy(e.spawn.type, e.spawn.lane, e.spawn.hpScale, e.spawn.boss);
director.skipRest();                    // bouton « vague suivante »
```

Événements : `waveStart`, `spawn`, `waveCleared`, `allCleared`. `planWave(cfg, n)` est pur et déterministe (aperçu).

## towers.ts — tours

```ts
import { Tower, ProjectileSystem, SlowEffects, type Shot } from './engine/towers';

const def = { id: 'shoota', levels: [
  { range: 4, rate: 2, damage: 10, projectileSpeed: 14, cost: 50 },
  { range: 5, rate: 3, damage: 16, projectileSpeed: 16, splash: 1.2, cost: 60 },
  { range: 5.5, rate: 3, damage: 22, projectileSpeed: 0, slow: { factor: .6, duration: 1.5 }, cost: 90 },  // 0 = instantané
] };
const tower = new Tower(def, x, y);
tower.mode = 'strongest';               // 'first' | 'last' | 'nearest' | 'strongest' | 'weakest'
const shots: Shot[] = [];
const projectiles = new ProjectileSystem();
const slows = new SlowEffects();

// Cibles : { id, x, y, vx, vy, hp, progress } — progress = distance parcourue (pour « premier » / « dernier »).
tower.update(dt, targets, shots, { canSee: t => lineOfSight(g, tower, t) });
projectiles.add(shots.splice(0));
for (const hit of projectiles.update(dt, targets))
  for (const id of hit.victims) { damage(id, hit.damage); if (hit.slow) slows.apply(id, hit.slow); }
slows.update(dt);                       // vitesse d'un ennemi × slows.factor(id)
tower.upgrade(gold);                    // renvoie le prix payé (0 si impossible) ; tower.sellValue()
```

La visée anticipée (`leadTarget`) est automatique : les balles vont où la cible sera. `tower.angle` oriente la tourelle.

## growth.ts — cultures et minuteurs longs (hors ligne)

```ts
import * as G from './engine/growth';

const carrot = { id: 'carotte', stages: [3600, 3600, 7200], witherAfter: 86400, yield: 3, regrowTo: 1 };
let plot = G.plant(carrot, Date.now());              // objet JSON, à sauvegarder tel quel
G.boost(plot, Date.now(), 1800, 2);                  // arrosé : ×2 pendant 30 min (les bonus ne se cumulent pas)
const s = G.stateAt(plot, carrot, Date.now(), { maxOffline: 3 * 86400 });
// s.stage, s.stageProgress, s.progress, s.ripe, s.withered, s.remaining (s réelles), s.grown
const { amount, plot: next } = G.harvest(plot, carrot, Date.now());   // next : repousse ou null
G.touch(plot, Date.now());                           // à chaque sauvegarde : une horloge reculée ne fait pas régresser
```

Aucune boucle à faire tourner : tout se calcule depuis les horodatages, donc la croissance continue jeu fermé.

## time.ts — easing, tweens, minuteurs

```ts
import { Tweener, Scheduler, EASE, damp } from './engine/time';
const tweens = new Tweener();
tweens.to(button, { scale: 1.2 }, .15, { ease: 'outBack', yoyo: true, repeat: 1 }).then(() => …);
const clock = new Scheduler();
clock.after(2, () => …); const id = clock.every(.5, () => …, 10); clock.cancel(id);
clock.timeScale = .3;                   // ralenti d'impact ; clock.paused = true
camera.zoom = damp(camera.zoom, target, 8, dt);   // rapprochement indépendant de la cadence
// tweens.update(dt) et clock.update(dt) dans la boucle de jeu.
```

17 courbes : linear, in/out/inOut Quad, Cubic, outQuart, Sine, outExpo, in/outBack, outElastic, in/outBounce.

## fsm.ts — états et IA

```ts
import { StateMachine, selector, sequence, condition, action, wait } from './engine/fsm';
const ai = new StateMachine({ patrol: {…}, chase: { enter, update, exit }, flee: {…} }, 'patrol', ctx)
  .when('patrol', 'chase', c => c.seesPlayer)
  .when('*', 'flee', c => c.hp < 10)
  .when('chase', 'patrol', (c, timeInState) => !c.seesPlayer && timeInState > 3);
ai.update(dt); ai.back(); ai.is('chase');

const brain = selector(
  sequence(condition(c => c.inRange), action(c => c.attack())),       // renvoie 'success' | 'failure' | 'running'
  sequence(action(c => c.moveCloser()), wait(.3)),
);
brain.tick(ctx, dt);
```

## camera.ts

```ts
const cam = new Camera2D(canvas.width, canvas.height);
cam.follow(player, true); cam.bounds = { x: 0, y: 0, w: mapW, h: mapH };
cam.deadZone = { w: 40, h: 30 }; cam.lookAhead = .25; cam.zoomTo(1.5);
cam.addTrauma(.4);                      // explosion ; la secousse retombe seule
cam.update(dt);
ctx.setTransform(...cam.transform());   // puis dessiner le monde
const world = cam.screenToWorld(mouse.x, mouse.y);   // exact même pendant une secousse
const view = cam.visible(64);           // ne dessiner que ce qui est dedans
```

## steering.ts — pilotage et collisions

```ts
const f = combine(unit,
  [arrive(unit, goal, 2), 1],
  [separation(unit, neighbours, 1.2), 1.5],
  [avoid(unit, rocks), 2]);
integrate(unit, f, dt);                 // unit : { pos, vel, maxSpeed, maxForce, radius?, response? }
circleCircle(a, b); circleAabb(c, box); aabbAabb(a, b);   // vecteur pour sortir, ou null
segmentCircle(p0, p1, c);               // instant d'impact 0→1 (balles rapides)
pointInPolygon(p, poly);
```

Aussi : `seek`, `flee` (rayon de panique), `pursue`, `wander`, `cohesion`, `alignment` (nuées, troupeaux).
`response` (défaut 0,25 s) règle la nervosité ; `SpatialHash` (`spatial.ts`) sert à trouver les voisins.

## proc.ts — procédural à graine

```ts
const rnd = new Random(seed);           // next, range, int, chance, pick, shuffle, gaussian, fork(sel)
const loot = new WeightedTable([['commun', 70], ['rare', 25], ['légendaire', 5]]);
loot.pick(rnd); loot.odds();
const noise = new Perlin(seed); const h = noise.fbm(x * .05, y * .05, 5);   // ≈ −1..1
const trees = poissonDisk(200, 200, 3, rnd, (x, y) => noise.fbm(x * .02, y * .02) > 0);
```

## input.ts — actions

```ts
const input = new ActionMap({ jump: ['Space', 'Pad0:A'], fire: ['Mouse0', 'Pad0:RT'], left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'] });
addEventListener('keydown', e => input.feed(e.code, true)); addEventListener('keyup', e => input.feed(e.code, false));
addEventListener('blur', () => input.releaseAll());
// Chaque image :
input.update(dt);
if (onGround && input.buffered('jump')) { jump(); input.consume('jump'); }
const move = input.vector('left', 'right', 'up', 'down');
input.rebind('fire', 'KeyJ'); save(input.save());
const stick = deadzone(pad.axes[0], pad.axes[1]);
const bullets = new Pool(() => ({ x: 0, y: 0 }), b => { b.x = b.y = 0; }, 256);
```
