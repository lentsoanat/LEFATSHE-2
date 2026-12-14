import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import zlib from 'node:zlib';
import { createCompressionMiddleware } from './compressionMiddleware.ts';

async function withServer(
  setup: (app: express.Express) => void,
  fn: (baseUrl: string) => Promise<void>
): Promise<void> {
  const app = express();
  app.use(createCompressionMiddleware());
  setup(app);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

function rawGet(url: string, acceptEncoding?: string): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const req = http.get(
      url,
      { headers: acceptEncoding ? { 'Accept-Encoding': acceptEncoding } : {} },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () =>
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks),
          })
        );
      }
    );
    req.on('error', reject);
  });
}

test('compressionMiddleware compresses large JSON with Brotli and Gzip and skips tiny payloads', async () => {
  const bigPayload = {
    countries: Array.from({ length: 120 }, (_, i) => ({
      iso3: `C${String(i).padStart(2, '0')}`,
      name: `Country Sample Number ${i}`,
      summary: 'Interactive world atlas geopolitical economic indicators payload.',
    })),
  };

  await withServer(
    (app) => {
      app.get('/big.json', (_req, res) => res.json(bigPayload));
      app.get('/tiny.json', (_req, res) => res.json({ ok: true }));
    },
    async (baseUrl) => {
      const brRes = await rawGet(`${baseUrl}/big.json`, 'gzip, deflate, br');
      assert.equal(brRes.status, 200);
      assert.equal(brRes.headers['content-encoding'], 'br');
      assert.ok(String(brRes.headers['vary'] || '').toLowerCase().includes('accept-encoding'));
      const brDecoded = JSON.parse(zlib.brotliDecompressSync(brRes.body).toString('utf8'));
      assert.deepEqual(brDecoded, bigPayload);
      assert.ok(brRes.body.byteLength < JSON.stringify(bigPayload).length / 4);

      const gzRes = await rawGet(`${baseUrl}/big.json`, 'gzip');
      assert.equal(gzRes.status, 200);
      assert.equal(gzRes.headers['content-encoding'], 'gzip');
      const gzDecoded = JSON.parse(zlib.gunzipSync(gzRes.body).toString('utf8'));
      assert.deepEqual(gzDecoded, bigPayload);

      const tinyRes = await rawGet(`${baseUrl}/tiny.json`, 'br, gzip');
      assert.equal(tinyRes.status, 200);
      assert.equal(tinyRes.headers['content-encoding'], undefined);
      assert.deepEqual(JSON.parse(tinyRes.body.toString('utf8')), { ok: true });
    }
  );
});

test('compressionMiddleware streams large express.static JS assets cleanly with Brotli', async () => {
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lefatshe-comp-'));
  const bigJs = `export const data = ${JSON.stringify(
    Array.from({ length: 4000 }, (_, i) => `chunk-line-${i}-abcdef0123456789`)
  )};\n`;
  fs.writeFileSync(path.join(tmpDir, 'bundle.js'), bigJs, 'utf8');

  try {
    await withServer(
      (app) => {
        app.use(express.static(tmpDir));
      },
      async (baseUrl) => {
        const res = await rawGet(`${baseUrl}/bundle.js`, 'br, gzip');
        assert.equal(res.status, 200);
        assert.equal(res.headers['content-encoding'], 'br');
        const decoded = zlib.brotliDecompressSync(res.body).toString('utf8');
        assert.equal(decoded, bigJs);
        assert.ok(res.body.byteLength < bigJs.length / 4);
      }
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

