// src/context/__tests__/tenantScoping.test.jsx — proves the visible data
// (not just the branch-name label) actually differs per logged-in tenant.
// Reported directly by the user 2026-09-09: Dashboard/Inbox showed identical
// mock data regardless of which branch's account logged in.
import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { MidasProvider, useMidas } from '../MidasContext.jsx';
import { AuthProvider, useAuth } from '../../auth/AuthContext.jsx';

function loginAs(user) {
  localStorage.setItem('midas-connect-session-v1', JSON.stringify({ token: 'tok', user }));
}

function setup() {
  return renderHook(() => ({ midas: useMidas(), auth: useAuth() }), {
    wrapper: ({ children }) => <AuthProvider><MidasProvider>{children}</MidasProvider></AuthProvider>,
  });
}

describe('tenant-scoped data (not just the branch-name label)', () => {
  beforeEach(() => localStorage.clear());

  it('a Paarl staff session only sees br-paarl enquiries/customers/quotes/orders', () => {
    loginAs({ id: 'u1', displayName: 'Deon', role: 'staff', branchId: 'br-paarl' });
    const { result } = setup();

    expect(result.current.midas.enquiries.length).toBeGreaterThan(0);
    expect(result.current.midas.enquiries.every((e) => e.branchId === 'br-paarl')).toBe(true);
    expect(result.current.midas.customers.every((c) => c.branchId === 'br-paarl')).toBe(true);
    expect(result.current.midas.quotes.every((q) => q.branchId === 'br-paarl')).toBe(true);
    expect(result.current.midas.orders.every((o) => o.branchId === 'br-paarl')).toBe(true);
  });

  it('a Bredasdorp staff session sees different, non-overlapping enquiries than Paarl — not a coincidence', () => {
    loginAs({ id: 'u2', displayName: 'Anmari', role: 'staff', branchId: 'br-bredasdorp' });
    const { result } = setup();

    expect(result.current.midas.enquiries.length).toBeGreaterThan(0);
    expect(result.current.midas.enquiries.every((e) => e.branchId === 'br-bredasdorp')).toBe(true);
    expect(result.current.midas.enquiries.some((e) => e.branchId === 'br-paarl')).toBe(false);
  });

  it('an hq_admin session sees the full, unscoped network rollup', () => {
    loginAs({ id: 'u3', displayName: 'HQ', role: 'hq_admin', branchId: null });
    const { result } = setup();

    const branchesSeen = new Set(result.current.midas.enquiries.map((e) => e.branchId));
    expect(branchesSeen.has('br-paarl')).toBe(true);
    expect(branchesSeen.has('br-bredasdorp')).toBe(true);
    expect(branchesSeen.has('br-midrand')).toBe(true);
  });

  it('a staff account cannot override activeBranch away from their own real branch', () => {
    loginAs({ id: 'u1', displayName: 'Deon', role: 'staff', branchId: 'br-paarl' });
    const { result } = setup();

    act(() => { result.current.midas.setActiveBranch('br-bredasdorp'); }); // attempted override — should be a no-op
    expect(result.current.midas.activeBranch).toBe('br-paarl');
  });

  it("a new enquiry a staff user creates defaults to their own real branch, not a stale hardcoded id (regression: used to default to the now-unused 'br-mid')", () => {
    loginAs({ id: 'u1', displayName: 'Deon', role: 'staff', branchId: 'br-paarl' });
    const { result } = setup();

    let created;
    act(() => { created = result.current.midas.addEnquiry({ customerName: 'Walk-in', channel: 'counter' }); });
    expect(created.branchId).toBe('br-paarl');
    // and it's therefore visible in the same staff user's own scoped view:
    expect(result.current.midas.enquiries.some((e) => e.id === created.id)).toBe(true);
  });
});
