import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { and, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { getRankings } from './getRankings';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

describe('the league rankings', () => {
  it('rank every team by record, with its win percentage and point differential', async () => {
    const db = await openServerTestDatabase();
    const [season] = await db.select().from(seasons);
    const [leader] = await db.select().from(teamStats).limit(1);
    await db
      .update(teamStats)
      .set({ wins: 3, losses: 1, pointsFor: 90, pointsAgainst: 30 })
      .where(and(eq(teamStats.teamId, leader!.teamId), eq(teamStats.seasonId, season!.id)));

    const rankings = await getRankings(season!.id);

    expect(rankings).toHaveLength(32);
    expect(rankings[0]).toMatchObject({
      teamId: leader!.teamId,
      rank: 1,
      winPercentage: '75.0',
      pointDifferential: 60,
    });
    expect(rankings.map((team) => team.rank)).toEqual(rankings.map((_, index) => index + 1));
  });
});
