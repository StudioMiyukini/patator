/* MSCM
@id     patator.donnees.musique
@do     decrire_les_musiques_originales_du_jeu
@role   donnees
@layer  donnees
@human  MUS-01 « Thème du potager » et MUS-02 « Nuit de la vermine » (GDD §22.5) : compositions originales du lead, écrites note à note, jouées en synthèse WebAudio (ui/son.ts). Aucun fichier audio, aucune reprise.
*/
export type Note = [nom: string, battues: number]; // nom '-' = silence
export interface Voie { nom: string; onde: OscillatorType; volume: number; notes: Note[] }
export interface Musique { tempo: number; mesures: number; voies: Voie[] }

const NOMS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** fréquence (Hz) d'une note « C4 », « F#3 », « Bb2 » (La4 = 440 Hz, tempérament égal) */
export function frequence(n: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(n);
  if (!m) return 0;
  const demi = NOMS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (Number(m[3]) + 1);
  return 440 * 2 ** ((demi - 69) / 12);
}

/** répète une phrase k fois */
const x = (k: number, phrase: Note[]): Note[] => Array.from({ length: k }, () => phrase).flat();

/** MUS-01 : sol majeur sautillant, 16 mesures à 112 bpm (≈ 34 s) */
const POTAGER: Musique = {
  tempo: 112, mesures: 16,
  voies: [
    {
      nom: 'melodie', onde: 'square', volume: 0.05,
      notes: [
        ['G4', 1], ['B4', 1], ['D5', 1], ['B4', 1], ['C5', 1], ['A4', 1], ['G4', 2],
        ['E4', 1], ['G4', 1], ['A4', 1], ['B4', 0.5], ['A4', 0.5], ['G4', 3], ['-', 1],
        ['G4', 1], ['B4', 1], ['D5', 1], ['E5', 1], ['D5', 1], ['B4', 1], ['C5', 2],
        ['A4', 1], ['B4', 1], ['C5', 1], ['A4', 1], ['G4', 3], ['-', 1],
        ['D5', 1.5], ['E5', 0.5], ['D5', 1], ['B4', 1], ['C5', 1.5], ['D5', 0.5], ['C5', 1], ['A4', 1],
        ['B4', 1], ['G4', 1], ['A4', 1], ['F#4', 1], ['G4', 2], ['D4', 2],
        ['E4', 1], ['F#4', 1], ['G4', 1], ['A4', 1], ['B4', 1], ['C5', 1], ['D5', 2],
        ['C5', 1], ['A4', 1], ['F#4', 1], ['A4', 1], ['G4', 3], ['-', 1],
      ],
    },
    {
      nom: 'basse', onde: 'triangle', volume: 0.09,
      notes: [
        ...x(2, [['G2', 1], ['D3', 1], ['G2', 1], ['D3', 1], ['C3', 1], ['G3', 1], ['C3', 1], ['G3', 1]]),
        ...x(2, [['E2', 1], ['B2', 1], ['E2', 1], ['B2', 1], ['D3', 1], ['A2', 1], ['D3', 1], ['A2', 1]]),
        ...x(2, [['C3', 1], ['G3', 1], ['C3', 1], ['G3', 1], ['G2', 1], ['D3', 1], ['G2', 1], ['D3', 1]]),
        ...x(2, [['A2', 1], ['E3', 1], ['D3', 1], ['A2', 1], ['G2', 1], ['D3', 1], ['G2', 2]]),
      ],
    },
  ],
};

/** MUS-02 : la mineur feutré, 8 mesures à 84 bpm (≈ 23 s) */
const NUIT: Musique = {
  tempo: 84, mesures: 8,
  voies: [
    {
      nom: 'arpege', onde: 'triangle', volume: 0.06,
      notes: [
        ...x(2, [['A3', 0.5], ['C4', 0.5], ['E4', 0.5], ['C4', 0.5]]),
        ...x(2, [['F3', 0.5], ['A3', 0.5], ['C4', 0.5], ['A3', 0.5]]),
        ...x(2, [['D3', 0.5], ['F3', 0.5], ['A3', 0.5], ['F3', 0.5]]),
        ...x(2, [['E3', 0.5], ['G#3', 0.5], ['B3', 0.5], ['G#3', 0.5]]),
        ...x(2, [['A3', 0.5], ['C4', 0.5], ['E4', 0.5], ['C4', 0.5]]),
        ...x(2, [['F3', 0.5], ['A3', 0.5], ['D4', 0.5], ['A3', 0.5]]),
        ...x(2, [['E3', 0.5], ['G#3', 0.5], ['B3', 0.5], ['E4', 0.5]]),
        ['A3', 2], ['E3', 1], ['-', 1],
      ],
    },
    {
      nom: 'appel', onde: 'sine', volume: 0.05,
      notes: [
        ['-', 4], ['E5', 1.5], ['D5', 0.5], ['C5', 2], ['-', 4], ['B4', 1], ['C5', 1], ['B4', 1], ['G#4', 1],
        ['-', 4], ['E5', 1.5], ['F5', 0.5], ['E5', 2], ['D5', 1], ['C5', 1], ['B4', 2], ['A4', 4],
      ],
    },
    {
      nom: 'bourdon', onde: 'sawtooth', volume: 0.02,
      notes: [['A1', 4], ['F1', 4], ['D2', 4], ['E1', 4], ['A1', 4], ['D2', 4], ['E1', 4], ['A1', 4]],
    },
  ],
};

/** MUS-03 (T274) : mi mineur pulsé pour les défis et le défi infini, 8 mesures à 132 bpm (≈ 15 s) */
const DEFI: Musique = {
  tempo: 132, mesures: 16,
  voies: [
    {
      nom: 'basse', onde: 'square', volume: 0.025,
      notes: x(2, [
        ...x(2, [['E2', 1], ['E3', 1], ['E2', 1], ['E3', 1]]),
        ...x(2, [['C2', 1], ['C3', 1], ['C2', 1], ['C3', 1]]),
        ...x(2, [['D2', 1], ['D3', 1], ['D2', 1], ['D3', 1]]),
        ...x(2, [['B1', 1], ['B2', 1], ['B1', 1], ['B2', 1]]),
      ]),
    },
    {
      nom: 'melodie', onde: 'square', volume: 0.035,
      notes: x(2, [
        ['E4', 0.5], ['G4', 0.5], ['B4', 1], ['A4', 0.5], ['G4', 0.5], ['E4', 1],
        ['G4', 0.5], ['A4', 0.5], ['B4', 1], ['D5', 1], ['B4', 1],
        ['C5', 1], ['B4', 0.5], ['A4', 0.5], ['G4', 1], ['E4', 1],
        ['C5', 0.5], ['B4', 0.5], ['A4', 0.5], ['G4', 0.5], ['A4', 2],
        ['D5', 1], ['C5', 0.5], ['B4', 0.5], ['A4', 1], ['F#4', 1],
        ['D5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['B4', 2],
        ['B4', 0.5], ['A4', 0.5], ['G4', 0.5], ['F#4', 0.5], ['G4', 1], ['A4', 1],
        ['B4', 2], ['-', 2],
      ]),
    },
    { nom: 'tic', onde: 'triangle', volume: 0.015, notes: x(64, [['B5', 0.25], ['-', 0.75]]) },
  ],
};

export const MUSIQUES = { potager: POTAGER, nuit: NUIT, defi: DEFI };
export type MusiqueId = keyof typeof MUSIQUES;

export interface Evenement { t: number; d: number; f: number; onde: OscillatorType; volume: number }
/** notes à jouer sur une boucle (t, d en secondes depuis le début de la boucle) */
export function evenements(m: Musique): Evenement[] {
  const temps = 60 / m.tempo;
  const r: Evenement[] = [];
  for (const v of m.voies) {
    let b = 0;
    for (const [n, duree] of v.notes) {
      if (n !== '-') r.push({ t: b * temps, d: duree * temps, f: frequence(n), onde: v.onde, volume: v.volume });
      b += duree;
    }
  }
  return r.sort((a, c) => a.t - c.t);
}
