import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../AuthContext.jsx';
import RequireAuth from '../RequireAuth.jsx';

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route path="/" element={<RequireAuth><div>Protected Dashboard</div></RequireAuth>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('RequireAuth', () => {
  beforeEach(() => localStorage.clear());

  it('redirects to /login when there is no session', () => {
    renderAt('/');
    expect(screen.getByText('Login Page')).toBeTruthy();
    expect(screen.queryByText('Protected Dashboard')).toBeNull();
  });

  it('renders the protected content when a session exists', () => {
    localStorage.setItem('midas-connect-session-v1', JSON.stringify({
      token: 'tok', user: { id: 'u1', displayName: 'X', role: 'staff', branchId: 'br-paarl' },
    }));
    renderAt('/');
    expect(screen.getByText('Protected Dashboard')).toBeTruthy();
  });
});
