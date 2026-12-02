/**
 * The README and AGENTS.md of this package name the package's own version in
 * every install command. A doc left on an older version sends a developer to
 * the wrong release (scripts/sdk/set_version.py writes them all).
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (name: string) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const PIN = /(?:\bv|-|_platform-|@|SDK |version )(\d+\.\d+\.\d+)(?!\.?\d)/g;

describe('docs name this version', () => {
  const { version } = JSON.parse(read('package.json')) as { version: string };

  it.each(['README.md', 'AGENTS.md'])('%s', (doc) => {
    const named = [...read(doc).matchAll(PIN)].map((m) => m[1]);
    expect(named.length).toBeGreaterThan(0);
    expect([...new Set(named)]).toEqual([version]);
  });
});
