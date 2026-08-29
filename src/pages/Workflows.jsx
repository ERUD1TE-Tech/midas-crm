// src/pages/Workflows.jsx — Respond.io-style automation for Midas Bredasdorp
import React, { useState } from 'react';
import { Workflow, Zap, Clock, MessageSquare, UserPlus, Tag, Star, ArrowRight, Plus, X } from 'lucide-react';
import { channelMeta } from '../data/enquiries';
import { useMidas } from '../context/MidasContext';
import ChannelIcon from '../components/ChannelIcon';

const initial = [
  { id: 'w1', name: 'Instant greeting & auto-reply', icon: MessageSquare, trigger: 'New message on any channel', steps: ['Reply within 5s with a friendly greeting', 'Ask for the vehicle make/model/year'], channel: 'whatsapp', runs: 1284, active: true },
  { id: 'w2', name: 'After-hours responder', icon: Clock, trigger: 'Message received outside 07:30–17:30', steps: ['Send trading hours + “we’ll reply first thing”', 'Mark conversation Pending'], channel: 'facebook', runs: 342, active: true },
  { id: 'w3', name: 'Battery enquiry → hold stock', icon: Zap, trigger: 'Message contains “battery”', steps: ['Send free-battery-check message', 'Tag conversation “battery”', 'Assign to Counter'], channel: 'whatsapp', runs: 96, active: true },
  { id: 'w4', name: 'Route trade accounts to Ruan', icon: UserPlus, trigger: 'Contact is a trade account', steps: ['Assign to Ruan (Sales)', 'Tag “trade”'], channel: 'email', runs: 71, active: true },
  { id: 'w5', name: 'Quote follow-up (24h)', icon: Tag, trigger: 'Quote sent, no reply after 24h', steps: ['Send “still keen? happy to hold the parts” message'], channel: 'whatsapp', runs: 58, active: false },
  { id: 'w6', name: 'Ask for a Google review', icon: Star, trigger: 'Conversation closed & marked “Customer”', steps: ['Wait 1 day', 'Send review link + thank-you'], channel: 'sms', runs: 44, active: true },
];

const newChannels = ['whatsapp', 'facebook', 'instagram', 'tiktok', 'email', 'sms'];

export default function Workflows() {
  const { showToast } = useMidas();
  const [flows, setFlows] = useState(initial);
  const [compose, setCompose] = useState(false);
  const [form, setForm] = useState({ name: '', trigger: '', action: '', channel: 'whatsapp' });
  const toggle = (id) => { setFlows(prev => prev.map(f => f.id === id ? { ...f, active: !f.active } : f)); const f = flows.find(x => x.id === id); showToast(`${f.name} ${f.active ? 'paused' : 'activated'}`, 'info'); };
  const activeCount = flows.filter(f => f.active).length;

  const createFlow = () => {
    if (!form.name.trim() || !form.trigger.trim() || !form.action.trim()) { showToast('Fill in name, trigger and action', 'error'); return; }
    const flow = { id: 'w' + (flows.length + 1), name: form.name.trim(), icon: Zap, trigger: form.trigger.trim(), steps: [form.action.trim()], channel: form.channel, runs: 0, active: true };
    setFlows(prev => [flow, ...prev]);
    setCompose(false); setForm({ name: '', trigger: '', action: '', channel: 'whatsapp' });
    showToast(`Workflow “${flow.name}” created & activated`, 'success');
  };

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <h2>Workflows</h2>
          <p>Automate the replies you send over and over — so no customer waits, even after hours</p>
        </div>
        <button className="btn btn-primary" onClick={() => setCompose(true)}><Plus size={15} /> New Workflow</button>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 18, fontSize: 13, color: 'var(--t3)' }}>
        <span className="badge badge-success" style={{ fontSize: 12 }}>{activeCount} active</span>
        <span className="badge badge-neutral" style={{ fontSize: 12 }}>{flows.length - activeCount} paused</span>
        <span style={{ color: 'var(--t4)' }}>· {flows.reduce((s, f) => s + f.runs, 0).toLocaleString('en-ZA')} automated actions this year</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {flows.map(f => (
          <div key={f.id} className="card card-p" style={{ opacity: f.active ? 1 : 0.6 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
              <div className="kpi-icon" style={{ background: 'var(--brand-faint)', flexShrink: 0 }}><f.icon size={18} color="var(--brand-soft)" /></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--t1)' }}>{f.name}</span>
                  <span className={`badge badge-${channelMeta[f.channel].cls}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><ChannelIcon channel={f.channel} size={12} /> {channelMeta[f.channel].label}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap', fontSize: 12.5 }}>
                  <span className="badge badge-warning"><Zap size={11} /> {f.trigger}</span>
                  {f.steps.map((s, i) => (
                    <React.Fragment key={i}>
                      <ArrowRight size={12} color="var(--t5)" />
                      <span style={{ color: 'var(--t3)', background: 'var(--surface-2)', border: '1px solid var(--b1)', padding: '3px 9px', borderRadius: 'var(--r-full)' }}>{s}</span>
                    </React.Fragment>
                  ))}
                </div>
                <div style={{ fontSize: 11, color: 'var(--t5)', marginTop: 9 }} className="tnum">{f.runs.toLocaleString('en-ZA')} runs</div>
              </div>
              <div className={`toggle ${f.active ? 'on' : ''}`} onClick={() => toggle(f.id)} />
            </div>
          </div>
        ))}
      </div>

      {compose && (
        <div className="modal-overlay" onClick={() => setCompose(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <div className="modal-title">New Workflow</div>
              <button className="btn btn-icon btn-ghost" onClick={() => setCompose(false)}><X size={16} /></button>
            </div>

            <div className="input-group mb-16">
              <label className="input-label">Workflow name</label>
              <input className="input" placeholder="e.g. Weekend enquiry responder" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} autoFocus />
            </div>

            <div className="input-group mb-16">
              <label className="input-label">When this happens <span style={{ color: 'var(--t5)', fontWeight: 400 }}>(trigger)</span></label>
              <div className="input-icon-wrap"><Zap size={15} className="icon" /><input className="input" placeholder="e.g. Message contains “tyres”" value={form.trigger} onChange={e => setForm(f => ({ ...f, trigger: e.target.value }))} /></div>
            </div>

            <div className="input-group mb-16">
              <label className="input-label">Do this <span style={{ color: 'var(--t5)', fontWeight: 400 }}>(action)</span></label>
              <input className="input" placeholder="e.g. Send tyre price list & assign to Ruan" value={form.action} onChange={e => setForm(f => ({ ...f, action: e.target.value }))} />
            </div>

            <div className="input-group mb-16">
              <label className="input-label">Channel</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {newChannels.map(ch => (
                  <button key={ch} className={`btn btn-sm ${form.channel === ch ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setForm(f => ({ ...f, channel: ch }))} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <ChannelIcon channel={ch} size={14} color={form.channel === ch ? '#fff' : undefined} /> {channelMeta[ch].label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setCompose(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={createFlow}><Plus size={14} /> Create &amp; activate</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
