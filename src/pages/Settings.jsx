// src/pages/Settings.jsx — Channels, credentials & franchise preferences
import React, { useState } from 'react';
import { MessageSquare, Mail, Globe, Database, Percent, Bell, Shield, RotateCcw } from 'lucide-react';
import { useMidas } from '../context/MidasContext';
import ChannelIcon from '../components/ChannelIcon';

const initialChannels = [
  { id: 'whatsapp', name: 'WhatsApp Business', desc: 'Your main line to customers', channel: 'whatsapp', status: 'connected', color: '#25D366' },
  { id: 'facebook', name: 'Facebook Messenger', desc: 'Midas Bredasdorp page', channel: 'facebook', status: 'connected', color: '#1877F2' },
  { id: 'instagram', name: 'Instagram DM', desc: '@CC Auto Spares', channel: 'instagram', status: 'connected', color: '#E1306C' },
  { id: 'tiktok', name: 'TikTok', desc: '@CC Auto Spares comments & DMs', channel: 'tiktok', status: 'connected', color: '#F5631E' },
  { id: 'email', name: 'Email', desc: 'info@midas-bredasdorp.co.za', channel: 'email', status: 'connected', color: '#818CF8' },
  { id: 'webchat', name: 'Website Live Chat', desc: 'Chat widget on midas-bredasdorp.co.za', channel: 'webchat', status: 'connected', color: '#3B82F6' },
  { id: 'dms', name: 'Midas Catalogue Feed', desc: 'Part numbers, pricing & stock', icon: Database, status: 'pending', color: '#8B5CF6' },
];

export default function Settings() {
  const { showToast, resetDemoData } = useMidas();
  const [channels, setChannels] = useState(initialChannels);
  const [prefs, setPrefs] = useState({ autoAck: true, autoRoute: true, vatInclusive: true, backorderAlerts: true, dailyDigest: false });

  const toggleChannel = (id) => {
    setChannels(prev => prev.map(c => c.id === id ? { ...c, status: c.status === 'connected' ? 'pending' : 'connected' } : c));
    const c = channels.find(x => x.id === id);
    showToast(`${c.name} ${c.status === 'connected' ? 'disconnected' : 'connected'}`, 'info');
  };
  const togglePref = (k) => { setPrefs(p => ({ ...p, [k]: !p[k] })); showToast('Preference updated', 'success'); };

  const prefRows = [
    { k: 'autoAck', icon: MessageSquare, label: 'Auto-acknowledge enquiries', desc: 'Send an instant "we\'re on it" reply on every new enquiry' },
    { k: 'autoRoute', icon: Shield, label: 'Smart branch routing', desc: 'Route enquiries to the nearest branch with stock' },
    { k: 'vatInclusive', icon: Percent, label: 'Show VAT-inclusive pricing', desc: 'Display prices incl. 15% VAT on quotes' },
    { k: 'backorderAlerts', icon: Bell, label: 'Backorder alerts', desc: 'Notify HQ when an order line goes on backorder' },
    { k: 'dailyDigest', icon: Mail, label: 'Daily HQ digest email', desc: 'Network summary emailed to management at 06:00' },
  ];

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <h2>Settings &amp; Channels</h2>
          <p>Connect the channels feeding your unified inbox and set franchise-wide preferences</p>
        </div>
      </div>

      {/* Channels */}
      <div className="settings-section">
        <div className="settings-section-header">
          <div style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--brand-faint)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Globe size={17} color="var(--brand-soft)" /></div>
          <div>
            <div className="settings-section-title">Connected Channels</div>
            <div className="settings-section-desc">{channels.filter(c => c.status === 'connected').length} of {channels.length} live</div>
          </div>
        </div>
        {channels.map(c => (
          <div key={c.id} className="settings-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: c.color + '1e', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{c.channel ? <ChannelIcon channel={c.channel} size={19} color={c.color} /> : <c.icon size={18} color={c.color} />}</div>
              <div>
                <div className="settings-row-label">{c.name}</div>
                <div className="settings-row-desc">{c.desc}</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <span className={`connection-status ${c.status}`}><span className="connection-status-dot" />{c.status === 'connected' ? 'Connected' : 'Setup needed'}</span>
              <div className={`toggle ${c.status === 'connected' ? 'on' : ''}`} onClick={() => toggleChannel(c.id)} />
            </div>
          </div>
        ))}
      </div>

      {/* Preferences */}
      <div className="settings-section">
        <div className="settings-section-header">
          <div style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--steel-faint)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Shield size={17} color="var(--steel-soft)" /></div>
          <div>
            <div className="settings-section-title">Automation &amp; Pipeline</div>
            <div className="settings-section-desc">Franchise-wide defaults</div>
          </div>
        </div>
        {prefRows.map(r => (
          <div key={r.k} className="settings-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><r.icon size={18} color="var(--t3)" /></div>
              <div>
                <div className="settings-row-label">{r.label}</div>
                <div className="settings-row-desc">{r.desc}</div>
              </div>
            </div>
            <div className={`toggle ${prefs[r.k] ? 'on' : ''}`} onClick={() => togglePref(r.k)} />
          </div>
        ))}
      </div>

      {/* Demo data */}
      <div className="settings-section">
        <div className="settings-section-header">
          <div style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><RotateCcw size={17} color="var(--t3)" /></div>
          <div>
            <div className="settings-section-title">Demo Data</div>
            <div className="settings-section-desc">Your changes are saved automatically so a reload won't lose them — reset here between demo runs</div>
          </div>
        </div>
        <div className="settings-row">
          <div>
            <div className="settings-row-label">Reset to defaults</div>
            <div className="settings-row-desc">Clears everything you've sent, replied to, or simulated and restores the original demo data</div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => { if (window.confirm('Reset all demo data to defaults? This clears anything you\'ve changed in this demo session.')) resetDemoData(); }}>
            <RotateCcw size={13} /> Reset demo
          </button>
        </div>
      </div>
    </div>
  );
}
