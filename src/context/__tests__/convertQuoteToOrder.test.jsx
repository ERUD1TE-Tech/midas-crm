// src/context/__tests__/convertQuoteToOrder.test.jsx — regression test for a
// bug found 2026-08-29: clicking "Confirm order" twice on the same quote
// (e.g. a pre-seeded accepted quote) created a duplicate order.
import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { MidasProvider, useMidas } from '../MidasContext.jsx';
import { AuthProvider } from '../../auth/AuthContext.jsx';

// MidasProvider now reads useAuth() internally (per-tenant scoping — see
// LESSONS.md 2026-09-09), so it must be nested inside AuthProvider here the
// same way App.jsx nests it in the real app. No session is logged in, so
// activeBranch defaults to 'all' and every list stays unscoped, matching
// this test's existing expectations.
function setup() {
  return renderHook(() => useMidas(), {
    wrapper: ({ children }) => <AuthProvider><MidasProvider>{children}</MidasProvider></AuthProvider>,
  });
}

describe('convertQuoteToOrder idempotency', () => {
  it('does not create a second order when called twice for the same quote', () => {
    const { result } = setup();
    const quoteId = result.current.quotes.find(q => q.status === 'accepted').id;
    const ordersBefore = result.current.orders.filter(o => o.quoteId === quoteId).length;

    let firstOrder;
    act(() => { firstOrder = result.current.convertQuoteToOrder(quoteId); });
    const afterFirst = result.current.orders.filter(o => o.quoteId === quoteId).length;

    let secondResult;
    act(() => { secondResult = result.current.convertQuoteToOrder(quoteId); });
    const afterSecond = result.current.orders.filter(o => o.quoteId === quoteId).length;

    expect(afterSecond).toBe(afterFirst);
    if (ordersBefore === 0) {
      expect(afterFirst).toBe(1);
      expect(secondResult.id).toBe(firstOrder.id);
    }
  });
});
