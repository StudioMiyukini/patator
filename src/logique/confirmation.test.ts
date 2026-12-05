import { describe, expect, it } from 'vitest';
import { achatImportant } from './confirmation';

describe('confirmation des achats importants (T310, GDD §34.7)', () => {
  it('jamais en début de partie (moins de 10 000 patates)', () => {
    expect(achatImportant(9999, 10000, 0)).toBe(false);
  });
  it('oui si l\'achat vide la moitié du stock et vaut 10 min de production', () => {
    expect(achatImportant(6e5, 1e6, 100)).toBe(true);
  });
  it('non si l\'achat est petit devant le stock ou devant la production', () => {
    expect(achatImportant(4e5, 1e6, 100)).toBe(false);
    expect(achatImportant(6e5, 1e6, 2000)).toBe(false);
  });
});
