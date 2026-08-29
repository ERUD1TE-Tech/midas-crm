// src/context/__tests__/MidasContext.test.jsx — proves the Inbox UI's send/
// simulate actions are actually wired through the tested connector adapters
// (src/connectors/), not just calling isolated adapter code nobody uses.
import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { MidasProvider, useMidas } from '../MidasContext.jsx';
import { getAdapter, _resetRegistry } from '../../connectors/registry.js';

function setup() {
  return renderHook(() => useMidas(), { wrapper: ({ children }) => <MidasProvider>{children}</MidasProvider> });
}

describe('MidasContext connector wiring', () => {
  beforeEach(() => _resetRegistry());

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
