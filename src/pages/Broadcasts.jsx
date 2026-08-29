// src/pages/Broadcasts.jsx — Respond.io-style bulk messaging for Midas Bredasdorp
import React, { useState } from 'react';
import { Megaphone, Send, Check, Clock, Users, Plus } from 'lucide-react';
import { channelMeta } from '../data/enquiries';
import { useMidas } from '../context/MidasContext';
import ChannelIcon from '../components/ChannelIcon';

const sent = [
  { id: 'b1', title: 'Winter battery check special', channel: 'whatsapp', audience: 'All contacts · 214', sentAt: '2026-07-15', delivered: 208, read: 176, replies: 31, status: 'sent' },
  { id: 'b2', title: 'New Autogear seat covers 🔥', channel: 'instagram', audience: 'Instagram followers', sentAt: '2026-07-11', delivered: 512, read: 402, replies: 47, status: 'sent' },
  { id: 'b3', title: 'Month-end oil & filter combo', channel: 'facebook', audience: 'Facebook · workshop segment', sentAt: '2026-07-08', delivered: 96, read: 71, replies: 14, status: 'sent' },
  { id: 'b4', title: 'Load-shedding? Inverter kits in stock', channel: 'sms', audience: 'Opted-in SMS · 180', sentAt: '2026-06-30', delivered: 174, read: 174, replies: 9, status: 'sent' },
];

const audiences = ['All contacts (214)', 'WhatsApp opted-in (168)', 'Workshop / trade (24)', 'Retail customers (156)', 'Never purchased (41)'];

export default function Broadcasts() {
  const { showToast } = useMidas();
  const [compose, setCompose] = useState(false);
  const [channel, setChannel] = useState('whatsapp');
  const [audience, setAudience] = useState(audiences[0]);
  const [msg, setMsg] = useState('');

  const rate = (n, d) => d ? Math.round((n / d) * 100) + '%' : '—';

  const doSend = () => {
    if (!msg.trim()) { showToast('Write a message first', 'error'); return; }
    showToast(`Broadcast queued to ${audience} via ${channelMeta[channel].label}`, 'success');
    setCompose(false); setMsg('');
  };

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <h2>Broadcasts</h2>
          <p>Send a promo or update to a group of customers — and see who opened and replied</p>
        </div>
        <button className="btn btn-primary" onClick={() => setCompose(true)}><Plus size={15} /> New Broadcast</button>
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
        <div className="kpi-card" style={{ '--kpi-color': 'var(--brand)', '--kpi-color-bg': 'var(--brand-faint)' }}><div className="kpi-icon"><Megaphone size={18} color="var(--brand)" /></div><div className="kpi-main"><div className="kpi-value tnum">{sent.length}</div><div className="kpi-label">Broadcasts this month</div></div></div>
        <div className="kpi-card" style={{ '--kpi-color': 'var(--steel)', '--kpi-color-bg': 'var(--steel-faint)' }}><div className="kpi-icon"><Users size={18} color="var(--steel)" /></div><div className="kpi-main"><div className="kpi-value tnum">990</div><div className="kpi-label">Messages delivered</div></div></div>
        <div className="kpi-card" style={{ '--kpi-color': 'var(--amber)', '--kpi-color-bg': 'var(--amber-faint)' }}><div className="kpi-icon"><Check size={18} color="var(--amber)" /></div><div className="kpi-main"><div className="kpi-value tnum">83%</div><div className="kpi-label">Average read rate</div></div></div>
        <div className="kpi-card" style={{ '--kpi-color': 'var(--success)', '--kpi-color-bg': 'var(--success-faint)' }}><div className="kpi-icon"><Send size={18} color="var(--success)" /></div><div className="kpi-main"><div className="kpi-value tnum">101</div><div className="kpi-label">Replies (new conversations)</div></div></div>
      </div>

      <div className="table-wrapper mt-8">
        <table>
          <thead><tr><th>Broadcast</th><th>Channel</th><th>Audience</th><th>Sent</th><th className="text-right">Delivered</th><th className="text-right">Read</th><th className="text-right">Replies</th></tr></thead>
          <tbody>
            {sent.map(b => (
              <tr key={b.id} style={{ cursor: 'default' }}>
                <td className="td-primary">{b.title}</td>
                <td><span className={`badge badge-${channelMeta[b.channel].cls}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><ChannelIcon channel={b.channel} size={12} /> {channelMeta[b.channel].label}</span></td>
                <td style={{ color: 'var(--t3)', fontSize: 12 }}>{b.audience}</td>
                <td style={{ color: 'var(--t4)', fontSize: 12 }}>{b.sentAt}</td>
                <td className="text-right tnum">{b.delivered}</td>
                <td className="text-right tnum" style={{ color: 'var(--amber-soft)' }}>{b.read} · {rate(b.read, b.delivered)}</td>
                <td className="text-right tnum" style={{ color: 'var(--success-soft)', fontWeight: 700 }}>{b.replies}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {compose && (
        <div className="modal-overlay" onClick={() => setCompose(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><div className="modal-title">New Broadcast</div><button className="btn btn-icon btn-ghost" onClick={() => setCompose(false)}>✕</button></div>
            <div className="input-group mb-16">
              <label className="input-label">Channel</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {['whatsapp', 'facebook', 'instagram', 'sms'].map(ch => (
                  <button key={ch} className={`btn btn-sm ${channel === ch ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setChannel(ch)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><ChannelIcon channel={ch} size={14} color={channel === ch ? '#fff' : undefined} /> {channelMeta[ch].label}</button>
                ))}
              </div>
            </div>
            <div className="input-group mb-16">
              <label className="input-label">Audience</label>
              <select className="select" value={audience} onChange={e => setAudience(e.target.value)}>{audiences.map(a => <option key={a}>{a}</option>)}</select>
            </div>
            <div className="input-group mb-16">
              <label className="input-label">Message</label>
              <textarea className="input" style={{ minHeight: 110 }} placeholder="e.g. 🔋 Free battery check this Saturday at Midas Bredasdorp — pop in before 13:00!" value={msg} onChange={e => setMsg(e.target.value)} />
              <span style={{ fontSize: 11, color: 'var(--t5)' }}>{msg.length} characters · replies land back in your Inbox</span>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setCompose(false)}><Clock size={14} /> Save draft</button>
              <button className="btn btn-primary" onClick={doSend}><Send size={14} /> Send broadcast</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
