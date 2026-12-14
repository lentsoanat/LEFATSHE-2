/**
 * Free, keyless world and regional RSS headlines aggregator.
 * Pulls public editorial RSS feeds (BBC World/Regional, Al Jazeera, UN News, Google News RSS),
 * validates links, de-duplicates overlapping wire stories, and interleaves sources cleanly.
 */

export type WorldNewsScope =
  | 'world'
  | 'africa'
  | 'europe'
  | 'asia'
  | 'north-america'
  | 'south-america'
  | 'oceania';

export interface WorldHeadlineItem {
  id: string;
  headline: string;
  sourceName: string;
  publishedAt: string | null;
  timeLabel: string;
  url: string | null;
  regionLabel: string;
  scope: 'world' | 'regional';
}

export interface WorldNewsPayload {
  scope: WorldNewsScope;
  items: WorldHeadlineItem[];
  sources: string[];
  fetchedAt: string;
}

interface RssSourceSpec {
  name: string;
  url: string;
  regionLabel: string;
  scope: 'world' | 'regional';
  isAggregator?: boolean;
}

const WORLD_SOURCES: readonly RssSourceSpec[] = [
  {
    name: 'BBC World',
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    regionLabel: 'World',
    scope: 'world',
  },
  {
    name: 'Al Jazeera',
    url: 'https://www.aljazeera.com/xml/rss/all.xml',
    regionLabel: 'World',
    scope: 'world',
  },
  {
    name: 'UN News',
    url: 'https://news.un.org/feed/subscribe/en/news/all/rss.xml',
    regionLabel: 'World',
    scope: 'world',
  },
];

const REGIONAL_SOURCES: Record<Exclude<WorldNewsScope, 'world'>, readonly RssSourceSpec[]> = {
  africa: [
    {
      name: 'BBC Africa',
      url: 'https://feeds.bbci.co.uk/news/world/africa/rss.xml',
      regionLabel: 'Africa',
      scope: 'regional',
    },
    {
      name: 'UN News Africa',
      url: 'https://news.un.org/feed/subscribe/en/news/region/africa/feed/rss.xml',
      regionLabel: 'Africa',
      scope: 'regional',
    },
    {
      name: 'AllAfrica',
      url: 'https://allafrica.com/tools/headlines/rdf/latest/headlines.rdf',
      regionLabel: 'Africa',
      scope: 'regional',
    },
  ],
  europe: [
    {
      name: 'BBC Europe',
      url: 'https://feeds.bbci.co.uk/news/world/europe/rss.xml',
      regionLabel: 'Europe',
      scope: 'regional',
    },
    {
      name: 'UN News Europe',
      url: 'https://news.un.org/feed/subscribe/en/news/region/europe/feed/rss.xml',
      regionLabel: 'Europe',
      scope: 'regional',
    },
  ],
  asia: [
    {
      name: 'BBC Asia',
      url: 'https://feeds.bbci.co.uk/news/world/asia/rss.xml',
      regionLabel: 'Asia',
      scope: 'regional',
    },
    {
      name: 'UN News Asia-Pacific',
      url: 'https://news.un.org/feed/subscribe/en/news/region/asia-pacific/feed/rss.xml',
      regionLabel: 'Asia',
      scope: 'regional',
    },
  ],
  'north-america': [
    {
      name: 'BBC US & Canada',
      url: 'https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml',
      regionLabel: 'N. America',
      scope: 'regional',
    },
    {
      name: 'UN News Americas',
      url: 'https://news.un.org/feed/subscribe/en/news/region/americas/feed/rss.xml',
      regionLabel: 'Americas',
      scope: 'regional',
    },
  ],
  'south-america': [
    {
      name: 'BBC Latin America',
      url: 'https://feeds.bbci.co.uk/news/world/latin_america/rss.xml',
      regionLabel: 'S. America',
      scope: 'regional',
    },
    {
      name: 'UN News Americas',
      url: 'https://news.un.org/feed/subscribe/en/news/region/americas/feed/rss.xml',
      regionLabel: 'Americas',
      scope: 'regional',
    },
  ],
  oceania: [
    {
      name: 'BBC Australia',
      url: 'https://feeds.bbci.co.uk/news/world/australia/rss.xml',
      regionLabel: 'Oceania',
      scope: 'regional',
    },
    {
      name: 'UN News Asia-Pacific',
      url: 'https://news.un.org/feed/subscribe/en/news/region/asia-pacific/feed/rss.xml',
      regionLabel: 'Oceania',
      scope: 'regional',
    },
  ],
};

const WORLD_NEWS_TTL_MS = 1000 * 60 * 5; // 5 minutes
const worldNewsCache = new Map<WorldNewsScope, { data: WorldNewsPayload; ts: number }>();

export function normalizeWorldNewsScope(raw: unknown): WorldNewsScope {
  const s = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (
    s === 'africa' ||
    s === 'europe' ||
    s === 'asia' ||
    s === 'north-america' ||
    s === 'south-america' ||
    s === 'oceania'
  ) {
    return s;
  }
  return 'world';
}

function decodeXmlText(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 31 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : ' ';
    })
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 31 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : ' ';
    })
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatRelativeHeadlineTime(pubDate: string | null | undefined, nowMs = Date.now()): string {
  if (!pubDate) return 'Live';
  const ts = Date.parse(pubDate);
  if (!Number.isFinite(ts)) return 'Live';
  const diffMin = Math.max(0, Math.round((nowMs - ts) / 60_000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 48) return `${diffHr}h ago`;
  const diffDays = Math.round(diffHr / 24);
  if (diffDays <= 14) return `${diffDays}d ago`;
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** Normalized token fingerprint used to catch near-duplicate wire headlines across outlets. */
export function headlineDedupeKey(headline: string): string {
  const words = headline
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
  return words.slice(0, 7).join(' ');
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'that',
  'this',
  'into',
  'over',
  'after',
  'amid',
  'says',
  'say',
  'will',
  'are',
  'has',
  'have',
  'was',
  'were',
  'about',
  'more',
  'new',
]);

const NON_PUBLISHER_SUFFIXES = new Set([
  'report',
  'reports',
  'video',
  'live',
  'analysis',
  'update',
  'updates',
  'opinion',
  'watch',
  'listen',
  'exclusive',
  'explainer',
  'briefing',
  'breaking',
  'army',
  'police',
  'official',
  'officials',
  'minister',
  'pm',
  'un',
]);

function isPlausiblePublisherSuffix(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length < 2 || trimmed.length > 36) return false;
  if (!/^[A-Z0-9]/.test(trimmed)) return false;
  if (NON_PUBLISHER_SUFFIXES.has(trimmed.toLowerCase())) return false;
  return true;
}

export function parseRssFeedXml(
  xml: string,
  meta: { sourceName: string; regionLabel: string; scope: 'world' | 'regional'; isAggregator?: boolean },
  limit = 10,
  nowMs = Date.now()
): WorldHeadlineItem[] {
  const results: WorldHeadlineItem[] = [];
  const itemMatches = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) ?? [];

  for (let i = 0; i < itemMatches.length && results.length < limit; i++) {
    const block = itemMatches[i];
    const rawTitle = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '';
    let headline = decodeXmlText(rawTitle).slice(0, 180);
    if (!headline || headline.length < 12) continue;

    // Direct editorial feeds (BBC, Al Jazeera, UN News, AllAfrica) keep their canonical
    // publisher label; only aggregator feeds (e.g. Google News) extract per-item publishers.
    let sourceName = meta.sourceName;
    if (meta.isAggregator) {
      const xmlSource = decodeXmlText(block.match(/<source[^>]*>([\s\S]*?)<\/source>/i)?.[1] ?? '');
      if (xmlSource && isPlausiblePublisherSuffix(xmlSource)) {
        sourceName = xmlSource;
      }

      const dashIdx = headline.lastIndexOf(' - ');
      if (dashIdx > 24 && headline.length - dashIdx < 42) {
        const trailing = headline.slice(dashIdx + 3).trim();
        if (isPlausiblePublisherSuffix(trailing)) {
          if (sourceName === meta.sourceName) {
            sourceName = trailing;
          }
          headline = headline.slice(0, dashIdx).trim();
        }
      }
    }

    const linkTag =
      block.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/i)?.[1] ??
      block.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1] ??
      '';
    const cleanLink = decodeXmlText(linkTag);
    const url = isSafeHttpUrl(cleanLink) ? cleanLink : null;

    const rawDate =
      block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i)?.[1] ??
      block.match(/<dc:date[^>]*>([\s\S]*?)<\/dc:date>/i)?.[1] ??
      block.match(/<updated[^>]*>([\s\S]*?)<\/updated>/i)?.[1] ??
      block.match(/<published[^>]*>([\s\S]*?)<\/published>/i)?.[1] ??
      '';
    const cleanDate = decodeXmlText(rawDate) || null;
    const parsedTs = cleanDate ? Date.parse(cleanDate) : NaN;
    const publishedAt = Number.isFinite(parsedTs) ? new Date(parsedTs).toISOString() : null;

    results.push({
      id: `${meta.scope}-${meta.regionLabel.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${i}-${results.length}`,
      headline,
      sourceName,
      publishedAt,
      timeLabel: formatRelativeHeadlineTime(publishedAt ?? cleanDate, nowMs),
      url,
      regionLabel: meta.regionLabel,
      scope: meta.scope,
    });
  }

  return results;
}

export function dedupeAndMixHeadlines(
  buckets: readonly WorldHeadlineItem[][],
  limit = 18
): WorldHeadlineItem[] {
  const seenExact = new Set<string>();
  const seenTokens = new Set<string>();
  const mixed: WorldHeadlineItem[] = [];

  const maxLen = buckets.reduce((acc, b) => Math.max(acc, b.length), 0);
  for (let row = 0; row < maxLen && mixed.length < limit; row++) {
    for (const bucket of buckets) {
      if (mixed.length >= limit) break;
      const item = bucket[row];
      if (!item) continue;
      const exactKey = item.headline.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 72);
      const tokenKey = headlineDedupeKey(item.headline);
      if (!exactKey || seenExact.has(exactKey) || (tokenKey.length >= 14 && seenTokens.has(tokenKey))) {
        continue;
      }
      seenExact.add(exactKey);
      if (tokenKey.length >= 14) seenTokens.add(tokenKey);
      mixed.push({
        ...item,
        id: `wn-${mixed.length}-${item.id}`,
      });
    }
  }

  return mixed;
}

async function fetchSingleRssSource(spec: RssSourceSpec, limit = 8): Promise<WorldHeadlineItem[]> {
  try {
    const res = await fetch(spec.url, {
      signal: AbortSignal.timeout(5500),
      headers: {
        Accept: 'application/rss+xml, application/xml, text/xml, application/atom+xml',
        'User-Agent': 'LEFATSHE.WORLD/2.0 (public-world-news)',
      },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    if (!xml || xml.length < 80) return [];
    return parseRssFeedXml(
      xml,
      {
        sourceName: spec.name,
        regionLabel: spec.regionLabel,
        scope: spec.scope,
        isAggregator: spec.isAggregator,
      },
      limit
    );
  } catch {
    return [];
  }
}

export async function fetchWorldRegionalNews(
  rawScope: unknown = 'world',
  options?: { forceRefresh?: boolean; limit?: number }
): Promise<WorldNewsPayload> {
  const scope = normalizeWorldNewsScope(rawScope);
  const limit = Math.max(6, Math.min(30, options?.limit ?? 18));

  const cached = worldNewsCache.get(scope);
  if (!options?.forceRefresh && cached && Date.now() - cached.ts < WORLD_NEWS_TTL_MS) {
    return {
      ...cached.data,
      items: cached.data.items.slice(0, limit),
    };
  }

  const regionalSpecs = scope === 'world' ? REGIONAL_SOURCES.africa.slice(0, 1) : REGIONAL_SOURCES[scope];
  const specs: RssSourceSpec[] = [...regionalSpecs, ...WORLD_SOURCES];

  const settled = await Promise.allSettled(specs.map((spec) => fetchSingleRssSource(spec, 8)));
  const buckets: WorldHeadlineItem[][] = [];
  for (const res of settled) {
    if (res.status === 'fulfilled' && res.value.length > 0) {
      buckets.push(res.value);
    }
  }

  // Fallback to Google News World RSS if all direct feeds fail or return empty
  if (buckets.length === 0) {
    const query =
      scope === 'world'
        ? '("world news" OR "global economy" OR "united nations") when:3d'
        : `("${scope.replace('-', ' ')}" economy OR trade OR climate OR summit) when:5d`;
    const gnewsUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
    const fallbackItems = await fetchSingleRssSource(
      {
        name: 'Google News',
        url: gnewsUrl,
        regionLabel: scope === 'world' ? 'World' : scope.replace('-', ' '),
        scope: scope === 'world' ? 'world' : 'regional',
        isAggregator: true,
      },
      12
    );
    if (fallbackItems.length > 0) buckets.push(fallbackItems);
  }

  const items = dedupeAndMixHeadlines(buckets, 24);
  const sources = Array.from(new Set(items.map((item) => item.sourceName)));
  const payload: WorldNewsPayload = {
    scope,
    items,
    sources,
    fetchedAt: new Date().toISOString(),
  };

  if (items.length > 0) {
    worldNewsCache.set(scope, { data: payload, ts: Date.now() });
  }

  return {
    ...payload,
    items: payload.items.slice(0, limit),
  };
}
