import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Inbox, MessageSquare } from 'lucide-react';
import { channelMeta } from '../config/channels';
import { useMidas } from '../context/MidasContext';
import { useAuth } from '../auth/AuthContext';
import ChannelIcon from '../components/ChannelIcon';

export default function Dashboard() {
  const navigate = useNavigate();
  const { enquiries = [], channelStatus = {} } = useMidas();
  const { user, myBranch } = useAuth();
  const greetingName = user?.role === 'hq_admin' ? 'MIDAS HQ' : (myBranch?.name || user?.displayName || 'there');
  const open = enquiries.filter((item) => item.status === 'open');
  const pending = enquiries.filter((item) => item.status === 'pending');
  const needReply = enquiries.filter((item) => item.status !== 'closed' && item.thread?.at(-1)?.dir === 'inbound');
  const responseTimes = enquiries.flatMap((item) => {
    const inbound = item.thread?.find((message) => message.dir === 'inbound');
    const reply = inbound && item.thread.find((message) => message.dir === 'outbound' && ['sent', 'delivered', 'read'].includes(message.status) && new Date(message.at) >= new Date(inbound.at));
    const minutes = reply && (new Date(reply.at) - new Date(inbound.at)) / 60000;
    return Number.isFinite(minutes) && minutes >= 0 ? [minutes] : [];
  });
  const average = responseTimes.length ? `${Math.round(responseTimes.reduce((sum, value) => sum + value, 0) / responseTimes.length)}m` : '—';
  const channels = [...new Set([...Object.keys(channelStatus), ...enquiries.map((item) => item.channel)])].filter((key) => channelMeta[key]);
  const configured = (key) => channelStatus[key]?.bound > 0 && channelStatus[key].configured === channelStatus[key].bound;
  const kpis = [
    { label: 'Open conversations', value: open.length, sub: `${open.filter((item) => !item.assignedTo).length} unassigned`, icon: Inbox, color: '#F5631E', to: '/inbox' },
    { label: 'Awaiting a reply', value: needReply.length, sub: 'Based on latest message direction', icon: MessageSquare, color: '#E05252', to: '/inbox' },
    { label: 'Pending conversations', value: pending.length, sub: 'Currently marked pending', icon: Clock, color: '#D8973E', to: '/inbox' },
    { label: 'Average first response', value: average, sub: `${responseTimes.length} conversations with a recorded reply`, icon: CheckCircle2, color: '#63B37A', to: '/reports' },
  ];
  return <div className="page">
    <div className="pane-hero"><div className="pane-hero-content"><h3>Good morning, {greetingName} 👋</h3><p>Current branch conversation activity from the CRM.</p><p style={{ marginTop: 8, color: 'var(--brand-soft)', fontWeight: 700, fontStyle: 'italic' }}>For the love of cars.</p></div><div className="pane-channels">{channels.map((key) => <div key={key} className="tooltip-wrap" onClick={() => navigate('/inbox')}><div className="pane-ch-icon" style={{ background: `${channelMeta[key].color}22`, border: `1px solid ${channelMeta[key].color}44` }}><ChannelIcon channel={key} size={20} />{configured(key) && <span className="live-dot" />}</div><div className="tooltip">{channelMeta[key].label} · {configured(key) ? 'configured' : 'setup needed'}</div></div>)}</div><button className="btn btn-primary btn-sm" onClick={() => navigate('/inbox')}>Open Inbox <ArrowRight size={12} /></button></div>
    <div className="kpi-grid">{kpis.map((item) => <div key={item.label} className="kpi-card pointer" style={{ '--kpi-color': item.color, '--kpi-color-bg': `${item.color}22` }} onClick={() => navigate(item.to)}><div className="kpi-icon"><item.icon size={18} color={item.color} /></div><div className="kpi-main"><div className="kpi-value-row"><span className="kpi-value">{item.value}</span></div><div className="kpi-label">{item.label}</div><div className="kpi-sub">{item.sub}</div></div></div>)}</div>
    <div className="grid-2 mt-20"><section className="glass-widget"><div className="widget-header"><div className="widget-title"><span className="dot" /> Waiting for a reply</div><button className="btn btn-ghost btn-sm" onClick={() => navigate('/inbox')}>Open Inbox <ArrowRight size={12} /></button></div><div className="activity-feed">{needReply.slice(0, 6).map((item) => <div key={item.id} className="activity-item" onClick={() => navigate('/inbox')}><div className="conv-avatar" style={{ width: 34, height: 34, fontSize: 11, background: `${item.avatarColor || '#777'}22`, color: item.avatarColor || '#777' }}>{item.initials}<span className="conv-chan" style={{ background: channelMeta[item.channel]?.color }}><ChannelIcon channel={item.channel} size={10} color="#fff" /></span></div><div className="activity-body"><div className="name">{item.customerName}</div><div className="msg">{item.thread?.at(-1)?.text}</div><div style={{ fontSize: 11, color: 'var(--t5)', marginTop: 3 }}>{item.assignedTo || 'Unassigned'}</div></div></div>)}{!needReply.length && <div className="empty-state"><div className="empty-icon"><CheckCircle2 size={24} color="var(--success)" /></div><h4>No conversations awaiting a reply</h4></div>}</div></section>
    <section className="glass-widget"><div className="widget-header"><div className="widget-title"><MessageSquare size={14} color="var(--brand)" /> Channel activity</div><button className="btn btn-ghost btn-sm" onClick={() => navigate('/settings')}>Settings <ArrowRight size={12} /></button></div><div style={{ padding: '6px 0' }}>{channels.map((key) => { const count = enquiries.filter((item) => item.channel === key).length; return <div key={key} style={{ padding: '11px 20px', borderBottom: '1px solid var(--b1)', display: 'flex', alignItems: 'center', gap: 12 }}><span style={{ width: 32, height: 32, borderRadius: 8, background: `${channelMeta[key].color}1e`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><ChannelIcon channel={key} size={18} /></span><div style={{ flex: 1 }}><div style={{ fontSize: 13, fontWeight: 600, color: 'var(--t1)' }}>{channelMeta[key].label}</div><div style={{ fontSize: 11, color: 'var(--t5)' }}>{count} conversation{count === 1 ? '' : 's'}</div></div><span className={`connection-status ${configured(key) ? 'connected' : 'pending'}`}><span className="connection-status-dot" />{configured(key) ? 'Configured' : 'Setup needed'}</span></div>; })}{!channels.length && <div className="empty-state"><h4>No channel activity yet</h4><p>Channel activity appears when conversations arrive.</p></div>}</div></section></div>
  </div>;
}
