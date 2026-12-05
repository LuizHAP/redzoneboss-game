import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { demoGate } from './demoGate';

import { makeAdminForTest } from '@game/server/testing/adminForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { closeDemoForTest } from '@game/server/testing/testDemoFlag';
import { signInForTest, testSupabaseServerModule } from '@game/server/testing/testSession';

const ADMIN = '00000000-0000-4000-8000-0000000000a1';
const PLAYER = '00000000-0000-4000-8000-0000000000b1';

describe('demoGate', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    await signUpForTest(db, ADMIN);
    await makeAdminForTest(db, ADMIN);
    await signUpForTest(db, PLAYER);
  });

  it('is open to a visitor while the flag is on, without reading a session', async () => {
    const readSession = vi.spyOn(testSupabaseServerModule, 'createClient');

    await expect(demoGate()).resolves.toBe(true);

    expect(readSession).not.toHaveBeenCalled();
    readSession.mockRestore();
  });

  it('is closed to a visitor while the flag is off', async () => {
    closeDemoForTest();

    await expect(demoGate()).resolves.toBe(false);
  });

  it('is closed to a signed-in player who is not an admin while the flag is off', async () => {
    closeDemoForTest();
    signInForTest(PLAYER);

    await expect(demoGate()).resolves.toBe(false);
  });

  it('is open to an admin while the flag is off', async () => {
    closeDemoForTest();
    signInForTest(ADMIN);

    await expect(demoGate()).resolves.toBe(true);
  });
});
