import type { HubGame, HubSnapshot } from '@endzone/shared/types/hub';
import { roundOfWeek } from '@endzone/shared/utils/playoffWeeks';

import { selectResults, selectUpcoming, selectWeekGames } from './selectTeamGames';
import type { HubSnapshotInput } from './types';
import { buildJobStanding } from '../../job/buildJobStanding/buildJobStanding';
import { displayedWeek } from '../../season/displayedWeek/displayedWeek';
import { assignKickoffs } from '../assignKickoffs/assignKickoffs';
import { buildDivisionTable } from '../buildDivisionTable/buildDivisionTable';
import { buildOffseasonSummary } from '../buildOffseasonSummary/buildOffseasonSummary';
import { buildPlayoffPicture } from '../buildPlayoffPicture/buildPlayoffPicture';
import { buildSeasonResult } from '../buildSeasonResult/buildSeasonResult';
import { buildWeekCard } from '../buildWeekCard/buildWeekCard';
import { buildWeekRecap } from '../buildWeekRecap/buildWeekRecap';
import { lineupStrength } from '../lineupStrength/lineupStrength';
import { summarizeRoster } from '../summarizeRoster/summarizeRoster';
import { toHubGame } from '../toHubGame/toHubGame';

const STARTING_JOB = buildJobStanding({
  goal: 'playoffs',
  expectedWinRate: 0.5,
  startTrust: 60,
  rows: [],
  wins: 0,
  gamesPlayed: 0,
});

const NO_STATS = { wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0 };

function matchupStrength(game: HubGame, input: HubSnapshotInput): { home: number; away: number } {
  const own = lineupStrength(input.players);
  const opponent = lineupStrength(input.opponentPlayers);
  return game.home.team.id === input.team.id
    ? { home: own, away: opponent }
    : { home: opponent, away: own };
}

export function buildHubSnapshot(input: HubSnapshotInput): HubSnapshot {
  const { team, season } = input;
  const roster = summarizeRoster(input.players, input.salaryCap, input.salaryFloor);
  const market = input.market ?? {
    window: 'closed' as const,
    space: roster.salaryCap - roster.payroll,
    freeAgentCount: 0,
  };

  if (!season) {
    return {
      team,
      season: null,
      record: { ...NO_STATS, divisionPosition: null },
      weekCard: null,
      weekGames: [],
      results: [],
      upcoming: [],
      division: [],
      roster,
      playoffs: null,
      seasonResult: null,
      offseason: null,
      recap: null,
      news: [],
      job: input.job ?? STARTING_JOB,
      press: null,
      market,
      draft: null,
      renewals: null,
      tradeProposals: null,
    };
  }

  const currentWeek = displayedWeek(input.seasonGames, season);
  const statsById = new Map(input.teamStats.map((s) => [s.teamId, s]));
  const ownStats = statsById.get(team.id);
  const playoff = { seed: ownStats?.playoffSeed ?? null, finish: ownStats?.playoffFinish ?? null };
  const kickoffs = assignKickoffs(input.seasonGames);
  const games = input.seasonGames.map((g) => {
    const kickoff = kickoffs.get(g.id);
    if (!kickoff) throw new Error(`Game ${g.id} has no kickoff`);
    return toHubGame(g, input.teamsById, statsById, kickoff);
  });
  const teamGames = games.filter((g) => g.home.team.id === team.id || g.away.team.id === team.id);
  const division = buildDivisionTable(input.divisionStandings);

  const { wins, losses, ties, pointsFor, pointsAgainst } = statsById.get(team.id) ?? NO_STATS;
  const divisionPosition = division.find((r) => r.team.id === team.id)?.position ?? null;
  const weekGame = teamGames.find((g) => g.week === currentWeek);

  return {
    team,
    season: { ...season, currentWeek },
    record: { wins, losses, ties, pointsFor, pointsAgainst, divisionPosition },
    weekCard: buildWeekCard({
      currentWeek,
      teamId: team.id,
      teamGames,
      strength: weekGame ? matchupStrength(weekGame, input) : null,
      season,
      playoff,
    }),
    weekGames: selectWeekGames(games, currentWeek),
    results: selectResults(teamGames),
    upcoming: selectUpcoming(teamGames),
    division,
    roster,
    playoffs:
      season.status === 'playoffs'
        ? buildPlayoffPicture({
            teamId: team.id,
            round: roundOfWeek(season.totalWeeks, currentWeek) ?? 'wild_card',
            teamsById: input.teamsById,
            teamStats: input.teamStats,
          })
        : null,
    seasonResult:
      season.status === 'completed'
        ? buildSeasonResult({
            teamId: input.seasonResultTeamId ?? team.id,
            year: season.year,
            games,
            teamsById: input.teamsById,
            teamStats: input.teamStats,
          })
        : null,
    offseason: teamGames.some((game) => game.status === 'completed')
      ? null
      : buildOffseasonSummary(season.year - 1, input.offseasonRows ?? []),
    recap:
      input.recapWeek === undefined
        ? null
        : buildWeekRecap({
            week: input.recapWeek,
            teamId: team.id,
            games,
            highlights: input.recapHighlights ?? [],
            season: { ...season, displayedWeek: currentWeek },
            playoff,
          }),
    news: input.news ?? [],
    job: input.job ?? STARTING_JOB,
    press: input.press ?? null,
    market,
    draft: input.draft ?? null,
    renewals: input.renewals ?? null,
    tradeProposals: input.tradeProposals ?? null,
  };
}
