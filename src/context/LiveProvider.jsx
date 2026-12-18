import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../auth/AuthContext';

export default function LiveProvider({ Context, children }) {
  const { user, authFetch, logout } = useAuth();
  const [branch, select] = useState(user.role === 'staff' ? user.branchId : 'all');
  return (
    <BranchProvider key={branch} {...{ Context, children, user, authFetch, logout, branch, select }} />
  );
}

function BranchProvider({ Context, children, user, authFetch, logout, branch, select }) {
  const [data, setData] = useState(null);
  const [toast, setToast] = useState(null);
  const sequence = useRef(0);
  const sending = useRef(new Map());
  const showToast = useCallback((message, type = 'info') => setToast({ message, type }), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);
  const request = useCallback(
    async (op, body) => {
      const headers = { 'Content-Type': 'application/json' };
      if (branch !== 'all') headers['X-Midas-Branch'] = branch;
      const response = await authFetch(
        op === 'reply' ? '/api/send' : '/api/crm' + (op ? '/' + op : ''),
        { headers, method: op ? 'POST' : 'GET', body: JSON.stringify(body), cache: 'no-store' },
      );
      if (!response.ok) throw new Error('Request failed (' + response.status + ')');
      return response.json();
    },
    [authFetch, branch],
  );
  const sync = useCallback(
    async (op, body) => {
      const ticket = ++sequence.current;
      try {
        const snapshot = await request(op, body);
        if (ticket === sequence.current) setData(snapshot);
        else if (op) await sync();
        return true;
      } catch (err) {
        showToast(branch === 'all' && op ? 'Select a branch before editing' : err.message, 'error');
        return false;
      }
    },
    [request, showToast, branch],
  );
  useEffect(() => {
    sync();
    const refresh = () => sync();
    window.addEventListener('focus', refresh);
    const timer = setInterval(refresh, 30000);
    return () => {
      sequence.current++;
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [sync]);

  async function replyEnquiry(id, text) {
    const k = JSON.stringify([id, text]);
    const record = sending.current.get(k) || { key: crypto.randomUUID() };
    if (record.busy) return false;
    record.busy = true;
    sending.current.set(k, record);
    try {
      const result = await request('reply', { id, text, key: record.key });
      if (result.status !== 'pending') sending.current.delete(k);
      if (result.status === 'failed') {
        showToast(result.error || 'Send failed. Your draft was kept.', 'error');
        return false;
      }
      if (result.status === 'pending') {
        showToast('Send pending. Your draft was kept for a status check.', 'info');
        return false;
      }
      return true;
    } catch {
      showToast('Send unconfirmed. Retry the same draft to check its status.', 'error');
      return false;
    } finally {
      record.busy = false;
      await sync();
    }
  }
  if (!data)
    return (
      <main role="status">
        {toast?.message || 'Loading branch records…'}
        <button onClick={() => sync()}>Retry</button>
        <button onClick={logout}>Sign out</button>
      </main>
    );
  const scope = (list) => (branch === 'all' ? list : list.filter((x) => x.branchId === branch));
  const { enquiries } = data;
  const open = enquiries.filter((e) => ['new', 'quoting', 'quoted'].includes(e.stage));
  const kpis = {
    openCount: open.length,
    pipeline: open.reduce((sum, e) => sum + e.estValue, 0),
    unread: enquiries.filter((e) => e.unread).length,
    convRate: Math.round(
      (100 * enquiries.filter((e) => e.stage === 'won').length) / (enquiries.length || 1),
    ),
  };
  const actions = Object.fromEntries(
    [
      'markRead',
      'assignEnquiry',
      'addNote',
      'setConversationStatus',
      'setQuoteStatus',
      'moveEnquiry',
      'convertQuoteToOrder',
      'advanceOrder',
      'reconcileMessage',
    ].map((op) => [op, (id, value) => sync(op, { id, value })]),
  );
  return (
    <Context.Provider
      value={{
        ...data,
        ...actions,
        scope,
        kpis,
        toast,
        showToast,
        replyEnquiry,
        live: true,
        user,
        branches: data.network,
        activeBranch: branch,
        setActiveBranch: (b) => {
          if (user.role === 'hq_admin' && b !== branch) {
            setData(null);
            select(b);
          }
        },
        settings: data.settings[0]?.data || {},
        saveSettings: (p) => sync('settings', p),
        addEnquiry: (d) => sync('addEnquiry', d),
        createQuote: (d) => sync('createQuote', d),
      }}
    >
      {children}
    </Context.Provider>
  );
}

