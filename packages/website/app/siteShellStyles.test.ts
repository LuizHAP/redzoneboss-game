import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const css = fs.readFileSync(path.resolve(__dirname, 'globals.css'), 'utf8');

function rulesFor(selector: RegExp): string[] {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((match) => selector.test(match[1] ?? ''))
    .map((match) => match[2] ?? '');
}

describe('globals.css for the site', () => {
  it('paints the page background only when the site is on the page', () => {
    const [rule] = rulesFor(/^\s*body:has\(\.site-shell\)\s*$/);

    expect(rule).toMatch(/background-color:\s*theme\('colors\.site\.page'\)/);
  });

  it('keeps anchored sections clear of the sticky header', () => {
    const [rule] = rulesFor(/^\s*\.site-shell \[id\]\s*$/);

    expect(rule).toMatch(/scroll-margin-top:\s*68px/);
  });

  it('never paints the body dark outside the site', () => {
    const unscopedBodyRules = rulesFor(/^\s*body\s*$/);

    for (const rule of unscopedBodyRules) {
      expect(rule).not.toMatch(/site\.page|#0f0505/);
    }
  });
});
