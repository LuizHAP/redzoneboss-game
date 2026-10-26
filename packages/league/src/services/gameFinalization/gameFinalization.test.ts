import {
  games,
  playerStats,
  players,
  plays,
  seasons,
  teamGameStats,
} from '@endzone/database/schema/schema';
import type { Game } from '@endzone/database/schema/schema';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { finalizeGame } from './gameFinalization';

let db: Database;
let game: Game;
let rusherId: string;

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
  rusherId = (
    await db.select().from(players).where(eq(players.teamId, game.homeTeamId)).limit(1)
  )[0]!.id;
  await db.insert(plays).values({
    id: 'finalization-play',
    gameId: game.id,
    quarter: 1,
    time: '15:00',
    down: 1,
    distance: 10,
    yardLine: 25,
    playType: 'run',
    result: 'gain',
    yardsGained: 6,
    playerId: rusherId,
    description: 'Run for 6 yards',
    teamId: game.homeTeamId,
  });
});

const rusherSeason = () =>
  db
    .select()
    .from(playerStats)
    .where(and(eq(playerStats.playerId, rusherId), eq(playerStats.seasonId, game.seasonId)));

describe('finalizing a game', () => {
  it("adds a regular-season game's plays to the players' season totals", async () => {
    await finalizeGame(game.id, { home: 21, away: 14 }, db);

    expect((await rusherSeason())[0]).toMatchObject({ gamesPlayed: 1, rushingYards: 6 });
  });

  // Playoff games counted toward the season totals the offseason reads as games played.
  it("keeps a playoff game's plays out of the season totals, in its box score only", async () => {
    await db.update(games).set({ playoffRound: 'wild_card' }).where(eq(games.id, game.id));

    await finalizeGame(game.id, { home: 21, away: 14 }, db);

    expect(await rusherSeason()).toEqual([]);
    expect(
      await db.select().from(teamGameStats).where(eq(teamGameStats.gameId, game.id))
    ).toHaveLength(2);
  });
});
