/**
 * 0.10.1: one retry policy shared with the Python client (full-jitter
 * backoff, configurable, Retry-After on 503 too, network failures retried on
 * safe calls), field errors from either validation shape, and status-first
 * error mapping when the body is not JSON.
 */
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { ActorHub, InvalidResponseError, ServerError, ValidationError } from '../src';
import { backoffDelay } from '../src/client';

const STATUS = 'https://api.actorhub.ai/api/v1/consent/status';
const OK = { api_key_id: 'k-1', tier: 'free' };
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});

// No real waiting: setTimeout fires at once, and the waits are recorded.
function instantTimers(): number[] {
  const waits: number[] = [];
  const real = globalThis.setTimeout;
  vi.spyOn(globalThis, 'setTimeout').mockImplementation(((fn: () => void, ms?: number) => {
    if ((ms ?? 0) < 20000) waits.push(ms ?? 0);
    return real(fn, 0);
  }) as typeof setTimeout);
  return waits;
}

function sequence(...answers: Array<() => Response>) {
  let i = 0;
  return () => answers[Math.min(i++, answers.length - 1)]();
}

describe('retry policy', () => {
  it('backs off with full jitter, capped', () => {
    const err = new ServerError('x', { statusCode: 502 });
    for (let attempt = 0; attempt < 8; attempt++) {
      const w = backoffDelay(err, attempt, 500, 4000);
      expect(w).toBeGreaterThanOrEqual(0);
      expect(w).toBeLessThanOrEqual(Math.min(4000, 500 * 2 ** attempt));
    }
  });

  it('lets Retry-After win, capped at 30 s', () => {
    expect(backoffDelay(new ServerError('x', {}, 7), 0)).toBe(7000);
    expect(backoffDelay(new ServerError('x', {}, 600), 0)).toBe(30000);
  });

  it('reads and honours Retry-After on a 503', async () => {
    const waits = instantTimers();
    server.use(
      http.get(STATUS, sequence(
        () => new HttpResponse(null, { status: 503, headers: { 'Retry-After': '2' } }),
        () => HttpResponse.json(OK)
      ))
    );
    await new ActorHub({ apiKey: 'k' }).keyStatus();
    expect(waits).toContain(2000);
  });

  it('reads Retry-After given as an HTTP date', async () => {
    const at = new Date(Date.now() + 5000).toUTCString();
    server.use(http.get(STATUS, () => new HttpResponse(null, { status: 503, headers: { 'Retry-After': at } })));
    const err = await new ActorHub({ apiKey: 'k', maxRetries: 1 }).keyStatus().catch((e) => e);
    expect(err).toBeInstanceOf(ServerError);
    expect(err.retryAfter).toBeGreaterThanOrEqual(3);
    expect(err.retryAfter).toBeLessThanOrEqual(6);
  });

  it('makes exactly one attempt when maxRetries is 1', async () => {
    let calls = 0;
    server.use(http.get(STATUS, () => { calls++; return new HttpResponse(null, { status: 502 }); }));
    await expect(new ActorHub({ apiKey: 'k', maxRetries: 1 }).keyStatus()).rejects.toBeInstanceOf(ServerError);
    expect(calls).toBe(1);
  });

  it('retries a network failure on a safe call, within the configured delay', async () => {
    const waits = instantTimers();
    let calls = 0;
    server.use(
      http.get(STATUS, () => {
        calls++;
        return calls === 1 ? HttpResponse.error() : HttpResponse.json(OK);
      })
    );
    await new ActorHub({ apiKey: 'k', retryBaseDelay: 100, retryMaxDelay: 100 }).keyStatus();
    expect(calls).toBe(2);
    expect(waits.some((w) => w <= 100)).toBe(true);
  });
});

describe('errors', () => {
  it('maps an HTML 502 by status and keeps the request id', async () => {
    server.use(
      http.get(STATUS, () =>
        new HttpResponse('<html>Bad gateway</html>', { status: 502, headers: { 'X-Request-ID': 'req-9' } })
      )
    );
    const err = await new ActorHub({ apiKey: 'k', maxRetries: 1 }).keyStatus().catch((e) => e);
    expect(err).toBeInstanceOf(ServerError);
    expect(err.statusCode).toBe(502);
    expect(err.requestId).toBe('req-9');
  });

  it('raises InvalidResponseError on a cut-off JSON body', async () => {
    server.use(http.get(STATUS, () => new HttpResponse('{"tier": "fr', { status: 200 })));
    await expect(new ActorHub({ apiKey: 'k' }).keyStatus()).rejects.toBeInstanceOf(InvalidResponseError);
  });

  it('gives fieldErrors from a FastAPI 422', async () => {
    server.use(
      http.get(STATUS, () =>
        HttpResponse.json({ detail: [{ loc: ['body', 'image_url'], msg: 'field required' }] }, { status: 422 })
      )
    );
    const err = await new ActorHub({ apiKey: 'k' }).keyStatus().catch((e) => e);
    expect(err).toBeInstanceOf(ValidationError);
    expect(err.fieldErrors).toEqual({ image_url: 'field required' });
  });

  it('gives fieldErrors from the mapping shape', async () => {
    server.use(
      http.get(STATUS, () =>
        HttpResponse.json(
          { error: { code: 'invalid', message: 'bad', details: { name: ['too long'] } } },
          { status: 422 }
        )
      )
    );
    const err = await new ActorHub({ apiKey: 'k' }).keyStatus().catch((e) => e);
    expect(err.code).toBe('invalid');
    expect(err.fieldErrors).toEqual({ name: 'too long' });
  });
});
