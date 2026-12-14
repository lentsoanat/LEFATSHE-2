import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTodayShareText,
  buildTodayShareUrl,
  computeTopFxMovers,
  isSafeHttpUrl,
  type TodayOnEarthPayload,
} from './todayOnEarth.ts';

test('computeTopFxMovers sorts currencies by largest absolute move vs USD', () => {
  const prev = { USD: 1, ZAR: 18.5, JPY: 150, EUR: 0.92, BRL: 5.0 };
  const latest = { USD: 1, ZAR: 18.13, JPY: 153.75, EUR: 0.921, BRL: 5.05 };
  const movers = computeTopFxMovers(latest, prev, 3);

  assert.equal(movers.length, 3);
  // JPY moved -2.5% (weakened vs USD), ZAR moved +2.0% (strengthened vs USD), BRL -1.0%
  assert.equal(movers[0].code, 'JPY');
  assert.equal(movers[0].direction, 'down');
  assert.equal(movers[1].code, 'ZAR');
  assert.equal(movers[1].direction, 'up');
  assert.equal(movers[2].code, 'BRL');
});

test('buildTodayShareText stays within 280 chars for X and includes the share URL', () => {
  const sample: TodayOnEarthPayload = {
    date: '2026-05-14',
    generatedAt: '2026-05-14T10:00:00.000Z',
    hazardSourceLabel: 'GDACS (UN/EC)',
    hazards: [
      {
        id: 'gdacs-1',
        title: 'Tropical Cyclone Amber makes landfall with extreme coastal rainfall warning',
        category: 'storm',
        severity: 'red',
        countryHint: 'Mozambique',
        magnitudeLabel: 'Cat 3',
        sourceName: 'GDACS (UN/EC)',
        sourceUrl: 'https://www.gdacs.org/',
        updatedAt: '2026-05-14T08:00:00.000Z',
        lat: -19.8,
        lon: 34.8,
      },
    ],
    fxDate: '2026-05-14',
    fxPrevDate: '2026-05-13',
    fxSource: 'frankfurter-ecb',
    fxMoves: [
      {
        code: 'ZAR',
        name: 'South African Rand',
        ratePerUsd: 18.12,
        prevRatePerUsd: 18.48,
        changePct: 1.95,
        direction: 'up',
        pairLabel: 'USD/ZAR',
      },
    ],
    headlines: [
      {
        title: 'Global shipping corridors adjust schedules as southern Indian Ocean storms intensify',
        sourceName: 'BBC World',
        publishedAt: '2026-05-14T07:30:00.000Z',
        link: 'https://www.bbc.com/news/world',
      },
    ],
  };

  const url = buildTodayShareUrl('https://lefatshe-world.vercel.app', sample.date);
  assert.equal(url, 'https://lefatshe-world.vercel.app/atlas?panel=today&date=2026-05-14');

  const post = buildTodayShareText(sample, url);
  assert.ok(post.length <= 280, `Expected <= 280 chars, got ${post.length}`);
  assert.ok(post.includes(url));
  assert.ok(post.includes('ZAR'));
});

test('isSafeHttpUrl rejects javascript and data schemes', () => {
  assert.equal(isSafeHttpUrl('https://www.gdacs.org/report'), true);
  assert.equal(isSafeHttpUrl('http://example.com'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,hi'), false);
  assert.equal(isSafeHttpUrl(null), false);
});

test('formatGdacsHazardTitle strips stray empty commas and compacts long country lists', async () => {
  const { formatGdacsHazardTitle, cleanGdacsCountryList } = await import('./weatherDisruptions.ts');

  const rawStray =
    'Drought is on going in Aruba, Brazil, Colombia, , French Guiana, Guyana, Panama, Suriname, Venezuela';
  const formatted = formatGdacsHazardTitle(rawStray);
  assert.equal(formatted.includes(', ,'), false);
  assert.equal(formatted, 'Ongoing Drought · Aruba, Brazil, Colombia + 5 more');

  const rawAfrica =
    'Drought is on going in Burundi, Democratic Republic of Congo, Central African Republic, Cameroon, Djibouti, Eritrea';
  assert.equal(formatGdacsHazardTitle(rawAfrica), 'Ongoing Drought · Burundi, DR Congo, CAR + 3 more');

  assert.deepEqual(cleanGdacsCountryList('Aruba, , Brazil, , '), ['Aruba', 'Brazil']);
});

