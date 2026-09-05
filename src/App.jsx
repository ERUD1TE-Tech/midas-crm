// src/App.jsx
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/layout/Sidebar';
import TopBar from './components/layout/TopBar';
import ToastStack from './components/layout/ToastStack';
import CommandPalette from './components/CommandPalette';
import { MidasProvider } from './context/MidasContext';
import { AuthProvider } from './auth/AuthContext';
import RequireAuth from './auth/RequireAuth';
import Login from './pages/Login';

import Dashboard from './pages/Dashboard';
import Inbox from './pages/Inbox';
import Contacts from './pages/Contacts';
import Broadcasts from './pages/Broadcasts';
import Workflows from './pages/Workflows';
import Reports from './pages/Reports';
import PartsFinder from './pages/PartsFinder';
import Quotes from './pages/Quotes';
import Settings from './pages/Settings';

function AppShell() {
  return (
    <MidasProvider>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/inbox" element={<Inbox />} />
            <Route path="/contacts" element={<Contacts />} />
            <Route path="/broadcasts" element={<Broadcasts />} />
            <Route path="/workflows" element={<Workflows />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/parts-finder" element={<PartsFinder />} />
            <Route path="/quotes" element={<Quotes />} />
            <Route path="/settings" element={<Settings />} />
            {/* legacy redirects */}
            <Route path="/enquiries" element={<Navigate to="/inbox" replace />} />
            <Route path="/customers" element={<Navigate to="/contacts" replace />} />
            <Route path="/analytics" element={<Navigate to="/reports" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
      <ToastStack />
      <CommandPalette />
    </MidasProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/*" element={<RequireAuth><AppShell /></RequireAuth>} />
      </Routes>
    </AuthProvider>
  );
}
