/* MSCM
@id     patator.ui.son
@do     jouer_effets_et_musique
@role   audio
@layer  ui
@human  Sons (GDD §11) : fichiers du designer si présents, sinon petit son synthétisé ; musiques originales MUS-01/02 jouées par un séquenceur WebAudio (donnees/musique.ts) ; volumes effets et musique séparés (T237). Rien avant la première interaction.
*/
import { evenements, MUSIQUES, type MusiqueId } from '../donnees/musique';
import { url } from './ressources';

export type Sfx = 'clic' | 'achat' | 'gaston' | 'succes' | 'placer' | 'coup' | 'mort' | 'boss' | 'jingle'
  | 'defi' | 'victoire' | 'echec' | 'caisse' | 'carillon' | 'maitrise';
type Motif = 'defi' | 'victoire' | 'echec' | 'caisse' | 'carillon' | 'maitrise';
/** T274 sons des nouveautés : motifs de notes synthétisées (Hz, durée s, onde), joués l'un après l'autre ; aucun fichier */
const MOTIFS: Record<Motif, [number, number, OscillatorType][]> = {
  defi: [[392, 0.09, 'square'], [523, 0.09, 'square'], [784, 0.16, 'square']],
  victoire: [[523, 0.1, 'triangle'], [659, 0.1, 'triangle'], [784, 0.1, 'triangle'], [1047, 0.3, 'triangle']],
  echec: [[392, 0.16, 'sawtooth'], [330, 0.16, 'sawtooth'], [262, 0.32, 'sawtooth']],
  caisse: [[1568, 0.07, 'sine'], [2093, 0.18, 'sine']],
  carillon: [[880, 0.14, 'triangle'], [1175, 0.14, 'triangle'], [1319, 0.3, 'triangle']],
  maitrise: [[392, 0.12, 'sine'], [523, 0.12, 'sine'], [784, 0.12, 'sine'], [1047, 0.12, 'sine'], [1568, 0.3, 'sine']],
};
const SYNTH: Record<Exclude<Sfx, Motif>, [number, number, number, OscillatorType]> = {
  clic: [520, 260, 0.08, 'triangle'],
  achat: [660, 1320, 0.25, 'sine'],
  gaston: [200, 600, 0.35, 'sine'],
  succes: [523, 1047, 0.5, 'square'],
  // SFX-05..08 défense de nuit
  placer: [330, 660, 0.12, 'square'],
  coup: [900, 500, 0.04, 'triangle'],
  mort: [400, 90, 0.15, 'sawtooth'],
  boss: [110, 55, 0.9, 'sawtooth'],
  // jingle du Mildiou-roi (GDD §22.4) : arpège mineur descendant, voir JINGLE
  jingle: [440, 440, 0.2, 'square'],
};
/** notes (Hz) du jingle d'entrée du boss, 0,18 s chacune */
const JINGLE = [659, 523, 440, 330, 262];

let ctx: AudioContext | null = null;
let busEffets: GainNode | null = null;
let busMusique: GainNode | null = null;
const tampons = new Map<string, AudioBuffer | null>();

/** volumes 0..1 (réglages) ; son/musique = interrupteurs */
export const reglagesSon = { son: true, musique: true, volSon: 0.8, volMusique: 0.5 };
/** musique voulue par l'écran courant */
let morceau: MusiqueId = 'potager';

async function tampon(chemin: string): Promise<AudioBuffer | null> {
  if (tampons.has(chemin)) return tampons.get(chemin)!;
  tampons.set(chemin, null);
  const u = url(chemin);
  if (!u || !ctx) return null;
  try {
    const b = await ctx.decodeAudioData(await (await fetch(u)).arrayBuffer());
    tampons.set(chemin, b);
    return b;
  } catch {
    return null;
  }
}

/** À appeler sur la première interaction (politique d'autoplay). */
export function debloquerAudio(): void {
  if (ctx) return;
  const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!C) return;
  ctx = new C();
  busEffets = ctx.createGain();
  busEffets.connect(ctx.destination);
  busMusique = ctx.createGain();
  busMusique.connect(ctx.destination);
  majVolumes();
  for (const s of Object.keys(SYNTH)) void tampon(`audio/${s}.ogg`);
  majMusique();
}

/** applique les volumes des réglages (doux, sans clic) */
export function majVolumes(): void {
  if (!ctx || !busEffets || !busMusique) return;
  const t = ctx.currentTime;
  busEffets.gain.setTargetAtTime(reglagesSon.volSon, t, 0.05);
  busMusique.gain.setTargetAtTime(reglagesSon.musique ? reglagesSon.volMusique * 0.8 : 0, t, 0.1);
}

export function jouer(s: Sfx): void {
  if (!ctx || !busEffets || !reglagesSon.son) return;
  const b = tampons.get(`audio/${s}.ogg`);
  if (b) {
    const src = ctx.createBufferSource();
    src.buffer = b;
    const g = ctx.createGain();
    g.gain.value = 0.6;
    src.connect(g).connect(busEffets);
    src.start();
    return;
  }
  if (s in MOTIFS) {
    let t = ctx.currentTime;
    for (const [f, d, o] of MOTIFS[s as Motif]) { note(f, f, d, o, t, 0.1, busEffets); t += d * 0.9; }
    return;
  }
  if (s === 'jingle') {
    JINGLE.forEach((f, i) => note(f, f, 0.18, 'square', ctx!.currentTime + i * 0.18, 0.12, busEffets!));
    return;
  }
  const [f0, f1, d, type] = SYNTH[s as Exclude<Sfx, Motif>];
  note(f0, f1, d, type, ctx.currentTime, 0.12, busEffets);
}

function note(f0: number, f1: number, d: number, type: OscillatorType, t: number, vol: number, sortie: AudioNode): void {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, d / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(sortie);
  o.start(t);
  o.stop(t + d + 0.02);
}

/* ---------- séquenceur des musiques (MUS-01 potager, MUS-02 nuit) ---------- */
let minuterie = 0;
let joue: MusiqueId | null = null;
let debutBoucle = 0;
let prochain = 0; // index du prochain événement à programmer
const AVANCE_S = 0.4;

function programmer(): void {
  if (!ctx || !busMusique || !joue) return;
  const m = MUSIQUES[joue];
  const ev = evenements(m);
  const duree = (m.mesures * 4 * 60) / m.tempo;
  const limite = ctx.currentTime + AVANCE_S;
  for (;;) {
    if (prochain >= ev.length) { prochain = 0; debutBoucle += duree; }
    const e = ev[prochain];
    const t = debutBoucle + e.t;
    if (t > limite) break;
    if (t >= ctx.currentTime - 0.05) note(e.f, e.f, e.d * 0.92, e.onde, Math.max(t, ctx.currentTime), e.volume, busMusique);
    prochain++;
  }
}

/** choisit la musique de l'écran (potager le jour, nuit pendant la défense) */
export function choisirMusique(id: MusiqueId): void {
  if (morceau === id) return; // T274 : appelée à chaque image pendant les défis
  morceau = id;
  majMusique();
}

export function majMusique(): void {
  majVolumes();
  if (!ctx) return;
  if (!reglagesSon.musique) {
    clearInterval(minuterie);
    joue = null;
    return;
  }
  if (joue === morceau) return;
  // le fichier du designer, s'il existe un jour, n'est plus nécessaire : la musique originale est synthétisée
  joue = morceau;
  debutBoucle = ctx.currentTime + 0.1;
  prochain = 0;
  clearInterval(minuterie);
  minuterie = window.setInterval(programmer, 100);
  programmer();
}
