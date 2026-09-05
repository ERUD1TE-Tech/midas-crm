// src/pages/Login.jsx — the one universal login screen for every branch.
// Same form regardless of which franchise the user belongs to; the backend
// (server/routes/tenant.js) decides what they see next based on their
// account's branch_id, enforced by Postgres RLS. See docs/MULTI_TENANCY.md.
import React, { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

export default function Login() {
  const { session, login, error, loading } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (session) {
    const from = location.state?.from || '/';
    return <Navigate to={from} replace />;
  }

  const submit = async (e) => {
    e.preventDefault();
    await login(email, password);
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--surface-0, #100F0E)', padding: 20,
    }}>
      <form onSubmit={submit} style={{
        width: 360, background: 'var(--surface-1, #171614)', borderRadius: 14,
        padding: 32, border: '1px solid var(--border, #2a2925)',
      }}>
        <img src="/brand/midas-logo-slogan.webp" alt="MIDAS" style={{ height: 40, marginBottom: 24 }} />
        <h2 style={{ color: 'var(--t1, #fff)', fontSize: 20, marginBottom: 4 }}>Sign in</h2>
        <p style={{ color: 'var(--t4, #999)', fontSize: 13, marginBottom: 24 }}>
          One login for every branch — you'll see your own branch's dashboard.
        </p>

        <div className="input-group mb-16">
          <label className="input-label">Email</label>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="staff@yourbranch.midasconnect.demo" autoFocus required />
        </div>
        <div className="input-group mb-16">
          <label className="input-label">Password</label>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••" required />
        </div>

        {error && (
          <div style={{ color: 'var(--danger, #EF4444)', fontSize: 12.5, marginBottom: 16 }}>{error}</div>
        )}

        <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
          <LogIn size={14} /> {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
