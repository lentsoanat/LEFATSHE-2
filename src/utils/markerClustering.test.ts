import assert from 'node:assert/strict';
import test from 'node:test';
import type { WeatherDisruptionEvent, WeatherDisruptionSeverity } from '../types/atlas';
import { clusterProjectedHazards, hazardClusterRadiusForZoom } from './markerClustering';

function makeEvent(
  id: string,
  severity: WeatherDisruptionSeverity,
  coords: [number, number]
): WeatherDisruptionEvent {
  return {
    id,
    title: `Event ${id}`,
    category: 'storm',
    categoryLabel: 'Storm',
    severity,
    coordinates: coords,
    magnitudeLabel: null,
    countryHint: null,
    summary: 'Test event summary',
    sourceName: 'GDACS (UN/EC)',
    sourceUrl: 'https://www.gdacs.org/',
    updatedAt: '2026-12-14T10:00:00Z',
  };
}

test('clusterProjectedHazards groups overlapping markers and preserves highest severity', () => {
  const e1 = makeEvent('a', 'advisory', [10, 10]);
  const e2 = makeEvent('b', 'red', [10.4, 10.2]);
  const e3 = makeEvent('c', 'orange', [50, 20]);

  const clusters = clusterProjectedHazards(
    [
      { event: e1, x: 100, y: 100 },
      { event: e2, x: 112, y: 106 },
      { event: e3, x: 320, y: 240 },
    ],
    { radiusPx: 28 }
  );

  assert.equal(clusters.length, 2);
  const grouped = clusters.find((c) => !c.isSingle);
  assert.ok(grouped);
  assert.equal(grouped.events.length, 2);
  assert.equal(grouped.highestSeverity, 'red');
});

test('clusterProjectedHazards keeps selected hazard unclustered and disables clustering at deep zoom', () => {
  const e1 = makeEvent('sel', 'orange', [10, 10]);
  const e2 = makeEvent('other', 'advisory', [10.1, 10.1]);

  const withSelected = clusterProjectedHazards(
    [
      { event: e1, x: 100, y: 100 },
      { event: e2, x: 105, y: 103 },
    ],
    { radiusPx: 28, selectedId: 'sel' }
  );
  assert.equal(withSelected.length, 2);
  assert.equal(hazardClusterRadiusForZoom(1), 28);
  assert.equal(hazardClusterRadiusForZoom(2.8), 0);
});
