import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';

import { adminForTest } from '@admin/server/testing/adminForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { signInForTest } from '@game/server/testing/testSession';

const ADMIN = '7a1c2b3a-0000-4000-8000-00000000ad11';
const PLAYER = '7a1c2b3a-0000-4000-8000-00000000ad12';

describe('an admin action', () => {
  const change = vi.fn();
  const action = adminAction(z.object({ email: z.string() }), change);

  beforeEach(async () => {
    const db = await openServerTestDatabase({ seed: false });
    await adminForTest(db, ADMIN);
    await signUpForTest(db, PLAYER);
  });

  it('answers not found to a stranger and to a player, without changing anything', async () => {
    expect(await action({ email: 'a@b.co' })).toEqual({ ok: false, error: 'not_found' });
    signInForTest(PLAYER);
    expect(await action({ email: 'a@b.co' })).toEqual({ ok: false, error: 'not_found' });
    expect(change).not.toHaveBeenCalled();
  });

  it("runs an admin's change and answers its data", async () => {
    signInForTest(ADMIN);
    change.mockResolvedValue('done');

    expect(await action({ email: 'a@b.co' })).toEqual({ ok: true, data: 'done' });
    expect(change).toHaveBeenCalledWith(expect.objectContaining({ userId: ADMIN }), {
      email: 'a@b.co',
    });
  });

  it('answers bad input and a refusal without failing', async () => {
    signInForTest(ADMIN);
    expect(await action({ email: 1 } as never)).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });

    change.mockRejectedValue(new AdminRefusal('not_allowed', 'This invite was revoked.'));
    expect(await action({ email: 'a@b.co' })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'This invite was revoked.',
    });
  });
});
