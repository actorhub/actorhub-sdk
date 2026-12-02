/**
 * 0.8.0: what integrating from the repository alone turned up. Flat error
 * bodies keep their code, 409 has a class, a refused sale carries its code,
 * a test event can be of a chosen type, and a licence says when it is a test.
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  ActorHub,
  ActorHubError,
  ConflictError,
  PermissionDeniedError,
  RateLimitError,
  reportShopLinkSale,
  type IdentityLifecycleData,
  type PaymentCompletedData,
  type WebhookEvent,
} from '../src';

const API = 'https://api.actorhub.ai/api/v1';
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());
afterEach(() => server.resetHandlers());

const client = () => new ActorHub({ apiKey: 'k', maxRetries: 0 });
const caught = async (run: () => Promise<unknown>): Promise<ActorHubError> => {
  try {
    await run();
  } catch (e) {
    return e as ActorHubError;
  }
  throw new Error('expected a refusal');
};

describe('errors (0.8.0)', () => {
  it('keeps the code of a flat rate-limit body', async () => {
    server.use(http.get(`${API}/agent/licenses`, () =>
      HttpResponse.json({ error: 'rate_limit_exceeded', message: 'Slow down.', retry_after: 30 }, { status: 429 })));
    const err = await caught(() => client().licenses.list());
    expect(err).toBeInstanceOf(RateLimitError);
    expect(err.code).toBe('rate_limit_exceeded');
    expect(err.message).toBe('Slow down.');
  });

  it('keeps the code of a flat 403 body', async () => {
    server.use(http.get(`${API}/agent/licenses`, () =>
      HttpResponse.json({ error: 'csrf_validation_failed', message: 'No.' }, { status: 403 })));
    const err = await caught(() => client().licenses.list());
    expect(err).toBeInstanceOf(PermissionDeniedError);
    expect(err.code).toBe('csrf_validation_failed');
  });

  it('raises ConflictError on 409, with demo_mode as its code in test mode', async () => {
    server.use(http.post(`${API}/agent/revenue/payouts`, () =>
      HttpResponse.json({ success: false, error: { code: 'demo_mode', message: 'Demo mode.' } }, { status: 409 })));
    const err = await caught(() => client().revenue.requestPayout());
    expect(err).toBeInstanceOf(ConflictError);
    expect(err.statusCode).toBe(409);
    expect(err.code).toBe('demo_mode');
  });
});

describe('the client (0.8.0)', () => {
  it('takes process.env as it is, and says when the key is missing', () => {
    const fromEnv: string | undefined = undefined;
    expect(() => new ActorHub({ apiKey: fromEnv })).toThrowError(/apiKey is missing/);
  });
});

describe('shop link sales (0.8.0)', () => {
  it('a refused sale is an ActorHubError with the API code', async () => {
    server.use(http.post(`${API}/shop-links/sales`, () =>
      HttpResponse.json({ success: false, error: { code: 'unknown_code', message: 'No shop link of yours has this code.' } }, { status: 404 })));
    const err = await caught(() => reportShopLinkSale({ salesKey: 'ahsk_x', code: 'NOPE', amount: 10, orderRef: '1' }));
    expect(err).toBeInstanceOf(ActorHubError);
    expect(err.code).toBe('unknown_code');
    expect(err.statusCode).toBe(404);
  });

  it('a test key gets a test key back, and a test sale says so', async () => {
    server.use(
      http.post(`${API}/agent/shop-links/sales-keys`, () =>
        HttpResponse.json({ id: 'k-1', key: 'ahsk_test_abc', hint: '_abc', test: true, sample_code: 'TESTLINK' }, { status: 201 })),
      http.post(`${API}/shop-links/sales`, () =>
        HttpResponse.json({ conversion_id: 'c-1', status: 'paid', test: true })),
    );
    const key = await client().shopLinks.salesKeys.create();
    expect(key.test).toBe(true);
    expect(key.sampleCode).toBe('TESTLINK');
    const sale = await reportShopLinkSale({ salesKey: key.key, code: key.sampleCode!, amount: 80, orderRef: '1001' });
    expect(sale).toEqual({ conversionId: 'c-1', status: 'paid', duplicate: undefined, test: true });
  });
});

describe('webhooks and licences (0.8.0)', () => {
  it('sends a test event of a chosen type', async () => {
    let body: unknown;
    server.use(http.post(`${API}/webhooks/subscriptions/w-1/test`, async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ success: true, status_code: 200 });
    }));
    await client().webhooks.test('w-1', { eventType: 'payment.completed' });
    expect(body).toEqual({ event_type: 'payment.completed' });
  });

  it('a licence of a demo checkout reads as a test', async () => {
    server.use(http.get(`${API}/agent/licenses/l-1`, () =>
      HttpResponse.json({ id: 'l-1', status: 'test', test: true, territory: [], end_user_ref: 'u-42' })));
    const licence = await client().licenses.get('l-1');
    expect(licence.test).toBe(true);
    expect(licence.status).toBe('test');
  });

  it('types the payloads a platform acts on', () => {
    const paid: WebhookEvent<PaymentCompletedData> = {
      id: 'evt_1', type: 'payment.completed', timestamp: '2026-12-02T10:00:00Z', identity_id: null, license_id: 'l-1', test: true,
      data: {
        license_id: 'l-1', identity_id: 'i-1', end_user_ref: 'u-42', licensed_for: 'Spring launch', brand_domain: null,
        usage_types: ['social'], usages: [{ usage_type: 'social', price_usd: '240.00' }], price_usd: 240, currency: 'USD', status: 'COMPLETED',
      },
    };
    const joined: WebhookEvent<IdentityLifecycleData> = {
      id: 'evt_2', type: 'identity.verified', timestamp: '2026-12-02T10:00:00Z', identity_id: 'i-9', license_id: null,
      data: { tenant_id: null, status: 'VERIFIED', verification_method: 'live_selfie', end_user_ref: 'u-42' },
    };
    expect(paid.data.end_user_ref).toBe(joined.data.end_user_ref);
  });
});
