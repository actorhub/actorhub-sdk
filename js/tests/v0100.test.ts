/**
 * 0.10.0: the account's delivery log across subscriptions, negotiations a
 * page at a time, and the wallet top-up amount in the body.
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { ActorHub, PaymentRequiredError, ValidationError } from '../src';

const API = 'https://api.actorhub.ai/api/v1';
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());
afterEach(() => server.resetHandlers());

const client = () => new ActorHub({ apiKey: 'k', maxRetries: 0 });

describe('webhooks.allDeliveries (0.10.0)', () => {
  it('reads GET /webhooks/deliveries with its filters in snake_case', async () => {
    let query: URLSearchParams | undefined;
    server.use(
      http.get(`${API}/webhooks/deliveries`, ({ request }) => {
        query = new URL(request.url).searchParams;
        return HttpResponse.json({
          items: [
            {
              delivery_id: 'd-1',
              event_id: 'evt_1',
              event_type: 'license.created',
              subscription_id: 'w-1',
              attempt: 2,
              status: 'failed',
              http_status: 500,
              response_body_snippet: 'oops',
              latency_ms: 120,
              error: 'HTTP 500',
              created_at: '2026-12-06T10:00:00Z',
              next_retry_at: null,
              test: false,
            },
          ],
          limit: 10,
        });
      })
    );
    const log = await client().webhooks.allDeliveries({
      limit: 10,
      status: 'failed',
      eventId: 'evt_1',
      subscriptionId: 'w-1',
    });
    expect(Object.fromEntries(query!)).toEqual({
      limit: '10',
      status: 'failed',
      event_id: 'evt_1',
      subscription_id: 'w-1',
    });
    expect(log.limit).toBe(10);
    expect(log.items[0]).toMatchObject({
      deliveryId: 'd-1',
      subscriptionId: 'w-1',
      httpStatus: 500,
      responseBodySnippet: 'oops',
      latencyMs: 120,
      test: false,
    });
  });

  it('sends no query at all without options', async () => {
    let search = 'unset';
    server.use(
      http.get(`${API}/webhooks/deliveries`, ({ request }) => {
        search = new URL(request.url).search;
        return HttpResponse.json({ items: [], limit: 50 });
      })
    );
    expect((await client().webhooks.allDeliveries()).items).toEqual([]);
    expect(search).toBe('');
  });
});

describe('negotiations.list pages (0.10.0)', () => {
  it('passes limit and cursor, and returns nextCursor', async () => {
    const seen: Array<Record<string, string>> = [];
    server.use(
      http.get(`${API}/agent/negotiations`, ({ request }) => {
        const q = Object.fromEntries(new URL(request.url).searchParams);
        seen.push(q);
        const row = (id: string) => ({
          negotiation_id: id,
          identity_id: 'i-1',
          status: 'OPEN',
          standing_price_usd: null,
          license_id: null,
          created_at: null,
        });
        return q.cursor
          ? HttpResponse.json({ negotiations: [row('n-3')], next_cursor: null })
          : HttpResponse.json({ negotiations: [row('n-1'), row('n-2')], next_cursor: 'c-1' });
      })
    );
    const ids: string[] = [];
    let cursor: string | null = null;
    do {
      const page = await client().negotiations.list({ limit: 2, cursor });
      ids.push(...page.negotiations.map((n) => n.negotiationId));
      cursor = page.nextCursor;
    } while (cursor);
    expect(ids).toEqual(['n-1', 'n-2', 'n-3']);
    expect(seen).toEqual([{ limit: '2' }, { limit: '2', cursor: 'c-1' }]);
  });

  it('still works with no options', async () => {
    let search = 'unset';
    server.use(
      http.get(`${API}/agent/negotiations`, ({ request }) => {
        search = new URL(request.url).search;
        return HttpResponse.json({ negotiations: [], next_cursor: null });
      })
    );
    expect((await client().negotiations.list()).nextCursor).toBeNull();
    expect(search).toBe('');
  });

  it('maps the 402 insufficient_credits of accept to PaymentRequiredError with its code', async () => {
    server.use(
      http.post(`${API}/agent/negotiations/n-1/accept`, () =>
        HttpResponse.json(
          {
            success: false,
            error: {
              code: 'insufficient_credits',
              message: 'Top up the platform wallet, then accept again.',
              details: { required_usd: 400, balance_usd: 10 },
            },
          },
          { status: 402 }
        )
      )
    );
    const err = await client().negotiations.accept('n-1').catch((e) => e);
    expect(err).toBeInstanceOf(PaymentRequiredError);
    expect(err.code).toBe('insufficient_credits');
  });
});

describe('topUpWallet (0.10.0)', () => {
  it('sends amount_usd in the JSON body, not the query', async () => {
    let body: unknown;
    let search = 'unset';
    server.use(
      http.post(`${API}/agent/wallet/topup`, async ({ request }) => {
        body = await request.json();
        search = new URL(request.url).search;
        return HttpResponse.json(
          { checkout_url: 'https://pay.example/x', amount_usd: 100, amount_ils: 370, sale_id: 's-1' },
          { status: 201 }
        );
      })
    );
    const res = await client().topUpWallet(100);
    expect(body).toEqual({ amount_usd: 100 });
    expect(search).toBe('');
    expect(res.checkoutUrl).toBe('https://pay.example/x');
  });

  it('refuses a non-positive amount before any call', async () => {
    await expect(client().topUpWallet(0)).rejects.toBeInstanceOf(ValidationError);
  });
});
