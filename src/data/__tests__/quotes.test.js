// src/data/__tests__/quotes.test.js — regression tests for bugs found during
// a 2026-08-29 review: seed order totals didn't reconcile with their linked
// quote's VAT-inclusive total (one had VAT silently dropped, another an
// unrelated number).
import { describe, it, expect } from 'vitest';
import { quotesData, ordersData, quoteTotal } from '../quotes.js';

describe('quoteTotal', () => {
  it('computes subtotal, VAT and total correctly', () => {
    const q = { lines: [{ qty: 2, unit: 100 }, { qty: 1, unit: 50 }], vat: true };
    const t = quoteTotal(q);
    expect(t.sub).toBe(250);
    expect(t.vat).toBe(37.5);
    expect(t.total).toBe(287.5);
  });

  it('applies no VAT when q.vat is false', () => {
    const t = quoteTotal({ lines: [{ qty: 1, unit: 100 }], vat: false });
    expect(t.vat).toBe(0);
    expect(t.total).toBe(100);
  });
});

describe('seed order/quote total reconciliation', () => {
  it('every order linked to a real quote has a total matching that quote\'s VAT-inclusive total', () => {
    for (const order of ordersData) {
      const quote = quotesData.find(q => q.id === order.quoteId);
      if (!quote) continue; // some seed orders are intentionally standalone legacy records
      const expected = Math.round(quoteTotal(quote).total * 100) / 100;
      expect(order.total).toBe(expected);
    }
  });
});
