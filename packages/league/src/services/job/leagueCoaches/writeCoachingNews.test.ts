import { leagueNews } from '@endzone/database/schema/leagueNews';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import type { HubTeamSummary } from '@endzone/shared/types/hub';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { writeCoachingNews } from './writeCoachingNews';
import { insertNews } from '../../../repositories/news/newsRows';
import { careerSeasonForTest } from '../../../testing/careerSeasonForTest';
import { toHubNewsItem } from '../../news/toHubNewsItem';

const WEEK = 17;
let db: Database;
let seasonId: string;

const firing = (teamId: string, reason: 'job_score' | 'owner' = 'job_score') => ({
  id: `firing-${teamId}`,
  seasonId: '',
  teamId,
  week: WEEK,
  reason,
  wins: 3,
  losses: 14,
  ties: 0,
  goal: 'playoffs' as const,
  owner: 20,
  fans: 20,
  lockerRoom: 20,
  jobScore: 20,
  createdAt: '',
});

const coachingRows = () =>
  db
    .select()
    .from(leagueNews)
    .where(and(eq(leagueNews.seasonId, seasonId), eq(leagueNews.type, 'coaching')));

beforeEach(async () => {
  db = await createTestDatabase();
  seasonId = (await careerSeasonForTest(db, 'team-gb')).seasonId;
});

describe('writeCoachingNews', () => {
  const three = ['team-kc', 'team-nep', 'team-buf'].map((id) => firing(id));

  it('writes one item per firing in the closing week, and none the second time', async () => {
    await writeCoachingNews(db, { seasonId, week: WEEK, firings: three, dismissal: null });
    await writeCoachingNews(db, { seasonId, week: WEEK, firings: three, dismissal: null });

    const rows = await coachingRows();
    expect(rows).toHaveLength(3);
    expect(rows.every((row) => row.week === WEEK && row.importance === 2)).toBe(true);
  });

  it('writes every firing even when the week already holds 12 other items', async () => {
    await insertNews(
      db,
      seasonId,
      WEEK,
      Array.from({ length: 12 }, (_, i) => ({
        type: 'result' as const,
        importance: 1 as const,
        title: `Other ${i}`,
        body: 'Body',
        teamIds: ['team-gb'],
        playerIds: [],
        gameId: null,
        dedupeKey: `${seasonId}:${WEEK}:result:${i}`,
      }))
    );

    await writeCoachingNews(db, { seasonId, week: WEEK, firings: three, dismissal: null });

    expect(await coachingRows()).toHaveLength(3);
  });

  it("writes the player's own dismissal once, with importance 3, about the career team", async () => {
    const dismissal = { careerId: 'x', teamId: 'team-gb', reason: 'black_monday' as const };
    await writeCoachingNews(db, { seasonId, week: WEEK, firings: [], dismissal });
    await writeCoachingNews(db, { seasonId, week: WEEK, firings: [], dismissal });

    const [row, ...rest] = await coachingRows();
    const team: HubTeamSummary = { id: 'team-gb' } as HubTeamSummary;
    expect(rest).toEqual([]);
    expect(row).toMatchObject({ importance: 3, teamIds: ['team-gb'] });
    expect(toHubNewsItem(row!, new Map([['team-gb', team]]), 'team-gb').yours).toBe(true);
  });

  it('writes nothing for a team that is not in the input, so the career team has no AI item', async () => {
    await writeCoachingNews(db, { seasonId, week: WEEK, firings: three, dismissal: null });

    expect((await coachingRows()).flatMap((row) => row.teamIds as string[])).not.toContain(
      'team-gb'
    );
  });
});
