// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { mount, isActorHubEmbedEvent, type ActorHubEmbedEvent } from '../src';

const URL_OK = 'https://actorhub.ai/embed/platform/p1#t=abc';

function post(iframe: HTMLIFrameElement, data: unknown, origin = 'https://actorhub.ai', source?: unknown) {
  window.dispatchEvent(
    new MessageEvent('message', {
      data,
      origin,
      source: (source === undefined ? iframe.contentWindow : source) as MessageEventSource | null,
    })
  );
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('mount', () => {
  it('creates the iframe with payment and clipboard permissions and no sandbox', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const { iframe } = mount(el, { url: URL_OK });
    expect(iframe.parentElement).toBe(el);
    expect(iframe.getAttribute('allow')).toBe('payment; clipboard-write; camera; microphone');
    expect(iframe.hasAttribute('sandbox')).toBe(false);
    expect(iframe.src).toBe(URL_OK);
    expect(iframe.style.height).toBe('640px');
  });

  it('delivers events and resizes', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const seen: ActorHubEmbedEvent[] = [];
    const { iframe } = mount(el, { url: URL_OK, onEvent: (e) => seen.push(e) });
    post(iframe, { source: 'platform-embed', type: 'resize', height: 912.4 });
    post(iframe, { source: 'platform-embed', type: 'license.created', license_id: 'l-1' });
    expect(iframe.style.height).toBe('913px');
    expect(seen).toEqual([
      { type: 'resize', height: 912.4 },
      { type: 'license.created', license_id: 'l-1' },
    ]);
  });

  it('delivers the test-mode events (0.7.1)', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const seen: ActorHubEmbedEvent[] = [];
    const { iframe } = mount(el, { url: URL_OK, onEvent: (e) => seen.push(e) });
    post(iframe, { source: 'platform-embed', type: 'license.created', license_id: null, test: true });
    post(iframe, { source: 'platform-embed', type: 'talent.signed_up', identity_id: null, test: true });
    post(iframe, { source: 'platform-embed', type: 'agency.signed_up', test: true });
    expect(seen).toEqual([
      { type: 'license.created', license_id: null, test: true },
      { type: 'talent.signed_up', identity_id: null, test: true },
      { type: 'agency.signed_up', test: true },
    ]);
    const e = seen[2];
    if (e.type === 'agency.signed_up') expect(e.test).toBe(true);
  });

  it('ignores other origins, other windows and unknown messages', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const onEvent = vi.fn();
    const { iframe } = mount(el, { url: URL_OK, onEvent });
    post(iframe, { source: 'platform-embed', type: 'ready', screen: 'x' }, 'https://evil.example');
    post(iframe, { source: 'platform-embed', type: 'ready', screen: 'x' }, 'https://actorhub.ai', window);
    post(iframe, { source: 'other', type: 'ready' });
    post(iframe, { source: 'platform-embed', type: 'steal' });
    expect(onEvent).not.toHaveBeenCalled();
  });

  it('keeps height when autoResize is off', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const { iframe } = mount(el, { url: URL_OK, autoResize: false, minHeight: 500 });
    post(iframe, { source: 'platform-embed', type: 'resize', height: 900 });
    expect(iframe.style.height).toBe('500px');
  });

  it('refuses a url on an origin that is not allowed, unless configured', () => {
    const el = document.createElement('div');
    expect(() => mount(el, { url: 'https://evil.example/embed#t=1' })).toThrow(/not on an allowed origin/);
    const h = mount(el, { url: 'http://localhost:3000/embed/platform/p1#t=1', allowedOrigins: ['http://localhost:3000/'] });
    expect(h.iframe.src).toContain('localhost:3000');
  });

  it('destroy removes the iframe and stops listening', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const onEvent = vi.fn();
    const h = mount(el, { url: URL_OK, onEvent });
    const win = h.iframe.contentWindow;
    h.destroy();
    expect(el.children).toHaveLength(0);
    window.dispatchEvent(
      new MessageEvent('message', { data: { source: 'platform-embed', type: 'ready', screen: 'a' }, origin: 'https://actorhub.ai', source: win })
    );
    expect(onEvent).not.toHaveBeenCalled();
  });

  it('isActorHubEmbedEvent checks the shape', () => {
    expect(isActorHubEmbedEvent({ source: 'platform-embed', type: 'navigate', screen: 'a' })).toBe(true);
    expect(isActorHubEmbedEvent({ type: 'navigate' })).toBe(false);
    expect(isActorHubEmbedEvent(null)).toBe(false);
  });
});
