import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import { readActiveCareer } from '@endzone/league/services/career/readActiveCareer';
import { takeMark } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { beforeEach, describe, expect, it } from 'vitest';

import { requireSessionPlayer, requireTeamPlayer } from './requirePlayer';

import { dismissCareerForTest } from '@game/server/testing/dismissCareerForTest';
import { inviteForTest } from '@game/server/testing/inviteForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { closeGameForTest } from '@game/server/testing/testGameFlag';
import { signInForTest } from '@game/server/testing/testSession';

const PLAYER = '7a1c2b3a-0000-4000-8000-000000000011';
const STRANGER = '7a1c2b3a-0000-4000-8000-000000000012';

function redirectTo(path: string) {
  return expect.objectContaining({ digest: expect.stringContaining(`;${path};`) });
}

describe('requireSessionPlayer', () => {
  let db: Database;
  let teamId: string;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    teamId = (await db.select({ id: teams.id }).from(teams).limit(1))[0]!.id;
  });

  it('sends a visitor to sign in and back to the address asked for', async () => {
    await signUpForTest(db, PLAYER, teamId);

    await expect(requireSessionPlayer('/play/groups')).rejects.toEqual(
      redirectTo('/play/login?returnUrl=%2Fplay%2Fgroups')
    );
  });

  it('sends a player neither invited nor admin to the maintenance page while the game is closed', async () => {
    await signUpForTest(db, PLAYER, teamId);
    await signUpForTest(db, STRANGER, teamId);
    await inviteForTest(db, PLAYER);
    closeGameForTest();

    signInForTest(STRANGER);
    await expect(requireSessionPlayer('/play/groups')).rejects.toEqual(redirectTo('/maintenance'));

    signInForTest(PLAYER);
    expect(await requireSessionPlayer('/play/groups')).toMatchObject({ userId: PLAYER });
  });

  it('returns a player with no career', async () => {
    await signUpForTest(db, PLAYER);
    signInForTest(PLAYER);

    expect(await requireSessionPlayer('/play/groups')).toMatchObject({
      userId: PLAYER,
      career: null,
    });
  });

  it('returns a dismissed coach, whom the team pages send to the job offers', async () => {
    await signUpForTest(db, PLAYER, teamId);
    signInForTest(PLAYER);
    await dismissCareerForTest(db, await requireTeamPlayer('/play/roster'));
    signInForTest(PLAYER);

    expect(await requireSessionPlayer('/play/groups')).toMatchObject({
      userId: PLAYER,
      career: { dismissed: true },
    });
  });

  it('returns a player whose career an admin is fast-forwarding', async () => {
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

    expect(await requireSessionPlayer('/play/groups')).toMatchObject({
      career: { fastForwarding: true },
    });
  });
});
