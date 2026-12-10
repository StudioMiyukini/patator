import { expect, it } from 'vitest';
import { formater } from './format';

it('formate selon GDD §4', () => {
  expect(formater(0)).toBe('0');
  expect(formater(12.7)).toBe('12');
  expect(formater(0.1, 'fr', 1)).toBe('0,1');
  expect(formater(1234)).toBe('1 234');
  expect(formater(12345)).toBe('12,34 k');
  expect(formater(1_234_567)).toBe('1,23 M');
  expect(formater(1.239e9)).toBe('1,23 B');
  expect(formater(1.23e12)).toBe('1,23e12');
  expect(formater(12345, 'en')).toBe('12.34 k');
});
