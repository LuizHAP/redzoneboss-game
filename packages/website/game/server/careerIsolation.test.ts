import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { games, plays } from '@endzone/database/schema/games';
import { players } from '@endzone/database/schema/players';
import { playerStats } from '@endzone/database/schema/playerStats';
import { seasons, teamStats } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray, ne, or } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { finishGame } from '@game/server/actions/games/finishGame';
import { kickoff } from '@game/server/actions/games/kickoff';
import { playSnap } from '@game/server/actions/games/playSnap';
import { simulateGame } from '@game/server/actions/games/simulateGame';
import { setPlayerStatus } from '@game/server/actions/roster/setPlayerStatus';
import { advanceWeek } from '@game/server/actions/season/advanceWeek';
import { generatePlayoffs } from '@game/server/actions/season/generatePlayoffs';
import { getGamePage } from '@game/server/data/games/getGamePage';
import { getPlays } from '@game/server/data/games/getPlays';
import { getHub } from '@game/server/data/hub/getHub';
import { getMyTeam } from '@game/server/data/me/getMyTeam';
import { getRoster } from '@game/server/data/roster/getRoster';
import { getWeek } from '@game/server/data/schedule/getWeek';
import { getCurrentSeason } from '@game/server/data/season/getCurrentSeason';
import { getPlayoffBracket } from '@game/server/data/season/getPlayoffBracket';
import { getPlayoffSeeding } from '@game/server/data/season/getPlayoffSeeding';
import { compareTeams } from '@game/server/data/standings/compareTeams';
import { getGames } from '@game/server/data/standings/getGames';
import { getRankings } from '@game/server/data/standings/getRankings';
import { getStandings } from '@game/server/data/standings/getStandings';
import { getTeamGames } from '@game/server/data/standings/getTeamGames';
import { getTeamStats } from '@game/server/data/standings/getTeamStats';
import { getLeaders } from '@game/server/data/stats/getLeaders';
import type { TeamPlayer } from '@game/server/session/types';
import { careerForTest, OTHER_CAREER_PLAYER } from '@game/server/testing/careerForTest';
import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamGameForTest } from '@game/server/testing/teamGameForTest';
import { TEAM_PLAYER, teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const LONG = 240_000;

async function signedIn(authUserId: string): Promise<TeamPlayer> {
  const player = await playerForTest(authUserId);
  return { ...player, teamId: player.career!.teamId, career: player.career! };
}

// Every page query of the contract, as the screens make them for the player.
async function everyScreenOf(player: TeamPlayer, gameId: string, rivalId: string) {
  const { seasonId } = player.career;
  return {
    hub: await getHub(player),
    team: await getMyTeam(player),
    roster: await getRoster(player),
    season: await getCurrentSeason(seasonId),
    week: await getWeek(seasonId, 1),
    seeding: await getPlayoffSeeding(seasonId),
    bracket: await getPlayoffBracket(seasonId),
    standings: await getStandings(seasonId),
    rankings: await getRankings(seasonId),
    comparison: await compareTeams(seasonId, player.teamId, rivalId),
    teamStats: await getTeamStats(seasonId, player.teamId),
    gameRecords: await getGames({ seasonId, status: null, week: 1, limit: 50, offset: 0 }),
    teamGames: await getTeamGames(seasonId, player.teamId),
    leaders: await getLeaders(player, 'passingYards'),
    gamePage: await getGamePage(player, gameId),
    plays: await getPlays(seasonId, gameId),
  };
}

async function rowsOfSeason(db: Database, seasonId: string) {
  const seasonGames = await db.select().from(games).where(eq(games.seasonId, seasonId));
  const gameIds = seasonGames.map((game) => game.id);
  return {
    season: await db.select().from(seasons).where(eq(seasons.id, seasonId)),
    games: seasonGames,
    plays: await db.select().from(plays).where(inArray(plays.gameId, gameIds)),
    teamStats: await db.select().from(teamStats).where(eq(teamStats.seasonId, seasonId)),
    playerStats: await db.select().from(playerStats).where(eq(playerStats.seasonId, seasonId)),
  };
}

describe('two careers in the same database', () => {
  let db: Database;
  let first: TeamPlayer;
  let second: TeamPlayer;
  let firstGameId: string;
  let secondGameId: string;
  let secondOtherGameId: string;
  let rivalId: string;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    first = await teamPlayerForTest(db);
    await careerForTest(db, first.teamId);
    second = await signedIn(OTHER_CAREER_PLAYER);
    ({ gameId: firstGameId } = await teamGameForTest(db, first));
    ({ gameId: secondGameId, otherGameId: secondOtherGameId } = await teamGameForTest(db, second));
    const [game] = await db.select().from(games).where(eq(games.id, secondGameId));
    rivalId = game!.homeTeamId === second.teamId ? game!.awayTeamId : game!.homeTeamId;
  });

  it(
    'play independently: a whole week of one career leaves every screen of the other as it was',
    async () => {
      const before = await everyScreenOf(second, secondGameId, rivalId);
      const rowsBefore = await rowsOfSeason(db, second.career.seasonId);

      await signedIn(TEAM_PLAYER);
      expect(await kickoff({ gameId: firstGameId, receivingTeam: 'home', snap: 0 })).toMatchObject({
        ok: true,
      });
      expect(await finishGame({ gameId: firstGameId })).toMatchObject({ ok: true });
      const unplayed = await db
        .select({ id: games.id })
        .from(games)
        .where(
          and(
            eq(games.seasonId, first.career.seasonId),
            eq(games.week, 1),
            eq(games.status, 'scheduled')
          )
        );
      for (const game of unplayed) {
        expect(await simulateGame({ gameId: game.id })).toMatchObject({ ok: true });
      }
      const [benched] = await db
        .select({ id: players.id })
        .from(players)
        .where(and(eq(players.teamId, first.teamId), eq(players.status, 'active')))
        .limit(1);
      expect(await setPlayerStatus({ playerId: benched!.id, status: 'inactive' })).toMatchObject({
        ok: true,
      });
      expect(await advanceWeek({ week: 1 })).toEqual({
        ok: true,
        data: { currentWeek: 2, transition: null },
      });
      const firstRows = await rowsOfSeason(db, first.career.seasonId);
      expect(
        firstRows.games.filter((game) => game.week === 1 && game.status !== 'completed')
      ).toEqual([]);
      expect(firstRows.playerStats.length).toBeGreaterThan(0);
      const firstScreens = await everyScreenOf(first, firstGameId, rivalId);
      const records = Object.values(firstScreens.standings ?? {}).flatMap((conference) =>
        Object.values(conference).flat()
      );
      expect(firstScreens.season?.currentWeek).toBe(2);
      expect(firstScreens.hub?.season?.currentWeek).toBe(2);
      expect(records.reduce((sum, team) => sum + team.wins + team.losses + team.ties, 0)).toBe(32);
      expect(firstScreens.rankings.some((team) => team.wins > 0)).toBe(true);
      expect(firstScreens.gameRecords.every((game) => game.status === 'completed')).toBe(true);
      expect(firstScreens.teamGames.find((game) => game.week === 1)?.status).toBe('completed');
      expect(firstScreens.teamStats?.aggregateStats.gamesPlayed).toBe(1);
      expect(firstScreens.leaders?.rows[0]?.value).toBeGreaterThan(0);
      expect(firstScreens.gamePage?.initialization.finishedGame).not.toBeNull();
      expect(firstScreens.plays.length).toBeGreaterThan(0);
      expect(firstScreens.roster.roster.inactive.map((player) => player.id)).toContain(benched!.id);

      await signedIn(OTHER_CAREER_PLAYER);
      expect(await everyScreenOf(second, secondGameId, rivalId)).toEqual(before);
      expect(await rowsOfSeason(db, second.career.seasonId)).toEqual(rowsBefore);
      const [secondRow] = await db
        .select({ status: careerPlayers.status })
        .from(careerPlayers)
        .where(
          and(eq(careerPlayers.careerId, second.career.id), eq(careerPlayers.playerId, benched!.id))
        );
      expect(secondRow?.status).toBe('active');
    },
    LONG
  );

  it(
    "refuse every change one career aims at the other's games and season, writing nothing",
    async () => {
      const rowsBefore = await rowsOfSeason(db, second.career.seasonId);

      await signedIn(TEAM_PLAYER);
      for (const refused of [
        await kickoff({ gameId: secondGameId, receivingTeam: 'home', snap: 0 }),
        await playSnap({ gameId: secondGameId, playType: 'auto' }),
        await finishGame({ gameId: secondGameId }),
        await simulateGame({ gameId: secondGameId }),
        await simulateGame({ gameId: secondOtherGameId }),
        await generatePlayoffs({ seasonId: second.career.seasonId }),
      ]) {
        expect(refused).toMatchObject({ ok: false, error: 'not_allowed' });
      }
      expect(await getGamePage(first, secondGameId)).toBeNull();
      expect(await getPlays(first.career.seasonId, secondGameId)).toEqual([]);
      expect(await rowsOfSeason(db, second.career.seasonId)).toEqual(rowsBefore);
    },
    LONG
  );

  it('decide at kickoff only the other games of the same career and week', async () => {
    await signedIn(TEAM_PLAYER);
    await kickoff({ gameId: firstGameId, receivingTeam: 'home', snap: 0 });

    const started = await db
      .select({ seasonId: games.seasonId })
      .from(games)
      .where(and(ne(games.status, 'scheduled'), or(eq(games.week, 1), eq(games.week, 2))));
    expect(started.length).toBe(16);
    expect(started.every((game) => game.seasonId === first.career.seasonId)).toBe(true);
  });
});
