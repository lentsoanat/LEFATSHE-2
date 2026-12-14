import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWatchlistSnapshot,
  computeWatchlistChanges,
  EMPTY_WATCHLIST_STORE,
  findHazardsForCountry,
  toggleWatchlistCountry,
} from './watchlist.ts';
import type { WeatherDisruptionEvent } from '../types/atlas.ts';

const SAMPLE_HAZARD: WeatherDisruptionEvent = {
  id: 'gdacs-flood-101',
  title: 'Severe Flood Warning in Eastern Kenya',
  category: 'flood',
  categoryLabel: 'Flood',
  severity: 'orange',
  coordinates: [36.82, -1.29],
  countryHint: 'Kenya',
  magnitudeLabel: 'Orange Alert',
  summary: 'Heavy rainfall across Nairobi and Rift Valley.',
  sourceName: 'GDACS (UN/EC)',
  sourceUrl: 'https://www.gdacs.org/',
  updatedAt: '2026-05-14T08:00:00.000Z',
};

test('toggleWatchlistCountry adds and removes countries cleanly', () => {
  const s1 = toggleWatchlistCountry(EMPTY_WATCHLIST_STORE, 'ken');
  assert.deepEqual(s1.followedIso3s, ['KEN']);
  assert.equal(s1.hazardAlertsOptIn, false);

  const s2 = toggleWatchlistCountry(s1, 'ZAF');
  assert.deepEqual(s2.followedIso3s, ['ZAF', 'KEN']);

  const s3 = toggleWatchlistCountry(s2, 'KEN');
  assert.deepEqual(s3.followedIso3s, ['ZAF']);
});

test('findHazardsForCountry matches by country hint or proximity', () => {
  const matched = findHazardsForCountry(
    { name: 'Kenya', officialName: 'Republic of Kenya', latlng: [1.0, 38.0] },
    [SAMPLE_HAZARD]
  );
  assert.equal(matched.length, 1);
  assert.equal(matched[0].id, 'gdacs-flood-101');

  const farAway = findHazardsForCountry(
    { name: 'Iceland', officialName: 'Iceland', latlng: [65.0, -18.0] },
    [SAMPLE_HAZARD]
  );
  assert.equal(farAway.length, 0);
});

test('computeWatchlistChanges detects indicator deltas, new hazards, and changed headlines', () => {
  const prevSnap = buildWatchlistSnapshot(
    'KEN',
    {
      gdp: { value: 110e9, year: 2023 },
      gdpGrowth: { value: 5.1, year: 2023 },
      inflation: { value: 7.7, year: 2023 },
      population: { value: 55e6, year: 2023 },
    },
    [],
    'Kenya central bank holds rates steady',
    '2026-05-10T10:00:00.000Z'
  );

  const changes = computeWatchlistChanges(
    'KEN',
    prevSnap,
    {
      gdp: { value: 116e9, year: 2024 },
      gdpGrowth: { value: 5.5, year: 2024 },
      inflation: { value: 6.1, year: 2024 },
      population: { value: 56.2e6, year: 2024 },
    },
    [SAMPLE_HAZARD],
    'East Africa port logistics expand with new rail link'
  );

  assert.equal(changes.hasChanges, true);
  assert.equal(changes.newHazards.length, 1);
  assert.equal(changes.headlineChanged, true);
  assert.equal(changes.indicatorChanges.length, 4);
  assert.equal(changes.indicatorChanges.find((c) => c.key === 'inflation')?.deltaLabel, '-1.6 pp');
});

test('formatWatchlistVisitedLabel reports Just now immediately after following a country', async () => {
  const { formatWatchlistVisitedLabel } = await import('./watchlist.ts');
  const now = Date.parse('2026-12-14T15:00:00.000Z');
  assert.equal(formatWatchlistVisitedLabel('2026-12-14T15:00:00.000Z', now), 'Just now');
  assert.equal(formatWatchlistVisitedLabel('2026-12-14T14:59:20.000Z', now), 'Just now');
  assert.equal(formatWatchlistVisitedLabel('2026-12-14T14:55:00.000Z', now), '5m ago');
  assert.equal(formatWatchlistVisitedLabel('2026-12-14T13:00:00.000Z', now), '2h ago');
  assert.equal(formatWatchlistVisitedLabel('2026-12-11T15:00:00.000Z', now), '3d ago');
});

