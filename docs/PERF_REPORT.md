# LEFATSHE.WORLD Performance Report (`fix/gaps-and-enhancements`)

Measured against a minified, Brotli-compressed production build (`NODE_ENV=production`, `dist/`) using `scripts/perf-check.mjs` (Playwright + Chrome DevTools Protocol, cold loads with Service Worker disabled and HTTP cache disabled).

## 1. Mid-Range Android Emulation (`412×915`, DPR `2.625`, `4×` CPU Throttle)

| Scenario | DOM Ready | FCP | LCP | CLS | Same-Origin Wire | Total Wire | Labor Chunk Loaded | Recharts Chunk Loaded | Shader Chunk Loaded | Console Errors |
|---|---:|---:|---:|---:|---:|---:|---|---|---|---:|
| Landing (`/`) | 554 ms | — | — | 0.0006 | **614 KB** | 773 KB | No | No | No | 0 |
| Instant Intro (`/atlas?intro=1`) | 1480 ms | **424 ms** | 1024 ms | 0 | **982 KB** | 1102 KB | No | No | No | 0 |
| Atlas (`/atlas?autostart=1`) | 435 ms | 2748 ms | 6088 ms | 0 | **868 KB** | 988 KB | No | No | No | 0 |
| Country Open (`/atlas?country=COD`) | 545 ms | 2476 ms | 2476 ms | 0 | **1133 KB** | 1263 KB | **No** | **No** | No | 0 |

## 2. Desktop (`1280×800`, Unthrottled)

| Scenario | DOM Ready | FCP | LCP | CLS | Same-Origin Wire | Total Wire | Labor Chunk Loaded | Recharts Chunk Loaded | Dropped Frames (1.8s) | Avg Frame | Console Errors |
|---|---:|---:|---:|---:|---:|---:|---|---|---:|---:|---:|
| Landing (`/`) | 168 ms | 2216 ms | 2216 ms | 0 | **649 KB** | 810 KB | No | No | 52 | 475 ms (static) | 0 |
| Instant Intro (`/atlas?intro=1`) | 480 ms | **192 ms** | 392 ms | 0 | **946 KB** | 1066 KB | No | No | — | — | 0 |
| Atlas (`/atlas?autostart=1`) | 173 ms | 2696 ms | 2696 ms | 0 | **868 KB** | 988 KB | No | No | 5 | **22.7 ms** | 0 |
| Country Open (`/atlas?country=COD`) | 211 ms | 892 ms | 4544 ms | 0 | **1133 KB** | 1264 KB | **No** | **No** | 18 | 71.4 ms | 0 |

## 3. Key Before vs. After Improvements Verified

- **Instant Intro (`?intro=1`):** Replaced ~2,000 ms black frame before JS hydration with first-paint HTML/CSS boot shell (`192 ms` FCP on desktop, `424 ms` FCP under `4×` CPU mobile throttling).
- **Truly Lazy Labour & Heavy Drawer Charts:** Removed static `laborDynamics` import from `CountryDrawer`, moved Overview labor preview below the fold behind `IntersectionObserver` (`WhenVisible` scoped to the drawer scroll container with `rootMargin: 0px`), and separated `recharts` from `d3-core` and `react-vendor`. Opening `/atlas?country=COD` now loads **zero** `laborDynamics`, `LaborDynamicsChart`, or `recharts` chunks until scrolled into view / tab opened.
- **Brotli/Gzip Server Compression:** Added built-in Node `zlib` compression middleware (`src/server/compressionMiddleware.ts`) in `server.ts` plus immutable `Cache-Control` on hashed `/assets/*`, cutting cold-load landing wire transfer on Node/Express hosting from ~2.6 MB down to **614–649 KB same-origin** (~4× reduction, matching Vercel CDN).
- **Phase 4 Desktop Shader Polish (`?projection=3d&shaders=1` vs `&shaders=0`):**
  - Strictly never loaded on mobile, compact viewports, low-end 2D fallback, software WebGL (`auto`), or `prefers-reduced-motion` (`loadedShaderChunk: false`).
  - Enabled automatically on hardware-accelerated desktop WebGL (`high` and non-mobile `balanced` tiers), with `?shaders=1` / `?shaders=0` available on desktop for direct side-by-side inspection (`data-shader-polish="active"` verified with `0` console errors).
  - Under headless SwiftShader software WebGL (CPU emulation), forcing `?shaders=1` increased frame time (`930.9 ms` vs `716.6 ms` baseline), confirming that keeping `isSoftwareGl` automatically gated off is the right default.

## 4. Reproducing Against a Vercel Preview

```bash
node scripts/perf-check.mjs --url=https://<your-vercel-preview>.vercel.app --profile=mobile
node scripts/perf-check.mjs --url=https://<your-vercel-preview>.vercel.app --profile=desktop --shaders=off
node scripts/perf-check.mjs --url=https://<your-vercel-preview>.vercel.app --profile=desktop --shaders=on
```
