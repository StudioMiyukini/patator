import { it, expect } from 'vitest';
import { etatInitial, cliquer, acheter, tick, pps, verifierSucces, cout } from './economie';
import { PRODUCTEURS } from '../donnees/contenu';

// T241 : 3 profils sur 2 h (sans prestige ni mini-jeux) : débutant, moyen, expert.
const PROFILS = [
  { nom: 'débutant', cps: 1, achatS: 60, actif: 0.5 },
  { nom: 'moyen', cps: 3, achatS: 20, actif: 0.8 },
  { nom: 'expert', cps: 6, achatS: 5, actif: 1 },
];
function jouer(cps: number, achatS: number, actif: number, maxS: number) {
  const e = etatInitial(0, () => 0.5);
  const courbe: Record<number, number> = {}; const premier: Record<string, number> = {};
  let acc = 0; let derAchat = 0;
  for (let t = 0; t < maxS; t += 0.1) {
    if (t % 600 < 600 * actif) { acc += cps / 10; while (acc >= 1) { cliquer(e); acc--; } }
    tick(e, 0.1, () => 0.99);
    verifierSucces(e);
    if (t - derAchat >= achatS) {
      derAchat = t;
      // #2201 : achète le meilleur rapport production/coût et économise s'il est trop cher (l'ancienne politique « un de chaque »
      // pénalisait les achats fréquents : l'expert ne gardait jamais de quoi s'offrir les gros producteurs)
      for (;;) {
        const best = PRODUCTEURS.filter((p) => p.debloque(e))
          .sort((a, b) => b.prod / cout(b.base, e.objets[b.id]) - a.prod / cout(a.base, e.objets[a.id]))[0];
        if (!best || acheter(e, best.id, 1) === 0) break;
        if (!premier[best.id]) premier[best.id] = Math.round(t / 60);
      }
    }
    const m = Math.round(t * 10) / 10;
    if (!premier['prestige1M'] && e.cumul >= 1e6) premier['prestige1M'] = Math.round(t / 60);
    if (m % 600 === 0) courbe[m / 60] = Math.round(pps(e));
  }
  return { courbe, premierMin: premier, nbSucces: e.succes?.length ?? null };
}
it('playtests chiffrés (T241)', () => {
  const res: Record<string, ReturnType<typeof jouer>> = {};
  for (const p of PROFILS) { res[p.nom] = jouer(p.cps, p.achatS, p.actif, 7200); console.log(p.nom, JSON.stringify(res[p.nom])); }

  expect(Object.keys(res)).toHaveLength(3); // mesure indicative (voir TESTS.md)
  // #2201 : à politique d'achat égale, jouer plus activement rapporte plus (30 et 60 min)
  for (const m of [30, 60]) {
    expect(res.expert.courbe[m]).toBeGreaterThan(res.moyen.courbe[m]);
    expect(res.moyen.courbe[m]).toBeGreaterThan(res['débutant'].courbe[m]);
  }
});
