import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { releasePlayer } from './releasePlayer';

import { getMarketPage } from '@game/server/data/market/getMarketPage';
import type { TeamPlayer } from '@game/server/session/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { forgetServerEventsForTest, serverEventsForTest } from '@game/server/testing/testAnalytics';

const NO_FILTERS = { position: null, minOverall: 0, maxAge: null, view: 'all' as const };

describe('releasing a player', () => {
  let db: Database;
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  it('frees the salary, puts him in the free agents and counts it by position', async () => {
    const before = await getMarketPage(player, NO_FILTERS);
    const [contract] = before.cap.topSalaries;

    const result = await releasePlayer({ playerId: contract!.playerId });

    expect(result).toEqual({ ok: true, data: { spaceGained: contract!.salary } });
    const after = await getMarketPage(player, NO_FILTERS);
    expect(after.cap.space).toBe(before.cap.space + contract!.salary);
    expect(after.freeAgents.map((agent) => agent.playerId)).toEqual([contract!.playerId]);
    expect(serverEventsForTest('player_released')).toEqual([
      {
        person: expect.objectContaining({ authUserId: player.authUserId, teamId: player.teamId }),
        event: 'player_released',
        properties: { position: contract!.position },
      },
    ]);
  });

  it('refuses a release that would leave no quarterback, with the reason, and counts nothing', async () => {
    const quarterbacks = (await getMarketPage(player, NO_FILTERS)).cap.topSalaries;
    const qb = quarterbacks.find((contract) => contract.position === 'QB');
    expect(qb).toBeDefined();
    const roster = await import('@endzone/league/repositories/market/marketRows');
    const team = (await roster.readTeamPlayers(db, player.career.id, player.teamId)).filter(
      (candidate) => candidate.position === 'QB'
    );
    for (const other of team.slice(1)) {
      await releasePlayer({ playerId: other.playerId });
    }
    forgetServerEventsForTest();

    const result = await releasePlayer({ playerId: team[0]!.playerId });

    expect(result).toMatchObject({ ok: false, error: 'release_blocked', code: 'last_qb' });
    expect(result.ok ? '' : result.message).toMatch(/last quarterback/);
    expect(serverEventsForTest('player_released')).toEqual([]);
  });

  it("refuses another team's player and counts nothing", async () => {
    const league = await import('@endzone/league/repositories/market/marketRows');
    const [stranger] = (await league.readLeaguePlayers(db, player.career.id)).filter(
      (candidate) => candidate.teamId !== player.teamId
    );

    expect(await releasePlayer({ playerId: stranger!.playerId })).toMatchObject({
      ok: false,
      error: 'release_blocked',
      code: 'not_on_team',
    });
    expect(serverEventsForTest('player_released')).toEqual([]);
  });

  it('refuses an empty id, and without a session', async () => {
    expect(await releasePlayer({ playerId: '' })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
    const { signOutForTest } = await import('@game/server/testing/testSession');
    signOutForTest();

    expect(await releasePlayer({ playerId: 'x' })).toEqual({ ok: false, error: 'not_signed_in' });
  });
});
