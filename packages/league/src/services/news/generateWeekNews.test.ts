import { games, plays } from '@endzone/database/schema/games';
import { leagueNews } from '@endzone/database/schema/leagueNews';
import { players } from '@endzone/database/schema/players';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { generateWeekNews } from './generateWeekNews';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { hurtInWeek, injuryForTest } from '../../testing/injuriesForTest';
import { advanceSeasonWeek } from '../season/advanceSeasonWeek';

let db: Database;
let seasonId: string;

async function completeWeek(week: number, home = 20, away = 17) {
  await db
    .update(games)
    .set({ status: 'completed', homeScore: home, awayScore: away, quarter: 4 })
    .where(and(eq(games.seasonId, seasonId), eq(games.week, week)));
}

async function weekGames(week: number) {
  return db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, week)))
    .orderBy(games.id);
}

const news = () => db.select().from(leagueNews).where(eq(leagueNews.seasonId, seasonId));

async function passingGame(gameId: string, teamId: string, playerId: string, yards: number) {
  await db.insert(plays).values({
    id: crypto.randomUUID(),
    gameId,
    quarter: 1,
    time: '10:00',
    down: 1,
    distance: 10,
    yardLine: 25,
    playType: 'pass',
    result: 'complete',
    yardsGained: yards,
    playerId,
    description: 'pass',
    teamId,
  });
}

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  seasonId = (await careerSeasonForTest(db)).seasonId;
});

describe('generateWeekNews', () => {
  it('writes the week standing out from its games and plays, and a second run writes nothing', async () => {
    await completeWeek(1);
    const [blowout, overtime, quiet] = await weekGames(1);
    await db.update(games).set({ homeScore: 45, awayScore: 10 }).where(eq(games.id, blowout!.id));
    await db
      .update(games)
      .set({ homeScore: 23, awayScore: 20, quarter: 5 })
      .where(eq(games.id, overtime!.id));
    const [passer] = await db.select().from(players).where(eq(players.position, 'QB')).limit(1);
    await passingGame(quiet!.id, quiet!.homeTeamId, passer!.id, 412);

    const first = await generateWeekNews(db, seasonId, 1);
    const written = await news();
    const second = await generateWeekNews(db, seasonId, 1);

    expect(first.written).toBe(written.length);
    expect(second.written).toBe(0);
    expect(await news()).toHaveLength(written.length);
    expect(written.map((row) => [row.type, row.importance, row.gameId]).sort()).toEqual(
      [
        ['result', 3, blowout!.id],
        ['result', 2, overtime!.id],
        ['record', 3, quiet!.id],
      ].sort()
    );
    const record = written.find((row) => row.type === 'record')!;
    expect(record.title).toBe(
      `${passer!.firstName} ${passer!.lastName} sets a season best: 412 passing yards`
    );
    expect(record.body).not.toContain(passer!.lastName);
    expect(record.body).not.toContain('412');
    expect(record.playerIds).toEqual([passer!.id]);
    expect(record.dedupeKey).toBe(
      `${seasonId}:1:record:${quiet!.id}:${passer!.id}:passingYards:412`
    );
  });

  it('writes the playoff picture only for the week that closes the regular season', async () => {
    await db.update(seasons).set({ status: 'playoffs' }).where(eq(seasons.id, seasonId));

    expect(await generateWeekNews(db, seasonId, 18)).toEqual({ written: 0 });
    expect(await news()).toHaveLength(0);
  });

  it('makes no news of a week with nothing standing out', async () => {
    await completeWeek(1);

    expect(await generateWeekNews(db, seasonId, 1)).toEqual({ written: 0 });
  });

  it('only calls a line a record when it beats the earlier weeks', async () => {
    const [passer] = await db.select().from(players).where(eq(players.position, 'QB')).limit(1);
    for (const [week, yards] of [
      [1, 450],
      [2, 420],
    ] as const) {
      await completeWeek(week);
      const [game] = await weekGames(week);
      await passingGame(game!.id, game!.homeTeamId, passer!.id, yards);
      await generateWeekNews(db, seasonId, week);
    }

    const rows = await news();
    expect(rows.map((row) => [row.week, row.type])).toEqual(
      expect.arrayContaining([
        [1, 'record'],
        [2, 'performance'],
      ])
    );
  });

  it('is written inside the week a career advances, and not by a week that cannot advance', async () => {
    await completeWeek(1, 45, 10);

    await expect(advanceSeasonWeek(db, { seasonId, week: 2 })).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(await news()).toHaveLength(0);

    await advanceSeasonWeek(db, { seasonId, week: 1 });
    const rows = await news();
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.week === 1)).toBe(true);

    await advanceSeasonWeek(db, { seasonId, week: 1 });
    expect(await news()).toHaveLength(rows.length);
  });
});

describe('generateWeekNews and injuries', () => {
  it('writes a story for each injury that matters, once, with the drawn weeks and the player linked', async () => {
    await completeWeek(1);
    const [career] = (await db.select().from(seasons).where(eq(seasons.id, seasonId))).map(
      (season) => ({ id: season.careerId!, seasonId })
    );
    const wrs = await db
      .select()
      .from(players)
      .where(and(eq(players.position, 'WR'), eq(players.teamId, 'team-gb')))
      .limit(2);
    await hurtInWeek(db, career!, 1, [
      injuryForTest(wrs[0]!.id, { weeks: 6, name: 'knee' }),
      injuryForTest(wrs[1]!.id, { weeks: 1, starter: false }),
    ]);

    await generateWeekNews(db, seasonId, 1);
    await generateWeekNews(db, seasonId, 1);

    const stories = (await news()).filter((row) => row.type === 'injury');
    expect(stories).toHaveLength(1);
    expect(stories[0]).toMatchObject({
      playerIds: [wrs[0]!.id],
      title: expect.stringContaining('out 6 weeks with a knee injury'),
    });
  });
});
