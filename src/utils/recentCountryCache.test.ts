import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_CACHED_COUNTRIES,
  readRecentCountrySection,
  writeRecentCountrySection,
} from './recentCountryCache';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

test('recentCountryCache stores, retrieves, and expires country sections', () => {
  const storage = createMemoryStorage();
  const t0 = 1_700_000_000_000;
  writeRecentCountrySection('ZAF', 'indicators', { gdp: 400 }, { nowMs: t0, storage });

  assert.deepEqual(
    readRecentCountrySection<{ gdp: number }>('zaf', 'indicators', { nowMs: t0 + 1000, storage }),
    { gdp: 400 }
  );
  assert.equal(
    readRecentCountrySection('ZAF', 'indicators', { nowMs: t0 + 1000 * 60 * 60 * 7, storage }),
    null
  );
});

test('recentCountryCache evicts least recently touched countries past MAX_CACHED_COUNTRIES', () => {
  const storage = createMemoryStorage();
  const base = 1_700_000_000_000;
  for (let i = 0; i < MAX_CACHED_COUNTRIES + 3; i++) {
    const code = `C${String(i).padStart(2, '0')}`;
    writeRecentCountrySection(code, 'dossier', { idx: i }, { nowMs: base + i * 1000, storage });
  }

  // Oldest 3 should be evicted
  assert.equal(readRecentCountrySection('C00', 'dossier', { nowMs: base + 50_000, storage }), null);
  assert.equal(readRecentCountrySection('C02', 'dossier', { nowMs: base + 50_000, storage }), null);
  // Newest retained
  assert.deepEqual(
    readRecentCountrySection<{ idx: number }>(`C${String(MAX_CACHED_COUNTRIES + 2).padStart(2, '0')}`, 'dossier', {
      nowMs: base + 50_000,
      storage,
    }),
    { idx: MAX_CACHED_COUNTRIES + 2 }
  );
});
