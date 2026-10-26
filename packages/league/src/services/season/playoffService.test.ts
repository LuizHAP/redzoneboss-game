import { games } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, isNotNull } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { PlayoffService } from './playoffService';
import { careerSeasonForTest, recordsForTest } from '../../testing/careerSeasonForTest';

let db: Database;
let seasonId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  seasonId = (await careerSeasonForTest(db)).seasonId;
  await recordsForTest(db, seasonId);
});

describe('PlayoffService', () => {
  it('projects 7 seeds per conference from the standings before the playoffs', async () => {
    const seeding = await new PlayoffService(db).calculatePlayoffSeeding(seasonId);

    for (const conference of [seeding.afc, seeding.nfc]) {
      expect(conference.seeding.map((team) => team.seed)).toEqual([1, 2, 3, 4, 5, 6, 7]);
      expect(conference.divisionWinners).toHaveLength(4);
      expect(conference.wildCards).toHaveLength(3);
    }
  });

  it('keeps the recorded seeds once the playoffs started, whatever the records say later', async () => {
    const service = new PlayoffService(db);
    const before = await service.generatePlayoffBracket(seasonId);
    await db.execute(`update team_stats set wins = 0 where season_id = '${seasonId}'`);

    const after = await service.calculatePlayoffSeeding(seasonId);

    expect(after.afc.seeding.map((team) => team.abbreviation)).toEqual(
      before.afcSeeding.map((team) => team.abbreviation)
    );
  });

  it('generates the Wild Card round through the season stage, once', async () => {
    const service = new PlayoffService(db);

    expect((await service.generatePlayoffBracket(seasonId)).playoffGamesGenerated).toBe(6);
    expect((await service.generatePlayoffBracket(seasonId)).playoffGamesGenerated).toBe(0);
    const scheduled = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), isNotNull(games.playoffRound)));
    expect(scheduled).toHaveLength(6);
  });
});
