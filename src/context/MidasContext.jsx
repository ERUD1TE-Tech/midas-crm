// src/context/MidasContext.jsx — Global state for MIDAS Parts Connector CRM
import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { customers as initialCustomers } from '../data/customers';
import { enquiries as initialEnquiries } from '../data/enquiries';
import { quotesData, ordersData, quoteTotal } from '../data/quotes';
import { branches } from '../data/branches';
import { getAdapter } from '../connectors/registry.js';
import { loadDemoState, saveDemoState, clearDemoState } from '../persistence/localStorageStore.js';
import { useAuth } from '../auth/AuthContext.jsx';

// Channels with a real (mock-for-now) connector adapter behind them, per
// docs/CONNECTORS.md. Other channels (tiktok/webchat/counter) fall back to
// local-only simulation until their adapters are built — replyEnquiry/
// simulateInboundMessage below branch on this rather than assuming every
// channel has one.
const CONNECTED_CHANNELS = ['whatsapp', 'email', 'facebook', 'instagram'];

/**
 * Resolve the provider-specific "address" to send to for a given enquiry.
 * WhatsApp/email use the customer's real phone/email on file. Facebook/
 * Instagram identify contacts by a provider-assigned PSID/IGSID that a real
 * integration would capture from the sender field of their first inbound
 * webhook message and store on the contact record — this repo's mock data
 * predates that field, so it falls back to a stable per-conversation id
 * (fine for the mock adapters, which only need *a* string, not a real one).
 */
function resolveChannelAddress(channel, enq, customer) {
  if (channel === 'whatsapp') return customer?.phone;
  if (channel === 'email') return customer?.email;
  if (channel === 'facebook' || channel === 'instagram') return customer?.id || enq.customerId || enq.id;
  return null;
}

const MidasContext = createContext(null);

// Loaded once at module scope, not per-render, so every MidasProvider mount
// (there's only ever one in this app, but tests create several) starts from
// the same hydration decision.
const persisted = loadDemoState();

export function MidasProvider({ children }) {
  const [customers, setCustomers]   = useState(persisted?.customers ?? initialCustomers);
  const [enquiries, setEnquiries]   = useState(persisted?.enquiries ?? initialEnquiries);
  const [quotes, setQuotes]         = useState(persisted?.quotes ?? quotesData);
  const [orders, setOrders]         = useState(persisted?.orders ?? ordersData);
  const { user } = useAuth();
  // A staff account is locked to their own real branch (per-tenant isolation
  // — see docs/MULTI_TENANCY.md); only an hq_admin gets the "All" network
  // rollup and the ability to switch which branch they're viewing. Found and
  // fixed 2026-09-09: this used to default to 'all' regardless of who
  // logged in, so every branch saw identical demo data.
  const [hqSelectedBranch, setHqSelectedBranch] = useState('all');
  const activeBranch = user?.role === 'staff' ? (user.branchId || 'all') : hqSelectedBranch;
  const setActiveBranch = user?.role === 'staff' ? () => {} : setHqSelectedBranch;
  const [toast, setToast]           = useState(null);

  // Persist on every change, after the first render — a pitch demo should
  // survive an accidental reload without needing an explicit "save" action.
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    saveDemoState({ customers, enquiries, quotes, orders });
  }, [customers, enquiries, quotes, orders]);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  /** Wipes any saved demo progress and restores the original seed data — for resetting between pitches. */
  const resetDemoData = useCallback(() => {
    clearDemoState();
    setCustomers(initialCustomers);
    setEnquiries(initialEnquiries);
    setQuotes(quotesData);
    setOrders(ordersData);
    showToast('Demo data reset to defaults', 'info');
  }, [showToast]);

  // ─── Enquiries ───────────────────────────────────────────────
  const addEnquiry = useCallback((data) => {
    const n = enquiries.length + 1001;
    const enq = {
      id: `enq-${n}`, ref: `ENQ-${n}`,
      customerId: data.customerId || null,
      customerName: data.customerName || 'New Customer',
      initials: (data.customerName || 'NC').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase(),
      avatarColor: '#E4002B',
      channel: data.channel || 'counter',
      channelDetail: data.channelDetail || 'Manual entry',
      // Defaults to the creator's own real branch — not a hardcoded id —
      // so it doesn't vanish from their own tenant-scoped view the instant
      // it's created (found 2026-09-09 alongside the broader scoping fix).
      branchId: data.branchId || (activeBranch !== 'all' ? activeBranch : 'br-paarl'),
      assignedTo: data.assignedTo || null,
      vehicle: data.vehicle || { make: '', model: '', year: '', reg: '' },
      subject: data.subject || 'New parts enquiry',
      stage: 'new', status: 'open', priority: data.priority || 'normal', unread: true,
      estValue: data.estValue || 0,
      receivedAt: new Date().toISOString(), lastActivity: new Date().toISOString(),
      tags: data.tags || ['new'], notes: [],
      thread: [{ at: 'Just now', dir: 'inbound', channel: data.channel || 'counter', text: data.message || data.subject || 'New enquiry logged.' }],
    };
    setEnquiries(prev => [enq, ...prev]);
    showToast(`Enquiry ${enq.ref} logged for ${enq.customerName}`, 'success');
    return enq;
  }, [enquiries, showToast, activeBranch]);

  const moveEnquiry = useCallback((id, stage) => {
    setEnquiries(prev => prev.map(e => e.id === id
      ? { ...e, stage, unread: false, lastActivity: new Date().toISOString(),
          thread: [...e.thread, { at: 'Just now', dir: 'system', channel: 'system', text: `Stage updated → ${stage.toUpperCase()}` }] }
      : e));
    showToast(`Enquiry moved to ${stage}`, 'info');
  }, [showToast]);

  const replyEnquiry = useCallback(async (id, text, channel) => {
    const enq = enquiries.find(e => e.id === id);
    const resolvedChannel = channel || enq?.channel;
    let providerMessageId = null;
    let sendFailed = false;

    if (enq && CONNECTED_CHANNELS.includes(resolvedChannel)) {
      const customer = customers.find(c => c.id === enq.customerId);
      const to = resolveChannelAddress(resolvedChannel, enq, customer);
      if (to) {
        const adapter = getAdapter(resolvedChannel);
        const result = await adapter.sendMessage({ to, text, subject: enq.subject });
        providerMessageId = result.providerMessageId;
        sendFailed = result.status === 'failed';
      }
    }

    setEnquiries(prev => prev.map(e => e.id === id
      ? { ...e, unread: false, lastActivity: new Date().toISOString(),
          thread: [...e.thread, {
            at: 'Just now', dir: 'outbound', channel: resolvedChannel, text,
            ...(providerMessageId ? { providerMessageId } : {}),
          }] }
      : e));
    showToast(sendFailed ? 'Reply saved, but the channel send failed' : 'Reply sent', sendFailed ? 'error' : 'success');
  }, [enquiries, customers, showToast]);

  /**
   * Simulate a provider (WhatsApp/email) calling our webhook with a new
   * inbound customer message — the mock equivalent of a real customer
   * reply, routed through the same tested connector adapters `replyEnquiry`
   * uses for outbound. See docs/CONNECTORS.md.
   */
  const simulateInboundMessage = useCallback((id, text) => {
    const enq = enquiries.find(e => e.id === id);
    if (!enq || !CONNECTED_CHANNELS.includes(enq.channel)) return;
    const customer = customers.find(c => c.id === enq.customerId);
    const from = resolveChannelAddress(enq.channel, enq, customer);
    if (!from) return;

    const adapter = getAdapter(enq.channel);
    const normalized = enq.channel === 'whatsapp'
      ? adapter.simulateInbound({ from, text, contactName: enq.customerName })
      : enq.channel === 'email'
        ? adapter.simulateInbound({ from, text, subject: enq.subject })
        : adapter.simulateInbound({ from, text });

    setEnquiries(prev => prev.map(e => e.id === id
      ? { ...e, unread: true, lastActivity: new Date().toISOString(),
          thread: [...e.thread, ...normalized.map(m => ({
            at: 'Just now', dir: 'inbound', channel: enq.channel, text: m.text,
            providerMessageId: m.providerMessageId,
          }))] }
      : e));
    showToast(`Simulated incoming ${enq.channel} message`, 'info');
  }, [enquiries, customers, showToast]);

  const assignEnquiry = useCallback((id, agent, branchId) => {
    setEnquiries(prev => prev.map(e => e.id === id ? { ...e, assignedTo: agent, branchId: branchId || e.branchId, unread: false } : e));
    showToast(`Routed to ${agent}`, 'success');
  }, [showToast]);

  const markRead = useCallback((id) => {
    setEnquiries(prev => prev.map(e => e.id === id ? { ...e, unread: false } : e));
  }, []);

  // ─── Respond.io-style conversation lifecycle ─────────────────
  const setConversationStatus = useCallback((id, status) => {
    setEnquiries(prev => prev.map(e => e.id === id
      ? { ...e, status, unread: false, lastActivity: new Date().toISOString(),
          thread: [...e.thread, { at: 'Just now', dir: 'system', channel: 'system', text: status === 'closed' ? 'Conversation closed' : status === 'pending' ? 'Marked pending' : 'Conversation re-opened' }] }
      : e));
    showToast(status === 'closed' ? 'Conversation closed' : status === 'pending' ? 'Marked pending' : 'Conversation re-opened', status === 'closed' ? 'success' : 'info');
  }, [showToast]);

  const addNote = useCallback((id, text, author) => {
    setEnquiries(prev => prev.map(e => e.id === id
      ? { ...e, notes: [...(e.notes || []), { text, author: author || 'You', at: 'Just now' }] }
      : e));
    showToast('Note added', 'success');
  }, [showToast]);

  // ─── Quotes / Orders ─────────────────────────────────────────
  const createQuote = useCallback((data) => {
    const n = 2046 + quotes.length;
    const q = {
      id: `QUO-${n}`, enquiryId: data.enquiryId || null,
      customerId: data.customerId, customerName: data.customerName,
      // Defaults to the creator's own real branch — not a hardcoded id —
      // so it doesn't vanish from their own tenant-scoped view the instant
      // it's created (found 2026-09-09 alongside the broader scoping fix).
      branchId: data.branchId || (activeBranch !== 'all' ? activeBranch : 'br-paarl'), vehicle: data.vehicle || '', status: 'draft',
      createdAt: new Date().toISOString(),
      validUntil: new Date(Date.now() + 12096e5).toISOString().slice(0, 10),
      lines: data.lines || [], vat: true,
    };
    setQuotes(prev => [q, ...prev]);
    if (data.enquiryId) moveEnquiry(data.enquiryId, 'quoting');
    showToast(`Quote ${q.id} created`, 'success');
    return q;
  }, [quotes, moveEnquiry, showToast, activeBranch]);

  const convertQuoteToOrder = useCallback((quoteId) => {
    const q = quotes.find(x => x.id === quoteId);
    if (!q) return;
    const existing = orders.find(o => o.quoteId === quoteId);
    if (existing) {
      showToast(`${quoteId} was already converted to ${existing.id}`, 'info');
      return existing;
    }
    const { total } = quoteTotal(q);
    const n = 5065 + orders.length;
    const order = {
      id: `ORD-${n}`, quoteId, customerId: q.customerId, customerName: q.customerName,
      branchId: q.branchId, vehicle: q.vehicle, total,
      status: 'confirmed', placedAt: new Date().toISOString(), fulfilment: 'collect',
      lines: q.lines.reduce((s, l) => s + l.qty, 0), backorder: false,
      eta: new Date(Date.now() + 864e5).toISOString().slice(0, 10),
    };
    setOrders(prev => [order, ...prev]);
    setQuotes(prev => prev.map(x => x.id === quoteId ? { ...x, status: 'accepted' } : x));
    if (q.enquiryId) moveEnquiry(q.enquiryId, 'won');
    showToast(`${quoteId} converted → ${order.id}`, 'success');
    return order;
  }, [quotes, orders, moveEnquiry, showToast]);

  const advanceOrder = useCallback((orderId) => {
    const flow = ['confirmed', 'allocated', 'picking', 'delivered'];
    setOrders(prev => prev.map(o => {
      if (o.id !== orderId) return o;
      const idx = flow.indexOf(o.status);
      const next = flow[Math.min(idx + 1, flow.length - 1)];
      return { ...o, status: next };
    }));
    showToast('Order status advanced', 'info');
  }, [showToast]);

  const setQuoteStatus = useCallback((quoteId, status) => {
    setQuotes(prev => prev.map(q => q.id === quoteId ? { ...q, status } : q));
    showToast(`Quote ${quoteId} → ${status}`, 'info');
  }, [showToast]);

  // ─── Branch scoping ──────────────────────────────────────────
  const scope = useCallback((list) => activeBranch === 'all' ? list : list.filter(x => x.branchId === activeBranch), [activeBranch]);

  const kpis = useMemo(() => {
    const scoped = scope(enquiries);
    const open = scoped.filter(e => ['new', 'quoting', 'quoted'].includes(e.stage));
    const won = scoped.filter(e => e.stage === 'won');
    const pipeline = open.reduce((s, e) => s + e.estValue, 0);
    const convRate = scoped.length ? Math.round((won.length / scoped.length) * 100) : 0;
    return { openCount: open.length, pipeline, convRate, unread: scoped.filter(e => e.unread).length };
  }, [enquiries, scope]);

  // Every page consumes these same keys (`enquiries`/`customers`/`quotes`/
  // `orders`) from context, so scoping here — once — is what makes every
  // consumer tenant-scoped with no per-page changes needed, instead of each
  // page remembering to call scope() itself. Mutation callbacks above still
  // close over the raw, unscoped state (setEnquiries etc.) so e.g. an
  // hq_admin's write isn't accidentally constrained by a staff-only view.
  const scopedEnquiries = useMemo(() => scope(enquiries), [enquiries, scope]);
  const scopedCustomers = useMemo(() => scope(customers), [customers, scope]);
  const scopedQuotes = useMemo(() => scope(quotes), [quotes, scope]);
  const scopedOrders = useMemo(() => scope(orders), [orders, scope]);

  return (
    <MidasContext.Provider value={{
      customers: scopedCustomers, enquiries: scopedEnquiries, quotes: scopedQuotes, orders: scopedOrders, branches,
      activeBranch, setActiveBranch, scope, kpis,
      addEnquiry, moveEnquiry, replyEnquiry, assignEnquiry, markRead, simulateInboundMessage, resetDemoData,
      setConversationStatus, addNote,
      createQuote, convertQuoteToOrder, advanceOrder, setQuoteStatus,
      toast, showToast,
    }}>
      {children}
    </MidasContext.Provider>
  );
}

export function useMidas() {
  const ctx = useContext(MidasContext);
  if (!ctx) throw new Error('useMidas must be used inside MidasProvider');
  return ctx;
}
