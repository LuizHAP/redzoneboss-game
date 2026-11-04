import { games, plays, seasons, teamGameStats } from '@endzone/database/schema/schema';
import { DrizzlePlayerRepository } from '@endzone/league/repositories/player/drizzlePlayerRepository';
import { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { PlayExecutionService } from '@endzone/league/services/backgroundGameSimulation/playExecutionService';
import { revealWeekToEnd } from '@endzone/league/services/backgroundGameSimulation/revealWeekGames/revealWeekToEnd';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { and, asc, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

type Db = Awaited<ReturnType<typeof initTestDatabase>>;

// A new facade holds nothing from earlier requests: it is what a restarted server, or another
// server process, sees.
function newFacade(db: Db): BackgroundGameSimulationFacade {
  return new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
}

async function firstWeekGame(db: Db): Promise<string> {
  const [season] = await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1);
  const [game] = await db
    .select({ id: games.id })
    .from(games)
    .where(and(eq(games.seasonId, season!.id), eq(games.week, 1)))
    .limit(1);
  return game!.id;
}

async function playByPlay(db: Db, gameId: string) {
  return db
    .select({
      quarter: plays.quarter,
      time: plays.time,
      down: plays.down,
      distance: plays.distance,
      yardLine: plays.yardLine,
      playType: plays.playType,
      result: plays.result,
      description: plays.description,
      isScoring: plays.isScoring,
    })
    .from(plays)
    .where(eq(plays.gameId, gameId))
    .orderBy(asc(plays.sequence));
}

/** Plays a whole game, the server calling every play, building a new facade every `every` snaps. */
async function playWholeGame(db: Db, gameId: string, every: number): Promise<number> {
  let facade = newFacade(db);
  for (let snap = 0; snap < 400; snap++) {
    if (snap > 0 && snap % every === 0) facade = newFacade(db);
    try {
      const { gameState } = await facade.executeLivePlay(gameId, 'auto');
      if (gameState.isCompleted) return snap + 1;
    } catch (error) {
      if (error instanceof Error && error.message === 'Game is over') return snap + 1;
      throw error;
    }
  }
  throw new Error('The game did not end in 400 snaps');
}

function unearnedKickoffs(saved: Awaited<ReturnType<typeof playByPlay>>) {
  return saved.filter(
    (play, index) =>
      index > 0 &&
      play.playType === 'kickoff' &&
      !(play.time === '15:00' && (play.quarter === 3 || play.quarter >= 5)) &&
      !saved[index - 1]!.isScoring &&
      !['extra_point', 'two_point_conversion'].includes(saved[index - 1]!.playType)
  );
}

describe('a live game without state in the server', () => {
  it('plays the same game when the server goes away every ten snaps', async () => {
    let db = await initTestDatabase();
    const gameId = await firstWeekGame(db);
    await playWholeGame(db, gameId, 10);
    const withDrops = await playByPlay(db, gameId);

    db = await initTestDatabase();
    await playWholeGame(db, gameId, Number.POSITIVE_INFINITY);
    const withoutDrops = await playByPlay(db, gameId);

    expect(withDrops.length).toBeGreaterThan(100);
    expect(withDrops).toEqual(withoutDrops);
  }, 240_000);

  it('kicks off once, though every snap starts on a new server', async () => {
    const db = await initTestDatabase();
    const gameId = await firstWeekGame(db);
    for (let snap = 0; snap < 6; snap++) {
      await newFacade(db).executeLivePlay(gameId, 'auto');
    }

    const saved = await playByPlay(db, gameId);
    expect(saved[0]?.playType).toBe('kickoff');
    expect(unearnedKickoffs(saved)).toEqual([]);
  }, 120_000);

  it('keeps the week on the clock of a game in progress when the week is asked to end', async () => {
    const db = await initTestDatabase();
    const gameId = await firstWeekGame(db);
    const facade = newFacade(db);
    for (let snap = 0; snap < 10; snap++) await facade.executeLivePlay(gameId, 'auto');
    const before = await playByPlay(db, gameId);
    const [game] = await db.select().from(games).where(eq(games.id, gameId));
    const week = { seasonId: game!.seasonId, week: game!.week };
    const weekGames = () =>
      db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, week.seasonId), eq(games.week, week.week)))
        .orderBy(asc(games.id));
    const weekBefore = await weekGames();

    await db.transaction((tx) => revealWeekToEnd(tx, week));

    expect(await playByPlay(db, gameId)).toEqual(before);
    expect(await weekGames()).toEqual(weekBefore);
  }, 120_000);

  it('finishes with Sim to End a game the server lost track of', async () => {
    const db = await initTestDatabase();
    const gameId = await firstWeekGame(db);
    const before = newFacade(db);
    for (let snap = 0; snap < 20; snap++) await before.executeLivePlay(gameId, 'auto');

    const { gameState: final } = await newFacade(db).finishLiveGame(gameId);

    expect(final.isCompleted).toBe(true);
    expect(unearnedKickoffs(await playByPlay(db, gameId))).toEqual([]);
    const [row] = await db.select().from(games).where(eq(games.id, gameId));
    expect(row).toMatchObject({ status: 'completed', homeScore: final.homeScore });
    expect(
      await db.select().from(teamGameStats).where(eq(teamGameStats.gameId, gameId))
    ).toHaveLength(2);
  }, 120_000);
});
