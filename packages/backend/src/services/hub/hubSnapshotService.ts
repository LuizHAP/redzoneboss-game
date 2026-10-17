import {
  games,
  players,
  seasons,
  stadiums,
  teamStats,
  teams,
} from '@endzone/database/schema/schema';
import type { HubSnapshot, HubTeam } from '@endzone/shared/types/hub';
import { eq } from 'drizzle-orm';

import { getDatabase, type Database } from '@/db/connection';
import { buildHubSnapshot } from '@/domains/hub/buildHubSnapshot/buildHubSnapshot';
import type { HubPlayer } from '@/domains/hub/buildHubSnapshot/types';
import { toHubTeamSummary } from '@/domains/hub/toHubGame/toHubTeamSummary';
import type { HubGameRow } from '@/domains/hub/toHubGame/types';
import { findCurrentWeek } from '@/domains/season/findCurrentWeek/findCurrentWeek';
import { StandingsCalculatorService } from '@/domains/standings/standingsCalculatorService';
import { DrizzleGameRepository } from '@/repositories/game/drizzleGameRepository';
import { DrizzleLeagueRulesRepository } from '@/repositories/leagueRules/drizzleLeagueRulesRepository';
import { DrizzleSeasonRepository } from '@/repositories/season/drizzleSeasonRepository';
import { DrizzleTeamRepository } from '@/repositories/team/drizzleTeamRepository';
import { resolveCurrentSeasonId } from '@/services/season/resolveCurrentSeasonId';

async function loadTeam(db: Database, teamId: string): Promise<HubTeam | null> {
  const rows = await db
    .select({ team: teams, stadium: stadiums })
    .from(teams)
    .leftJoin(stadiums, eq(teams.stadiumId, stadiums.id))
    .where(eq(teams.id, teamId))
    .limit(1);
  const row = rows[0];
  if (!row) return null;

  return {
    ...toHubTeamSummary(row.team),
    conference: row.team.conference,
    division: row.team.division,
    stadium: row.stadium ? { name: row.stadium.name, capacity: row.stadium.capacity } : null,
  };
}

function loadPlayers(db: Database, teamId: string): Promise<HubPlayer[]> {
  return db
    .select({
      id: players.id,
      firstName: players.firstName,
      lastName: players.lastName,
      position: players.position,
      number: players.number,
      overallRating: players.overallRating,
      salary: players.salary,
      isStarter: players.isStarter,
    })
    .from(players)
    .where(eq(players.teamId, teamId));
}

function loadSeasonGames(db: Database, seasonId: string): Promise<HubGameRow[]> {
  return db
    .select({
      id: games.id,
      week: games.week,
      status: games.status,
      scheduledDate: games.scheduledDate,
      homeTeamId: games.homeTeamId,
      awayTeamId: games.awayTeamId,
      homeScore: games.homeScore,
      awayScore: games.awayScore,
    })
    .from(games)
    .where(eq(games.seasonId, seasonId));
}

function currentOpponentId(seasonGames: HubGameRow[], teamId: string): string | null {
  const week = findCurrentWeek(seasonGames);
  const game = seasonGames.find(
    (g) => g.week === week && (g.homeTeamId === teamId || g.awayTeamId === teamId)
  );
  if (!game) return null;
  return game.homeTeamId === teamId ? game.awayTeamId : game.homeTeamId;
}

export async function loadHubSnapshot(teamId: string): Promise<HubSnapshot | null> {
  const db = getDatabase();
  if (!db) throw new Error('Database not initialized');

  const team = await loadTeam(db, teamId);
  if (!team) return null;

  const teamPlayers = await loadPlayers(db, teamId);
  const { salaryCap } = await new DrizzleLeagueRulesRepository(db).getRules();
  const seasonId = await resolveCurrentSeasonId();
  const season =
    seasonId !== null
      ? ((await db.select().from(seasons).where(eq(seasons.id, seasonId)).limit(1))[0] ?? null)
      : null;

  if (!season) {
    return buildHubSnapshot({
      team,
      season: null,
      teamsById: new Map(),
      seasonGames: [],
      teamStats: [],
      divisionStandings: [],
      players: teamPlayers,
      opponentPlayers: [],
      salaryCap,
    });
  }

  const allTeams = await db.select().from(teams);
  const seasonGames = await loadSeasonGames(db, season.id);
  const seasonStats = await db.select().from(teamStats).where(eq(teamStats.seasonId, season.id));
  const standings = new StandingsCalculatorService(
    new DrizzleTeamRepository(db),
    new DrizzleSeasonRepository(db),
    new DrizzleGameRepository(db)
  );
  const divisionStandings = await standings.calculateDivisionStandings(
    season.id,
    team.conference,
    team.division
  );
  const opponentId = currentOpponentId(seasonGames, teamId);
  const opponentPlayers = opponentId !== null ? await loadPlayers(db, opponentId) : [];

  return buildHubSnapshot({
    team,
    season: {
      id: season.id,
      year: season.year,
      status: season.status,
      totalWeeks: season.totalWeeks,
    },
    teamsById: new Map(allTeams.map((t) => [t.id, t])),
    seasonGames,
    teamStats: seasonStats,
    divisionStandings,
    players: teamPlayers,
    opponentPlayers,
    salaryCap,
  });
}
