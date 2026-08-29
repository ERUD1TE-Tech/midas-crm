// src/components/CommandPalette.jsx — global ⌘K / Ctrl-K search across the CRM.
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, LayoutDashboard, Inbox, FileText, Users, Megaphone, Workflow,
  BarChart3, Settings, Package, Wrench, User, CornerDownLeft
} from 'lucide-react';
import { useMidas } from '../context/MidasContext';
import { parts } from '../data/catalogue';

const pages = [
  { icon: LayoutDashboard, label: 'Dashboard', to: '/', kind: 'Page' },
  { icon: Inbox, label: 'Inbox', to: '/inbox', kind: 'Page' },
  { icon: Users, label: 'Contacts', to: '/contacts', kind: 'Page' },
  { icon: Megaphone, label: 'Broadcasts', to: '/broadcasts', kind: 'Page' },
  { icon: Workflow, label: 'Workflows', to: '/workflows', kind: 'Page' },
  { icon: BarChart3, label: 'Reports', to: '/reports', kind: 'Page' },
  { icon: Search, label: 'Parts Finder', to: '/parts-finder', kind: 'Page' },
  { icon: FileText, label: 'Quotes', to: '/quotes', kind: 'Page' },
  { icon: Settings, label: 'Channels & Settings', to: '/settings', kind: 'Page' },
];

export default function CommandPalette() {
  const navigate = useNavigate();
  const { customers, orders, quotes, enquiries } = useMidas();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(o => !o); }
      if (e.key === 'Escape') setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('open-command', onOpen);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('open-command', onOpen); };
  }, []);

  useEffect(() => { if (open) { setQ(''); setSel(0); setTimeout(() => inputRef.current?.focus(), 20); } }, [open]);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    const out = [];
    const push = (arr) => arr.forEach(r => out.push(r));
    if (!term) { push(pages.map(p => ({ ...p }))); return out.slice(0, 8); }

    push(pages.filter(p => p.label.toLowerCase().includes(term)).map(p => ({ ...p })));
    push(enquiries.filter(e => e.ref.toLowerCase().includes(term) || e.customerName.toLowerCase().includes(term) || e.subject.toLowerCase().includes(term))
      .slice(0, 5).map(e => ({ icon: Inbox, label: e.customerName, sub: e.subject, kind: 'Chat', to: '/inbox' })));
    push(customers.filter(c => c.name.toLowerCase().includes(term) || (c.accountNo || '').toLowerCase().includes(term))
      .slice(0, 5).map(c => ({ icon: c.type === 'trade' ? Wrench : User, label: c.name, sub: c.type === 'trade' ? c.accountNo : c.email, kind: c.type === 'trade' ? 'Trade' : 'Contact', to: '/contacts' })));
    push(parts.filter(p => p.name.toLowerCase().includes(term) || p.partNo.toLowerCase().includes(term) || p.brand.toLowerCase().includes(term))
      .slice(0, 6).map(p => ({ icon: Package, label: p.name, sub: `${p.brand} · ${p.partNo}`, kind: 'Part', to: '/parts-finder' })));
    push(quotes.filter(x => x.id.toLowerCase().includes(term) || x.customerName.toLowerCase().includes(term))
      .slice(0, 4).map(x => ({ icon: FileText, label: x.id, sub: x.customerName, kind: 'Quote', to: '/quotes' })));
    return out.slice(0, 18);
  }, [q, customers, orders, quotes, enquiries]);

  useEffect(() => { setSel(0); }, [q]);
  if (!open) return null;

  const go = (r) => { if (r?.to) { navigate(r.to); setOpen(false); } };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(s + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(s - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); go(results[sel]); }
  };

  return (
    <div className="cmdk-overlay" onClick={() => setOpen(false)}>
      <div className="cmdk" onClick={e => e.stopPropagation()}>
        <div className="cmdk-input">
          <Search size={17} color="var(--t4)" />
          <input ref={inputRef} value={q} onChange={e => setQ(e.target.value)} onKeyDown={onKeyDown}
            placeholder="Search parts, customers, orders, quotes, enquiries…" />
          <kbd>ESC</kbd>
        </div>
        <div className="cmdk-list">
          {results.length === 0 && <div className="cmdk-empty">No matches for “{q}”.</div>}
          {results.map((r, i) => (
            <button key={i} className={`cmdk-row ${i === sel ? 'active' : ''}`} onMouseEnter={() => setSel(i)} onClick={() => go(r)}>
              <span className="cmdk-ic"><r.icon size={15} /></span>
              <span className="cmdk-main">
                <span className="cmdk-label">{r.label}</span>
                {r.sub && <span className="cmdk-sub">{r.sub}</span>}
              </span>
              <span className="cmdk-kind">{r.kind}</span>
              {i === sel && <CornerDownLeft size={13} color="var(--t4)" />}
            </button>
          ))}
        </div>
        <div className="cmdk-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
          <span><kbd>↵</kbd> open</span>
          <span className="cmdk-brand">MIDAS Connect</span>
        </div>
      </div>
    </div>
  );
}
