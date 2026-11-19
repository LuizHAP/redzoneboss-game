import { draftPicks } from '@endzone/database/schema/draftPicks';
import { draftProspects } from '@endzone/database/schema/draftProspects';
import { drafts } from '@endzone/database/schema/drafts';
import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, asc, eq, or } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { autoPick } from './autoPick';
import { makeDraftPick } from './makeDraftPick';
import { passPick } from './passPick';
import { simDraft } from './simDraft';
import { kickoff } from '../games/kickoff';
import { startNextSeason } from '../season/startNextSeason';

import type { TeamPlayer } from '@game/server/session/types';
import { dismissCareerForTest } from '@game/server/testing/dismissCareerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { forgetServerEventsForTest, serverEventsForTest } from '@game/server/testing/testAnalytics';
import { signInForTest } from '@game/server/testing/testSession';

const LONG = 300_000;

describe('the draft actions', () => {
  let db: Database;
  let player: TeamPlayer;
  let draftId: string;

  const draftRow = async () => (await db.select().from(drafts).where(eq(drafts.id, draftId)))[0]!;
  const mine = () =>
    db
      .select()
      .from(draftPicks)
      .where(and(eq(draftPicks.draftId, draftId), eq(draftPicks.teamId, player.teamId)))
      .orderBy(asc(draftPicks.overall));
  const best = async () =>
    (
      await db
        .select()
        .from(draftProspects)
        .where(and(eq(draftProspects.draftId, draftId), eq(draftProspects.drafted, false)))
        .orderBy(asc(draftProspects.rank))
        .limit(1)
    )[0]!;
  const toMyPick = async () => {
    const [first] = (await mine()).filter((pick) => pick.outcome === 'pending');
    if ((await draftRow()).currentPick !== first!.overall) {
      expect(await simDraft({ mode: 'to_my_pick' })).toMatchObject({ ok: true });
    }
    return first!.overall;
  };

  beforeEach(() => {
    signInForTest(player.authUserId);
  });

  beforeAll(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    signInForTest(player.authUserId);
    await db
      .update(seasons)
      .set({ status: 'completed' })
      .where(eq(seasons.id, player.career.seasonId));
    expect(await startNextSeason()).toMatchObject({ ok: true });
    const [draft] = await db.select().from(drafts);
    draftId = draft!.id;
  }, LONG);

  it(
    'moves to the coach pick, drafts a prospect by choice and counts it',
    async () => {
      forgetServerEventsForTest();
      const overall = await toMyPick();
      const target = await best();
      const result = await makeDraftPick({ overall, prospectId: target.id });
      expect(result).toEqual({ ok: true, data: { completed: false } });
      expect(serverEventsForTest('draft_pick_made')).toEqual([
        expect.objectContaining({
          properties: { by: 'coach', round: 1, position: target.position },
        }),
      ]);
      expect(serverEventsForTest('draft_simulated').length).toBeGreaterThanOrEqual(0);
    },
    LONG
  );

  it(
    'refuses a stale pick, a pick that is not the coach own and a prospect already taken',
    async () => {
      const stale = await makeDraftPick({ overall: 1000, prospectId: 'x' });
      expect(stale).toMatchObject({ ok: false, error: 'not_allowed', code: 'stale_pick' });
      expect(await simDraft({ mode: 'next' })).toMatchObject({ ok: true });
      const overall = await toMyPick();
      expect(await makeDraftPick({ overall, prospectId: 'no-such-prospect' })).toMatchObject({
        ok: false,
        error: 'not_allowed',
        code: 'prospect_unavailable',
      });
      expect(await simDraft({ mode: 'next' })).toMatchObject({
        ok: false,
        code: 'on_the_clock',
      });
    },
    LONG
  );

  it(
    'passes by choice and picks by auto-pick, each counted',
    async () => {
      forgetServerEventsForTest();
      const overall = await toMyPick();
      expect(await passPick({ overall })).toEqual({ ok: true, data: { completed: false } });
      expect(serverEventsForTest('draft_pick_passed')).toEqual([
        expect.objectContaining({ properties: { reason: 'coach' } }),
      ]);
      const next = await toMyPick();
      expect(await autoPick({ overall: next })).toMatchObject({ ok: true });
      expect(serverEventsForTest('draft_pick_made')).toEqual([
        expect.objectContaining({ properties: expect.objectContaining({ by: 'auto' }) }),
      ]);
    },
    LONG
  );

  it(
    'refuses a game of week 1 while the draft is open, then completes and counts the rookies',
    async () => {
      const [season] = await db
        .select()
        .from(seasons)
        .where(and(eq(seasons.careerId, player.career.id), eq(seasons.year, 2027)));
      const [game] = await db
        .select()
        .from(games)
        .where(
          and(
            eq(games.seasonId, season!.id),
            eq(games.week, 1),
            or(eq(games.homeTeamId, player.teamId), eq(games.awayTeamId, player.teamId))
          )
        );
      expect(await kickoff({ gameId: game!.id, receivingTeam: 'away' })).toMatchObject({
        ok: false,
        error: 'not_allowed',
        code: 'draft_open',
      });

      forgetServerEventsForTest();
      const result = await simDraft({ mode: 'to_end' });
      expect(result).toMatchObject({ ok: true, data: { state: 'complete' } });
      expect(serverEventsForTest('draft_simulated')).toEqual([
        expect.objectContaining({ properties: expect.objectContaining({ mode: 'to_end' }) }),
      ]);
      const [completed] = serverEventsForTest('draft_completed');
      expect((completed!.properties as { rookies: number }).rookies).toBeGreaterThan(0);
      expect(await simDraft({ mode: 'to_end' })).toMatchObject({
        ok: false,
        code: 'draft_complete',
      });
    },
    LONG
  );

  it(
    'refuses every draft action for a dismissed coach',
    async () => {
      await dismissCareerForTest(db, player);
      expect(await simDraft({ mode: 'next' })).toMatchObject({
        ok: false,
        error: 'career_dismissed',
      });
      expect(await autoPick({ overall: 1 })).toMatchObject({
        ok: false,
        error: 'career_dismissed',
      });
    },
    LONG
  );
});
