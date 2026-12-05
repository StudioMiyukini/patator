import { FR } from '../src/donnees/lang-fr';
import { EN } from '../src/donnees/lang-en';
const plat = (o: unknown, p = ''): [string, string][] => typeof o === 'string' ? [[p, o]] : Array.isArray(o) ? o.flatMap((v, i) => plat(v, `${p}[${i}]`)) : o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => plat(v, p ? `${p}.${k}` : k)) : [];
const fr = new Map(plat(FR));
for (const [k, v] of plat(EN)) {
  if (/[éèêàçùôî]|\b(les|des|une|patates|nuit)\b/i.test(v) || (fr.get(k) === v && v.length > 3)) console.log(k, '=>', v);
}
