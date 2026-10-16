import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const css = fs.readFileSync(path.resolve(__dirname, 'globals.css'), 'utf8');

function ruleFor(selector: RegExp): string {
  return (
    [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((match) =>
      selector.test(match[1] ?? '')
    )?.[2] ?? ''
  );
}

const TOKENS = ['page', 'surface', 'raised', 'line', 'ink', 'muted', 'amber', 'live', 'loss'];

// The live game took the shell's neutral greys, which dull the design's warm near blacks
describe('globals.css for the live game broadcast', () => {
  it('gives the broadcast every color in the light theme and again in the dark one', () => {
    const light = ruleFor(/^\s*\.live-broadcast\s*$/);
    const dark = ruleFor(/^\s*\.dark \.live-broadcast\s*$/);

    for (const token of TOKENS) {
      expect(light).toMatch(new RegExp(`--bc-${token}:\\s*#[0-9a-f]{6}`));
      expect(dark).toMatch(new RegExp(`--bc-${token}:\\s*#[0-9a-f]{6}`));
    }
  });

  it("paints the dark theme in the Claude Design's colors", () => {
    const dark = ruleFor(/^\s*\.dark \.live-broadcast\s*$/);

    expect(dark).toMatch(/--bc-page:\s*#0a0303/);
    expect(dark).toMatch(/--bc-surface:\s*#120707/);
    expect(dark).toMatch(/--bc-raised:\s*#1a0a0a/);
    expect(dark).toMatch(/--bc-line:\s*#2e1717/);
    expect(dark).toMatch(/--bc-ink:\s*#f3eaea/);
    expect(dark).toMatch(/--bc-muted:\s*#a89494/);
    expect(dark).toMatch(/--bc-amber:\s*#fbbf24/);
    expect(dark).toMatch(/--bc-loss:\s*#f87171/);
  });
});
