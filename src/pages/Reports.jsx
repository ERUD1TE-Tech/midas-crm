import React from 'react';
import { Clock, MessageSquare, CheckCircle2, Users } from 'lucide-react';
import { useMidas } from '../context/MidasContext';

export default function Reports() {
  const { enquiries, quotes } = useMidas();
  const messages = enquiries.flatMap(e => e.thread.map(m => ({ ...m, enquiry: e })));
  const inbound = messages.filter(m => m.dir === 'inbound');
  const answered = inbound.flatMap(m => {
    const reply = messages.find(r => r.enquiry.id === m.enquiry.id && r.dir === 'outbound' &&
      ['sent', 'delivered', 'read'].includes(r.status) && new Date(r.at) >= new Date(m.at));
    return reply ? [(new Date(reply.at) - new Date(m.at)) / 60000] : [];
  });
  const average = answered.length ? `${Math.round(answered.reduce((a,b)=>a+b,0)/answered.length)}m` : '—';
  const channels = Object.entries(inbound.reduce((a,m)=>({...a,[m.channel]:(a[m.channel]||0)+1}),{}));
  const metrics = [
    [MessageSquare, 'Conversations', enquiries.length],
    [Clock, 'Average first response', average],
    [CheckCircle2, 'Closed conversations', enquiries.filter(e=>e.status==='closed').length],
    [Users, 'Quotes', quotes.length],
  ];
  return <div className="page">
    <div className="page-header"><div className="page-header-left"><h2>Reports</h2><p>Live metrics from this branch’s saved conversations and quotes.</p></div></div>
    <div className="kpi-grid">{metrics.map(([Icon,label,value])=><div className="kpi-card" key={label}><div className="kpi-icon"><Icon size={18}/></div><div className="kpi-main"><div className="kpi-value">{value}</div><div className="kpi-label">{label}</div></div></div>)}</div>
    <div className="chart-card"><div className="chart-header"><div><div className="chart-title">Inbound messages by channel</div><div className="chart-sub">Calculated from persisted message history</div></div></div>
      {channels.length ? <div className="table-wrapper"><table><thead><tr><th>Channel</th><th className="text-right">Messages</th></tr></thead><tbody>{channels.map(([channel,count])=><tr key={channel}><td className="td-primary">{channel}</td><td className="text-right tnum">{count}</td></tr>)}</tbody></table></div>:<p>No inbound message data yet.</p>}
    </div>
  </div>;
}
