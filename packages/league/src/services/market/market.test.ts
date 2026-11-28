import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { loadMarketPage, NO_FILTERS } from './loadMarketPage';
import { makeOffer } from './makeOffer';
import { readTeamCap, type MarketScope } from './marketContext';
import { releaseExpiring } from './releaseExpiring';
import { releasePlayer } from './releasePlayer';
import { runAiMarket } from './runAiMarket';
import { freePlayers, readLeaguePlayers } from '../../repositories/market/marketRows';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';

let db: Database;
let scope: MarketScope;

beforeEach(async () => {
  db = await createTestDatabase();
  const career = await careerSeasonForTest(db, 'team-gb');
  scope = { careerId: career.id, teamId: 'team-gb', seasonId: career.seasonId };
});

const news = (week: number) => ({ seasonId: scope.seasonId, week });

async function teamPlayers(teamId = scope.teamId) {
  return (await readLeaguePlayers(db, scope.careerId)).filter((p) => p.teamId === teamId);
}

async function releaseOne(position: string) {
  const player = (await teamPlayers()).find(
    (p) => p.position === position && p.status === 'active'
  );
  const result = await releasePlayer(db, scope, player!.playerId);
  return { player: player!, result };
}

async function rich() {
  await db.execute(sql`update league_rules set salary_cap = salary_cap * 3`);
}

describe('loadMarketPage', () => {
  it('shows the career team payroll, space and expiring contracts', async () => {
    const page = await loadMarketPage(db, scope);
    const players = await teamPlayers();
    const payroll = players.reduce((sum, p) => sum + p.salary, 0);
    expect(page.cap.payroll).toBe(payroll);
    expect(page.cap.space).toBe(page.cap.cap - payroll);
    expect(page.cap.expiring.every((c) => c.yearsLeft === 1)).toBe(true);
    expect(page.cap.expiring.length).toBe(players.filter((p) => p.contractYears === 1).length);
  });

  it('starts with no free agents and lists a released player, filtered and best first', async () => {
    expect((await loadMarketPage(db, scope)).freeAgents).toEqual([]);
    const { player } = await releaseOne('WR');
    const page = await loadMarketPage(db, scope);
    expect(page.freeAgents.map((f) => f.playerId)).toContain(player.playerId);
    const none = await loadMarketPage(db, scope, {
      position: 'QB',
      minOverall: 0,
      maxAge: null,
      view: 'all',
    });
    expect(none.freeAgents).toEqual([]);
    const tooGood = await loadMarketPage(db, scope, {
      position: null,
      minOverall: player.overall + 1,
      maxAge: null,
      view: 'all',
    });
    expect(tooGood.freeAgents).toEqual([]);
  });

  it('recommends only the free agents who fill a need, what week 1 lacks first', async () => {
    const leaving = (await teamPlayers()).filter((p) => p.position === 'K' || p.position === 'LT');
    const others = await teamPlayers('team-kc');
    const kicker = others.find((p) => p.position === 'K')!;
    const tackle = others.find((p) => p.position === 'LT')!;
    const receiver = others.find((p) => p.position === 'WR')!;
    await freePlayers(db, scope.careerId, [
      ...leaving.map((p) => p.playerId),
      kicker.playerId,
      tackle.playerId,
      receiver.playerId,
    ]);
    await db
      .update(careerPlayers)
      .set({ overallRating: 99 })
      .where(
        and(eq(careerPlayers.careerId, scope.careerId), eq(careerPlayers.playerId, tackle.playerId))
      );

    const page = await loadMarketPage(db, scope, { ...NO_FILTERS, view: 'recommended' });

    expect(page.weekOne).toMatchObject({ missing: ['K'] });
    expect(page.needs[0]).toEqual({ position: 'K', kind: 'week1' });
    expect(page.freeAgents[0]?.position).toBe('K');
    expect(page.freeAgents.map((agent) => agent.playerId)).toContain(tackle.playerId);
    const needed = new Set(page.needs.map((need) => need.position));
    expect(page.freeAgents.every((agent) => needed.has(agent.position))).toBe(true);
    const ids = page.freeAgents.map((agent) => agent.playerId);
    expect(ids.includes(receiver.playerId)).toBe(needed.has('WR'));
    const all = await loadMarketPage(db, scope);
    expect(all.freeAgents.map((agent) => agent.playerId)).toContain(receiver.playerId);
  });

  it('does not show another career its free agents', async () => {
    const other = await careerSeasonForTest(db, 'team-kc');
    await releaseOne('WR');
    const page = await loadMarketPage(db, {
      careerId: other.id,
      teamId: 'team-kc',
      seasonId: other.seasonId,
    });
    expect(page.freeAgents).toEqual([]);
  });
});

describe('releasePlayer', () => {
  it('frees the cap space and makes the player a free agent of the career', async () => {
    const before = (await readTeamCap(db, scope)).cap.space;
    const { player, result } = await releaseOne('WR');
    expect(result).toMatchObject({ released: true, spaceGained: player.salary });
    expect((await readTeamCap(db, scope)).cap.space).toBe(before + player.salary);
    const [row] = await db
      .select()
      .from(careerPlayers)
      .where(
        and(eq(careerPlayers.careerId, scope.careerId), eq(careerPlayers.playerId, player.playerId))
      );
    expect(row).toMatchObject({ status: 'free_agent', teamId: null, contractYears: 0 });
  });

  it('refuses to release the last kicker and a player of another team', async () => {
    const kickers = (await teamPlayers()).filter(
      (p) => p.position === 'K' && p.status === 'active'
    );
    expect(kickers).toHaveLength(1);
    expect(await releasePlayer(db, scope, kickers[0]!.playerId)).toEqual({
      released: false,
      reason: 'last_k',
    });
    const other = (await teamPlayers('team-kc'))[0]!;
    expect(await releasePlayer(db, scope, other.playerId)).toEqual({
      released: false,
      reason: 'not_on_team',
    });
  });
});

describe('makeOffer', () => {
  async function freeWr() {
    const { player } = await releaseOne('WR');
    const page = await loadMarketPage(db, scope);
    return page.freeAgents.find((f) => f.playerId === player.playerId)!;
  }

  it('signs a player who gets a salary well above his ask, and the cap space drops', async () => {
    await rich();
    const agent = await freeWr();
    const before = (await readTeamCap(db, scope)).cap.space;
    const result = await makeOffer(db, scope, {
      playerId: agent.playerId,
      salary: agent.askSalary * 2,
      years: agent.askYears,
    });
    expect(result).toMatchObject({ accepted: true, squad: 'active' });
    expect((await readTeamCap(db, scope)).cap.space).toBe(before - agent.askSalary * 2);
    expect((await teamPlayers()).map((p) => p.playerId)).toContain(agent.playerId);
  });

  it('refuses a low offer with the reason and changes nothing', async () => {
    await rich();
    const agent = await freeWr();
    const before = await teamPlayers();
    const result = await makeOffer(db, scope, {
      playerId: agent.playerId,
      salary: Math.ceil(agent.askSalary * 0.8) + 1,
      years: 5,
    });
    expect(result).toEqual({ accepted: false, reason: 'interest_low' });
    expect(await teamPlayers()).toHaveLength(before.length);
  });

  it('refuses an offer that passes the cap, saying how much is missing', async () => {
    const agent = await freeWr();
    const space = (await readTeamCap(db, scope)).cap.space;
    const result = await makeOffer(db, scope, {
      playerId: agent.playerId,
      salary: space + 1_000_000,
      years: agent.askYears,
    });
    expect(result).toEqual({ accepted: false, reason: 'no_cap_space', missing: 1_000_000 });
  });

  it('finds the player gone on a repeated offer', async () => {
    await rich();
    const agent = await freeWr();
    const offer = { playerId: agent.playerId, salary: agent.askSalary * 2, years: agent.askYears };
    expect((await makeOffer(db, scope, offer)).accepted).toBe(true);
    expect(await makeOffer(db, scope, offer)).toEqual({ accepted: false, reason: 'not_free' });
  });

  it('refuses in the playoffs', async () => {
    await rich();
    const agent = await freeWr();
    await db.update(seasons).set({ status: 'playoffs' }).where(eq(seasons.id, scope.seasonId));
    expect(
      await makeOffer(db, scope, {
        playerId: agent.playerId,
        salary: agent.askSalary * 2,
        years: agent.askYears,
      })
    ).toEqual({ accepted: false, reason: 'window_closed' });
  });

  it('refuses a salary below the minimum before anything else about the player', async () => {
    await rich();
    const agent = await freeWr();
    expect(
      await makeOffer(db, scope, { playerId: agent.playerId, salary: 1, years: agent.askYears })
    ).toEqual({ accepted: false, reason: 'salary_too_low' });
  });
});

describe('runAiMarket', () => {
  async function poolOfFive() {
    for (const position of ['WR', 'RB', 'TE', 'CB', 'DT']) await releaseOne(position);
  }

  async function marketOutcome(key: string): Promise<string[]> {
    let outcome: string[] = [];
    await db
      .transaction(async (tx) => {
        await runAiMarket(tx, scope.careerId, scope.teamId, key, news(2));
        outcome = (await readLeaguePlayers(tx, scope.careerId))
          .map((p) => `${p.playerId}:${p.teamId}:${p.salary}:${p.status}`)
          .sort();
        throw new Error('rollback');
      })
      .catch(() => undefined);
    return outcome;
  }

  it('plans the same market for the same career and key, and another for another key', async () => {
    await poolOfFive();
    const first = await marketOutcome('w1');
    expect(await marketOutcome('w1')).toEqual(first);
    const untouched = (await readLeaguePlayers(db, scope.careerId))
      .map((p) => `${p.playerId}:${p.teamId}:${p.salary}:${p.status}`)
      .sort();
    expect(first).not.toEqual(untouched);
  });

  it('never touches the coach team and never lifts a team above its cap or roster limit', async () => {
    await rich();
    await poolOfFive();
    const coachBefore = (await teamPlayers()).map((p) => p.playerId).sort();
    const summarize = async () => {
      const byTeam = new Map<string, { salary: number; active: number; squad: number }>();
      for (const p of await readLeaguePlayers(db, scope.careerId)) {
        const row = byTeam.get(p.teamId!) ?? { salary: 0, active: 0, squad: 0 };
        row.salary += p.salary;
        if (p.status === 'active') row.active += 1;
        if (p.status === 'practice_squad') row.squad += 1;
        byTeam.set(p.teamId!, row);
      }
      return byTeam;
    };
    const cap = (await readTeamCap(db, scope)).rules.salaryCap;
    for (let week = 1; week <= 8; week += 1) {
      const before = await summarize();
      await runAiMarket(db, scope.careerId, scope.teamId, `w${week}`, news(week));
      for (const [teamId, row] of await summarize()) {
        const was = before.get(teamId)!;
        expect(row.salary).toBeLessThanOrEqual(Math.max(cap, was.salary));
        expect(row.active).toBeLessThanOrEqual(Math.max(53, was.active));
        expect(row.squad).toBeLessThanOrEqual(Math.max(16, was.squad));
      }
    }
    expect((await teamPlayers()).map((p) => p.playerId).sort()).toEqual(coachBefore);
  });

  it('never signs for the coach team even when it is the only team with cap space', async () => {
    await rich();
    await poolOfFive();
    await db
      .update(careerPlayers)
      .set({ salary: sql`${careerPlayers.salary} * 10` })
      .where(
        and(eq(careerPlayers.careerId, scope.careerId), sql`${careerPlayers.teamId} <> 'team-gb'`)
      );
    const before = (await teamPlayers()).map((p) => p.playerId).sort();
    for (let week = 1; week <= 8; week += 1)
      await runAiMarket(db, scope.careerId, scope.teamId, `w${week}`, news(week));
    expect((await teamPlayers()).map((p) => p.playerId).sort()).toEqual(before);
    expect((await loadMarketPage(db, scope)).freeAgents).toHaveLength(5);
  });

  it('puts the free agents nobody wants one week further on every run', async () => {
    const { player } = await releaseOne('LS');
    await runAiMarket(db, scope.careerId, scope.teamId, 'a', news(2));
    await runAiMarket(db, scope.careerId, scope.teamId, 'b', news(3));
    const [row] = await db
      .select()
      .from(careerPlayers)
      .where(
        and(eq(careerPlayers.careerId, scope.careerId), eq(careerPlayers.playerId, player.playerId))
      );
    expect(row).toMatchObject({ status: 'free_agent', unsignedWeeks: 2 });
  });

  it('signs some free agents over the weeks', async () => {
    await poolOfFive();
    for (let week = 1; week <= 8; week += 1)
      await runAiMarket(db, scope.careerId, scope.teamId, `w${week}`, news(week));
    const left = (await loadMarketPage(db, scope)).freeAgents.length;
    expect(left).toBeLessThan(5);
  });
});

describe('releaseExpiring', () => {
  it('frees the planned players of the career', async () => {
    const other = (await teamPlayers('team-kc')).find((p) => p.status === 'active')!;
    const freed = await releaseExpiring(db, scope.careerId, scope.teamId, [
      {
        player: {
          playerId: other.playerId,
          position: other.position,
          teamId: 'team-kc',
          status: 'active',
          number: 1,
          age: 27,
          experience: 3,
          rating: other.overall,
          contractYears: 1,
          gamesPlayed: 0,
          isStarter: false,
          depthChartPosition: null,
        },
        age: 28,
        experience: 4,
        ratingAfter: other.overall,
        contractYears: 3,
        retires: false,
      },
    ]);
    expect(freed).toBe(1);
    expect((await loadMarketPage(db, scope)).freeAgents.map((f) => f.playerId)).toContain(
      other.playerId
    );
  });
});
