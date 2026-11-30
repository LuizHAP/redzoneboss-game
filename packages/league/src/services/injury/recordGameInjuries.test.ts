import { injuries } from '@endzone/database/schema/injuries';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { recordGameInjuries } from './recordGameInjuries';
import { careerForInjuries, gameOfWeek, injuryForTest } from '../../testing/injuriesForTest';
import { initTestDatabase, type Database } from '../../testing/testDatabase';

let db: Database;

beforeEach(async () => {
  db = await initTestDatabase();
});

describe('recordGameInjuries', () => {
  it('writes the injuries of a career game once, however often the game is finalized', async () => {
    const { career, playerIds } = await careerForInjuries(db);
    const game = await gameOfWeek(db, career.seasonId, 2);
    const list = [injuryForTest(playerIds[0]!), injuryForTest(playerIds[1]!, { weeks: null })];

    expect(await recordGameInjuries(db, game.id, list)).toEqual({ written: 2 });
    expect(await recordGameInjuries(db, game.id, list)).toEqual({ written: 0 });

    const rows = await db.select().from(injuries).where(eq(injuries.gameId, game.id));
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ careerId: career.id, week: 2, countedWeek: 2 });
  });

  it('writes none for a season with no career', async () => {
    const db2 = await initTestDatabase();
    const { rows } = (await db2.execute(
      `select id from games where season_id in (select id from seasons where career_id is null) limit 1` as never
    )) as unknown as { rows: Array<{ id: string }> };

    expect(await recordGameInjuries(db2, rows[0]!.id, [injuryForTest('p')])).toEqual({
      written: 0,
    });
  });

  it('writes none when there is nothing to write', async () => {
    const { career } = await careerForInjuries(db);
    const game = await gameOfWeek(db, career.seasonId, 2);

    expect(await recordGameInjuries(db, game.id, [])).toEqual({ written: 0 });
  });
});
