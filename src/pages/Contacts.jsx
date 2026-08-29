// src/pages/Contacts.jsx — Respond.io-style contact database (everyone who messaged the store)
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Car, Tag, X, MessageSquare, Wrench, User, Search } from 'lucide-react';
import { channelMeta } from '../data/enquiries';
import { useMidas } from '../context/MidasContext';
import ChannelIcon from '../components/ChannelIcon';

const lifecycleOf = (stage) => stage === 'won' ? { label: 'Customer', cls: 'badge-success' }
  : stage === 'lost' ? { label: 'Closed', cls: 'badge-neutral' }
  : stage === 'quoted' || stage === 'quoting' ? { label: 'Opportunity', cls: 'badge-warning' }
  : { label: 'Lead', cls: 'badge-primary' };

export default function Contacts() {
  const navigate = useNavigate();
  const { enquiries, customers } = useMidas();
  const [q, setQ] = useState('');
  const [chan, setChan] = useState('all');
  const [open, setOpen] = useState(null);

  // Build one contact per person from conversations, enriched with any trade account.
  const contacts = useMemo(() => {
    const byName = {};
    enquiries.forEach(e => {
      const key = e.customerName;
      if (!byName[key]) byName[key] = { name: key, initials: e.initials, color: e.avatarColor, channels: new Set(), convos: [], vehicle: e.vehicle, tags: new Set(), stage: e.stage, lastAt: e.lastActivity, customerId: e.customerId };
      const c = byName[key];
      c.channels.add(e.channel);
      c.convos.push(e);
      (e.tags || []).forEach(t => c.tags.add(t));
      if (e.vehicle?.make) c.vehicle = e.vehicle;
      if (new Date(e.lastActivity) > new Date(c.lastAt)) { c.lastAt = e.lastActivity; c.stage = e.stage; }
    });
    return Object.values(byName).map(c => {
      const acct = customers.find(x => x.id === c.customerId);
      return { ...c, channels: [...c.channels], tags: [...c.tags], type: acct?.type || 'retail', accountNo: acct?.accountNo, phone: acct?.phone, email: acct?.email };
    }).sort((a, b) => new Date(b.lastAt) - new Date(a.lastAt));
  }, [enquiries, customers]);

  const filtered = contacts.filter(c => {
    if (chan !== 'all' && !c.channels.includes(chan)) return false;
    if (q && !c.name.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });
  const sel = contacts.find(c => c.name === open);
  const channels = ['all', 'whatsapp', 'facebook', 'instagram', 'tiktok', 'email', 'webchat'];

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <h2>Contacts</h2>
          <p>{contacts.length} people have messaged Midas Bredasdorp · merged across every channel</p>
        </div>
        <div className="input-icon-wrap" style={{ width: 260 }}>
          <Search size={15} className="icon" />
          <input className="input" placeholder="Search contacts…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
        {channels.map(c => (
          <button key={c} className={`btn btn-sm ${chan === c ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setChan(c)}>
            {c === 'all' ? 'All channels' : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><ChannelIcon channel={c} size={14} color={chan === c ? '#fff' : undefined} /> {channelMeta[c].label}</span>}
          </button>
        ))}
      </div>

      <div className="table-wrapper">
        <table>
          <thead><tr><th>Contact</th><th>Channels</th><th>Lifecycle</th><th>Vehicle</th><th>Tags</th><th>Last contact</th></tr></thead>
          <tbody>
            {filtered.map(c => {
              const lc = lifecycleOf(c.stage);
              return (
                <tr key={c.name} onClick={() => setOpen(c.name)}>
                  <td className="td-primary">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="conv-avatar" style={{ width: 32, height: 32, fontSize: 11, background: c.color + '22', color: c.color }}>{c.initials}</div>
                      <div>
                        <div>{c.name}</div>
                        {c.type === 'trade' && <div style={{ fontSize: 10.5, color: 'var(--brand-soft)' }}><Wrench size={9} /> Trade · {c.accountNo}</div>}
                      </div>
                    </div>
                  </td>
                  <td><div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>{c.channels.map(ch => <span key={ch} title={channelMeta[ch].label} style={{ display: 'inline-flex' }}><ChannelIcon channel={ch} size={15} /></span>)}</div></td>
                  <td><span className={`badge ${lc.cls}`}>{lc.label}</span></td>
                  <td style={{ color: 'var(--t3)', fontSize: 12 }}>{c.vehicle?.make ? `${c.vehicle.make} ${c.vehicle.model} ${c.vehicle.year}` : '—'}</td>
                  <td><div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>{c.tags.slice(0, 2).map(t => <span key={t} className="badge badge-neutral">{t}</span>)}</div></td>
                  <td style={{ color: 'var(--t4)', fontSize: 12 }}>{new Date(c.lastAt).toLocaleDateString('en-ZA', { day: '2-digit', month: 'short' })}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {sel && (
        <div className="modal-overlay" onClick={() => setOpen(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', gap: 13, alignItems: 'center' }}>
                <div className="conv-avatar" style={{ width: 46, height: 46, fontSize: 16, background: sel.color + '22', color: sel.color }}>{sel.initials}</div>
                <div>
                  <div className="modal-title">{sel.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--t4)', marginTop: 3 }}>{sel.phone || sel.email || 'Reachable on ' + sel.channels.map(c => channelMeta[c].label).join(', ')}</div>
                </div>
              </div>
              <button className="btn btn-icon btn-ghost" onClick={() => setOpen(null)}><X size={16} /></button>
            </div>

            <div className="grid-3 mb-20">
              <div className="card card-p-sm"><div style={{ fontSize: 10, color: 'var(--t5)', textTransform: 'uppercase' }}>Lifecycle</div><div style={{ marginTop: 5 }}><span className={`badge ${lifecycleOf(sel.stage).cls}`}>{lifecycleOf(sel.stage).label}</span></div></div>
              <div className="card card-p-sm"><div style={{ fontSize: 10, color: 'var(--t5)', textTransform: 'uppercase' }}>Conversations</div><div style={{ fontSize: 15, fontWeight: 800, marginTop: 3 }} className="tnum">{sel.convos.length}</div></div>
              <div className="card card-p-sm"><div style={{ fontSize: 10, color: 'var(--t5)', textTransform: 'uppercase' }}>Vehicle</div><div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 5 }}>{sel.vehicle?.make ? `${sel.vehicle.make} ${sel.vehicle.model}` : '—'}</div></div>
            </div>

            <div className="cp-label">Reachable on</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 18 }}>
              {sel.channels.map(ch => <span key={ch} className={`badge badge-${channelMeta[ch].cls}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><ChannelIcon channel={ch} size={12} /> {channelMeta[ch].label}</span>)}
            </div>

            <div className="cp-label">Conversation history</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {sel.convos.map(cv => (
                <div key={cv.id} className="card card-p-sm pointer" style={{ display: 'flex', alignItems: 'center', gap: 10 }} onClick={() => navigate('/inbox')}>
                  <ChannelIcon channel={cv.channel} size={15} />
                  <span style={{ flex: 1, fontSize: 12.5, color: 'var(--t2)' }} className="truncate">{cv.subject}</span>
                  <span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>{cv.status}</span>
                </div>
              ))}
            </div>
            <button className="btn btn-primary w-full mt-16" onClick={() => navigate('/inbox')}><MessageSquare size={14} /> Open in Inbox</button>
          </div>
        </div>
      )}
    </div>
  );
}
