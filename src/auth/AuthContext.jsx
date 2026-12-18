// Browser session state. Credentials stay in an HttpOnly server cookie.
import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:8787' : '');
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [branches, setBranches] = useState(null);

  useEffect(() => {
    try { localStorage.removeItem('midas-connect-session-v1'); } catch { /* session cookie is unaffected */ }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/api/auth/session`, { credentials: 'include' })
      .then(async (response) => response.ok ? response.json() : null)
      .then((data) => { if (!cancelled) setSession(data ? { user: data.user } : null); })
      .catch(() => { if (!cancelled) setSession(null); })
      .finally(() => { if (!cancelled) setCheckingSession(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!session) { setBranches(null); return; }
    let cancelled = false;
    fetch(`${API_BASE}/api/branches/me`, { credentials: 'include' })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (!cancelled) setBranches(data); })
      .catch(() => { if (!cancelled) setBranches(null); });
    return () => { cancelled = true; };
  }, [session]);

  const login = useCallback(async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || `Login failed (HTTP ${response.status})`);
        return false;
      }
      setSession({ user: data.user });
      return true;
    } catch (err) {
      setError(`Could not reach the login server: ${err.message}`);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/api/auth/logout`, { method: 'POST', credentials: 'include' });
      if (!response.ok) {
        setError('Could not revoke this session. Check your connection and try signing out again.');
        return false;
      }
      setSession(null);
      setBranches(null);
      return true;
    } catch {
      setError('Could not revoke this session. Check your connection and try signing out again.');
      return false;
    }
  }, []);

  const authFetch = useCallback((path, options = {}) => {
    if (!session) return Promise.reject(new Error('Not authenticated'));
    return fetch(`${API_BASE}${path}`, {
      ...options,
      credentials: 'include',
      headers: { ...options.headers },
    }).then((response) => {
      if (response.status === 401) { setSession(null); setBranches(null); }
      return response;
    });
  }, [session]);

  const myBranch = branches?.role === 'staff' ? (branches.branches?.[0] ?? null) : null;
  return <AuthContext.Provider value={{ session, user: session?.user ?? null, branches, myBranch, login, logout, authFetch, error, loading, checkingSession }}>
    {children}
  </AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
