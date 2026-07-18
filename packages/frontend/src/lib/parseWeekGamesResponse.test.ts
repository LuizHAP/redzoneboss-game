import { describe, it, expect } from 'vitest';

import { parseWeekGamesResponse } from './parseWeekGamesResponse';

describe('parseWeekGamesResponse', () => {
  it('extracts the nested games array from the real API shape', () => {
    // Regression test: GET /schedule/week/:week actually responds with
    // { success, data: { week, games, count } } — reading `data` directly (instead
    // of `data.games`) silently returned the wrapper object, so every other game in
    // the week was skipped when simulating the rest of the week on advance.
    const response = {
      success: true,
      data: {
        week: 1,
        count: 2,
        games: [
          { id: 'game-1', status: 'completed' },
          { id: 'game-2', status: 'scheduled' },
        ],
      },
    };

    expect(parseWeekGamesResponse(response)).toEqual([
      { id: 'game-1', status: 'completed' },
      { id: 'game-2', status: 'scheduled' },
    ]);
  });

  it('returns an empty array (not the wrapper object) when data.games is missing', () => {
    const response: Parameters<typeof parseWeekGamesResponse>[0] = {
      success: true,
      data: {},
    };
    expect(parseWeekGamesResponse(response)).toEqual([]);
  });

  it('falls back to a top-level games array for unwrapped/legacy responses', () => {
    const response = { games: [{ id: 'game-3', status: 'scheduled' }] };
    expect(parseWeekGamesResponse(response)).toEqual([{ id: 'game-3', status: 'scheduled' }]);
  });

  it('returns an empty array for a completely empty response', () => {
    expect(parseWeekGamesResponse({})).toEqual([]);
  });
});
