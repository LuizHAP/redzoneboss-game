import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import type { LeagueRules } from '@endzone/database/schema/leagueRules';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { fillMinimumActive } from './fillMinimumActive';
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
  db.transaction((tx) => fillMinimumActive(tx, careerId, rules, COACH));

async function teamOf(careerId: string, teamId: string): Promise<MarketPlayer[]> {
  return (await readLeaguePlayers(db, careerId)).filter((player) => player.teamId === teamId);
}

async function setStatus(
  careerId: string,
  playerIds: string[],
  status: 'practice_squad' | 'free_agent'
) {
  if (playerIds.length === 0) return;
  await db
    .update(careerPlayers)
    .set({ status, ...(status === 'free_agent' ? { teamId: null } : {}) })
    .where(and(eq(careerPlayers.careerId, careerId), inArray(careerPlayers.playerId, playerIds)));
}

async function snapshot(careerId: string) {
  const rows = await db.select().from(careerPlayers).where(eq(careerPlayers.careerId, careerId));
  return new Map(rows.map((row) => [row.playerId, JSON.stringify(row)]));
}

const byId = (a: MarketPlayer, b: MarketPlayer) => a.playerId.localeCompare(b.playerId);
const statusOf = (players: MarketPlayer[], status: string) =>
  players.filter((player) => player.status === status);

async function shrink(careerId: string, teamId: string, active: number, practiceSquad = 0) {
  const players = await teamOf(careerId, teamId);
  await setStatus(
    careerId,
    statusOf(players, 'practice_squad').map((p) => p.playerId),
    'free_agent'
  );
  const kept = statusOf(players, 'active').sort(
    (a, b) => Number(['K', 'P'].includes(b.position)) - Number(['K', 'P'].includes(a.position))
  );
  const squad = kept.slice(active, active + practiceSquad);
  await setStatus(
    careerId,
    squad.map((p) => p.playerId),
    'practice_squad'
  );
  await setStatus(
    careerId,
    kept.slice(active + practiceSquad).map((p) => p.playerId),
    'free_agent'
  );
  return squad;
}

const payroll = (players: MarketPlayer[]) => players.reduce((sum, p) => sum + p.salary, 0);

async function squeeze(careerId: string) {
  await shrink(careerId, TEAM, 43);
  const players = await teamOf(careerId, TEAM);
  const [richest] = [...players].sort((a, b) => b.salary - a.salary || byId(a, b));
  const extra = rules.salaryCap - 2 * rules.veteranMinimumSalary - payroll(players);
  await db
    .update(careerPlayers)
    .set({ salary: richest!.salary + extra })
    .where(
      and(eq(careerPlayers.careerId, careerId), eq(careerPlayers.playerId, richest!.playerId))
    );
}

describe('fillMinimumActive', () => {
  it('moves the 4 best practice squad players up and touches nothing else', async () => {
    const career = await careerSeasonForTest(db, COACH);
    const squad = await shrink(career.id, TEAM, 42, 6);
    const best = [...squad]
      .sort((a, b) => b.overall - a.overall || byId(a, b))
      .slice(0, 4)
      .map((p) => p.playerId)
      .sort();
    const ids = (await teamOf(career.id, TEAM)).map((p) => p.playerId).sort();
    const before = await snapshot(career.id);

    expect(await run(career.id)).toBe(4);

    const after = await teamOf(career.id, TEAM);
    expect(statusOf(after, 'active')).toHaveLength(46);
    expect(statusOf(after, 'practice_squad')).toHaveLength(2);
    expect(after.map((p) => p.playerId).sort()).toEqual(ids);
    const changed = [...(await snapshot(career.id))]
      .filter(([playerId, row]) => before.get(playerId) !== row)
      .map(([playerId]) => playerId)
      .sort();
    expect(changed).toEqual(best);
  });

  it('reaches 46 past a tight cap with veteran-minimum signings and releases nobody', async () => {
    const career = await careerSeasonForTest(db, COACH);
    await squeeze(career.id);
    const before = await teamOf(career.id, TEAM);
    const ids = new Set(before.map((p) => p.playerId));

    await run(career.id);

    const after = await teamOf(career.id, TEAM);
    const joined = after.filter((p) => !ids.has(p.playerId));
    expect(statusOf(after, 'active')).toHaveLength(46);
    expect(before.every((p) => after.some((q) => q.playerId === p.playerId))).toBe(true);
    expect(joined.map((p) => p.salary)).toEqual(Array(3).fill(rules.veteranMinimumSalary));
    expect(payroll(after)).toBe(rules.salaryCap + rules.veteranMinimumSalary);
  });

  it('makes the same moves for the same crafted start in two careers', async () => {
    const outcomes: string[][] = [];
    for (let i = 0; i < 2; i += 1) {
      const career = await careerSeasonForTest(db, COACH);
      await squeeze(career.id);
      const ids = new Set((await teamOf(career.id, TEAM)).map((p) => p.playerId));
      await run(career.id);
      outcomes.push(
        (await teamOf(career.id, TEAM))
          .filter((p) => !ids.has(p.playerId))
          .map((p) => `${p.position}:${p.overall}:${p.salary}`)
          .sort()
      );
    }
    expect(outcomes[0]).toHaveLength(3);
    expect(outcomes[1]).toEqual(outcomes[0]);
  });

  it('does not count a player on injured reserve toward the minimum', async () => {
    const career = await careerSeasonForTest(db, COACH);
    await shrink(career.id, TEAM, 45);
    const hurt = statusOf(await teamOf(career.id, TEAM), 'active').find(
      (p) => !['K', 'P'].includes(p.position)
    )!;
    await db
      .update(careerPlayers)
      .set({ status: 'injured_reserve' })
      .where(and(eq(careerPlayers.careerId, career.id), eq(careerPlayers.playerId, hurt.playerId)));

    await run(career.id);

    const after = await teamOf(career.id, TEAM);
    expect(statusOf(after, 'active')).toHaveLength(46);
    expect(after.find((p) => p.playerId === hurt.playerId)?.status).toBe('injured_reserve');
  });

  it('never touches the coach team', async () => {
    const career = await careerSeasonForTest(db, COACH);
    await shrink(career.id, COACH, 40);
    const before = (await teamOf(career.id, COACH)).sort(byId);

    await run(career.id);

    expect((await teamOf(career.id, COACH)).sort(byId)).toEqual(before);
  });
});
