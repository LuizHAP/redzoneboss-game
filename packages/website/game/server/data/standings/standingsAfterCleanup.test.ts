import { games, plays } from '@endzone/database/schema/games';
import { decidedPlays } from '@endzone/database/schema/liveGames';
import type { Database } from '@endzone/database/types';
import { revealWeekToEnd } from '@endzone/league/services/backgroundGameSimulation/revealWeekGames/revealWeekToEnd';
import { and, eq, inArray, ne } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { compareTeams } from './compareTeams';
import { getGames } from './getGames';
import { getRankings } from './getRankings';
import { getStandings } from './getStandings';
import { getTeamGames } from './getTeamGames';
import { getTeamStats } from './getTeamStats';

import { finishGame } from '@game/server/actions/games/finishGame';
import { kickoff } from '@game/server/actions/games/kickoff';
import { advanceWeek } from '@game/server/actions/season/advanceWeek';
import { getLeaders } from '@game/server/data/stats/getLeaders';
import type { TeamPlayer } from '@game/server/session/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamGameForTest } from '@game/server/testing/teamGameForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const LONG = 240_000;

// The advance recalculates the records, which stamps their rows again without changing them.
function withoutUpdatedAt(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(withoutUpdatedAt);
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => key !== 'updatedAt')
        .map(([key, inner]) => [key, withoutUpdatedAt(inner)])
    );
  }
  return value;
}

async function standingsScreens(player: TeamPlayer, home: string, away: string) {
  const { seasonId } = player.career;
  const history = await getTeamGames(seasonId, home);
  return withoutUpdatedAt({
    standings: await getStandings(seasonId),
    rankings: await getRankings(seasonId),
    comparison: await compareTeams(seasonId, home, away),
    teamStats: await getTeamStats(seasonId, home),
    leaders: await getLeaders(player, 'passingYards'),
    gameRecords: await getGames({ seasonId, status: null, week: 1, limit: 50, offset: 0 }),
    history: history.map(({ playCount: _count, ...game }) => game),
  });
}

describe("a career's standings once the week's other games lose their plays", () => {
  let db: Database;
  let player: TeamPlayer;
  let gameId: string;
  let otherGameId: string;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    player = await teamPlayerForTest(db);
    ({ gameId, otherGameId } = await teamGameForTest(db, player));
  });

  it(
    'show the same numbers, while only the career team keeps its play-by-play',
    async () => {
      await kickoff({ gameId, receivingTeam: 'home', snap: 0 });
      await finishGame({ gameId });
      await db.transaction((tx) =>
        revealWeekToEnd(tx, { seasonId: player.career.seasonId, week: 1 })
      );
      const [other] = await db.select().from(games).where(eq(games.id, otherGameId));
      const before = await standingsScreens(player, other!.homeTeamId, other!.awayTeamId);
      const others = await db
        .select({ id: games.id })
        .from(games)
        .where(
          and(eq(games.seasonId, player.career.seasonId), eq(games.week, 1), ne(games.id, gameId))
        );
      const otherIds = others.map((game) => game.id);
      expect(await db.select().from(plays).where(inArray(plays.gameId, otherIds))).not.toEqual([]);

      expect(await advanceWeek({ week: 1 })).toEqual({
        ok: true,
        data: { currentWeek: 2, transition: null },
      });

      expect(await standingsScreens(player, other!.homeTeamId, other!.awayTeamId)).toEqual(before);
      expect(await db.select().from(plays).where(inArray(plays.gameId, otherIds))).toEqual([]);
      expect(
        await db.select().from(decidedPlays).where(inArray(decidedPlays.gameId, otherIds))
      ).toEqual([]);
      expect(
        (await db.select().from(plays).where(eq(plays.gameId, gameId))).length
      ).toBeGreaterThan(100);
    },
    LONG
  );

  it(
    'drop an earlier week the player left without advancing when a later week advances',
    async () => {
      await kickoff({ gameId, receivingTeam: 'home', snap: 0 });
      await finishGame({ gameId });
      await db.transaction((tx) =>
        revealWeekToEnd(tx, { seasonId: player.career.seasonId, week: 1 })
      );
      await db
        .update(games)
        .set({ status: 'completed' })
        .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, 2)));
      const weekOneOthers = (
        await db
          .select({ id: games.id })
          .from(games)
          .where(
            and(eq(games.seasonId, player.career.seasonId), eq(games.week, 1), ne(games.id, gameId))
          )
      ).map((game) => game.id);

      expect(await advanceWeek({ week: 2 })).toMatchObject({ ok: true });

      expect(await db.select().from(plays).where(inArray(plays.gameId, weekOneOthers))).toEqual([]);
      expect(
        (await db.select().from(plays).where(eq(plays.gameId, gameId))).length
      ).toBeGreaterThan(100);
    },
    LONG
  );

  it("leave the league's base season and its plays alone", async () => {
    const [baseGame] = await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.seasonId, 'season-2026'), eq(games.week, 1)))
      .limit(1);
    await db.insert(plays).values({
      id: 'base-play',
      gameId: baseGame!.id,
      quarter: 1,
      time: '15:00',
      down: 1,
      distance: 10,
      yardLine: 25,
      playType: 'run',
      result: 'gain',
      description: 'A base season play',
      teamId: 'team-buf',
    });
    await db
      .update(games)
      .set({ status: 'completed' })
      .where(eq(games.seasonId, player.career.seasonId));

    expect(await advanceWeek({ week: 1 })).toMatchObject({ ok: true });

    expect(await db.select().from(plays).where(eq(plays.id, 'base-play'))).toHaveLength(1);
  });
});
