// T307 : FR/EN — valeurs identiques (non traduites) et mots français dans EN. Rapport, ne bloque pas.
import { it } from 'vitest';
import { FR } from '../src/donnees/lang-fr';
import { EN } from '../src/donnees/lang-en';

const plat = (o: unknown, p = ''): [string, string][] => typeof o === 'string' ? [[p, o]] : (o && typeof o === 'object') ? Object.entries(o as object).flatMap(([k, v]) => plat(v, p ? `${p}.${k}` : k)) : [];
const MOTS = /\b(le|la|les|des|une|un|du|de|et|ou|ton|ta|tes|pour|avec|dans|sur|est|sont|pas|plus|vous|tu|ça|où|déjà|à|nuit|ferme|patates?|saison|choisis|clique|touche|achète|obtenu|débloqué|succès|production|gagné|perdu|défi|réglages|aide)\b|[éèêàçùôî]/i;
it('rapport i18n', () => {
  const f = new Map(plat(FR)), e = new Map(plat(EN));
  const manquants = [...f.keys()].filter((k) => !e.has(k)), exces = [...e.keys()].filter((k) => !f.has(k));
  const ident = [...f].filter(([k, v]) => e.get(k) === v && /[a-zA-Zéèà]{4,}/.test(v)).map(([k, v]) => `${k}=${v.slice(0, 40)}`);
  const fr = [...e].filter(([k, v]) => MOTS.test(v)).map(([k, v]) => `${k}=${v.slice(0, 70)}`);
  console.log(JSON.stringify({ nFR: f.size, nEN: e.size, manquants, exces, identiques: ident.length, identEx: ident.slice(0, 40), francaisDansEN: fr.length, frEx: fr.slice(0, 60) }, null, 1));
});
