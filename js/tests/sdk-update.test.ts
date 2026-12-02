/**
 * 0.7.6: the client hears from the API that a newer SDK exists.
 */

import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { ActorHub, SDK_VERSION, isOlderVersion, WebhookEvents, PLATFORM_KIT_EVENTS } from '../src';
import type { SdkUpdate } from '../src';

const API = 'https://api.actorhub.ai/api/v1';
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});

function answerWith(headers: Record<string, string>) {
  server.use(
    http.post(`${API}/agent/license`, () =>
      HttpResponse.json({ license_id: 'l-1', status: 'active' }, { status: 201, headers })
    )
  );
}

const licence = (c: ActorHub) =>
  c.license({ identityId: 'i-1', licenseType: 'single_use', usageType: 'social' });

describe('update notice (0.7.6)', () => {
  it('compares versions', () => {
    expect(isOlderVersion('0.7.5', '0.7.6')).toBe(true);
    expect(isOlderVersion('0.7.9', '0.10.0')).toBe(true);
    expect(isOlderVersion('0.7.6', '0.7.6')).toBe(false);
    expect(isOlderVersion('0.7.6', null)).toBe(false);
    expect(isOlderVersion('x', '0.7.6')).toBe(false);
  });

  it('calls onUpdateAvailable once when a newer version exists', async () => {
    answerWith({ 'X-ActorHub-SDK-Latest': '9.0.0', 'X-ActorHub-SDK-Minimum': '0.7.0' });
    const seen: SdkUpdate[] = [];
    const c = new ActorHub({ apiKey: 'k', maxRetries: 0, onUpdateAvailable: (u) => seen.push(u) });
    await licence(c);
    await licence(c);
    expect(seen).toEqual([{ current: SDK_VERSION, latest: '9.0.0', minimum: '0.7.0', required: false }]);
  });

  it('says required when below the minimum', async () => {
    answerWith({ 'X-ActorHub-SDK-Latest': '9.0.0', 'X-ActorHub-SDK-Minimum': '8.0.0' });
    const seen: SdkUpdate[] = [];
    await licence(new ActorHub({ apiKey: 'k', maxRetries: 0, onUpdateAvailable: (u) => seen.push(u) }));
    expect(seen[0].required).toBe(true);
  });

  it('warns once without a callback, and not at all when current', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    answerWith({ 'X-ActorHub-SDK-Latest': SDK_VERSION });
    await licence(new ActorHub({ apiKey: 'k', maxRetries: 0 }));
    expect(warn).not.toHaveBeenCalled();
    answerWith({ 'X-ActorHub-SDK-Latest': '9.0.0' });
    const c = new ActorHub({ apiKey: 'k', maxRetries: 0 });
    await licence(c);
    await licence(c);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('a throwing callback does not break the call', async () => {
    answerWith({ 'X-ActorHub-SDK-Latest': '9.0.0' });
    const c = new ActorHub({ apiKey: 'k', maxRetries: 0, onUpdateAvailable: () => { throw new Error('x'); } });
    await expect(licence(c)).resolves.toBeTruthy();
  });

  it('names sdk.released', () => {
    expect(WebhookEvents.SDK_RELEASED).toBe('sdk.released');
    expect(PLATFORM_KIT_EVENTS).toContain('sdk.released');
  });
});
