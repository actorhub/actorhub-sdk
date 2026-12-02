/**
 * The store's side of a shop link (0.7.7): report one order with the sales
 * key of the buyer the store belongs to. It needs no API key, so a store's
 * own backend can call it. A Shopify store can send its orders/paid webhook
 * instead (shopLinks.salesKeys.setShopifySecret).
 */

import { ActorHubError } from './errors';
import type { ShopLinkSale, ShopLinkSaleResult } from './types';

const DEFAULT_BASE_URL = 'https://api.actorhub.ai';

export interface ReportShopLinkSaleOptions extends ShopLinkSale {
  /** The key from shopLinks.salesKeys.create, starting with `ahsk_`. */
  salesKey: string;
  baseUrl?: string;
}

/**
 * Report one order. The code is the shop link's code: the `ah_ref` parameter
 * on the page the shopper landed on, or the coupon they used. An order counts
 * once, by `orderRef`. A refusal throws ActorHubError with the API's `code`
 * (bad_key, unknown_code, not_live, invalid) and message.
 */
export async function reportShopLinkSale(options: ReportShopLinkSaleOptions): Promise<ShopLinkSaleResult> {
  const base = (options.baseUrl || DEFAULT_BASE_URL).replace(/\/$/, '');
  const response = await fetch(`${base}/api/v1/shop-links/sales`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-ActorHub-Sales-Key': options.salesKey },
    body: JSON.stringify({
      code: options.code,
      amount: options.amount,
      currency: options.currency || 'USD',
      order_ref: options.orderRef,
    }),
  });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const { code, message } = refusal(data);
    throw new ActorHubError(message || `ACTORHUB refused the sale (HTTP ${response.status})`, {
      statusCode: response.status,
      responseData: data,
      code,
      requestId: response.headers.get('X-Request-ID') || undefined,
    });
  }
  return {
    conversionId: String(data.conversion_id ?? ''),
    status: String(data.status ?? ''),
    duplicate: data.duplicate === true ? true : undefined,
    ...(data.test === true ? { test: true } : {}),
  };
}

function refusal(data: Record<string, unknown>): { code?: string; message?: string } {
  const body = (data.error && typeof data.error === 'object' ? data.error : data.detail) as
    | Record<string, unknown>
    | string
    | undefined;
  if (typeof body === 'string') return { message: body };
  if (!body || typeof body !== 'object') return {};
  return {
    code: typeof body.code === 'string' ? body.code : undefined,
    message: typeof body.message === 'string' ? body.message : undefined,
  };
}
