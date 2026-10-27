import { validate } from 'uuid';
import { describe, expect, it } from 'vitest';

import { playoffGameId } from './playoffGameId';

const PAIRING = { homeTeamId: 'team-gb', awayTeamId: 'team-chi', stadiumId: 'stadium-gb' };

describe("a playoff game's id", () => {
  it('is the same for the same season, round and matchup, so the game plays the same every time', () => {
    expect(playoffGameId('season-1', 'divisional', PAIRING)).toBe(
      playoffGameId('season-1', 'divisional', { ...PAIRING })
    );
  });

  it('differs with the season, the round or the matchup', () => {
    const id = playoffGameId('season-1', 'divisional', PAIRING);

    expect(playoffGameId('season-2', 'divisional', PAIRING)).not.toBe(id);
    expect(playoffGameId('season-1', 'conference', PAIRING)).not.toBe(id);
    expect(
      playoffGameId('season-1', 'divisional', { ...PAIRING, awayTeamId: 'team-det' })
    ).not.toBe(id);
  });

  it('is a UUID', () => {
    expect(validate(playoffGameId('season-1', 'wild_card', PAIRING))).toBe(true);
  });
});
