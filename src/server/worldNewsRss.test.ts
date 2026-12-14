import assert from 'node:assert/strict';
import test from 'node:test';
import {
  dedupeAndMixHeadlines,
  formatRelativeHeadlineTime,
  normalizeWorldNewsScope,
  parseRssFeedXml,
} from './worldNewsRss';

test('parseRssFeedXml parses RSS items with source, timestamp, and safe URL validation', () => {
  const nowMs = Date.parse('2026-12-14T12:00:00Z');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0"><channel>
    <item>
      <title><![CDATA[African Union launches unified trade corridor settlement pilot]]></title>
      <link>https://example.org/au-corridor</link>
      <pubDate>Mon, 14 Dec 2026 10:00:00 GMT</pubDate>
    </item>
    <item>
      <title>Suspicious item with unsafe scheme should drop link</title>
      <link>javascript:alert(1)</link>
      <pubDate>Mon, 14 Dec 2026 11:30:00 GMT</pubDate>
    </item>
  </channel></rss>`;

  const items = parseRssFeedXml(
    xml,
    { sourceName: 'BBC Africa', regionLabel: 'Africa', scope: 'regional' },
    10,
    nowMs
  );

  assert.equal(items.length, 2);
  assert.equal(items[0].sourceName, 'BBC Africa');
  assert.equal(items[0].timeLabel, '2h ago');
  assert.equal(items[0].url, 'https://example.org/au-corridor');
  assert.equal(items[1].url, null);
  assert.equal(items[1].timeLabel, '30m ago');
});

test('dedupeAndMixHeadlines interleaves world and regional feeds while removing duplicates', () => {
  const regional = [
    {
      id: 'r1',
      headline: 'African Union launches unified trade corridor settlement pilot',
      sourceName: 'BBC Africa',
      publishedAt: '2026-12-14T10:00:00Z',
      timeLabel: '2h ago',
      url: 'https://bbc.co.uk/1',
      regionLabel: 'Africa',
      scope: 'regional' as const,
    },
    {
      id: 'r2',
      headline: 'Kenya expands geothermal grid capacity across Rift Valley stations',
      sourceName: 'AllAfrica',
      publishedAt: '2026-12-14T09:00:00Z',
      timeLabel: '3h ago',
      url: 'https://allafrica.com/2',
      regionLabel: 'Africa',
      scope: 'regional' as const,
    },
  ];
  const world = [
    {
      id: 'w1',
      headline: 'African Union launches unified trade corridor settlement pilot today',
      sourceName: 'UN News',
      publishedAt: '2026-12-14T10:05:00Z',
      timeLabel: '2h ago',
      url: 'https://news.un.org/1',
      regionLabel: 'World',
      scope: 'world' as const,
    },
    {
      id: 'w2',
      headline: 'Global shipping indices stabilize as Red Sea transit volumes recover',
      sourceName: 'Al Jazeera',
      publishedAt: '2026-12-14T08:00:00Z',
      timeLabel: '4h ago',
      url: 'https://aljazeera.com/2',
      regionLabel: 'World',
      scope: 'world' as const,
    },
  ];

  const mixed = dedupeAndMixHeadlines([regional, world], 10);
  assert.equal(mixed.length, 3);
  assert.equal(mixed[0].sourceName, 'BBC Africa');
  assert.equal(mixed[1].sourceName, 'AllAfrica');
  assert.equal(mixed[2].sourceName, 'Al Jazeera');
});

test('normalizeWorldNewsScope and formatRelativeHeadlineTime handle edge values safely', () => {
  assert.equal(normalizeWorldNewsScope('africa'), 'africa');
  assert.equal(normalizeWorldNewsScope('global'), 'world');
  assert.equal(normalizeWorldNewsScope('unknown'), 'world');
  assert.equal(formatRelativeHeadlineTime(null), 'Live');
});

test('parseRssFeedXml preserves direct editorial sources and decodes hex entities', () => {
  const nowMs = Date.parse('2026-12-14T15:00:00Z');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0"><channel>
    <item>
      <title>Nigeria is world's second-deadliest conflict nation after Ukraine - report</title>
      <link>https://www.bbc.co.uk/news/articles/example</link>
      <pubDate>Mon, 14 Dec 2026 14:11:36 GMT</pubDate>
    </item>
    <item>
      <title>Burundi: El Ni&#xF1;o threatens more than 2 million children - Report</title>
      <source>UN News - Global perspective Human stories</source>
      <link>https://allafrica.com/stories/example</link>
      <pubDate>Mon, 14 Dec 2026 13:00:00 GMT</pubDate>
    </item>
  </channel></rss>`;

  const direct = parseRssFeedXml(
    xml,
    { sourceName: 'BBC Africa', regionLabel: 'Africa', scope: 'regional' },
    10,
    nowMs
  );
  assert.equal(direct[0].sourceName, 'BBC Africa');
  assert.ok(direct[0].headline.includes('report'));
  assert.equal(direct[1].sourceName, 'BBC Africa');
  assert.ok(direct[1].headline.includes('El Niño'));

  const aggXml = `<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0"><channel>
    <item>
      <title>African central banks coordinate digital clearing rails - Reuters</title>
      <link>https://news.google.com/articles/example</link>
      <pubDate>Mon, 14 Dec 2026 14:00:00 GMT</pubDate>
    </item>
    <item>
      <title>Regional harvest outlook remains mixed across corridor - report</title>
      <link>https://news.google.com/articles/example2</link>
      <pubDate>Mon, 14 Dec 2026 14:00:00 GMT</pubDate>
    </item>
  </channel></rss>`;

  const agg = parseRssFeedXml(
    aggXml,
    { sourceName: 'Google News', regionLabel: 'World', scope: 'world', isAggregator: true },
    10,
    nowMs
  );
  assert.equal(agg[0].sourceName, 'Reuters');
  assert.equal(agg[0].headline, 'African central banks coordinate digital clearing rails');
  assert.equal(agg[1].sourceName, 'Google News');
});

