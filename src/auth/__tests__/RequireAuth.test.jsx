import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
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
  beforeEach(() => { localStorage.clear(); vi.restoreAllMocks(); });

  it('redirects to /login when there is no server session', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({}) });
    renderAt('/');
    expect(await screen.findByText('Login Page')).toBeTruthy();
    expect(screen.queryByText('Protected Dashboard')).toBeNull();
  });

  it('renders protected content after the server confirms a cookie session', async () => {
    global.fetch = vi.fn((url) => String(url).includes('/api/auth/session')
      ? Promise.resolve({ ok: true, json: async () => ({ user: { id: 'u1', displayName: 'X', role: 'staff', branchId: 'br-paarl' } }) })
      : Promise.resolve({ ok: true, json: async () => ({ role: 'staff', branches: [{ id: 'br-paarl' }] }) }));
    renderAt('/');
    expect(await screen.findByText('Protected Dashboard')).toBeTruthy();
  });
});
