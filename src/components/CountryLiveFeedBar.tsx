import { useMemo, useState } from 'react';
import { Globe2, Pause, Play, Radio, RefreshCw, X } from 'lucide-react';
import { motion } from 'motion/react';
import type {
  CountryLiveFeedItem,
  CountryMetadata,
  LiveFeedSubject,
} from '../types/atlas';
import type { WorldHeadlineClientItem } from '../services/dataService';
import { dockSlideUpVariants } from '../utils/motionPresets';
import { openInAppLink } from '../utils/inAppWindowBus';
import { CountryFlag } from './CountryFlag';

export type HeadlineFeedMode = 'mix' | 'local' | 'world';

interface CountryLiveFeedBarProps {
  country: CountryMetadata | null;
  items: CountryLiveFeedItem[];
  worldItems?: WorldHeadlineClientItem[];
  loading: boolean;
  worldLoading?: boolean;
  regionLabel?: string;
  onSelectFeedItem: (item: CountryLiveFeedItem) => void;
  onOpenCountryOverview: () => void;
  onRefresh: () => void;
  onRefreshWorld?: () => void;
  onHideFeed: () => void;
}

const SUBJECT_FILTER_OPTIONS: Array<{ value: 'all' | LiveFeedSubject; label: string }> = [
  { value: 'all', label: 'All Perspectives' },
  { value: 'tourism', label: 'Tourism & Travel' },
  { value: 'leisure', label: 'Culture & Leisure' },
  { value: 'social', label: 'Social & Viral' },
  { value: 'sports', label: 'Sports & Events' },
  { value: 'economy', label: 'Economy & IMF' },
  { value: 'health-un', label: 'WHO & UN SDG' },
  { value: 'ai-trends', label: 'AI & Tech' },
  { value: 'sectors', label: 'Sectors' },
  { value: 'human-interest', label: 'Human Interest' },
  { value: 'labor', label: 'Labor & ILO' },
  { value: 'demographics', label: 'Demographics' },
  { value: 'weather', label: 'Weather & Hazards' },
];

type UnifiedTickerItem =
  | {
      key: string;
      origin: 'local';
      tag: string;
      accentClass: string;
      headline: string;
      sourceName: string;
      timeLabel: string;
      localItem: CountryLiveFeedItem;
    }
  | {
      key: string;
      origin: 'world';
      tag: string;
      accentClass: string;
      headline: string;
      sourceName: string;
      timeLabel: string;
      url: string | null;
    };

function getSubjectAccentClass(subject: LiveFeedSubject): string {
  switch (subject) {
    case 'tourism':
      return 'text-teal-700 dark:text-teal-300';
    case 'leisure':
      return 'text-fuchsia-700 dark:text-fuchsia-300';
    case 'social':
      return 'text-indigo-700 dark:text-indigo-300';
    case 'sports':
      return 'text-lime-700 dark:text-lime-300';
    case 'health-un':
      return 'text-emerald-700 dark:text-emerald-300';
    case 'economy':
      return 'text-cyan-700 dark:text-cyan-300';
    case 'ai-trends':
      return 'text-violet-700 dark:text-violet-300';
    case 'sectors':
      return 'text-amber-700 dark:text-amber-300';
    case 'human-interest':
      return 'text-rose-700 dark:text-rose-300';
    case 'labor':
      return 'text-sky-700 dark:text-sky-300';
    case 'weather':
      return 'text-orange-700 dark:text-orange-300';
    default:
      return 'text-slate-700 dark:text-slate-300';
  }
}

export function CountryLiveFeedBar({
  country,
  items,
  worldItems = [],
  loading,
  worldLoading = false,
  regionLabel = 'World',
  onSelectFeedItem,
  onOpenCountryOverview,
  onRefresh,
  onRefreshWorld,
  onHideFeed,
}: CountryLiveFeedBarProps) {
  const [paused, setPaused] = useState(false);
  const [subjectFilter, setSubjectFilter] = useState<'all' | LiveFeedSubject>('all');
  const [feedMode, setFeedMode] = useState<HeadlineFeedMode>('mix');

  const effectiveMode: HeadlineFeedMode = country ? feedMode : 'world';

  const localEntries = useMemo<UnifiedTickerItem[]>(() => {
    const filtered =
      subjectFilter === 'all' ? items : items.filter((item) => item.subject === subjectFilter);
    return filtered.map((item) => ({
      key: `local-${item.id}`,
      origin: 'local',
      tag: item.subjectLabel,
      accentClass: getSubjectAccentClass(item.subject),
      headline: item.headline,
      sourceName: item.sourceName,
      timeLabel: item.collectedAtLabel,
      localItem: item,
    }));
  }, [items, subjectFilter]);

  const worldEntries = useMemo<UnifiedTickerItem[]>(() => {
    return worldItems.map((item) => ({
      key: `world-${item.id}`,
      origin: 'world',
      tag: item.scope === 'regional' ? item.regionLabel : 'World',
      accentClass:
        item.scope === 'regional'
          ? 'text-amber-700 dark:text-amber-300'
          : 'text-sky-700 dark:text-sky-300',
      headline: item.headline,
      sourceName: item.sourceName,
      timeLabel: item.timeLabel,
      url: item.url,
    }));
  }, [worldItems]);

  const visibleEntries = useMemo<UnifiedTickerItem[]>(() => {
    if (effectiveMode === 'local') return localEntries;
    if (effectiveMode === 'world') return worldEntries;

    // Mix mode: interleave local + world/regional while de-duplicating overlapping headlines
    const seen = new Set<string>();
    const mixed: UnifiedTickerItem[] = [];
    const maxLen = Math.max(localEntries.length, worldEntries.length);

    const pushIfNew = (entry: UnifiedTickerItem | undefined) => {
      if (!entry) return;
      const norm = entry.headline.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 64);
      if (!norm || seen.has(norm)) return;
      seen.add(norm);
      mixed.push(entry);
    };

    for (let i = 0; i < maxLen; i++) {
      pushIfNew(localEntries[i]);
      pushIfNew(worldEntries[i]);
    }
    return mixed;
  }, [effectiveMode, localEntries, worldEntries]);

  const isAnyLoading =
    effectiveMode === 'local'
      ? loading
      : effectiveMode === 'world'
        ? worldLoading
        : loading || worldLoading;

  const shouldScroll = visibleEntries.length >= 2 && !paused;
  const renderItems = shouldScroll ? [...visibleEntries, ...visibleEntries] : visibleEntries;
  const durationSec = Math.max(32, visibleEntries.length * 8.5);

  const handleEntryClick = (entry: UnifiedTickerItem) => {
    if (entry.origin === 'local') {
      onSelectFeedItem(entry.localItem);
      return;
    }
    if (entry.url) {
      openInAppLink({
        url: entry.url,
        title: `${entry.sourceName} · ${entry.headline}`,
      });
    }
  };

  const handleRefreshClick = () => {
    if (effectiveMode !== 'world' && country) {
      onRefresh();
    }
    if (effectiveMode !== 'local') {
      onRefreshWorld?.();
    }
  };

  return (
    <motion.section
      variants={dockSlideUpVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      aria-label="Local and world headlines live feed"
      data-testid="country-live-feed-bar"
      className="atlas-toast-bar fixed inset-x-0 bottom-0 z-30 flex h-10 items-center border-t border-slate-900/12 dark:border-white/12 bg-white/95 dark:bg-[#080E1B]/96 shadow-[0_-6px_24px_-12px_rgba(15,23,42,0.28)]"
    >
      {/* Left Anchor: Active Country or World/Regional Label */}
      <div className="flex h-full shrink-0 items-center gap-2 border-r border-slate-900/10 dark:border-white/10 px-2.5 sm:px-3.5">
        {effectiveMode === 'world' ? (
          <Globe2 className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
        ) : (
          <Radio className="h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
        )}
        {country && effectiveMode !== 'world' ? (
          <button
            type="button"
            onClick={onOpenCountryOverview}
            title={`Open ${country.name} full country panel`}
            className="flex items-center gap-1.5 text-left hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors"
          >
            <CountryFlag
              svgUrl={country.flagSvg}
              pngUrl={country.flagPng}
              alt={country.flagAlt}
              iso2={country.cca2}
              size="xs"
            />
            <span className="max-w-[96px] sm:max-w-[135px] truncate font-display text-xs font-semibold text-slate-950 dark:text-white">
              {country.name}
            </span>
          </button>
        ) : (
          <span className="font-display text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
            {regionLabel === 'Global' || regionLabel === 'World' ? 'World Wire' : `${regionLabel} & World`}
          </span>
        )}

        {/* Scope Switcher: Mix / Local / World */}
        {country && (
          <div
            role="group"
            aria-label="Headlines scope"
            data-testid="live-feed-scope-toggle"
            className="ml-1 inline-flex items-center rounded-md border border-slate-900/12 dark:border-white/12 bg-slate-100/80 dark:bg-slate-900/80 p-0.5 text-[10px] font-semibold"
          >
            {(['mix', 'local', 'world'] as const).map((mode) => {
              const active = feedMode === mode;
              const label = mode === 'mix' ? 'Mix' : mode === 'local' ? 'Local' : 'World';
              return (
                <button
                  key={mode}
                  type="button"
                  data-testid={`live-feed-scope-${mode}`}
                  aria-pressed={active}
                  onClick={() => setFeedMode(mode)}
                  className={`rounded px-1.5 py-0.5 transition-colors ${
                    active
                      ? 'bg-cyan-600 text-white dark:bg-cyan-500 dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Center Interactive Ticker Stream */}
      <div className="relative flex h-full min-w-0 flex-1 items-center overflow-hidden">
        {isAnyLoading && visibleEntries.length === 0 ? (
          <div className="truncate px-3 text-xs text-slate-600 dark:text-slate-400">
            {effectiveMode === 'world'
              ? 'Loading world & regional RSS headlines…'
              : `Streaming local & world headlines for ${country?.name ?? 'Earth'}…`}
          </div>
        ) : visibleEntries.length === 0 ? (
          <div className="flex items-center gap-2 truncate px-3 text-xs text-slate-600 dark:text-slate-400">
            <span>
              {effectiveMode === 'local' && subjectFilter !== 'all'
                ? `No items in this perspective for ${country?.name}.`
                : 'No headlines currently available — refresh to try again.'}
            </span>
            {subjectFilter !== 'all' && effectiveMode !== 'world' && (
              <button
                type="button"
                onClick={() => setSubjectFilter('all')}
                className="font-medium text-cyan-700 dark:text-cyan-300 hover:underline shrink-0"
              >
                Show all subjects
              </button>
            )}
          </div>
        ) : (
          <div
            className={`country-feed-track flex items-center gap-6 px-4 ${
              shouldScroll ? 'country-feed-marquee' : 'overflow-x-auto atlas-scroll'
            }`}
            style={
              shouldScroll
                ? ({ '--feed-duration': `${durationSec}s` } as React.CSSProperties)
                : undefined
            }
          >
            {renderItems.map((entry, idx) => (
              <button
                key={`${entry.key}-${idx}`}
                type="button"
                data-testid={idx < visibleEntries.length ? `live-feed-item-${idx}` : undefined}
                onClick={() => handleEntryClick(entry)}
                title={
                  entry.origin === 'local'
                    ? `Open ${entry.tag} for ${country?.name}`
                    : `Read ${entry.sourceName} story in viewer`
                }
                className="group inline-flex shrink-0 items-center gap-2 rounded-md px-1.5 py-1 text-left text-xs transition-colors hover:bg-cyan-600/10 dark:hover:bg-cyan-500/15"
              >
                <span
                  className={`font-mono text-[10.5px] font-semibold uppercase tracking-wide whitespace-nowrap ${entry.accentClass}`}
                >
                  {entry.tag}
                </span>
                <span className="max-w-[340px] truncate font-medium text-slate-900 dark:text-slate-100 group-hover:text-cyan-800 dark:group-hover:text-cyan-200">
                  {entry.headline}
                </span>
                <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                  · {entry.sourceName} ({entry.timeLabel})
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right Controls: Subject Filter, Pause/Play, Refresh, Hide */}
      <div className="flex h-full shrink-0 items-center gap-1 border-l border-slate-900/10 dark:border-white/10 px-2 sm:px-3">
        {country && effectiveMode !== 'world' && (
          <select
            aria-label="Filter country live feed subject"
            data-testid="live-feed-subject-filter"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value as 'all' | LiveFeedSubject)}
            className="hidden md:block h-7 rounded-md border border-slate-900/12 dark:border-white/12 bg-slate-100/80 dark:bg-slate-900/80 px-2 text-[11px] font-medium text-slate-800 dark:text-slate-200 focus:border-cyan-500/60 focus:outline-none"
          >
            {SUBJECT_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          aria-label={paused ? 'Resume live feed scrolling' : 'Pause live feed scrolling'}
          title={paused ? 'Resume ticker' : 'Pause ticker'}
          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-900/10 dark:hover:bg-white/10 hover:text-slate-950 dark:hover:text-white transition-colors"
        >
          {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={handleRefreshClick}
          disabled={isAnyLoading}
          aria-label="Refresh headlines feed"
          title="Refresh headlines"
          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-900/10 dark:hover:bg-white/10 hover:text-slate-950 dark:hover:text-white disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isAnyLoading ? 'animate-spin' : ''}`} />
        </button>

        <button
          type="button"
          onClick={onHideFeed}
          aria-label="Turn off bottom headlines feed"
          title="Hide Headlines Feed"
          data-testid="hide-live-feed-btn"
          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-900/10 dark:hover:bg-white/10 hover:text-slate-950 dark:hover:text-white transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.section>
  );
}
