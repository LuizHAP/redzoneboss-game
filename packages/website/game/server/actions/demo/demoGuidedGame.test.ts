import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { demoKickoff } from './demoKickoff';
import { demoSnap } from './demoSnap';
import { startDemo } from './startDemo';

import { readGuidedGame } from '@game/server/data/guidedGame/readGuidedGame';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { requestAddressForTest } from '@game/server/testing/testRequestAddress';

vi.mock(
  'next/headers',
  async () => (await import('@game/server/testing/testRequestAddress')).testNextHeadersModule
);

const ACCOUNT = '00000000-0000-4000-8000-0000000000c1';

describe('an account created after a demo', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    requestAddressForTest('198.51.100.30');
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  it('still gets the guided first game, and the demo left the users table as it was', async () => {
    const before = await db.select().from(users);

    const started = await startDemo();
    if (!started.ok) throw new Error('refused');
    const { gameId, situation } = started.data;
    const kicked = await demoKickoff({ gameId, situation, receivingTeam: 'home', snap: 0 });
    if (!kicked.ok) throw new Error('refused');
    await demoSnap({ gameId, situation: kicked.data.situation, playType: 'auto', snap: 1 });
    await signUpForTest(db, ACCOUNT);

    expect(
      await db
        .select()
        .from(users)
        .where(sql`${users.id} <> ${ACCOUNT}`)
    ).toEqual(before);
    expect(await readGuidedGame(ACCOUNT)).toBe('due');
  });
});
