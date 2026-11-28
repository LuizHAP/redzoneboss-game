import { describe, expect, it } from 'vitest';

import { readSeasonCardFormat, SEASON_CARD_SIZES } from './seasonCardFormats';

describe('season card formats', () => {
  it('reads only the two formats', () => {
    expect(readSeasonCardFormat('square')).toBe('square');
    expect(readSeasonCardFormat('story')).toBe('story');
    expect(readSeasonCardFormat('wide')).toBeNull();
    expect(readSeasonCardFormat('SQUARE')).toBeNull();
    expect(readSeasonCardFormat('')).toBeNull();
  });

  it('draws the feed card square and the stories card tall', () => {
    expect(SEASON_CARD_SIZES).toEqual({
      square: { width: 1080, height: 1080 },
      story: { width: 1080, height: 1920 },
    });
  });
});
