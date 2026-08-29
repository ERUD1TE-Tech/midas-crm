// src/pages/Inbox.jsx — Respond.io-style omnichannel unified inbox for Midas Bredasdorp
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Send, Car, User, Tag, MoreHorizontal, CheckCircle2, Clock3, RotateCcw,
  Sparkles, StickyNote, FileText, UserPlus, Inbox as InboxIcon, MessageSquare, Phone
} from 'lucide-react';
import { channelMeta, conversationStatuses, agents, store } from '../data/enquiries';
import { useMidas } from '../context/MidasContext';
import ChannelIcon from '../components/ChannelIcon';

const quickReplies = [
  { label: '👋 Greeting', text: 'Hi there, thanks for messaging Midas Bredasdorp! How can we help you today?' },
  { label: '✅ In stock', text: "Good news — we have that in stock. You're welcome to collect anytime before 17:30, or we can hold one for you." },
  { label: '🔋 Battery check', text: 'We do free battery checks in-store. Pop in and we’ll test it while you wait.' },
  { label: '📍 Directions', text: `We're on the corner of All Saints Rd & Buitekant St, Bredasdorp. Open ${store.hours}.` },
  { label: '📋 Quote', text: 'Let me put a quick quote together for you — one moment.' },
];

const aiDraft = (c) => {
  const first = c.customerName.split(' ')[0];
  if (/battery/i.test(c.subject)) return `Hi ${first}, yes we can help with a battery. We stock Willard & Osram — and battery checks are free in-store. Would you like us to hold one for collection today?`;
  if (/seat|cover|reel|accessor/i.test(c.subject)) return `Hi ${first}! Thanks for the message 😊 Yes we have those in stock in a few colours. Would you like me to send pricing and hold a set for you?`;
  if (/deliver/i.test(c.subject)) return `Hi ${first}! We're based in Bredasdorp and can arrange delivery to nearby towns like Napier — let me confirm the fee for your order.`;
  return `Hi ${first}, thanks for reaching out to Midas Bredasdorp! Happy to help — could you let me know your vehicle so I can check the right part for you?`;
};

export default function Inbox() {
  const navigate = useNavigate();
  const { enquiries, replyEnquiry, setConversationStatus, assignEnquiry, addNote, markRead, createQuote, showToast, simulateInboundMessage } = useMidas();
  const CONNECTED_CHANNELS = ['whatsapp', 'email', 'facebook', 'instagram'];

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
    if (mine && e.assignedTo !== 'Anmari (Counter)') return false;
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

  const send = () => {
    if (!draft.trim() || !selected) return;
    if (noteMode) { addNote(selected.id, draft.trim(), 'Anmari'); }
    else { replyEnquiry(selected.id, draft.trim(), selected.channel); }
    setDraft('');
  };

  const simulateReply = () => {
    if (!selected) return;
    const canned = `Thanks for the update — ${selected.customerName.split(' ')[0]} here, still keen. Any chance you can confirm the price again?`;
    simulateInboundMessage(selected.id, canned);
  };

  const statusBadge = (s) => {
    const st = conversationStatuses.find(x => x.id === s) || conversationStatuses[0];
    return <span className="badge" style={{ background: st.color + '22', color: st.color, borderColor: st.color + '44' }}>{st.label}</span>;
  };

  return (
    <div className="page" style={{ paddingTop: 20 }}>
      {/* status tabs */}
      <div className="inbox-tabs">
        {conversationStatuses.map(s => (
          <button key={s.id} className={`inbox-tab ${statusTab === s.id ? 'active' : ''}`} onClick={() => setStatusTab(s.id)}>
            {s.label}<span className="inbox-tab-count">{counts[s.id]}</span>
          </button>
        ))}
        <button className={`inbox-tab ${statusTab === 'all' ? 'active' : ''}`} onClick={() => setStatusTab('all')}>All<span className="inbox-tab-count">{counts.all}</span></button>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <button className={`btn btn-sm ${mine ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setMine(m => !m)}><User size={13} /> Assigned to me</button>
        </div>
      </div>

      <div className="inbox3">
        {/* ── list ── */}
        <div className="inbox-col-list">
          <div className="inbox-chan-row">
            {channels.map(ch => (
              <button key={ch} className={`chan-pill ${channelFilter === ch ? 'active' : ''}`} onClick={() => setChannelFilter(ch)} title={ch === 'all' ? 'All channels' : channelMeta[ch].label}>
                {ch === 'all' ? 'All' : <ChannelIcon channel={ch} size={16} />}
              </button>
            ))}
          </div>
          <div className="inbox-scroll">
            {list.length === 0 && <div className="empty-state"><div className="empty-icon"><InboxIcon size={24} color="var(--t4)" /></div><h4>All clear</h4><p>No {statusTab} conversations on this channel.</p></div>}
            {list.map(e => (
              <div key={e.id} className={`conv-row ${selected?.id === e.id ? 'active' : ''} ${e.unread ? 'unread' : ''}`} onClick={() => openConv(e)}>
                <div className="conv-avatar" style={{ background: e.avatarColor + '22', color: e.avatarColor }}>
                  {e.initials}
                  <span className="conv-chan" style={{ background: channelMeta[e.channel]?.color }}><ChannelIcon channel={e.channel} size={10} color="#fff" /></span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="flex-between"><span className="conv-name">{e.customerName}</span><span className="conv-time">{new Date(e.lastActivity).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })}</span></div>
                  <div className="conv-preview">{e.thread[e.thread.length - 1]?.text}</div>
                  <div className="conv-meta">
                    {e.assignedTo ? <span className="conv-assignee">{e.assignedTo.split(' ')[0]}</span> : <span className="conv-unassigned">Unassigned</span>}
                    {e.unread && <span className="conv-dot" />}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── thread ── */}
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
                    {agents.map(a => <button key={a} onClick={() => { assignEnquiry(selected.id, a); setAssignOpen(false); }}>{a}</button>)}
                  </div>
                )}
                {CONNECTED_CHANNELS.includes(selected.channel) && (
                  <button className="btn btn-secondary btn-sm" onClick={simulateReply} title="Simulate the customer sending a new message through this channel's live connector">
                    <MessageSquare size={13} /> Simulate incoming
                  </button>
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
                  {m.dir !== 'system' && <div className="chat-time" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><ChannelIcon channel={m.channel} size={11} /> {m.at}</div>}
                </div>
              ))}
              {selected.notes?.length > 0 && selected.notes.map((n, i) => (
                <div key={'n' + i} style={{ alignSelf: 'stretch' }}>
                  <div className="note-bubble"><StickyNote size={12} /> <b>{n.author}</b> · {n.text} <span style={{ color: 'var(--t5)' }}>· {n.at}</span></div>
                </div>
              ))}
            </div>

            {/* composer */}
            <div className="composer">
              <div className="composer-tools">
                <button className={`ctool ${!noteMode ? 'on' : ''}`} onClick={() => setNoteMode(false)}><MessageSquare size={13} /> Reply</button>
                <button className={`ctool note ${noteMode ? 'on' : ''}`} onClick={() => setNoteMode(true)}><StickyNote size={13} /> Note</button>
                <button className="ctool ai" onClick={() => setDraft(aiDraft(selected))}><Sparkles size={13} /> AI draft</button>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: 6, overflowX: 'auto' }}>
                  {quickReplies.map(q => <button key={q.label} className="qreply" onClick={() => setDraft(q.text)}>{q.label}</button>)}
                </div>
              </div>
              <div className={`composer-input ${noteMode ? 'note' : ''}`}>
                <textarea placeholder={noteMode ? 'Add an internal note (only your team sees this)…' : `Reply to ${selected.customerName} on ${channelMeta[selected.channel]?.label}…`}
                  value={draft} onChange={e => setDraft(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => { createQuote({ enquiryId: selected.id, customerId: selected.customerId, customerName: selected.customerName, vehicle: `${selected.vehicle.make} ${selected.vehicle.model} ${selected.vehicle.year}`.trim(), lines: [] }); navigate('/quotes'); }}><FileText size={13} /> Quote</button>
                  <button className={`btn btn-sm ${noteMode ? 'btn-secondary' : 'btn-primary'}`} onClick={send}><Send size={13} /> {noteMode ? 'Save note' : 'Send'}</button>
                </div>
              </div>
            </div>
          </div>
        ) : <div className="inbox-col-thread flex-center"><div className="empty-state"><div className="empty-icon"><MessageSquare size={24} color="var(--t4)" /></div><h4>Pick a conversation</h4></div></div>}

        {/* ── contact panel ── */}
        {selected && (
          <div className="inbox-col-contact">
            <div className="contact-panel-head">
              <div className="conv-avatar" style={{ background: selected.avatarColor + '22', color: selected.avatarColor, width: 52, height: 52, fontSize: 18, margin: '0 auto 10px' }}>{selected.initials}</div>
              <div style={{ textAlign: 'center', fontWeight: 800, fontSize: 15 }}>{selected.customerName}</div>
              <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--t4)', marginTop: 2 }}>{channelMeta[selected.channel]?.label} contact</div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 12 }}>
                <button className="btn btn-secondary btn-sm" onClick={() => navigate('/contacts')}><User size={13} /> Profile</button>
                <button className="btn btn-secondary btn-sm" onClick={() => showToast(`Calling ${selected.customerName}…`, 'info')}><Phone size={13} /> Call</button>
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
                  ? <div className="cp-value"><Car size={13} color="var(--brand-soft)" /> {selected.vehicle.make} {selected.vehicle.model} {selected.vehicle.year} {selected.vehicle.reg && `· ${selected.vehicle.reg}`}</div>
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
                <div className="cp-value" style={{ fontWeight: 800 }}>{selected.estValue ? 'R ' + selected.estValue.toLocaleString('en-ZA') : '—'}</div>
              </div>
              <div className="cp-section">
                <div className="cp-label">Internal notes ({selected.notes?.length || 0})</div>
                {selected.notes?.length ? selected.notes.map((n, i) => <div key={i} className="cp-note">{n.text}<span>· {n.author}</span></div>) : <div className="cp-value muted">No notes yet — add one from the composer.</div>}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
