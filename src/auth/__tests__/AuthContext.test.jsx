import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../AuthContext.jsx';

const staff = { id: 'u1', email: 'staff@example.org', displayName: 'Paarl Staff', role: 'staff', branchId: 'br-paarl' };
function setup() {
  return renderHook(() => useAuth(), { wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider> });
}
function jsonResponse(body, ok = true, status = ok ? 200 : 401) {
  return { ok, status, json: async () => body };
}

describe('AuthContext cookie sessions', () => {
  beforeEach(() => { localStorage.clear(); vi.restoreAllMocks(); });

  it('starts signed out after the cookie session check', async () => {
    global.fetch = vi.fn().mockResolvedValue(jsonResponse({}, false));
    const { result } = setup();
    expect(result.current.checkingSession).toBe(true);
    await waitFor(() => expect(result.current.checkingSession).toBe(false));
    expect(result.current.session).toBeNull();
    expect(result.current.user).toBeNull();
  });

  it('logs in without exposing or persisting the session token to JavaScript', async () => {
    global.fetch = vi.fn((url) => String(url).includes('/api/auth/login')
      ? Promise.resolve(jsonResponse({ user: staff }))
      : String(url).includes('/api/branches/me')
        ? Promise.resolve(jsonResponse({ role: 'staff', branches: [{ id: 'br-paarl', name: 'Paarl' }] }))
        : Promise.resolve(jsonResponse({}, false)));
    const { result } = setup();
    await waitFor(() => expect(result.current.checkingSession).toBe(false));
    let success;
    await act(async () => { success = await result.current.login('staff@example.org', 'password'); });
    expect(success).toBe(true);
    expect(result.current.user).toEqual(staff);
    expect(localStorage.getItem('midas-connect-session-v1')).toBeNull();
    const [url, options] = global.fetch.mock.calls.find(([path]) => String(path).includes('/api/auth/login'));
    expect(String(url)).toContain('/api/auth/login');
    expect(options.credentials).toBe('include');
    expect(options.headers.Authorization).toBeUndefined();
    expect(JSON.parse(options.body)).toEqual({ email: 'staff@example.org', password: 'password' });
  });

  it('sets an error and does not create a session on failed login', async () => {
    global.fetch = vi.fn((url) => String(url).includes('/api/auth/login')
      ? Promise.resolve(jsonResponse({ error: 'invalid email or password' }, false))
      : Promise.resolve(jsonResponse({}, false)));
    const { result } = setup();
    await waitFor(() => expect(result.current.checkingSession).toBe(false));
    let success;
    await act(async () => { success = await result.current.login('staff@example.org', 'wrong'); });
    expect(success).toBe(false);
    expect(result.current.session).toBeNull();
    expect(result.current.error).toBe('invalid email or password');
  });

  it('restores a valid HttpOnly cookie session on page load', async () => {
    global.fetch = vi.fn((url) => String(url).includes('/api/auth/session')
      ? Promise.resolve(jsonResponse({ user: staff }))
      : Promise.resolve(jsonResponse({ role: 'staff', branches: [{ id: 'br-paarl', name: 'Paarl', region: 'Western Cape' }] })));
    const { result } = setup();
    await waitFor(() => expect(result.current.user).toEqual(staff));
    expect(result.current.myBranch).toEqual({ id: 'br-paarl', name: 'Paarl', region: 'Western Cape' });
    expect(global.fetch.mock.calls.every(([, options]) => options.credentials === 'include')).toBe(true);
  });

  it('revokes the server session on logout', async () => {
    global.fetch = vi.fn((url) => String(url).includes('/api/auth/session')
      ? Promise.resolve(jsonResponse({ user: staff }))
      : String(url).includes('/api/branches/me')
        ? Promise.resolve(jsonResponse({ role: 'staff', branches: [{ id: 'br-paarl' }] }))
        : Promise.resolve({ ok: true, status: 204 }));
    const { result } = setup();
    await waitFor(() => expect(result.current.user).toEqual(staff));
    await act(async () => { expect(await result.current.logout()).toBe(true); });
    expect(result.current.session).toBeNull();
    expect(global.fetch.mock.calls.some(([url, options]) => String(url).includes('/api/auth/logout') && options.method === 'POST')).toBe(true);
  });

  it('does not send bearer tokens and includes cookies on authenticated requests', async () => {
    global.fetch = vi.fn((url) => String(url).includes('/api/auth/session')
      ? Promise.resolve(jsonResponse({ user: staff }))
      : Promise.resolve(jsonResponse([])));
    const { result } = setup();
    await waitFor(() => expect(result.current.user).toEqual(staff));
    await act(async () => { await result.current.authFetch('/api/crm'); });
    const [, options] = global.fetch.mock.calls.at(-1);
    expect(options.credentials).toBe('include');
    expect(options.headers.Authorization).toBeUndefined();
  });
});
