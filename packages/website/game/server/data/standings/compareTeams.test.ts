import { games } from '@endzone/database/schema/games';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { compareTeams } from './compareTeams';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

describe('two teams compared', () => {
  it('are both teams with their records and their games against each other', async () => {
    const db = await openServerTestDatabase();
    const [game] = await db.select().from(games).where(eq(games.week, 1)).limit(1);
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 27, awayScore: 20 })
      .where(eq(games.id, game!.id));

    const comparison = await compareTeams(game!.seasonId, game!.awayTeamId, game!.homeTeamId);

    expect(comparison?.team1).toMatchObject({ id: game!.awayTeamId, stats: { wins: 0 } });
    expect(comparison?.team2.id).toBe(game!.homeTeamId);
    expect(comparison?.headToHead).toMatchObject({ team1Wins: 0, team2Wins: 1, ties: 0 });
    expect(comparison?.headToHead.games.map((played) => played.id)).toContain(game!.id);
  });

  it('are none when the league does not have one of them', async () => {
    const db = await openServerTestDatabase();
    const [game] = await db.select().from(games).limit(1);

    expect(await compareTeams(game!.seasonId, game!.homeTeamId, 'team-nowhere')).toBeNull();
  });
});
