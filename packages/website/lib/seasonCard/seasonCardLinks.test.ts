import { describe, expect, it } from 'vitest';

import {
  seasonCardFileName,
  seasonCardImagePath,
  seasonCardPath,
  seasonCardPlayHref,
  seasonCardShareQuery,
  seasonCardShareUrl,
} from './seasonCardLinks';

const ID = 'k3Vx9_aB-0zQwErTyUiq2L';

describe('season card links', () => {
  it("builds the card's page and image paths", () => {
    expect(seasonCardPath(ID)).toBe(`/card/${ID}`);
    expect(seasonCardImagePath(ID, 'square')).toBe(`/card/${ID}/image/square`);
    expect(seasonCardImagePath(ID, 'story')).toBe(`/card/${ID}/image/story`);
  });

  it('tags the shared link with the card source and the season campaign', () => {
    expect(seasonCardShareQuery(2027)).toBe(
      'utm_source=card&utm_medium=share&utm_campaign=season-2027'
    );
    expect(seasonCardShareUrl('http://localhost:3000', ID, 2027)).toBe(
      `http://localhost:3000/card/${ID}?utm_source=card&utm_medium=share&utm_campaign=season-2027`
    );
  });

  it('sends "Jogar" to the game when it is open and to the home otherwise, with the same tags', () => {
    expect(seasonCardPlayHref(true, 2027)).toBe(
      '/play?utm_source=card&utm_medium=share&utm_campaign=season-2027'
    );
    expect(seasonCardPlayHref(false, 2027)).toBe(
      '/?utm_source=card&utm_medium=share&utm_campaign=season-2027'
    );
  });

  it('names the downloaded files by season and format', () => {
    expect(seasonCardFileName(2027, 'square')).toBe('redzone-boss-temporada-2027-quadrado.png');
    expect(seasonCardFileName(2027, 'story')).toBe('redzone-boss-temporada-2027-stories.png');
  });
});
