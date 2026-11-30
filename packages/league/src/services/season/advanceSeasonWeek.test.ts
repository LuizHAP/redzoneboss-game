import { careers } from '@endzone/database/schema/careers';
import { coachFirings } from '@endzone/database/schema/coachFirings';
import { games } from '@endzone/database/schema/games';
import { injuries } from '@endzone/database/schema/injuries';
import { leagueNews } from '@endzone/database/schema/leagueNews';
import { decidedPlays } from '@endzone/database/schema/liveGames';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, isNotNull, lte, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { advanceSeasonWeek } from './advanceSeasonWeek';
import {
  careerSeasonForTest,
  missPlayoffsForTest,
  seasonRow,
} from '../../testing/careerSeasonForTest';
import { hurtInWeek, injuryForTest } from '../../testing/injuriesForTest';
import { weekPlayerForTest } from '../../testing/weekPlayerForTest';
import { decideWeekGames } from '../backgroundGameSimulation/decideWeekGames/decideWeekGames';

let db: Database;
let seasonId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  seasonId = (await careerSeasonForTest(db)).seasonId;
  await db
    .update(games)
    .set({ status: 'completed', homeScore: 24, awayScore: 17 })
    .where(and(eq(games.seasonId, seasonId), lte(games.week, 16)));
});

const playoffGames = () =>
  db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, seasonId), isNotNull(games.playoffRound)));

describe('advancing a career season through the end of the regular season', () => {
  it('judges the AI coaches when the regular season closes and in no other week', async () => {
    await db
      .update(games)
      .set({ homeScore: 0, awayScore: 30 })
      .where(and(eq(games.seasonId, seasonId), eq(games.homeTeamId, 'team-kc')));

    const ordinary = await advanceSeasonWeek(db, { seasonId, week: 16 });
    const closing = await advanceSeasonWeek(db, { seasonId, week: 17 });

    const firings = await db.select().from(coachFirings).where(eq(coachFirings.seasonId, seasonId));
    expect(ordinary.blackMonday).toBeNull();
    expect(firings.length).toBeGreaterThan(0);
    expect(closing.blackMonday).toMatchObject({ firings: firings.length });
  });

  it('moves an ordinary week on with no stage change', async () => {
    const advanced = await advanceSeasonWeek(db, { seasonId, week: 16 });

    expect(advanced).toMatchObject({ currentWeek: 17, status: 'regular', transition: null });
    expect(await playoffGames()).toHaveLength(0);
  });

  it("starts the playoffs when the 2026 schedule's empty week 17 closes", async () => {
    const advanced = await advanceSeasonWeek(db, { seasonId, week: 17 });

    expect(advanced).toMatchObject({
      currentWeek: 18,
      status: 'playoffs',
      transition: 'playoffs_started',
    });
    expect(await playoffGames()).toHaveLength(6);
  });

  it('writes the division titles and the No. 1 seeds when the regular season closes', async () => {
    await advanceSeasonWeek(db, { seasonId, week: 17 });

    const rows = await db.select().from(leagueNews).where(eq(leagueNews.seasonId, seasonId));
    const playoffs = rows.filter((row) => row.type === 'playoffs' && row.week === 17);
    expect(playoffs.filter((row) => row.importance === 2)).toHaveLength(8);
    expect(playoffs.filter((row) => row.importance === 3)).toHaveLength(2);
    expect(
      playoffs.map((row) => row.title).filter((title) => title.includes('No. 1 seed'))
    ).toEqual(
      expect.arrayContaining([expect.stringContaining('AFC'), expect.stringContaining('NFC')])
    );
  });

  it('writes no playoff picture when an ordinary week closes', async () => {
    await advanceSeasonWeek(db, { seasonId, week: 16 });

    const rows = await db.select().from(leagueNews).where(eq(leagueNews.seasonId, seasonId));
    expect(rows.filter((row) => row.type === 'playoffs')).toHaveLength(0);
  });

  it('schedules the Wild Card round once when week 17 is closed twice', async () => {
    await advanceSeasonWeek(db, { seasonId, week: 17 });
    const again = await advanceSeasonWeek(db, { seasonId, week: 17 });

    expect(again).toMatchObject({ currentWeek: 18, transition: null });
    expect(await playoffGames()).toHaveLength(6);
    expect(await seasonRow(db, seasonId)).toMatchObject({ currentWeek: 18, status: 'playoffs' });
  });

  it('refuses to advance a completed season', async () => {
    await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, seasonId));

    await expect(advanceSeasonWeek(db, { seasonId, week: 22 })).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  // A late advance of week 16 set the playoff season back to week 17.
  it('refuses a stale week the season already moved past, leaving the season where it is', async () => {
    await advanceSeasonWeek(db, { seasonId, week: 17 });

    await expect(advanceSeasonWeek(db, { seasonId, week: 16 })).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(await seasonRow(db, seasonId)).toMatchObject({ currentWeek: 18, status: 'playoffs' });
  });
});

describe('advancing a playoff round without the player in it', () => {
  const WILD_CARD = 18;
  const roundGames = () =>
    db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, WILD_CARD)));

  beforeEach(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    await missPlayoffsForTest(db, seasonId, 'team-gb');
    await advanceSeasonWeek(db, { seasonId, week: 17 });
  });

  it('decides the round with the week player and closes it with those results', async () => {
    const decided = await decideWeekGames(db, { seasonId, week: WILD_CARD }, weekPlayerForTest(db));
    const finals = new Map(
      decided.filter((play) => play.isFinal === true).map((play) => [play.gameId, play])
    );

    const advanced = await advanceSeasonWeek(db, {
      seasonId,
      week: WILD_CARD,
      weekPlayer: weekPlayerForTest(db),
    });

    expect(advanced).toMatchObject({ currentWeek: 19, transition: 'round_scheduled' });
    const round = await roundGames();
    expect(round.map((game) => game.status)).toEqual(Array(6).fill('completed'));
    for (const game of round) {
      expect([game.homeScore, game.awayScore]).toEqual([
        finals.get(game.id)?.homeScore,
        finals.get(game.id)?.awayScore,
      ]);
    }
  }, 180_000);

  it("refuses to decide the career team's own playoff game", async () => {
    const [own] = await roundGames();
    await db
      .update(careers)
      .set({ teamId: own!.homeTeamId })
      .where(eq(careers.id, (await seasonRow(db, seasonId)).careerId!));

    await expect(
      advanceSeasonWeek(db, { seasonId, week: WILD_CARD, weekPlayer: weekPlayerForTest(db) })
    ).rejects.toMatchObject({ statusCode: 409 });
    expect((await roundGames()).map((game) => game.status)).toEqual(Array(6).fill('scheduled'));
    expect(await db.select().from(decidedPlays)).toHaveLength(0);
    expect(await seasonRow(db, seasonId)).toMatchObject({ currentWeek: WILD_CARD });
  });

  it('leaves a regular-season week to the caller, as before', async () => {
    const career = await careerSeasonForTest(db, 'team-chi');

    await expect(
      advanceSeasonWeek(db, {
        seasonId: career.seasonId,
        week: 1,
        weekPlayer: weekPlayerForTest(db),
      })
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(await db.select().from(decidedPlays)).toHaveLength(0);
  });
});

describe('advancing a week and injuries', () => {
  it('takes one week off an open injury and none when the same week is advanced again', async () => {
    const [season] = await db.select().from(seasons).where(eq(seasons.id, seasonId));
    const careerId = season!.careerId;
    const { rows } = (await db.execute(
      sql`select id from players where career_id is null and team_id = 'team-gb' limit 1`
    )) as unknown as { rows: Array<{ id: string }> };
    await hurtInWeek(db, { id: careerId!, seasonId }, 2, [
      injuryForTest(rows[0]!.id, { weeks: 3 }),
    ]);

    await advanceSeasonWeek(db, { seasonId, week: 3 });
    await advanceSeasonWeek(db, { seasonId, week: 3 }).catch(() => undefined);

    const [row] = await db.select().from(injuries);
    expect(row).toMatchObject({ weeksLeft: 2, countedWeek: 3 });
  });
});
