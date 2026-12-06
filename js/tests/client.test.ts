/**
 * Tests for ActorHub JavaScript SDK.
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  ActorHub,
  ActorHubError,
  AuthenticationError,
  PaymentRequiredError,
  PermissionDeniedError,
  RateLimitError,
  InvalidResponseError,
  ServerError,
  ValidationError,
  verifyWebhookSignature,
} from '../src';
import { createHmac } from 'crypto';

const BASE_URL = 'https://api.actorhub.ai';

// Mock server setup
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());
afterEach(() => server.resetHandlers());

describe('ActorHub', () => {
  const apiKey = 'test-api-key-12345';

  describe('verify', () => {
    it('should verify image with URL and return protected result', async () => {
      const mockResponse = {
        protected: true,
        faces_detected: 1,
        identities: [
          {
            protected: true,
            identity_id: '123e4567-e89b-12d3-a456-426614174000',
            similarity_score: 0.95,
            display_name: 'Test Actor',
            license_required: true,
            blocked_categories: [],
            license_options: [],
          },
        ],
        response_time_ms: 150,
        request_id: 'req-123',
      };

      server.use(
        http.post(`${BASE_URL}/api/v1/identity/verify`, () => {
          return HttpResponse.json(mockResponse);
        })
      );

      const client = new ActorHub({ apiKey });
      const result = await client.verify({
        imageUrl: 'https://example.com/image.jpg',
      });

      expect(result.protected).toBe(true);
      expect(result.facesDetected).toBe(1);
      expect(result.identities).toHaveLength(1);
      expect(result.identities[0].displayName).toBe('Test Actor');
    });

    it('should return not protected when no identities found', async () => {
      const mockResponse = {
        protected: false,
        faces_detected: 1,
        identities: [],
        response_time_ms: 80,
        request_id: 'req-456',
      };

      server.use(
        http.post(`${BASE_URL}/api/v1/identity/verify`, () => {
          return HttpResponse.json(mockResponse);
        })
      );

      const client = new ActorHub({ apiKey });
      const result = await client.verify({
        imageUrl: 'https://example.com/unknown.jpg',
      });

      expect(result.protected).toBe(false);
      expect(result.identities).toHaveLength(0);
    });

    it('should throw ValidationError when no image provided', async () => {
      const client = new ActorHub({ apiKey });

      await expect(client.verify({})).rejects.toThrow(ValidationError);
    });
  });

  describe('checkConsent', () => {
    it('should check consent and return permissions', async () => {
      const mockResponse = {
        request_id: 'req-789',
        protected: true,
        faces_detected: 1,
        faces: [
          {
            protected: true,
            identity_id: '123e4567-e89b-12d3-a456-426614174000',
            similarity_score: 0.92,
            consent: {
              commercial_use: true,
              ai_training: false,
              video_generation: true,
              deepfake: false,
            },
            restrictions: {
              blocked_categories: ['adult'],
              blocked_regions: [],
              blocked_brands: [],
            },
            license: {
              available: true,
              url: 'https://actorhub.ai/license/123',
              pricing: { standard: 99.99 },
            },
          },
        ],
        response_time_ms: 200,
        rate_limit_remaining: 950,
      };

      server.use(
        http.post(`${BASE_URL}/api/v1/consent/check`, () => {
          return HttpResponse.json(mockResponse);
        })
      );

      const client = new ActorHub({ apiKey });
      const result = await client.checkConsent({
        imageUrl: 'https://example.com/face.jpg',
        platform: 'runway',
        intendedUse: 'video',
      });

      expect(result.protected).toBe(true);
      expect(result.faces[0].consent.videoGeneration).toBe(true);
      expect(result.faces[0].consent.deepfake).toBe(false);
    });
  });

  describe('listMarketplace', () => {
    it('should list marketplace listings', async () => {
      const mockResponse = [
        {
          id: 'listing-1',
          identity_id: 'identity-1',
          title: 'Professional Actor',
          description: 'Experienced film actor',
          category: 'ACTOR',
          tags: ['film', 'drama'],
          base_price_usd: 99.99,
          display_name: 'John Actor',
          featured: true,
          view_count: 1000,
          license_count: 50,
        },
      ];

      server.use(
        http.get(`${BASE_URL}/api/v1/marketplace/listings`, () => {
          return HttpResponse.json(mockResponse);
        })
      );

      const client = new ActorHub({ apiKey });
      const results = await client.listMarketplace({
        category: 'ACTOR',
        limit: 10,
      });

      expect(results).toHaveLength(1);
      expect(results[0].title).toBe('Professional Actor');
      expect(results[0].basePriceUsd).toBe(99.99);
    });
  });

  describe('platform flow', () => {
    const identityId = '123e4567-e89b-12d3-a456-426614174000';

    it('listTalent reads /marketplace/identities', async () => {
      server.use(
        http.get(`${BASE_URL}/api/v1/marketplace/identities`, ({ request }) => {
          const url = new URL(request.url);
          expect(url.searchParams.get('query')).toBe('chef');
          return HttpResponse.json({
            identities: [
              { id: identityId, name: 'Dana', display_name: 'Dana', status: 'VERIFIED' },
            ],
            page: 1,
            limit: 20,
            total: 1,
          });
        })
      );
      const client = new ActorHub({ apiKey });
      const res = await client.listTalent({ query: 'chef' });
      expect(res.identities[0].displayName).toBe('Dana');
      expect(res.total).toBe(1);
    });

    it('quote sends snake_case and defaults territory to WW', async () => {
      server.use(
        http.post(`${BASE_URL}/api/v1/pricing/quote`, async ({ request }) => {
          const body = (await request.json()) as Record<string, unknown>;
          expect(body.identity_id).toBe(identityId);
          expect(body.duration_unit).toBe('month');
          expect(body.territory).toEqual(['WW']);
          return HttpResponse.json({ match: true, final_price_usd: '120.00', currency: 'USD' });
        })
      );
      const client = new ActorHub({ apiKey });
      const q = await client.quote({
        identityId,
        durationUnit: 'month',
        durationValue: 1,
        usageType: 'social',
      });
      expect(q.match).toBe(true);
      expect(Number(q.finalPriceUsd)).toBe(120);
    });

    it('license sends an Idempotency-Key and maps 402 to PaymentRequiredError', async () => {
      let seenKey: string | null = null;
      server.use(
        http.post(`${BASE_URL}/api/v1/agent/license`, ({ request }) => {
          seenKey = request.headers.get('Idempotency-Key');
          return HttpResponse.json(
            {
              success: false,
              error: { code: 'insufficient_credits', message: 'Top up the platform wallet.', details: null },
            },
            { status: 402 }
          );
        })
      );
      const client = new ActorHub({ apiKey });
      await expect(
        client.license({ identityId, licenseType: 'single_use', usageType: 'social' })
      ).rejects.toBeInstanceOf(PaymentRequiredError);
      expect(seenKey).toBeTruthy();
    });

    it('surfaces the error code from the standard error body', async () => {
      server.use(
        http.post(`${BASE_URL}/api/v1/agent/create/talent-video`, () =>
          HttpResponse.json(
            {
              success: false,
              error: { code: 'licence_required', message: 'License this person first.', details: null },
            },
            { status: 403 }
          )
        )
      );
      const client = new ActorHub({ apiKey });
      try {
        await client.createTalentVideo({ identityId, brief: 'Holds the mug, smiles' });
        throw new Error('expected a rejection');
      } catch (error) {
        expect(error).toBeInstanceOf(PermissionDeniedError);
        expect((error as ActorHubError).code).toBe('licence_required');
        expect((error as ActorHubError).message).toBe('License this person first.');
      }
    });

    it('waitForCreation polls until COMPLETED', async () => {
      let calls = 0;
      server.use(
        http.get(`${BASE_URL}/api/v1/agent/creations/job-1`, () => {
          calls += 1;
          return HttpResponse.json({
            job_id: 'job-1',
            status: calls < 2 ? 'PROCESSING' : 'COMPLETED',
            result_url: calls < 2 ? null : 'https://cdn.example/v.mp4',
            error_message: null,
            credits_charged: calls < 2 ? null : 40,
          });
        })
      );
      const client = new ActorHub({ apiKey });
      const done = await client.waitForCreation('job-1', { interval: 10, timeout: 5000 });
      expect(done.status).toBe('COMPLETED');
      expect(done.resultUrl).toBe('https://cdn.example/v.mp4');
      expect(calls).toBe(2);
    });
  });

  describe('error handling', () => {
    it('should throw AuthenticationError on 401', async () => {
      server.use(
        http.post(`${BASE_URL}/api/v1/identity/verify`, () => {
          return HttpResponse.json(
            { detail: 'Invalid API key' },
            { status: 401 }
          );
        })
      );

      const client = new ActorHub({ apiKey: 'invalid-key' });

      await expect(
        client.verify({ imageUrl: 'https://example.com/image.jpg' })
      ).rejects.toThrow(AuthenticationError);
    });

    it('should throw RateLimitError on 429 with retry-after', async () => {
      server.use(
        http.post(`${BASE_URL}/api/v1/identity/verify`, () => {
          return HttpResponse.json(
            { detail: 'Rate limit exceeded' },
            {
              status: 429,
              headers: { 'Retry-After': '60' },
            }
          );
        })
      );

      const client = new ActorHub({ apiKey, maxRetries: 1 });

      try {
        await client.verify({ imageUrl: 'https://example.com/image.jpg' });
      } catch (error) {
        expect(error).toBeInstanceOf(RateLimitError);
        expect((error as RateLimitError).retryAfter).toBe(60);
      }
    });
  });

  describe('response bodies', () => {
    it('throws InvalidResponseError on a 2xx body that is not JSON', async () => {
      server.use(
        http.get(`${BASE_URL}/api/v1/agent/creations/job-1`, () =>
          new HttpResponse('<html>gateway</html>', { status: 200, headers: { 'X-Request-ID': 'req-1' } })
        )
      );
      const client = new ActorHub({ apiKey, maxRetries: 1 });
      const error = await client.getCreation('job-1').catch((e: unknown) => e);
      expect(error).toBeInstanceOf(InvalidResponseError);
      expect((error as InvalidResponseError).code).toBe('invalid_response');
      expect((error as InvalidResponseError).requestId).toBe('req-1');
    });

    it('still maps a non-JSON 5xx body to ServerError', async () => {
      server.use(
        http.get(`${BASE_URL}/api/v1/agent/creations/job-1`, () =>
          new HttpResponse('<html>bad gateway</html>', { status: 502 })
        )
      );
      const client = new ActorHub({ apiKey, maxRetries: 1 });
      await expect(client.getCreation('job-1')).rejects.toBeInstanceOf(ServerError);
    });

    it('reads Retry-After given as an HTTP date', async () => {
      const at = new Date(Date.now() + 120_000).toUTCString();
      server.use(
        http.post(`${BASE_URL}/api/v1/identity/verify`, () =>
          HttpResponse.json({ detail: 'slow down' }, { status: 429, headers: { 'Retry-After': at } })
        )
      );
      const client = new ActorHub({ apiKey, maxRetries: 1 });
      const error = await client.verify({ imageUrl: 'https://example.com/a.jpg' }).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(RateLimitError);
      const seconds = (error as RateLimitError).retryAfter ?? 0;
      expect(seconds).toBeGreaterThan(100);
      expect(seconds).toBeLessThanOrEqual(120);
    });
  });

  describe('0.5.0 surface', () => {
    it('negotiates: open, counter, accept', async () => {
      const room = (next_step: string, status: string, license_id: string | null = null) => ({
        negotiation_id: 'n-1',
        status,
        identity: { id: 'i-1', name: 'Dana' },
        standing_offer: { by: 'SELLER', price_usd: 450, terms: { usage_type: 'commercial', duration_days: 30 } },
        agreed_price_usd: null,
        license_id,
        next_step,
        reason: 'Above the floor; meeting in the middle.',
        thread: [{ by: 'BUYER', price_usd: 400, terms: {}, note: null, at: null }],
      });
      let opened: Record<string, unknown> = {};
      server.use(
        http.post(`${BASE_URL}/api/v1/agent/negotiations`, async ({ request }) => {
          opened = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json(room('accept_or_counter', 'COUNTERED'), { status: 201 });
        }),
        http.post(`${BASE_URL}/api/v1/agent/negotiations/n-1/offer`, () =>
          HttpResponse.json(room('accept_or_counter', 'COUNTERED'))
        ),
        http.post(`${BASE_URL}/api/v1/agent/negotiations/n-1/accept`, () =>
          HttpResponse.json(room('licensed', 'SIGNED', 'lic-9'))
        ),
        http.get(`${BASE_URL}/api/v1/agent/negotiations`, () =>
          HttpResponse.json({
            negotiations: [
              {
                negotiation_id: 'n-1',
                identity_id: 'i-1',
                status: 'SIGNED',
                standing_price_usd: 450,
                license_id: 'lic-9',
                created_at: null,
              },
            ],
          })
        )
      );

      const client = new ActorHub({ apiKey });
      const deal = await client.negotiations.open({ identityId: 'i-1', priceUsd: 400, durationDays: 30 });
      expect(opened).toEqual({ identity_id: 'i-1', price_usd: 400, duration_days: 30 });
      expect(deal.standingOffer?.priceUsd).toBe(450);
      expect(deal.standingOffer?.terms.usageType).toBe('commercial');
      await client.negotiations.offer('n-1', { priceUsd: 430 });
      const done = await client.negotiations.accept('n-1');
      expect(done.nextStep).toBe('licensed');
      expect(done.licenseId).toBe('lic-9');
      expect((await client.negotiations.list()).negotiations[0].standingPriceUsd).toBe(450);
    });

    it('does not retry accept on a 5xx', async () => {
      let calls = 0;
      server.use(
        http.post(`${BASE_URL}/api/v1/agent/negotiations/n-1/accept`, () => {
          calls += 1;
          return HttpResponse.json({}, { status: 502 });
        })
      );
      const client = new ActorHub({ apiKey });
      await expect(client.negotiations.accept('n-1')).rejects.toThrow(ActorHubError);
      expect(calls).toBe(1);
    });

    it('refuses a self-serve key on partner talent with PermissionDeniedError', async () => {
      server.use(
        http.post(`${BASE_URL}/api/v1/agent/talents/sessions`, () =>
          HttpResponse.json({ detail: 'This endpoint requires a first-party API key' }, { status: 403 })
        )
      );
      const client = new ActorHub({ apiKey });
      await expect(client.partnerTalent.createSession({ partnerUserId: 'u-7' })).rejects.toThrow(
        PermissionDeniedError
      );
    });

    it('lists partner talent as an array', async () => {
      server.use(
        http.get(`${BASE_URL}/api/v1/agent/talents`, ({ request }) => {
          expect(new URL(request.url).searchParams.get('limit')).toBe('5');
          return HttpResponse.json([
            {
              identity_id: 'i-1',
              name: 'Dana',
              partner_user_ref: 'u-7',
              status: 'verified',
              listed: true,
              has_voice: false,
              training_status: null,
              created_at: null,
            },
          ]);
        })
      );
      const client = new ActorHub({ apiKey });
      const rows = await client.partnerTalent.list({ limit: 5 });
      expect(rows[0].partnerUserRef).toBe('u-7');
    });

    it('verifies a consent code with a GET and reads the key status', async () => {
      server.use(
        http.get(`${BASE_URL}/api/v1/consent-tokens/verify/ABC12345`, ({ request }) => {
          const q = new URL(request.url).searchParams;
          expect(q.get('platform')).toBe('my-platform');
          expect(q.get('use_type')).toBe('video');
          return HttpResponse.json({ valid: true, status: 'active' });
        }),
        http.get(`${BASE_URL}/api/v1/consent/status`, () =>
          HttpResponse.json({
            api_key_id: 'k-1',
            name: 'prod',
            platform: null,
            tier: 'free',
            limits: { queries_per_second: 1, queries_per_day: 100 },
            usage: { total_queries: 3, daily_queries: 3, daily_remaining: 97, daily_reset_at: null },
            last_used_at: null,
          })
        )
      );
      const client = new ActorHub({ apiKey });
      const checked = await client.verifyConsentCode('ABC12345', { platform: 'my-platform', useType: 'video' });
      expect(checked.valid).toBe(true);
      expect((await client.keyStatus()).usage.dailyRemaining).toBe(97);
    });

    it('sends the nonce with verify, and pages audit events', async () => {
      let sent: Record<string, unknown> = {};
      server.use(
        http.get(`${BASE_URL}/api/v1/identity/verify/nonce`, () =>
          HttpResponse.json({ nonce: 'n0', expires_at: 1900000000, ttl_seconds: 60 })
        ),
        http.post(`${BASE_URL}/api/v1/identity/verify`, async ({ request }) => {
          sent = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({ protected: false, faces_detected: 0, identities: [] });
        }),
        http.get(`${BASE_URL}/api/v1/audit/events`, ({ request }) => {
          expect(new URL(request.url).searchParams.get('kind')).toBe('audit');
          return HttpResponse.json({ events: [], count: 0, next_cursor: null, since: 'a', until: 'b' });
        })
      );
      const client = new ActorHub({ apiKey });
      const { nonce } = await client.verifyNonce();
      await client.verify({ imageUrl: 'https://example.com/a.jpg', nonce });
      expect(sent.nonce).toBe('n0');
      expect((await client.auditEvents({ kind: 'audit' })).nextCursor).toBeNull();
    });

    it('requests a custom profile and tests a webhook', async () => {
      server.use(
        http.post(`${BASE_URL}/api/v1/agent/actorpack/i-1/profiles/custom`, () =>
          HttpResponse.json({ status: 'training', variant_id: 'v-1', message: 'ok' })
        ),
        http.post(`${BASE_URL}/api/v1/webhooks/subscriptions/w-1/test`, () =>
          HttpResponse.json({ success: true, status_code: 200, response_time_ms: 12, error: null })
        ),
        http.get(`${BASE_URL}/api/v1/webhooks/subscriptions/w-1/deliveries`, () =>
          HttpResponse.json({ items: [], total: 0 })
        )
      );
      const client = new ActorHub({ apiKey });
      const custom = await client.requestCustomProfile('i-1', { name: 'Calm', prompt: 'slow and warm' });
      expect(custom.variantId).toBe('v-1');
      expect((await client.webhooks.test('w-1')).statusCode).toBe(200);
      expect((await client.webhooks.deliveries('w-1', { status: 'failed' })).total).toBe(0);
    });

    it('checks a webhook signature', () => {
      const secret = 'whsec_test_secret_value';
      const body = '{"id":"evt_1","type":"license.created"}';
      const good = 'sha256=' + createHmac('sha256', secret).update(body).digest('hex');
      expect(verifyWebhookSignature(body, good, secret)).toBe(true);
      expect(verifyWebhookSignature(body + ' ', good, secret)).toBe(false);
      expect(verifyWebhookSignature(body, good, 'another-secret')).toBe(false);
      expect(verifyWebhookSignature(body, null, secret)).toBe(false);
      expect(verifyWebhookSignature(body, good, secret, { timestamp: '2020-01-01T00:00:00+00:00' })).toBe(false);
      expect(verifyWebhookSignature(body, good, secret, { timestamp: new Date().toISOString() })).toBe(true);
    });
  });

  describe('configuration', () => {
    it('should use custom base URL', () => {
      const client = new ActorHub({
        apiKey,
        baseUrl: 'https://custom.actorhub.ai',
      });

      // Access private property for testing
      expect((client as unknown as { baseUrl: string }).baseUrl).toBe(
        'https://custom.actorhub.ai'
      );
    });

    it('should use custom timeout', () => {
      const client = new ActorHub({
        apiKey,
        timeout: 60000,
      });

      expect((client as unknown as { timeout: number }).timeout).toBe(60000);
    });
  });
});
