import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import type { LeagueRules } from '@endzone/database/schema/leagueRules';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { fillRequiredPositions } from './fillRequiredPositions';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { readLeaguePlayers, type MarketPlayer } from '../../repositories/market/marketRows';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';

const COACH = 'team-gb';
const TEAM = 'team-atl';
let db: Database;
let rules: LeagueRules;

beforeAll(async () => {
  db = await createTestDatabase();
  rules = await new DrizzleLeagueRulesRepository(db).getRules();
});

const run = (careerId: string) =>
  db.transaction((tx) => fillRequiredPositions(tx, careerId, rules, COACH));

async function teamOf(careerId: string, teamId: string): Promise<MarketPlayer[]> {
  return (await readLeaguePlayers(db, careerId)).filter((player) => player.teamId === teamId);
}

async function setStatus(
  careerId: string,
  playerIds: string[],
  status: 'practice_squad' | 'free_agent'
) {
  await db
    .update(careerPlayers)
    .set({ status, ...(status === 'free_agent' ? { teamId: null } : {}) })
    .where(and(eq(careerPlayers.careerId, careerId), inArray(careerPlayers.playerId, playerIds)));
}

async function snapshot(careerId: string) {
  const rows = await db.select().from(careerPlayers).where(eq(careerPlayers.careerId, careerId));
  return new Map(rows.map((row) => [row.playerId, JSON.stringify(row)]));
}

function activeOf(players: MarketPlayer[], position?: string) {
  return players.filter(
    (player) =>
      player.status === 'active' && (position === undefined || player.position === position)
  );
}

describe('fillRequiredPositions', () => {
  it('moves the practice squad kicker up before signing anyone', async () => {
    const career = await careerSeasonForTest(db, COACH);
    const [kicker] = activeOf(await teamOf(career.id, TEAM), 'K');
    await setStatus(career.id, [kicker!.playerId], 'practice_squad');
    const before = await snapshot(career.id);
    const practiceBefore = (await teamOf(career.id, TEAM)).filter(
      (player) => player.status === 'practice_squad'
    ).length;

    const moves = await run(career.id);

    const after = await teamOf(career.id, TEAM);
    expect(moves).toBe(1);
    expect(after.find((player) => player.playerId === kicker!.playerId)?.status).toBe('active');
    expect(after.filter((player) => player.status === 'practice_squad')).toHaveLength(
      practiceBefore - 1
    );
    const changed = [...(await snapshot(career.id))].filter(
      ([playerId, row]) => before.get(playerId) !== row
    );
    expect(changed.map(([playerId]) => playerId)).toEqual([kicker!.playerId]);
  });

  it('releases one player to sign a kicker for a team with a full roster, within the cap', async () => {
    const career = await careerSeasonForTest(db, COACH);
    const kickers = (await teamOf(career.id, TEAM))
      .filter((player) => player.position === 'K')
      .map((player) => player.playerId);
    await setStatus(career.id, kickers, 'free_agent');
    const before = await teamOf(career.id, TEAM);
    const full = { ...rules, activeRosterLimit: activeOf(before).length };

    await db.transaction((tx) => fillRequiredPositions(tx, career.id, full, COACH));

    const after = await teamOf(career.id, TEAM);
    const ids = new Set(after.map((player) => player.playerId));
    expect(before.filter((player) => !ids.has(player.playerId))).toHaveLength(1);
    expect(activeOf(after, 'K')).toHaveLength(1);
    expect(activeOf(after)).toHaveLength(full.activeRosterLimit);
    const payroll = (players: MarketPlayer[]) => players.reduce((sum, p) => sum + p.salary, 0);
    expect(payroll(after)).toBeLessThanOrEqual(Math.max(rules.salaryCap, payroll(before)));
  });

  it('never touches the coach team', async () => {
    const career = await careerSeasonForTest(db, COACH);
    const own = await teamOf(career.id, COACH);
    await setStatus(
      career.id,
      own.filter((p) => p.position === 'K' || p.position === 'P').map((p) => p.playerId),
      'free_agent'
    );
    const before = await snapshot(career.id);

    await run(career.id);

    expect(await snapshot(career.id)).toEqual(before);
  });

  it('changes nothing when nobody is missing', async () => {
    const career = await careerSeasonForTest(db, COACH);
    const before = await snapshot(career.id);

    expect(await run(career.id)).toBe(0);
    expect(await snapshot(career.id)).toEqual(before);
  });

  it('plans the same moves for the same crafted start in two careers', async () => {
    const outcomes: string[][] = [];
    for (let i = 0; i < 2; i += 1) {
      const career = await careerSeasonForTest(db, COACH);
      const kickers = (await teamOf(career.id, TEAM))
        .filter((p) => p.position === 'K' || p.position === 'P')
        .map((p) => p.playerId);
      await setStatus(career.id, kickers, 'free_agent');
      await run(career.id);
      outcomes.push(
        activeOf(await teamOf(career.id, TEAM))
          .filter((p) => p.position === 'K' || p.position === 'P')
          .map((p) => `${p.position}:${p.overall}`)
          .sort()
      );
    }
    expect(outcomes[0]).toHaveLength(2);
    expect(outcomes[1]).toEqual(outcomes[0]);
  });
});
