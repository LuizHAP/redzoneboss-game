import { teams } from '@endzone/database/schema/schema';
import { prepareTeamRoster } from '@endzone/league/services/instantGame/prepareTeamRoster';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { beforeAll, describe, expect, it } from 'vitest';

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let teamId: string;

beforeAll(async () => {
  db = await initTestDatabase();
  teamId = (await db.select({ id: teams.id }).from(teams).limit(1))[0]!.id;
});

// Every game drew each player's attributes again, so a player never played two games the same, and
// the OVR analysis couldn't show what the game plays with.
describe('a team roster for the simulation', () => {
  it('gives each player the same attributes every time it is built', async () => {
    const attributesById = async () =>
      Object.fromEntries(
        (await prepareTeamRoster(db, teamId)).players.map((player) => [
          player.id,
          player.attributes,
        ])
      );

    const first = await attributesById();

    expect(Object.keys(first).length).toBeGreaterThan(40);
    expect(await attributesById()).toEqual(first);
  });
});
