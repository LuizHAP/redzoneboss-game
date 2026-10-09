import type { HubGame, HubSnapshot } from '@endzone/shared/types/hub';

import { selectResults, selectUpcoming, selectWeekGames } from './selectTeamGames';
import type { HubSnapshotInput } from './types';

import { buildDivisionTable } from '@/domains/hub/buildDivisionTable/buildDivisionTable';
import { buildWeekCard } from '@/domains/hub/buildWeekCard/buildWeekCard';
import { lineupStrength } from '@/domains/hub/lineupStrength/lineupStrength';
import { summarizeRoster } from '@/domains/hub/summarizeRoster/summarizeRoster';
import { toHubGame } from '@/domains/hub/toHubGame/toHubGame';
import { findCurrentWeek } from '@/domains/season/findCurrentWeek/findCurrentWeek';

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
  const roster = summarizeRoster(input.players, input.salaryCap);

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
    };
  }

  const currentWeek = findCurrentWeek(input.seasonGames);
  const statsById = new Map(input.teamStats.map((s) => [s.teamId, s]));
  const games = input.seasonGames.map((g) => toHubGame(g, input.teamsById, statsById));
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
      teamGames,
      strength: weekGame ? matchupStrength(weekGame, input) : null,
    }),
    weekGames: selectWeekGames(games, currentWeek),
    results: selectResults(teamGames),
    upcoming: selectUpcoming(teamGames),
    division,
    roster,
  };
}
