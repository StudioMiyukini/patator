// T255 : calcule coûts, quêtes, XP, nuits et écrit EQUILIBRAGE.md (indicatif, non bloquant).
import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { PRODUCTEURS, RPG, PRESTIGE, AMELIORATIONS } from '../src/donnees/contenu';
import { QUETES } from '../src/donnees/quetes';
import { TOURS, NUIT, vagues, VERMINES, type TourId } from '../src/donnees/nuit';
import { cout } from '../src/logique/economie';
import { ameliorerTour, nouvelleNuit, poserTour, tickNuit } from '../src/logique/nuit';

const f = (x: number) => (x >= 1e6 ? x.toExponential(2) : String(Math.round(x * 10) / 10));
it('équilibrage chiffré', () => {
  const o: string[] = ['# EQUILIBRAGE (généré par tests/equilibrage.test.ts)', ''];
  o.push('## Producteurs : coût du 1er, du 10e, du 25e ; amortissement (s) = coût/prod', '', '| id | base | prod/s | n=0 | n=10 | n=25 | amort. 1er | amort. 25e |', '|-|-|-|-|-|-|-|-|');
  for (const p of PRODUCTEURS) o.push(`| ${p.id} | ${f(p.base)} | ${p.prod} | ${f(cout(p.base, 0))} | ${f(cout(p.base, 10))} | ${f(cout(p.base, 25))} | ${f(p.base / p.prod)} | ${f(cout(p.base, 24) / p.prod)} |`);
  o.push('', '## Améliorations (coût)', AMELIORATIONS.map((a) => `${a.id}=${f(a.cout)}`).join(', '));
  o.push('', `## XP / niveaux (xpBase ${RPG.xpBase}) : patates cumulées pour le niveau n`, [1, 5, 10, 15, 20, 30].map((n) => `N${n}=${f(n * n * RPG.xpBase)}`).join(', '));
  o.push(`Prestige : seuil ${f(PRESTIGE.seuil)}, graines = ⌊√(cumul/seuil)⌋ : 1 M→1, 4 M→2, 100 M→10, 1 G→31.`);
  o.push('', '## Quêtes : cible, récompense', ...QUETES.map((q) => `- ${q.id} ${q.mesure}≥${f(q.cible)} → ${JSON.stringify(q.recompense)}`));
  o.push('', '## Tours : coût base / s de PPS, DPS (dégâts×cadence), dégâts par niveau (×1,6, coût ×2)', '', '| tour | base | sPPS | DPS n1 | DPS n4 | DPS n1 par patate de base |', '|-|-|-|-|-|-|');
  for (const [id, t] of Object.entries(TOURS)) { const d = t.degats * t.cadence; o.push(`| ${id} | ${t.base} | ${t.secondesPPS} | ${f(d)} | ${f(d * NUIT.niveauDegats ** 3)} | ${f(d / t.base)} |`); }
  o.push('', '## Vagues : PV total par nuit (PV × 1,1^(n−1))', '');
  const pvNuit = (n: number) => vagues(n).flat().reduce((s, g) => s + g.nb * VERMINES[g.v].pv, 0) * NUIT.pvParNuit ** (n - 1);
  o.push([1, 2, 3, 5, 8, 10, 15].map((n) => `N${n}=${f(pvNuit(n))}`).join(', '));
  const MIX: TourId[] = ['poule', 'arroseur', 'epouvantail', 'piege', 'poule', 'epouvantail', 'piege', 'arroseur'];
  o.push('', '## Fuites simulées (victoire si ≤ ' + NUIT.fuitesTolerees + ')', '');
  for (const [nom, nb, niv] of [['4 tours n1', 4, 1], ['8 tours n1', 8, 1], ['8 tours n2', 8, 2], ['8 tours n3', 8, 3], ['8 tours n4', 8, 4]] as const) {
    const r: number[] = [];
    for (let n = 1; n <= 12; n++) {
      const nuit = nouvelleNuit(n, 0); const b = { patates: 1e12 };
      for (let i = 0; i < nb; i++) { poserTour(nuit, b, i, MIX[i]); for (let k = 1; k < niv; k++) ameliorerTour(nuit, b, i); }
      for (let t = 0; t < 900 && !nuit.finie; t += 0.1) tickNuit(nuit, 0.1);
      r.push(nuit.fuites);
    }
    o.push(`- ${nom} : nuits 1-12 → ${r.join(' ')}`);
  }
  writeFileSync('EQUILIBRAGE.md', o.join('\n') + '\n');
});
