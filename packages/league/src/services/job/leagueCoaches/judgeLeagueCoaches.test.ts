import { coachFirings } from '@endzone/database/schema/coachFirings';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { judgeLeagueCoaches } from './judgeLeagueCoaches';
import { loadSeasonRegularResults } from '../../../repositories/job/loadSeasonRegularResults';
import { careerSeasonForTest } from '../../../testing/careerSeasonForTest';
import { playRegularSeasonForTest } from '../../../testing/regularSeasonForTest';
import { loadTeamStrength } from '../loadTeamStrength';

vi.mock('../../../repositories/job/loadSeasonRegularResults', { spy: true });
vi.mock('../loadTeamStrength', { spy: true });

const CAREER_TEAM = 'team-gb';
const LOSERS = ['team-kc', 'team-gb', 'team-nep'];
let db: Database;
let seasonId: string;

beforeEach(async () => {
  vi.clearAllMocks();
  db = await createTestDatabase();
  seasonId = (await careerSeasonForTest(db, CAREER_TEAM)).seasonId;
  await playRegularSeasonForTest(db, seasonId, (game) => {
    if (LOSERS.includes(game.homeTeamId)) return { homeScore: 0, awayScore: 30 };
    if (LOSERS.includes(game.awayTeamId)) return { homeScore: 30, awayScore: 0 };
    return { homeScore: 20, awayScore: 17 };
  });
});

const rows = () => db.select().from(coachFirings).where(eq(coachFirings.seasonId, seasonId));

describe('judgeLeagueCoaches', () => {
  it('writes the firing with the season, team, week, reason, record, goal and final trust', async () => {
    const { firings } = await judgeLeagueCoaches(db, seasonId, 18, CAREER_TEAM);

    const kc = firings.find((firing) => firing.teamId === 'team-kc');
    expect(kc).toMatchObject({ seasonId, week: 18, reason: 'job_score', ties: 0 });
    expect(kc!.wins + kc!.losses).toBeGreaterThanOrEqual(16);
    expect(kc!.losses).toBeGreaterThan(kc!.wins);
    expect(['contend', 'playoffs', 'above_500', 'rebuild']).toContain(kc!.goal);
    expect(kc!.jobScore).toBeLessThan(30);
    expect(await rows()).toHaveLength(firings.length);
  });

  it('writes nothing on a second call and leaves the career team without a row', async () => {
    const first = await judgeLeagueCoaches(db, seasonId, 18, CAREER_TEAM);
    const second = await judgeLeagueCoaches(db, seasonId, 18, CAREER_TEAM);

    expect(first.firings.length).toBeGreaterThan(0);
    expect(second.firings).toEqual([]);
    expect((await rows()).map((row) => row.teamId)).not.toContain(CAREER_TEAM);
  });

  it('reads the games and the ranks once however many teams it judges', async () => {
    const { firings } = await judgeLeagueCoaches(db, seasonId, 18, CAREER_TEAM);

    expect(firings.length).toBeGreaterThan(1);
    expect(loadSeasonRegularResults).toHaveBeenCalledTimes(1);
    expect(loadTeamStrength).toHaveBeenCalledTimes(1);
  });
});
