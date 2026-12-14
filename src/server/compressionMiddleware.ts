import type { Request, Response, NextFunction } from 'express';
import zlib from 'node:zlib';

const COMPRESSIBLE_CONTENT_TYPE =
  /^(?:text\/|application\/(?:javascript|json|xml|rss\+xml|atom\+xml|manifest\+json|geo\+json|topo\+json|wasm)|image\/svg\+xml)/i;

const MIN_COMPRESS_BYTES = 1024;

function pickEncoding(acceptEncodingHeader: string | undefined): 'br' | 'gzip' | null {
  if (!acceptEncodingHeader) return null;
  const lower = acceptEncodingHeader.toLowerCase();
  if (/\bbr\b/.test(lower) && !/\bbr\s*;\s*q=0(?:\.0+)?\b/.test(lower)) {
    return 'br';
  }
  if (/\bgzip\b/.test(lower) && !/\bgzip\s*;\s*q=0(?:\.0+)?\b/.test(lower)) {
    return 'gzip';
  }
  return null;
}

function isCompressibleResponse(res: Response, knownLength?: number): boolean {
  if (res.statusCode < 200 || res.statusCode >= 300 || res.statusCode === 204 || res.statusCode === 206) {
    return false;
  }
  if (res.getHeader('Content-Encoding')) return false;
  const contentType = String(res.getHeader('Content-Type') || '');
  if (!contentType || /^text\/event-stream/i.test(contentType)) return false;
  if (!COMPRESSIBLE_CONTENT_TYPE.test(contentType)) return false;

  const headerLen = Number(res.getHeader('Content-Length'));
  const effectiveLen =
    Number.isFinite(headerLen) && headerLen > 0
      ? headerLen
      : typeof knownLength === 'number'
        ? knownLength
        : null;
  if (effectiveLen !== null && effectiveLen < MIN_COMPRESS_BYTES) return false;
  return true;
}

function appendVaryAcceptEncoding(res: Response): void {
  const existing = res.getHeader('Vary');
  if (!existing) {
    res.setHeader('Vary', 'Accept-Encoding');
    return;
  }
  const str = Array.isArray(existing) ? existing.join(', ') : String(existing);
  if (!/\baccept-encoding\b/i.test(str)) {
    res.setHeader('Vary', `${str}, Accept-Encoding`);
  }
}

/**
 * Zero-dependency Express Brotli/Gzip compression middleware using Node's built-in `zlib`.
 * Ensures both API JSON payloads and static dist/ bundles transfer compressed even behind
 * hosts that do not compress at the edge (e.g. Cloud Run / AI Studio direct hosting).
 */
export function createCompressionMiddleware() {
  return function compressionMiddleware(req: Request, res: Response, next: NextFunction): void {
    if (req.method !== 'GET' && req.method !== 'POST') {
      next();
      return;
    }

    const encoding = pickEncoding(req.headers['accept-encoding']);
    if (!encoding) {
      next();
      return;
    }

    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);
    const origWriteHead = res.writeHead.bind(res);

    let decided = false;
    let compressor: zlib.BrotliCompress | zlib.Gzip | null = null;
    let pendingHeadersArgs: unknown[] | null = null;

    const initCompression = (singleChunkByteLength?: number): boolean => {
      if (decided) return compressor !== null;
      decided = true;

      if (!isCompressibleResponse(res, singleChunkByteLength)) {
        if (pendingHeadersArgs) {
          (origWriteHead as (...a: unknown[]) => unknown)(...pendingHeadersArgs);
          pendingHeadersArgs = null;
        }
        return false;
      }

      appendVaryAcceptEncoding(res);
      res.removeHeader('Content-Length');
      res.setHeader('Content-Encoding', encoding);

      if (pendingHeadersArgs) {
        const [, maybeMsgOrHeaders, maybeHeaders] = pendingHeadersArgs;
        const headersObj =
          typeof maybeMsgOrHeaders === 'object' && maybeMsgOrHeaders !== null
            ? maybeMsgOrHeaders
            : typeof maybeHeaders === 'object' && maybeHeaders !== null
              ? maybeHeaders
              : null;
        if (headersObj && !Array.isArray(headersObj)) {
          for (const key of Object.keys(headersObj)) {
            if (key.toLowerCase() === 'content-length') {
              delete (headersObj as Record<string, unknown>)[key];
            }
          }
        }
        (origWriteHead as (...a: unknown[]) => unknown)(...pendingHeadersArgs);
        pendingHeadersArgs = null;
      }

      compressor =
        encoding === 'br'
          ? zlib.createBrotliCompress({
              params: {
                [zlib.constants.BROTLI_PARAM_QUALITY]: 4,
              },
            })
          : zlib.createGzip({ level: 6 });

      compressor.on('data', (chunk: Buffer) => {
        origWrite(chunk);
      });
      compressor.on('drain', () => {
        res.emit('drain');
      });
      compressor.on('end', () => {
        origEnd();
      });
      compressor.on('error', () => {
        origEnd();
      });
      res.on('close', () => {
        if (compressor && !compressor.destroyed) {
          compressor.destroy();
        }
      });

      return true;
    };

    res.writeHead = ((...args: unknown[]) => {
      if (!decided) {
        const [statusCode, maybeMsgOrHeaders, maybeHeaders] = args;
        if (typeof statusCode === 'number') {
          res.statusCode = statusCode;
        }
        const headersObj =
          typeof maybeMsgOrHeaders === 'object' && maybeMsgOrHeaders !== null
            ? maybeMsgOrHeaders
            : typeof maybeHeaders === 'object' && maybeHeaders !== null
              ? maybeHeaders
              : null;
        if (headersObj && !Array.isArray(headersObj)) {
          for (const [k, v] of Object.entries(headersObj)) {
            if (v !== undefined) res.setHeader(k, v as string | number | readonly string[]);
          }
        }
        pendingHeadersArgs = args;
        return res;
      }
      return (origWriteHead as (...a: unknown[]) => Response)(...args);
    }) as typeof res.writeHead;

    res.write = ((
      chunk: unknown,
      encodingOrCb?: BufferEncoding | ((error: Error | null | undefined) => void),
      cb?: (error: Error | null | undefined) => void
    ): boolean => {
      const useCompression = initCompression();
      if (!useCompression || !compressor) {
        return origWrite(chunk as never, encodingOrCb as never, cb as never);
      }
      if (typeof encodingOrCb === 'function') {
        return compressor.write(chunk as Buffer | string, encodingOrCb);
      }
      if (typeof encodingOrCb === 'string') {
        return compressor.write(chunk as string, encodingOrCb, cb);
      }
      return compressor.write(chunk as Buffer | string);
    }) as typeof res.write;

    res.end = ((
      chunk?: unknown,
      encodingOrCb?: BufferEncoding | (() => void),
      cb?: () => void
    ): Response => {
      let byteLen: number | undefined;
      if (!decided && chunk !== undefined && chunk !== null && typeof chunk !== 'function') {
        byteLen = Buffer.isBuffer(chunk)
          ? chunk.byteLength
          : Buffer.byteLength(
              String(chunk),
              typeof encodingOrCb === 'string' ? encodingOrCb : 'utf8'
            );
      }
      const useCompression = initCompression(byteLen);
      if (!useCompression || !compressor) {
        return origEnd(chunk as never, encodingOrCb as never, cb as never);
      }
      if (chunk !== undefined && chunk !== null && typeof chunk !== 'function') {
        if (typeof encodingOrCb === 'string') {
          compressor.end(chunk as string, encodingOrCb, cb);
        } else {
          compressor.end(chunk as Buffer | string, typeof encodingOrCb === 'function' ? encodingOrCb : cb);
        }
      } else {
        compressor.end(typeof chunk === 'function' ? (chunk as () => void) : undefined);
      }
      return res;
    }) as typeof res.end;

    next();
  };
}
