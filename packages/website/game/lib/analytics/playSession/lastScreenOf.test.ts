import { describe, expect, it } from 'vitest';

import { lastScreenOf } from './lastScreenOf';

describe('the screen a game address names', () => {
  it.each([
    ['/play', 'entry'],
    ['/play/', 'entry'],
    ['/play/roster', 'roster'],
    ['/play/players/123', 'players'],
    ['/play/game/abc-123?x=1', 'game'],
    ['/play/x@y.com', 'other'],
    ['/play/unknown', 'other'],
    ['/', 'other'],
  ])('reads %s as %s', (pathname, screen) => {
    expect(lastScreenOf(pathname)).toBe(screen);
  });
});
