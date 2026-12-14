import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveCountriesApiScope } from './countriesScope';

test('resolveCountriesApiScope maps /api/countries/world to all countries', () => {
  assert.equal(resolveCountriesApiScope('world'), 'all');
  assert.equal(resolveCountriesApiScope('WORLD'), 'all');
  assert.equal(resolveCountriesApiScope('global'), 'all');
  assert.equal(resolveCountriesApiScope('all'), 'all');
});

test('resolveCountriesApiScope preserves /api/countries/africa for existing callers', () => {
  assert.equal(resolveCountriesApiScope('africa'), 'africa');
  assert.equal(resolveCountriesApiScope(''), 'africa');
  assert.equal(resolveCountriesApiScope(undefined), 'africa');
});
