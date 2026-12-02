/**
 * 0.7.7: shop links. The platform reads and manages its users' shop links;
 * a store reports an order with its sales key.
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { ActorHub, reportShopLinkSale, WebhookEvents, PLATFORM_KIT_EVENTS } from '../src';

const API = 'https://api.actorhub.ai/api/v1';
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());
afterEach(() => server.resetHandlers());

const client = () => new ActorHub({ apiKey: 'k', maxRetries: 0 });
const LINK = {
  id: 'p-1', license_id: 'l-1', identity_id: 'i-1', state: 'live', product_title: 'Boots',
  product_url: 'https://shop.example.com/p', brand: 'Dani', code: 'AB12CD34',
  tracked_url: 'https://api.actorhub.ai/api/v1/promo/r/AB12CD34', commission_pct: 12, platform_pct: 2,
  clicks: 40, sales: 3, sales_waiting_for_budget: 0, sales_usd: 300, commission_paid_usd: 36,
  budget_usd: 200, budget_spent_usd: 42, budget_remaining_usd: 158, refund_due_usd: 0,
  approved_at: '2026-12-02T10:00:00+00:00', ended_at: null,
};

describe('shop links (0.7.7)', () => {
  it('lists a user\'s shop links', async () => {
    let url = '';
    server.use(http.get(`${API}/agent/shop-links`, ({ request }) => {
      url = request.url;
      return HttpResponse.json({ shop_links: [LINK] });
    }));
    const { shopLinks } = await client().shopLinks.list({ endUserRef: 'u-42' });
    expect(url).toContain('end_user_ref=u-42');
    expect(shopLinks[0].trackedUrl).toBe(LINK.tracked_url);
    expect(shopLinks[0].budgetRemainingUsd).toBe(158);
  });

  it('funds a budget and ends a link', async () => {
    let body: any;
    server.use(
      http.post(`${API}/agent/shop-links/p-1/budget`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ checkout_url: 'https://pay.example/x', amount_usd: 200, amount_ils: 740 });
      }),
      http.post(`${API}/agent/shop-links/p-1/end`, () => HttpResponse.json({ ...LINK, state: 'ended' })),
    );
    const checkout = await client().shopLinks.fundBudget('p-1', 200);
    expect(body).toEqual({ amount_usd: 200 });
    expect(checkout.checkoutUrl).toBe('https://pay.example/x');
    expect((await client().shopLinks.end('p-1')).state).toBe('ended');
  });

  it('creates a sales key and sets a Shopify secret', async () => {
    server.use(
      http.post(`${API}/agent/shop-links/sales-keys`, () => HttpResponse.json({ id: 'k-1', key: 'ahsk_x', hint: 'abcd' }, { status: 201 })),
      http.put(`${API}/agent/shop-links/sales-keys/k-1/shopify`, () =>
        HttpResponse.json({ id: 'k-1', shopify: true, webhook_url: 'https://api.actorhub.ai/api/v1/shop-links/sales/shopify?key_id=k-1', topic: 'orders/paid' })),
    );
    const key = await client().shopLinks.salesKeys.create();
    expect(key.key).toBe('ahsk_x');
    const setup = await client().shopLinks.salesKeys.setShopifySecret('k-1', 'shpss_secret');
    expect(setup.webhookUrl).toContain('key_id=k-1');
  });

  it('a store reports an order with its sales key, not an API key', async () => {
    let headers: Headers | undefined;
    let body: any;
    server.use(http.post(`${API}/shop-links/sales`, async ({ request }) => {
      headers = request.headers;
      body = await request.json();
      return HttpResponse.json({ conversion_id: 'c-1', status: 'paid' });
    }));
    const out = await reportShopLinkSale({ salesKey: 'ahsk_x', code: 'AB12CD34', amount: 100, orderRef: '1001' });
    expect(headers?.get('X-ActorHub-Sales-Key')).toBe('ahsk_x');
    expect(headers?.get('X-API-Key')).toBeNull();
    expect(body).toEqual({ code: 'AB12CD34', amount: 100, currency: 'USD', order_ref: '1001' });
    expect(out).toEqual({ conversionId: 'c-1', status: 'paid', duplicate: undefined });
  });

  it('a refused sale throws with the reason', async () => {
    server.use(http.post(`${API}/shop-links/sales`, () => HttpResponse.json({ detail: 'No shop link of yours has this code.' }, { status: 404 })));
    await expect(reportShopLinkSale({ salesKey: 'ahsk_x', code: 'NOPE', amount: 1, orderRef: '1' })).rejects.toThrow(/No shop link/);
  });

  it('names the shop link events', () => {
    expect(WebhookEvents.SALE_ATTRIBUTED).toBe('sale.attributed');
    expect(PLATFORM_KIT_EVENTS).toEqual(expect.arrayContaining(['promotion.approved', 'promotion.declined', 'sale.attributed', 'promotion.budget_low']));
  });
});
