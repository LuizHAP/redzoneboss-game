import type { HubGame, HubGameSide } from '@endzone/shared/types/hub';

import { toHubTeamSummary } from './toHubTeamSummary';
import type { HubGameRow, HubTeamRow, TeamRecord } from './types';

const NO_RECORD: TeamRecord = { wins: 0, losses: 0, ties: 0 };

function toSide(
  teamId: string,
  score: number | null,
  teamsById: Map<string, HubTeamRow>,
  recordsById: Map<string, TeamRecord>
): HubGameSide {
  const team = teamsById.get(teamId);
  if (!team) throw new Error(`Team ${teamId} not found`);
  const { wins, losses, ties } = recordsById.get(teamId) ?? NO_RECORD;
  return { team: toHubTeamSummary(team), record: { wins, losses, ties }, score: score ?? 0 };
}

export function toHubGame(
  game: HubGameRow,
  teamsById: Map<string, HubTeamRow>,
  recordsById: Map<string, TeamRecord>
): HubGame {
  return {
    id: game.id,
    week: game.week,
    status: game.status,
    scheduledDate: game.scheduledDate,
    home: toSide(game.homeTeamId, game.homeScore, teamsById, recordsById),
    away: toSide(game.awayTeamId, game.awayScore, teamsById, recordsById),
  };
}
