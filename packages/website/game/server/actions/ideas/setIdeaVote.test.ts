import { ideaVotes } from '@endzone/database/schema/ideas';
import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import { readActiveCareer } from '@endzone/league/services/career/readActiveCareer';
import { takeMark } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { ideaForTest } from '@endzone/league/testing/ideaForTest';
import { refresh } from 'next/cache';
import { beforeEach, describe, expect, it } from 'vitest';

import { setIdeaVote } from './setIdeaVote';

import { dismissCareerForTest } from '@game/server/testing/dismissCareerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { closeGameForTest } from '@game/server/testing/testGameFlag';
import { signInForTest, signOutForTest } from '@game/server/testing/testSession';

const PLAYER = '7a1c2b3a-0000-4000-8000-0000000000f1';

describe('voting on an idea', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    await signUpForTest(db, PLAYER);
    signInForTest(PLAYER);
  });

  const storedVotes = async () => (await db.select().from(ideaVotes)).length;

  it('answers the resulting state and sends the vote with the idea status', async () => {
    const idea = await ideaForTest(db);

    expect(await setIdeaVote({ ideaId: idea.id, voted: true })).toEqual({
      ok: true,
      data: { ideaId: idea.id, voted: true, votes: 1 },
    });
    expect(serverEventsForTest('idea_voted').map((sent) => sent.properties)).toEqual([
      { idea_id: idea.id, voted: true, status: 'voting' },
    ]);
  });

  it('leaves the page where it is, so the list does not move under the player', async () => {
    const idea = await ideaForTest(db);

    await setIdeaVote({ ideaId: idea.id, voted: true });

    expect(refresh).not.toHaveBeenCalled();
  });

  it('sends voted false after an undo and the real status of a planned idea', async () => {
    const idea = await ideaForTest(db, { status: 'planned' });
    await setIdeaVote({ ideaId: idea.id, voted: true });

    expect(await setIdeaVote({ ideaId: idea.id, voted: false })).toMatchObject({
      ok: true,
      data: { voted: false, votes: 0 },
    });
    expect(serverEventsForTest('idea_voted').map((sent) => sent.properties)).toEqual([
      { idea_id: idea.id, voted: true, status: 'planned' },
      { idea_id: idea.id, voted: false, status: 'planned' },
    ]);
  });

  it('sends nothing for a repeated vote or a repeated undo', async () => {
    const idea = await ideaForTest(db);
    await setIdeaVote({ ideaId: idea.id, voted: false });
    await setIdeaVote({ ideaId: idea.id, voted: true });
    await setIdeaVote({ ideaId: idea.id, voted: true });

    expect(serverEventsForTest('idea_voted')).toHaveLength(1);
  });

  it('refuses a vote on a pending idea with its code and sends nothing', async () => {
    const idea = await ideaForTest(db, { moderation: 'pending' });

    expect(await setIdeaVote({ ideaId: idea.id, voted: true })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'Esta ideia não está disponível para voto.',
      code: 'vote_unavailable',
    });
    expect(serverEventsForTest('idea_voted')).toEqual([]);
    expect(await storedVotes()).toBe(0);
  });

  it('answers invalid_input to a malformed id', async () => {
    expect(await setIdeaVote({ ideaId: 'not-a-uuid', voted: true })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
  });

  it('needs a session and an open game', async () => {
    const idea = await ideaForTest(db);

    signOutForTest();
    expect(await setIdeaVote({ ideaId: idea.id, voted: true })).toEqual({
      ok: false,
      error: 'not_signed_in',
    });

    signInForTest(PLAYER);
    closeGameForTest();
    expect(await setIdeaVote({ ideaId: idea.id, voted: true })).toEqual({
      ok: false,
      error: 'game_closed',
    });
    expect(await storedVotes()).toBe(0);
  });

  it('lets a dismissed coach and a fast-forwarding coach vote', async () => {
    const idea = await ideaForTest(db);
    const coach = await teamPlayerForTest(db);
    await dismissCareerForTest(db, coach);
    expect(await setIdeaVote({ ideaId: idea.id, voted: true })).toMatchObject({ ok: true });

    const [team] = await db.select({ id: teams.id }).from(teams).limit(1);
    const busy = '7a1c2b3a-0000-4000-8000-0000000000f2';
    await signUpForTest(db, busy, team!.id);
    const career = (await readActiveCareer(db, busy))!;
    const now = new Date();
    await takeMark(
      db,
      career.id,
      {
        adminUserId: busy,
        target: { kind: 'superBowl' },
        fromYear: 2026,
        fromWeek: 1,
        startedAt: now.toISOString(),
        touchedAt: now.toISOString(),
      },
      now
    );
    signInForTest(busy);

    expect(await setIdeaVote({ ideaId: idea.id, voted: true })).toMatchObject({
      ok: true,
      data: { votes: 2 },
    });
  });
});
