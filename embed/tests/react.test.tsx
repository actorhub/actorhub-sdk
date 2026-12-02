// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { ActorHubEmbed } from '../src/react';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('<ActorHubEmbed>', () => {
  it('mounts one iframe, forwards events, swaps url without remounting, cleans up', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    const onEvent = vi.fn();
    act(() => {
      root.render(<ActorHubEmbed url="https://actorhub.ai/embed/platform/p1#t=a" onEvent={onEvent} className="box" />);
    });
    const iframe = host.querySelector('iframe')!;
    expect(host.querySelector('.box')).not.toBeNull();
    expect(iframe.getAttribute('allow')).toBe('payment; clipboard-write; camera; microphone');

    window.dispatchEvent(
      new MessageEvent('message', {
        data: { source: 'platform-embed', type: 'creation.completed', creation_id: 'c-1' },
        origin: 'https://actorhub.ai',
        source: iframe.contentWindow,
      })
    );
    expect(onEvent).toHaveBeenCalledWith({ type: 'creation.completed', creation_id: 'c-1' });

    act(() => {
      root.render(<ActorHubEmbed url="https://actorhub.ai/embed/platform/p1#t=b" onEvent={onEvent} className="box" />);
    });
    expect(host.querySelectorAll('iframe')).toHaveLength(1);
    expect(host.querySelector('iframe')).toBe(iframe);
    expect(iframe.src).toContain('#t=b');

    act(() => root.unmount());
    expect(host.querySelector('iframe')).toBeNull();
  });
});
