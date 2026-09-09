// src/components/layout/Sidebar.jsx — Respond.io-style nav for Midas Bredasdorp
import React from 'react';
import { NavLink } from 'react-router-dom';
import { useMidas } from '../../context/MidasContext';
import { useAuth } from '../../auth/AuthContext';
import {
  LayoutDashboard, Inbox, Users, Megaphone, Workflow, BarChart3,
  Search, FileText, Settings, MapPin
} from 'lucide-react';

const navSections = [
  {
    label: 'Workspace',
    items: [
      { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/inbox', icon: Inbox, label: 'Inbox', badgeKey: 'open', badgeColor: 'primary' },
      { to: '/contacts', icon: Users, label: 'Contacts' },
    ],
  },
  {
    label: 'Engage',
    items: [
      { to: '/broadcasts', icon: Megaphone, label: 'Broadcasts' },
      { to: '/workflows', icon: Workflow, label: 'Workflows' },
      { to: '/reports', icon: BarChart3, label: 'Reports' },
    ],
  },
  {
    label: 'Parts Desk',
    items: [
      { to: '/parts-finder', icon: Search, label: 'Parts Finder' },
      { to: '/quotes', icon: FileText, label: 'Quotes', badgeKey: 'openQuotes', badgeColor: 'amber' },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/settings', icon: Settings, label: 'Channels & Settings' },
    ],
  },
];

export default function Sidebar() {
  const { kpis, quotes } = useMidas();
  const { user, myBranch } = useAuth();
  const badges = {
    open: kpis.openCount,
    openQuotes: quotes.filter(q => ['draft', 'sent'].includes(q.status)).length,
  };
  // Real logged-in branch identity, not the mock demo store — see the
  // 2026-09-09 fix in LESSONS.md (the sidebar was showing a hardcoded
  // branch name unrelated to who actually logged in).
  const branchName = user?.role === 'hq_admin' ? 'MIDAS HQ' : (myBranch?.name || 'Loading branch…');
  const branchSub = user?.role === 'hq_admin' ? 'All branches' : (myBranch?.region || user?.email || '');

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <img src="/brand/midas-logo-slogan.webp" alt="MIDAS — For the love of cars" className="brand-logo" />
        <span className="brand-descriptor">Connect · Social Inbox</span>
      </div>

      <div className="store-chip">
        <MapPin size={13} color="var(--brand-soft)" />
        <div>
          <div className="store-chip-name">{branchName}</div>
          <div className="store-chip-sub">{branchSub}</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navSections.map(section => (
          <div key={section.label}>
            <div className="nav-section-label">{section.label}</div>
            {section.items.map(item => {
              const count = item.badgeKey ? badges[item.badgeKey] : null;
              return (
                <NavLink key={item.to} to={item.to} end={item.to === '/'}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                  <item.icon size={15} style={{ flexShrink: 0 }} />
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {count > 0 && <span className={`nav-badge ${item.badgeColor || 'primary'}`}>{count}</span>}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-sync">
        <div className="sync-indicator">
          <div className="sync-dot" />
          <div className="sync-text"><strong>6 channels</strong> connected &amp; live</div>
        </div>
      </div>
    </aside>
  );
}
