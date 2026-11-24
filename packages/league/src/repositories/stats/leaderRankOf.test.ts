import { players } from '@endzone/database/schema/players';
import { playerStats } from '@endzone/database/schema/playerStats';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { leaderRankOf } from './leaderRankOf';
import { leaderCategoriesOf } from '../../domains/playerPage/leaderCategories';
import { startCareer } from '../../services/career/startCareer';
import type { ActiveCareer } from '../../services/career/types';
import { playerStatsTrackerService } from '../../services/playerStatsTracker/playerStatsTracker';
import { accountForTest } from '../../testing/accountForTest';

let db: Database;
let career: ActiveCareer;
let backs: string[];
let kickers: string[];
const [rushingYards, , , receivingTouchdowns] = leaderCategoriesOf('RB');
const [fieldGoals] = leaderCategoriesOf('K');
const scope = () => ({ careerId: career.id });

async function idsOf(position: 'RB' | 'K', count: number) {
  const rows = await db
    .select({ id: players.id })
    .from(players)
    .where(and(eq(players.position, position), inArray(players.teamId, ['team-det', 'team-sf'])))
    .orderBy(desc(players.overallRating))
    .limit(count);
  return rows.map((row) => row.id);
}

beforeAll(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  career = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-000000000103'),
    'team-det'
  );
  backs = await idsOf('RB', 4);
  kickers = await idsOf('K', 2);
  const line = (playerId: string, stats: object) => ({
    playerId,
    seasonId: career.seasonId,
    gamesPlayed: 8,
    ...stats,
  });
  await db
    .insert(playerStats)
    .values([
      line(backs[0]!, { rushingYards: 1078, receivingTouchdowns: 1 }),
      line(backs[1]!, { rushingYards: 898 }),
      line(backs[2]!, { rushingYards: 600 }),
      line(backs[3]!, { rushingYards: 600 }),
      line(kickers[0]!, { fieldGoalsMade: 12, fieldGoalsAttempted: 13 }),
      line(kickers[1]!, { fieldGoalsMade: 12, fieldGoalsAttempted: 15 }),
    ]);
});

describe('leaderRankOf', () => {
  it('ranks a player where the leaders view lists him, with the leader and his total', async () => {
    const rank = await leaderRankOf(db, scope(), career.seasonId, backs[1]!, rushingYards!);

    expect(rank).toEqual({
      category: 'rushingYards',
      value: 898,
      rank: 2,
      ranked: 4,
      leader: { id: backs[0], name: expect.any(String), value: 1078 },
    });
  });

  it('breaks a tie in the same name order as the Standings "Players" tab', async () => {
    const leaders = await playerStatsTrackerService.getTopStatLeaders(db, career.seasonId, 10);
    const listed = leaders.rushingYards.map((leader) => leader.playerId);

    for (const id of backs) {
      const rank = await leaderRankOf(db, scope(), career.seasonId, id, rushingYards!);
      expect(rank?.rank).toBe(listed.indexOf(id) + 1);
    }
  });

  it('breaks kickers level on field goals made by attempts, among kickers only', async () => {
    const leaders = await playerStatsTrackerService.getTopStatLeaders(db, career.seasonId, 10);
    const listed = leaders.fieldGoalsMade.map((leader) => leader.playerId);

    const rank = await leaderRankOf(db, scope(), career.seasonId, kickers[0]!, fieldGoals!);

    expect(rank).toMatchObject({ rank: listed.indexOf(kickers[0]!) + 1, ranked: 2 });
    expect(rank?.leader.id).toBe(kickers[1]);
  });

  it('has no rank in a category where the player has none of the stat', async () => {
    expect(
      await leaderRankOf(db, scope(), career.seasonId, backs[1]!, receivingTouchdowns!)
    ).toBeNull();
  });
});
