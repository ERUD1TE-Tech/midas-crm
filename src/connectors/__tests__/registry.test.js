import { describe, it, expect, beforeEach } from 'vitest';
import { getAdapter, _resetRegistry } from '../registry.js';
import { WhatsAppMockAdapter } from '../whatsapp/mockAdapter.js';

describe('registry', () => {
  beforeEach(() => _resetRegistry());

  it('returns a working adapter for a registered channel', () => {
    const adapter = getAdapter('whatsapp');
    expect(adapter).toBeInstanceOf(WhatsAppMockAdapter);
  });

  it('returns the same instance on repeated calls (singleton per channel)', () => {
    expect(getAdapter('email')).toBe(getAdapter('email'));
  });

  it('throws a clear error for an unregistered channel', () => {
    expect(() => getAdapter('carrier-pigeon')).toThrow(/No adapter registered/);
  });
});
