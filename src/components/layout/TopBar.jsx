// Branch-aware application header.
import React, { useState } from 'react';
import { Search, Plus, HelpCircle, X, Car } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMidas } from '../../context/MidasContext';
import { useAuth } from '../../auth/AuthContext';
import { channelMeta } from '../../config/channels';
import ChannelIcon from '../ChannelIcon';

const pageTitles = {
  '/': { title: 'Dashboard', sub: 'Your conversations & activity at a glance' },
  '/inbox': { title: 'Inbox', sub: 'Every customer message, every channel, one place' },
  '/contacts': { title: 'Contacts', sub: 'Contacts from your branch conversations' },
  '/reports': { title: 'Reports', sub: 'Response times, channels & conversation volume' },
  '/parts-finder': { title: 'Parts Finder', sub: 'Look up parts to quote in a conversation' },
  '/quotes': { title: 'Quotes', sub: 'Quotes you have sent to customers' },
  '/settings': { title: 'Channel Settings', sub: 'Provider configuration and branch preferences' },
};

const newChannels = ['whatsapp', 'facebook', 'instagram', 'tiktok', 'email', 'webchat'];

export default function TopBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast, addEnquiry, branches, activeBranch, setActiveBranch, channelStatus = {} } = useMidas();
  const { user, logout } = useAuth();
  const initials = (user?.displayName || 'AN').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const base = '/' + (location.pathname.split('/')[1] || '');
  const page = pageTitles[base] || pageTitles['/'];

  const [compose, setCompose] = useState(false);
  const availableChannels = newChannels.filter((key) => channelStatus[key]?.bound > 0 && channelStatus[key]?.configured === channelStatus[key]?.bound);
  const [channel, setChannel] = useState('');
  const [name, setName] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [message, setMessage] = useState('');

  const [address,setAddress]=useState("");
  const startConversation = async () => {
    if (!name.trim()) { showToast('Add a customer name first', 'error'); return; }
    const [make, model, year] = vehicle.trim().split(/\s+/);
    if(await addEnquiry({
      email:channel==='email'?address.trim():undefined,
      phone:channel==='whatsapp'?address.trim():undefined,
      customerName: name.trim(),
      channel,
      channelDetail: channelMeta[channel]?.label,
      subject: message.trim().slice(0, 60),
      message: message.trim(),
      vehicle: vehicle.trim() ? { make: make || '', model: model || '', year: year || '', reg: '' } : undefined,
    })===false)return;
    setAddress("");
    setCompose(false); setName(''); setVehicle(''); setMessage(''); setChannel('whatsapp');
    navigate('/inbox');
  };

  return (
    <header className="topbar">
      <div className="topbar-title">
        <h4>{page.title}</h4>
        <p>{page.sub}</p>
      </div>

      {user?.role==='hq_admin' && <select aria-label="Branch" value={activeBranch} onChange={e=>setActiveBranch(e.target.value)}>
        <option value="all">All branches (read only)</option>
        {branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
      </select>}
      <div className="topbar-search" onClick={() => window.dispatchEvent(new Event('open-command'))} style={{ cursor: 'text' }}>
        <Search size={14} color="var(--t4)" />
        <input readOnly placeholder="Search conversations, contacts, parts…" style={{ cursor: 'text' }} />
        <kbd>⌘K</kbd>
      </div>

      <div className="topbar-actions">
        {availableChannels.length > 0 && <button className="btn btn-primary btn-sm" style={{ gap: 6 }} onClick={() => { setChannel(availableChannels[0]); setCompose(true); }}><Plus size={14} /> Record Conversation</button>}
        <button className="icon-btn" title="Search (⌘K)" onClick={() => window.dispatchEvent(new Event('open-command'))}><HelpCircle size={15} /></button>
        <div className="avatar-btn" title={`${user?.displayName || 'Signed in'} — click to sign out`} onClick={async () => {
          const signedOut = await logout();
          showToast(signedOut ? 'Signed out' : 'Could not revoke this session', signedOut ? 'success' : 'error');
        }}>{initials}</div>
      </div>

      {compose && (
        <div className="modal-overlay" onClick={() => setCompose(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-header">
            <div className="modal-title">Record Conversation</div>
              <button className="btn btn-icon btn-ghost" onClick={() => setCompose(false)}><X size={16} /></button>
            </div>

            <div className="input-group mb-16">
              <label className="input-label">Channel</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {availableChannels.map(ch => (
                  <button key={ch} className={`btn btn-sm ${channel === ch ? 'btn-primary' : 'btn-secondary'}`} onClick={() => {setChannel(ch);setAddress("")}} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <ChannelIcon channel={ch} size={14} color={channel === ch ? '#fff' : undefined} /> {channelMeta[ch].label}
                  </button>
                ))}
              </div>
              {!availableChannels.length && <p>No configured channels are available for new conversations.</p>}
            </div>

            <div className="input-group mb-16">
              {['email','whatsapp'].includes(channel) && <label className="input-label">{channel==='email'?'Email':'Phone'}
                <input className="input" value={address} onChange={e=>setAddress(e.target.value)} /></label>}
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
              <label className="input-label">First customer message</label>
              <textarea required className="input" style={{ minHeight: 90 }} placeholder="Enter the customer’s actual message" value={message} onChange={e => setMessage(e.target.value)} />
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setCompose(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={!channel || !name.trim() || !message.trim()} onClick={startConversation}><Plus size={14} /> Save conversation</button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
