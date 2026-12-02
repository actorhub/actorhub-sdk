/**
 * Tests for what 0.7.1 added: X-ActorHub-Signature-V2 verification.
 *
 * The server (apps/api/app/services/webhook_delivery.py, generate_signature_v2)
 * sends `t=<unix seconds>,v1=<hex>`, v1 = HMAC-SHA256(secret, "<t>.<body>").
 */

import { describe, it, expect } from 'vitest';
import { createHmac } from 'crypto';
import {
  verifyWebhookV2,
  constructWebhookEventV2,
  WebhookVerificationError,
  WebhookEvents,
  WEBHOOK_SIGNATURE_V2_HEADER,
  WEBHOOK_V2_TOLERANCE_SECONDS,
} from '../src';

// The test vector printed on the partner docs page.
const SECRET = 'whsec_test_example_do_not_use';
const T = 1767225600;
const BODY =
  '{"id":"evt_test_0001","type":"license.created","data":{"license_id":"3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b"}}';
const V1 = '07ddf11159757b571703a32b66e6736774bd1576a8f1900732085918759c2994';
const HEADER = `t=${T},v1=${V1}`;

describe('verifyWebhookV2', () => {
  it('matches the expected HMAC of the test vector', () => {
    expect(createHmac('sha256', SECRET).update(`${T}.${BODY}`).digest('hex')).toBe(V1);
  });

  it('verifies the test vector at now = t', () => {
    expect(verifyWebhookV2(BODY, HEADER, SECRET, { now: T })).toBe(true);
  });

  it('verifies bytes as well as a string', () => {
    expect(verifyWebhookV2(Buffer.from(BODY, 'utf8'), HEADER, SECRET, { now: T })).toBe(true);
    expect(verifyWebhookV2(new TextEncoder().encode(BODY), HEADER, SECRET, { now: T })).toBe(true);
  });

  it('accepts up to 300 seconds either side and refuses t + 301', () => {
    expect(WEBHOOK_V2_TOLERANCE_SECONDS).toBe(300);
    expect(verifyWebhookV2(BODY, HEADER, SECRET, { now: T + 300 })).toBe(true);
    expect(verifyWebhookV2(BODY, HEADER, SECRET, { now: T - 300 })).toBe(true);
    expect(verifyWebhookV2(BODY, HEADER, SECRET, { now: T + 301 })).toBe(false);
    expect(verifyWebhookV2(BODY, HEADER, SECRET, { now: T - 301 })).toBe(false);
  });

  it('honours a custom tolerance', () => {
    expect(verifyWebhookV2(BODY, HEADER, SECRET, { now: T + 301, toleranceSeconds: 600 })).toBe(true);
    expect(verifyWebhookV2(BODY, HEADER, SECRET, { now: T + 61, toleranceSeconds: 60 })).toBe(false);
  });

  it('fails with a changed body', () => {
    expect(verifyWebhookV2(BODY.replace('0001', '0002'), HEADER, SECRET, { now: T })).toBe(false);
    expect(verifyWebhookV2(BODY + ' ', HEADER, SECRET, { now: T })).toBe(false);
  });

  it('fails with another secret, a replayed time or a malformed header', () => {
    expect(verifyWebhookV2(BODY, HEADER, 'whsec_other', { now: T })).toBe(false);
    // The same v1 with a fresher t: the time is in the HMAC.
    expect(verifyWebhookV2(BODY, `t=${T + 600},v1=${V1}`, SECRET, { now: T + 600 })).toBe(false);
    expect(verifyWebhookV2(BODY, `sha256=${V1}`, SECRET, { now: T })).toBe(false);
    expect(verifyWebhookV2(BODY, `t=${T}`, SECRET, { now: T })).toBe(false);
    expect(verifyWebhookV2(BODY, `v1=${V1}`, SECRET, { now: T })).toBe(false);
    expect(verifyWebhookV2(BODY, `t=abc,v1=${V1}`, SECRET, { now: T })).toBe(false);
    expect(verifyWebhookV2(BODY, `t=${T},v1=zz`, SECRET, { now: T })).toBe(false);
    expect(verifyWebhookV2(BODY, '', SECRET, { now: T })).toBe(false);
    expect(verifyWebhookV2(BODY, undefined, SECRET, { now: T })).toBe(false);
    expect(verifyWebhookV2(BODY, HEADER, '', { now: T })).toBe(false);
  });

  it('accepts whitespace and upper-case hex in the header', () => {
    expect(verifyWebhookV2(BODY, ` t=${T} , v1=${V1.toUpperCase()} `, SECRET, { now: T })).toBe(true);
  });

  it('uses the system clock by default', () => {
    const now = Math.floor(Date.now() / 1000);
    const v1 = createHmac('sha256', SECRET).update(`${now}.${BODY}`).digest('hex');
    expect(verifyWebhookV2(BODY, `t=${now},v1=${v1}`, SECRET)).toBe(true);
    expect(verifyWebhookV2(BODY, HEADER, SECRET)).toBe(false);
  });
});

describe('synced with the server', () => {
  it('names identity_deleted, which the server sends on a hard delete', () => {
    expect(WebhookEvents.IDENTITY_DELETED).toBe('identity_deleted');
  });
});

describe('constructWebhookEventV2', () => {
  it('returns the parsed event, reading the header in any case', () => {
    const event = constructWebhookEventV2(BODY, { 'x-actorhub-signature-v2': HEADER }, SECRET, { now: T });
    expect(event.id).toBe('evt_test_0001');
    expect(event.type).toBe('license.created');
  });

  it('reads a Fetch Headers object', () => {
    const headers = new Headers({ [WEBHOOK_SIGNATURE_V2_HEADER]: HEADER });
    expect(constructWebhookEventV2(BODY, headers, SECRET, { now: T }).id).toBe('evt_test_0001');
  });

  it('throws WebhookVerificationError when it does not verify', () => {
    const h = { [WEBHOOK_SIGNATURE_V2_HEADER]: HEADER };
    expect(() => constructWebhookEventV2(BODY, h, SECRET, { now: T + 301 })).toThrow(WebhookVerificationError);
    expect(() => constructWebhookEventV2(BODY + 'x', h, SECRET, { now: T })).toThrow(WebhookVerificationError);
    expect(() => constructWebhookEventV2(BODY, {}, SECRET, { now: T })).toThrow(WebhookVerificationError);
  });
});
