// src/auth/AuthContext.jsx — session state for the multi-tenant login.
//
// Talks to the real backend (server/routes/tenant.js) — this is the one
// slice of the frontend that's wired to live, RLS-enforced data rather than
// MidasContext's mock/localStorage state. See docs/MULTI_TENANCY.md for why
// the rest of the app hasn't been migrated in this same pass.

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';
const STORAGE_KEY = 'midas-connect-session-v1';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  // The real branch(es) for the logged-in user, from the database — not the
  // mock demo `store` object in src/data/enquiries.js. Fetched once per
  // session so the UI can show who's actually logged in and to which real
  // branch, instead of a hardcoded name unrelated to the login.
  const [branches, setBranches] = useState(null);

  useEffect(() => {
    try {
      if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage unavailable — session still works for this tab/session,
      // just won't survive a reload. Not worth surfacing as an error here.
    }
  }, [session]);

  useEffect(() => {
    if (!session) { setBranches(null); return; }
    let cancelled = false;
    fetch(`${API_BASE}/api/branches/me`, { headers: { Authorization: `Bearer ${session.token}` } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (!cancelled) setBranches(data); })
      .catch(() => { if (!cancelled) setBranches(null); }); // non-fatal — UI falls back to a plain label
    return () => { cancelled = true; };
  }, [session]);

  const login = useCallback(async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || `Login failed (HTTP ${res.status})`);
        return false;
      }
      setSession({ token: data.token, user: data.user });
      return true;
    } catch (err) {
      setError(`Could not reach the login server: ${err.message}`);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => setSession(null), []);

  /** Authenticated fetch helper — attaches the bearer token automatically. */
  const authFetch = useCallback((path, options = {}) => {
    if (!session) return Promise.reject(new Error('Not authenticated'));
    return fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { ...options.headers, Authorization: `Bearer ${session.token}` },
    });
  }, [session]);

  // For staff, the one real branch they're scoped to. For hq_admin, null —
  // there isn't a single branch, the UI should show a network-wide label.
  const myBranch = branches?.role === 'staff' ? (branches.branches?.[0] ?? null) : null;

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, branches, myBranch, login, logout, authFetch, error, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
