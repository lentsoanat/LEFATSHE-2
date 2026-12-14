import test from 'node:test';
import assert from 'node:assert/strict';
import { computeThermalPerformanceProfile } from './devicePerformance.ts';
import { shouldLoadShaderPolish } from './shaderPolishGate.ts';

test('shouldLoadShaderPolish enables on hardware desktops and stays off on mobile/eco/reduced-motion', () => {
  const highDesktop = computeThermalPerformanceProfile({
    viewportWidth: 1440,
    isCoarsePointer: false,
    devicePixelRatio: 2,
    hardwareConcurrency: 8,
    deviceMemoryGb: 16,
    prefersReducedMotion: false,
    isSoftwareGl: false,
  });
  assert.equal(shouldLoadShaderPolish(highDesktop, { override: 'auto' }), true);
  assert.equal(shouldLoadShaderPolish(highDesktop, { override: 'off' }), false);
  assert.equal(shouldLoadShaderPolish(highDesktop, { isSoftwareGl: true, override: 'auto' }), false);
  assert.equal(shouldLoadShaderPolish(highDesktop, { isSoftwareGl: true, override: 'on' }), true);

  const laptopDesktop = computeThermalPerformanceProfile({
    viewportWidth: 1280,
    isCoarsePointer: false,
    devicePixelRatio: 2,
    hardwareConcurrency: 4,
    deviceMemoryGb: 4,
    prefersReducedMotion: false,
    isSoftwareGl: false,
  });
  assert.equal(laptopDesktop.tier, 'balanced');
  assert.equal(shouldLoadShaderPolish(laptopDesktop, { override: 'auto' }), true);
  assert.equal(shouldLoadShaderPolish(laptopDesktop, { isSoftwareGl: true, override: 'auto' }), false);

  const reduced = computeThermalPerformanceProfile({
    viewportWidth: 1440,
    isCoarsePointer: false,
    devicePixelRatio: 2,
    hardwareConcurrency: 8,
    deviceMemoryGb: 16,
    prefersReducedMotion: true,
    isSoftwareGl: false,
  });
  assert.equal(shouldLoadShaderPolish(reduced, { override: 'on' }), false);

  const mobile = computeThermalPerformanceProfile({
    viewportWidth: 412,
    isCoarsePointer: true,
    devicePixelRatio: 2.6,
    hardwareConcurrency: 8,
    deviceMemoryGb: 8,
    prefersReducedMotion: false,
    isSoftwareGl: false,
  });
  assert.equal(shouldLoadShaderPolish(mobile, { override: 'on' }), false);
});
