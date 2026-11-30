import { injuries } from '@endzone/database/schema/injuries';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { closeWeekInjuries } from './closeWeekInjuries';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { careerForInjuries, hurtInWeek, injuryForTest } from '../../testing/injuriesForTest';
import { initTestDatabase, type Database } from '../../testing/testDatabase';

let db: Database;
let career: Awaited<ReturnType<typeof careerForInjuries>>['career'];
let playerIds: string[];

const rowOf = async (playerId: string) =>
  (await db.select().from(injuries).where(eq(injuries.playerId, playerId)))[0]!;

beforeEach(async () => {
  db = await initTestDatabase();
  ({ career, playerIds } = await careerForInjuries(db));
  await hurtInWeek(db, career, 3, [
    injuryForTest(playerIds[0]!, { weeks: 2 }),
    injuryForTest(playerIds[1]!, { weeks: null, name: 'torn ACL' }),
  ]);
});

describe('closeWeekInjuries', () => {
  it('does not count the week the injury happened in, takes one week off the next and heals after the last', async () => {
    await closeWeekInjuries(db, career.id, 3);
    expect(await rowOf(playerIds[0]!)).toMatchObject({ weeksLeft: 2, status: 'open' });

    await closeWeekInjuries(db, career.id, 4);
    expect(await rowOf(playerIds[0]!)).toMatchObject({ weeksLeft: 1, status: 'open' });

    expect(await closeWeekInjuries(db, career.id, 5)).toEqual({ counted: 1, healed: 1 });
    expect(await rowOf(playerIds[0]!)).toMatchObject({ weeksLeft: 0, status: 'healed' });
  });

  it('takes one week off when the same week is closed twice', async () => {
    await closeWeekInjuries(db, career.id, 4);
    await closeWeekInjuries(db, career.id, 4);

    expect(await rowOf(playerIds[0]!)).toMatchObject({ weeksLeft: 1, countedWeek: 4 });
  });

  it('counts a bye week and the playoff weeks like any other', async () => {
    await closeWeekInjuries(db, career.id, 4);
    await closeWeekInjuries(db, career.id, 19);

    expect(await rowOf(playerIds[0]!)).toMatchObject({ weeksLeft: 0, status: 'healed' });
  });

  it('leaves a season-ending injury alone', async () => {
    await closeWeekInjuries(db, career.id, 6);

    expect(await rowOf(playerIds[1]!)).toMatchObject({
      seasonEnding: true,
      status: 'open',
      weeksLeft: 0,
    });
  });

  it('leaves another career alone', async () => {
    const other = await careerSeasonForTest(db, 'team-cin');

    await closeWeekInjuries(db, other.id, 8);

    expect(await rowOf(playerIds[0]!)).toMatchObject({ weeksLeft: 2 });
  });
});
