import { gameInvites } from '@endzone/database/schema/gameInvites';
import { welcomeEmails } from '@endzone/database/schema/welcomeEmails';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resendWelcome } from './resendWelcome';
import { revokeInvite } from './revokeInvite';

import { adminForTest } from '@admin/server/testing/adminForTest';
import { requirePlayer } from '@game/server/session/requirePlayer';
import { inviteForTest } from '@game/server/testing/inviteForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { closeGameForTest } from '@game/server/testing/testGameFlag';
import { signInForTest } from '@game/server/testing/testSession';

const ADMIN = '7a1c2b3a-0000-4000-8000-00000000ad31';
const PLAYER = '7a1c2b3a-0000-4000-8000-00000000ad32';
const PLAYER_EMAIL = `${PLAYER}@example.test`;

const fetchMock = vi.fn<typeof fetch>();

describe('resending and revoking an invite', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
    await adminForTest(db, ADMIN);
    await signUpForTest(db, PLAYER);
    await inviteForTest(db, PLAYER);
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('RESEND_API_KEY', 're_test');
    fetchMock.mockResolvedValue(new Response('{"data":[{"id":"rs-9"}]}', { status: 200 }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('sends one more welcome email to an active invite and records it', async () => {
    signInForTest(ADMIN);

    expect(await resendWelcome({ email: PLAYER_EMAIL })).toEqual({
      ok: true,
      data: { status: 'sent' },
    });
    expect(
      await db
        .select({ status: welcomeEmails.status, providerId: welcomeEmails.providerId })
        .from(welcomeEmails)
    ).toEqual([{ status: 'sent', providerId: 'rs-9' }]);
  });

  it('refuses to resend to a revoked or unknown email, sending nothing', async () => {
    signInForTest(ADMIN);
    await revokeInvite({ email: PLAYER_EMAIL });

    expect(await resendWelcome({ email: PLAYER_EMAIL })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
    expect(await resendWelcome({ email: 'nobody@example.com' })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('takes the game away from the revoked account on its next request', async () => {
    closeGameForTest();
    signInForTest(PLAYER);
    expect(await requirePlayer('/play/profile')).toMatchObject({ invited: true });

    signInForTest(ADMIN);
    const revoked = await revokeInvite({ email: PLAYER_EMAIL });

    expect(revoked).toMatchObject({ ok: true, data: { revokedAt: expect.any(String) } });
    signInForTest(PLAYER);
    await expect(requirePlayer('/play/profile')).rejects.toEqual(
      expect.objectContaining({ digest: expect.stringContaining(';/maintenance;') })
    );
  });

  it('keeps the first revocation time and refuses an unknown email', async () => {
    signInForTest(ADMIN);
    const first = await revokeInvite({ email: PLAYER_EMAIL });
    const second = await revokeInvite({ email: PLAYER_EMAIL });

    expect(second).toEqual(first);
    expect(await revokeInvite({ email: 'nobody@example.com' })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
  });

  it('does nothing for an account that is not an admin', async () => {
    signInForTest(PLAYER);

    expect(await revokeInvite({ email: PLAYER_EMAIL })).toEqual({ ok: false, error: 'not_found' });
    expect(await resendWelcome({ email: PLAYER_EMAIL })).toEqual({ ok: false, error: 'not_found' });
    const [invite] = await db.select().from(gameInvites).where(eq(gameInvites.email, PLAYER_EMAIL));
    expect(invite?.revokedAt).toBeNull();
  });
});
