// Authenticated branch conversation inbox.
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Send, Car, User, Tag, MoreHorizontal, CheckCircle2, Clock3, RotateCcw,
  Sparkles, StickyNote, FileText, UserPlus, Inbox as InboxIcon, MessageSquare, Phone
} from 'lucide-react';
import { channelMeta, conversationStatuses } from '../config/channels';
import { useMidas } from '../context/MidasContext';
import { useAuth } from '../auth/AuthContext';
import ChannelIcon from '../components/ChannelIcon';

function PendingMessage({ message, reconcile }) {
  const [open, setOpen] = useState(false);
  const [providerId, setProviderId] = useState('');
  const [busy, setBusy] = useState(false);
  const resolve = async status => {
    if (status === 'sent' && !providerId.trim()) return;
    if (!window.confirm(`Confirm the provider logs show this message was ${status === 'sent' ? 'accepted' : 'not sent'}?`)) return;
    setBusy(true);
    if (await reconcile(message.id, { status, providerMessageId: providerId.trim() })) setOpen(false);
    setBusy(false);
  };
  return <div>
    <button className="btn btn-ghost btn-sm" onClick={() => setOpen(!open)}>Review send status</button>
    {open && <div>
      <p>Check the provider logs before resolving this message.</p>
      <input className="input" placeholder="Provider message ID" value={providerId} onChange={e => setProviderId(e.target.value)} />
      <button className="btn btn-secondary btn-sm" disabled={busy || !providerId.trim()} onClick={() => resolve('sent')}>Mark sent</button>
      <button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => resolve('failed')}>Mark not sent</button>
    </div>}
  </div>;
}

function Attachment({ attachment, authFetch, showToast }) {
  const download = async () => {
    try {
      const response = await authFetch('/api/attachments/' + attachment.id);
      if (!response.ok) throw new Error('Attachment unavailable');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = attachment.filename || 'attachment';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      showToast('Could not download attachment', 'error');
    }
  };
  return <button className="btn btn-secondary btn-sm" onClick={download} disabled={!attachment.available}>
    {attachment.filename || 'Attachment'}
  </button>;
}

export default function Inbox() {
  const { authFetch } = useAuth();
  const navigate = useNavigate();
  const { user, agents: staff, enquiries, replyEnquiry, setConversationStatus, assignEnquiry, addNote, markRead, showToast, reconcileMessage } = useMidas();

  const [statusTab, setStatusTab] = useState('open');
  const [channelFilter, setChannelFilter] = useState('all');
  const [mine, setMine] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState('');
  const [noteMode, setNoteMode] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);

  const list = useMemo(() => enquiries.filter(e => {
    if (statusTab !== 'all' && e.status !== statusTab) return false;
    if (channelFilter !== 'all' && e.channel !== channelFilter) return false;
    if (mine && e.assignedTo !== (user?.displayName||'')) return false;
    return true;
  }), [enquiries, statusTab, channelFilter, mine]);

  const selected = enquiries.find(e => e.id === selectedId) || list[0] || null;

  const counts = useMemo(() => ({
    open: enquiries.filter(e => e.status === 'open').length,
    pending: enquiries.filter(e => e.status === 'pending').length,
    closed: enquiries.filter(e => e.status === 'closed').length,
    all: enquiries.length,
  }), [enquiries]);

  const channels = ['all', 'whatsapp', 'facebook', 'instagram', 'tiktok', 'email', 'webchat'];

  const openConv = (e) => { setSelectedId(e.id); markRead(e.id); setDraft(''); setNoteMode(false); };

  const send = async () => {
    if (!draft.trim() || !selected) return;
    if (noteMode) { if(await addNote(selected.id, draft.trim())===false)return; }
    else if(await replyEnquiry(selected.id, draft.trim(), selected.channel)===false)return;
    setDraft(current=>current===draft?'':current);
  };


  const statusBadge = (s) => {
    const st = conversationStatuses.find(x => x.id === s) || conversationStatuses[0];
    return <span className="badge" style={{ background: st.color + '22', color: st.color, borderColor: st.color + '44' }}>{st.label}</span>;
  };

  return (
    <div className="page" style={{ paddingTop: 20 }}>
      <div className="inbox-tabs">
        {conversationStatuses.map(status=><button key={status.id} className={`inbox-tab ${statusTab===status.id?'active':''}`} onClick={()=>setStatusTab(status.id)}>{status.label}<span className="inbox-tab-count">{counts[status.id]}</span></button>)}
        <button className={`inbox-tab ${statusTab==='all'?'active':''}`} onClick={()=>setStatusTab('all')}>All<span className="inbox-tab-count">{counts.all}</span></button>
      </div>
      <div className="inbox3"><div className="inbox-col-list"><div className="inbox-chan-row">{channels.map(ch=><button key={ch} className={`chan-pill ${channelFilter===ch?'active':''}`} onClick={()=>setChannelFilter(ch)}>{ch==='all'?'All':<ChannelIcon channel={ch} size={16}/>}</button>)}</div><div className="inbox-scroll">{list.length===0&&<div className="empty-state"><h4>No conversations yet</h4></div>}{list.map(e=><div key={e.id} className={`conv-row ${selected?.id===e.id?'active':''}`} onClick={()=>openConv(e)}><div className="conv-avatar">{e.initials}</div><div><span className="conv-name">{e.customerName}</span><div className="conv-preview">{e.thread.at(-1)?.text||e.subject}</div></div></div>)}</div></div>        {/* â”€â”€ thread â”€â”€ */}
        {selected ? (
          <div className="inbox-col-thread">
            <div className="thread-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                <div className="conv-avatar" style={{ background: selected.avatarColor + '22', color: selected.avatarColor, width: 38, height: 38 }}>{selected.initials}</div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontWeight: 800, fontSize: 15, color: 'var(--t1)' }}>{selected.customerName}</span>
                    {statusBadge(selected.status)}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--t4)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <ChannelIcon channel={selected.channel} size={13} /> {selected.channelDetail}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, position: 'relative' }}>
                <button className="btn btn-secondary btn-sm" onClick={() => setAssignOpen(o => !o)}><UserPlus size={13} /> {selected.assignedTo ? selected.assignedTo.split(' ')[0] : 'Assign'}</button>
                {assignOpen && (
                  <div className="assign-menu">
                    {(staff||[]).map(a => <button key={a} onClick={() => { assignEnquiry(selected.id, a); setAssignOpen(false); }}>{a}</button>)}
                  </div>
                )}

                {selected.status !== 'pending' && <button className="btn btn-secondary btn-sm" onClick={() => setConversationStatus(selected.id, 'pending')}><Clock3 size={13} /> Snooze</button>}
                {selected.status !== 'closed'
                  ? <button className="btn btn-secondary btn-sm" onClick={() => setConversationStatus(selected.id, 'closed')}><CheckCircle2 size={13} /> Close</button>
                  : <button className="btn btn-secondary btn-sm" onClick={() => setConversationStatus(selected.id, 'open')}><RotateCcw size={13} /> Re-open</button>}
              </div>
            </div>

            <div className="thread-body">
              {selected.thread.map((m, i) => (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: m.dir === 'outbound' ? 'flex-end' : m.dir === 'system' ? 'center' : 'flex-start' }}>
                  <div className={`chat-bubble ${m.dir}`}>{m.text}</div>
                  {m.dir !== 'system' && <div className="chat-time" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><ChannelIcon channel={m.channel} size={11} /> {m.at} {m.dir==='outbound' && <strong>{m.status || 'unconfirmed'} {m.error}</strong>}</div>}
                  {m.attachments?.map(a => <Attachment key={a.id} attachment={a} authFetch={authFetch} showToast={showToast} />)}
                  {user?.role === 'hq_admin' && m.dir === 'outbound' && m.status === 'pending' &&
                    <PendingMessage message={m} reconcile={reconcileMessage} />}
                </div>
              ))}
              {selected.notes?.length > 0 && selected.notes.map((n, i) => (
                <div key={'n' + i} style={{ alignSelf: 'stretch' }}>
                  <div className="note-bubble"><StickyNote size={12} /> <b>{n.author}</b> Â· {n.text} <span style={{ color: 'var(--t5)' }}>Â· {n.at}</span></div>
                </div>
              ))}
            </div>

            {/* composer */}
            <div className="composer">
              <div className="composer-tools">
                <button className={`ctool ${!noteMode ? 'on' : ''}`} onClick={() => setNoteMode(false)}><MessageSquare size={13} /> Reply</button>
                <button className={`ctool note ${noteMode ? 'on' : ''}`} onClick={() => setNoteMode(true)}><StickyNote size={13} /> Note</button>

                </div>
              <div className={`composer-input ${noteMode ? 'note' : ''}`}>
                <textarea placeholder={noteMode ? 'Add an internal note (only your team sees this)â€¦' : `Reply to ${selected.customerName} on ${channelMeta[selected.channel]?.label}â€¦`}
                  value={draft} onChange={e => setDraft(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => navigate('/parts-finder', { state: { enquiryId: selected.id } })}><FileText size={13} /> Quote</button>
                  <button className={`btn btn-sm ${noteMode ? 'btn-secondary' : 'btn-primary'}`} onClick={send}><Send size={13} /> {noteMode ? 'Save note' : 'Send'}</button>
                </div>
              </div>
            </div>
          </div>
        ) : <div className="inbox-col-thread flex-center"><div className="empty-state"><div className="empty-icon"><MessageSquare size={24} color="var(--t4)" /></div><h4>Pick a conversation</h4></div></div>}

        {/* â”€â”€ contact panel â”€â”€ */}
        {selected && (
          <div className="inbox-col-contact">
            <div className="contact-panel-head">
              <div className="conv-avatar" style={{ background: selected.avatarColor + '22', color: selected.avatarColor, width: 52, height: 52, fontSize: 18, margin: '0 auto 10px' }}>{selected.initials}</div>
              <div style={{ textAlign: 'center', fontWeight: 800, fontSize: 15 }}>{selected.customerName}</div>
              <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--t4)', marginTop: 2 }}>{channelMeta[selected.channel]?.label} contact</div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 12 }}>
                <button className="btn btn-secondary btn-sm" onClick={() => navigate('/contacts')}><User size={13} /> Profile</button>
              </div>
            </div>
            <div className="contact-panel-body">
              <div className="cp-section">
                <div className="cp-label">Lifecycle</div>
                <span className="badge badge-primary" style={{ textTransform: 'capitalize' }}>{selected.stage === 'won' ? 'Customer' : selected.stage === 'lost' ? 'Closed lost' : 'Lead'}</span>
              </div>
              <div className="cp-section">
                <div className="cp-label">Vehicle on file</div>
                {selected.vehicle.make
                  ? <div className="cp-value"><Car size={13} color="var(--brand-soft)" /> {selected.vehicle.make} {selected.vehicle.model} {selected.vehicle.year} {selected.vehicle.reg && `Â· ${selected.vehicle.reg}`}</div>
                  : <div className="cp-value muted">Not captured yet</div>}
              </div>
              <div className="cp-section">
                <div className="cp-label">Source</div>
                <div className="cp-value">{selected.channelDetail}</div>
              </div>
              <div className="cp-section">
                <div className="cp-label">Tags</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {selected.tags.map(t => <span key={t} className="badge badge-neutral"><Tag size={10} /> {t}</span>)}
                </div>
              </div>
              <div className="cp-section">
                <div className="cp-label">Est. value</div>
                <div className="cp-value" style={{ fontWeight: 800 }}>{selected.estValue ? 'R ' + selected.estValue.toLocaleString('en-ZA') : 'â€”'}</div>
              </div>
              <div className="cp-section">
                <div className="cp-label">Internal notes ({selected.notes?.length || 0})</div>
                {selected.notes?.length ? selected.notes.map((n, i) => <div key={i} className="cp-note">{n.text}<span>Â· {n.author}</span></div>) : <div className="cp-value muted">No notes yet â€” add one from the composer.</div>}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
