import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CloudLightning,
  Copy,
  ExternalLink,
  Link2,
  Newspaper,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  buildTodayShareText,
  buildTodayShareUrl,
  formatFxSpot,
  formatSignedPct,
  formatTodayRelativeTime,
  isSafeHttpUrl,
  type TodayHazardSummary,
  type TodayOnEarthPayload,
} from '../utils/todayOnEarth';
import { openInAppLink } from '../utils/inAppWindowBus';

interface TodayOnEarthCardProps {
  variant: 'landing' | 'modal';
  light?: boolean;
  open?: boolean;
  onClose?: () => void;
  onOpenAtlasToday?: () => void;
  onInspectHazard?: (hazard: TodayHazardSummary) => void;
  onOpenHazardsPanel?: () => void;
}

const SEVERITY_DOT: Record<TodayHazardSummary['severity'], string> = {
  red: 'bg-rose-500',
  orange: 'bg-amber-500',
  advisory: 'bg-sky-500',
};

export const TodayOnEarthCard: React.FC<TodayOnEarthCardProps> = ({
  variant,
  light = false,
  open = true,
  onClose,
  onOpenAtlasToday,
  onInspectHazard,
  onOpenHazardsPanel,
}) => {
  const [data, setData] = useState<TodayOnEarthPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedMode, setCopiedMode] = useState<'post' | 'link' | null>(null);

  const loadBrief = useCallback((refresh = false, signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    fetch(refresh ? '/api/today-on-earth?refresh=1' : '/api/today-on-earth', { signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as TodayOnEarthPayload;
      })
      .then((payload) => {
        setData(payload);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setLoading(false);
        setError('Unable to refresh today’s brief right now.');
      });
  }, []);

  useEffect(() => {
    if (!open) return;
    if (data) return;
    const controller = new AbortController();
    loadBrief(false, controller.signal);
    return () => controller.abort();
  }, [open, data, loadBrief]);

  useEffect(() => {
    if (variant !== 'modal' || !open || !onClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [variant, open, onClose]);

  const shareUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://lefatshe-world.vercel.app';
    return buildTodayShareUrl(origin, data?.date);
  }, [data?.date]);

  const shareText = useMemo(() => {
    if (!data) return '';
    return buildTodayShareText(data, shareUrl);
  }, [data, shareUrl]);

  const copyToClipboard = async (text: string, mode: 'post' | 'link') => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(mode);
      window.setTimeout(() => setCopiedMode((prev) => (prev === mode ? null : prev)), 2000);
    } catch {
      // Fallback textarea copy
      try {
        const el = document.createElement('textarea');
        el.value = text;
        el.setAttribute('readonly', '');
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        setCopiedMode(mode);
        window.setTimeout(() => setCopiedMode((prev) => (prev === mode ? null : prev)), 2000);
      } catch {
        // Ignore clipboard denial
      }
    }
  };

  if (variant === 'modal' && !open) return null;

  const isLight = variant === 'landing' ? light : false;
  const mutedText =
    variant === 'landing'
      ? isLight
        ? 'text-slate-600'
        : 'text-slate-400'
      : 'text-slate-600 dark:text-slate-400';
  const headingText =
    variant === 'landing'
      ? isLight
        ? 'text-slate-950'
        : 'text-white'
      : 'text-slate-950 dark:text-white';
  const subCardClass =
    variant === 'landing'
      ? isLight
        ? 'border-slate-900/10 bg-white/70'
        : 'border-white/10 bg-white/[0.035]'
      : 'border-slate-900/10 dark:border-white/10 bg-slate-900/[0.025] dark:bg-white/[0.035]';

  const cardBody = (
    <div
      data-testid={variant === 'modal' ? 'today-on-earth-modal' : 'today-on-earth-card'}
      className={
        variant === 'landing'
          ? 'liquid-glass-card rounded-3xl p-5 sm:p-7'
          : 'liquid-glass modal-luminous-shell relative w-full max-w-4xl max-h-[86dvh] overflow-y-auto rounded-3xl p-5 sm:p-6 atlas-scroll'
      }
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-cyan-600 dark:text-cyan-300">
            <span>Today on Earth</span>
            {data?.date && (
              <>
                <span aria-hidden="true" className="opacity-45">
                  ·
                </span>
                <span className="font-mono text-[11px]">{data.date}</span>
              </>
            )}
          </div>
          <h3 className={`mt-1 font-display text-xl sm:text-2xl font-bold ${headingText}`}>
            Daily hazards, currency moves &amp; world headlines
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => loadBrief(true)}
            disabled={loading}
            aria-label="Refresh Today on Earth brief"
            className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition-colors ${
              variant === 'landing'
                ? isLight
                  ? 'border-slate-900/12 bg-white/70 text-slate-700 hover:bg-white'
                  : 'border-white/12 bg-white/[0.06] text-slate-200 hover:bg-white/[0.12]'
                : 'border-slate-900/10 dark:border-white/12 bg-slate-900/[0.04] dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12]'
            }`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          {variant === 'modal' && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Today on Earth"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-900/10 dark:border-white/12 bg-slate-900/[0.04] dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 hover:bg-slate-900/[0.09] dark:hover:bg-white/[0.12]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {error && !data && (
        <p className={`mt-4 text-xs ${mutedText}`}>{error}</p>
      )}

      {/* Three-column daily digest */}
      <div className="mt-5 grid gap-3.5 lg:grid-cols-3">
        {/* Column 1: New Hazards (GDACS) */}
        <section className={`rounded-2xl border p-4 ${subCardClass}`}>
          <div className="flex items-center justify-between gap-2">
            <h4 className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide ${headingText}`}>
              <CloudLightning className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
              <span>New Hazards</span>
            </h4>
            <span className={`text-[10.5px] font-medium ${mutedText}`}>
              {data?.hazardSourceLabel ?? 'GDACS'}
            </span>
          </div>

          <div className="mt-3 space-y-2.5">
            {!data && loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-500/15" />
              ))
            ) : data && data.hazards.length > 0 ? (
              data.hazards.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-slate-900/8 dark:border-white/8 bg-slate-900/[0.02] dark:bg-white/[0.02] p-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${SEVERITY_DOT[h.severity]}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        {onInspectHazard ? (
                          <button
                            type="button"
                            onClick={() => onInspectHazard(h)}
                            className={`text-left text-xs font-semibold leading-snug hover:text-cyan-500 transition-colors ${headingText}`}
                          >
                            {h.title}
                          </button>
                        ) : (
                          <p className={`text-xs font-semibold leading-snug ${headingText}`}>
                            {h.title}
                          </p>
                        )}
                        <p className={`mt-0.5 text-[11px] ${mutedText}`}>
                          {[
                            h.countryHint &&
                            !h.title.toLowerCase().includes(h.countryHint.toLowerCase())
                              ? h.countryHint
                              : null,
                            h.magnitudeLabel,
                            formatTodayRelativeTime(h.updatedAt),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className={`text-xs ${mutedText}`}>No major new GDACS alerts in the last 14 days.</p>
            )}
          </div>
          {onOpenHazardsPanel && (
            <button
              type="button"
              onClick={onOpenHazardsPanel}
              className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-cyan-600 dark:text-cyan-300 hover:underline"
            >
              <span>Inspect all active hazards</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </section>

        {/* Column 2: Big Currency Moves */}
        <section className={`rounded-2xl border p-4 ${subCardClass}`}>
          <div className="flex items-center justify-between gap-2">
            <h4 className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide ${headingText}`}>
              <TrendingUp className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
              <span>Big Currency Moves</span>
            </h4>
            <span className={`text-[10.5px] font-medium ${mutedText}`}>
              vs USD · ECB
            </span>
          </div>

          <div className="mt-3 space-y-2">
            {!data && loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-10 animate-pulse rounded-xl bg-slate-500/15" />
              ))
            ) : data && data.fxMoves.length > 0 ? (
              data.fxMoves.map((move) => {
                const isUp = move.direction === 'up';
                const isDown = move.direction === 'down';
                return (
                  <div
                    key={move.code}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-900/8 dark:border-white/8 bg-slate-900/[0.02] dark:bg-white/[0.02] px-2.5 py-2"
                  >
                    <div className="min-w-0">
                      <div className={`text-xs font-bold ${headingText}`}>
                        {move.code}{' '}
                        <span className={`font-normal ${mutedText}`}>{move.name}</span>
                      </div>
                      <div className={`font-mono text-[10.5px] tabular-nums ${mutedText}`}>
                        1 USD = {formatFxSpot(move.ratePerUsd)} {move.code}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                        isUp
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : isDown
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isUp ? (
                        <TrendingUp className="h-3 w-3" aria-hidden="true" />
                      ) : isDown ? (
                        <TrendingDown className="h-3 w-3" aria-hidden="true" />
                      ) : null}
                      {formatSignedPct(move.changePct)}
                    </span>
                  </div>
                );
              })
            ) : (
              <p className={`text-xs ${mutedText}`}>Daily reference FX moves are updating.</p>
            )}
          </div>
          {data?.fxPrevDate && (
            <p className={`mt-2.5 text-[10.5px] ${mutedText}`}>
              Change from {data.fxPrevDate} to {data.fxDate} (Frankfurter / ECB).
            </p>
          )}
        </section>

        {/* Column 3: Top Headlines */}
        <section className={`rounded-2xl border p-4 ${subCardClass}`}>
          <div className="flex items-center justify-between gap-2">
            <h4 className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide ${headingText}`}>
              <Newspaper className="h-3.5 w-3.5 text-cyan-500" aria-hidden="true" />
              <span>Top Headlines</span>
            </h4>
            <span className={`text-[10.5px] font-medium ${mutedText}`}>World RSS</span>
          </div>

          <div className="mt-3 space-y-2.5">
            {!data && loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-500/15" />
              ))
            ) : data && data.headlines.length > 0 ? (
              data.headlines.map((item, idx) => (
                <div
                  key={`${item.sourceName}-${idx}`}
                  className="rounded-xl border border-slate-900/8 dark:border-white/8 bg-slate-900/[0.02] dark:bg-white/[0.02] p-2.5"
                >
                  {isSafeHttpUrl(item.link) ? (
                    variant === 'modal' ? (
                      <button
                        type="button"
                        onClick={() =>
                          openInAppLink({
                            url: item.link!,
                            title: `${item.sourceName} · ${item.title}`,
                          })
                        }
                        className={`text-left text-xs font-semibold leading-snug hover:text-cyan-500 transition-colors ${headingText}`}
                      >
                        {item.title}
                      </button>
                    ) : (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-start gap-1 text-xs font-semibold leading-snug hover:text-cyan-500 transition-colors ${headingText}`}
                      >
                        <span>{item.title}</span>
                        <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 opacity-60" aria-hidden="true" />
                      </a>
                    )
                  ) : (
                    <p className={`text-xs font-semibold leading-snug ${headingText}`}>{item.title}</p>
                  )}
                  <p className={`mt-1 text-[10.5px] ${mutedText}`}>
                    {item.sourceName} · {formatTodayRelativeTime(item.publishedAt)}
                  </p>
                </div>
              ))
            ) : (
              <p className={`text-xs ${mutedText}`}>Global headlines are updating.</p>
            )}
          </div>
        </section>
      </div>

      {/* Shareable X Post Footer */}
      <div className="mt-4 flex flex-col gap-3 border-t border-slate-900/10 dark:border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className={`text-xs font-semibold ${headingText}`}>Share today&rsquo;s brief</p>
          <p className={`mt-0.5 truncate text-[11px] ${mutedText}`}>
            {shareText ? `${shareText.length}/280 chars · ready to paste on X` : 'Preparing shareable summary…'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!shareText}
            data-testid="today-copy-post-btn"
            onClick={() => void copyToClipboard(shareText, 'post')}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/35 px-3 text-xs font-semibold text-cyan-800 dark:text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50 transition-colors"
          >
            {copiedMode === 'post' ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copiedMode === 'post' ? 'Copied X Post' : 'Copy X Post'}</span>
          </button>

          <button
            type="button"
            data-testid="today-copy-link-btn"
            onClick={() => void copyToClipboard(shareUrl, 'link')}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
              variant === 'landing'
                ? isLight
                  ? 'border-slate-900/15 bg-white/80 text-slate-800 hover:bg-white'
                  : 'border-white/15 bg-white/[0.06] text-slate-100 hover:bg-white/[0.12]'
                : 'border-slate-900/12 dark:border-white/15 bg-slate-900/[0.04] dark:bg-white/[0.06] text-slate-800 dark:text-slate-100 hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12]'
            }`}
          >
            {copiedMode === 'link' ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copiedMode === 'link' ? 'Link Copied' : 'Copy Link'}</span>
          </button>

          {variant === 'landing' && onOpenAtlasToday && (
            <button
              type="button"
              onClick={onOpenAtlasToday}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-300 to-sky-400 px-3.5 text-xs font-bold text-slate-950 hover:from-cyan-200 hover:to-sky-300 transition-colors"
            >
              <span>Open in Atlas</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (variant === 'landing') {
    return cardBody;
  }

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/65 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Today on Earth daily brief"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      {cardBody}
    </div>
  );
};
