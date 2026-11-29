import { games, seasons, stadiums, teamStats, teams } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import type { HubSnapshot, HubTeam } from '@endzone/shared/types/hub';
import { eq } from 'drizzle-orm';

import { currentOpponentId } from './currentOpponentId';
import { loadOffseasonRows } from './loadOffseasonRows';
import { buildHubSnapshot } from '../../domains/hub/buildHubSnapshot/buildHubSnapshot';
import type { HubPlayer } from '../../domains/hub/buildHubSnapshot/types';
import { toHubTeamSummary } from '../../domains/hub/toHubGame/toHubTeamSummary';
import type { HubGameRow } from '../../domains/hub/toHubGame/types';
import { StandingsCalculatorService } from '../../domains/standings/standingsCalculatorService';
import { DrizzleGameRepository } from '../../repositories/game/drizzleGameRepository';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { BASE_ROSTER, rosterOf } from '../../repositories/roster/rosterOf';
import { rosterScopeOfSeason } from '../../repositories/roster/rosterScopeOfSeason';
import type { RosterScope } from '../../repositories/roster/types';
import { DrizzleSeasonRepository } from '../../repositories/season/drizzleSeasonRepository';
import { DrizzleTeamRepository } from '../../repositories/team/drizzleTeamRepository';
import { loadDraftBlock } from '../draft/loadDraftBlock';
import { teamPlayedWith } from '../job/employedOffer/teamPlayedWith';
import { loadJobStanding } from '../job/loadJobStanding';
import { loadMarketBlock } from '../market/loadMarketBlock';
import { loadHubNews, loadWeekHighlights } from '../news/loadHubNews';
import { loadPressQuestion } from '../press/loadPressQuestion';
import { loadRenewalsBlock } from '../renewal/loadRenewalsBlock';
import { resolveCurrentSeasonId } from '../season/resolveCurrentSeasonId';
import { loadTradeProposalsBlock } from '../trade/loadTradeProposalsBlock';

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

function loadPlayers(db: Database, scope: RosterScope, teamId: string): Promise<HubPlayer[]> {
  const roster = rosterOf(db, scope);
  return db
    .select({
      id: roster.id,
      firstName: roster.firstName,
      lastName: roster.lastName,
      position: roster.position,
      number: roster.number,
      overallRating: roster.overallRating,
      salary: roster.salary,
      isStarter: roster.isStarter,
    })
    .from(roster)
    .where(eq(roster.teamId, teamId));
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
      playoffRound: games.playoffRound,
      quarter: games.quarter,
      timeRemaining: games.timeRemaining,
      stadiumName: stadiums.name,
    })
    .from(games)
    .leftJoin(stadiums, eq(games.stadiumId, stadiums.id))
    .where(eq(games.seasonId, seasonId));
}

// A career passes its own season; without one, the Express's current base season.
export async function loadHubSnapshot(
  db: Database,
  teamId: string,
  careerSeasonId?: string,
  recapWeek?: number
): Promise<HubSnapshot | null> {
  const team = await loadTeam(db, teamId);
  if (!team) return null;

  const scope =
    careerSeasonId === undefined ? BASE_ROSTER : await rosterScopeOfSeason(db, careerSeasonId);
  const teamPlayers = await loadPlayers(db, scope, teamId);
  const { salaryCap, salaryFloor } = await new DrizzleLeagueRulesRepository(db).getRules();
  const seasonId = await resolveCurrentSeasonId(db, careerSeasonId);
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
      salaryFloor,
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
  const opponentId = currentOpponentId(seasonGames, season, teamId);
  const offseasonRows = await loadOffseasonRows(db, season, seasonGames, teamId);
  const opponentPlayers = opponentId !== null ? await loadPlayers(db, scope, opponentId) : [];

  const newsThrough = (season.currentWeek ?? 1) - 1;
  return buildHubSnapshot({
    team,
    season: {
      id: season.id,
      year: season.year,
      status: season.status,
      totalWeeks: season.totalWeeks,
      currentWeek: season.currentWeek ?? 1,
    },
    teamsById: new Map(allTeams.map((t) => [t.id, t])),
    seasonGames,
    teamStats: seasonStats,
    divisionStandings,
    players: teamPlayers,
    opponentPlayers,
    salaryCap,
    salaryFloor,
    offseasonRows,
    recapWeek,
    seasonResultTeamId:
      season.careerId !== null && season.status === 'completed'
        ? await teamPlayedWith(db, season.careerId, season.id, teamId)
        : undefined,
    news: await loadHubNews(db, season.id, newsThrough, teamId),
    press: season.careerId === null ? null : await loadPressQuestion(db, season.careerId),
    job:
      season.careerId === null
        ? undefined
        : await loadJobStanding(
            db,
            season.careerId,
            season.id,
            teamId,
            seasonStats.find((stats) => stats.teamId === teamId) ?? { wins: 0, losses: 0, ties: 0 }
          ),
    market:
      season.careerId === null
        ? undefined
        : await loadMarketBlock(db, { careerId: season.careerId, teamId, seasonId: season.id }),
    draft:
      season.careerId === null
        ? null
        : await loadDraftBlock(db, { careerId: season.careerId, teamId, seasonId: season.id }),
    renewals:
      season.careerId === null
        ? null
        : await loadRenewalsBlock(db, { careerId: season.careerId, teamId, seasonId: season.id }),
    tradeProposals:
      season.careerId === null
        ? null
        : await loadTradeProposalsBlock(db, {
            careerId: season.careerId,
            teamId,
            seasonId: season.id,
          }),
    recapHighlights:
      recapWeek === undefined ? [] : await loadWeekHighlights(db, season.id, recapWeek, teamId),
  });
}
