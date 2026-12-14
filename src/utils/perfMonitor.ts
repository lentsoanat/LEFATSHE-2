/**
 * Zero-dependency Web Vitals & frame-drop collector (console / window API only — no UI overlay).
 * Captures FCP, LCP, CLS, long tasks, intro-visible timing, and rAF dropped frames for automated
 * performance checks (`scripts/perf-check.mjs`) and optional `?perf=1` diagnostics.
 */

export interface PerfSnapshot {
  fcpMs: number | null;
  lcpMs: number | null;
  cls: number;
  domContentLoadedMs: number | null;
  loadEventMs: number | null;
  introVisibleMs: number | null;
  longTaskCount: number;
  longTaskTotalMs: number;
  sampledFrames: number;
  droppedFrames: number;
  avgFrameMs: number | null;
}

declare global {
  interface Window {
    __LEFATSHE_PERF__?: PerfSnapshot & { sampleFrames: (durationMs?: number) => Promise<PerfSnapshot> };
  }
}

let installed = false;

export function installPerfMonitor(): void {
  if (installed || typeof window === 'undefined' || typeof performance === 'undefined') return;
  installed = true;

  const verbose = new URLSearchParams(window.location.search).get('perf') === '1';

  const snapshot: PerfSnapshot = {
    fcpMs: null,
    lcpMs: null,
    cls: 0,
    domContentLoadedMs: null,
    loadEventMs: null,
    introVisibleMs: null,
    longTaskCount: 0,
    longTaskTotalMs: 0,
    sampledFrames: 0,
    droppedFrames: 0,
    avgFrameMs: null,
  };

  // Detect instant intro boot paint timestamp if active
  if (document.getElementById('solar-intro-boot')?.classList.contains('is-active')) {
    snapshot.introVisibleMs = Math.round(performance.now());
  }

  const updateNavTimings = () => {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (!nav) return;
    if (nav.domContentLoadedEventEnd > 0) {
      snapshot.domContentLoadedMs = Math.round(nav.domContentLoadedEventEnd);
    }
    if (nav.loadEventEnd > 0) {
      snapshot.loadEventMs = Math.round(nav.loadEventEnd);
    }
  };
  updateNavTimings();
  window.addEventListener('load', () => {
    window.setTimeout(updateNavTimings, 0);
  });

  if (typeof PerformanceObserver !== 'undefined') {
    try {
      const paintObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name === 'first-contentful-paint') {
            snapshot.fcpMs = Math.round(entry.startTime);
            if (verbose) console.info('[LEFATSHE perf] FCP:', snapshot.fcpMs, 'ms');
          }
        }
      });
      paintObs.observe({ type: 'paint', buffered: true });
    } catch {
      // Unsupported entry type
    }

    try {
      const lcpObs = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) {
          snapshot.lcpMs = Math.round(last.startTime);
        }
      });
      lcpObs.observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {
      // Unsupported entry type
    }

    try {
      const clsObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<PerformanceEntry & { value?: number; hadRecentInput?: boolean }>) {
          if (!entry.hadRecentInput && typeof entry.value === 'number') {
            snapshot.cls = Number((snapshot.cls + entry.value).toFixed(4));
          }
        }
      });
      clsObs.observe({ type: 'layout-shift', buffered: true });
    } catch {
      // Unsupported entry type
    }

    try {
      const ltObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          snapshot.longTaskCount += 1;
          snapshot.longTaskTotalMs = Math.round(snapshot.longTaskTotalMs + entry.duration);
        }
      });
      ltObs.observe({ type: 'longtask', buffered: true });
    } catch {
      // Unsupported entry type
    }
  }

  const sampleFrames = (durationMs = 2000): Promise<PerfSnapshot> => {
    return new Promise((resolve) => {
      const start = performance.now();
      let prev = start;
      let frames = 0;
      let dropped = 0;
      let totalDelta = 0;

      const step = (now: number) => {
        const dt = now - prev;
        prev = now;
        if (frames > 0) {
          totalDelta += dt;
          // Count a dropped frame whenever a frame exceeds 50ms (~<20fps)
          if (dt > 50) {
            dropped += Math.max(1, Math.floor(dt / 33.3) - 1);
          }
        }
        frames += 1;
        if (now - start < durationMs) {
          requestAnimationFrame(step);
        } else {
          snapshot.sampledFrames = frames;
          snapshot.droppedFrames = dropped;
          snapshot.avgFrameMs = frames > 1 ? Number((totalDelta / (frames - 1)).toFixed(1)) : null;
          updateNavTimings();
          resolve({ ...snapshot });
        }
      };
      requestAnimationFrame(step);
    });
  };

  window.__LEFATSHE_PERF__ = Object.assign(snapshot, { sampleFrames });
}
