import { games, plays } from '@endzone/database/schema/games';
import { injuries } from '@endzone/database/schema/injuries';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, gt, lte, or } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { playWeeksForTest } from '../../testing/playWeeksForTest';
import { loadWeekRosters } from '../backgroundGameSimulation/weekRosters/weekRosters';

let db: Database;
let career: Awaited<ReturnType<typeof playWeeksForTest>>;
let currentWeek: number;

beforeAll(async () => {
  db = await createTestDatabase();
  career = await playWeeksForTest(db, 8);
  const [season] = await db.select().from(seasons).where(eq(seasons.id, career.seasonId));
  currentWeek = season!.currentWeek!;
}, 900_000);

describe('a played career and the weeks its injuries cost', () => {
  it('hurts players across the league and takes one week off per closed week', async () => {
    const rows = await db.select().from(injuries).where(eq(injuries.careerId, career.id));
    const timed = rows.filter((row) => !row.seasonEnding);

    expect(timed.length).toBeGreaterThan(20);
    for (const row of timed) {
      const counted = Math.max(0, Math.min(row.weeksOut, currentWeek - 1 - row.week));
      expect(row.weeksLeft).toBe(row.weeksOut - counted);
      expect(row.status).toBe(row.weeksLeft === 0 ? 'healed' : 'open');
    }
  });

  it('keeps a hurt player out of the next rosters and out of his own games plays', async () => {
    const open = await db
      .select()
      .from(injuries)
      .where(and(eq(injuries.careerId, career.id), eq(injuries.status, 'open')));
    expect(open.length).toBeGreaterThan(0);
    for (const row of open.slice(0, 12)) {
      const rosters = await loadWeekRosters(db, career.seasonId, [row.teamId]);
      expect(rosters.activeByTeam.get(row.teamId)!.map((p) => p.id)).not.toContain(row.playerId);
    }

    const mine = await db
      .select()
      .from(injuries)
      .where(and(eq(injuries.careerId, career.id), eq(injuries.teamId, career.teamId)));
    for (const row of mine.filter((r) => !r.seasonEnding)) {
      const out = await db
        .select({ id: plays.id })
        .from(plays)
        .innerJoin(games, eq(games.id, plays.gameId))
        .where(
          and(
            eq(games.seasonId, career.seasonId),
            gt(games.week, row.week),
            lte(games.week, row.week + row.weeksOut),
            or(
              eq(plays.playerId, row.playerId),
              eq(plays.secondaryPlayerId, row.playerId),
              eq(plays.defensivePlayerId, row.playerId)
            )
          )
        );
      expect(out).toEqual([]);
    }
  });
});
