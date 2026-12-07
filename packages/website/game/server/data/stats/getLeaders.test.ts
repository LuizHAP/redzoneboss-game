import { players } from '@endzone/database/schema/players';
import { playerStats } from '@endzone/database/schema/playerStats';
import type { Database } from '@endzone/database/types';
import { and, asc, eq, ne } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getLeaders } from './getLeaders';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

describe('the stat leaders', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  const idsAt = (position: 'QB' | 'K', onTeam: string | null, otherTeamId?: string) =>
    db
      .select({ id: players.id })
      .from(players)
      .where(
        and(
          eq(players.position, position),
          onTeam !== null ? eq(players.teamId, onTeam) : ne(players.teamId, otherTeamId!)
        )
      )
      .orderBy(asc(players.id))
      .limit(2);

  it('hold every player with the stat and their teams, for the default category', async () => {
    const player = await teamPlayerForTest(db);
    const passers = await idsAt('QB', null, player.teamId);
    for (const [index, passer] of passers.entries()) {
      await db.insert(playerStats).values({
        playerId: passer.id,
        seasonId: player.career.seasonId,
        gamesPlayed: 1,
        passingYards: 300 - index,
      });
    }

    const leaders = await getLeaders(player, 'passingYards');

    expect(leaders?.category).toBe('passingYards');
    expect(leaders?.rows.length).toBeGreaterThanOrEqual(2);
    const first = leaders!.rows[0]!;
    expect(leaders?.teams[first.teamId!]).toMatchObject({ abbreviation: expect.any(String) });
  });

  it("names the coach's kicker as his player in Field Goals", async () => {
    const player = await teamPlayerForTest(db);
    const [kicker] = await idsAt('K', player.teamId);
    await db.insert(playerStats).values({
      playerId: kicker!.id,
      seasonId: player.career.seasonId,
      gamesPlayed: 1,
      fieldGoalsMade: 2,
      fieldGoalsAttempted: 3,
    });

    const leaders = await getLeaders(player, 'fieldGoalsMade');

    expect(leaders?.ownPlayerId).toBe(kicker!.id);
    expect(leaders?.rows.find((row) => row.playerId === kicker!.id)).toMatchObject({
      teamId: player.teamId,
      position: 'K',
    });
  });
});
