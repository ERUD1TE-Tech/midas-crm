import React from 'react';
import { Database, Globe } from 'lucide-react';
import { useMidas } from '../context/MidasContext';
import { channelMeta } from '../config/channels';

export default function Settings() {
  const { channelStatus = [], settings = {} } = useMidas();
  const channels = Object.entries(channelStatus);
  return <div className="page">
    <div className="page-header"><div className="page-header-left"><h2>Settings</h2><p>Live provider connections and saved branch preferences.</p></div></div>
    <section className="settings-section"><div className="settings-section-header"><Globe size={20} /><div><div className="settings-section-title">Provider connections</div><div className="settings-section-desc">Connection state is reported by the server.</div></div></div>
      {channels.map(([key, state]) => <div className="settings-row" key={key}><span className="settings-row-label">{channelMeta[key]?.label || key}</span><span>{state.configured} of {state.bound} senders configured</span></div>)}
      {!channels.length && <p>No provider connections are configured.</p>}
    </section>
    <section className="settings-section"><div className="settings-section-header"><Database size={20} /><div><div className="settings-section-title">Branch preferences</div><div className="settings-section-desc">Preferences stored for this branch.</div></div></div>
      {Object.keys(settings).length ? Object.entries(settings).map(([key, value]) => <div className="settings-row" key={key}><span className="settings-row-label">{key}</span><span>{typeof value === 'object' ? JSON.stringify(value) : String(value)}</span></div>) : <p>No branch preferences have been saved.</p>}
    </section>
  </div>;
}
