import { describe, it, expect, beforeEach, vi } from 'vitest';
import { loadDemoState, saveDemoState, clearDemoState } from '../localStorageStore.js';

describe('localStorageStore', () => {
  beforeEach(() => localStorage.clear());

  it('returns null when nothing has been saved', () => {
    expect(loadDemoState()).toBeNull();
  });

  it('round-trips a saved state', () => {
    saveDemoState({ enquiries: [{ id: 'enq-1' }] });
    expect(loadDemoState()).toEqual({ enquiries: [{ id: 'enq-1' }] });
  });

  it('clearDemoState removes the saved state', () => {
    saveDemoState({ enquiries: [] });
    clearDemoState();
    expect(loadDemoState()).toBeNull();
  });

  it('returns null (not throws) if the stored value is corrupted JSON', () => {
    localStorage.setItem('midas-connect-demo-state-v1', '{not valid json');
    expect(loadDemoState()).toBeNull();
  });

  it('does not throw if localStorage.getItem itself throws (e.g. private browsing)', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    expect(() => loadDemoState()).not.toThrow();
    expect(loadDemoState()).toBeNull();
    spy.mockRestore();
  });

  it('does not throw if localStorage.setItem itself throws (e.g. quota exceeded)', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    expect(() => saveDemoState({ big: 'data' })).not.toThrow();
    spy.mockRestore();
  });
});
