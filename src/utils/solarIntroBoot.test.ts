import assert from 'node:assert/strict';
import test from 'node:test';
import { shouldShowInstantIntro } from './solarIntroBoot';

test('shouldShowInstantIntro enables instant intro for /atlas?intro=1 and country+intro links', () => {
  assert.equal(shouldShowInstantIntro('/atlas', '?intro=1', false), true);
  assert.equal(shouldShowInstantIntro('/atlas', '?country=ZAF&intro=1', false), true);
  assert.equal(shouldShowInstantIntro('/', '?country=ZAF&intro=1', false), true);
  assert.equal(shouldShowInstantIntro('/atlas', '', false), true);
});

test('shouldShowInstantIntro suppresses intro for landing, 2D, autostart, panels, plain country links, and reduced motion', () => {
  assert.equal(shouldShowInstantIntro('/', '', false), false);
  assert.equal(shouldShowInstantIntro('/atlas', '?country=COD', false), false);
  assert.equal(shouldShowInstantIntro('/atlas', '?intro=1&projection=2d', false), false);
  assert.equal(shouldShowInstantIntro('/atlas', '?intro=1&autostart=1', false), false);
  assert.equal(shouldShowInstantIntro('/atlas', '?intro=1&panel=compare&cmp=ZAF,NGA', false), false);
  assert.equal(shouldShowInstantIntro('/atlas', '?intro=1', true), false);
});
