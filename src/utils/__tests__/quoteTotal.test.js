import { describe, expect, it } from 'vitest';
import { quoteTotal } from '../quoteTotal';

describe('quoteTotal', () => {
  it('calculates subtotal and VAT from the quote records', () => {
    expect(quoteTotal({ lines: [{ qty: 2, unit: 100 }, { qty: 1, unit: 50 }], vat: true }))
      .toEqual({ sub: 250, vat: 37.5, total: 287.5 });
  });

  it('supports a quote with VAT excluded', () => {
    expect(quoteTotal({ lines: [{ qty: 1, unit: 100 }], vat: false }))
      .toEqual({ sub: 100, vat: 0, total: 100 });
  });
});
