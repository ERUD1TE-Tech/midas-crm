// src/__tests__/storeName.test.js — regression test for a real bug found
// 2026-08-29: `store.name` in src/data/enquiries.js was fixed from the stale
// "Midas Paarl" to "Midas Bredasdorp", but several *other* user-visible
// strings (quick replies, AI draft text, page subtitles) still hardcoded the
// old name — the first fix only patched one data field, not the underlying
// class of bug. This test greps the actual source files for the stale name
// so a future edit can't silently reintroduce it in a string literal.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC_DIR = dirname(dirname(fileURLToPath(import.meta.url)));

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (entry === '__tests__') continue; // avoid this test file's own explanatory comment matching itself
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.(js|jsx)$/.test(entry)) out.push(full);
  }
  return out;
}

describe('stale store-name regression guard', () => {
  it('no source file references the retired "Midas Paarl" name', () => {
    const offenders = [];
    for (const file of walk(SRC_DIR)) {
      const content = readFileSync(file, 'utf8');
      if (content.includes('Midas Paarl')) offenders.push(file);
    }
    expect(offenders).toEqual([]);
  });
});
