import { describe, expect, test } from '@jest/globals';
import { euroZuCent } from '../src/core/geld';
import { formatEuro } from '../src/core/model';

describe('Betragseingabe in Euro (NFA-05)', () => {
  test('KT-11a: gültige Formate werden in ganze Cent umgerechnet', () => {
    expect(euroZuCent('12')).toBe(1200);
    expect(euroZuCent('12,5')).toBe(1250);
    expect(euroZuCent('12,50')).toBe(1250);
    expect(euroZuCent('12.50')).toBe(1250);
    expect(euroZuCent(' 1.234,56 € ')).toBe(123456);
    expect(euroZuCent('0,01')).toBe(1);
  });
  test('KT-11b: ungültige Eingaben ergeben null', () => {
    for (const s of ['', 'abc', '12,345', '-5', '1,2,3', '12.']) expect(euroZuCent(s)).toBeNull();
  });
  test('KT-11c: Anzeige mit zwei Nachkommastellen', () => {
    expect(formatEuro(1250)).toBe('12,50 EUR');
    expect(formatEuro(333)).toBe('3,33 EUR');
  });
});
