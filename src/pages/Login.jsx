// src/pages/Login.jsx — the one universal login screen for every branch.
// Same form regardless of which franchise the user belongs to; the backend
// (server/routes/tenant.js) decides what they see next based on their
// account's branch_id, enforced by Postgres RLS. See docs/MULTI_TENANCY.md.
import React, { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { LogIn, Mail, Lock, AlertCircle } from 'lucide-react';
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
    <div className="login-shell">
      <div className="login-stack">
        <img src="/brand/midas-logo-slogan.webp" alt="MIDAS" className="login-brand-logo" />

        <div className="login-brand-eyebrow"><span className="dot" /> Multi-branch platform</div>

        <form onSubmit={submit} className="login-form-wrap">
          <div className="input-group mb-16">
            <label className="input-label">Email</label>
            <div className="input-icon-wrap">
              <Mail size={15} className="icon" />
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@yourbranch.midasconnect.demo" autoFocus required />
            </div>
          </div>
          <div className="input-group mb-20">
            <label className="input-label">Password</label>
            <div className="input-icon-wrap">
              <Lock size={15} className="icon" />
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••" required />
            </div>
          </div>

          {error && (
            <div className="login-form-error"><AlertCircle size={14} /> {error}</div>
          )}

          <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
            <LogIn size={14} /> {loading ? 'Signing in…' : 'Sign in'}
          </button>

          <div className="login-form-footer">For the love of cars — MIDAS Connect</div>
        </form>
      </div>
    </div>
  );
}
