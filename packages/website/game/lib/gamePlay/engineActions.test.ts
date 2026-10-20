import type { TeamSimulationStats } from '@endzone/shared/types/simulation';
import { describe, it, expect } from 'vitest';

import { buildInitialTeamStats } from './engineActions';

describe('buildInitialTeamStats', () => {
  it('returns a fully zeroed stats object stamped with the given team/game ids', () => {
    const stats: TeamSimulationStats = buildInitialTeamStats('team-9', 'game-9');

    expect(stats.teamId).toBe('team-9');
    expect(stats.gameId).toBe('game-9');
    expect(stats.totalPlays).toBe(0);
    expect(stats.totalYards).toBe(0);
    expect(stats.passingTouchdowns).toBe(0);
    expect(stats.possessions).toBe(0);
  });
});
