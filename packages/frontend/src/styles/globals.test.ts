import fs from 'node:fs';
import path from 'node:path';

import { describe, it, expect } from 'vitest';

// jsdom has no layout, so the sticky header and career bar can only be guarded at the source:
// `overflow: hidden` on html and body makes body a scroll container that never scrolls, and every
// `position: sticky` element then scrolls away with the page.
describe('globals.css', () => {
  it('keeps html and body from becoming scroll containers', () => {
    const css = fs.readFileSync(path.resolve(__dirname, 'globals.css'), 'utf8');
    const rule = /html,\s*body\s*{([^}]*)}/.exec(css)?.[1] ?? '';

    expect(rule).not.toBe('');
    expect(rule).not.toMatch(/overflow(-[xy])?-(hidden|auto|scroll)/);
  });
});
