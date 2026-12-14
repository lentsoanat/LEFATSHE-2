/**
 * Bounded localStorage LRU cache for recently viewed country payloads
 * (World Bank indicators, dossiers, official stats). Keeps revisit opens instant
 * and degrades gracefully when storage is unavailable or near quota.
 */

export const RECENT_COUNTRY_CACHE_KEY = 'lefatshe:recent-country-payloads:v1';
export const MAX_CACHED_COUNTRIES = 10;
export const RECENT_COUNTRY_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

export type CountryCacheSection = 'indicators' | 'dossier' | 'officialStats';

interface CachedCountryBucket {
  iso3: string;
  touchedAt: number;
  indicators?: { ts: number; data: unknown };
  dossier?: { ts: number; data: unknown };
  officialStats?: { ts: number; data: unknown };
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function getStorage(custom?: StorageLike): StorageLike | null {
  if (custom) return custom;
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

function readAllBuckets(storage: StorageLike | null): CachedCountryBucket[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(RECENT_COUNTRY_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (b): b is CachedCountryBucket =>
        Boolean(b) &&
        typeof b === 'object' &&
        typeof (b as CachedCountryBucket).iso3 === 'string' &&
        typeof (b as CachedCountryBucket).touchedAt === 'number'
    );
  } catch {
    return [];
  }
}

function persistBuckets(storage: StorageLike | null, buckets: CachedCountryBucket[]): void {
  if (!storage) return;
  const sorted = [...buckets]
    .sort((a, b) => b.touchedAt - a.touchedAt)
    .slice(0, MAX_CACHED_COUNTRIES);

  for (let keep = sorted.length; keep >= 1; keep--) {
    try {
      storage.setItem(RECENT_COUNTRY_CACHE_KEY, JSON.stringify(sorted.slice(0, keep)));
      return;
    } catch {
      // Evict oldest country bucket on QuotaExceededError
    }
  }
  try {
    storage.removeItem(RECENT_COUNTRY_CACHE_KEY);
  } catch {
    // Ignore storage lock
  }
}

export function readRecentCountrySection<T>(
  iso3: string,
  section: CountryCacheSection,
  options?: { ttlMs?: number; nowMs?: number; storage?: StorageLike }
): T | null {
  const code = iso3.trim().toUpperCase();
  if (!code) return null;
  const storage = getStorage(options?.storage);
  const buckets = readAllBuckets(storage);
  const match = buckets.find((b) => b.iso3 === code);
  const entry = match?.[section];
  if (!entry) return null;

  const ttl = options?.ttlMs ?? RECENT_COUNTRY_TTL_MS;
  const now = options?.nowMs ?? Date.now();
  if (now - entry.ts > ttl) return null;

  return entry.data as T;
}

export function writeRecentCountrySection<T>(
  iso3: string,
  section: CountryCacheSection,
  data: T,
  options?: { nowMs?: number; storage?: StorageLike }
): void {
  const code = iso3.trim().toUpperCase();
  if (!code) return;
  const storage = getStorage(options?.storage);
  if (!storage) return;

  const now = options?.nowMs ?? Date.now();
  const buckets = readAllBuckets(storage);
  const existing = buckets.find((b) => b.iso3 === code);
  if (existing) {
    existing.touchedAt = now;
    existing[section] = { ts: now, data };
  } else {
    buckets.push({
      iso3: code,
      touchedAt: now,
      [section]: { ts: now, data },
    });
  }
  persistBuckets(storage, buckets);
}

export function clearRecentCountryCache(storage?: StorageLike): void {
  const store = getStorage(storage);
  if (!store) return;
  try {
    store.removeItem(RECENT_COUNTRY_CACHE_KEY);
  } catch {
    // Ignore
  }
}
