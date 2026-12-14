import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Coins,
  Compass,
  ExternalLink,
  Globe2,
  Landmark,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { CountryMetadata } from '../types/atlas';
import { CountryFlag } from './CountryFlag';
import { fetchFxRates } from '../services/dataService';
import { FALLBACK_FX_RATES_PER_USD } from '../utils/dailyDesk';
import {
  AFCFTA_OVERVIEW,
  buildIntraAfricaTradeLinks,
  computeAfricanFxTable,
  formatAfricaRate,
  type AfricanBlocId,
} from '../utils/africaLens';

export type AfricaLensTab = 'trade' | 'fx' | 'afcfta';

interface AfricaLensModalProps {
  open: boolean;
  onClose: () => void;
  countriesByIso3: Record<string, CountryMetadata>;
  onSelectCountry: (iso3: string) => void;
  onFocusAfricaMap: () => void;
  isAfricaFocused: boolean;
}

const BLOC_FILTERS: Array<{ id: AfricanBlocId; label: string }> = [
  { id: 'all', label: 'All Africa' },
  { id: 'SADC', label: 'Southern (SADC)' },
  { id: 'EAC', label: 'East (EAC)' },
  { id: 'ECOWAS', label: 'West (ECOWAS)' },
  { id: 'NORTH_CENTRAL', label: 'North & Central' },
];

export const AfricaLensModal: React.FC<AfricaLensModalProps> = ({
  open,
  onClose,
  countriesByIso3,
  onSelectCountry,
  onFocusAfricaMap,
  isAfricaFocused,
}) => {
  const [tab, setTab] = useState<AfricaLensTab>('trade');
  const [blocFilter, setBlocFilter] = useState<AfricanBlocId>('all');
  const [fxQuery, setFxQuery] = useState('');
  const [fxRates, setFxRates] = useState<Record<string, number>>(() => ({
    ...FALLBACK_FX_RATES_PER_USD,
  }));
  const [fxDate, setFxDate] = useState<string | null>(null);
  const [fxLoading, setFxLoading] = useState(false);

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

  const loadRates = (force = false) => {
    setFxLoading(true);
    fetchFxRates(force)
      .then((snap) => {
        if (snap?.rates) {
          setFxRates(snap.rates);
          setFxDate(snap.date);
        }
      })
      .catch(() => {
        // Keep fallback rates silently
      })
      .finally(() => setFxLoading(false));
  };

  useEffect(() => {
    if (!open || fxDate) return;
    loadRates(false);
  }, [open, fxDate]);

  const allTradeLinks = useMemo(() => buildIntraAfricaTradeLinks(), []);
  const filteredTradeLinks = useMemo(
    () =>
      blocFilter === 'all'
        ? allTradeLinks
        : allTradeLinks.filter((l) => l.bloc === blocFilter),
    [allTradeLinks, blocFilter]
  );

  const fxRows = useMemo(() => {
    const rows = computeAfricanFxTable(fxRates);
    const q = fxQuery.trim().toLowerCase();
    return rows.filter((r) => {
      if (blocFilter !== 'all' && r.bloc !== blocFilter) return false;
      if (!q) return true;
      return (
        r.code.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.countryLabel.toLowerCase().includes(q)
      );
    });
  }, [fxRates, fxQuery, blocFilter]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/65 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Africa Lens — Intra-Africa Trade, African FX, and AfCFTA"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        data-testid="africa-lens-modal"
        className="liquid-glass modal-luminous-shell relative w-full max-w-4xl max-h-[88dvh] overflow-y-auto rounded-3xl p-5 sm:p-6 atlas-scroll"
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Africa Lens · Free Open Data</span>
            </div>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
              Intra-Africa trade, currencies vs USD &amp; ZAR, and AfCFTA
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {!isAfricaFocused && (
              <button
                type="button"
                onClick={onFocusAfricaMap}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3 text-xs font-semibold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-500/20"
              >
                <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Focus Map on Africa</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Africa Lens"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-900/10 dark:border-white/12 bg-slate-900/[0.04] dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 hover:bg-slate-900/[0.09] dark:hover:bg-white/[0.12]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Africa Lens views"
          className="mt-4 flex flex-wrap gap-1.5 border-b border-slate-900/10 dark:border-white/10 pb-3"
        >
          {(
            [
              { id: 'trade', label: 'Intra-Africa Trade', Icon: Globe2 },
              { id: 'fx', label: 'Currencies vs USD & ZAR', Icon: Coins },
              { id: 'afcfta', label: 'AfCFTA Overview', Icon: Landmark },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`africa-lens-tab-${id}`}
                onClick={() => setTab(id)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-900 dark:text-emerald-100'
                    : 'border-slate-900/10 dark:border-white/10 bg-slate-900/[0.03] dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 hover:border-emerald-500/35'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Shared Bloc Filter for Trade & FX tabs */}
        {(tab === 'trade' || tab === 'fx') && (
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {BLOC_FILTERS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBlocFilter(b.id)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    blocFilter === b.id
                      ? 'border-cyan-500/45 bg-cyan-500/15 text-cyan-900 dark:text-cyan-100'
                      : 'border-slate-900/10 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-cyan-500/35'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
            {tab === 'fx' && (
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={fxQuery}
                    onChange={(e) => setFxQuery(e.target.value)}
                    placeholder="Filter code or country…"
                    className="h-8 w-44 rounded-lg border border-slate-900/12 dark:border-white/12 bg-white/80 dark:bg-slate-950/60 pl-8 pr-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => loadRates(true)}
                  disabled={fxLoading}
                  aria-label="Refresh African FX rates"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-900/12 dark:border-white/12 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${fxLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 1: Intra-Africa Trade */}
        {tab === 'trade' && (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Top intra-African goods export corridors from cached keyless UN Comtrade country profiles. Click any country to open its full dossier.
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {filteredTradeLinks.map((link) => {
                const from = countriesByIso3[link.fromIso3];
                const to = countriesByIso3[link.toIso3];
                return (
                  <div
                    key={`${link.fromIso3}-${link.toIso3}`}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-slate-900/10 dark:border-white/10 bg-slate-900/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCountry(link.fromIso3);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-950 dark:text-white hover:text-cyan-500 truncate"
                      >
                        {from && (
                          <CountryFlag
                            svgUrl={from.flagSvg}
                            pngUrl={from.flagPng}
                            alt={from.flagAlt}
                            iso2={from.cca2}
                            size="xs"
                          />
                        )}
                        <span className="truncate">{from?.name ?? link.fromIso3}</span>
                      </button>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCountry(link.toIso3);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:text-cyan-500 truncate"
                      >
                        {to && (
                          <CountryFlag
                            svgUrl={to.flagSvg}
                            pngUrl={to.flagPng}
                            alt={to.flagAlt}
                            iso2={to.cca2}
                            size="xs"
                          />
                        )}
                        <span className="truncate">{to?.name ?? link.toIso3}</span>
                      </button>
                    </div>
                    <span className="shrink-0 rounded-lg bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800 dark:text-emerald-200 tabular-nums">
                      {link.sharePct}%
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Percentage reflects share of exporter&rsquo;s total merchandise exports going to that African partner (UN Comtrade cached baseline).
            </p>
          </div>
        )}

        {/* Tab 2: African Currencies vs USD & ZAR */}
        {tab === 'fx' && (
          <div className="mt-4">
            <div className="overflow-x-auto rounded-2xl border border-slate-900/10 dark:border-white/10">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-900/10 dark:border-white/10 bg-slate-900/[0.03] dark:bg-white/[0.04] text-[10.5px] uppercase tracking-wide text-slate-600 dark:text-slate-400">
                  <tr>
                    <th className="px-3.5 py-2.5">Currency</th>
                    <th className="px-3.5 py-2.5 text-right">1 USD =</th>
                    <th className="px-3.5 py-2.5 text-right">1 ZAR =</th>
                    <th className="px-3.5 py-2.5 text-right">1 Unit in ZAR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/8 dark:divide-white/8">
                  {fxRows.map((row) => (
                    <tr
                      key={row.code}
                      className="hover:bg-slate-900/[0.025] dark:hover:bg-white/[0.03]"
                    >
                      <td className="px-3.5 py-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectCountry(row.iso3);
                            onClose();
                          }}
                          className="text-left group"
                        >
                          <div className="font-bold text-slate-950 dark:text-white group-hover:text-cyan-500">
                            {row.code}{' '}
                            <span className="font-normal text-slate-600 dark:text-slate-400">
                              · {row.name}
                            </span>
                          </div>
                          <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                            {row.countryLabel}
                            {row.note ? ` · ${row.note}` : ''}
                          </div>
                        </button>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatAfricaRate(row.perUsd)} {row.code}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                        {formatAfricaRate(row.perZar)} {row.code}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                        R {formatAfricaRate(row.zarPerUnit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
              Free open reference rates via ECB (Frankfurter) &amp; Open Exchange Rates API
              {fxDate ? ` · Updated ${fxDate}` : ''}.
            </p>
          </div>
        )}

        {/* Tab 3: AfCFTA Overview */}
        {tab === 'afcfta' && (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {AFCFTA_OVERVIEW.headlineStats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-900/10 dark:border-white/10 bg-slate-900/[0.02] dark:bg-white/[0.03] p-3.5"
                >
                  <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {stat.label}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                    {stat.value}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                    {stat.detail}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {AFCFTA_OVERVIEW.pillars.map((pillar) => (
                <article
                  key={pillar.name}
                  className="rounded-2xl border border-slate-900/10 dark:border-white/10 bg-slate-900/[0.02] dark:bg-white/[0.03] p-4"
                >
                  <h3 className="text-xs font-bold text-slate-950 dark:text-white">{pillar.name}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {pillar.summary}
                  </p>
                </article>
              ))}
            </div>

            <div className="rounded-2xl border border-slate-900/10 dark:border-white/10 bg-slate-900/[0.02] dark:bg-white/[0.03] p-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-950 dark:text-white">
                Key Continental Trade Corridors
              </h3>
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                {AFCFTA_OVERVIEW.corridors.map((c) => (
                  <div key={c.name} className="text-xs">
                    <div className="font-semibold text-slate-900 dark:text-white">{c.name}</div>
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-300">{c.route}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{c.focus}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/10 dark:border-white/10 pt-3 text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                Secretariat: {AFCFTA_OVERVIEW.secretariatCity} · {AFCFTA_OVERVIEW.enteredIntoForce}
              </span>
              <div className="flex flex-wrap items-center gap-3">
                {AFCFTA_OVERVIEW.sources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-cyan-700 dark:text-cyan-300 hover:underline"
                  >
                    <span>{src.label}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
