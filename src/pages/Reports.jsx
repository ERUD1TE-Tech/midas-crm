// src/pages/Reports.jsx — Respond.io-style conversation analytics for Midas Bredasdorp
import React from 'react';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Clock, MessageSquare, CheckCircle2, Smile } from 'lucide-react';

const weekly = [
  { d: 'Mon', opened: 34, closed: 30 }, { d: 'Tue', opened: 41, closed: 38 },
  { d: 'Wed', opened: 38, closed: 40 }, { d: 'Thu', opened: 47, closed: 42 },
  { d: 'Fri', opened: 58, closed: 51 }, { d: 'Sat', opened: 44, closed: 46 },
  { d: 'Sun', opened: 12, closed: 13 },
];
const byChannel = [
  { channel: 'WhatsApp', value: 44, color: '#25D366' },
  { channel: 'Facebook', value: 21, color: '#1877F2' },
  { channel: 'Instagram', value: 15, color: '#E1306C' },
  { channel: 'Walk-in / Phone', value: 10, color: '#F59E0B' },
  { channel: 'TikTok', value: 6, color: '#F5631E' },
  { channel: 'Web / Email', value: 4, color: '#8B9BBD' },
];
const agents = [
  { name: 'Anmari (Counter)', handled: 186, resp: '2m', csat: 4.9 },
  { name: 'Ruan (Sales)', handled: 142, resp: '5m', csat: 4.7 },
  { name: 'Elna (Owner)', handled: 61, resp: '3m', csat: 4.8 },
];

const Tip = ({ active, payload, label }) => active && payload?.length ? (
  <div style={{ background: 'var(--surface-3)', border: '1px solid var(--b2)', borderRadius: 'var(--r-md)', padding: '9px 13px' }}>
    {label && <p style={{ color: 'var(--t3)', fontSize: 11, marginBottom: 4 }}>{label}</p>}
    {payload.map(p => <div key={p.name} style={{ fontSize: 12, color: 'var(--t1)', fontWeight: 700 }}>{p.name}: {p.value}</div>)}
  </div>
) : null;

export default function Reports() {
  const kpis = [
    { icon: MessageSquare, label: 'Conversations this week', value: '274', sub: '+12% vs last week', color: 'var(--brand)' },
    { icon: Clock, label: 'Avg first response', value: '3m 10s', sub: 'Target under 5m', color: 'var(--steel)' },
    { icon: CheckCircle2, label: 'Resolution rate', value: '94%', sub: 'Closed same day', color: 'var(--success)' },
    { icon: Smile, label: 'CSAT', value: '4.8 / 5', sub: '211 ratings', color: 'var(--amber)' },
  ];
  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <h2>Reports</h2>
          <p>How quickly you reply, where conversations come from, and how customers rate you</p>
        </div>
      </div>

      <div className="kpi-grid">
        {kpis.map(k => (
          <div key={k.label} className="kpi-card" style={{ '--kpi-color': k.color, '--kpi-color-bg': k.color + '22' }}>
            <div className="kpi-icon"><k.icon size={18} color={k.color} /></div>
            <div className="kpi-main">
              <div className="kpi-value">{k.value}</div>
              <div className="kpi-label">{k.label}</div>
              <div className="kpi-sub">{k.sub}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="chart-card mb-20">
        <div className="chart-header"><div><div className="chart-title">Conversations opened vs closed</div><div className="chart-sub">This week · Saturday is your busiest day</div></div></div>
        <ResponsiveContainer width="100%" height={230}>
          <AreaChart data={weekly} margin={{ top: 5, right: 10, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="op" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#F5631E" stopOpacity={0.3} /><stop offset="95%" stopColor="#F5631E" stopOpacity={0} /></linearGradient>
              <linearGradient id="cl" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#55B67A" stopOpacity={0.3} /><stop offset="95%" stopColor="#55B67A" stopOpacity={0} /></linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--b1)" />
            <XAxis dataKey="d" tick={{ fill: 'var(--t4)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: 'var(--t4)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip content={<Tip />} /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="opened" name="Opened" stroke="#F5631E" strokeWidth={2.5} fill="url(#op)" dot={false} />
            <Area type="monotone" dataKey="closed" name="Closed" stroke="#55B67A" strokeWidth={2.5} fill="url(#cl)" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid-2">
        <div className="chart-card">
          <div className="chart-header"><div><div className="chart-title">Where conversations come from</div><div className="chart-sub">Share by channel</div></div></div>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={byChannel} dataKey="value" nameKey="channel" cx="50%" cy="50%" innerRadius={60} outerRadius={98} paddingAngle={2}>
                {byChannel.map(c => <Cell key={c.channel} fill={c.color} stroke="var(--bg-card)" strokeWidth={2} />)}
              </Pie>
              <Tooltip content={<Tip />} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            {byChannel.map(c => <span key={c.channel} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--t3)' }}><span style={{ width: 9, height: 9, borderRadius: 2, background: c.color }} /> {c.channel} {c.value}%</span>)}
          </div>
        </div>

        <div className="chart-card">
          <div className="chart-header"><div><div className="chart-title">Team performance</div><div className="chart-sub">Conversations handled &amp; response time</div></div></div>
          <div className="table-wrapper" style={{ border: 'none', boxShadow: 'none' }}>
            <table>
              <thead><tr><th>Agent</th><th className="text-right">Handled</th><th className="text-right">Avg reply</th><th className="text-right">CSAT</th></tr></thead>
              <tbody>
                {agents.map(a => (
                  <tr key={a.name} style={{ cursor: 'default' }}>
                    <td className="td-primary">{a.name}</td>
                    <td className="text-right tnum">{a.handled}</td>
                    <td className="text-right tnum" style={{ color: 'var(--steel-soft)' }}>{a.resp}</td>
                    <td className="text-right tnum" style={{ color: 'var(--success-soft)', fontWeight: 700 }}>{a.csat} ★</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
