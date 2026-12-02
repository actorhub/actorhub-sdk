/**
 * Tests for what 0.7.5 added: endUserRef on the calls that act for an end user.
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { ActorHub, SDK_VERSION } from '../src';

const API = 'https://api.actorhub.ai/api/v1';
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());
afterEach(() => server.resetHandlers());

const client = () => new ActorHub({ apiKey: 'test-key', maxRetries: 0 });

function capture(path: string, answer: Record<string, unknown>, status = 201) {
  const seen: { body?: any } = {};
  server.use(
    http.post(`${API}${path}`, async ({ request }) => {
      seen.body = await request.json();
      return HttpResponse.json(answer, { status });
    })
  );
  return seen;
}

describe('endUserRef (0.7.5)', () => {
  it('reports a version', () => {
    expect(SDK_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('license sends end_user_ref', async () => {
    const seen = capture('/agent/license', { license_id: 'l-1', status: 'active' });
    await client().license({ identityId: 'i-1', licenseType: 'single_use', usageType: 'social', endUserRef: 'buyer-7' });
    expect(seen.body.end_user_ref).toBe('buyer-7');
  });

  it('license without it sends nothing new', async () => {
    const seen = capture('/agent/license', { license_id: 'l-1', status: 'active' });
    await client().license({ identityId: 'i-1', licenseType: 'single_use', usageType: 'social' });
    expect('end_user_ref' in seen.body).toBe(false);
  });

  it('negotiations.open sends end_user_ref', async () => {
    const seen = capture('/agent/negotiations', { negotiation_id: 'n-1', status: 'OPEN' });
    await client().negotiations.open({ identityId: 'i-1', priceUsd: 100, endUserRef: 'buyer-7' });
    expect(seen.body.end_user_ref).toBe('buyer-7');
  });

  it('the create calls send end_user_ref', async () => {
    const job = { job_id: 'j-1', status: 'started' };
    let seen = capture('/agent/create/image', job, 202);
    await client().createImage({ prompt: 'a cup', endUserRef: 'buyer-7' });
    expect(seen.body.end_user_ref).toBe('buyer-7');
    seen = capture('/agent/create/talent-video', job, 202);
    await client().createTalentVideo({ identityId: 'i-1', brief: 'hi', endUserRef: 'buyer-7' });
    expect(seen.body.end_user_ref).toBe('buyer-7');
    seen = capture('/agent/create/ad', job, 202);
    await client().createAd({ productImageUrl: 'https://x.test/p.png', endUserRef: 'buyer-7' });
    expect(seen.body.end_user_ref).toBe('buyer-7');
  });
});
