import { describe, expect, it } from 'vitest';
import { etatInitial } from './economie';
import { deserialiser, serialiser } from './sauvegarde';
import { statistiques } from './stats';

describe('T286 accessibilité et bilan de ferme (GDD §28)', () => {
  it('réglages par défaut, sauvegardés, valeurs inconnues ramenées aux défauts', () => {
    const e = etatInitial(0);
    expect(e.reglages).toMatchObject({ texte: 1, contraste: false, daltonien: false });
    e.reglages.texte = 1.3; e.reglages.contraste = true; e.reglages.daltonien = true;
    expect(deserialiser(serialiser(e), 0).reglages).toMatchObject({ texte: 1.3, contraste: true, daltonien: true });
    const t = JSON.parse(serialiser(e));
    t.reglages.texte = 9; t.reglages.contraste = 'oui'; t.reglages.daltonien = 1;
    expect(deserialiser(JSON.stringify(t), 0).reglages).toMatchObject({ texte: 1, contraste: false, daltonien: false });
    delete t.reglages.texte;
    expect(deserialiser(JSON.stringify(t), 0).reglages.texte).toBe(1);
  });
  it('bilan enrichi : variétés détaillées, bestiaire, titres, défis, mini-jeux, fêtes, terroirs', () => {
    const e = etatInitial(0);
    e.varietes = ['soleil', 'aurore']; e.varietes2 = ['VAR-01']; e.rares = ['rare-01'];
    e.defisFaits['DEF-01'] = 3; e.mjJoues = 7; e.fetes['FET-02'] = 2; e.terroirs = 1;
    e.bestiaire.doryphore = 60;
    const s = Object.fromEntries(statistiques(e, 'fr').map((x) => [x.cle, x.valeur]));
    expect(s).toMatchObject({ hybrides: '2 / 12', hybrides2: '1 / 8', rares: '1 / 12', bestiaire: '1 / 10', titres: '2 / 6', defis: '3', minijeux: '7', fetes: '2', terroirs: '1' });
  });
});
