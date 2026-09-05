// src/components/layout/TopBar.jsx — single-store top bar for Midas Bredasdorp
import React, { useState } from 'react';
import { Search, Bell, Plus, HelpCircle, Clock, X, Car } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMidas } from '../../context/MidasContext';
import { useAuth } from '../../auth/AuthContext';
import { store, channelMeta } from '../../data/enquiries';
import ChannelIcon from '../ChannelIcon';

const pageTitles = {
  '/': { title: 'Dashboard', sub: 'Your conversations & activity at a glance' },
  '/inbox': { title: 'Inbox', sub: 'Every customer message, every channel, one place' },
  '/contacts': { title: 'Contacts', sub: 'Everyone who has messaged Midas Bredasdorp' },
  '/broadcasts': { title: 'Broadcasts', sub: 'Send a message to a group of customers' },
  '/workflows': { title: 'Workflows', sub: 'Automate the replies you send over and over' },
  '/reports': { title: 'Reports', sub: 'Response times, channels & conversation volume' },
  '/parts-finder': { title: 'Parts Finder', sub: 'Look up parts to quote in a conversation' },
  '/quotes': { title: 'Quotes', sub: 'Quotes you have sent to customers' },
  '/settings': { title: 'Channels & Settings', sub: 'Connect WhatsApp, Facebook, Instagram, TikTok & more' },
};

const newChannels = ['whatsapp', 'facebook', 'instagram', 'tiktok', 'email', 'webchat'];

export default function TopBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast, addEnquiry } = useMidas();
  const { user, logout } = useAuth();
  const initials = (user?.displayName || 'AN').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const base = '/' + (location.pathname.split('/')[1] || '');
  const page = pageTitles[base] || pageTitles['/'];

  const [compose, setCompose] = useState(false);
  const [channel, setChannel] = useState('whatsapp');
  const [name, setName] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [message, setMessage] = useState('');

  const startConversation = () => {
    if (!name.trim()) { showToast('Add a customer name first', 'error'); return; }
    const [make, model, year] = vehicle.trim().split(/\s+/);
    addEnquiry({
      customerName: name.trim(),
      channel,
      channelDetail: channelMeta[channel]?.label,
      subject: message.trim() ? message.trim().slice(0, 60) : 'New conversation',
      message: message.trim() || 'New conversation started.',
      vehicle: vehicle.trim() ? { make: make || '', model: model || '', year: year || '', reg: '' } : undefined,
    });
    setCompose(false); setName(''); setVehicle(''); setMessage(''); setChannel('whatsapp');
    navigate('/inbox');
  };

  return (
    <header className="topbar">
      <div className="topbar-title">
        <h4>{page.title}</h4>
        <p>{page.sub}</p>
      </div>

      <div className="topbar-search" onClick={() => window.dispatchEvent(new Event('open-command'))} style={{ cursor: 'text' }}>
        <Search size={14} color="var(--t4)" />
        <input readOnly placeholder="Search conversations, contacts, parts…" style={{ cursor: 'text' }} />
        <kbd>⌘K</kbd>
      </div>

      <div className="store-hours" title={store.hours}>
        <Clock size={13} color="var(--success)" />
        <span>Open now · until 17:30</span>
      </div>

      <div className="topbar-actions">
        <button className="btn btn-primary btn-sm" style={{ gap: 6 }} onClick={() => setCompose(true)}>
          <Plus size={14} /> New Conversation
        </button>
        <button className="icon-btn" title="Notifications" onClick={() => showToast('3 conversations waiting for a reply', 'info')}>
          <Bell size={15} />
          <span className="notif-dot" />
        </button>
        <button className="icon-btn" title="Search (⌘K)" onClick={() => window.dispatchEvent(new Event('open-command'))}><HelpCircle size={15} /></button>
        <div className="avatar-btn" title={`${user?.displayName || 'Signed in'} — click to sign out`} onClick={logout}>{initials}</div>
      </div>

      {compose && (
        <div className="modal-overlay" onClick={() => setCompose(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <div className="modal-title">New Conversation</div>
              <button className="btn btn-icon btn-ghost" onClick={() => setCompose(false)}><X size={16} /></button>
            </div>

            <div className="input-group mb-16">
              <label className="input-label">Channel</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {newChannels.map(ch => (
                  <button key={ch} className={`btn btn-sm ${channel === ch ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setChannel(ch)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <ChannelIcon channel={ch} size={14} color={channel === ch ? '#fff' : undefined} /> {channelMeta[ch].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="input-group mb-16">
              <label className="input-label">Customer name</label>
              <input className="input" placeholder="e.g. Sipho Ndlovu" value={name} onChange={e => setName(e.target.value)} autoFocus />
            </div>

            <div className="input-group mb-16">
              <label className="input-label">Vehicle <span style={{ color: 'var(--t5)', fontWeight: 400 }}>(optional — Make Model Year)</span></label>
              <div className="input-icon-wrap">
                <Car size={15} className="icon" />
                <input className="input" placeholder="e.g. Toyota Hilux 2018" value={vehicle} onChange={e => setVehicle(e.target.value)} />
              </div>
            </div>

            <div className="input-group mb-16">
              <label className="input-label">First message</label>
              <textarea className="input" style={{ minHeight: 90 }} placeholder="What is the customer asking about?" value={message} onChange={e => setMessage(e.target.value)} />
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setCompose(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={startConversation}><Plus size={14} /> Start conversation</button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
