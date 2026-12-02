/**
 * Check that a webhook really came from ACTORHUB.
 *
 * Every delivery carries two signatures:
 *
 * - `X-ActorHub-Signature-V2: t=<unix seconds>,v1=<hex>`, where v1 is the
 *   HMAC-SHA256 of `"<t>.<raw body>"` under the subscription's secret. The
 *   time is signed, so a captured delivery cannot be replayed later. Verify
 *   this one, with `verifyWebhookV2` or `constructWebhookEventV2`.
 * - `X-ActorHub-Signature: sha256=<hex>`, the HMAC-SHA256 of the raw body
 *   only (legacy header, can be replayed). `verifyWebhookSignature` and
 *   `verifyWebhook` check this one and are kept for existing receivers.
 *
 * Verify the raw bytes you received: parsing and re-serializing the JSON
 * changes them and the signature no longer matches.
 */

import { createHmac, timingSafeEqual } from 'crypto';
import type { WebhookEventType } from './types';

export const WEBHOOK_SIGNATURE_HEADER = 'X-ActorHub-Signature';
/** `t=<unix seconds>,v1=<hex>`: signs the delivery time with the body. */
export const WEBHOOK_SIGNATURE_V2_HEADER = 'X-ActorHub-Signature-V2';
/** The event id, the same on every retry of an event. Dedupe on it. */
export const WEBHOOK_EVENT_ID_HEADER = 'X-ActorHub-Event-Id';
/** Default tolerance of `verifyWebhookV2`, in seconds. */
export const WEBHOOK_V2_TOLERANCE_SECONDS = 300;
export const WEBHOOK_TIMESTAMP_HEADER = 'X-ActorHub-Timestamp';
export const WEBHOOK_EVENT_TYPE_HEADER = 'X-ActorHub-Event-Type';
export const WEBHOOK_DELIVERY_ID_HEADER = 'X-ActorHub-Delivery-ID';

export interface VerifyWebhookOptions {
  /**
   * Value of `X-ActorHub-Timestamp`. When given, a delivery older than
   * `maxAgeSeconds` is refused. The timestamp is not part of the signature,
   * so this is a freshness check, not proof.
   */
  timestamp?: string;
  /** Default 300. */
  maxAgeSeconds?: number;
}

/**
 * True when `signatureHeader` is the HMAC-SHA256 of `rawBody` under `secret`.
 * Compares in constant time. Never throws for a wrong signature.
 *
 * @deprecated Checks the legacy `X-ActorHub-Signature` header, which can be
 * replayed (the time is not signed). Use {@link verifyWebhookV2}.
 */
export function verifyWebhookSignature(
  rawBody: string | Uint8Array,
  signatureHeader: string | null | undefined,
  secret: string,
  options: VerifyWebhookOptions = {}
): boolean {
  if (!signatureHeader || !secret) return false;

  const given = signatureHeader.startsWith('sha256=') ? signatureHeader.slice(7) : signatureHeader;
  if (!/^[0-9a-fA-F]{64}$/.test(given)) return false;

  const expected = createHmac('sha256', secret).update(rawBody).digest();
  const actual = Buffer.from(given, 'hex');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return false;

  if (options.timestamp) {
    const sent = Date.parse(options.timestamp);
    if (Number.isNaN(sent)) return false;
    const maxAge = (options.maxAgeSeconds ?? 300) * 1000;
    if (Math.abs(Date.now() - sent) > maxAge) return false;
  }
  return true;
}

/** Event names a webhook subscription can ask for. */
export const WebhookEvents = {
  LICENSE_CREATED: 'license.created',
  LICENSE_REQUESTED: 'license.requested',
  LICENSE_APPROVED: 'license.approved',
  LICENSE_DECLINED: 'license.declined',
  PAYMENT_COMPLETED: 'payment.completed',
  PAYMENT_FAILED: 'payment.failed',
  NEGOTIATION_CREATED: 'negotiation.created',
  NEGOTIATION_OFFER: 'negotiation.offer',
  NEGOTIATION_ACCEPTED: 'negotiation.accepted',
  NEGOTIATION_DECLINED: 'negotiation.declined',
  CREATION_COMPLETED: 'creation.completed',
  CREATION_FAILED: 'creation.failed',
  WALLET_LOW_BALANCE: 'wallet.low_balance',
  WALLET_TOPPED_UP: 'wallet.topped_up',
  PAYOUT_REQUESTED: 'payout.requested',
  CONSENT_REQUEST_CREATED: 'consent_request.created',
  /**
   * A new version of this SDK. Sent to every subscription of your account,
   * listed or not; `data` is `SdkReleasedData`.
   */
  SDK_RELEASED: 'sdk.released',
  /** The talent approved a shop link. `data.tracked_url` is the link she shares. */
  PROMOTION_APPROVED: 'promotion.approved',
  /** The talent declined a shop link. */
  PROMOTION_DECLINED: 'promotion.declined',
  /** A sale was attributed to a shop link. `data` is `SaleAttributedData`. */
  SALE_ATTRIBUTED: 'sale.attributed',
  /** A shop link's budget fell under 20%. */
  PROMOTION_BUDGET_LOW: 'promotion.budget_low',
  /** A person's identity was registered. `data` is `IdentityLifecycleData`. */
  IDENTITY_CREATED: 'identity.created',
  /** They passed the live check and are listed. `data` is `IdentityLifecycleData`. */
  IDENTITY_VERIFIED: 'identity.verified',
  /** @deprecated Accepted in a subscription, but ACTORHUB does not send this event today. */
  IDENTITY_REJECTED: 'identity.rejected',
  /** A person removed their identity. `data`: `reason`, `deletion_final`, `data_retention_days`. */
  IDENTITY_DELETED: 'identity_deleted',
  CONSENT_REVOKED: 'consent_revoked',
  CONSENT_UPDATED: 'consent_updated',
  /** @deprecated Accepted in a subscription, but ACTORHUB does not send this event today. */
  LICENSE_EXPIRED: 'license_expired',
  /** @deprecated Accepted in a subscription, but ACTORHUB does not send this event today. */
  LICENSE_RENEWED: 'license_renewed',
} as const satisfies Record<string, WebhookEventType>;

/**
 * The events a Platform Kit integration usually subscribes to. Each one
 * carries `end_user_ref` in `data` when the action was one of your users'.
 */
export const PLATFORM_KIT_EVENTS: WebhookEventType[] = [
  WebhookEvents.LICENSE_CREATED,
  WebhookEvents.LICENSE_REQUESTED,
  WebhookEvents.LICENSE_APPROVED,
  WebhookEvents.LICENSE_DECLINED,
  WebhookEvents.PAYMENT_COMPLETED,
  WebhookEvents.PAYMENT_FAILED,
  WebhookEvents.NEGOTIATION_CREATED,
  WebhookEvents.NEGOTIATION_OFFER,
  WebhookEvents.NEGOTIATION_ACCEPTED,
  WebhookEvents.NEGOTIATION_DECLINED,
  WebhookEvents.CREATION_COMPLETED,
  WebhookEvents.CREATION_FAILED,
  WebhookEvents.WALLET_LOW_BALANCE,
  WebhookEvents.WALLET_TOPPED_UP,
  WebhookEvents.PAYOUT_REQUESTED,
  WebhookEvents.CONSENT_REQUEST_CREATED,
  WebhookEvents.SDK_RELEASED,
  WebhookEvents.PROMOTION_APPROVED,
  WebhookEvents.PROMOTION_DECLINED,
  WebhookEvents.SALE_ATTRIBUTED,
  WebhookEvents.PROMOTION_BUDGET_LOW,
  // One of your users became talent: `data.end_user_ref` says which.
  WebhookEvents.IDENTITY_CREATED,
  WebhookEvents.IDENTITY_VERIFIED,
];

/** A delivery's body, as sent. Keys stay snake_case. */
export interface WebhookEvent<D = Record<string, unknown>> {
  id: string;
  type: WebhookEventType;
  timestamp: string;
  identity_id: string | null;
  license_id: string | null;
  data: D;
  /** true on a delivery to a test subscription (a sample event, or a demo's). */
  test?: boolean;
}

/** The delivery is not a genuine ACTORHUB webhook. */
export class WebhookVerificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WebhookVerificationError';
  }
}

type HeaderBag =
  | Record<string, string | string[] | undefined>
  | { get(name: string): string | null };

function readHeader(headers: HeaderBag, name: string): string | undefined {
  if (typeof (headers as { get?: unknown }).get === 'function') {
    return (headers as { get(name: string): string | null }).get(name) ?? undefined;
  }
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers as Record<string, string | string[] | undefined>)) {
    if (k.toLowerCase() === lower) return Array.isArray(v) ? v[0] : v;
  }
  return undefined;
}

/**
 * Check a delivery's legacy signature and freshness and return the parsed
 * event. Throws WebhookVerificationError when it is not genuine.
 *
 * @deprecated Checks the legacy `X-ActorHub-Signature` header, which can be
 * replayed (the time is not signed). Use {@link constructWebhookEventV2}.
 * Pass the raw body
 * (not re-serialized JSON) and the request headers (a plain object, as in
 * Express or Node, or a Fetch `Headers`).
 *
 * @example
 * ```typescript
 * app.post('/hooks/actorhub', express.raw({ type: '*\/*' }), (req, res) => {
 *   const event = verifyWebhook(req.body, req.headers, webhookSecret);
 *   res.sendStatus(200);
 * });
 * ```
 */
export function verifyWebhook<D = Record<string, unknown>>(
  rawBody: string | Uint8Array,
  headers: HeaderBag,
  secret: string,
  options: { maxAgeSeconds?: number } = {}
): WebhookEvent<D> {
  const ok = verifyWebhookSignature(rawBody, readHeader(headers, WEBHOOK_SIGNATURE_HEADER), secret, {
    timestamp: readHeader(headers, WEBHOOK_TIMESTAMP_HEADER),
    maxAgeSeconds: options.maxAgeSeconds,
  });
  if (!ok) throw new WebhookVerificationError('Invalid ACTORHUB webhook signature or timestamp.');
  return parseEvent<D>(rawBody);
}

function parseEvent<D>(rawBody: string | Uint8Array): WebhookEvent<D> {
  const text = typeof rawBody === 'string' ? rawBody : Buffer.from(rawBody).toString('utf8');
  let event: unknown;
  try {
    event = JSON.parse(text);
  } catch {
    throw new WebhookVerificationError('The webhook body is not JSON.');
  }
  if (!event || typeof event !== 'object' || Array.isArray(event)) {
    throw new WebhookVerificationError('The webhook body is not an event object.');
  }
  return event as WebhookEvent<D>;
}


export interface VerifyWebhookV2Options {
  /** The current time in Unix seconds. Default: the system clock. Pass it in tests. */
  now?: number;
  /** How far `t` may be from `now`, in seconds. Default 300. */
  toleranceSeconds?: number;
}

/**
 * True when `header` (the `X-ActorHub-Signature-V2` value,
 * `t=<unix seconds>,v1=<hex>`) is the HMAC-SHA256 of `"<t>.<rawBody>"` under
 * `secret`, and `t` is within `toleranceSeconds` (default 300) of `now`.
 * Compares in constant time. Never throws for a wrong or missing signature.
 *
 * Pass the raw body exactly as received (a string, a Buffer or a Uint8Array),
 * never re-serialized JSON.
 *
 * @example
 * ```typescript
 * app.post('/hooks/actorhub', express.raw({ type: '*\/*' }), (req, res) => {
 *   const ok = verifyWebhookV2(req.body, req.get('X-ActorHub-Signature-V2'), webhookSecret);
 *   if (!ok) return res.sendStatus(401);
 *   const event = JSON.parse(req.body.toString('utf8'));
 *   // Dedupe on event.id, then act on event.type
 *   res.sendStatus(200);
 * });
 * ```
 */
export function verifyWebhookV2(
  rawBody: string | Uint8Array,
  header: string | null | undefined,
  secret: string,
  options: VerifyWebhookV2Options = {}
): boolean {
  if (!header || !secret || rawBody === undefined || rawBody === null) return false;

  let t: number | undefined;
  const candidates: string[] = [];
  for (const part of String(header).split(',')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k === 't') {
      if (!/^\d{1,12}$/.test(v)) return false;
      t = Number(v);
    } else if (k === 'v1' && /^[0-9a-fA-F]{64}$/.test(v)) {
      candidates.push(v.toLowerCase());
    }
  }
  if (t === undefined || candidates.length === 0) return false;

  const tolerance = options.toleranceSeconds ?? WEBHOOK_V2_TOLERANCE_SECONDS;
  const now = options.now ?? Date.now() / 1000;
  if (!Number.isFinite(now) || Math.abs(now - t) > tolerance) return false;

  const expected = createHmac('sha256', secret).update(`${t}.`, 'utf8').update(rawBody).digest();
  let ok = false;
  for (const c of candidates) {
    const given = Buffer.from(c, 'hex');
    if (given.length === expected.length && timingSafeEqual(given, expected)) ok = true;
  }
  return ok;
}

/**
 * Check a delivery's `X-ActorHub-Signature-V2` and return the parsed event.
 * Throws WebhookVerificationError when it is not genuine (answer 401 then).
 * Pass the raw body and the request headers (a plain object, as in Express
 * or Node, or a Fetch `Headers`).
 *
 * @example
 * ```typescript
 * app.post('/hooks/actorhub', express.raw({ type: '*\/*' }), (req, res) => {
 *   let event;
 *   try {
 *     event = constructWebhookEventV2(req.body, req.headers, webhookSecret);
 *   } catch {
 *     return res.sendStatus(401);
 *   }
 *   // Grant access from payment.completed; license.created is confirmation only.
 *   if (event.type === WebhookEvents.PAYMENT_COMPLETED) grantAccess(event.data.end_user_ref);
 *   res.sendStatus(200);
 * });
 * ```
 */
export function constructWebhookEventV2<D = Record<string, unknown>>(
  rawBody: string | Uint8Array,
  headers: HeaderBag,
  secret: string,
  options: VerifyWebhookV2Options = {}
): WebhookEvent<D> {
  if (!verifyWebhookV2(rawBody, readHeader(headers, WEBHOOK_SIGNATURE_V2_HEADER), secret, options)) {
    throw new WebhookVerificationError('Invalid or expired ACTORHUB webhook signature (X-ActorHub-Signature-V2).');
  }
  return parseEvent<D>(rawBody);
}
