import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { careerPressQuestions } from '@endzone/database/schema/careerPress';
import { careers } from '@endzone/database/schema/careers';
import { games } from '@endzone/database/schema/games';
import { players } from '@endzone/database/schema/players';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq, isNull } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { restartCareerWithTeam } from './restartCareerWithTeam';
import { accountForTest } from '../../testing/accountForTest';
import { careerWithEverythingForTest } from '../../testing/careerWithEverythingForTest';
import { countRowsForTest } from '../../testing/countRowsForTest';

const USER = '5c1a0000-0000-4000-8000-0000000000a1';
const OTHER = '5c1a0000-0000-4000-8000-0000000000b2';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, USER);
  await accountForTest(db, OTHER);
});

describe('restartCareerWithTeam', () => {
  it('leaves one fresh active career with the given team and nothing of the old ones', async () => {
    await careerWithEverythingForTest(db, OTHER, 'team-buf');
    const baseline = await countRowsForTest(db);
    const { active, ended } = await careerWithEverythingForTest(db, USER, 'team-gb');

    const { deleted, career } = await restartCareerWithTeam(db, USER, 'team-gb');

    expect(deleted).toMatchObject({ careersDeleted: 2, active: { careerId: active.id } });
    const owned = await db.select().from(careers).where(eq(careers.userId, USER));
    expect(owned).toEqual([
      expect.objectContaining({ id: career.id, status: 'active', teamId: 'team-gb' }),
    ]);
    expect([active.id, ended.id]).not.toContain(career.id);
    const [season] = await db.select().from(seasons).where(eq(seasons.careerId, career.id));
    expect(season).toMatchObject({ id: career.seasonId, status: 'regular', currentWeek: 1 });
    const own = await db.select().from(games).where(eq(games.seasonId, career.seasonId));
    const base = await db.select().from(games).where(eq(games.seasonId, 'season-2026'));
    expect(own).toHaveLength(base.length);
    expect(own.filter((game) => game.status !== 'scheduled')).toEqual([]);
    const roster = await db
      .select()
      .from(careerPlayers)
      .where(eq(careerPlayers.careerId, career.id));
    const leaguePlayers = await db
      .select({ id: players.id })
      .from(players)
      .where(isNull(players.careerId));
    expect(roster).toHaveLength(leaguePlayers.length);
    const press = await db
      .select()
      .from(careerPressQuestions)
      .where(eq(careerPressQuestions.careerId, career.id));
    expect(press).toHaveLength(1);
    expect(press[0]).toMatchObject({ status: 'pending', kind: 'first_game' });

    const after = await countRowsForTest(db);
    expect(after.careers).toBe(baseline.careers! + 1);
    expect(after.draft_picks).toBe(baseline.draft_picks);
    expect(after.career_trades).toBe(baseline.career_trades);
    expect(after.career_game_points).toBe(baseline.career_game_points);
  });

  it('keeps the old career whole when the new one cannot start', async () => {
    await careerWithEverythingForTest(db, USER, 'team-gb');
    const before = await countRowsForTest(db);

    await expect(restartCareerWithTeam(db, USER, 'team-unknown')).rejects.toThrow();

    expect(await countRowsForTest(db)).toEqual(before);
  });
});
