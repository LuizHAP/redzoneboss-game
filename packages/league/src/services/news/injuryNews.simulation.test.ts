import { injuries } from '@endzone/database/schema/injuries';
import { leagueNews, type LeagueNewsRow } from '@endzone/database/schema/leagueNews';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { playWeeksForTest } from '../../testing/playWeeksForTest';

let rows: LeagueNewsRow[];
let careerTeam: string;
let careerInjuries: Array<typeof injuries.$inferSelect>;

beforeAll(async () => {
  const db = await createTestDatabase();
  const career = await playWeeksForTest(db, 10);
  careerTeam = career.teamId;
  rows = await db.select().from(leagueNews).where(eq(leagueNews.seasonId, career.seasonId));
  careerInjuries = await db.select().from(injuries).where(eq(injuries.careerId, career.id));
}, 900_000);

describe('the injury news of ten simulated weeks', () => {
  it("never writes more than 4 injury stories besides the coach's team, or 12 items besides the coaching ones, in a week", () => {
    const injuryPerWeek = new Map<number, number>();
    const perWeek = new Map<number, number>();
    for (const row of rows.filter((item) => item.type !== 'coaching')) {
      perWeek.set(row.week, (perWeek.get(row.week) ?? 0) + 1);
      if (row.type === 'injury' && !(row.teamIds as string[]).includes(careerTeam))
        injuryPerWeek.set(row.week, (injuryPerWeek.get(row.week) ?? 0) + 1);
    }

    expect(injuryPerWeek.size).toBeGreaterThan(3);
    expect(Math.max(...injuryPerWeek.values())).toBeLessThanOrEqual(4);
    expect(Math.max(...perWeek.values())).toBeLessThanOrEqual(12);
  });

  it("writes each story once, linked to a player, and one for every starter of the coach's team", () => {
    const stories = rows.filter((row) => row.type === 'injury');
    expect(new Set(stories.map((row) => row.dedupeKey)).size).toBe(stories.length);
    for (const story of stories) expect((story.playerIds as string[]).length).toBe(1);

    const careerStarterHurt = careerInjuries.filter(
      (row) => row.teamId === careerTeam && row.starter
    );
    expect(careerStarterHurt.length).toBeGreaterThan(0);
    for (const row of careerStarterHurt.filter((row) => row.week <= 9)) {
      const stored = stories.filter((story) => story.dedupeKey.endsWith(`:injury:${row.id}`));
      const sameWeek = rows.filter((item) => item.week === row.week && item.type !== 'coaching');
      expect(stored.length === 1 || sameWeek.length >= 12).toBe(true);
    }
  });
});
