import { players } from '@endzone/database/schema/players';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { DrizzlePlayerRepository } from './drizzlePlayerRepository';
import { startCareer } from '../../services/career/startCareer';
import { createRosterService } from '../../services/roster/createRosterService';
import { accountForTest } from '../../testing/accountForTest';
import { BASE_ROSTER } from '../roster/rosterOf';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
});

async function career(userId: string) {
  return startCareer(db, await accountForTest(db, userId), 'team-cin');
}

describe("a career's roster changes", () => {
  it('stay in that career: the base roster, the shared player row and another career are untouched', async () => {
    const one = await career('5c1a0000-0000-4000-8000-0000000000c1');
    const two = await career('5c1a0000-0000-4000-8000-0000000000c2');
    const [player] = await db.select().from(players).where(eq(players.teamId, 'team-cin')).limit(1);

    await createRosterService(db, { careerId: one.id }).updatePlayerStatus(
      player!.id,
      'team-cin',
      'inactive'
    );

    const inOne = await new DrizzlePlayerRepository(db, { careerId: one.id }).findById(player!.id);
    const inTwo = await new DrizzlePlayerRepository(db, { careerId: two.id }).findById(player!.id);
    const inBase = await new DrizzlePlayerRepository(db, BASE_ROSTER).findById(player!.id);
    expect(inOne?.status).toBe('inactive');
    expect(inTwo?.status).toBe(player!.status);
    expect(inBase?.status).toBe(player!.status);
    expect((await db.select().from(players).where(eq(players.id, player!.id)))[0]).toEqual(player);
  });

  it("list a team's players by the career's team", async () => {
    const one = await career('5c1a0000-0000-4000-8000-0000000000c3');
    const repo = new DrizzlePlayerRepository(db, { careerId: one.id });
    const [player] = await repo.findByTeam('team-cin');

    await repo.update(player!.id, { teamId: 'team-buf' });

    expect((await repo.findByTeam('team-buf')).map((row) => row.id)).toContain(player!.id);
    expect((await repo.findByTeam('team-cin')).map((row) => row.id)).not.toContain(player!.id);
    expect(
      (await new DrizzlePlayerRepository(db).findByTeam('team-cin')).map((row) => row.id)
    ).toContain(player!.id);
  });
});

describe("a team's roster read", () => {
  it('comes in name order whatever the rows were last written', async () => {
    const one = await career('5c1a0000-0000-4000-8000-0000000000c4');
    const repo = new DrizzlePlayerRepository(db, { careerId: one.id });
    const before = await repo.findByTeam('team-cin');
    await repo.update(before[0]!.id, { status: 'inactive' });
    await repo.update(before[0]!.id, { status: 'active' });

    const names = (await repo.findByTeam('team-cin')).map((p) => `${p.lastName} ${p.firstName}`);

    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });
});
