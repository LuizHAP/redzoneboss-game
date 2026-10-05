import { afterEach, describe, expect, it, vi } from 'vitest';

import { executeBackendPlay } from './executeBackendPlay';
import type { TeamInfo } from './types';

const team = (id: string, abbreviation: string): TeamInfo => ({
  id,
  name: abbreviation,
  city: abbreviation,
  abbreviation,
  primaryColor: '#111111',
  secondaryColor: '#222222',
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// The scoreboard always showed three timeouts a side: the live game took them from a constant
// instead of the server, which now calls them.
describe('executeBackendPlay', () => {
  it('shows the timeouts the server says each team has left', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            play: {
              quarter: 4,
              time: '1:50',
              down: 1,
              distance: 10,
              yardLine: 30,
              playType: 'run',
              result: 'rush',
              yardsGained: 4,
              description: 'Runs for 4 yards',
              points: 0,
            },
            gameState: {
              homeScore: 14,
              awayScore: 7,
              quarter: 4,
              timeRemaining: '1:44',
              down: 2,
              distance: 6,
              yardLine: 34,
              possession: 'home',
              isCompleted: false,
              homeTimeouts: 3,
              awayTimeouts: 1,
            },
            nextDown: { down: 2, distance: 6, yardLine: 34, possession: 'home' },
          },
        }),
      })
    );

    const result = await executeBackendPlay(
      'game-1',
      'run',
      undefined,
      team('home-1', 'TB'),
      team('away-1', 'ATL'),
      { teamId: 'home-1', isHome: true }
    );

    expect(result?.newState.homeTimeouts).toBe(3);
    expect(result?.newState.awayTimeouts).toBe(1);
  });
});
