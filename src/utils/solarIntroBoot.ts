import { shouldOpenAtlas } from './atlasRoute';

declare global {
  interface Window {
    __LEFATSHE_INTRO_SKIPPED__?: boolean;
  }
}

/**
 * Pure check for whether the instant pre-WebGL solar intro shell should render
 * immediately on first paint / Suspense fallback.
 */
export function shouldShowInstantIntro(
  pathname: string,
  search: string,
  prefersReducedMotion = false
): boolean {
  if (prefersReducedMotion) return false;
  if (!shouldOpenAtlas(pathname, search)) return false;

  const params = new URLSearchParams(search);
  if (params.get('autostart') === '1') return false;
  if (params.get('projection') === '2d') return false;
  if (params.get('panel')) return false;

  const hasCountry = Boolean(params.get('country')?.trim());
  const introExplicit = params.get('intro') === '1';
  if (hasCountry && !introExplicit) return false;

  return introExplicit || (!hasCountry && pathname.startsWith('/atlas'));
}

export function isIntroBootSkipped(): boolean {
  return typeof window !== 'undefined' && Boolean(window.__LEFATSHE_INTRO_SKIPPED__);
}

export function markIntroBootSkipped(): void {
  if (typeof window === 'undefined') return;
  window.__LEFATSHE_INTRO_SKIPPED__ = true;
  dismissSolarIntroBootOverlay();
}

export function dismissSolarIntroBootOverlay(): void {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('solar-intro-boot');
  if (el) {
    el.remove();
  }
}
