import { games, teamGameStats } from '@endzone/database/schema/games';
import { teamStats } from '@endzone/database/schema/seasons';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { getTeamStats } from './getTeamStats';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

describe("a team's statistics", () => {
  it("are its record and the season's totals of its games", async () => {
    const db = await openServerTestDatabase();
    const [game] = await db.select().from(games).where(eq(games.week, 1)).limit(1);
    const teamId = game!.homeTeamId;
    await db.update(games).set({ status: 'completed' }).where(eq(games.id, game!.id));
    await db.insert(teamGameStats).values({
      id: 'team-game-stats-1',
      gameId: game!.id,
      teamId,
      totalYards: 380,
      passingYards: 250,
      rushingYards: 130,
      thirdDownConversions: 5,
      thirdDownAttempts: 12,
    });

    const details = await getTeamStats('season-2026', teamId);

    expect(details?.team.id).toBe(teamId);
    expect(details?.seasonStats).toEqual(
      await db.select().from(teamStats).where(eq(teamStats.teamId, teamId))
    );
    expect(details?.aggregateStats).toMatchObject({
      totalYards: 380,
      passingYards: 250,
      rushingYards: 130,
      thirdDownConversions: 5,
      thirdDownAttempts: 12,
      gamesPlayed: 1,
    });
  });

  it('are none for a team the league does not have', async () => {
    await openServerTestDatabase();

    expect(await getTeamStats('season-2026', 'team-nowhere')).toBeNull();
  });
});
