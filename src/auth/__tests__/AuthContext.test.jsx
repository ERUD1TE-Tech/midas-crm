// src/auth/__tests__/AuthContext.test.jsx — tests the frontend auth flow
// against a mocked fetch (the real backend is tested end-to-end against a
// live Postgres in server/__tests__/tenant.test.js instead).
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../AuthContext.jsx';

function setup() {
  return renderHook(() => useAuth(), { wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider> });
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('starts with no session', () => {
    const { result } = setup();
    expect(result.current.session).toBeNull();
    expect(result.current.user).toBeNull();
  });

  it('login() stores the session on success', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ token: 'tok-123', user: { id: 'u1', displayName: 'Paarl Staff', role: 'staff', branchId: 'br-paarl' } }),
    });
    const { result } = setup();

    let success;
    await act(async () => { success = await result.current.login('staff@paarl.midasconnect.demo', 'demo1234'); });

    expect(success).toBe(true);
    expect(result.current.user.branchId).toBe('br-paarl');
    expect(localStorage.getItem('midas-connect-session-v1')).toContain('br-paarl');
  });

  it('login() sets an error and does not store a session on failure', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({ error: 'invalid email or password' }) });
    const { result } = setup();

    let success;
    await act(async () => { success = await result.current.login('staff@paarl.midasconnect.demo', 'wrong'); });

    expect(success).toBe(false);
    expect(result.current.session).toBeNull();
    expect(result.current.error).toBe('invalid email or password');
  });

  it('logout() clears the session and localStorage', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true, json: async () => ({ token: 'tok-123', user: { id: 'u1', displayName: 'X', role: 'staff', branchId: 'br-paarl' } }),
    });
    const { result } = setup();
    await act(async () => { await result.current.login('a@b.com', 'pw'); });
    expect(result.current.session).not.toBeNull();

    act(() => { result.current.logout(); });
    expect(result.current.session).toBeNull();
    expect(localStorage.getItem('midas-connect-session-v1')).toBeNull();
  });

  it('hydrates a session already in localStorage on mount', async () => {
    localStorage.setItem('midas-connect-session-v1', JSON.stringify({
      token: 'tok-existing', user: { id: 'u1', displayName: 'Existing User', role: 'staff', branchId: 'br-bredasdorp' },
    }));
    const { result } = setup();
    expect(result.current.user.branchId).toBe('br-bredasdorp');
  });

  it('fetches the real logged-in branch after login, exposed as myBranch — not the mock demo store (regression: 2026-09-09, the UI was showing a hardcoded branch name unrelated to who logged in)', async () => {
    global.fetch = vi.fn((url) => {
      if (String(url).includes('/api/auth/login')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ token: 'tok-1', user: { id: 'u1', displayName: 'Deon', role: 'staff', branchId: 'br-paarl' } }),
        });
      }
      if (String(url).includes('/api/branches/me')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ role: 'staff', branches: [{ id: 'br-paarl', name: 'Midas Paarl', region: 'Western Cape' }] }),
        });
      }
      return Promise.reject(new Error(`unexpected fetch: ${url}`));
    });
    const { result } = setup();

    await act(async () => { await result.current.login('staff@paarl.midasconnect.demo', 'demo1234'); });
    await waitFor(() => expect(result.current.myBranch).not.toBeNull());

    expect(result.current.myBranch).toEqual({ id: 'br-paarl', name: 'Midas Paarl', region: 'Western Cape' });
  });

  it('exposes no myBranch for hq_admin (network-wide, not a single branch)', async () => {
    global.fetch = vi.fn((url) => {
      if (String(url).includes('/api/auth/login')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ token: 'tok-1', user: { id: 'u1', displayName: 'HQ Admin', role: 'hq_admin', branchId: null } }),
        });
      }
      if (String(url).includes('/api/branches/me')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ role: 'hq_admin', branches: [{ id: 'br-paarl', name: 'Midas Paarl' }, { id: 'br-bredasdorp', name: 'Midas Bredasdorp' }] }),
        });
      }
      return Promise.reject(new Error(`unexpected fetch: ${url}`));
    });
    const { result } = setup();

    await act(async () => { await result.current.login('admin@hq.midasconnect.demo', 'demo1234'); });
    await waitFor(() => expect(result.current.branches).not.toBeNull());

    expect(result.current.myBranch).toBeNull();
    expect(result.current.branches.branches).toHaveLength(2);
  });

  it('authFetch attaches the bearer token to requests', async () => {
    localStorage.setItem('midas-connect-session-v1', JSON.stringify({
      token: 'tok-abc', user: { id: 'u1', displayName: 'X', role: 'staff', branchId: 'br-paarl' },
    }));
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ([]) });
    const { result } = setup();

    await act(async () => { await result.current.authFetch('/api/enquiries'); });

    const [, options] = global.fetch.mock.calls[0];
    expect(options.headers.Authorization).toBe('Bearer tok-abc');
  });
});
