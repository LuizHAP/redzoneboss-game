import { decidedPlays, games, seasons, type NewPlay } from '@endzone/database/schema/schema';
import { DrizzlePlayerRepository } from '@endzone/league/repositories/player/drizzlePlayerRepository';
import { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { decideGame } from '@endzone/league/services/backgroundGameSimulation/decideWeekGames/decideWeekGames';
import { PlayExecutionService } from '@endzone/league/services/backgroundGameSimulation/playExecutionService';
import { loadWeekRosters } from '@endzone/league/services/backgroundGameSimulation/weekRosters/weekRosters';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { and, asc, eq, ne } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

type Db = Awaited<ReturnType<typeof initTestDatabase>>;

let db: Db;
let liveGameId: string;
let weekGameIds: string[];

function newFacade(): BackgroundGameSimulationFacade {
  return new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
}

const decidedRows = async () =>
  (
    await db
      .select()
      .from(decidedPlays)
      .orderBy(asc(decidedPlays.gameId), asc(decidedPlays.ordinal))
  ).map(({ revealed: _revealed, ...play }) => play);

beforeAll(async () => {
  db = await initTestDatabase();
  const [season] = await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1);
  const week = await db
    .select({ id: games.id })
    .from(games)
    .where(and(eq(games.seasonId, season!.id), eq(games.week, 1)));
  liveGameId = week[0]!.id;
  weekGameIds = week.slice(1).map((game) => game.id);
});

describe("the week's other games", () => {
  it('are each played to the end once, at the player kickoff', async () => {
    await newFacade().executeLiveOpeningKickoff(liveGameId, 'home', 0);
    const decided = await decidedRows();

    expect(new Set(decided.map((play) => play.gameId))).toEqual(new Set(weekGameIds));
    for (const gameId of weekGameIds) {
      const plays = decided.filter((play) => play.gameId === gameId);
      expect(plays.map((play) => play.ordinal)).toEqual(plays.map((_, index) => index));
      expect(plays.filter((play) => play.isFinal)).toEqual([plays.at(-1)]);
    }

    await newFacade().executeLiveOpeningKickoff(liveGameId, 'home', 0);
    await newFacade().executeLivePlay(liveGameId, 'auto', undefined, 1);
    expect(await decidedRows()).toEqual(decided);
  });

  it('leaves a game no longer scheduled undecided', async () => {
    const [started] = await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.week, 2), ne(games.id, liveGameId)))
      .limit(1);
    await db.update(games).set({ status: 'in_progress' }).where(eq(games.id, started!.id));
    const [live] = await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.week, 2), ne(games.id, started!.id)))
      .limit(1);

    await newFacade().executeLiveOpeningKickoff(live!.id, 'home', 0);

    const decided = await db
      .select({ gameId: decidedPlays.gameId })
      .from(decidedPlays)
      .where(eq(decidedPlays.gameId, started!.id));
    expect(decided).toEqual([]);
  });

  it('gives the same plays for the same game seed', async () => {
    const [game] = await db.select().from(games).where(eq(games.id, weekGameIds[0]!));
    const decideOnce = async () => {
      const player = newFacade().weekGamePlayer;
      const rosters = await loadWeekRosters(db, game!.seasonId);
      const plays = await decideGame(await player.prepare(game!, rosters), player.playSnap);
      return plays.map(({ row, ...play }) => {
        const { id: _id, ...saved } = row as NewPlay;
        return { ...play, row: saved };
      });
    };

    const first = await decideOnce();

    expect(first.length).toBeGreaterThan(100);
    expect(await decideOnce()).toEqual(first);
  });
});
