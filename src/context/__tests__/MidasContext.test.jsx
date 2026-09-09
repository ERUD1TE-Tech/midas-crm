// src/context/__tests__/MidasContext.test.jsx — proves the Inbox UI's send/
// simulate actions are actually wired through the tested connector adapters
// (src/connectors/), not just calling isolated adapter code nobody uses.
import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { MidasProvider, useMidas } from '../MidasContext.jsx';
import { AuthProvider } from '../../auth/AuthContext.jsx';
import { getAdapter, _resetRegistry } from '../../connectors/registry.js';
import { loadDemoState } from '../../persistence/localStorageStore.js';

// MidasProvider now reads useAuth() internally (per-tenant scoping — see
// LESSONS.md 2026-09-09), so it must be nested inside AuthProvider here the
// same way App.jsx nests it in the real app. No session is logged in, so
// activeBranch defaults to 'all' and every list stays unscoped, matching
// this file's existing expectations.
function setup() {
  return renderHook(() => useMidas(), {
    wrapper: ({ children }) => <AuthProvider><MidasProvider>{children}</MidasProvider></AuthProvider>,
  });
}

describe('MidasContext connector wiring', () => {
  beforeEach(() => { _resetRegistry(); localStorage.clear(); });

  it('replyEnquiry on a WhatsApp enquiry actually calls the WhatsApp adapter', async () => {
    const { result } = setup();
    const whatsappEnquiry = result.current.enquiries.find(e => e.channel === 'whatsapp');
    expect(whatsappEnquiry).toBeTruthy();

    const adapter = getAdapter('whatsapp');
    expect(adapter.sentLog).toHaveLength(0);

    await act(async () => {
      await result.current.replyEnquiry(whatsappEnquiry.id, 'Your quote is ready', 'whatsapp');
    });

    expect(adapter.sentLog).toHaveLength(1);
    const updated = result.current.enquiries.find(e => e.id === whatsappEnquiry.id);
    const lastMsg = updated.thread[updated.thread.length - 1];
    expect(lastMsg.text).toBe('Your quote is ready');
    expect(lastMsg.providerMessageId).toMatch(/^wamid\.MOCK/);
  });

  it('replyEnquiry on an email enquiry actually calls the email adapter', async () => {
    const { result } = setup();
    const emailEnquiry = result.current.enquiries.find(e => e.channel === 'email');
    expect(emailEnquiry).toBeTruthy();

    await act(async () => {
      await result.current.replyEnquiry(emailEnquiry.id, 'Quote attached', 'email');
    });

    const adapter = getAdapter('email');
    expect(adapter.sentLog).toHaveLength(1);
  });

  it('simulateInboundMessage appends a real normalized inbound message via the adapter', () => {
    const { result } = setup();
    const whatsappEnquiry = result.current.enquiries.find(e => e.channel === 'whatsapp');
    const before = whatsappEnquiry.thread.length;

    act(() => {
      result.current.simulateInboundMessage(whatsappEnquiry.id, 'Still keen, please confirm price');
    });

    const updated = result.current.enquiries.find(e => e.id === whatsappEnquiry.id);
    expect(updated.thread.length).toBe(before + 1);
    const lastMsg = updated.thread[updated.thread.length - 1];
    expect(lastMsg.dir).toBe('inbound');
    expect(lastMsg.text).toBe('Still keen, please confirm price');
    expect(updated.unread).toBe(true);
  });

  it('does nothing for channels without a connected adapter (e.g. tiktok) rather than throwing', () => {
    const { result } = setup();
    const tiktokEnquiry = result.current.enquiries.find(e => e.channel === 'tiktok');
    if (!tiktokEnquiry) return; // fixture data may not include one; not this test's concern
    expect(() => act(() => {
      result.current.simulateInboundMessage(tiktokEnquiry.id, 'hello');
    })).not.toThrow();
  });

  it('replyEnquiry on a Facebook enquiry (no customer record) still routes through the Facebook adapter', async () => {
    const { result } = setup();
    const fbEnquiry = result.current.enquiries.find(e => e.channel === 'facebook');
    expect(fbEnquiry).toBeTruthy();
    expect(fbEnquiry.customerId).toBeNull(); // walk-in social contact, no CRM record — exercises the fallback address

    await act(async () => {
      await result.current.replyEnquiry(fbEnquiry.id, 'Ja, ons het een in voorraad', 'facebook');
    });

    const adapter = getAdapter('facebook');
    expect(adapter.sentLog).toHaveLength(1);
  });

  it('simulateInboundMessage works for Instagram (no customer record)', () => {
    const { result } = setup();
    const igEnquiry = result.current.enquiries.find(e => e.channel === 'instagram');
    expect(igEnquiry).toBeTruthy();

    act(() => {
      result.current.simulateInboundMessage(igEnquiry.id, 'Do you have it in blue?');
    });

    const updated = result.current.enquiries.find(e => e.id === igEnquiry.id);
    const lastMsg = updated.thread[updated.thread.length - 1];
    expect(lastMsg.dir).toBe('inbound');
    expect(lastMsg.text).toBe('Do you have it in blue?');
  });
});

describe('MidasContext demo-state persistence', () => {
  beforeEach(() => { _resetRegistry(); localStorage.clear(); });

  it('persists a state change to localStorage after the first render', async () => {
    const { result } = setup();
    expect(loadDemoState()).toBeNull(); // nothing saved yet on initial mount

    act(() => {
      result.current.simulateInboundMessage(
        result.current.enquiries.find(e => e.channel === 'whatsapp').id,
        'Persisted message',
      );
    });

    await waitFor(() => expect(loadDemoState()).not.toBeNull());
    const saved = loadDemoState();
    expect(saved.enquiries.some(e => e.thread.some(m => m.text === 'Persisted message'))).toBe(true);
  });

  it('resetDemoData clears localStorage and restores the original enquiry count', async () => {
    const { result } = setup();
    const originalCount = result.current.enquiries.length;

    act(() => {
      result.current.addEnquiry({ customerName: 'Extra Walk-in' });
    });
    await waitFor(() => expect(loadDemoState()).not.toBeNull());
    expect(result.current.enquiries.length).toBe(originalCount + 1);

    act(() => { result.current.resetDemoData(); });

    expect(result.current.enquiries.length).toBe(originalCount);
    // clearDemoState() runs synchronously inside resetDemoData, but the
    // persist-on-change effect then legitimately re-saves the (now-default)
    // state on the next render — that's harmless, since it's byte-for-byte
    // the same content the seed imports would produce on a fresh load.
    await waitFor(() => expect(loadDemoState()?.enquiries.length).toBe(originalCount));
  });

  it('hydrates from a pre-existing localStorage value on a fresh module load', async () => {
    localStorage.setItem('midas-connect-demo-state-v1', JSON.stringify({
      customers: [], enquiries: [{ id: 'hydrated-enq', thread: [] }], quotes: [], orders: [],
    }));

    // MidasContext reads localStorage once at module scope, so a plain
    // re-import (already cached by the test runner) wouldn't re-trigger
    // hydration — reset the module registry to force a genuinely fresh load,
    // the same way a real browser page reload would be a fresh module load.
    vi.resetModules();
    // MidasContext.jsx's own internal `import ... from '../auth/AuthContext.jsx'`
    // (no query string) gets freshly re-evaluated by resetModules() too — so
    // the wrapper here must import that *exact same unqueried specifier* to
    // land in the same module-cache entry (and therefore the same
    // React.createContext() instance) as the one MidasContext.jsx itself
    // resolves internally. A query-suffixed re-import of AuthContext.jsx
    // (e.g. '?hydration-test') is a *different* cache entry — a third,
    // still-mismatched Context object — which is exactly the trap that made
    // the first attempt at this fix still fail with the same error.
    const freshAuth = await import('../../auth/AuthContext.jsx');
    const fresh = await import('../MidasContext.jsx?hydration-test');
    const { result } = renderHook(() => fresh.useMidas(), {
      wrapper: ({ children }) => <freshAuth.AuthProvider><fresh.MidasProvider>{children}</fresh.MidasProvider></freshAuth.AuthProvider>,
    });

    expect(result.current.enquiries).toEqual([{ id: 'hydrated-enq', thread: [] }]);
  });
});
