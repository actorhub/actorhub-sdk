/**
 * Tests for what 0.7.0 added: several uses in one licence.
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { ActorHub, ValidationError } from '../src';

const API = 'https://api.actorhub.ai/api/v1';
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());
afterEach(() => server.resetHandlers());

const client = () => new ActorHub({ apiKey: 'test-key', maxRetries: 3 });

const multi = {
  license_id: 'l-9',
  status: 'active',
  identity: { id: 'i-1', name: 'Dana' },
  scope: {
    usage_type: 'tv',
    usage_types: ['tv', 'social'],
    usages: [
      { usage_type: 'tv', price_usd: '500.00' },
      { usage_type: 'social', price_usd: '200.00' },
    ],
    territory: ['WW'],
    duration_days: 30,
    exclusivity: false,
  },
  price_usd: 700,
  wallet_balance_usd: 300,
  valid_until: '2026-12-29T00:00:00+00:00',
};

describe('several uses in one licence', () => {
  it('sends the list in snake case and reads each use with its price', async () => {
    let body: any;
    let key: string | null = null;
    server.use(
      http.post(`${API}/agent/license`, async ({ request }) => {
        body = await request.json();
        key = request.headers.get('Idempotency-Key');
        return HttpResponse.json(multi, { status: 201 });
      })
    );
    const lic = await client().license({
      identityId: 'i-1',
      licenseType: 'single_use',
      usageTypes: ['tv', 'social'],
      durationDays: 30,
      brandDomain: 'example.com',
    });
    expect(body.usage_types).toEqual(['tv', 'social']);
    expect(body.usage_type).toBeUndefined();
    expect(body.brand_domain).toBe('example.com');
    expect(key).toBeTruthy();
    expect(lic.priceUsd).toBe(700);
    expect(lic.scope.usageTypes).toEqual(['tv', 'social']);
    expect(lic.scope.usages).toEqual([
      { usageType: 'tv', priceUsd: '500.00' },
      { usageType: 'social', priceUsd: '200.00' },
    ]);
    const sum = (lic.scope.usages || []).reduce((n, u) => n + Number(u.priceUsd), 0);
    expect(sum).toBe(lic.priceUsd);
  });

  it('sends one use exactly as before', async () => {
    let body: any;
    server.use(
      http.post(`${API}/agent/license`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(multi, { status: 201 });
      })
    );
    await client().license({ identityId: 'i-1', licenseType: 'single_use', usageType: 'tv', durationDays: 30 });
    expect(body).toEqual({ identity_id: 'i-1', license_type: 'single_use', usage_type: 'tv', duration_days: 30 });
  });

  it('refuses a call with neither a use nor a list before any request', async () => {
    await expect(client().license({ identityId: 'i-1', licenseType: 'single_use' })).rejects.toBeInstanceOf(
      ValidationError
    );
    await expect(
      client().license({ identityId: 'i-1', licenseType: 'single_use', usageTypes: [] })
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('opens a negotiation for several uses', async () => {
    let body: any;
    server.use(
      http.post(`${API}/agent/negotiations`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(
          {
            negotiation_id: 'n-1',
            status: 'COUNTERED',
            identity: { id: 'i-1', name: 'Dana' },
            standing_offer: {
              by: 'SELLER',
              price_usd: 700,
              terms: { usage_type: 'tv', usage_types: ['tv', 'social'] },
            },
            next_step: 'accept_or_counter',
            thread: [],
          },
          { status: 201 }
        );
      })
    );
    await client().negotiations.open({
      identityId: 'i-1',
      priceUsd: 100,
      usageTypes: ['tv', 'social'],
      brandDomain: 'example.com',
    });
    expect(body.usage_types).toEqual(['tv', 'social']);
    expect(body.brand_domain).toBe('example.com');
    expect(body.price_usd).toBe(100);
  });
});
