import { careers } from '@endzone/database/schema/careers';
import { draftPicks } from '@endzone/database/schema/draftPicks';
import { drafts } from '@endzone/database/schema/drafts';
import { leagueRules } from '@endzone/database/schema/leagueRules';
import { seasons } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, asc, eq, ne } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { loadDraftPage } from './loadDraftPage';
import { makeCoachPick } from './makeCoachPick';
import { readyForWeekOne } from './readyForWeekOne';
import { simDraft } from './simDraft';
import { readTeamPlayers } from '../../repositories/market/marketRows';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { runOffseason } from '../offseason/runOffseason';

const LONG = 400_000;
const TEAM = 'team-gb';
let db: Database;

interface Open {
  careerId: string;
  seasonId: string;
  teamId: string;
  draftId: string;
}

async function openDraft(): Promise<Open> {
  const career = await careerSeasonForTest(db, TEAM);
  await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, career.seasonId));
  const next = await runOffseason(db, career.id, career.seasonId, { coachRenewals: 'automatic' });
  const [draft] = await db.select().from(drafts).where(eq(drafts.seasonId, next.seasonId));
  return { careerId: career.id, seasonId: next.seasonId, teamId: TEAM, draftId: draft!.id };
}

async function activeCount(open: Open) {
  const roster = await readTeamPlayers(db, open.careerId, open.teamId);
  return roster.filter((player) => player.status === 'active').length;
}

async function finish(open: Open) {
  await simDraft(db, { ...open }, 'to_end');
}

let kept: Open;
let trimmed: Open;
let passer: Open;
let fired: Open;

beforeAll(async () => {
  db = await createTestDatabase();
  [kept, trimmed, passer, fired] = [
    await openDraft(),
    await openDraft(),
    await openDraft(),
    await openDraft(),
  ];
}, LONG);

describe('the roster trim before week 1', () => {
  it(
    'leaves a coach roster within the limits as it is',
    async () => {
      await finish(kept);
      const before = await activeCount(kept);
      const page = await loadDraftPage(db, { ...kept });
      const [rules] = await db.select().from(leagueRules);
      expect(before > rules!.activeRosterLimit).toBe(page!.rosterWarning !== null);
      await db.update(leagueRules).set({ activeRosterLimit: before + 5 });
      await readyForWeekOne(db, kept.seasonId);
      expect(await activeCount(kept)).toBe(before);
    },
    LONG
  );

  it(
    'warns a coach above the limits, then trims his lowest-value non-starters once at week 1',
    async () => {
      await finish(trimmed);
      const before = await activeCount(trimmed);
      const limit = before - 3;
      await db.update(leagueRules).set({ activeRosterLimit: limit });

      const warned = await loadDraftPage(db, { ...trimmed });
      expect(warned!.rosterWarning).toMatchObject({ active: before });

      await readyForWeekOne(db, trimmed.seasonId);
      const after = await readTeamPlayers(db, trimmed.careerId, trimmed.teamId);
      const active = after.filter((player) => player.status === 'active');
      expect(active.length).toBeLessThanOrEqual(limit);
      expect(active.length).toBeGreaterThanOrEqual(limit - 0);
      const [draft] = await db.select().from(drafts).where(eq(drafts.id, trimmed.draftId));
      expect(draft!.trimmedAt).not.toBeNull();
      expect((await loadDraftPage(db, { ...trimmed }))!.rosterWarning).toBeNull();

      await readyForWeekOne(db, trimmed.seasonId);
      expect(await activeCount(trimmed)).toBe(active.length);
    },
    LONG
  );
});

describe('edge cases of the draft', () => {
  it(
    'completes a draft whose coach passes every pick',
    async () => {
      for (let guard = 0; guard < 10; guard++) {
        const draft = (await db.select().from(drafts).where(eq(drafts.id, passer.draftId)))[0]!;
        if (draft.status === 'complete') break;
        if (!(await onTheClock(passer))) {
          const sim = await simDraft(db, { ...passer }, 'to_my_pick');
          if (sim.state === 'complete') break;
        }
        await makeCoachPick(db, { ...passer }, await currentPick(passer), { kind: 'pass' });
      }
      const picks = await db
        .select()
        .from(draftPicks)
        .where(eq(draftPicks.draftId, passer.draftId));
      expect((await db.select().from(drafts).where(eq(drafts.id, passer.draftId)))[0]!.status).toBe(
        'complete'
      );
      const mine = picks.filter((pick) => pick.teamId === TEAM);
      expect(mine).toHaveLength(7);
      expect(mine.every((pick) => pick.outcome === 'passed' && pick.passReason === 'coach')).toBe(
        true
      );
    },
    LONG
  );

  it(
    'gives the slots of the team a fired coach takes over to him, and the old ones to the AI',
    async () => {
      const [onClock] = await db
        .select({ teamId: draftPicks.teamId })
        .from(draftPicks)
        .where(
          and(
            eq(draftPicks.draftId, fired.draftId),
            eq(draftPicks.overall, await currentPick(fired))
          )
        );
      // A team already on the clock would make simDraft refuse before it simulates anything.
      const [other] = await db
        .select({ id: teams.id })
        .from(teams)
        .where(and(ne(teams.id, TEAM), ne(teams.id, onClock?.teamId ?? TEAM)))
        .orderBy(asc(teams.id))
        .limit(1);
      await db.update(careers).set({ teamId: other!.id }).where(eq(careers.id, fired.careerId));
      const scope = { ...fired, teamId: other!.id };

      const sim = await simDraft(db, scope, 'to_my_pick');
      expect(['on_clock', 'waiting', 'complete']).toContain(sim.state);
      await simDraft(db, scope, 'to_end');

      const picks = await db
        .select()
        .from(draftPicks)
        .where(and(eq(draftPicks.draftId, fired.draftId), eq(draftPicks.teamId, TEAM)))
        .orderBy(asc(draftPicks.overall));
      expect(picks.every((pick) => pick.madeBy !== 'coach')).toBe(true);
      const taken = await db
        .select()
        .from(draftPicks)
        .where(and(eq(draftPicks.draftId, fired.draftId), eq(draftPicks.teamId, other!.id)));
      expect(taken.every((pick) => pick.outcome !== 'pending')).toBe(true);
    },
    LONG
  );
});

async function currentPick(open: Open): Promise<number> {
  return (await db.select().from(drafts).where(eq(drafts.id, open.draftId)))[0]!.currentPick;
}

// The draft order follows the season's standings, so the coach's team can open the draft.
async function onTheClock(open: Open): Promise<boolean> {
  const [slot] = await db
    .select()
    .from(draftPicks)
    .where(
      and(eq(draftPicks.draftId, open.draftId), eq(draftPicks.overall, await currentPick(open)))
    );
  return slot?.teamId === open.teamId;
}
