import { games, players, plays, seasons, teamStats } from '@endzone/database/schema/schema';
import type { Game } from '@endzone/database/schema/schema';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { finalizeGame } from './gameFinalization';
import { LiveGameStatsService } from '../stats/liveGameStatsService';

describe('a game finalization that fails halfway', () => {
  let db: Database;
  let game: Game;

  const homeRecord = async () =>
    (
      await db
        .select({ wins: teamStats.wins, pointsFor: teamStats.pointsFor })
        .from(teamStats)
        .where(and(eq(teamStats.teamId, game.homeTeamId), eq(teamStats.seasonId, game.seasonId)))
    )[0] ?? { wins: 0, pointsFor: 0 };

  beforeEach(async () => {
    db = await createTestDatabase();
    const season = (
      await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
    )[0]!;
    game = (
      await db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, season.id), eq(games.status, 'scheduled')))
        .limit(1)
    )[0]!;
    const rusher = (
      await db.select().from(players).where(eq(players.teamId, game.homeTeamId)).limit(1)
    )[0]!;
    await db.insert(plays).values({
      id: 'atomic-finalization-play',
      gameId: game.id,
      quarter: 1,
      time: '15:00',
      down: 1,
      distance: 10,
      yardLine: 25,
      playType: 'run',
      result: 'gain',
      yardsGained: 6,
      playerId: rusher.id,
      description: 'Run for 6 yards',
      teamId: game.homeTeamId,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('saves none of it: the game is not completed and the standings do not move', async () => {
    const before = await homeRecord();
    vi.spyOn(LiveGameStatsService.prototype, 'calculatePlayerStatsFromPlays').mockRejectedValue(
      new Error('connection lost')
    );

    await expect(finalizeGame(game.id, { home: 21, away: 14 }, db)).rejects.toThrow(
      'connection lost'
    );

    const [saved] = await db.select().from(games).where(eq(games.id, game.id));
    expect(saved!.status).toBe('scheduled');
    expect(await homeRecord()).toEqual(before);
  });
});
