import type {
  CountryMetadata,
  CountryOverviewMetrics,
  WeatherDisruptionEvent,
} from '../types/atlas';
import { formatCompactCurrency, formatCompactNumber } from './atlasMath';

export const WATCHLIST_STORAGE_KEY = 'lefatshe:watchlist:v1';
export const MAX_WATCHLIST_COUNTRIES = 15;

export interface WatchlistCountrySnapshot {
  iso3: string;
  lastVisitedAt: string;
  gdp: number | null;
  gdpGrowth: number | null;
  inflation: number | null;
  population: number | null;
  hazardIds: string[];
  topHeadline: string | null;
}

export interface WatchlistStore {
  followedIso3s: string[];
  snapshots: Record<string, WatchlistCountrySnapshot>;
  /** Strictly opt-in: browser Notification API is never prompted or fired unless true. */
  hazardAlertsOptIn: boolean;
  notifiedHazardIds: string[];
}

export interface WatchlistIndicatorDiff {
  key: 'gdp' | 'gdpGrowth' | 'inflation' | 'population';
  label: string;
  prevDisplay: string;
  nextDisplay: string;
  deltaLabel: string;
}

export interface WatchlistCountryChanges {
  iso3: string;
  hasPreviousVisit: boolean;
  lastVisitedAt: string | null;
  hasChanges: boolean;
  indicatorChanges: WatchlistIndicatorDiff[];
  newHazards: WeatherDisruptionEvent[];
  activeHazards: WeatherDisruptionEvent[];
  headlineChanged: boolean;
  nextHeadline: string | null;
  previousHeadline: string | null;
}

export const EMPTY_WATCHLIST_STORE: WatchlistStore = {
  followedIso3s: [],
  snapshots: {},
  hazardAlertsOptIn: false,
  notifiedHazardIds: [],
};

function sanitizeIso3List(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const out: string[] = [];
  for (const item of input) {
    if (typeof item === 'string') {
      const code = item.trim().toUpperCase();
      if (/^[A-Z]{3}$/.test(code) && !out.includes(code)) {
        out.push(code);
        if (out.length >= MAX_WATCHLIST_COUNTRIES) break;
      }
    }
  }
  return out;
}

export function loadWatchlistStore(): WatchlistStore {
  if (typeof window === 'undefined') return { ...EMPTY_WATCHLIST_STORE };
  try {
    const raw = window.localStorage.getItem(WATCHLIST_STORAGE_KEY);
    if (!raw) return { ...EMPTY_WATCHLIST_STORE };
    const parsed = JSON.parse(raw) as Partial<WatchlistStore>;
    const followedIso3s = sanitizeIso3List(parsed.followedIso3s);
    const snapshots: Record<string, WatchlistCountrySnapshot> = {};
    if (parsed.snapshots && typeof parsed.snapshots === 'object') {
      for (const code of followedIso3s) {
        const snap = (parsed.snapshots as Record<string, WatchlistCountrySnapshot>)[code];
        if (snap && typeof snap === 'object') {
          snapshots[code] = {
            iso3: code,
            lastVisitedAt:
              typeof snap.lastVisitedAt === 'string'
                ? snap.lastVisitedAt
                : new Date().toISOString(),
            gdp: typeof snap.gdp === 'number' && Number.isFinite(snap.gdp) ? snap.gdp : null,
            gdpGrowth:
              typeof snap.gdpGrowth === 'number' && Number.isFinite(snap.gdpGrowth)
                ? snap.gdpGrowth
                : null,
            inflation:
              typeof snap.inflation === 'number' && Number.isFinite(snap.inflation)
                ? snap.inflation
                : null,
            population:
              typeof snap.population === 'number' && Number.isFinite(snap.population)
                ? snap.population
                : null,
            hazardIds: Array.isArray(snap.hazardIds)
              ? snap.hazardIds.filter((id): id is string => typeof id === 'string').slice(0, 40)
              : [],
            topHeadline: typeof snap.topHeadline === 'string' ? snap.topHeadline : null,
          };
        }
      }
    }
    return {
      followedIso3s,
      snapshots,
      hazardAlertsOptIn: parsed.hazardAlertsOptIn === true,
      notifiedHazardIds: Array.isArray(parsed.notifiedHazardIds)
        ? parsed.notifiedHazardIds
            .filter((id): id is string => typeof id === 'string')
            .slice(-80)
        : [],
    };
  } catch {
    return { ...EMPTY_WATCHLIST_STORE };
  }
}

export function saveWatchlistStore(store: WatchlistStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore private-mode / quota errors
  }
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

/**
 * Matches active hazards relevant to a followed country by name/hint or within 850 km.
 */
export function findHazardsForCountry(
  country: Pick<CountryMetadata, 'name' | 'officialName' | 'latlng'>,
  events: readonly WeatherDisruptionEvent[]
): WeatherDisruptionEvent[] {
  const nameLower = country.name.toLowerCase();
  const officialLower = (country.officialName || '').toLowerCase();
  const coords =
    Array.isArray(country.latlng) &&
    Number.isFinite(country.latlng[0]) &&
    Number.isFinite(country.latlng[1])
      ? country.latlng
      : null;

  return events.filter((ev) => {
    const hint = (ev.countryHint || '').toLowerCase();
    const title = (ev.title || '').toLowerCase();
    if (
      (nameLower.length >= 3 && (hint.includes(nameLower) || title.includes(nameLower))) ||
      (officialLower.length >= 4 && hint.includes(officialLower))
    ) {
      return true;
    }
    const evLon = ev.coordinates?.[0];
    const evLat = ev.coordinates?.[1];
    if (coords && Number.isFinite(evLat) && Number.isFinite(evLon)) {
      return haversineKm(coords[0], coords[1], evLat, evLon) <= 850;
    }
    return false;
  });
}

export function buildWatchlistSnapshot(
  iso3: string,
  overview: Partial<CountryOverviewMetrics> | undefined,
  activeHazards: readonly WeatherDisruptionEvent[],
  topHeadline: string | null = null,
  visitedAt: string = new Date().toISOString()
): WatchlistCountrySnapshot {
  return {
    iso3: iso3.toUpperCase(),
    lastVisitedAt: visitedAt,
    gdp: overview?.gdp?.value ?? null,
    gdpGrowth: overview?.gdpGrowth?.value ?? null,
    inflation: overview?.inflation?.value ?? null,
    population: overview?.population?.value ?? null,
    hazardIds: activeHazards.map((h) => h.id).slice(0, 40),
    topHeadline: topHeadline?.trim() || null,
  };
}

export function toggleWatchlistCountry(
  store: WatchlistStore,
  iso3: string,
  initialSnapshot?: WatchlistCountrySnapshot
): WatchlistStore {
  const code = iso3.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) return store;

  if (store.followedIso3s.includes(code)) {
    const nextSnapshots = { ...store.snapshots };
    delete nextSnapshots[code];
    return {
      ...store,
      followedIso3s: store.followedIso3s.filter((c) => c !== code),
      snapshots: nextSnapshots,
    };
  }

  const followedIso3s = [code, ...store.followedIso3s].slice(0, MAX_WATCHLIST_COUNTRIES);
  const snapshots = { ...store.snapshots };
  if (initialSnapshot) {
    snapshots[code] = { ...initialSnapshot, iso3: code };
  }
  return {
    ...store,
    followedIso3s,
    snapshots,
  };
}

export function computeWatchlistChanges(
  iso3: string,
  previous: WatchlistCountrySnapshot | undefined,
  currentOverview: Partial<CountryOverviewMetrics> | undefined,
  activeHazards: readonly WeatherDisruptionEvent[],
  currentHeadline: string | null = null
): WatchlistCountryChanges {
  const code = iso3.toUpperCase();
  if (!previous) {
    return {
      iso3: code,
      hasPreviousVisit: false,
      lastVisitedAt: null,
      hasChanges: activeHazards.length > 0,
      indicatorChanges: [],
      newHazards: [...activeHazards],
      activeHazards: [...activeHazards],
      headlineChanged: false,
      nextHeadline: currentHeadline,
      previousHeadline: null,
    };
  }

  const indicatorChanges: WatchlistIndicatorDiff[] = [];

  const curGdp = currentOverview?.gdp?.value ?? null;
  if (previous.gdp !== null && curGdp !== null && Math.abs(curGdp - previous.gdp) / Math.max(1, Math.abs(previous.gdp)) >= 0.005) {
    const pct = ((curGdp - previous.gdp) / Math.abs(previous.gdp)) * 100;
    indicatorChanges.push({
      key: 'gdp',
      label: 'GDP',
      prevDisplay: formatCompactCurrency(previous.gdp),
      nextDisplay: formatCompactCurrency(curGdp),
      deltaLabel: `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`,
    });
  }

  const curGrowth = currentOverview?.gdpGrowth?.value ?? null;
  if (previous.gdpGrowth !== null && curGrowth !== null && Math.abs(curGrowth - previous.gdpGrowth) >= 0.1) {
    const diff = curGrowth - previous.gdpGrowth;
    indicatorChanges.push({
      key: 'gdpGrowth',
      label: 'GDP Growth',
      prevDisplay: `${previous.gdpGrowth.toFixed(1)}%`,
      nextDisplay: `${curGrowth.toFixed(1)}%`,
      deltaLabel: `${diff >= 0 ? '+' : ''}${diff.toFixed(1)} pp`,
    });
  }

  const curInflation = currentOverview?.inflation?.value ?? null;
  if (previous.inflation !== null && curInflation !== null && Math.abs(curInflation - previous.inflation) >= 0.1) {
    const diff = curInflation - previous.inflation;
    indicatorChanges.push({
      key: 'inflation',
      label: 'Inflation',
      prevDisplay: `${previous.inflation.toFixed(1)}%`,
      nextDisplay: `${curInflation.toFixed(1)}%`,
      deltaLabel: `${diff >= 0 ? '+' : ''}${diff.toFixed(1)} pp`,
    });
  }

  const curPop = currentOverview?.population?.value ?? null;
  if (previous.population !== null && curPop !== null && Math.abs(curPop - previous.population) / Math.max(1, previous.population) >= 0.005) {
    const pct = ((curPop - previous.population) / previous.population) * 100;
    indicatorChanges.push({
      key: 'population',
      label: 'Population',
      prevDisplay: formatCompactNumber(previous.population),
      nextDisplay: formatCompactNumber(curPop),
      deltaLabel: `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`,
    });
  }

  const prevIds = new Set(previous.hazardIds);
  const newHazards = activeHazards.filter((h) => !prevIds.has(h.id));

  const cleanPrevHeadline = previous.topHeadline?.trim() || null;
  const cleanNextHeadline = currentHeadline?.trim() || null;
  const headlineChanged = Boolean(
    cleanNextHeadline && cleanPrevHeadline && cleanNextHeadline !== cleanPrevHeadline
  );

  return {
    iso3: code,
    hasPreviousVisit: true,
    lastVisitedAt: previous.lastVisitedAt,
    hasChanges: indicatorChanges.length > 0 || newHazards.length > 0 || headlineChanged,
    indicatorChanges,
    newHazards,
    activeHazards: [...activeHazards],
    headlineChanged,
    nextHeadline: cleanNextHeadline,
    previousHeadline: cleanPrevHeadline,
  };
}

export function formatWatchlistVisitedLabel(iso: string | null, nowMs = Date.now()): string {
  if (!iso) return 'Just now';
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return 'Recently';
  const diffMs = Math.max(0, nowMs - parsed);
  if (diffMs < 60_000) return 'Just now';
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMs / 3_600_000);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.round(diffMs / 86_400_000);
  if (diffDays <= 30) return `${diffDays}d ago`;
  return new Date(parsed).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export type NotificationOptInResult = 'granted' | 'denied' | 'unsupported';

export async function requestHazardNotificationOptIn(): Promise<NotificationOptInResult> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  try {
    const res = await Notification.requestPermission();
    return res === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

/**
 * Dispatches in-browser notifications ONLY when the user has explicitly opted in
 * and browser permission is granted. Returns newly notified hazard IDs.
 */
export function dispatchOptInHazardNotifications(
  store: WatchlistStore,
  alerts: ReadonlyArray<{ countryName: string; hazard: WeatherDisruptionEvent }>
): string[] {
  if (
    !store.hazardAlertsOptIn ||
    typeof window === 'undefined' ||
    typeof Notification === 'undefined' ||
    Notification.permission !== 'granted'
  ) {
    return [];
  }

  const already = new Set(store.notifiedHazardIds);
  const newlyNotified: string[] = [];

  for (const { countryName, hazard } of alerts.slice(0, 3)) {
    if (already.has(hazard.id)) continue;
    try {
      new Notification(`LEFATSHE.WORLD · ${countryName} hazard alert`, {
        body: `${hazard.title}${hazard.magnitudeLabel ? ` (${hazard.magnitudeLabel})` : ''} — ${hazard.sourceName}`,
        tag: `lefatshe-hazard-${hazard.id}`,
      });
      already.add(hazard.id);
      newlyNotified.push(hazard.id);
    } catch {
      // Ignore notification delivery errors in restricted sandboxes
    }
  }
  return newlyNotified;
}
