import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AFCFTA_OVERVIEW,
  AFRICAN_ISO3_SET,
  buildIntraAfricaTradeLinks,
  computeAfricanFxTable,
} from './africaLens.ts';

test('buildIntraAfricaTradeLinks extracts only African exporter-to-African importer links sorted by share', () => {
  const links = buildIntraAfricaTradeLinks();
  assert.ok(links.length >= 15, `Expected >= 15 intra-Africa trade links, got ${links.length}`);
  for (const link of links) {
    assert.ok(AFRICAN_ISO3_SET.has(link.fromIso3), `${link.fromIso3} must be African`);
    assert.ok(AFRICAN_ISO3_SET.has(link.toIso3), `${link.toIso3} must be African`);
  }
  for (let i = 1; i < links.length; i++) {
    assert.ok(links[i - 1].sharePct >= links[i].sharePct);
  }
});

test('computeAfricanFxTable computes rates accurately against both USD and ZAR', () => {
  const rows = computeAfricanFxTable({
    USD: 1,
    ZAR: 18.0,
    BWP: 13.5,
    KES: 126.0,
    NGN: 1620.0,
  });

  const zar = rows.find((r) => r.code === 'ZAR');
  const bwp = rows.find((r) => r.code === 'BWP');
  const kes = rows.find((r) => r.code === 'KES');

  assert.ok(zar && bwp && kes);
  assert.equal(zar.perZar, 1);
  assert.equal(bwp.perUsd, 13.5);
  assert.equal(Number(bwp.perZar.toFixed(4)), 0.75); // 13.5 / 18.0
  assert.equal(Number(bwp.zarPerUnit.toFixed(4)), Number((18 / 13.5).toFixed(4)));
  assert.equal(kes.perZar, 7); // 126 / 18
  assert.equal(kes.isLive, true);
});

test('AFCFTA_OVERVIEW includes key milestones and public source links', () => {
  assert.ok(AFCFTA_OVERVIEW.headlineStats.length >= 4);
  assert.ok(AFCFTA_OVERVIEW.pillars.length >= 4);
  assert.ok(AFCFTA_OVERVIEW.sources.every((s) => s.url.startsWith('https://')));
});
