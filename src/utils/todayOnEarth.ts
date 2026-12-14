export interface TodayHazardSummary {
  id: string;
  title: string;
  category: string;
  severity: 'red' | 'orange' | 'advisory';
  countryHint: string;
  magnitudeLabel: string;
  sourceName: string;
  sourceUrl: string;
  updatedAt: string;
  lat: number;
  lon: number;
}

export interface TodayFxMove {
  code: string;
  name: string;
  ratePerUsd: number;
  prevRatePerUsd: number;
  /** Positive = currency strengthened vs USD (fewer units per 1 USD); Negative = weakened vs USD. */
  changePct: number;
  direction: 'up' | 'down' | 'flat';
  pairLabel: string;
}

export interface TodayHeadlineSummary {
  title: string;
  sourceName: string;
  publishedAt: string | null;
  link: string | null;
}

export interface TodayOnEarthPayload {
  date: string;
  generatedAt: string;
  hazards: TodayHazardSummary[];
  hazardSourceLabel: string;
  fxDate: string;
  fxPrevDate: string | null;
  fxSource: 'frankfurter-ecb' | 'fallback';
  fxMoves: TodayFxMove[];
  headlines: TodayHeadlineSummary[];
}

export const CURRENCY_DISPLAY_NAMES: Record<string, string> = {
  EUR: 'Euro',
  GBP: 'British Pound',
  JPY: 'Japanese Yen',
  ZAR: 'South African Rand',
  CHF: 'Swiss Franc',
  CAD: 'Canadian Dollar',
  AUD: 'Australian Dollar',
  NZD: 'New Zealand Dollar',
  CNY: 'Chinese Yuan',
  INR: 'Indian Rupee',
  BRL: 'Brazilian Real',
  MXN: 'Mexican Peso',
  KRW: 'South Korean Won',
  TRY: 'Turkish Lira',
  PLN: 'Polish Zloty',
  NOK: 'Norwegian Krone',
  SEK: 'Swedish Krona',
  SGD: 'Singapore Dollar',
  HKD: 'Hong Kong Dollar',
  IDR: 'Indonesian Rupiah',
  THB: 'Thai Baht',
  MYR: 'Malaysian Ringgit',
  PHP: 'Philippine Peso',
  ILS: 'Israeli Shekel',
  CZK: 'Czech Koruna',
  HUF: 'Hungarian Forint',
  DKK: 'Danish Krone',
  RON: 'Romanian Leu',
  ISK: 'Icelandic Krona',
  NGN: 'Nigerian Naira',
  KES: 'Kenyan Shilling',
  EGP: 'Egyptian Pound',
  MAD: 'Moroccan Dirham',
  GHS: 'Ghanaian Cedi',
  BWP: 'Botswana Pula',
};

const MOVER_WATCH_CODES = new Set([
  'EUR',
  'GBP',
  'JPY',
  'ZAR',
  'BRL',
  'MXN',
  'TRY',
  'KRW',
  'AUD',
  'CAD',
  'CHF',
  'CNY',
  'INR',
  'NOK',
  'SEK',
  'PLN',
  'IDR',
  'NZD',
  'SGD',
]);

/**
 * Computes biggest daily currency moves against USD.
 * Note: rates are quoted as units of currency per 1 USD (e.g., USD/ZAR = 18.40).
 * If units per USD drop from 18.60 -> 18.40, ZAR strengthened (+1.09% vs USD).
 */
export function computeTopFxMovers(
  latestRates: Record<string, number>,
  previousRates: Record<string, number>,
  limit = 4
): TodayFxMove[] {
  const movers: TodayFxMove[] = [];
  for (const [rawCode, latest] of Object.entries(latestRates)) {
    const code = rawCode.toUpperCase();
    if (code === 'USD' || !MOVER_WATCH_CODES.has(code)) continue;
    const prev = previousRates[code];
    if (!Number.isFinite(latest) || !Number.isFinite(prev) || latest <= 0 || prev <= 0) {
      continue;
    }
    // Percentage change in currency value vs USD
    const rawPct = ((prev - latest) / prev) * 100;
    const changePct = Math.round(rawPct * 100) / 100;
    const direction: TodayFxMove['direction'] =
      changePct > 0.02 ? 'up' : changePct < -0.02 ? 'down' : 'flat';
    movers.push({
      code,
      name: CURRENCY_DISPLAY_NAMES[code] ?? code,
      ratePerUsd: latest,
      prevRatePerUsd: prev,
      changePct,
      direction,
      pairLabel: `USD/${code}`,
    });
  }

  movers.sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct));
  return movers.slice(0, Math.max(1, limit));
}

export function formatFxSpot(rate: number): string {
  if (!Number.isFinite(rate)) return '—';
  if (rate >= 1000) return rate.toFixed(0);
  if (rate >= 100) return rate.toFixed(1);
  if (rate >= 10) return rate.toFixed(2);
  return rate.toFixed(3);
}

export function formatSignedPct(pct: number): string {
  if (!Number.isFinite(pct)) return '0.00%';
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(2)}%`;
}

export function formatTodayRelativeTime(raw: string | null): string {
  if (!raw) return 'Today';
  const parsed = Date.parse(raw);
  if (!Number.isFinite(parsed)) return 'Today';
  const diffMin = Math.max(1, Math.round((Date.now() - parsed) / 60_000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.round(diffHr / 24);
  if (diffDays <= 14) return `${diffDays}d ago`;
  return new Date(parsed).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function isSafeHttpUrl(raw: string | null | undefined): raw is string {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function buildTodayShareUrl(origin?: string, date?: string): string {
  const base =
    origin && /^https?:\/\//i.test(origin)
      ? origin.replace(/\/+$/, '')
      : 'https://lefatshe-world.vercel.app';
  const params = new URLSearchParams({ panel: 'today' });
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    params.set('date', date);
  }
  return `${base}/atlas?${params.toString()}`;
}

function truncateSegment(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(1, maxLen - 1)).trimEnd()}…`;
}

/**
 * Formats a concise, X-post-ready daily brief (guaranteed <= 280 characters).
 */
export function buildTodayShareText(
  payload: TodayOnEarthPayload,
  shareUrl = buildTodayShareUrl(undefined, payload.date)
): string {
  const header = `Today on Earth (${payload.date}) — LEFATSHE.WORLD`;
  const parts: string[] = [header];

  const topHazard = payload.hazards[0];
  if (topHazard) {
    const loc = topHazard.countryHint ? ` (${topHazard.countryHint})` : '';
    parts.push(`Hazard: ${truncateSegment(`${topHazard.title}${loc}`, 58)}`);
  }

  const topMove = payload.fxMoves[0];
  if (topMove) {
    parts.push(
      `FX: ${topMove.code} ${formatSignedPct(topMove.changePct)} vs USD (${formatFxSpot(topMove.ratePerUsd)})`
    );
  }

  const topHeadline = payload.headlines[0];
  if (topHeadline) {
    parts.push(`News: ${truncateSegment(topHeadline.title, 62)}`);
  }

  const footer = shareUrl;
  let composed = [...parts, footer].join('\n');

  if (composed.length > 280) {
    // Trim headline first, then hazard, preserving the share URL intact
    const budgetForBody = Math.max(40, 280 - footer.length - 1);
    const body = parts.join('\n');
    composed = `${truncateSegment(body, budgetForBody)}\n${footer}`;
  }

  return composed;
}
