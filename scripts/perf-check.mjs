/**
 * Mid-range Android & Desktop performance check using Playwright + Chrome DevTools Protocol.
 * Measures load time, FCP, LCP, instant-intro visibility (<300ms target), total wire bytes
 * transferred (compression check), lazy-chart isolation on country open, shader polish state,
 * frame drops, and console errors across `/`, `/atlas?intro=1`, `/atlas?autostart=1`, and
 * `/atlas?country=COD`.
 *
 * Usage:
 *   node scripts/perf-check.mjs [--base=http://127.0.0.1:3000] [--profile=mobile|desktop] [--shaders=default|on|off]
 */
import fs from 'node:fs';
import { chromium } from '@playwright/test';

const args = process.argv.slice(2);
const baseArg = args.find((a) => a.startsWith('--base=') || a.startsWith('--url='));
const shaderArg = args.find((a) => a.startsWith('--shaders='));
const profileArg = args.find((a) => a.startsWith('--profile='));
const BASE_URL = (
  baseArg ? baseArg.slice(baseArg.indexOf('=') + 1) : 'http://127.0.0.1:3000'
).replace(/\/+$/, '');
const SHADER_MODE = shaderArg ? shaderArg.slice('--shaders='.length) : 'default';
const PROFILE = profileArg ? profileArg.slice('--profile='.length) : 'mobile';

function resolveChromiumExecutable() {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

async function runScenario(context, name, path, options = {}) {
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });

  let totalTransferBytes = 0;
  let sameOriginTransferBytes = 0;
  const loadedScriptUrls = [];
  const reqUrlById = new Map();
  const baseOrigin = new URL(BASE_URL).origin;

  cdp.on('Network.requestWillBeSent', (ev) => {
    reqUrlById.set(ev.requestId, ev.request.url);
    if (ev.type === 'Script') {
      loadedScriptUrls.push(ev.request.url);
    }
  });
  cdp.on('Network.loadingFinished', (ev) => {
    const bytes = Number(ev.encodedDataLength || 0);
    totalTransferBytes += bytes;
    const reqUrl = reqUrlById.get(ev.requestId) || '';
    if (reqUrl.startsWith(baseOrigin)) {
      sameOriginTransferBytes += bytes;
    }
  });

  if (PROFILE === 'mobile') {
    // Emulate mid-range Android CPU throttling (4x slowdown)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  }

  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    consoleErrors.push(err.message);
  });

  if (SHADER_MODE === 'on' || SHADER_MODE === 'off') {
    await page.addInitScript((mode) => {
      try {
        localStorage.setItem('lefatshe:shader-polish:v1', mode === 'on' ? '1' : '0');
      } catch {}
    }, SHADER_MODE);
  }

  const targetPath =
    SHADER_MODE === 'on' || SHADER_MODE === 'off'
      ? `${path}${path.includes('?') ? '&' : '?'}shaders=${SHADER_MODE === 'on' ? '1' : '0'}`
      : path;

  const navStart = Date.now();
  await page.goto(`${BASE_URL}${targetPath}`, {
    waitUntil: options.checkIntro ? 'commit' : 'domcontentloaded',
    timeout: 30_000,
  });

  let introVisibleMs = null;
  if (options.checkIntro) {
    try {
      await page.waitForSelector(
        '[data-testid="solar-intro-boot"].is-active, [data-testid="solar-intro-pending"], [data-testid="solar-intro-caption"]',
        { timeout: 3000 }
      );
      introVisibleMs = Date.now() - navStart;
    } catch {
      introVisibleMs = -1;
    }
    await page.waitForLoadState('domcontentloaded').catch(() => {});
  }
  const domReadyMs = Date.now() - navStart;

  await page.waitForTimeout(options.settleMs ?? 2200);

  const metrics = await page.evaluate(async () => {
    const shaderEl = document.querySelector('[data-shader-polish]');
    const shaderPolishState = shaderEl ? shaderEl.getAttribute('data-shader-polish') : null;
    const perf = window.__LEFATSHE_PERF__;
    if (perf && typeof perf.sampleFrames === 'function') {
      const sampled = await perf.sampleFrames(1800);
      return { ...sampled, shaderPolishState };
    }
    const nav = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    return {
      fcpMs: fcp ? Math.round(fcp.startTime) : null,
      lcpMs: null,
      cls: 0,
      domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
      loadEventMs: nav ? Math.round(nav.loadEventEnd) : null,
      introVisibleMs: null,
      longTaskCount: 0,
      longTaskTotalMs: 0,
      sampledFrames: 0,
      droppedFrames: 0,
      avgFrameMs: null,
      shaderPolishState,
    };
  });

  const loadedLaborChunk = loadedScriptUrls.some((u) =>
    /LaborDynamicsChart|OverviewLaborPreview|laborDynamics/i.test(u)
  );
  const loadedRechartsChunk = loadedScriptUrls.some((u) => /\/recharts-/i.test(u));
  const loadedShaderChunk = loadedScriptUrls.some((u) => /earthShaderPolish/i.test(u));

  await page.close();
  return {
    name,
    path,
    profile: PROFILE,
    shaderMode: SHADER_MODE,
    domReadyMs,
    introVisibleMs: introVisibleMs ?? metrics.introVisibleMs,
    fcpMs: metrics.fcpMs,
    lcpMs: metrics.lcpMs,
    loadEventMs: metrics.loadEventMs,
    cls: metrics.cls,
    transferKB: Math.round(totalTransferBytes / 1024),
    sameOriginTransferKB: Math.round(sameOriginTransferBytes / 1024),
    loadedLaborChunk,
    loadedRechartsChunk,
    loadedShaderChunk,
    shaderPolishState: metrics.shaderPolishState,
    longTaskCount: metrics.longTaskCount,
    longTaskTotalMs: metrics.longTaskTotalMs,
    sampledFrames: metrics.sampledFrames,
    droppedFrames: metrics.droppedFrames,
    avgFrameMs: metrics.avgFrameMs,
    consoleErrorCount: consoleErrors.length,
    consoleErrors: consoleErrors.slice(0, 5),
  };
}

async function main() {
  const executablePath = resolveChromiumExecutable();
  const browser = await chromium.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
    ],
    ...(executablePath ? { executablePath } : {}),
  });
  const context = await browser.newContext(
    PROFILE === 'desktop'
      ? {
          viewport: { width: 1280, height: 800 },
          deviceScaleFactor: 1,
          serviceWorkers: 'block',
        }
      : {
          viewport: { width: 412, height: 915 },
          deviceScaleFactor: 2.625,
          isMobile: true,
          hasTouch: true,
          serviceWorkers: 'block',
          userAgent:
            'Mozilla/5.0 (Linux; Android 13; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
        }
  );

  try {
    const results = [];
    results.push(await runScenario(context, 'Landing (/)', '/', { settleMs: 1800 }));
    results.push(
      await runScenario(context, 'Instant Intro (/atlas?intro=1)', '/atlas?intro=1', {
        checkIntro: true,
        settleMs: 1500,
      })
    );
    results.push(
      await runScenario(
        context,
        'Atlas 3D (/atlas?autostart=1&projection=3d)',
        PROFILE === 'desktop' ? '/atlas?autostart=1&projection=3d' : '/atlas?autostart=1',
        {
          settleMs: 2500,
        }
      )
    );
    results.push(
      await runScenario(context, 'Country Open (/atlas?country=COD)', '/atlas?country=COD', {
        settleMs: 2500,
      })
    );

    console.log(
      JSON.stringify({ baseUrl: BASE_URL, profile: PROFILE, shaderMode: SHADER_MODE, results }, null, 2)
    );
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('[perf-check failed]', err);
  process.exit(1);
});
