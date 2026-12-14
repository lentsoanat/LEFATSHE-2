import type { ThermalPerformanceProfile } from './devicePerformance.ts';

export const SHADER_POLISH_STORAGE_KEY = 'lefatshe:shader-polish:v1';

export type ShaderPolishOverride = 'on' | 'off' | 'auto';

function parseOverrideToken(raw: string | null | undefined): ShaderPolishOverride | null {
  const val = raw?.trim().toLowerCase();
  if (val === '1' || val === 'true' || val === 'on') return 'on';
  if (val === '0' || val === 'false' || val === 'off') return 'off';
  return null;
}

// Capture ?shaders=1|0 before App URL state sync normalizes query parameters.
const INITIAL_URL_OVERRIDE: ShaderPolishOverride | null = (() => {
  if (typeof window === 'undefined') return null;
  try {
    return parseOverrideToken(new URLSearchParams(window.location.search).get('shaders'));
  } catch {
    return null;
  }
})();

export function readShaderPolishOverride(): ShaderPolishOverride {
  if (typeof window === 'undefined') return 'auto';
  try {
    const liveParam = parseOverrideToken(
      new URLSearchParams(window.location.search).get('shaders')
    );
    if (liveParam) return liveParam;
    const bootParam = parseOverrideToken(
      (window as unknown as { __LEFATSHE_SHADER_PARAM__?: string }).__LEFATSHE_SHADER_PARAM__
    );
    if (bootParam) return bootParam;
    if (INITIAL_URL_OVERRIDE) return INITIAL_URL_OVERRIDE;

    const stored = parseOverrideToken(window.localStorage.getItem(SHADER_POLISH_STORAGE_KEY));
    if (stored) return stored;
  } catch {
    // Ignore private-mode storage restrictions
  }
  return 'auto';
}

export function writeShaderPolishOverride(mode: ShaderPolishOverride): void {
  if (typeof window === 'undefined') return;
  try {
    if (mode === 'auto') {
      window.localStorage.removeItem(SHADER_POLISH_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SHADER_POLISH_STORAGE_KEY, mode === 'on' ? '1' : '0');
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Determines whether the lazy-loaded Phase 4 shader polish module should load.
 * Desktop hardware WebGL devices only: never loads on mobile/compact viewports,
 * touch-primary devices, eco/low-end 2D tiers, or when prefers-reduced-motion is active.
 * Supports `?shaders=1` / `?shaders=0` on desktop for side-by-side inspection.
 */
export function shouldLoadShaderPolish(
  profile: ThermalPerformanceProfile,
  options?: { isSoftwareGl?: boolean; override?: ShaderPolishOverride }
): boolean {
  const override = options?.override ?? readShaderPolishOverride();
  if (override === 'off') return false;
  if (profile.prefersReducedMotion) return false;
  if (profile.isMobileOrCompact || profile.isTouchPrimary) return false;
  if (options?.isSoftwareGl && override !== 'on') return false;
  if (profile.tier === 'eco' && override !== 'on') return false;
  // Enable on hardware desktops (high tier, plus balanced non-mobile desktops such as
  // 4-core laptops or browsers that omit navigator.deviceMemory).
  return profile.tier === 'high' || profile.tier === 'balanced' || override === 'on';
}
