// src/persistence/localStorageStore.js — thin, defensive localStorage wrapper.
//
// Exists so the demo's live state (enquiries, quotes, orders) survives a
// page reload during a pitch instead of resetting to the hardcoded seed
// data — a real usability risk for a client-facing demo. Wrapped in
// try/catch throughout because localStorage can throw (private browsing,
// disabled storage, quota exceeded) and a demo tool must never crash over
// a missing persistence nice-to-have.

const STORAGE_KEY = 'midas-connect-demo-state-v1';

/**
 * @returns {{ customers?, enquiries?, quotes?, orders? } | null}
 */
export function loadDemoState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveDemoState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage unavailable/full — the demo still works in-memory for this
    // session, it just won't survive a reload. Not worth surfacing to the
    // user as an error for a nice-to-have.
  }
}

export function clearDemoState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Same reasoning as saveDemoState.
  }
}
