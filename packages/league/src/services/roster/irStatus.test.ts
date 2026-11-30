import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { injuries } from '@endzone/database/schema/injuries';
import { seasons } from '@endzone/database/schema/seasons';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { createRosterService } from './createRosterService';
import { RosterValidationError } from './rosterService';
import { careerForInjuries, hurtInWeek, injuryForTest } from '../../testing/injuriesForTest';
import { initTestDatabase, type Database } from '../../testing/testDatabase';

let db: Database;
let career: Awaited<ReturnType<typeof careerForInjuries>>['career'];
let playerIds: string[];

const service = () => createRosterService(db, { careerId: career.id });
const rowOf = async (playerId: string) =>
  (await db.select().from(injuries).where(eq(injuries.playerId, playerId)))[0]!;
const setWeek = (week: number) =>
  db.update(seasons).set({ currentWeek: week }).where(eq(seasons.id, career.seasonId));

beforeEach(async () => {
  db = await initTestDatabase();
  ({ career, playerIds } = await careerForInjuries(db));
  await hurtInWeek(db, career, 2, [injuryForTest(playerIds[0]!, { weeks: 6 })]);
});

describe('moving a player to and from injured reserve', () => {
  it('refuses a healthy player', async () => {
    await expect(
      service().updatePlayerStatus(playerIds[1]!, career.teamId, 'injured_reserve')
    ).rejects.toThrow('Only an injured player can be placed on injured reserve.');
  });

  it('places a hurt player and records the week once', async () => {
    await setWeek(3);
    await service().updatePlayerStatus(playerIds[0]!, career.teamId, 'injured_reserve');

    expect(await rowOf(playerIds[0]!)).toMatchObject({ irWeek: 3 });
    const [moved] = await db
      .select()
      .from(careerPlayers)
      .where(and(eq(careerPlayers.careerId, career.id), eq(careerPlayers.playerId, playerIds[0]!)));
    expect(moved?.status).toBe('injured_reserve');
  });

  it('refuses the activation while the injury is open and says how many weeks are left', async () => {
    await service().updatePlayerStatus(playerIds[0]!, career.teamId, 'injured_reserve');

    await expect(
      service().updatePlayerStatus(playerIds[0]!, career.teamId, 'active')
    ).rejects.toThrow("Can't activate yet: 6 weeks left on the injury.");
  });

  it('refuses a healed player until four weeks after the placement, then accepts him', async () => {
    await setWeek(5);
    await service().updatePlayerStatus(playerIds[0]!, career.teamId, 'injured_reserve');
    await db
      .update(injuries)
      .set({ status: 'healed', weeksLeft: 0 })
      .where(eq(injuries.playerId, playerIds[0]!));
    await setWeek(7);

    await expect(
      service().updatePlayerStatus(playerIds[0]!, career.teamId, 'active')
    ).rejects.toBeInstanceOf(RosterValidationError);
    await expect(
      service().updatePlayerStatus(playerIds[0]!, career.teamId, 'active')
    ).rejects.toThrow("Can't activate yet: 2 more weeks on IR.");

    await setWeek(9);
    await service().updatePlayerStatus(playerIds[0]!, career.teamId, 'active');
  });

  it('leaves a base-roster scope alone', async () => {
    const base = createRosterService(db);

    await expect(
      base.updatePlayerStatus(playerIds[1]!, career.teamId, 'injured_reserve')
    ).resolves.toBeDefined();
  });
});
