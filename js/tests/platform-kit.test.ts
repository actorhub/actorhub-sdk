/**
 * Tests for what 0.6.0 added: the Platform Kit partner-server routes and the
 * webhook helpers.
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { createHmac } from 'crypto';
import {
  ActorHub,
  NotFoundError,
  ServerError,
  ValidationError,
  verifyWebhook,
  WebhookEvents,
  WebhookVerificationError,
  PLATFORM_KIT_EVENTS,
  CLIENT_SCREENS,
  ADMIN_SCREENS,
  SDK_VERSION,
} from '../src';

const API = 'https://api.actorhub.ai/api/v1';
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());
afterEach(() => server.resetHandlers());

const client = () => new ActorHub({ apiKey: 'test-key', maxRetries: 3 });

const licence = {
  id: 'l-1',
  identity: { id: 'i-1', name: 'Dana', photo: null },
  usage_type: 'social',
  territory: ['worldwide'],
  valid_from: null,
  valid_until: null,
  price_usd: 120,
  status: 'active',
  end_user_ref: 'u-42',
  certificate_url: 'https://api.actorhub.ai/api/v1/marketplace/licenses/l-1/pdf',
  verify_url: 'https://actorhub.ai/verify/l-1',
  created_at: null,
};

describe('version', () => {
  it("is the package's", async () => {
    const { readFileSync } = await import('node:fs');
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string };
    expect(SDK_VERSION).toBe(pkg.version);
  });
});

describe('embed', () => {
  it('createSession sends snake_case and returns the url', async () => {
    let body: unknown;
    server.use(
      http.post(`${API}/agent/embed/sessions`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ url: 'https://actorhub.ai/embed/platform/p1#t=abc', expires_at: 1767225600 });
      })
    );
    const s = await client().embed.createSession({
      role: 'client',
      endUser: { ref: 'u-42', name: 'Noa' },
      screens: ['marketplace', 'checkout'],
      locale: 'en',
      ttlMinutes: 30,
    });
    expect(s.url).toContain('#t=abc');
    expect(s.expiresAt).toBe(1767225600);
    expect(body).toEqual({
      role: 'client',
      end_user: { ref: 'u-42', name: 'Noa' },
      screens: ['marketplace', 'checkout'],
      locale: 'en',
      ttl_minutes: 30,
    });
  });

  it('refuses a client session without endUser.ref before any request', async () => {
    await expect(client().embed.createSession({ role: 'client' })).rejects.toBeInstanceOf(ValidationError);
  });

  it('never retries createSession on 5xx', async () => {
    let calls = 0;
    server.use(
      http.post(`${API}/agent/embed/sessions`, () => {
        calls += 1;
        return HttpResponse.json({ detail: 'down' }, { status: 503 });
      })
    );
    await expect(client().embed.createSession({ role: 'admin' })).rejects.toBeInstanceOf(ServerError);
    expect(calls).toBe(1);
  });

  it('setTheme and fromSite send the right bodies', async () => {
    const bodies: unknown[] = [];
    server.use(
      http.put(`${API}/agent/embed/theme`, async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({ theme: { logo_url: null, colors: { primary: '#ff0055' } }, saved: true, source: 'given' });
      })
    );
    const r = await client().embed.setTheme({ colors: { primary: '#ff0055' }, logoUrl: 'https://x/logo.png' });
    expect(r.theme.colors?.primary).toBe('#ff0055');
    await client().embed.fromSite('https://example.com', true);
    expect(bodies).toEqual([
      { colors: { primary: '#ff0055' }, logo_url: 'https://x/logo.png' },
      { site_url: 'https://example.com', save: true },
    ]);
  });

  it('get/set origins', async () => {
    let body: unknown;
    server.use(
      http.get(`${API}/agent/embed/origins`, () => HttpResponse.json({ origins: [], public_id: 'p1' })),
      http.put(`${API}/agent/embed/origins`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ origins: ['https://app.example.com'], public_id: 'p1' });
      }),
      http.get(`${API}/agent/embed/theme`, () => HttpResponse.json({ theme: { mode: 'dark' }, saved: false }))
    );
    expect((await client().embed.getOrigins()).publicId).toBe('p1');
    expect((await client().embed.setOrigins(['https://app.example.com'])).origins).toHaveLength(1);
    expect(body).toEqual({ origins: ['https://app.example.com'] });
    expect((await client().embed.getTheme()).theme.mode).toBe('dark');
  });
});

describe('licenses', () => {
  it('list passes filters as snake_case query params', async () => {
    let url: URL | undefined;
    server.use(
      http.get(`${API}/agent/licenses`, ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json({ items: [licence], total: 1, limit: 10, offset: 0 });
      })
    );
    const page = await client().licenses.list({ endUserRef: 'u-42', status: 'active', limit: 10 });
    expect(page.items[0].endUserRef).toBe('u-42');
    expect(url?.searchParams.get('end_user_ref')).toBe('u-42');
    expect(url?.searchParams.get('status')).toBe('active');
    expect(url?.searchParams.has('identity_id')).toBe(false);
  });

  it('get and pdf', async () => {
    server.use(
      http.get(`${API}/agent/licenses/l-1`, () => HttpResponse.json(licence)),
      http.get(`${API}/agent/licenses/l-1/pdf`, () =>
        new HttpResponse(new TextEncoder().encode('%PDF-1.7'), { headers: { 'Content-Type': 'application/pdf' } })
      ),
      http.get(`${API}/agent/licenses/l-2/pdf`, () => HttpResponse.json({ detail: 'No such licence.' }, { status: 404 }))
    );
    expect((await client().licenses.get('l-1')).identity?.name).toBe('Dana');
    const pdf = await client().licenses.pdf('l-1');
    expect(pdf).toBeInstanceOf(Uint8Array);
    expect(new TextDecoder().decode(pdf)).toBe('%PDF-1.7');
    await expect(client().licenses.pdf('l-2')).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe('revenue', () => {
  it('get, csv and requestPayout', async () => {
    let payoutBody: unknown;
    server.use(
      http.get(`${API}/agent/revenue`, ({ request }) => {
        if (new URL(request.url).searchParams.get('format') === 'csv') {
          return new HttpResponse('date,license_id\n2026-11-01,l-1\n', { headers: { 'Content-Type': 'text/csv' } });
        }
        return HttpResponse.json({
          earned_usd: 80, paid_out_usd: 0, pending_payout_usd: 0, available_usd: 80,
          currency: 'USD', min_payout_usd: 50,
          rates: { referred_talent_pct: 3, referred_buyer_pct: 5, both_pct: 8 },
          monthly: [{ month: '2026-11', usd: 80, sales: 2, sales_usd: 1000 }],
          entries: [], payouts: [],
        });
      }),
      http.post(`${API}/agent/revenue/payouts`, async ({ request }) => {
        payoutBody = await request.json();
        return HttpResponse.json({ id: 'p-1', amount_usd: 60, status: 'pending', requested_at: null, completed_at: null, note: 'Nov' }, { status: 201 });
      })
    );
    const r = await client().revenue.get();
    expect(r.availableUsd).toBe(80);
    expect(r.rates.bothPct).toBe(8);
    expect(await client().revenue.csv()).toMatch(/^date,license_id/);
    const p = await client().revenue.requestPayout({ amountUsd: 60, note: 'Nov' });
    expect(p.amountUsd).toBe(60);
    expect(payoutBody).toEqual({ amount_usd: 60, note: 'Nov' });
  });
});

describe('licensePackage', () => {
  it('start, status, link', async () => {
    server.use(
      http.post(`${API}/agent/license/l-1/package`, () => HttpResponse.json({ status: 'building' }, { status: 202 })),
      http.get(`${API}/agent/license/l-1/package`, () => HttpResponse.json({ status: 'ready' })),
      http.post(`${API}/agent/license/l-1/package/link`, () =>
        HttpResponse.json({ url: 'https://files.example/x.zip', expires_in: 86400 })
      )
    );
    const c = client();
    expect((await c.licensePackage.start('l-1')).status).toBe('building');
    expect((await c.licensePackage.status('l-1')).status).toBe('ready');
    expect((await c.licensePackage.link('l-1')).expiresIn).toBe(86400);
  });
});

describe('webhook helpers', () => {
  const sign = (body: string, secret: string) =>
    'sha256=' + createHmac('sha256', secret).update(body).digest('hex');

  it('verifyWebhook returns the event for a genuine delivery', () => {
    const body = JSON.stringify({ id: 'e1', type: 'payment.completed', data: { end_user_ref: 'u-42' } });
    const event = verifyWebhook<{ end_user_ref: string }>(
      body,
      { 'x-actorhub-signature': sign(body, 's3cret'), 'x-actorhub-timestamp': new Date().toISOString() },
      's3cret'
    );
    expect(event.type).toBe(WebhookEvents.PAYMENT_COMPLETED);
    expect(event.data.end_user_ref).toBe('u-42');
  });

  it('accepts a Fetch Headers object', () => {
    const body = '{"type":"license.created"}';
    const headers = new Headers({ 'X-ActorHub-Signature': sign(body, 's') });
    expect(verifyWebhook(body, headers, 's').type).toBe('license.created');
  });

  it('throws on a wrong secret, a tampered body or no signature', () => {
    const body = '{"type":"license.created"}';
    const headers = { 'X-ActorHub-Signature': sign(body, 's3cret') };
    expect(() => verifyWebhook(body, headers, 'other')).toThrow(WebhookVerificationError);
    expect(() => verifyWebhook('{"type":"x"}', headers, 's3cret')).toThrow(WebhookVerificationError);
    expect(() => verifyWebhook(body, {}, 's3cret')).toThrow(WebhookVerificationError);
  });

  it('lists the Platform Kit events and screens', () => {
    expect(new Set(PLATFORM_KIT_EVENTS).size).toBe(23);
    expect(PLATFORM_KIT_EVENTS).toContain('identity.verified');
    expect(PLATFORM_KIT_EVENTS).toContain('payout.requested');
    expect(CLIENT_SCREENS).toHaveLength(10);
    expect(CLIENT_SCREENS).toContain('agency_signup');
    expect(ADMIN_SCREENS).toContain('branding');
  });
});
