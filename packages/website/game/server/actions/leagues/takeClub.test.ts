import type { Database } from '@endzone/database/types';
import { leagueForTest } from '@endzone/league/testing/leagueForTest';
import { beforeEach, describe, expect, it } from 'vitest';

import { takeClub } from './takeClub';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

import { leagueRefusalMessage } from '@/lib/leagues/leagueMessages';

const OWNER = '7a1c2b3a-0000-4000-8000-0000000000e1';
const OTHER = '7a1c2b3a-0000-4000-8000-0000000000e2';

describe('taking a club', () => {
  let db: Database;
  let player: Awaited<ReturnType<typeof teamPlayerForTest>>;
  let groupId: string;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    await signUpForTest(db, OWNER);
    await signUpForTest(db, OTHER);
    ({ groupId } = await leagueForTest(db, {
      ownerId: OWNER,
      memberIds: [player.userId],
      seats: [{ userId: OWNER, teamId: 'team-gb' }],
    }));
  });

  it('seats the member and sends league_club_taken with the humans and when it was', async () => {
    expect(await takeClub({ groupId, teamId: 'team-kc' })).toEqual({
      ok: true,
      data: { leagueStatus: 'lobby' },
    });
    expect(serverEventsForTest('league_club_taken')).toEqual([
      {
        person: player,
        event: 'league_club_taken',
        properties: { group_id: groupId, humans: 2, after_start: false },
      },
    ]);
  });

  it('refuses a taken club with its message and sends nothing', async () => {
    expect(await takeClub({ groupId, teamId: 'team-gb' })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: leagueRefusalMessage('club_taken'),
      code: 'club_taken',
    });
    expect(serverEventsForTest('league_club_taken')).toEqual([]);
  });

  it('answers not_found, the same text, for a league the member is not in', async () => {
    const other = await leagueForTest(db, { ownerId: OTHER });

    expect(await takeClub({ groupId: other.groupId, teamId: 'team-kc' })).toMatchObject({
      ok: false,
      code: 'not_found',
      message: leagueRefusalMessage('not_found'),
    });
  });

  it('refuses a malformed group id as invalid input', async () => {
    expect(await takeClub({ groupId: 'nope', teamId: 'team-kc' })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
  });

  it('refuses a club that does not exist with its message', async () => {
    expect(await takeClub({ groupId, teamId: 'team-nowhere' })).toMatchObject({
      ok: false,
      code: 'unknown_club',
      message: leagueRefusalMessage('unknown_club'),
    });
  });
});
