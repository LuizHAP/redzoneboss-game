import fs from 'node:fs';
import path from 'node:path';

import { describe, it, expect } from 'vitest';

const SCROLL_CONTAINER =
  /overflow(-[xy])?-(hidden|auto|scroll)|overflow(-[xy])?:\s*(hidden|auto|scroll)/;

// jsdom has no layout, so the sticky header and career bar can only be guarded at the source:
// an element with `overflow: hidden` above them becomes a scroll container that never scrolls, and
// every `position: sticky` element then scrolls away with the page.
describe('globals.css', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '../../app/globals.css'), 'utf8');

  it('keeps html and body from becoming scroll containers', () => {
    const rules = [...css.matchAll(/(?:^|\})\s*(html|body)[^{]*{([^}]*)}/g)].map(
      (match) => match[2]
    );

    for (const rule of rules) {
      expect(rule).not.toMatch(SCROLL_CONTAINER);
    }
  });

  it('keeps the game shell, which holds the sticky header, from becoming a scroll container', () => {
    const rule = /:where\(\.game-shell\)\s*{([^}]*)}/.exec(css)?.[1] ?? '';

    expect(rule).not.toBe('');
    expect(rule).not.toMatch(SCROLL_CONTAINER);
  });
});
