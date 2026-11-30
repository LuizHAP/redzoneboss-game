import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { loadHubSnapshot } from './hubSnapshotService';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { hurtInWeek, injuryForTest } from '../../testing/injuriesForTest';
import { rowsForTest } from '../../testing/rowsForTest';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
});

async function strengthOf(teamId: string, seasonId: string) {
  const hub = await loadHubSnapshot(db, teamId, seasonId);
  const card = hub!.weekCard as unknown as {
    game: { home: { team: { id: string } } };
    strength: { home: number; away: number };
  };
  return card.game.home.team.id === teamId ? card.strength.home : card.strength.away;
}

describe('the Central matchup strength and injuries', () => {
  it("leaves the coach's hurt starting QB out of the lineup strength", async () => {
    const career = await careerSeasonForTest(db, 'team-gb');
    const before = await strengthOf('team-gb', career.seasonId);
    const [qb] = await rowsForTest<{ id: string }>(
      db,
      sql`select id from players where career_id is null and team_id = 'team-gb' and position = 'QB' order by overall_rating desc limit 1`
    );
    await db.execute(
      sql`update career_players
          set overall_rating = case when player_id = ${qb!.id} then 99 else 30 end,
              is_starter = (player_id = ${qb!.id})
          where career_id = ${career.id} and player_id in (
            select id from players where team_id = 'team-gb' and position = 'QB'
          )`
    );
    const marked = await strengthOf('team-gb', career.seasonId);

    await hurtInWeek(db, career, 1, [injuryForTest(qb!.id, { position: 'QB', weeks: 5 })]);
    const hurt = await strengthOf('team-gb', career.seasonId);

    expect(before).toBe(marked);
    expect(hurt).toBeLessThan(marked);
  });
});
