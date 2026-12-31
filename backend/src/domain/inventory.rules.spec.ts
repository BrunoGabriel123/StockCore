import { describe, expect, it } from 'vitest';
import {
  assertPositiveQuantity,
  assertSufficientStock,
  getStockSituation,
} from './inventory.rules.js';

describe('inventory.rules', () => {
  it('getStockSituation', () => {
    expect(getStockSituation(0, 5)).toBe('esgotado');
    expect(getStockSituation(3, 5)).toBe('baixo');
    expect(getStockSituation(10, 5)).toBe('normal');
  });

  it('assertPositiveQuantity', () => {
    expect(() => assertPositiveQuantity(0)).toThrow();
    expect(() => assertPositiveQuantity(1)).not.toThrow();
  });

  it('assertSufficientStock', () => {
    expect(() => assertSufficientStock(5, 6)).toThrow();
    expect(() => assertSufficientStock(5, 5)).not.toThrow();
  });
});