import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { requireAdmin } from './requireAdmin';
import { verifyAdmin } from './verifyAdmin';

import { adminForTest } from '@admin/server/testing/adminForTest';
import { inviteForTest } from '@game/server/testing/inviteForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { signInForTest } from '@game/server/testing/testSession';

const ADMIN = '7a1c2b3a-0000-4000-8000-00000000ad01';
const PLAYER = '7a1c2b3a-0000-4000-8000-00000000ad02';
const NOT_FOUND = expect.objectContaining({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' });

describe('the verified admin', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
    await adminForTest(db, ADMIN);
    await signUpForTest(db, PLAYER);
  });

  it('is nobody without a session, and an admin page answers not found', async () => {
    expect(await verifyAdmin()).toBeNull();
    await expect(requireAdmin()).rejects.toEqual(NOT_FOUND);
  });

  it('is nobody for an invited player who is not on the admin list', async () => {
    await inviteForTest(db, PLAYER);
    signInForTest(PLAYER);

    expect(await verifyAdmin()).toBeNull();
    await expect(requireAdmin()).rejects.toEqual(NOT_FOUND);
  });

  it('is the admin the session names', async () => {
    signInForTest(ADMIN);

    const expected = { userId: ADMIN, email: `${ADMIN}@example.test`, name: null };
    expect(await verifyAdmin()).toEqual(expected);
    expect(await requireAdmin()).toEqual(expected);
  });
});
