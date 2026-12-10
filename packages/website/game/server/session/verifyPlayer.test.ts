import { seasons } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { endCareer } from '@endzone/league/services/career/endCareer';
import { readActiveCareer } from '@endzone/league/services/career/readActiveCareer';
import {
  clearMark,
  takeMark,
} from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { completeEmployedOffer } from '@endzone/league/services/job/employedOffer/completeEmployedOffer';
import { employedOfferForTest } from '@endzone/league/testing/employedOfferForTest';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { requireDismissedPlayer, requirePlayer, requireTeamPlayer } from './requirePlayer';
import { verifyPlayer } from './verifyPlayer';

import { adminForTest } from '@admin/server/testing/adminForTest';
import { E2E_USER_ID } from '@game/lib/e2eIdentity';
import { getHub } from '@game/server/data/hub/getHub';
import { dismissCareerForTest } from '@game/server/testing/dismissCareerForTest';
import { inviteForTest } from '@game/server/testing/inviteForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { closeGameForTest } from '@game/server/testing/testGameFlag';
import { signInForTest } from '@game/server/testing/testSession';

const e2eCookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === 'e2e-auth-session' && e2eCookie.value !== undefined
        ? { name, value: e2eCookie.value }
        : undefined,
  }),
}));

const PLAYER = '7a1c2b3a-0000-4000-8000-000000000001';
const NO_ORIGIN = { utm_source: null, utm_medium: null, utm_campaign: null, referrer_domain: null };

function redirectTo(path: string) {
  return expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });
}

describe('the verified player', () => {
  let db: Database;
  let teamId: string;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    teamId = (await db.select({ id: teams.id }).from(teams).limit(1))[0]!.id;
    e2eCookie.value = undefined;
    vi.unstubAllEnvs();
  });

  it('is nobody without a session, and a page sends the visitor to sign in', async () => {
    await signUpForTest(db, PLAYER, teamId);

    expect(await verifyPlayer()).toBeNull();
    await expect(requirePlayer('/play/profile')).rejects.toEqual(
      redirectTo('/play/login?returnUrl=%2Fplay%2Fprofile')
    );
  });

  it("is the player the session names, with their career's team", async () => {
    await signUpForTest(db, PLAYER, teamId);
    signInForTest(PLAYER);
    const career = await readActiveCareer(db, PLAYER);

    const expected = {
      authUserId: PLAYER,
      userId: PLAYER,
      teamId,
      career,
      invited: false,
      admin: false,
      username: expect.any(String),
      usernameChosen: true,
      signupCountedAt: expect.any(Date),
    };
    expect(career).toMatchObject({ teamId });
    expect(await verifyPlayer()).toEqual(expected);
    expect(await requireTeamPlayer('/play/roster')).toEqual(expected);
  });

  it("carries the account's username for the header", async () => {
    await signUpForTest(db, PLAYER, teamId);
    await db.update(users).set({ username: 'coach_green' }).where(eq(users.id, PLAYER));
    signInForTest(PLAYER);

    expect(await verifyPlayer()).toMatchObject({ username: 'coach_green' });
  });

  it('has no team without an active career, whatever team the profile still names', async () => {
    await signUpForTest(db, PLAYER, teamId);
    await endCareer(db, (await readActiveCareer(db, PLAYER))!.id);
    await db.update(users).set({ favoriteTeamId: teamId }).where(eq(users.id, PLAYER));
    signInForTest(PLAYER);

    expect(await verifyPlayer()).toEqual({
      authUserId: PLAYER,
      userId: PLAYER,
      teamId: null,
      career: null,
      invited: false,
      admin: false,
      username: expect.any(String),
      usernameChosen: true,
      signupCountedAt: expect.any(Date),
    });
    await expect(requireTeamPlayer('/play/roster')).rejects.toEqual(redirectTo('/play/franchise'));
  });

  it('knows an account a sign-in provider made has not chosen its username yet', async () => {
    await signUpForTest(db, PLAYER);
    await db.update(users).set({ usernameChosen: false }).where(eq(users.id, PLAYER));
    signInForTest(PLAYER);

    expect(await verifyPlayer()).toMatchObject({ userId: PLAYER, usernameChosen: false });
  });

  it('counts a new account once, with how it signed up, however often the game sees it', async () => {
    const PROVIDER_PLAYER = '7a1c2b3a-0000-4000-8000-000000000002';
    await signUpForTest(db, PLAYER);
    await db.execute(
      sql`insert into auth.users (id, email, raw_app_meta_data)
          values (${PROVIDER_PLAYER}, 'coach@gmail.test', ${JSON.stringify({ provider: 'google' })}::jsonb)`
    );

    signInForTest(PLAYER);
    await verifyPlayer();
    signInForTest(PROVIDER_PLAYER);
    await verifyPlayer();
    await verifyPlayer();
    signInForTest(PLAYER);
    await verifyPlayer();

    expect(serverEventsForTest('account_created')).toEqual([
      {
        person: expect.objectContaining({ authUserId: PLAYER }),
        event: 'account_created',
        properties: { method: 'email', ...NO_ORIGIN },
      },
      {
        person: expect.objectContaining({ authUserId: PROVIDER_PLAYER }),
        event: 'account_created',
        properties: { method: 'google', ...NO_ORIGIN },
      },
    ]);
  });

  it('never counts an account the game had before it counted sign-ups', async () => {
    await signUpForTest(db, PLAYER);
    await db
      .update(users)
      .set({ signupCountedAt: '2026-10-01T00:00:00Z' })
      .where(eq(users.id, PLAYER));
    signInForTest(PLAYER);

    expect(await verifyPlayer()).toMatchObject({ userId: PLAYER });
    expect(serverEventsForTest('account_created')).toEqual([]);
  });

  it('reads the request that first counts a new account as the moment it was counted', async () => {
    await signUpForTest(db, PLAYER);
    signInForTest(PLAYER);

    const player = await verifyPlayer();

    expect(player!.signupCountedAt).toBeInstanceOf(Date);
    expect(Math.abs(Date.now() - player!.signupCountedAt.getTime())).toBeLessThan(60_000);
  });

  it('answers the stored date for an account counted earlier, not the moment of the request', async () => {
    await signUpForTest(db, PLAYER);
    await db
      .update(users)
      .set({ signupCountedAt: '2026-12-01T10:00:00Z' })
      .where(eq(users.id, PLAYER));
    signInForTest(PLAYER);

    expect((await verifyPlayer())!.signupCountedAt).toEqual(new Date('2026-12-01T10:00:00Z'));
  });

  it('sends a player without a team to choose one where the screen needs it', async () => {
    await signUpForTest(db, PLAYER);
    signInForTest(PLAYER);

    expect(await requirePlayer('/play/profile')).toEqual({
      authUserId: PLAYER,
      userId: PLAYER,
      teamId: null,
      career: null,
      invited: false,
      admin: false,
      username: expect.any(String),
      usernameChosen: true,
      signupCountedAt: expect.any(Date),
    });
    await expect(requireTeamPlayer('/play/roster')).rejects.toEqual(redirectTo('/play/franchise'));
  });

  // While the game is closed to the public, only the invited and admins play.
  it('shows a screen to an invited player while the game is closed, and the maintenance page to anyone else', async () => {
    const STRANGER = '7a1c2b3a-0000-4000-8000-000000000009';
    await signUpForTest(db, PLAYER, teamId);
    await signUpForTest(db, STRANGER, teamId);
    await inviteForTest(db, PLAYER);
    closeGameForTest();

    signInForTest(PLAYER);
    expect(await requireTeamPlayer('/play/roster')).toMatchObject({
      authUserId: PLAYER,
      invited: true,
    });

    signInForTest(STRANGER);
    await expect(requirePlayer('/play/profile')).rejects.toEqual(redirectTo('/maintenance'));
  });

  it('does not mark a career without dismissal rows, as one made before the job rules is', async () => {
    await signUpForTest(db, PLAYER, teamId);
    signInForTest(PLAYER);

    expect((await verifyPlayer())?.career?.dismissed).toBeUndefined();
    expect(await requireTeamPlayer('/play/roster')).toMatchObject({ teamId });
    await expect(requireDismissedPlayer('/play/fired')).rejects.toEqual(
      redirectTo('/play/dashboard')
    );
  });

  it('sends a dismissed coach to the fired screen from every team page, and only the fired screen opens', async () => {
    await signUpForTest(db, PLAYER, teamId);
    signInForTest(PLAYER);
    const player = await requireTeamPlayer('/play/roster');
    await dismissCareerForTest(db, player);
    signInForTest(PLAYER);

    expect((await verifyPlayer())?.career?.dismissed).toBe(true);
    await expect(requireTeamPlayer('/play/roster')).rejects.toEqual(redirectTo('/play/fired'));
    expect(await requireDismissedPlayer('/play/fired')).toMatchObject({ teamId });
  });

  it('does not mark a career with a waiting employed offer as dismissed, unlike an open dismissal', async () => {
    await signUpForTest(db, PLAYER, teamId);
    signInForTest(PLAYER);
    const player = await requireTeamPlayer('/play/roster');
    await employedOfferForTest(db, player.career.id, player.career.seasonId);
    signInForTest(PLAYER);

    expect((await verifyPlayer())?.career?.dismissed).toBeUndefined();
    expect(await requireTeamPlayer('/play/roster')).toMatchObject({ teamId });

    await dismissCareerForTest(db, player);
    signInForTest(PLAYER);

    expect((await verifyPlayer())?.career?.dismissed).toBe(true);
  });

  it('has moved a career that took an offer to the new team once its season completes, with no offer left on the Central', async () => {
    await signUpForTest(db, PLAYER, teamId);
    signInForTest(PLAYER);
    const player = await requireTeamPlayer('/play/roster');
    await employedOfferForTest(db, player.career.id, player.career.seasonId, {
      status: 'taken',
    });
    await db
      .update(seasons)
      .set({ status: 'completed' })
      .where(eq(seasons.id, player.career.seasonId));
    await completeEmployedOffer(
      db,
      { id: player.career.seasonId, careerId: player.career.id },
      'season_completed'
    );
    signInForTest(PLAYER);

    const moved = await requireTeamPlayer('/play/roster');
    const hub = await getHub(moved);

    expect(moved.teamId).toBe('team-kc');
    expect(hub?.team.id).toBe('team-kc');
    expect(hub?.employedOffer).toBeNull();
  });

  it('lets an admin play while the game is closed, without an invite', async () => {
    await adminForTest(db, PLAYER);
    closeGameForTest();
    signInForTest(PLAYER);

    expect(await verifyPlayer()).toMatchObject({ invited: false, admin: true });
    expect(await requirePlayer('/play/profile')).toMatchObject({ admin: true });
  });

  it('sends a player whose invite was revoked to the maintenance page, from the next request', async () => {
    await signUpForTest(db, PLAYER, teamId);
    await inviteForTest(db, PLAYER);
    closeGameForTest();
    signInForTest(PLAYER);
    expect(await requirePlayer('/play/profile')).toMatchObject({ invited: true });

    await db.execute(sql`update public.game_invites set revoked_at = now()`);

    expect(await verifyPlayer()).toMatchObject({ invited: false });
    await expect(requirePlayer('/play/profile')).rejects.toEqual(redirectTo('/maintenance'));
  });

  it('shows a screen to anyone signed in while the game is open', async () => {
    await signUpForTest(db, PLAYER, teamId);
    signInForTest(PLAYER);

    expect(await requireTeamPlayer('/play/roster')).toMatchObject({ invited: false, teamId });
  });

  it('stands the E2E user in for the session in development, while the browser is signed in', async () => {
    await signUpForTest(db, E2E_USER_ID);
    vi.stubEnv('NEXT_PUBLIC_E2E_AUTH', '1');
    vi.stubEnv('NODE_ENV', 'development');

    expect(await verifyPlayer()).toBeNull();
    e2eCookie.value = '1';
    expect(await verifyPlayer()).toEqual({
      authUserId: E2E_USER_ID,
      userId: E2E_USER_ID,
      teamId: null,
      career: null,
      invited: false,
      admin: false,
      username: expect.any(String),
      usernameChosen: true,
      signupCountedAt: expect.any(Date),
    });
  });

  it('sends the owner of a career an admin is fast-forwarding to the waiting screen, until it ends', async () => {
    await signUpForTest(db, PLAYER, teamId);
    const career = (await readActiveCareer(db, PLAYER))!;
    const now = new Date();
    await takeMark(
      db,
      career.id,
      {
        adminUserId: PLAYER,
        target: { kind: 'superBowl' },
        fromYear: 2026,
        fromWeek: 1,
        startedAt: now.toISOString(),
        touchedAt: now.toISOString(),
      },
      now
    );
    signInForTest(PLAYER);

    expect((await verifyPlayer())?.career).toMatchObject({ id: career.id, fastForwarding: true });
    await expect(requirePlayer('/play/dashboard')).rejects.toEqual(redirectTo('/play/updating'));

    await clearMark(db, career.id, PLAYER);
    expect((await requirePlayer('/play/dashboard')).career).toEqual(career);
  });

  it('never takes the E2E user in production', async () => {
    await signUpForTest(db, E2E_USER_ID);
    vi.stubEnv('NEXT_PUBLIC_E2E_AUTH', '1');
    vi.stubEnv('NODE_ENV', 'production');
    e2eCookie.value = '1';

    expect(await verifyPlayer()).toBeNull();
  });
});
