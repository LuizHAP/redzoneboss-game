import type {
  HubGame,
  HubGameSide,
  HubKickoff,
  HubLiveClock,
  HubMatchup,
} from '@endzone/shared/types/hub';

import { toHubTeamSummary } from './toHubTeamSummary';
import type { HubGameRow, HubGameTeam, HubTeamRow, TeamRecord } from './types';

const NO_RECORD: TeamRecord = { wins: 0, losses: 0, ties: 0 };

function toSide(
  teamId: string,
  score: number | null,
  isPlayoff: boolean,
  teamsById: Map<string, HubTeamRow>,
  recordsById: Map<string, TeamRecord>
): HubGameSide {
  const team = teamsById.get(teamId);
  if (!team) throw new Error(`Team ${teamId} not found`);
  const { wins, losses, ties, playoffSeed } = recordsById.get(teamId) ?? NO_RECORD;
  return {
    team: toHubTeamSummary(team),
    record: { wins, losses, ties },
    score: score ?? 0,
    seed: isPlayoff ? (playoffSeed ?? null) : null,
  };
}

function toLive(game: HubGameRow): HubLiveClock | null {
  const quarter = game.quarter ?? 0;
  const clock = game.timeRemaining ?? '';
  if (game.status !== 'in_progress' || quarter < 1 || clock === '') return null;
  return { quarter: quarter > 4 ? 'OT' : quarter, clock };
}

function toMatchup(game: HubGameRow, teamsById: Map<string, HubGameTeam>): HubMatchup {
  const home = teamsById.get(game.homeTeamId);
  const away = teamsById.get(game.awayTeamId);
  const shared =
    home?.division !== undefined &&
    home.conference === away?.conference &&
    home.division === away?.division;
  return {
    division: shared ? `${home.conference} ${home.division}` : null,
    stadium: game.stadiumName ?? null,
  };
}

export function toHubGame(
  game: HubGameRow,
  teamsById: Map<string, HubGameTeam>,
  recordsById: Map<string, TeamRecord>,
  kickoff: HubKickoff
): HubGame {
  const isPlayoff = game.playoffRound !== null;
  return {
    id: game.id,
    week: game.week,
    status: game.status,
    scheduledDate: game.scheduledDate,
    kickoff,
    live: toLive(game),
    matchup: toMatchup(game, teamsById),
    home: toSide(game.homeTeamId, game.homeScore, isPlayoff, teamsById, recordsById),
    away: toSide(game.awayTeamId, game.awayScore, isPlayoff, teamsById, recordsById),
    playoffRound: game.playoffRound,
  };
}
