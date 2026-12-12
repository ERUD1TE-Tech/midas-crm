// src/connectors/registry.js — pick the right adapter per channel.
//
// Client-safe: only ever imports mock adapters directly, so real-adapter
// modules (which import Node's `crypto` and expect server-side config) never
// end up in the browser bundle. A future server process is what will import
// the real adapters directly and pass them real config — see docs/CONNECTORS.md.

import { WhatsAppMockAdapter } from './whatsapp/mockAdapter.js';
import { EmailMockAdapter } from './email/mockAdapter.js';
import { FacebookMockAdapter } from './facebook/mockAdapter.js';
import { InstagramMockAdapter } from './instagram/mockAdapter.js';

const mockAdapters = {
  whatsapp: () => new WhatsAppMockAdapter(),
  email: () => new EmailMockAdapter(),
  facebook: () => new FacebookMockAdapter(),
  instagram: () => new InstagramMockAdapter(),
};

const instances = new Map();

/**
 * @param {import('./types.js').ChannelId} channel
 * @returns {import('./base/ChannelAdapter.js').ChannelAdapter}
 */
export function getAdapter(channel) {
  if (!instances.has(channel)) {
    const factory = mockAdapters[channel];
    if (!factory) throw new Error(`No adapter registered for channel "${channel}" yet.`);
    instances.set(channel, factory());
  }
  return instances.get(channel);
}

/** Test-only: reset adapter singletons between test files. */
export function _resetRegistry() {
  instances.clear();
}
