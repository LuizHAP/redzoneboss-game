import { careerDismissals } from '@endzone/database/schema/careerJob';
import { coachFirings } from '@endzone/database/schema/coachFirings';
import { leagueNews } from '@endzone/database/schema/leagueNews';
import { seasons } from '@endzone/database/schema/seasons';
import { QueryCounter } from '@endzone/database/testing/queryCounter';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, isNull } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { closeCoachingWeek } from './closeCoachingWeek';
import { careerSeasonForTest } from '../../../testing/careerSeasonForTest';
import { playRegularSeasonForTest } from '../../../testing/regularSeasonForTest';
import type { WeekJobResult } from '../recordWeekJob';

const CAREER_TEAM = 'team-gb';
const NO_JOB: WeekJobResult = { recorded: false, dismissal: null, game: null };
let db: Database;
let queries: QueryCounter;
let seasonId: string;
let careerId: string;
let totalWeeks: number;

beforeEach(async () => {
  queries = new QueryCounter();
  db = await createTestDatabase({ logger: queries });
  const career = await careerSeasonForTest(db, CAREER_TEAM);
  seasonId = career.seasonId;
  careerId = career.id;
  const [season] = await db.select().from(seasons).where(eq(seasons.id, seasonId));
  totalWeeks = season!.totalWeeks;
  await playRegularSeasonForTest(db, seasonId, (game) =>
    game.homeTeamId === 'team-kc' || game.awayTeamId === CAREER_TEAM
      ? { homeScore: 0, awayScore: 30 }
      : { homeScore: 30, awayScore: 0 }
  );
});

const rows = () => db.select().from(coachFirings).where(eq(coachFirings.seasonId, seasonId));

describe('closeCoachingWeek', () => {
  it('judges nothing before the week that closes the regular season', async () => {
    expect(await closeCoachingWeek(db, seasonId, totalWeeks - 1, NO_JOB)).toBeNull();
    expect(await closeCoachingWeek(db, seasonId, 7, NO_JOB)).toBeNull();
    expect(await rows()).toHaveLength(0);
  });

  it('reads only the season on an ordinary week with no dismissal', async () => {
    queries.reset();

    await closeCoachingWeek(db, seasonId, 7, NO_JOB);

    expect(queries.count()).toBe(1);
  });

  it('returns the counts of the rows it wrote on the closing week', async () => {
    const result = await closeCoachingWeek(db, seasonId, totalWeeks, NO_JOB);

    const written = await rows();
    expect(written.length).toBeGreaterThan(0);
    expect(result).toMatchObject({
      firings: written.length,
      ownerFirings: written.filter((row) => row.reason === 'owner').length,
    });
  });

  it('judges again as a repeat that adds nothing, and nothing once the season is in the playoffs', async () => {
    const first = await closeCoachingWeek(db, seasonId, totalWeeks, NO_JOB);
    const again = await closeCoachingWeek(db, seasonId, totalWeeks, NO_JOB);
    await db.update(seasons).set({ status: 'playoffs' }).where(eq(seasons.id, seasonId));
    const late = await closeCoachingWeek(db, seasonId, totalWeeks, NO_JOB);

    expect(again).toMatchObject({ firings: 0, ownerFirings: 0 });
    expect(late).toBeNull();
    expect(await rows()).toHaveLength(first!.firings);
  });

  it('judges the AI teams of a career that has an open dismissal', async () => {
    await db.insert(careerDismissals).values({
      id: 'open',
      careerId,
      seasonId,
      teamId: CAREER_TEAM,
      week: 9,
      reason: 'losing_streak',
      owner: 10,
      fans: 10,
      lockerRoom: 10,
      jobScore: 10,
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    });

    expect((await closeCoachingWeek(db, seasonId, totalWeeks, NO_JOB))!.firings).toBeGreaterThan(0);
  });

  it('writes nothing for a season with no career', async () => {
    const [base] = await db.select().from(seasons).where(isNull(seasons.careerId));
    await playRegularSeasonForTest(db, base!.id, () => ({ homeScore: 0, awayScore: 30 }));

    expect(await closeCoachingWeek(db, base!.id, base!.totalWeeks, NO_JOB)).toBeNull();
    expect(await db.select().from(coachFirings).where(eq(coachFirings.seasonId, base!.id))).toEqual(
      []
    );
  });

  describe("the player's own dismissal", () => {
    const dismissed = (reason: 'losing_streak' | 'black_monday'): WeekJobResult => ({
      recorded: true,
      dismissal: { id: 'd', reason },
      game: null,
    });
    const coachingNews = () =>
      db
        .select()
        .from(leagueNews)
        .where(and(eq(leagueNews.seasonId, seasonId), eq(leagueNews.type, 'coaching')));

    it('writes its item in the week of a mid-season streak and nothing else', async () => {
      expect(await closeCoachingWeek(db, seasonId, 9, dismissed('losing_streak'))).toBeNull();

      const news = await coachingNews();
      expect(news).toHaveLength(1);
      expect(news[0]).toMatchObject({ week: 9, importance: 3, teamIds: [CAREER_TEAM] });
      expect(await rows()).toHaveLength(0);
    });

    it('writes one item, not two, for a Black Monday dismissal', async () => {
      await closeCoachingWeek(db, seasonId, totalWeeks, dismissed('black_monday'));

      const own = (await coachingNews()).filter((row) => row.importance === 3);
      expect(own).toHaveLength(1);
      expect(own[0]!.teamIds).toEqual([CAREER_TEAM]);
    });
  });
});
