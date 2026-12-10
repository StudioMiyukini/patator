/**
@id patator.logique.journal
@do Journal de ferme : chronique des moments marquants (prestiges, succès, nuits, boss, mondes, terroir, boss-rush), datée en temps de jeu puis en date réelle, filtrable, bornée à JOURNAL.max entrées (T297, GDD §32.1).
@role logique
@layer domaine
@human Pur. noterJournal est appelé par la logique ; la date du jour est posée par l'interface (daterJournal), la logique ne lit pas l'horloge.
*/
export type CatJournal = 'prestige' | 'succes' | 'nuit' | 'boss' | 'monde' | 'terroir' | 'rush';
export const CATS_JOURNAL: CatJournal[] = ['prestige', 'succes', 'nuit', 'boss', 'monde', 'terroir', 'rush'];
export const JOURNAL = { max: 200 };
export interface EntreeJournal { t: number; d: string; c: CatJournal; k: string; v: number }
export interface EtatJournal { temps: number; journal: EntreeJournal[] }

export function noterJournal(e: EtatJournal, c: CatJournal, k = '', v = 0): void {
  e.journal.push({ t: e.temps, d: '', c, k, v });
  if (e.journal.length > JOURNAL.max) e.journal.splice(0, e.journal.length - JOURNAL.max);
}
/** pose la date réelle (AAAA-MM-JJ) sur les entrées qui n'en ont pas ; renvoie le nombre d'entrées datées */
export function daterJournal(e: EtatJournal, jour: string): number {
  let n = 0;
  for (const x of e.journal) if (!x.d) { x.d = jour; n++; }
  return n;
}
/** plus récent d'abord ; cat null = tout */
export const filtrerJournal = (e: EtatJournal, cat: CatJournal | null): EntreeJournal[] =>
  e.journal.filter((x) => !cat || x.c === cat).reverse();

export function journalSur(brut: unknown, temps: number): EntreeJournal[] {
  if (!Array.isArray(brut)) return [];
  const fini = (x: unknown) => typeof x === 'number' && Number.isFinite(x) && x >= 0;
  return brut.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object' && CATS_JOURNAL.includes(x.c as CatJournal) && fini(x.t))
    .slice(-JOURNAL.max)
    .map((x) => ({
      t: Math.min(x.t as number, temps),
      d: typeof x.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.d) ? x.d : '',
      c: x.c as CatJournal,
      k: typeof x.k === 'string' && /^[A-Za-z0-9-]{0,16}$/.test(x.k) ? x.k : '',
      v: fini(x.v) ? Math.min(Math.floor(x.v as number), 1e15) : 0,
    }));
}
