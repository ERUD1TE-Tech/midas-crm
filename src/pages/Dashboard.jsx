// src/pages/Dashboard.jsx — Respond.io-style snapshot for Midas Bredasdorp
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Inbox, Clock, CheckCircle2, ArrowRight, MessageSquare, TrendingUp, TrendingDown } from 'lucide-react';
import { channelMeta } from '../data/enquiries';
import { useMidas } from '../context/MidasContext';
import { useAuth } from '../auth/AuthContext';
import ChannelIcon from '../components/ChannelIcon';

// Tiny inline sparkline — deterministic per-tile 7-point trend
function Sparkline({ points, color }) {
  const w = 72, h = 30, max = Math.max(...points), min = Math.min(...points);
  const span = max - min || 1;
  const step = w / (points.length - 1);
  const coords = points.map((p, i) => [i * step, h - ((p - min) / span) * (h - 4) - 2]);
  const line = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `0,${h} ${line} ${w},${h}`;
  const id = 'sg' + color.replace(/[^a-z0-9]/gi, '');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="kpi-spark" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${id})`} />
      <polyline points={line} fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={coords[coords.length - 1][0]} cy={coords[coords.length - 1][1]} r="2.4" fill={color} />
    </svg>
  );
}

const channels = [
  { key: 'whatsapp', label: 'WhatsApp Business' },
  { key: 'facebook', label: 'Facebook Messenger' },
  { key: 'instagram', label: 'Instagram DM' },
  { key: 'tiktok', label: 'TikTok' },
  { key: 'email', label: 'Email' },
  { key: 'webchat', label: 'Website Chat' },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { enquiries, showToast } = useMidas();
  const { user, myBranch } = useAuth();
  const greetingName = user?.role === 'hq_admin' ? 'MIDAS HQ' : (myBranch?.name || user?.displayName || 'there');

  const open = enquiries.filter(e => e.status === 'open');
  const pending = enquiries.filter(e => e.status === 'pending');
  const unassigned = enquiries.filter(e => !e.assignedTo && e.status !== 'closed');
  const needReply = enquiries.filter(e => e.status !== 'closed' && e.thread[e.thread.length - 1]?.dir === 'inbound');

  const kpis = [
    { label: 'Open conversations', value: open.length, sub: `${unassigned.length} unassigned`, icon: Inbox, color: '#F5631E', trend: +12, spark: [4, 6, 5, 7, 6, 8, open.length || 8], to: '/inbox' },
    { label: 'Awaiting your reply', value: needReply.length, sub: 'oldest 14m ago', icon: MessageSquare, color: '#E05252', trend: -8, invert: true, spark: [9, 7, 8, 6, 7, 5, needReply.length || 7], to: '/inbox' },
    { label: 'Snoozed / pending', value: pending.length, sub: 'due today', icon: Clock, color: '#D8973E', trend: 0, spark: [3, 2, 3, 2, 3, 2, pending.length || 2], to: '/inbox' },
    { label: 'Avg first response', value: '3m', sub: 'target under 5m', icon: CheckCircle2, color: '#63B37A', trend: -21, invert: true, spark: [8, 7, 6, 5, 4, 4, 3], to: '/reports' },
  ];

  return (
    <div className="page">
      <div className="pane-hero">
        <div className="pane-hero-content">
          <h3>Good morning, {greetingName} 👋</h3>
          <p>Every message from your customers — WhatsApp, Facebook, Instagram, TikTok, email and your website — lands right here. Reply from one place, and never let a sale slip through the cracks.</p>
          <p style={{ marginTop: 8, color: 'var(--brand-soft)', fontWeight: 700, fontStyle: 'italic' }}>For the love of cars.</p>
        </div>
        <div className="pane-channels">
          {channels.slice(0, 6).map(ch => (
            <div key={ch.key} className="tooltip-wrap" onClick={() => navigate('/inbox')}>
              <div className="pane-ch-icon" style={{ background: channelMeta[ch.key].color + '22', border: `1px solid ${channelMeta[ch.key].color}44` }}>
                <ChannelIcon channel={ch.key} size={20} />
                <span className="live-dot" />
              </div>
              <div className="tooltip">{ch.label} — connected</div>
            </div>
          ))}
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => navigate('/inbox')}>Open Inbox <ArrowRight size={12} /></button>
      </div>

      <div className="kpi-grid">
        {kpis.map(k => {
          // "good" direction: for reply-time / waiting metrics a drop is good (invert)
          const good = k.invert ? k.trend < 0 : k.trend > 0;
          const trendCls = k.trend === 0 ? 'flat' : good ? 'up' : 'down';
          const TrendIcon = k.trend === 0 ? null : k.trend > 0 ? TrendingUp : TrendingDown;
          return (
            <div key={k.label} className="kpi-card pointer" style={{ '--kpi-color': k.color, '--kpi-color-bg': k.color + '22' }} onClick={() => navigate(k.to)}>
              <div className="kpi-icon"><k.icon size={18} color={k.color} /></div>
              <div className="kpi-main">
                <div className="kpi-value-row">
                  <span className="kpi-value">{k.value}</span>
                  {k.trend !== 0 && (
                    <span className={`kpi-trend ${trendCls}`}>{TrendIcon && <TrendIcon size={11} />}{Math.abs(k.trend)}%</span>
                  )}
                </div>
                <div className="kpi-label">{k.label}</div>
                <div className="kpi-sub">{k.sub}</div>
              </div>
              <Sparkline points={k.spark} color={k.color} />
            </div>
          );
        })}
      </div>

      <div className="grid-2 mt-20">
        {/* needs a reply */}
        <div className="glass-widget">
          <div className="widget-header">
            <div className="widget-title"><span className="dot" /> Waiting for a reply</div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/inbox')}>Open Inbox <ArrowRight size={12} /></button>
          </div>
          <div className="activity-feed">
            {needReply.slice(0, 6).map(e => (
              <div key={e.id} className="activity-item" onClick={() => navigate('/inbox')}>
                <div className="conv-avatar" style={{ width: 34, height: 34, fontSize: 11, background: e.avatarColor + '22', color: e.avatarColor }}>
                  {e.initials}<span className="conv-chan" style={{ background: channelMeta[e.channel]?.color }}><ChannelIcon channel={e.channel} size={10} color="#fff" /></span>
                </div>
                <div className="activity-body">
                  <div className="name">{e.customerName}</div>
                  <div className="msg">{e.thread[e.thread.length - 1]?.text}</div>
                  <div style={{ fontSize: 11, color: 'var(--t5)', marginTop: 3 }}>{new Date(e.lastActivity).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })} · {e.assignedTo ? e.assignedTo.split(' ')[0] : 'Unassigned'}</div>
                </div>
              </div>
            ))}
            {needReply.length === 0 && <div className="empty-state"><div className="empty-icon"><CheckCircle2 size={24} color="var(--success)" /></div><h4>Inbox zero 🎉</h4><p>No customers waiting right now.</p></div>}
          </div>
        </div>

        {/* channel status */}
        <div className="glass-widget">
          <div className="widget-header">
            <div className="widget-title"><MessageSquare size={14} color="var(--brand)" /> Connected channels</div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/settings')}>Manage <ArrowRight size={12} /></button>
          </div>
          <div style={{ padding: '6px 0' }}>
            {channels.map(ch => {
              const count = enquiries.filter(e => e.channel === ch.key).length;
              return (
                <div key={ch.key} style={{ padding: '11px 20px', borderBottom: '1px solid var(--b1)', display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }} onClick={() => navigate('/inbox')}>
                  <span style={{ width: 32, height: 32, borderRadius: 8, background: channelMeta[ch.key].color + '1e', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><ChannelIcon channel={ch.key} size={18} /></span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--t1)' }}>{ch.label}</div>
                    <div style={{ fontSize: 11, color: 'var(--t5)' }} className="tnum">{count} conversation{count !== 1 ? 's' : ''}</div>
                  </div>
                  <span className="connection-status connected"><span className="connection-status-dot" /> Live</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
