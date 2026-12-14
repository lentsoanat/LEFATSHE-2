import { ArrowRight } from 'lucide-react';
import type {
  CountryFullIndicators,
  CountryMetadata,
  CountryOverviewMetrics,
  DrawerTab,
  SectorWorkforceProfile,
} from '../types/atlas';
import { LABOR_SEGMENT_META, computeLaborDynamics } from '../utils/laborDynamics';

interface OverviewLaborPreviewProps {
  country: CountryMetadata;
  indicators: CountryFullIndicators | null;
  overview: CountryOverviewMetrics | undefined;
  workforceProfiles: Record<string, SectorWorkforceProfile>;
  isLight: boolean;
  onChangeTab: (tab: DrawerTab) => void;
}

export function OverviewLaborPreview({
  country,
  indicators,
  overview,
  workforceProfiles,
  isLight,
  onChangeTab,
}: OverviewLaborPreviewProps) {
  const laborPreview = computeLaborDynamics({
    iso3: country.cca3,
    countryName: country.name,
    indicators,
    overview,
    workforceProfiles,
  });
  if (!laborPreview.hasData) return null;

  return (
    <section
      data-testid="overview-labor-dynamics-preview"
      className="rounded-xl content-surface p-3.5"
      aria-label="At-a-glance labor dynamics summary"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-xs font-semibold text-slate-950 dark:text-white">
          Workforce Formal / Informal / AI Split
        </h3>
        <button
          type="button"
          onClick={() => onChangeTab('sectors')}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-700 dark:text-cyan-300 hover:underline"
        >
          <span>Open Labor Dynamics</span>
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </button>
      </div>
      <div
        className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
        aria-hidden="true"
      >
        <div
          style={{
            width: `${laborPreview.totals.formalPct}%`,
            backgroundColor: isLight
              ? LABOR_SEGMENT_META.formal.lightColor
              : LABOR_SEGMENT_META.formal.darkColor,
          }}
        />
        <div
          style={{
            width: `${laborPreview.totals.informalPct}%`,
            backgroundColor: isLight
              ? LABOR_SEGMENT_META.informal.lightColor
              : LABOR_SEGMENT_META.informal.darkColor,
          }}
        />
        <div
          style={{
            width: `${laborPreview.totals.aiVulnerablePct}%`,
            backgroundColor: isLight
              ? LABOR_SEGMENT_META.aiVulnerable.lightColor
              : LABOR_SEGMENT_META.aiVulnerable.darkColor,
          }}
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
        <span>
          <strong className="text-emerald-700 dark:text-emerald-400">
            {laborPreview.totals.formalPct.toFixed(0)}%
          </strong>{' '}
          Formal
        </span>
        <span>
          <strong className="text-amber-700 dark:text-amber-400">
            {laborPreview.totals.informalPct.toFixed(0)}%
          </strong>{' '}
          Informal
        </span>
        <span>
          <strong className="text-violet-700 dark:text-violet-400">
            {laborPreview.totals.aiVulnerablePct.toFixed(0)}%
          </strong>{' '}
          AI-Exposed
        </span>
      </div>
    </section>
  );
}
