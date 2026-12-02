// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { HOSTED_SCRIPT_URL, loadHostedEmbed, type HostedEmbed } from '../src/hosted';

const fake: HostedEmbed = {
  mount: () => {
    throw new Error('not used');
  },
  version: 'test',
};

function scripts(): HTMLScriptElement[] {
  return Array.from(document.head.querySelectorAll<HTMLScriptElement>(`script[src="${HOSTED_SCRIPT_URL}"]`));
}

afterEach(() => {
  delete window.ActorHubEmbed;
  scripts().forEach((s) => s.remove());
});

describe('loadHostedEmbed', () => {
  it('adds one script for concurrent callers and resolves with its global', async () => {
    const first = loadHostedEmbed();
    const second = loadHostedEmbed();
    expect(scripts()).toHaveLength(1);

    window.ActorHubEmbed = fake;
    scripts()[0].dispatchEvent(new Event('load'));

    await expect(first).resolves.toBe(fake);
    await expect(second).resolves.toBe(fake);
  });

  it('resolves at once when the script is already on the page', async () => {
    window.ActorHubEmbed = fake;
    await expect(loadHostedEmbed()).resolves.toBe(fake);
    expect(scripts()).toHaveLength(0);
  });

  it('rejects when the script cannot load, and tries again on the next call', async () => {
    const failed = loadHostedEmbed();
    scripts()[0].dispatchEvent(new Event('error'));
    await expect(failed).rejects.toThrow(/could not load/);
    expect(scripts()).toHaveLength(0);

    const retry = loadHostedEmbed();
    expect(scripts()).toHaveLength(1);
    window.ActorHubEmbed = fake;
    scripts()[0].dispatchEvent(new Event('load'));
    await expect(retry).resolves.toBe(fake);
  });

  it('rejects when the script loads without defining the global', async () => {
    const load = loadHostedEmbed();
    scripts()[0].dispatchEvent(new Event('load'));
    await expect(load).rejects.toThrow(/without defining/);
  });
});
