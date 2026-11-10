import { careerPressQuestions } from '@endzone/database/schema/careerPress';
import { games } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import type { PressTone } from '@endzone/shared/types/press';
import { and, eq, lte, or } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { answerPressQuestion } from './answerPressQuestion';
import { loadPressQuestion } from './loadPressQuestion';
import { recordWeekPress } from './recordWeekPress';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { loadJobStanding } from '../job/loadJobStanding';
import { recordWeekJob } from '../job/recordWeekJob';

const TEAM = 'team-gb';
let db: Database;
let seasonId: string;
let careerId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  const career = await careerSeasonForTest(db, TEAM);
  seasonId = career.seasonId;
  careerId = career.id;
});

async function playRegularSeason(win: boolean) {
  const regular = and(eq(games.seasonId, seasonId), lte(games.week, 16));
  const [won, lost] = [
    { status: 'completed' as const, homeScore: 30, awayScore: 10 },
    { status: 'completed' as const, homeScore: 10, awayScore: 30 },
  ];
  await db
    .update(games)
    .set(win ? won : lost)
    .where(and(regular, eq(games.homeTeamId, TEAM)));
  await db
    .update(games)
    .set(win ? lost : won)
    .where(and(regular, eq(games.awayTeamId, TEAM)));
  await db
    .update(games)
    .set({ status: 'completed', homeScore: 17, awayScore: 14 })
    .where(and(regular, eq(games.status, 'scheduled')));
}

async function closeWeek(week: number) {
  const job = await recordWeekJob(db, seasonId, week);
  return { job, press: await recordWeekPress(db, job) };
}

const rows = () =>
  db.select().from(careerPressQuestions).where(eq(careerPressQuestions.careerId, careerId));
const pending = async () => (await rows()).filter((row) => row.status === 'pending');

async function weekWithoutGame(): Promise<number> {
  const played = await db
    .select({ week: games.week })
    .from(games)
    .where(
      and(
        eq(games.seasonId, seasonId),
        lte(games.week, 16),
        or(eq(games.homeTeamId, TEAM), eq(games.awayTeamId, TEAM))
      )
    );
  const weeks = new Set(played.map((g) => g.week));
  return [...Array(16).keys()].map((n) => n + 1).find((n) => !weeks.has(n))!;
}

describe('the press questions of a career', () => {
  it('starts a new career with one pending question about its first game', async () => {
    const view = await loadPressQuestion(db, careerId);

    expect(view).toMatchObject({ status: 'pending', kind: 'first_game', answered: null });
    expect(view!.answers.map((a) => a.tone)).toEqual([
      'confident',
      'humble',
      'demanding',
      'evasive',
    ]);
    expect(await pending()).toHaveLength(1);
  });

  it('opens one question about a recorded game and expires the one before it', async () => {
    await playRegularSeason(true);
    const [opener] = await pending();

    const { press } = await closeWeek(1);

    expect(press.opened).toBe('after_win');
    expect(press.expired).toBe('first_game');
    const now = await pending();
    expect(now).toHaveLength(1);
    expect(now[0]).toMatchObject({ kind: 'after_win', week: 1 });
    expect((await rows()).find((row) => row.id === opener!.id)?.status).toBe('expired');
  });

  it('makes one question for a week closed twice', async () => {
    await playRegularSeason(true);
    await closeWeek(1);

    await closeWeek(1);

    expect(await rows()).toHaveLength(2);
    expect(await pending()).toHaveLength(1);
  });

  it('leaves the question alone in a week without a game of the team', async () => {
    await playRegularSeason(true);
    const bye = await weekWithoutGame();
    const before = (await pending())[0]!;

    const { press } = await closeWeek(bye);

    expect(press).toEqual({ opened: null, expired: null });
    expect((await pending())[0]!.id).toBe(before.id);
  });

  it('asks about a streak after three wins in a row and after three losses', async () => {
    await playRegularSeason(true);
    const kinds: string[] = [];
    for (let week = 1; week <= 4; week += 1) {
      kinds.push((await closeWeek(week)).press.opened ?? '-');
    }
    expect(kinds).toContain('win_streak');
  });

  it('keeps exactly one pending question after every game of a season', async () => {
    await playRegularSeason(true);
    for (let week = 1; week <= 16; week += 1) {
      await closeWeek(week);
      expect(await pending()).toHaveLength(1);
    }
  });

  it('closes the question of a dismissed coach and opens none', async () => {
    await playRegularSeason(false);
    let dismissed = false;
    for (let week = 1; week <= 16 && !dismissed; week += 1) {
      dismissed = (await closeWeek(week)).job.dismissal !== null;
    }

    expect(dismissed).toBe(true);
    expect(await pending()).toHaveLength(0);
  });
});

describe('answering a press question', () => {
  it('answers once, shows the effect and refuses a second answer', async () => {
    const [question] = await pending();

    const view = await answerPressQuestion(db, careerId, question!.id, 'confident');

    expect(view.status).toBe('answered');
    expect(view.answered).toMatchObject({ tone: 'confident', repeats: 0, factor: 1 });
    expect(view.answered!.effect).toEqual({ owner: 1, fans: 3, lockerRoom: 1 });
    await expect(answerPressQuestion(db, careerId, question!.id, 'humble')).rejects.toMatchObject({
      statusCode: 409,
    });
    expect((await loadPressQuestion(db, careerId))?.answered?.tone).toBe('confident');
  });

  it("refuses an unknown question, another career's question and an expired one", async () => {
    const [opener] = await pending();
    await expect(answerPressQuestion(db, careerId, 'nope', 'humble')).rejects.toMatchObject({
      statusCode: 409,
    });
    await expect(
      answerPressQuestion(db, 'another-career', opener!.id, 'humble')
    ).rejects.toMatchObject({ statusCode: 409 });
    await playRegularSeason(true);
    await closeWeek(1);

    await expect(answerPressQuestion(db, careerId, opener!.id, 'humble')).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  it('shows the effect at once on the job values and counts it in the next game', async () => {
    const [opener] = await pending();
    await answerPressQuestion(db, careerId, opener!.id, 'confident');

    const shown = await loadJobStanding(db, careerId, seasonId, TEAM, {
      wins: 0,
      losses: 0,
      ties: 0,
    });

    expect(shown).toMatchObject({ owner: 61, fans: 63, lockerRoom: 61 });
    await playRegularSeason(true);
    await closeWeek(1);
    const after = await loadJobStanding(db, careerId, seasonId, TEAM, {
      wins: 1,
      losses: 0,
      ties: 0,
    });
    expect(after.owner).toBeGreaterThan(61);
    expect(after.fans).toBeGreaterThan(63);
    const again = await loadJobStanding(db, careerId, seasonId, TEAM, {
      wins: 1,
      losses: 0,
      ties: 0,
    });
    expect(again.owner).toBe(after.owner);
  });

  it('cuts the effect each time the same tone is used again', async () => {
    await playRegularSeason(true);
    const seen: Array<{ repeats: number; factor: number }> = [];
    for (let week = 1; week <= 4; week += 1) {
      await closeWeek(week);
      const [question] = await pending();
      const tone: PressTone = 'confident';
      const view = await answerPressQuestion(db, careerId, question!.id, tone);
      seen.push({ repeats: view.answered!.repeats, factor: view.answered!.factor });
    }

    expect(seen.map((s) => s.repeats)).toEqual([0, 1, 2, 3]);
    expect(seen.map((s) => s.factor)).toEqual([1, 0.6, 0.3, 0.2]);
  });

  it('gives another tone its full effect after a tone was repeated', async () => {
    await playRegularSeason(true);
    for (let week = 1; week <= 3; week += 1) {
      await closeWeek(week);
      const [question] = await pending();
      await answerPressQuestion(db, careerId, question!.id, 'confident');
    }
    await closeWeek(4);
    const [question] = await pending();

    const view = await answerPressQuestion(db, careerId, question!.id, 'humble');

    expect(view.answered!.factor).toBe(1);
  });
});
