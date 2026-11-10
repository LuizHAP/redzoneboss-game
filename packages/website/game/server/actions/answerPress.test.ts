import { careerPressQuestions } from '@endzone/database/schema/careerPress';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { answerPress } from './answerPress';

import type { TeamPlayer } from '@game/server/session/types';
import { careerForTest } from '@game/server/testing/careerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

describe('answering a press conference question', () => {
  let db: Database;
  let player: TeamPlayer;

  const questionOf = async (careerId: string) =>
    (
      await db
        .select()
        .from(careerPressQuestions)
        .where(eq(careerPressQuestions.careerId, careerId))
    )[0]!;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  it('answers the pending question with the effect and counts it by kind and tone', async () => {
    const question = await questionOf(player.career.id);

    const result = await answerPress({ questionId: question.id, tone: 'confident' });

    expect(result).toMatchObject({
      ok: true,
      data: { id: question.id, status: 'answered', answered: { tone: 'confident', repeats: 0 } },
    });
    const effect = result.ok ? result.data.answered!.effect : null;
    expect(serverEventsForTest('press_answered')).toEqual([
      {
        person: expect.objectContaining({ authUserId: player.authUserId, teamId: player.teamId }),
        event: 'press_answered',
        properties: {
          kind: 'first_game',
          tone: 'confident',
          repeats: 0,
          total_change: effect!.owner + effect!.fans + effect!.lockerRoom,
        },
      },
    ]);
  });

  it('refuses a second answer of the same question and counts only the first', async () => {
    const question = await questionOf(player.career.id);
    await answerPress({ questionId: question.id, tone: 'humble' });

    expect(await answerPress({ questionId: question.id, tone: 'demanding' })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
    expect(serverEventsForTest('press_answered')).toHaveLength(1);
  });

  it("refuses another career's question and counts nothing", async () => {
    const other = await careerForTest(db, player.teamId);
    const foreign = await questionOf(other.id);

    expect(await answerPress({ questionId: foreign.id, tone: 'humble' })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
    expect(serverEventsForTest('press_answered')).toEqual([]);
  });

  it('refuses an unknown question', async () => {
    expect(await answerPress({ questionId: 'nobody-asked', tone: 'humble' })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
  });

  it('refuses a tone that is not one of the four, and an empty question id', async () => {
    const question = await questionOf(player.career.id);

    expect(
      await answerPress({ questionId: question.id, tone: 'angry' as unknown as 'humble' })
    ).toMatchObject({ ok: false, error: 'invalid_input' });
    expect(await answerPress({ questionId: '', tone: 'humble' })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
    expect(serverEventsForTest('press_answered')).toEqual([]);
  });

  it('refuses without a session', async () => {
    const { signOutForTest } = await import('@game/server/testing/testSession');
    signOutForTest();

    expect(await answerPress({ questionId: 'x', tone: 'humble' })).toEqual({
      ok: false,
      error: 'not_signed_in',
    });
  });
});
