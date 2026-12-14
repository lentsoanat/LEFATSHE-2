import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  Bookmark,
  Check,
  CloudLightning,
  Newspaper,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import type {
  CountryMetadata,
  CountryOverviewMetrics,
  WeatherDisruptionEvent,
} from '../types/atlas';
import { CountryFlag } from './CountryFlag';
import {
  computeWatchlistChanges,
  findHazardsForCountry,
  formatWatchlistVisitedLabel,
  MAX_WATCHLIST_COUNTRIES,
  requestHazardNotificationOptIn,
  type WatchlistStore,
} from '../utils/watchlist';
import { fetchCountryLiveFeed } from '../services/dataService';

interface WatchlistModalProps {
  open: boolean;
  onClose: () => void;
  store: WatchlistStore;
  countries: CountryMetadata[];
  countriesByIso3: Record<string, CountryMetadata>;
  overviewByIso3: Record<string, CountryOverviewMetrics>;
  weatherEvents: WeatherDisruptionEvent[];
  onToggleFollow: (iso3: string) => void;
  onMarkAllSeen: (headlinesByIso3: Record<string, string | null>) => void;
  onSetHazardAlertsOptIn: (enabled: boolean) => void;
  onSelectCountry: (iso3: string) => void;
}

const formatVisitedLabel = (iso: string | null): string => formatWatchlistVisitedLabel(iso);

export const WatchlistModal: React.FC<WatchlistModalProps> = ({
  open,
  onClose,
  store,
  countries,
  countriesByIso3,
  overviewByIso3,
  weatherEvents,
  onToggleFollow,
  onMarkAllSeen,
  onSetHazardAlertsOptIn,
  onSelectCountry,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [headlinesByIso3, setHeadlinesByIso3] = useState<Record<string, string | null>>({});
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);
  const [seenFeedback, setSeenFeedback] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Fetch latest top headline for followed countries lazily when Watchlist opens (max 6 at a time)
  useEffect(() => {
    if (!open || store.followedIso3s.length === 0) return;
    let cancelled = false;
    const toFetch = store.followedIso3s
      .slice(0, 6)
      .filter((iso3) => !(iso3 in headlinesByIso3));

    if (toFetch.length === 0) return;

    void Promise.allSettled(
      toFetch.map(async (iso3) => {
        const meta = countriesByIso3[iso3];
        if (!meta) return [iso3, null] as const;
        const feed = await fetchCountryLiveFeed(meta);
        const firstHeadline = feed.items[0]?.headline ?? null;
        return [iso3, firstHeadline] as const;
      })
    ).then((results) => {
      if (cancelled) return;
      const next: Record<string, string | null> = {};
      for (const r of results) {
        if (r.status === 'fulfilled') {
          next[r.value[0]] = r.value[1];
        }
      }
      if (Object.keys(next).length > 0) {
        setHeadlinesByIso3((prev) => ({ ...prev, ...next }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [open, store.followedIso3s, countriesByIso3, headlinesByIso3]);

  const followedRows = useMemo(() => {
    return store.followedIso3s
      .map((iso3) => {
        const country = countriesByIso3[iso3];
        if (!country) return null;
        const hazards = findHazardsForCountry(country, weatherEvents);
        const changes = computeWatchlistChanges(
          iso3,
          store.snapshots[iso3],
          overviewByIso3[iso3],
          hazards,
          headlinesByIso3[iso3] ?? null
        );
        return { country, changes };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row));
  }, [store.followedIso3s, store.snapshots, countriesByIso3, overviewByIso3, weatherEvents, headlinesByIso3]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return countries
      .filter(
        (c) =>
          !store.followedIso3s.includes(c.cca3) &&
          (c.name.toLowerCase().includes(q) ||
            c.cca3.toLowerCase().includes(q) ||
            (c.capital || '').toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [searchQuery, countries, store.followedIso3s]);

  const totalChangeCount = useMemo(
    () => followedRows.filter((r) => r.changes.hasChanges).length,
    [followedRows]
  );

  const handleToggleNotifications = async () => {
    setNotifFeedback(null);
    if (store.hazardAlertsOptIn) {
      onSetHazardAlertsOptIn(false);
      setNotifFeedback('Browser hazard alerts turned off.');
      return;
    }
    const result = await requestHazardNotificationOptIn();
    if (result === 'granted') {
      onSetHazardAlertsOptIn(true);
      setNotifFeedback('Browser hazard alerts enabled for your followed countries.');
    } else if (result === 'unsupported') {
      onSetHazardAlertsOptIn(false);
      setNotifFeedback('Browser notifications are not supported in this environment.');
    } else {
      onSetHazardAlertsOptIn(false);
      setNotifFeedback('Permission was not granted. You can allow notifications in browser settings.');
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/65 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Country Watchlist"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        data-testid="watchlist-modal"
        className="liquid-glass modal-luminous-shell relative w-full max-w-3xl max-h-[86dvh] overflow-y-auto rounded-3xl p-5 sm:p-6 atlas-scroll"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-600 dark:text-cyan-300">
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Device Watchlist · Saved locally</span>
            </div>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
              What changed since your last visit
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Follow up to {MAX_WATCHLIST_COUNTRIES} countries to track indicator shifts, new GDACS/EONET hazards, and headlines.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Watchlist"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-900/10 dark:border-white/12 bg-slate-900/[0.04] dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 hover:bg-slate-900/[0.09] dark:hover:bg-white/[0.12]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Add Country Search + Opt-in Hazard Alerts Control */}
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Follow a country (e.g. Kenya, Brazil, Japan)…"
              aria-label="Search country to follow"
              className="w-full rounded-xl border border-slate-900/12 dark:border-white/12 bg-white/80 dark:bg-slate-950/60 py-2 pl-9 pr-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
            {searchMatches.length > 0 && (
              <div className="mt-1.5 rounded-xl border border-slate-900/10 dark:border-white/12 bg-white/95 dark:bg-slate-900/95 p-1.5 shadow-lg">
                {searchMatches.map((c) => (
                  <button
                    key={c.cca3}
                    type="button"
                    onClick={() => {
                      onToggleFollow(c.cca3);
                      setSearchQuery('');
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-900 dark:text-slate-100 hover:bg-cyan-500/12 transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <CountryFlag
                        svgUrl={c.flagSvg}
                        pngUrl={c.flagPng}
                        alt={c.flagAlt}
                        iso2={c.cca2}
                        size="xs"
                      />
                      <span className="truncate font-medium">{c.name}</span>
                      <span className="text-[10.5px] text-slate-500">{c.capital}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-cyan-700 dark:text-cyan-300">
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Follow
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            data-testid="watchlist-notif-optin-btn"
            aria-pressed={store.hazardAlertsOptIn}
            onClick={() => void handleToggleNotifications()}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              store.hazardAlertsOptIn
                ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                : 'border-slate-900/12 dark:border-white/15 bg-slate-900/[0.04] dark:bg-white/[0.06] text-slate-800 dark:text-slate-100 hover:border-cyan-500/45'
            }`}
          >
            {store.hazardAlertsOptIn ? (
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {store.hazardAlertsOptIn ? 'Hazard Alerts: On' : 'Opt in to Hazard Alerts'}
            </span>
          </button>
        </div>

        {notifFeedback && (
          <p className="mt-2 text-[11px] text-cyan-700 dark:text-cyan-300">{notifFeedback}</p>
        )}

        {/* Action Strip */}
        {followedRows.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/10 dark:border-white/10 pb-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Following <strong className="text-slate-900 dark:text-white">{followedRows.length}</strong>{' '}
              {followedRows.length === 1 ? 'country' : 'countries'}
              {totalChangeCount > 0
                ? ` · ${totalChangeCount} with updates since your last visit`
                : ' · all caught up'}
            </p>
            <button
              type="button"
              onClick={() => {
                onMarkAllSeen(headlinesByIso3);
                setSeenFeedback(true);
                window.setTimeout(() => setSeenFeedback(false), 1800);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-900/12 dark:border-white/12 bg-slate-900/[0.04] dark:bg-white/[0.05] px-2.5 text-[11.5px] font-semibold text-slate-800 dark:text-slate-100 hover:border-cyan-500/40"
            >
              <Check className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
              <span>{seenFeedback ? 'Snapshot Updated' : 'Mark All Seen'}</span>
            </button>
          </div>
        )}

        {/* Followed Country Cards */}
        <div className="mt-4 space-y-3">
          {followedRows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-900/15 dark:border-white/15 p-6 text-center">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Your watchlist is empty
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Search above or click Follow inside any country profile to track changes on this device.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {['ZAF', 'KEN', 'NGA', 'JPN', 'BRA'].map((iso3) => {
                  const c = countriesByIso3[iso3];
                  if (!c) return null;
                  return (
                    <button
                      key={iso3}
                      type="button"
                      onClick={() => onToggleFollow(iso3)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/10 dark:border-white/12 bg-slate-900/[0.03] dark:bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 hover:border-cyan-500/45"
                    >
                      <Plus className="h-3 w-3 text-cyan-500" aria-hidden="true" />
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            followedRows.map(({ country, changes }) => (
              <article
                key={country.cca3}
                className="rounded-2xl border border-slate-900/10 dark:border-white/10 bg-slate-900/[0.02] dark:bg-white/[0.03] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCountry(country.cca3);
                      onClose();
                    }}
                    className="flex items-center gap-2.5 text-left group min-w-0"
                  >
                    <CountryFlag
                      svgUrl={country.flagSvg}
                      pngUrl={country.flagPng}
                      alt={country.flagAlt}
                      iso2={country.cca2}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-950 dark:text-white group-hover:text-cyan-500 transition-colors">
                        {country.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {country.capital} · Last checked {formatVisitedLabel(changes.lastVisitedAt)}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {changes.hasChanges && (
                      <span className="rounded-lg bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 text-[10.5px] font-semibold text-cyan-800 dark:text-cyan-200">
                        Updated
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleFollow(country.cca3)}
                      aria-label={`Unfollow ${country.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-500/12 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Change Details */}
                <div className="mt-3 space-y-2">
                  {changes.indicatorChanges.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {changes.indicatorChanges.map((diff) => (
                        <div
                          key={diff.key}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-900 dark:text-emerald-200"
                        >
                          <TrendingUp className="h-3 w-3" aria-hidden="true" />
                          <span className="font-semibold">{diff.label}:</span>
                          <span>
                            {diff.prevDisplay} → {diff.nextDisplay} ({diff.deltaLabel})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {changes.newHazards.length > 0 ? (
                    <div className="space-y-1">
                      {changes.newHazards.slice(0, 2).map((h) => (
                        <div
                          key={h.id}
                          className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-[11.5px] text-rose-900 dark:text-rose-200"
                        >
                          <CloudLightning className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" aria-hidden="true" />
                          <span>
                            <strong>New hazard:</strong> {h.title}{' '}
                            <span className="opacity-75">({h.sourceName})</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : changes.activeHazards.length > 0 ? (
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      {changes.activeHazards.length} ongoing regional{' '}
                      {changes.activeHazards.length === 1 ? 'hazard' : 'hazards'} (no new alerts since last visit).
                    </p>
                  ) : null}

                  {changes.nextHeadline && (
                    <div
                      className={`flex items-start gap-2 rounded-xl px-2.5 py-1.5 text-[11.5px] ${
                        changes.headlineChanged
                          ? 'border border-cyan-500/25 bg-cyan-500/10 text-cyan-950 dark:text-cyan-100'
                          : 'bg-slate-900/[0.03] dark:bg-white/[0.03] text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Newspaper className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-500" aria-hidden="true" />
                      <span>
                        {changes.headlineChanged ? <strong>New headline: </strong> : null}
                        {changes.nextHeadline}
                      </span>
                    </div>
                  )}

                  {!changes.hasChanges && !changes.nextHeadline && changes.activeHazards.length === 0 && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      No new indicators, hazards, or headlines since your last visit.
                    </p>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
