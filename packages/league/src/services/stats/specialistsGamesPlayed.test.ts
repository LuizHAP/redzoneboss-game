import type { Play, Player } from '@endzone/database/schema/schema';
import { describe, expect, it, vi } from 'vitest';

import { LiveGameStatsService } from './liveGameStatsService';
import type { IPlayerStatsRepository } from '../../repositories/stats/iPlayerStatsRepository';
import type { ITeamStatsRepository } from '../../repositories/stats/iTeamStatsRepository';

const player = (id: string, position: string, overallRating: number, status = 'active') =>
  ({ id, teamId: 'home-team', position, overallRating, status }) as unknown as Player;

// A punter who did not punt in a game got no game played for it, so three punters showed 5 games
// for their teams' 6 and their per-game averages came out high.
describe("a team's kicker and punter", () => {
  it('get a game played in every game, kicking in it or not', async () => {
    const incrementMany = vi.fn();
    const service = new LiveGameStatsService(
      { incrementMany } as unknown as IPlayerStatsRepository,
      {} as ITeamStatsRepository
    );
    const homePlayers = [
      player('qb', 'QB', 80),
      player('backup-k', 'K', 60),
      player('k', 'K', 75),
      player('p', 'P', 70),
      player('injured-p', 'P', 90, 'injured'),
    ];
    const run = {
      id: 'play-1',
      playType: 'run',
      result: 'rush',
      yardsGained: 4,
      playerId: 'qb',
      teamId: 'home-team',
    } as unknown as Play;

    await service.calculatePlayerStatsFromPlays(
      'game-1',
      [run],
      homePlayers,
      [],
      'home-team',
      'away-team',
      'season-1'
    );

    const rows = incrementMany.mock.calls[0]![0] as Array<{
      playerId: string;
      gamesPlayed: number;
    }>;
    const gamesPlayed = Object.fromEntries(rows.map((row) => [row.playerId, row.gamesPlayed]));
    expect(gamesPlayed).toEqual({ qb: 1, k: 1, p: 1 });
  });
});
