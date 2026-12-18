// src/auth/RequireAuth.jsx — route guard. No dashboard access without a valid session.
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function RequireAuth({ children }) {
  const { session, checkingSession } = useAuth();
  const location = useLocation();
  if (checkingSession) return <main role="status">Checking your session…</main>;
  if (!session) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return children;
}
