export type CountriesApiScope = 'africa' | 'all';

/**
 * Resolves the `/api/countries/:scope` path parameter.
 * Keeps legacy `/api/countries/africa` and `/api/countries/all` callers intact while
 * ensuring `/api/countries/world` (and `/api/countries/global`) returns all countries.
 */
export function resolveCountriesApiScope(rawScope: string | undefined | null): CountriesApiScope {
  const normalized = (rawScope ?? '').trim().toLowerCase();
  if (normalized === 'all' || normalized === 'world' || normalized === 'global') {
    return 'all';
  }
  return 'africa';
}
