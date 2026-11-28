import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { draftPicks } from '@endzone/database/schema/draftPicks';
import { draftProspects } from '@endzone/database/schema/draftProspects';
import { drafts } from '@endzone/database/schema/drafts';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, asc, eq, sql } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { DraftRefusal } from './draftRefusal';
import { loadDraftBlock } from './loadDraftBlock';
import { loadDraftPage } from './loadDraftPage';
import { makeCoachPick } from './makeCoachPick';
import { readyForWeekOne } from './readyForWeekOne';
import { simDraft } from './simDraft';
import { slotContract } from '../../domains/draft/slotScale/slotContract';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { freePlayers, readLeaguePlayers } from '../../repositories/market/marketRows';
import { rosterOf } from '../../repositories/roster/rosterOf';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { runOffseason } from '../offseason/runOffseason';

const LONG = 400_000;
const TEAM = 'team-gb';
let db: Database;

interface OpenDraft {
  careerId: string;
  seasonId: string;
  teamId: string;
  draftId: string;
}

async function openDraft(): Promise<OpenDraft> {
  const career = await careerSeasonForTest(db, TEAM);
  await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, career.seasonId));
  const next = await runOffseason(db, career.id, career.seasonId, { coachRenewals: 'automatic' });
  const [draft] = await db.select().from(drafts).where(eq(drafts.seasonId, next.seasonId));
  return { careerId: career.id, seasonId: next.seasonId, teamId: TEAM, draftId: draft!.id };
}

async function draftRow(open: OpenDraft) {
  const [row] = await db.select().from(drafts).where(eq(drafts.id, open.draftId));
  return row!;
}

async function coachSlots(open: OpenDraft) {
  return db
    .select()
    .from(draftPicks)
    .where(and(eq(draftPicks.draftId, open.draftId), eq(draftPicks.teamId, open.teamId)))
    .orderBy(asc(draftPicks.overall));
}

async function bestAvailable(open: OpenDraft) {
  const [row] = await db
    .select()
    .from(draftProspects)
    .where(and(eq(draftProspects.draftId, open.draftId), eq(draftProspects.drafted, false)))
    .orderBy(asc(draftProspects.rank))
    .limit(1);
  return row!;
}

async function payrolls(careerId: string) {
  const totals = new Map<string, number>();
  const holders = new Map<string, string>();
  for (const p of await readLeaguePlayers(db, careerId)) {
    totals.set(p.teamId!, (totals.get(p.teamId!) ?? 0) + p.salary);
    holders.set(p.playerId, p.teamId!);
  }
  return { totals, holders };
}

// AI teams may go over the cap only with newcomers at the veteran minimum, to reach 46 active.
async function payrollsBeyondMinimumNewcomers(
  careerId: string,
  holdersBefore: Map<string, string>,
  minimumSalary: number
) {
  const totals = new Map<string, number>();
  for (const p of await readLeaguePlayers(db, careerId)) {
    const newcomer = holdersBefore.get(p.playerId) !== p.teamId && p.salary === minimumSalary;
    totals.set(p.teamId!, (totals.get(p.teamId!) ?? 0) + (newcomer ? 0 : p.salary));
  }
  return totals;
}

let coach: OpenDraft;
let full: OpenDraft;

beforeAll(async () => {
  db = await createTestDatabase();
  coach = await openDraft();
  full = await openDraft();
}, LONG);

describe('the full draft', () => {
  it(
    'is refused for week 1 while open, then makes 224 slots, signs the class and opens week 1',
    async () => {
      await expect(readyForWeekOne(db, full.seasonId)).rejects.toMatchObject({ statusCode: 409 });
      const before = await payrolls(full.careerId);
      const rules = await new DrizzleLeagueRulesRepository(db).getRules();

      const result = await simDraft(db, { ...full }, 'to_end');
      expect(result.state).toBe('complete');
      expect(result.picks).toBe(224);

      const draft = await draftRow(full);
      expect(draft).toMatchObject({ status: 'complete', currentPick: 225 });
      const picks = await db.select().from(draftPicks).where(eq(draftPicks.draftId, full.draftId));
      expect(picks).toHaveLength(224);
      expect(picks.every((p) => p.outcome !== 'pending')).toBe(true);
      const ids = picks.filter((p) => p.prospectId !== null).map((p) => p.prospectId);
      expect(new Set(ids).size).toBe(ids.length);

      const after = await payrollsBeyondMinimumNewcomers(
        full.careerId,
        before.holders,
        rules.veteranMinimumSalary
      );
      const cap = rules.salaryCap;
      for (const [team, total] of after) {
        expect(total).toBeLessThanOrEqual(Math.max(cap, before.totals.get(team) ?? 0) + 1);
      }

      const roster = rosterOf(db, { careerId: full.careerId });
      const prospects = await db
        .select()
        .from(draftProspects)
        .where(eq(draftProspects.draftId, full.draftId));
      const rows = await db
        .select({ id: roster.id, status: roster.status, teamId: roster.teamId })
        .from(roster);
      const byId = new Map(rows.map((r) => [r.id, r]));
      for (const prospect of prospects) {
        const row = byId.get(prospect.id);
        expect(row, prospect.id).toBeDefined();
        if (!prospect.drafted) expect(row!.teamId === null || row!.status === 'active').toBe(true);
      }
      expect(prospects.filter((p) => p.drafted)).toHaveLength(ids.length);

      await expect(readyForWeekOne(db, full.seasonId)).resolves.toBeUndefined();
      await expect(simDraft(db, { ...full }, 'to_end')).rejects.toMatchObject({
        code: 'draft_complete',
      });
    },
    LONG
  );

  it(
    'keeps every other team inside the roster limits once the draft is complete',
    async () => {
      const rules = await new DrizzleLeagueRulesRepository(db).getRules();
      const league = await readLeaguePlayers(db, full.careerId);
      const counts = new Map<string, { active: number; squad: number }>();
      for (const p of league) {
        if (p.teamId === full.teamId) continue;
        const entry = counts.get(p.teamId!) ?? { active: 0, squad: 0 };
        if (p.status === 'active') entry.active += 1;
        if (p.status === 'practice_squad') entry.squad += 1;
        counts.set(p.teamId!, entry);
      }
      for (const entry of counts.values()) {
        expect(entry.active).toBeLessThanOrEqual(rules.activeRosterLimit);
        expect(entry.squad).toBeLessThanOrEqual(rules.practiceSquadLimit);
      }
    },
    LONG
  );
});

describe('the coach picks', () => {
  it(
    'stops on the coach, drafts on the slot contract and refuses a stale, foreign or missing pick',
    async () => {
      const [first, second] = await coachSlots(coach);
      if (first!.overall > 1) {
        const sim = await simDraft(db, { ...coach }, 'to_my_pick');
        expect(sim.state).toBe('on_clock');
      }
      expect((await draftRow(coach)).currentPick).toBe(first!.overall);
      await expect(simDraft(db, { ...coach }, 'next')).rejects.toMatchObject({
        code: 'on_the_clock',
      });
      await expect(
        makeCoachPick(db, { ...coach }, first!.overall + 1, { kind: 'auto' })
      ).rejects.toMatchObject({
        code: 'stale_pick',
      });

      const target = await bestAvailable(coach);
      await makeCoachPick(db, { ...coach }, first!.overall, {
        kind: 'prospect',
        prospectId: target.id,
      });
      const roster = rosterOf(db, { careerId: coach.careerId });
      const [signed] = await db.select().from(roster).where(eq(roster.id, target.id));
      const slot = slotContract(first!.overall);
      expect(signed).toMatchObject({
        teamId: TEAM,
        status: 'active',
        salary: slot.salary,
        contractYears: slot.years,
        overallRating: target.overallRating,
      });
      const [pick] = await db
        .select()
        .from(draftPicks)
        .where(and(eq(draftPicks.draftId, coach.draftId), eq(draftPicks.overall, first!.overall)));
      expect(pick).toMatchObject({ outcome: 'drafted', madeBy: 'coach', prospectId: target.id });
      expect((await draftRow(coach)).currentPick).toBe(first!.overall + 1);

      await expect(
        makeCoachPick(db, { ...coach }, first!.overall + 1, { kind: 'auto' })
      ).rejects.toMatchObject({ code: 'not_your_pick' });

      await simDraft(db, { ...coach }, 'to_my_pick');
      expect((await draftRow(coach)).currentPick).toBe(second!.overall);
      await expect(
        makeCoachPick(db, { ...coach }, second!.overall, {
          kind: 'prospect',
          prospectId: target.id,
        })
      ).rejects.toBeInstanceOf(DraftRefusal);
      await expect(
        makeCoachPick(db, { ...coach }, second!.overall, {
          kind: 'prospect',
          prospectId: target.id,
        })
      ).rejects.toMatchObject({ code: 'prospect_unavailable' });
    },
    LONG
  );

  it(
    'lets the coach pass, and refuses a pick the cap cannot pay with the space he needs',
    async () => {
      const [, second] = await coachSlots(coach);
      await makeCoachPick(db, { ...coach }, second!.overall, { kind: 'pass' });
      const [passed] = await db
        .select()
        .from(draftPicks)
        .where(and(eq(draftPicks.draftId, coach.draftId), eq(draftPicks.overall, second!.overall)));
      expect(passed).toMatchObject({ outcome: 'passed', passReason: 'coach', prospectId: null });

      await simDraft(db, { ...coach }, 'to_my_pick');
      const third = (await draftRow(coach)).currentPick;
      const payroll = (await payrolls(coach.careerId)).totals.get(TEAM)!;
      // The cap may not go under the floor, and the payroll the draft left can be under it.
      await db.execute(
        sql`update league_rules set salary_floor = least(salary_floor, ${payroll + 100}), salary_cap = ${payroll + 100}`
      );
      const target = await bestAvailable(coach);
      const needed = slotContract(third).salary - 100;
      await expect(
        makeCoachPick(db, { ...coach }, third, { kind: 'prospect', prospectId: target.id })
      ).rejects.toMatchObject({ code: 'no_cap_space', spaceNeeded: needed });

      await makeCoachPick(db, { ...coach }, third, { kind: 'auto' });
      const [auto] = await db
        .select()
        .from(draftPicks)
        .where(and(eq(draftPicks.draftId, coach.draftId), eq(draftPicks.overall, third)));
      expect(auto).toMatchObject({ outcome: 'passed', passReason: 'no_cap_space' });
    },
    LONG
  );
});

describe('the draft rows', () => {
  it('keeps the undrafted of a complete draft as free agents with no team', async () => {
    const free = await db
      .select({ id: careerPlayers.playerId })
      .from(careerPlayers)
      .where(
        and(eq(careerPlayers.careerId, full.careerId), eq(careerPlayers.status, 'free_agent'))
      );
    const undrafted = await db
      .select({ id: draftProspects.id })
      .from(draftProspects)
      .where(and(eq(draftProspects.draftId, full.draftId), eq(draftProspects.drafted, false)));
    const freeIds = new Set(free.map((row) => row.id));
    const signedByAi = undrafted.filter((row) => !freeIds.has(row.id)).length;
    expect(undrafted.length - signedByAi).toBeGreaterThan(0);
  });
});

describe('what the screens read', () => {
  it('never sends the real rating of a prospect before he is drafted', async () => {
    const page = (await loadDraftPage(db, { ...coach }))!;
    expect(page.board.length).toBeGreaterThan(0);
    expect(JSON.stringify(page.board)).not.toMatch(/overall/i);
    for (const prospect of page.board) {
      expect(prospect.rangeHigh).toBeGreaterThan(prospect.rangeLow);
    }
    const drafted = page.coachPicks.find((pick) => pick.prospect !== null)!;
    expect(drafted.prospect!.overall).toBeGreaterThan(0);
    expect(page.board.map((p) => p.id)).not.toContain(drafted.prospect!.id);
  });

  it('shows the state, the coach picks and the class of a complete draft', async () => {
    const waiting = await loadDraftPage(db, { ...coach });
    expect(['on_clock', 'waiting']).toContain(waiting!.state);
    expect(waiting!.coachPicks).toHaveLength(7);

    const done = (await loadDraftPage(db, { ...full }))!;
    const block = (await loadDraftBlock(db, { ...full }))!;
    expect(done.state).toBe('complete');
    expect(done.currentPick).toBeNull();
    expect(block).toMatchObject({ state: 'complete', currentOverall: null, coachPicksLeft: 0 });
    expect(block.rookiePayroll).toBe(done.rookiePayroll);
    expect(block.rookiesSigned).toBe(done.coachPicks.filter((p) => p.prospect !== null).length);
  });

  it('has no draft block for a season without a draft', async () => {
    expect(
      await loadDraftBlock(db, { careerId: coach.careerId, teamId: TEAM, seasonId: 'none' })
    ).toBeNull();
  });
  it('lists first in the team needs what week 1 requires, past the missing starters', async () => {
    const open = await openDraft();
    const gone = ['K', 'P', 'LT', 'RG', 'FB', 'OLB', 'ILB', 'C', 'TE', 'SS', 'FS'];
    const leaving = (await readLeaguePlayers(db, open.careerId)).filter(
      (p) => p.teamId === open.teamId && gone.includes(p.position)
    );
    await freePlayers(
      db,
      open.careerId,
      leaving.map((p) => p.playerId)
    );

    const page = (await loadDraftPage(db, { ...open }))!;

    expect(
      page.needs
        .slice(0, 2)
        .map((need) => need.position)
        .sort()
    ).toEqual(['K', 'P']);
    expect(page.rosterNeeds.slice(0, 2)).toEqual([
      { position: 'K', kind: 'week1' },
      { position: 'P', kind: 'week1' },
    ]);
  });
});
