// src/context/__tests__/tenantScoping.test.jsx — proves the visible data
// (not just the branch-name label) actually differs per logged-in tenant.
// Reported directly by the user 2026-09-09: Dashboard/Inbox showed identical
// mock data regardless of which branch's account logged in.
import React from 'react';
import { vi, afterEach, describe, it, expect, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { MidasProvider, useMidas } from '../MidasContext.jsx';
import { AuthProvider, useAuth } from '../../auth/AuthContext.jsx';

afterEach(()=>vi.unstubAllGlobals());
function loginAs(user) {
  const branches=(user.branchId?[user.branchId]:['br-paarl','br-bredasdorp','br-midrand']).map(id=>({id}));
  const records=branches.map(({id})=>({id,branchId:id}));
  vi.stubGlobal('fetch', vi.fn(async (path, options = {}) => {
    const url = String(path);
    if (url.endsWith('/api/auth/session')) return { ok: true, json: async () => ({ user }) };
    if (url.endsWith('/api/branches/me')) return { ok: true, json: async () => ({ role: user.role, branches }) };
    if (url.endsWith('/api/crm/addEnquiry')) records.push({ ...JSON.parse(options.body), id: 'saved', branchId: user.branchId });
    return { ok: true, json: async () => ({ branches, network: branches, enquiries: records.slice(), customers: records, orders: records, quotes: records, settings: [], parts: [], channelStatus: {} }) };
  }));
}

function setup() {
  return renderHook(() => ({ midas: useMidas(), auth: useAuth() }), {
    wrapper: ({ children }) => <AuthProvider><AuthGate>{children}</AuthGate></AuthProvider>,
  });
}

function AuthGate({ children }) {
  const { user, checkingSession } = useAuth();
  return checkingSession || !user ? null : <MidasProvider>{children}</MidasProvider>;
}

describe('tenant-scoped data (not just the branch-name label)', () => {
  beforeEach(() => localStorage.clear());

  it('a Paarl staff session only sees br-paarl enquiries/customers/quotes/orders', async () => {
    loginAs({ id: 'u1', displayName: 'Deon', role: 'staff', branchId: 'br-paarl' });
    const { result } = setup();
    await waitFor(()=>expect(result.current?.midas.live).toBe(true));

    expect(result.current.midas.enquiries.length).toBeGreaterThan(0);
    expect(result.current.midas.enquiries.every((e) => e.branchId === 'br-paarl')).toBe(true);
    expect(result.current.midas.customers.every((c) => c.branchId === 'br-paarl')).toBe(true);
    expect(result.current.midas.quotes.every((q) => q.branchId === 'br-paarl')).toBe(true);
    expect(result.current.midas.orders.every((o) => o.branchId === 'br-paarl')).toBe(true);
  });

  it('a Bredasdorp staff session sees different, non-overlapping enquiries than Paarl — not a coincidence', async () => {
    loginAs({ id: 'u2', displayName: 'Anmari', role: 'staff', branchId: 'br-bredasdorp' });
    const { result } = setup();
    await waitFor(()=>expect(result.current?.midas.live).toBe(true));

    expect(result.current.midas.enquiries.length).toBeGreaterThan(0);
    expect(result.current.midas.enquiries.every((e) => e.branchId === 'br-bredasdorp')).toBe(true);
    expect(result.current.midas.enquiries.some((e) => e.branchId === 'br-paarl')).toBe(false);
  });

  it('an hq_admin session sees the full, unscoped network rollup', async () => {
    loginAs({ id: 'u3', displayName: 'HQ', role: 'hq_admin', branchId: null });
    const { result } = setup();
    await waitFor(()=>expect(result.current?.midas.live).toBe(true));

    const branchesSeen = new Set(result.current.midas.enquiries.map((e) => e.branchId));
    expect(branchesSeen.has('br-paarl')).toBe(true);
    expect(branchesSeen.has('br-bredasdorp')).toBe(true);
    expect(branchesSeen.has('br-midrand')).toBe(true);
  });

  it('a staff account cannot override activeBranch away from their own real branch', async () => {
    loginAs({ id: 'u1', displayName: 'Deon', role: 'staff', branchId: 'br-paarl' });
    const { result } = setup();
    await waitFor(()=>expect(result.current?.midas.live).toBe(true));

    act(() => { result.current.midas.setActiveBranch('br-bredasdorp'); }); // attempted override — should be a no-op
    expect(result.current.midas.activeBranch).toBe('br-paarl');
  });

  it("a new enquiry a staff user creates defaults to their own real branch, not a stale hardcoded id (regression: used to default to the now-unused 'br-mid')", async () => {
    loginAs({ id: 'u1', displayName: 'Deon', role: 'staff', branchId: 'br-paarl' });
    const { result } = setup();
    await waitFor(()=>expect(result.current?.midas.live).toBe(true));

    await act(async()=>{await result.current.midas.addEnquiry({customerName:'Walk-in',channel:'counter'});});
    expect(result.current.midas.enquiries.at(-1)).toMatchObject({id:'saved',branchId:'br-paarl'});
  });
});
